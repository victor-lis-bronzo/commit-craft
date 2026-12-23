import assert from 'node:assert/strict';
import { test } from 'node:test';
import { crc32, deflateRawSync, deflateSync } from 'node:zlib';
import { decodePng, readArchive, readFont, type Fetcher } from '../src/minecraft.ts';

function png(width: number, height: number, depth: number, type: number, lines: number[][], extra: [string, number[]][] = []): Buffer {
  const chunk = (name: string, data: Buffer) => {
    const out = Buffer.alloc(12 + data.length);
    out.writeUInt32BE(data.length); out.write(name, 4, 'latin1'); data.copy(out, 8);
    return out;
  };
  const header = Buffer.alloc(13);
  header.writeUInt32BE(width); header.writeUInt32BE(height, 4); header[8] = depth; header[9] = type;
  return Buffer.concat([Buffer.alloc(8), chunk('IHDR', header), ...extra.map(([n, d]) => chunk(n, Buffer.from(d))), chunk('IDAT', deflateSync(Buffer.from(lines.flat()))), chunk('IEND', Buffer.alloc(0))]);
}

test('decodes RGBA with every row filter', () => {
  const file = png(2, 5, 8, 6, [
    [0, 10, 20, 30, 255, 1, 2, 3, 0],
    [1, 10, 20, 30, 255, 1, 1, 1, 0],
    [2, 1, 1, 1, 0, 0, 0, 0, 0],
    [3, 5, 10, 15, 128, 0, 0, 0, 0],
    [4, 1, 1, 1, 0, 0, 0, 0, 0],
  ]);
  assert.deepEqual(decodePng(file), [
    ['#0a141e', ''], ['#0a141e', '#0b151f'], ['#0b151f', '#0b151f'], ['#0a141e', '#0a141e'], ['#0b151f', '#0b151f'],
  ]);
});

test('decodes packed palettes, transparency, and tinted grays', () => {
  assert.deepEqual(decodePng(png(3, 1, 2, 3, [[0, 0b00_01_10_00]], [['PLTE', [1, 2, 3, 4, 5, 6, 255, 0, 0]], ['tRNS', [0, 128]]])), [['', '#04050680', '#ff0000']]);
  assert.deepEqual(decodePng(png(2, 1, 8, 4, [[0, 255, 255, 0, 255]]), [0xa0, 0x65, 0x40]), [['#a06540', '#000000']]);
});

/** A zip archive behind a server that answers byte ranges. */
function server(files: Record<string, string>, damage = false): { fetcher: Fetcher; calls: () => number } {
  const locals: Buffer[] = [], directory: Buffer[] = [];
  let offset = 0;
  for (const [name, text] of Object.entries(files)) {
    const packed = deflateRawSync(text);
    const local = Buffer.alloc(30); local.writeUInt16LE(name.length, 26); local.writeUInt16LE(4, 28);
    const central = Buffer.alloc(46);
    central.writeUInt16LE(8, 10); central.writeUInt32LE((crc32(text) ^ (damage ? 1 : 0)) >>> 0, 16); central.writeUInt32LE(packed.length, 20);
    central.writeUInt16LE(name.length, 28); central.writeUInt32LE(offset, 42);
    locals.push(local, Buffer.from(name), Buffer.alloc(4), packed);
    directory.push(central, Buffer.from(name));
    offset += 34 + name.length + packed.length;
  }
  const central = Buffer.concat(directory);
  const end = Buffer.alloc(22); end.write('PK\x05\x06', 'latin1'); end.writeUInt32LE(central.length, 12); end.writeUInt32LE(offset, 16);
  const zip = Buffer.concat([...locals, central, end]);
  let calls = 0;
  return {
    calls: () => calls,
    fetcher: async (_, init) => {
      calls++;
      const [, from, to] = /^bytes=(\d*)-(\d+)$/.exec((init.headers as Record<string, string>).range!)!;
      return new Response(new Uint8Array(from ? zip.subarray(+from, +to! + 1) : zip.subarray(-to!)), { status: 206 });
    },
  };
}

test('reads only the wanted files out of a remote archive', async () => {
  const { fetcher, calls } = server({ a: 'first', skipped: 'x', b: 'second' });
  const files = await readArchive('u', ['a', 'b', 'a'], fetcher);
  assert.deepEqual([...files].map(([k, v]) => [k, String(v)]), [['a', 'first'], ['b', 'second']]);
  assert.equal(calls(), 4);
});

test('a missing or damaged file, or a refusing server, fails with a clear message', async () => {
  await assert.rejects(readArchive('u', ['nope'], server({ a: '1' }).fetcher), /nope is missing/);
  await assert.rejects(readArchive('u', ['a'], server({ a: '1' }, true).fetcher), /damaged/);
  let calls = 0;
  await assert.rejects(readArchive('u', ['a'], async () => (calls++, new Response('', { status: 503 })), async () => {}), /HTTP 503.*drawn/);
  assert.equal(calls, 3);
});

test('cuts glyphs out of a font sheet and trims their width', () => {
  const sheet = Array.from({ length: 128 }, () => Array<string>(128).fill(''));
  sheet[4 * 8]![1 * 8] = '#fff'; // the top left of "A", code 0x41
  sheet[4 * 8 + 7]![1 * 8 + 2] = '#fff';
  const { glyphs } = readFont(sheet);
  assert.deepEqual([glyphs.A, glyphs.B, glyphs[' ']], [[1, 0, 128], [], [0, 0, 0]]);
});
