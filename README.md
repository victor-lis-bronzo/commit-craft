<h1 align="center">commit-craft</h1>

<p align="center">
  <b>Your GitHub contributions, turned into Minecraft gear.</b><br />
  Commit, level up, and go from leather boots to enchanted netherite on your profile README.
</p>

<p align="center">
  <img src="commit-craft.svg" width="100%" alt="Victor Lis Bronzo's card: full enchanted netherite and a Sharpness V sword" />
</p>

<p align="center"><sub>The author's real card, drawn by the Action itself.</sub></p>

## Put it on your profile

You need your **profile repository**: the one with the same name as your
username, such as `octocat/octocat`.

**1.** In that repository, create `.github/workflows/commit-craft.yml` and paste:

```yaml
name: commit-craft

on:
  schedule:
    - cron: "23 4 * * *"
  workflow_dispatch:

permissions:
  contents: write

jobs:
  draw:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v7
      - uses: victor-lis-bronzo/commit-craft@v2.0.0
        with:
          name: "" # your name, or empty for a title earned by weapon and level
          weapon: sword # sword, bow, mace, or spear
          elytra: false
      - name: Commit the card if it changed
        run: |
          git add commit-craft.svg
          if git diff --cached --quiet; then exit 0; fi
          git config user.name "github-actions[bot]"
          git config user.email "41898282+github-actions[bot]@users.noreply.github.com"
          git commit --quiet --message "chore: update commit-craft card"
          git push --quiet
```

**2.** Add this line to its `README.md`:

```html
<img src="commit-craft.svg" width="100%" alt="My commit-craft card" />
```

**3.** Open the **Actions** tab, choose **commit-craft**, and press **Run workflow**.

That's it. The card redraws itself every day, with no server and no token to create.

## Pick your class

Change `weapon` in the workflow.

| `weapon: sword` | `weapon: spear` |
| --- | --- |
| ![A beginner with a wooden sword and some leather armor](docs/sword.svg) | ![An iron spear with iron and chainmail armor](docs/spear.svg) |
| **`weapon: bow`** | **`weapon: mace`** with **`elytra: true`** |
| ![A Power III bow with full diamond armor](docs/bow.svg) | ![A Density IV mace with an elytra and netherite armor](docs/mace-elytra.svg) |

## Read the card

| On the card | What it means |
| --- | --- |
| **Armor and weapon** | Your lifetime contributions. They only go up, so you never lose gear |
| **Swords** | Damage, compared with your weapon at its best |
| **Chestplates** | Protection, with the game's own points |
| **Green bar and number** | Experience and level. The line below says what drops next |
| **Bar under an item** | Durability: active days in the last 30. With 20 or more it is like new, and the bar disappears |
| **Strength** | 50 contributions in the last 7 days, or 150 for level II |
| **Speed** | A 7-day streak, or 30 days for level II |

## Level up

Every level drops one item. The big milestones:

| Full set | Level | Contributions |
| --- | ---: | ---: |
| Leather | 5 | 50 |
| Copper | 10 | 200 |
| Chainmail | 15 | 500 |
| Iron | 20 | 1,000 |
| Diamond | 25 | 3,000 |
| Netherite | 30 | 6,500 |
| Everything enchanted | 39 | 10,000 |

<details>
<summary><b>All 39 levels</b></summary>

Weapon drops are listed as sword / spear / bow / mace.

