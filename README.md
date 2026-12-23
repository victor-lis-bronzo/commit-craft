# commit-craft

Your GitHub contributions as a voxel-game loadout, for your profile README.
Every contribution is experience, every level drops one item, and a daily
GitHub Action redraws the card.

![A maxed-out loadout](docs/5-maxed.svg)

| | |
| --- | --- |
| ![Leather](docs/1-leather.svg) | ![Iron, with a spear](docs/2-iron-spear.svg) |
| ![Diamond, with a bow](docs/3-diamond-bow.svg) | ![Netherite, with a mace and an elytra](docs/4-netherite-mace.svg) |

## Usage

1. Copy [examples/profile-workflow.yml](examples/profile-workflow.yml) into your
   profile repository (the one named after your username) as
   `.github/workflows/commit-craft.yml`.
2. Add the card to its `README.md`:

   ```html
   <img src="commit-craft.svg" width="100%" alt="My commit-craft loadout" />
   ```

3. Run the workflow once from the Actions tab.

| Input | Default | Meaning |
| --- | --- | --- |
| `login` | The repository owner | Account to draw |
| `name` | _(empty)_ | Name to show; left empty, the card shows a title from the table below. Accents are dropped |
| `weapon` | `sword` | `sword`, `bow`, `mace`, or `spear` |
| `elytra` | `false` | Wear an elytra instead of the chestplate from the diamond tier on |
| `textures` | `minecraft` | `minecraft` for the game's icons and font, `drawn` for this project's own pixel art, as in the samples above |
| `output` | `commit-craft.svg` | File to write |
| `token` | The built-in token | Token for reading public data |

## How it works

**Contributions → level → loot.** Lifetime contributions only go up, so a level
is never lost. There are 39 levels, the same for every class:

| Full armor set | Contributions |
| --- | --- |
| Leather | 50 |
| Copper | 200 |
| Chainmail | 500 |
| Iron | 1,000 |
| Diamond | 3,000 |
| Netherite | 6,500 |
| Enchanted netherite, and everything maxed | 10,000 |

Pieces arrive one at a time, with weapon upgrades in between. Swords and spears
climb the materials and then gather enchantments; bows and maces gather
enchantments from the start.

Without a `name`, the card shows a title:

| Weapon | Level 5 | Level 15 | Level 25 | Level 39 |
| --- | --- | --- | --- | --- |
| Sword | Squire | Duelist | Blademaster | PvP Legend |
| Bow | Hunter | Archer | Sharpshooter | Eagle Eye |
| Mace | Brawler | Crusher | Juggernaut | Earthshaker |
| Spear | Scout | Lancer | Dragoon | Warlord |
| Any, with an elytra | as above | as above | Skydiver | Sky Lord |

- **Damage bar:** the weapon's damage relative to that weapon at its best.
- **Armor bar:** protection points. Diamond already fills it; an elytra costs
  the chestplate's share.
- **Durability:** active days in the last 30. Twenty or more is as good as new.
- **Strength:** 50 contributions in the last 7 days, or 150 for level II.
- **Speed:** a 7-day streak, or 30 days for level II.

## Development

Node 22.18 or later runs the TypeScript directly; there is no build step.

```sh
npm ci
npm run check
npm run samples
GITHUB_TOKEN=... node src/index.ts --login octocat --weapon bow --output card.svg
```

## Disclaimer

A fan project. Not an official Minecraft product, and not approved by or
associated with Mojang or Microsoft.

The pixel art in this repository is original. With `textures: minecraft`, the
Action reads the game's icons and font from Mojang's download server on each run and
draws them into your card. Those belong to Mojang, and the card is yours
to publish under [their usage guidelines](https://www.minecraft.net/en-us/usage-guidelines).
