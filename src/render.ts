/** Draws the card: armor and weapon slots on the left, the damage and protection bars on the right. */
import type { Stats } from './github.ts';
import { drawn, type Art, type Font, type Grid, type Icon } from './art.ts';
import { PIECES, condition, loadout, rank, type Item, type Options, type Piece, type Weapon } from './loot.ts';

const WIDTH = 204;
const HEIGHT = 86;
const SCALE = 4;
const TEXT_WIDTH = 134;

const rect = (x: number, y: number, w: number, h: number, fill: string) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${fill}"/>`;
const pixels = (x: number, y: number, w: number, h = 1) => `M${x} ${y}h${w}v${h}h-${w}z`;

/** Paints a grid with one path per color; `outline` covers every painted pixel. */
function paint(grid: Grid, x0: number, y0: number) {
  const byColor = new Map<string, string>();
  let outline = '';
  grid.forEach((colors, y) => {
    const runs = (values: unknown[], emit: (x: number, length: number) => void) => {
      for (let x = 0, end; x < values.length; x = end) {
        for (end = x + 1; end < values.length && values[end] === values[x]; end++);
        if (values[x]) emit(x, end - x);
      }
    };
    runs(colors, (x, n) => byColor.set(colors[x]!, (byColor.get(colors[x]!) ?? '') + pixels(x0 + x, y0 + y, n)));
    runs(colors.map(Boolean), (x, n) => { outline += pixels(x0 + x, y0 + y, n); });
  });
  return { svg: [...byColor].map(([fill, d]) => `<path fill="${fill}" d="${d}"/>`).join(''), outline };
}

const glyphs = (s: string, font: Font) => [...(font.lowercase ? s : s.toUpperCase())].map((c) => font.glyphs[c] ?? []);

export const textWidth = (s: string, font: Font) => glyphs(s, font).reduce((n, glyph) => n + glyph.length + 1, -1);

/** "6 to leather legs" becomes "6 to Leather Legs", as the game writes item names. */
export const title = (s: string) => s.replace(/\b(?!to\b)[a-z]/g, (c) => c.toUpperCase());

/** Drops accents and any character the font lacks. */
export const printable = (s: string, font: Font) =>
  [...s.normalize('NFD')].filter((c) => (font.lowercase ? c : c.toUpperCase()) in font.glyphs).join('').replace(/ +/g, ' ').trim();

