// "wash me", drawn as one finger dragging through road film. Strokes are hand placed, 0..1 in letter space.
const L = {
  w: [[[.04, .18], [.22, .86], [.46, .34], [.70, .88], [.96, .14]]],
  a: [[[.84, .34], [.50, .24], [.16, .46], [.18, .78], [.46, .88], [.78, .66], [.84, .34], [.84, .70], [.98, .90]]],
  s: [[[.84, .30], [.48, .20], [.20, .36], [.44, .54], [.78, .66], [.62, .88], [.14, .82]]],
  h: [[[.16, -.22], [.18, .34], [.17, .90]], [[.18, .56], [.46, .30], [.74, .42], [.78, .90]]],
  m: [[[.08, .26], [.11, .90]], [[.11, .46], [.30, .24], [.46, .42], [.47, .88]], [[.47, .46], [.66, .24], [.86, .40], [.90, .90]]],
  e: [[[.16, .56], [.82, .50], [.66, .24], [.28, .28], [.14, .58], [.34, .88], [.86, .80]]],
};
export function fingerCanvas(text = "wash me", W = 1024, H = 336) {
  const c = document.createElement("canvas"); c.width = W; c.height = H; const g = c.getContext("2d"); g.fillStyle = "#000"; g.fillRect(0, 0, W, H);
  const wd = { w: 1.18, m: 1.3, s: .78, a: .92, h: .86, e: .84, " ": .46 }, gap = .17, tot = [...text].reduce((a, ch) => a + wd[ch] + gap, -gap), u = (W * .90) / tot, x0 = W * .05; let seed = 5; const r = () => ((seed = (seed * 16807) % 2147483647) / 2147483647 - .5);
  g.lineCap = g.lineJoin = "round"; g.strokeStyle = "#fff";
  for (const [blur, lw, a] of [[16, .205, .55], [5, .150, 1]]) {
    let x = x0; seed = 5; g.filter = `blur(${blur}px)`; g.globalAlpha = a; g.lineWidth = u * lw;
    for (const ch of text) { const dy = r() * .10, rot = r() * .10; for (const st of L[ch] || []) { const P = st.map(([px, py]) => [x + px * wd[ch] * u, H * .30 + (py + dy + (px - .5) * rot) * u * .92]); g.beginPath(); g.moveTo(...P[0]); for (let i = 1; i < P.length - 1; i++) g.quadraticCurveTo(...P[i], (P[i][0] + P[i + 1][0]) / 2, (P[i][1] + P[i + 1][1]) / 2); g.lineTo(...P.at(-1)); g.stroke(); } x += (wd[ch] + gap) * u; }
  }
  return c;
}
