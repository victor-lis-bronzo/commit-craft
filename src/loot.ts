/** The loot table: contributions raise the level, and every level drops exactly one item. */
export const WEAPONS = ['sword', 'bow', 'mace', 'spear'] as const;
export type Weapon = (typeof WEAPONS)[number];
export const PIECES = ['helmet', 'chestplate', 'leggings', 'boots'] as const;
export type Piece = (typeof PIECES)[number];
export type Material = 'leather' | 'wood' | 'stone' | 'copper' | 'chainmail' | 'iron' | 'diamond' | 'netherite' | 'elytra' | 'mace';

export interface Options {
  weapon: Weapon;
  elytra: boolean;
  /** Shown on the card in place of the generated title. */
  name?: string;
}
export interface Item { name: string; sprite: string; material: Material; enchanted: boolean; points: number }
/** `enchants` lists what the weapon has gathered, newest last, each at its highest level. */
export interface WeaponItem extends Item { enchants: string[] }

/** Contributions needed for each level; `weapon` levels advance the chosen weapon by one stage. */
const LEVELS: [at: number, drop: Piece | 'weapon', material?: Material, enchanted?: true][] = [
  [1, 'weapon'],
  [12, 'boots', 'leather'], [25, 'helmet', 'leather'], [38, 'leggings', 'leather'], [50, 'chestplate', 'leather'],
  [70, 'weapon'],
  [90, 'boots', 'copper'], [125, 'helmet', 'copper'], [160, 'leggings', 'copper'], [200, 'chestplate', 'copper'],
  [240, 'weapon'],
  [290, 'boots', 'chainmail'], [350, 'helmet', 'chainmail'], [425, 'leggings', 'chainmail'], [500, 'chestplate', 'chainmail'],
  [600, 'boots', 'iron'], [700, 'weapon'], [800, 'helmet', 'iron'], [900, 'leggings', 'iron'], [1000, 'chestplate', 'iron'],
  [1400, 'boots', 'diamond'], [1800, 'helmet', 'diamond'], [2250, 'weapon'], [2600, 'leggings', 'diamond'], [3000, 'chestplate', 'diamond'],
  [3800, 'boots', 'netherite'], [4500, 'helmet', 'netherite'], [5200, 'weapon'], [5800, 'leggings', 'netherite'], [6500, 'chestplate', 'netherite'],
  [6800, 'weapon'], [7200, 'boots', 'netherite', true], [7600, 'weapon'], [8000, 'helmet', 'netherite', true],
  [8400, 'weapon'], [8800, 'leggings', 'netherite', true], [9200, 'weapon'], [9600, 'chestplate', 'netherite', true],
  [10000, 'weapon'],
];
export const MAX_LEVEL = LEVELS.length;

const POINTS: Partial<Record<Material, Record<Piece, number>>> = {
  leather: { helmet: 1, chestplate: 3, leggings: 2, boots: 1 },
  copper: { helmet: 2, chestplate: 4, leggings: 3, boots: 1 },
  chainmail: { helmet: 2, chestplate: 5, leggings: 4, boots: 1 },
  iron: { helmet: 2, chestplate: 6, leggings: 5, boots: 2 },
  diamond: { helmet: 3, chestplate: 8, leggings: 6, boots: 3 },
  netherite: { helmet: 3, chestplate: 8, leggings: 6, boots: 3 },
};

/** Full names would overflow the card's last line. */
const SHORT: Partial<Record<Piece, string>> = { chestplate: 'plate', leggings: 'legs' };

interface Stage { drop: string; name: string; material: Material; damage: number; enchants: string[] }
const ROMAN = ['', 'I', 'II', 'III', 'IV', 'V'];

/** Swords and spears climb the materials first, then collect enchantments. */
function blade(weapon: string, enchants: [string, number][]): Stage[] {
  const materials: [Material, string, number][] = [['wood', 'wooden', 4], ['stone', 'stone', 5], ['copper', 'copper', 5], ['iron', 'iron', 6], ['diamond', 'diamond', 7], ['netherite', 'netherite', 8]];
  const stages: Stage[] = materials.map(([material, word, damage]) => ({ drop: `${word} ${weapon}`, name: `${word} ${weapon}`, material, damage, enchants: [] }));
  return stages.concat(enchanted(`netherite ${weapon}`, 'netherite', 'sharpness', (n) => 8 + (n ? 0.5 * n + 0.5 : 0), enchants));
}

/** One stage per enchantment; only the weapon's damage enchantment moves the damage. */
function enchanted(name: string, material: Material, main: string, damage: (level: number) => number, enchants: [string, number][]): Stage[] {
  let level = 0;
  const gathered = new Map<string, string>();
  return enchants.map(([enchant, n]) => {
    if (enchant === main) level = n;
    const drop = `${enchant} ${ROMAN[n]}`.trim();
    gathered.delete(enchant);
    gathered.set(enchant, drop);
    return { drop, name, material, damage: damage(level), enchants: [...gathered.values()] };
  });
}

