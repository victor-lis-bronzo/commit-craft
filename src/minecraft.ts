/**
 * Minecraft's own textures, read from Mojang's download server while the card is drawn.
 * They belong to Mojang, so the source files are not kept in this repository. Byte ranges fetch only the
 * needed files out of the 42 MB game archive.
 */
import { crc32, inflateRawSync, inflateSync } from 'node:zlib';
import { drawn, type Art, type Effect, type Font, type Grid } from './art.ts';
import { PIECES, type Item, type Loadout, type Piece, type Weapon } from './loot.ts';

/** The 26.4.1 client. The address names the file's hash, so its content cannot change. */
const CLIENT = 'https://piston-data.mojang.com/v1/objects/c51ee711a01fe08367403248f57ab6be85b372ac/client.jar';
const ROOT = 'assets/minecraft/textures/';
/** The game's default leather color, multiplied into the gray base texture. */
const LEATHER = [0xa0, 0x65, 0x40] as const;

type Entry = { offset: number; packed: number; method: number; crc: number };
export type Fetcher = (url: string, init: RequestInit) => Promise<Response>;

function ranges(url: string, fetcher: Fetcher, wait: (ms: number) => Promise<unknown>) {
  return async (range: string): Promise<Buffer> => {
    for (let attempt = 1; ; attempt++) {
      try {
        const response = await fetcher(url, { headers: { range: `bytes=${range}` }, signal: AbortSignal.timeout(30_000) });
        if (response.status !== 206) throw new Error(`HTTP ${response.status}`);
        return Buffer.from(await response.arrayBuffer());
      } catch (error) {
        if (attempt === 3) throw new Error(`Minecraft textures: ${error instanceof Error ? error.message : error}. Set textures to drawn to do without them.`);
        await wait(1000 * attempt);
      }
    }
  };
}

/** Reads the named files out of a remote zip archive. */
export async function readArchive(url: string, names: string[], fetcher: Fetcher = fetch, wait: (ms: number) => Promise<unknown> = (ms) => new Promise((r) => setTimeout(r, ms))): Promise<Map<string, Buffer>> {
  const read = ranges(url, fetcher, wait);
  const tail = await read('-65557');
  const end = tail.lastIndexOf(Buffer.from('PK\x05\x06', 'latin1'));
  if (end < 0) throw new Error('Minecraft textures: the archive has no directory');
  const size = tail.readUInt32LE(end + 12);
  const start = tail.readUInt32LE(end + 16);
  const directory = await read(`${start}-${start + size - 1}`);

  const wanted = new Set(names);
  const entries = new Map<string, Entry>();
  for (let p = 0; p + 46 <= directory.length;) {
    const nameLength = directory.readUInt16LE(p + 28);
    const name = directory.toString('utf8', p + 46, p + 46 + nameLength);
    if (wanted.has(name)) entries.set(name, { method: directory.readUInt16LE(p + 10), crc: directory.readUInt32LE(p + 16), packed: directory.readUInt32LE(p + 20), offset: directory.readUInt32LE(p + 42) });
    p += 46 + nameLength + directory.readUInt16LE(p + 30) + directory.readUInt16LE(p + 32);
  }
  return new Map(await Promise.all([...wanted].map(async (name): Promise<[string, Buffer]> => {
    const entry = entries.get(name);
    if (!entry) throw new Error(`Minecraft textures: ${name} is missing`);
    // The local header repeats the name and may carry its own extra field, so read some slack.
    const local = await read(`${entry.offset}-${entry.offset + 30 + name.length + 512 + entry.packed}`);
    const from = 30 + local.readUInt16LE(26) + local.readUInt16LE(28);
    const packed = local.subarray(from, from + entry.packed);
    const data = entry.method === 8 ? inflateRawSync(packed) : packed;
    if (crc32(data) !== entry.crc) throw new Error(`Minecraft textures: ${name} arrived damaged`);
    return [name, data];
  })));
}

const hex = (n: number) => Math.round(n).toString(16).padStart(2, '0');

