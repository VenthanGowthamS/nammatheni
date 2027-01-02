// The temples are buildings to ride past: their doors and gates stay shut.

// draw in a building's own directions: s to the left as you face it, t away from you, y up
export const lit = (F, B, s0, t0, y0) => {
  const at = (s, t) => F.at(s0 + s, t0 + t), a = -Math.atan2(F.uz, F.ux), f = (s, t, y, w, h, d, k) => { const p = at(s, t); B.box(p[0], y0 + y, p[1], w, h, d, k, F.ux, F.uz); };
  f.g = (g, k, s, t, y, w, h, d, tip = 0) => { const p = at(s, t); B.add(g, k, p[0], y0 + y, p[1], 0, a, tip, w, h, d); }; return f;
};

// two closed leaves, w wide and h high, seen from in front; q draws a box: (s, t, y, w, h, d, colour)
export function shut(q, w, h, { wood = '#7a4526', panel = '#935a32', stud = '#d9a83a', gap = '#4a2814' } = {}) {
  q(0, 0, 0, w, h, .14, wood); const m = Math.max(1, Math.round(w / 1.2)), n = Math.max(3, Math.round(h / .62)), a = w / 2 / m, b = h / n;
  for (let i = -m; i < m; i++) for (let j = 0; j < n; j++) { q((i + .5) * a, -.08, (j + .12) * b, a * .76, b * .76, .05, panel); q((i + .5) * a, -.12, (j + .42) * b, .09, .09, .05, stud); }
  q(0, -.1, 0, .06, h, .06, gap); for (const e of [1, -1]) q(e * .17, -.14, h * .42, .07, .24, .06, stud);
}

// a gate of iron bars, shut
export function bars(q, w, h, k = '#3c4a44') { for (const y of [.15, h * .55, h - .12]) q(0, 0, y, w, .07, .07, k); for (let i = 0, n = Math.round(w / .24); i <= n; i++) q((i / n - .5) * w, 0, 0, .045, h + (i % 2) * .12, .045, k); }
