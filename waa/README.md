# WAA

Concept site for Winnipeg Auto Aesthetics, served at `/WAA` behind a password.

    node waa/build.mjs      builds waa/ into public/WAA (commit the output, Vercel serves it as is)
    node waa/dev.mjs        runs it locally behind the real gate: http://localhost:4175/WAA

| To change | Edit |
| --- | --- |
| Words | `src/index.html` |
| Prices, hours, booking links, the December offer, wrap colours | `src/config.js` |
| Colours, type, layout | `src/styles.css`, tokens at the top |
| Before/after sliders, water, tint, wraps, the ending | `src/main.js`, `src/compare.js`, `src/water.js` |
| The price calculator | `src/quote.js`, `src/prices.js` |
| Password | `gate.js`: `sha256("hexlight" + PASSWORD IN CAPITALS)` |

Photos are the shop's own, with licence plates covered. Three pictures were made for the concept and should be replaced with real ones before anything ships: the white SUV in the tint section, the wide left edge of the hero, and the wide left edge of the outside shot. The closing clip is a composite of the shop's own photos.

Fonts: Barlow, SIL OFL. Icons: Phosphor, MIT.