const escape = (s: string) => s.replace(/[&<>"]/g, (c) => `&#${c.charCodeAt(0)};`);

function fit(s: string, max: number, font: Font): string {
  if (textWidth(s, font) <= max) return s;
  while (textWidth(`${s}..`, font) > max) s = s.slice(0, -1);
  return `${s}..`;
}

function write(font: Font, s: string, x: number, y: number, color: string, shadow: string): string {
  let d = '';
  for (const glyph of glyphs(s, font)) {
    glyph.forEach((bits, column) => {
      for (let row = 0; row < 8; row++) {
        let n = 0;
        while ((bits >> (row + n)) & 1) n++;
        if (n) d += pixels(x + column, y + row, 1, n);
        row += n;
      }
    });
    x += glyph.length + 1;
  }
  return `<path fill="${shadow}" transform="translate(1 1)" d="${d}"/><path fill="${color}" d="${d}"/>`;
}

const slot = (x: number, y: number) => rect(x, y, 18, 18, '#373737') + rect(x + 1, y + 1, 17, 17, '#fff') + rect(x + 1, y + 1, 16, 16, '#8b8b8b');

const panel = () =>
  rect(2, 0, WIDTH - 4, HEIGHT, '#000') + rect(0, 2, WIDTH, HEIGHT - 4, '#000') + rect(1, 1, WIDTH - 2, HEIGHT - 2, '#000') +
  rect(2, 2, WIDTH - 4, HEIGHT - 4, '#c6c6c6') + rect(2, 2, WIDTH - 5, 2, '#fff') + rect(2, 2, 2, HEIGHT - 5, '#fff') +
  rect(3, HEIGHT - 4, WIDTH - 5, 2, '#555') + rect(WIDTH - 4, 3, 2, HEIGHT - 5, '#555');

export function render(stats: Stats, options: Options, art: Art = drawn): string {
  const gear = loadout(stats.total, options);
  const { durability, strength, speed } = condition(stats);
  const text = (s: string, x: number, y: number, color: string, shadow: string) => write(art.font, s, x, y, color, shadow);
  let clips = '';
  let clipCount = 0;

  const glint = (outline: string, x: number, y: number, w: number, h: number) => {
    const id = `g${clipCount++}`;
    clips += `<clipPath id="${id}"><path d="${outline}"/></clipPath>`;
    return `<g clip-path="url(#${id})"><rect class="glint" x="${x - 32}" y="${y}" width="${w + 64}" height="${h}" fill="url(#sheen)"/></g>`;
  };

  const item = (it: Item | undefined, empty: Piece | Weapon, x: number, y: number) => {
    if (!it) return slot(x, y) + paint(art.emptySlot(empty), x + 1, y + 1).svg;
    const picture = paint(art.item(it), x + 1, y + 1);
    let out = slot(x, y) + picture.svg;
    if (it.enchanted) out += glint(picture.outline, x + 1, y + 1, 16, 16);
    if (durability < 1) {
      out += rect(x + 3, y + 14, 13, 2, '#000') + rect(x + 3, y + 14, Math.max(1, Math.round(13 * durability)), 1, `hsl(${Math.round(120 * durability)},100%,50%)`);
    }
    return out;
  };

  const effects = ([['strength', strength], ['speed', speed]] as const)
    .filter(([, level]) => level)
    .map(([effect, level], i) => {
      const grid = art.effect(effect);
      const large = grid.length > 14; // the game's 18-pixel icons need nearly the whole frame
      const size = large ? 20 : 18;
      const x = 28 - (large ? 1 : 0);
      const y = 7 + (size + 2) * i;
      const inset = (size - grid.length) >> 1;
      let out = rect(x, y, size, size, '#1b1b1b') + (large ? '' : rect(x + 1, y + 1, 16, 16, '#5a5a5a')) + rect(x + (large ? 1 : 2), y + (large ? 1 : 2), large ? 18 : 14, large ? 18 : 14, '#2c2c2c');
      out += paint(grid, x + inset, y + inset).svg;
      for (let pip = 0; pip < level; pip++) out += rect(x + size - 5 - pip * 2, y + size - 4, 1, 1, '#fff');
      return out;
    }).join('');

  const bar = (icon: Icon, value: number, y: number, { enchanted = false, wave = false }) => {
    let out = '';
    let outline = '';
    for (let i = 0; i < 10; i++) {
      const x = 56 + i * 9;
      const { base, fill } = art.icon(icon, Math.min(2, Math.max(0, value - i * 2)) as 0 | 1 | 2);
      let picture = base ? paint(base, x, y).svg : '';
      if (fill) {
        const filled = paint(fill, x, y);
        picture += filled.svg;
        outline += filled.outline;
      }
      out += wave ? `<g class="wave" style="animation-delay:${(i * 0.08).toFixed(2)}s">${picture}</g>` : picture;
    }
    if (enchanted && !wave) out += glint(outline, 56, y, 90, 9);
    return out + text(String(value), 152, y + 1, '#fff', '#3f3f3f');
  };

  const level = String(gear.level);
  const filled = Math.floor(133 * gear.progress);
  let ticks = '';
  for (let x = 63; x < 190; x += 7) ticks += pixels(x, 58, 1, 3);

  const { weapon, next } = gear;
  const heading = printable(options.name ?? '', art.font) || rank(gear.level, options);
  const subtitle = weapon?.enchants.length ? text(title(weapon.enchants.at(-1)!), 56, 22, '#5ff', '#153f3f') : text(title(weapon?.name ?? 'bare hands'), 56, 22, '#aaa', '#2a2a2a');
  const body = [
    panel(),
    ...PIECES.map((piece, i) => item(gear.armor[piece], piece, 7, 7 + 18 * i)),
    item(weapon, options.weapon, 28, 61),
    effects,
    rect(50, 7, 147, 72, '#373737') + rect(51, 8, 146, 71, '#fff') + rect(51, 8, 145, 70, '#121212'),
    text(fit(heading, TEXT_WIDTH, art.font), 56, 12, '#fff', '#3f3f3f'),
    subtitle,
    bar('iconSword', gear.damage, 33, { enchanted: weapon?.enchanted, wave: strength > 0 }),
    bar('iconArmor', gear.protection, 44, { enchanted: PIECES.every((p) => gear.armor[p]?.enchanted) }),
    text(level, 191 - textWidth(level, art.font), 47, '#80ff20', '#203f08'),
    rect(56, 57, 135, 5, '#000') + rect(57, 58, 133, 3, '#3a4a22') + rect(57, 58, filled, 3, '#80ff20') + rect(57, 60, filled, 1, '#4f9e14') + `<path fill="#000" fill-opacity=".33" d="${ticks}"/>`,
    next ? text(fit(title(`${next.missing} to ${next.drop}`), TEXT_WIDTH, art.font), 56, 67, '#9a9a9a', '#262626') : text('Fully Maxed Out', 56, 67, '#fa0', '#3f2a00'),
  ].join('');

  const label = `${heading} (${stats.login}): level ${level}, ${weapon?.name ?? 'bare hands'}${weapon?.enchants.length ? ` with ${weapon.enchants.join(', ')}` : ''}, damage ${gear.damage} of 20, armor ${gear.protection} of 20`;
  const sheen = [[0, '#8a3cff', 0.12], [0.4, '#8a3cff', 0.15], [0.6, '#b469ff', 0.6], [0.8, '#8a3cff', 0.15], [1, '#8a3cff', 0.12]]
    .map(([offset, color, opacity]) => `<stop offset="${offset}" stop-color="${color}" stop-opacity="${opacity}"/>`).join('');
  // The gradient repeats every (14² + 8²) / 14 = 18.571 px along x, so that shift loops without a seam.
  const css = '.glint{mix-blend-mode:screen;animation:glint 3s linear infinite}@keyframes glint{to{transform:translateX(18.571px)}}' +
    '.wave{animation:wave 2.4s steps(1) infinite}@keyframes wave{0%{transform:translateY(-1px)}6%,100%{transform:none}}' +
    '@media(prefers-reduced-motion:reduce){.glint,.wave{animation:none}}';
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${WIDTH * SCALE}" height="${HEIGHT * SCALE}" viewBox="0 0 ${WIDTH} ${HEIGHT}" shape-rendering="crispEdges" role="img" aria-label="${escape(label)}">` +
    `<defs><linearGradient id="sheen" gradientUnits="userSpaceOnUse" x1="0" y1="0" x2="14" y2="8" spreadMethod="repeat">${sheen}</linearGradient>${clips}</defs><style>${css}</style>${body}</svg>\n`;
}
