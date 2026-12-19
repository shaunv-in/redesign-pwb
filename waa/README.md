# WAA

Concept site for Winnipeg Auto Aesthetics, served at `/WAA` behind a password.

    node waa/build.mjs      builds waa/ into public/WAA (commit the output, Vercel serves it as is)
    node waa/dev.mjs        runs it locally behind the real gate: http://localhost:4175/WAA

| To change | Edit |
| --- | --- |
| Words | `src/index.html` |
| Prices, hours, booking links, the December offer | `src/config.js` (the short lists in the film sections are in `index.html`) |
| Colours, type, layout | `src/styles.css`, tokens at the top |
| Camera moves and what happens when | `src/director.js` |
| The bay and the paint | `src/scene/` |
| Password | `gate.js`: `sha256("hexlight" + PASSWORD IN CAPITALS)` |

Everything in `tools/` runs offline in Blender or Node and only needs rerunning if the car, the gate pictures or the lettering on the door change.

3D car: [Car Concept](https://github.com/KhronosGroup/glTF-Sample-Assets/tree/main/Models/CarConcept) by Eric Chadwick, DGG, CC BY 4.0, modified. Fonts: Anybody and Radio Canada, SIL OFL. Mesh decoder: meshoptimizer, MIT.
