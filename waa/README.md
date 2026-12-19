# WAA

Two concept sites for Winnipeg Auto Aesthetics, served behind one password.

| | Address | Source | What it is |
| --- | --- | --- | --- |
| The first (Shaun calls it v1) | `/WAA/` | `src/` | A plain, real-photo site: sections per service, Barlow |
| The second (v2) | `/WAA/v2/` | `v2/` | Before and after: every job is a drag line between how the car came in and how it left, starting with the shop lights. Archivo |

    node waa/build.mjs      builds both into public/WAA (commit the output, Vercel serves it as is)
    node waa/dev.mjs        runs them locally behind the real gate: http://localhost:4175/WAA and /WAA/v2/

Shared between the two: `src/config.js` (prices, hours, Square links, the December offer, wrap colours), `src/prices.js` (the list and the rows), `src/quote.js` (the calculator), `src/compare.js` (the drag line), `src/water.js`, `src/icons.js`, the photos in `assets/img` and the fonts in `assets/fonts`.

| To change | Edit |
| --- | --- |
| Words | `src/index.html` or `v2/index.html` |
| Prices, hours, booking links, the December offer, wrap colours | `src/config.js` (both pages read it) |
| Which services appear under a job in v2 | the `{{rows:...}}` placeholders in `v2/index.html` |
| Colours, type, layout | `src/styles.css` or `v2/styles.css`, tokens at the top |
| Sliders, water, tint, wraps | `src/main.js` or `v2/main.js`, `src/compare.js` |
| Password | `gate.js`: `sha256("hexlight" + PASSWORD IN CAPITALS)` |

The December offer line comes from the shop's own reel (instagram.com/winnipegautoaesthetics/reel/DgiRSl9By3K/) and hides itself after 31 December (`OFFER` in `src/config.js`). The tint demo shows whatever shade is picked on every window; it does not apply Manitoba's front-door limit.

Photos are the shop's own, with licence plates covered. The hero photo is cropped at the car's door because the original frame cut the nose off. Three pictures were made for the concept and should be replaced with real ones before anything ships: the white SUV in the tint section, the wide left edge of the v1 hero, and the wide left edge of the outside shot.

Fonts: Barlow and Archivo, both SIL OFL (`assets/fonts/ARCHIVO-OFL.txt`). Icons: Phosphor, MIT.
