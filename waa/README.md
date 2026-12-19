# WAA

Two concept sites for Winnipeg Auto Aesthetics, served behind one password.

| | Address | Source | What it is |
| --- | --- | --- | --- |
| The first (Shaun calls it v1) | `/WAA/` | `src/` | A plain, real-photo site: dark, Barlow, sections per service |
| The second (v2) | `/WAA/v2/` | `v2/` | Drawn to scale: every layer the shop works with is a band at one pixel per micron, thickest first, on paper-white with Archivo |

    node waa/build.mjs      builds both into public/WAA (commit the output, Vercel serves it as is)
    node waa/dev.mjs        runs them locally behind the real gate: http://localhost:4175/WAA and /WAA/v2/

Shared between the two: `src/config.js` (prices, hours, Square links, the December offer, wrap colours), `src/prices.js` (the list and the rows), `src/quote.js` (the calculator), `src/compare.js`, `src/water.js`, `src/icons.js`, the photos in `assets/img` and the fonts in `assets/fonts`.

| To change | Edit |
| --- | --- |
| Words | `src/index.html` or `v2/index.html` |
| Prices, hours, booking links, the December offer, wrap colours | `src/config.js` (both pages read it) |
| Which services appear under a layer in v2 | the `{{rows:...}}` placeholders in `v2/index.html` |
| The thickness of a band in v2 | `--t` on the band, and the number next to it, in `v2/index.html` |
| Colours, type, layout | `src/styles.css` or `v2/styles.css`, tokens at the top |
| Sliders, water, tint, wraps, the ending | `src/main.js` or `v2/main.js` |
| The strip reading and the contents menu in v2 | `v2/main.js`, the first block after the lights |
| Password | `gate.js`: `sha256("hexlight" + PASSWORD IN CAPITALS)` |

The thicknesses in v2 are typical figures for the materials, not measurements: protection film 8 mil (200 µm), vinyl 3.5 mil (90), window film 1.5 mil (40), factory clear coat 1.5 to 2 mil, a swirl a couple of microns, a cured coating about one, a human hair about 70. The footer says so.

Photos are the shop's own, with licence plates covered. Three pictures were made for the concept and should be replaced with real ones before anything ships: the white SUV in the tint section, the wide left edge of the hero, and the wide left edge of the outside shot. The closing clip is a composite of the shop's own photos.

Fonts: Barlow and Archivo, both SIL OFL (`assets/fonts/ARCHIVO-OFL.txt`). Icons: Phosphor, MIT.
