# Emberwild — a survival game

[![Bounty](https://make.fun/badge/best-survival-game-20261130-2200.svg)](https://make.fun/bounty/best-survival-game-20261130-2200)
[![Rank](https://make.fun/badge/best-survival-game-20261130-2200/kokorotomo51/u-ronigrv-best-survival-game-20261130-2200/rank.svg)](https://make.fun/bounty/best-survival-game-20261130-2200)
[![Reward](https://make.fun/badge/best-survival-game-20261130-2200/kokorotomo51/u-ronigrv-best-survival-game-20261130-2200/reward.svg)](https://make.fun/bounty/best-survival-game-20261130-2200)

Wren the forager is alone in the pine vale, three days from home. Gather wood,
stone, fiber and sunberries, craft a pine torch and a campfire, roast what you
hunt, and keep the dusk wolves beyond the firelight until the dawn of the
fourth day.

## Play

Serve `game/` with any static HTTP server and open `index.html` in a desktop
browser. No network requests, no build step — the whole game is static files
under `game/`, with synthesized sound and no assets beyond its own code.

- **WASD / arrows** — move
- **Click / Space** — strike toward the cursor (chop, mine, fight)
- **E** — gather what is nearest
- **1–4** — craft: pine torch, campfire, ash spear, roast meat
- **T** — light or douse the torch
- **F** — eat
- **P** — pause, **R** — restart after the end

Survive three days and three nights. Hunger drains; at night the wolves come.
A torch holds them at the edge of its light, a campfire holds the ground and
mends you beside it, and a spear ends a wolf in two thrusts. Rain hurries the
hunger along. Every choice spends one thing to save another: wood burned for
light is wood not spent on fire, and meat eaten raw is meat never roasted.

## Screenshots

The four images in `screenshots/` are renders of this game's own code running
in a browser: the night vale with the torch lit and wolves at the firelight's
edge (the cover), a morning of gathering, dusk at the campfire with the craft
list stocked, and a rain squall over the marsh. Nothing in them was edited or
borrowed.

## Layout

- `game/index.html` — the page shell
- `game/src/rng.js` — seeded random numbers
- `game/src/sky.js` — the day-night clock and the weather
- `game/src/world.js` — the vale: terrain, resource nodes, campfires, drops
- `game/src/player.js` — Wren: movement, health, hunger, the pack
- `game/src/wolves.js` — the dusk wolves: stalk, chase, bite, flee the light
- `game/src/gather.js` — gathering: strikes and presses that yield resources
- `game/src/crafting.js` — the recipes and what they cost
- `game/src/sounds.js` — synthesized sound, no audio files
- `game/src/hud.js` — health, hunger, the day clock, the pack, the craft list
- `game/src/render.js` — painting the vale, the firelight and the rain
- `game/src/main.js` — the loop: input, stepping the world, strikes, crafts
- `main.ts` — the hand-in program: copies `game/` and `screenshots/` and
  writes `dossier.json` with the kit's `vendor/makefun-game.ts`
- `screenshots/` — four renders of the game's own code running in a browser

## Check locally

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

Running it twice writes byte-identical output: the same dossier, the same
files. The kit's `buildDossier` refuses the hand-in if any gate fails — the
screenshot limits, the game size limits, or a reference that leaves `game/`.

This bounty: https://make.fun/bounty/best-survival-game-20261130-2200