const bowDamage = (n: number) => 6 * (n ? 1.25 + 0.25 * n : 1);
const maceDamage = (n: number) => 30 + 5 * n; // a smash after falling ten blocks
const STAGES: Record<Weapon, Stage[]> = {
  sword: blade('sword', [['sharpness', 1], ['sharpness', 2], ['sharpness', 3], ['sharpness', 4], ['sharpness', 5]]),
  spear: blade('spear', [['sharpness', 2], ['lunge', 2], ['sharpness', 4], ['lunge', 3], ['sharpness', 5]]),
  bow: [{ drop: 'bow', name: 'bow', material: 'wood', damage: bowDamage(0), enchants: [] },
    ...enchanted('bow', 'wood', 'power', bowDamage, [['power', 1], ['punch', 1], ['power', 2], ['power', 3], ['flame', 0], ['power', 4], ['punch', 2], ['unbreaking', 3], ['infinity', 0], ['power', 5]])],
  mace: [{ drop: 'mace', name: 'mace', material: 'mace', damage: maceDamage(0), enchants: [] },
    ...enchanted('mace', 'mace', 'density', maceDamage, [['density', 1], ['wind burst', 1], ['density', 2], ['density', 3], ['fire aspect', 2], ['density', 4], ['wind burst', 2], ['unbreaking', 3], ['wind burst', 3], ['density', 5]])],
};

/** The elytra takes the chest slot at the diamond tier, giving up that slot's protection. */
const ELYTRA: Record<string, string> = { diamond: 'elytra', netherite: 'elytra unbreaking', enchanted: 'elytra mending' };

export interface Loadout {
  level: number;
  /** Progress from this level to the next, 0 through 1. */
  progress: number;
  next?: { missing: number; drop: string };
  armor: Partial<Record<Piece, Item>>;
  weapon?: WeaponItem;
  /** Half icons on each bar, 0 through 20. */
  damage: number;
  protection: number;
}

export function loadout(total: number, options: Options): Loadout {
  const stages = STAGES[options.weapon];
  const armor: Loadout['armor'] = {};
  let weapon: WeaponItem | undefined;
  let stage = 0;
  let level = 0;
  let damage = 0;
  let next: Loadout['next'];
  let progress = 1;

  for (const [at, slot, material, isEnchanted] of LEVELS) {
    let drop: string;
    let equip: () => void;
    if (slot === 'weapon') {
      const s = stages[stage++]!;
      drop = s.drop;
      equip = () => {
        damage = s.damage;
        weapon = { name: s.name, sprite: options.weapon, material: s.material, enchanted: s.enchants.length > 0, points: s.damage, enchants: s.enchants };
      };
    } else {
      const wings = options.elytra && slot === 'chestplate' ? ELYTRA[isEnchanted ? 'enchanted' : material!] : undefined;
      drop = wings ?? `${isEnchanted ? 'enchanted' : material} ${SHORT[slot] ?? slot}`;
      const item: Item = wings
        ? { name: drop, sprite: 'elytra', material: 'elytra', enchanted: wings !== 'elytra', points: 0 }
        : { name: drop, sprite: slot, material: material!, enchanted: !!isEnchanted, points: POINTS[material!]![slot] };
      equip = () => { armor[slot] = item; };
    }
    if (total < at) {
      const from = level ? LEVELS[level - 1]![0] : 0;
      next = { missing: at - total, drop };
      progress = (total - from) / (at - from);
      break;
    }
    equip();
    level++;
  }

  return {
    level, progress, next, armor, weapon,
    damage: Math.round((20 * damage) / stages.at(-1)!.damage),
    protection: PIECES.reduce((sum, piece) => sum + (armor[piece]?.points ?? 0), 0),
  };
}

/** Titles for finishing leather, chainmail, and diamond, then for the last level. */
const TITLES: Record<Weapon, [string, string, string, string]> = {
  sword: ['Squire', 'Duelist', 'Blademaster', 'PvP Legend'],
  bow: ['Hunter', 'Archer', 'Sharpshooter', 'Eagle Eye'],
  mace: ['Brawler', 'Crusher', 'Juggernaut', 'Earthshaker'],
  spear: ['Scout', 'Lancer', 'Dragoon', 'Warlord'],
};

/** The title a player earns when they give no name. */
export function rank(level: number, options: Options): string {
  const wings = options.elytra && level >= 25;
  if (level === MAX_LEVEL) return wings ? 'Sky Lord' : TITLES[options.weapon][3];
  if (wings) return 'Skydiver';
  if (level >= 25) return TITLES[options.weapon][2];
  if (level >= 15) return TITLES[options.weapon][1];
  if (level >= 5) return TITLES[options.weapon][0];
  return level ? 'Rookie' : 'Newcomer';
}

export interface Activity { last7: number; activeDays30: number; streak: number }

/** The recent weeks never cost a level; they wear the items down and grant effects. */
export function condition(a: Activity) {
  return {
    durability: Math.min(1, Math.max(0.05, a.activeDays30 / 20)),
    strength: a.last7 >= 150 ? 2 : a.last7 >= 50 ? 1 : 0,
    speed: a.streak >= 30 ? 2 : a.streak >= 7 ? 1 : 0,
  };
}
