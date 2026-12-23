/** Where the card's pictures come from: the project's own pixel art, or Minecraft's textures. */
import type { Item, Piece, Weapon } from './loot.ts';
import { FONT, PALETTES, SPRITES, type Pal } from './sprites.ts';

/** Rows of CSS colors, with '' for a transparent pixel. */
export type Grid = string[][];
export type Effect = 'strength' | 'speed';
export type Icon = 'iconSword' | 'iconArmor';

/** Glyphs as one bitmask per column, with the top row in the lowest bit. */
export interface Font { glyphs: Record<string, number[]>; lowercase: boolean }

export interface Art {
  font: Font;
  item(item: Item): Grid;
  emptySlot(slot: Piece | Weapon): Grid;
  effect(effect: Effect): Grid;
  /** A bar icon holding 0, 1, or 2 halves: `fill` carries the glint, `base` lies under it. */
  icon(icon: Icon, halves: 0 | 1 | 2): { base?: Grid; fill?: Grid };
}

function draw(name: string, palette: Pal, { mesh = false, columns = 99 } = {}): Grid {
  return SPRITES[name]!.map((row, y) => [...row].slice(0, columns).map((key, x) => {
    if (key === '.') return '';
    return mesh && 'mlh'.includes(key) && (x + y) % 2 ? palette.d : palette[key as keyof Pal];
  }));
}

export const drawn: Art = {
  font: { glyphs: FONT, lowercase: false },
  item: (it) => draw(it.sprite, PALETTES[it.material]!, { mesh: it.material === 'chainmail' }),
  emptySlot: (slot) => draw(slot, PALETTES.slot!),
  effect: (effect) => draw(effect === 'speed' ? 'speed' : 'iconSword', PALETTES[effect]!),
  icon: (icon, halves) => ({
    base: halves < 2 ? draw(icon, PALETTES.empty!) : undefined,
    fill: halves > 0 ? draw(icon, PALETTES.steel!, { columns: halves === 2 ? 9 : 5 }) : undefined,
  }),
};
