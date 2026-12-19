// Words that exist only as a light source, so they can only be read in the paint.
// Each phrase is drawn flat, then bent through the reflection solved in tools/bake_sign.mjs.
export const PHRASES = ["THE REAL", "VICTORY", "IS IN THE", "PROCESS"];
export async function flatPhrases(font, phrases = PHRASES, W = 1800, H = 201) {
  await document.fonts.load(`850 100px ${font}`).catch(() => {});
  return phrases.map((t) => {
    const c = document.createElement("canvas"); c.width = W; c.height = H; const g = c.getContext("2d"); g.fillStyle = "#000"; g.fillRect(0, 0, W, H); g.fillStyle = "#fff"; g.textAlign = "center"; g.textBaseline = "alphabetic";
    if ("fontStretch" in g) g.fontStretch = "ultra-expanded"; const px = H * 1.16; g.font = `850 ${px}px ${font}`; const m = g.measureText(t), cap = m.actualBoundingBoxAscent, sx = (W * 0.97) / m.width, sy = (H * 0.92) / cap;
    g.setTransform(sx, 0, 0, sy, W / 2, H * 0.96); g.fillText(t, 0, 0); return c;
  });
}
