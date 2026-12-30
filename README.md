# Snacklings

A cozy single-player merge and restaurant game. Plain HTML, CSS and JavaScript with no build step.

- `js/data.js`: every item, recipe, restaurant, price and timer
- `js/game.js`: rules and saving
- `js/helpers.js`: the snacklings, eggs and wild berries
- `js/ui.js`: drawing, touch, sound
- `js/art.js`: picture loading and restaurant layers
- `js/artpack.js`: list of picture ids
- `assets/`: the 326 original PNGs, unmodified (`docs/art-checksums.sha256` verifies them)
- `sw.js`: keeps pictures on the device after the first download
- `docs/art-prompt.md`: the art brief

Fonts: Grandstander and Nunito, both under the SIL Open Font License.

## Releasing an update

Raise the number after `?v=` in `index.html` and `build` in `version.json` to the same new value, and list the changes in `news`. Open games then offer a refresh.

## The Bell Road

- `js/world.js`: regions, restaurants, recipes, creatures, travellers, tools and cards, generated from the supplied databases with their ids unchanged
- `js/road.js`: joins that data to the game's own tables
- `world/`: supplied pictures at full size. WebP files are lossless. The large cards and scenery paintings are high-quality JPEG with full colour detail
- `motion/`: idle animation strips, lossless
- `thumbs/`: small copies of cards and scenery for album pages

Saves from before the Bell Road are converted once. The untouched original stays in browser storage under `lanternspoon-save-1-before-road`.