| Level | Contributions | Drop |
| ---: | ---: | --- |
| 1 | 1 | **Weapon:** Wooden Sword / Wooden Spear / Bow / Mace |
| 2 | 12 | Leather Boots |
| 3 | 25 | Leather Helmet |
| 4 | 38 | Leather Leggings |
| 5 | 50 | Leather Chestplate |
| 6 | 70 | **Weapon:** Stone Sword / Stone Spear / Power I / Density I |
| 7 | 90 | Copper Boots |
| 8 | 125 | Copper Helmet |
| 9 | 160 | Copper Leggings |
| 10 | 200 | Copper Chestplate |
| 11 | 240 | **Weapon:** Copper Sword / Copper Spear / Punch I / Wind Burst I |
| 12 | 290 | Chainmail Boots |
| 13 | 350 | Chainmail Helmet |
| 14 | 425 | Chainmail Leggings |
| 15 | 500 | Chainmail Chestplate |
| 16 | 600 | Iron Boots |
| 17 | 700 | **Weapon:** Iron Sword / Iron Spear / Power II / Density II |
| 18 | 800 | Iron Helmet |
| 19 | 900 | Iron Leggings |
| 20 | 1,000 | Iron Chestplate |
| 21 | 1,400 | Diamond Boots |
| 22 | 1,800 | Diamond Helmet |
| 23 | 2,250 | **Weapon:** Diamond Sword / Diamond Spear / Power III / Density III |
| 24 | 2,600 | Diamond Leggings |
| 25 | 3,000 | Diamond Chestplate |
| 26 | 3,800 | Netherite Boots |
| 27 | 4,500 | Netherite Helmet |
| 28 | 5,200 | **Weapon:** Netherite Sword / Netherite Spear / Flame / Fire Aspect II |
| 29 | 5,800 | Netherite Leggings |
| 30 | 6,500 | Netherite Chestplate |
| 31 | 6,800 | **Weapon:** Sharpness I / Sharpness II / Power IV / Density IV |
| 32 | 7,200 | Enchanted Boots |
| 33 | 7,600 | **Weapon:** Sharpness II / Lunge II / Punch II / Wind Burst II |
| 34 | 8,000 | Enchanted Helmet |
| 35 | 8,400 | **Weapon:** Sharpness III / Sharpness IV / Unbreaking III / Unbreaking III |
| 36 | 8,800 | Enchanted Leggings |
| 37 | 9,200 | **Weapon:** Sharpness IV / Lunge III / Infinity / Wind Burst III |
| 38 | 9,600 | Enchanted Chestplate |
| 39 | 10,000 | **Weapon:** Sharpness V / Sharpness V / Power V / Density V |

With `elytra: true`, the elytra replaces the chestplate from level 25 on.

</details>

<details>
<summary><b>Titles you can earn</b></summary>

Leave `name` empty and the card shows a title instead.

| Weapon | Level 5 | Level 15 | Level 25 | Level 39 |
| --- | --- | --- | --- | --- |
| Sword | Squire | Duelist | Blademaster | PvP Legend |
| Bow | Hunter | Archer | Sharpshooter | Eagle Eye |
| Mace | Brawler | Crusher | Juggernaut | Earthshaker |
| Spear | Scout | Lancer | Dragoon | Warlord |
| Any, with an elytra | as above | as above | Skydiver | Sky Lord |

</details>

## All options

Every option is optional.

| Option | Default | What it does |
| --- | --- | --- |
| `name` | a title you earned | Name on the card. Accents are dropped |
| `weapon` | `sword` | `sword`, `bow`, `mace`, or `spear` |
| `elytra` | `false` | `true` swaps the chestplate for an elytra from diamond on. It looks great and protects less |
| `textures` | `minecraft` | `minecraft` for the game's icons and font, `drawn` for this project's own pixel art |
| `login` | the repository's owner | Draw another account |
| `output` | `commit-craft.svg` | Where to save the card |
| `token` | the built-in token | Only reads public data. Keep the default |

<details>
<summary><b>See <code>textures: drawn</code></b></summary>

![A maxed-out card in the project's own pixel art](docs/drawn.svg)

</details>

## Questions

**My number looks low.** Private contributions count only if your profile shows
them: on your profile, open **Contribution settings** and turn on **Private
contributions**.

**The card is still the old one.** GitHub caches images for a few minutes. Wait,
then reload the page.

**It stopped updating.** GitHub pauses scheduled workflows after 60 days without
activity in the repository. Turn it back on in the **Actions** tab.

## Development

Node 22.18 or later runs the TypeScript directly. There is no build step.

```sh
npm ci
npm run check      # types and tests
npm run samples    # redraws the images in docs/
GITHUB_TOKEN=... node src/index.ts --login octocat --weapon bow --output card.svg
```

| File | Role |
| --- | --- |
| `src/loot.ts` | Levels, items, and titles. Start here to change the balance |
| `src/github.ts` | Reads contributions |
| `src/minecraft.ts` | Reads the game's icons and font |
| `src/render.ts` | Draws the SVG |

## License

The code and the project's own pixel art are under the [MIT License](LICENSE).
Minecraft's icons and font are not covered by it.

## Disclaimer

NOT AN OFFICIAL MINECRAFT PRODUCT. NOT APPROVED BY OR ASSOCIATED WITH MOJANG OR
MICROSOFT.

The Action reads the game's icons and font from Mojang's download server each
time it runs. They belong to Mojang, including where they appear in the cards
on this page and in yours; see the
[usage guidelines](https://www.minecraft.net/en-us/usage-guidelines). The art
behind `textures: drawn` is original to this project.