/** Decodes a non-interlaced PNG of up to eight bits a channel, which covers the game's textures. */
export function decodePng(file: Buffer, tint: readonly [number, number, number] = [255, 255, 255]): Grid {
  let width = 0, height = 0, depth = 0, type = 0;
  let palette = Buffer.alloc(0), transparency = Buffer.alloc(0);
  const data: Buffer[] = [];
  for (let p = 8; p < file.length;) {
    const length = file.readUInt32BE(p);
    const chunk = file.subarray(p + 8, p + 8 + length);
    switch (file.toString('latin1', p + 4, p + 8)) {
      case 'IHDR':
        width = chunk.readUInt32BE(0); height = chunk.readUInt32BE(4); depth = chunk[8]!; type = chunk[9]!;
        if (depth > 8 || chunk[12]) throw new Error('Unsupported PNG');
        break;
      case 'PLTE': palette = Buffer.from(chunk); break;
      case 'tRNS': transparency = Buffer.from(chunk); break;
      case 'IDAT': data.push(chunk); break;
    }
    p += 12 + length;
  }
  const channels = ({ 0: 1, 2: 3, 3: 1, 4: 2, 6: 4 } as Record<number, number>)[type]!;
  const bpp = Math.max(1, (channels * depth) >> 3);
  const stride = Math.ceil((width * channels * depth) / 8);
  const raw = inflateSync(Buffer.concat(data));
  let above = Buffer.alloc(stride);
  const grid: Grid = [];
  for (let y = 0; y < height; y++) {
    const filter = raw[y * (stride + 1)]!;
    const line = Buffer.from(raw.subarray(y * (stride + 1) + 1, (y + 1) * (stride + 1)));
    for (let i = 0; i < stride; i++) {
      const a = i >= bpp ? line[i - bpp]! : 0;
      const b = above[i]!;
      const c = i >= bpp ? above[i - bpp]! : 0;
      const p = a + b - c;
      const [pa, pb, pc] = [Math.abs(p - a), Math.abs(p - b), Math.abs(p - c)];
      const paeth = pa <= pb && pa <= pc ? a : pb <= pc ? b : c;
      line[i] = line[i]! + [0, a, b, (a + b) >> 1, paeth][filter]!;
    }
    above = line;
    const sample = (i: number) => (depth === 8 ? line[i]! : (line[(i * depth) >> 3]! >> (8 - depth - ((i * depth) & 7))) & ((1 << depth) - 1));
    grid.push(Array.from({ length: width }, (_, x) => {
      const s = Array.from({ length: channels }, (_, c) => sample(x * channels + c));
      let rgb: number[];
      let alpha = 255;
      if (type === 3) {
        rgb = [...palette.subarray(s[0]! * 3, s[0]! * 3 + 3)];
        alpha = transparency[s[0]!] ?? 255;
      } else {
        const color = type === 0 || type === 4 ? [s[0]!, s[0]!, s[0]!] : s.slice(0, 3);
        if (type === 4 || type === 6) alpha = s.at(-1)!;
        else if (transparency.length && color.slice(0, transparency.length / 2).every((v, i) => v === transparency.readUInt16BE(i * 2))) alpha = 0;
        rgb = color.map((v) => (v * 255) / ((1 << depth) - 1));
      }
      if (!alpha) return '';
      return `#${rgb.map((v, i) => hex((v * tint[i]!) / 255)).join('')}${alpha < 255 ? hex(alpha) : ''}`;
    }));
  }
  return grid;
}

function itemTexture(it: Item): string {
  if (it.sprite === it.material || it.sprite === 'bow') return `item/${it.sprite}`;
  return `item/${it.material === 'wood' ? 'wooden' : it.material}_${it.sprite}`;
}
const slotTexture = (slot: Piece | Weapon) => (slot === 'bow' || slot === 'mace' ? undefined : `gui/sprites/container/slot/${slot}`);
const effectTexture = (effect: Effect) => `mob_effect/${effect}`;
const ARMOR_ICONS = ['gui/sprites/hud/armor_empty', 'gui/sprites/hud/armor_half', 'gui/sprites/hud/armor_full'];

const FONT = 'font/ascii';

/** Splits the game's font sheet, 16 by 16 cells in ASCII order, into glyphs trimmed to their width. */
export function readFont(sheet: Grid): Font {
  const cell = sheet.length / 16;
  const glyphs: Font['glyphs'] = { ' ': [0, 0, 0] };
  for (let code = 33; code < 127; code++) {
    const columns = Array.from({ length: cell }, (_, x) =>
      sheet.slice((code >> 4) * cell, ((code >> 4) + 1) * cell).reduce((bits, row, y) => bits | (row[(code & 15) * cell + x] ? 1 << y : 0), 0));
    while (columns.length && !columns.at(-1)) columns.pop();
    glyphs[String.fromCharCode(code)] = columns;
  }
  return { glyphs, lowercase: true };
}

/** Fetches the textures this loadout needs. */
export async function minecraft(gear: Loadout, weapon: Weapon, fetcher?: Fetcher): Promise<Art> {
  const items = [...Object.values(gear.armor), ...(gear.weapon ? [gear.weapon] : [])];
  const leather = items.filter((it) => it.material === 'leather').map(itemTexture);
  const empty = [...PIECES.filter((p) => !gear.armor[p]), ...(gear.weapon ? [] : [weapon])].map(slotTexture).filter((name) => name !== undefined);
  const names = [...items.map(itemTexture), ...leather.map((name) => `${name}_overlay`), ...empty, effectTexture('strength'), effectTexture('speed'), FONT, ...ARMOR_ICONS];
  const files = await readArchive(CLIENT, names.map((name) => `${ROOT}${name}.png`), fetcher);
  const picture = (name: string, tint?: typeof LEATHER) => decodePng(files.get(`${ROOT}${name}.png`)!, tint);
  const icons = ARMOR_ICONS.map((name) => picture(name));

  return {
    font: readFont(picture(FONT)),
    item(it) {
      const name = itemTexture(it);
      if (it.material !== 'leather') return picture(name);
      const overlay = picture(`${name}_overlay`);
      return picture(name, LEATHER).map((row, y) => row.map((color, x) => overlay[y]![x] || color));
    },
    emptySlot(slot) {
      const name = slotTexture(slot);
      return name ? picture(name) : drawn.emptySlot(slot);
    },
    effect: (effect) => picture(effectTexture(effect)),
    // The game has no damage bar, so its sword icon stays the project's own.
    icon: (icon, halves) => (icon === 'iconSword' ? drawn.icon(icon, halves) : halves ? { fill: icons[halves] } : { base: icons[0] }),
  };
}
