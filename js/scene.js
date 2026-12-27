// Пиксельный завод на фоне и палитра, которая зависит от pH
(() => {
const STOPS = [ // pH, верх неба, низ неба, солнце, дальний план, тёмный цвет
  [0,   '#e8173f', '#ff8a5c', '#ffe0b0', '#a80f3a', '#3d0620'],
  [3.5, '#ff6a13', '#ffc23d', '#fff1b0', '#c23c0a', '#3f1204'],
  [6,   '#ffc400', '#ffec7a', '#fffbe0', '#b97a00', '#3a2600'],
  [7.5, '#3fbf4a', '#d0f078', '#faffd2', '#1d7a3c', '#06301c'],
  [10,  '#1f86e0', '#9fe6ef', '#eafcff', '#1556a8', '#061f45'],
  [14,  '#5b2bd6', '#f09ae0', '#ffe6f5', '#451da8', '#1b0a45'],
].map(s => [s[0], ...s.slice(1).map(h => [1, 3, 5].map(i => parseInt(h.substr(i, 2), 16)))]);
const mix = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t);
const css = c => 'rgb(' + c.map(Math.round).join(',') + ')';
const BAYER = [0,32,8,40,2,34,10,42,48,16,56,24,50,18,58,26,12,44,4,36,14,46,6,38,60,28,52,20,62,30,54,22,3,35,11,43,1,33,9,41,51,19,59,27,49,17,57,25,15,47,7,39,13,45,5,37,63,31,55,23,61,29,53,21];

const cv = document.getElementById('scene'), g = cv.getContext('2d');
const base = document.createElement('canvas'), b = base.getContext('2d');
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
let W, H, hz, pal, stacks = [], lamps = [], ph = 3, dark = false;

function palette() {
  let i = 0;
  while (i < STOPS.length - 2 && ph > STOPS[i + 1][0]) i++;
  const A = STOPS[i], B = STOPS[i + 1], t = Math.min(1, Math.max(0, (ph - A[0]) / (B[0] - A[0])));
  let [top, bottom, sun, far, ink] = [1, 2, 3, 4, 5].map(k => mix(A[k], B[k], t));
  const black = [0, 0, 0], white = [255, 255, 255], key = bottom;
  const ground = dark ? mix(ink, black, .55) : ink;
  if (dark) { top = mix(ink, black, .35); bottom = mix(far, ink, .25); }
  pal = { top, bottom, sun, ground, back: dark ? mix(far, ink, .72) : far, ink, far, key };
  const s = document.documentElement.style;
  const vars = { ink, far, key, sun, ground, paper: dark ? mix(ink, black, .2) : mix(sun, white, .5), text: dark ? mix(sun, white, .4) : ink };
  for (const k in vars) s.setProperty('--' + k, css(vars[k]));
  document.documentElement.classList.toggle('dark', dark);
  document.querySelector('meta[name=theme-color]').content = css(top);
}

function drawBase() {
  // небо с упорядоченным дизерингом
  const img = b.createImageData(W, H), d = img.data, N = 6;
  const cols = Array.from({ length: N + 1 }, (_, i) => mix(pal.top, pal.bottom, i / N));
  const sx = W * (W > H ? .74 : .3), sy = hz * .4, sr = hz * .2;
  for (let y = 0, p = 0; y < H; y++) for (let x = 0; x < W; x++, p += 4) {
    const th = (BAYER[(y & 7) * 8 + (x & 7)] + .5) / 64;
    let c = y >= hz ? pal.ground : cols[Math.min(N, Math.floor(y / hz * N + th))];
    if (y < hz) {
      const r = Math.hypot(x - sx, y - sy);
      if (r < sr || (r < sr * 1.7 && (1 - (r - sr) / (sr * .7)) * .5 > th)) c = pal.sun;
    }
    d[p] = c[0]; d[p + 1] = c[1]; d[p + 2] = c[2]; d[p + 3] = 255;
  }
  b.putImageData(img, 0, 0);
  // завод
  let seed = 11; const rnd = () => (seed = seed * 16807 % 2147483647) / 2147483647;
  stacks = []; lamps = [];
  const u = hz / 100, R = (x, y, w, h) => b.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h));
  for (const [color, k] of [[mix(pal.back, pal.bottom, dark ? .3 : .45), 1.25], [pal.back, .85]]) {
    b.fillStyle = css(color);
    for (let x = -8; x < W;) {
      const kind = rnd(), front = k < 1;
      let w;
      if (kind < .3) { // труба
        w = 5 * u; const h = (28 + rnd() * 20) * u * k;
        for (let i = 0; i < h; i++) { const f = i / h; R(x + (1 - f) * u, hz - h + i, w - (1 - f) * 2 * u, 1); }
        R(x, hz - h, w, 2 * u); stacks.push([x + w / 2, hz - h, k]); if (front) lamps.push([x + w / 2, hz - h + 3 * u]);
      } else if (kind < .5) { // градирня
        w = 24 * u; const h = (24 + rnd() * 8) * u * k;
        for (let i = 0; i < h; i++) { const f = i / h - .3, q = w * (.29 + .42 * f * f); R(x + w / 2 - q, hz - h + i, q * 2, 1); }
        stacks.push([x + w / 2, hz - h, k * 1.7]);
      } else if (kind < .72) { // цистерна
        w = 18 * u; const h = 12 * u * k;
        for (let i = 0; i < w; i++) { const f = i / w * 2 - 1, q = Math.sqrt(1 - f * f) * 5 * u; R(x + i, hz - h - q, 1, h + q); }
        R(x + w, hz - 7 * u, 10 * u, 2 * u);
      } else { // цех с зубчатой крышей
        w = 26 * u; const h = 11 * u * k, n = w / 3;
        R(x, hz - h, w, h);
        for (let i = 0; i < w; i++) R(x + i, hz - h - (i % n) / n * 6 * u, 1, 7 * u);
        if (front) { b.fillStyle = css(pal.sun); for (let i = 0; i < 4; i++) if (rnd() > .3) R(x + (3 + i * 6) * u, hz - h + 3 * u, 3 * u, 2 * u); b.fillStyle = css(color); }
      }
      x += w + rnd() * 10 * u;
    }
  }
  b.fillStyle = css(pal.back); // отблески на земле по краям
  for (let i = 0; i < 26; i++) { const e = rnd(), x = e < .5 ? rnd() * W * .22 : W * (.78 + rnd() * .22); R(x, hz + 3 + rnd() * (H - hz), 4 + rnd() * 14, 1); }
}

function frame(t) {
  g.drawImage(base, 0, 0);
  g.fillStyle = css(mix(pal.bottom, pal.sun, dark ? .25 : .6));
  const u = hz / 100;
  for (const [x, y, k] of stacks) for (let i = 0; i < 6; i++) {
    const a = (i / 6 + t * .035 + x * .13) % 1, r = (1.5 + a * 5) * u * k * (a > .75 ? (1 - a) * 4 : 1);
    const cx = x + (a * a * 26 + Math.sin(a * 7 + x)) * u, cy = y - a * 26 * u * k - r * .4;
    for (let q = -Math.ceil(r); q <= r; q++) { const h = Math.sqrt(Math.max(0, r * r - q * q)); if (h >= 1) g.fillRect(Math.round(cx - h), Math.round(cy + q), Math.round(h * 2), 1); }
  }
  if (Math.floor(t * .8) % 2) { g.fillStyle = css(pal.sun); for (const [x, y] of lamps) g.fillRect(Math.round(x - 1), Math.round(y), 2, 2); }
}
function rebuild() { palette(); drawBase(); frame(performance.now() / 1000); if (window.Ghost) Ghost.tint(pal, dark); }
function resize() {
  const s = innerWidth > 900 ? 4 : 3;
  W = Math.ceil(innerWidth / s); H = Math.ceil(innerHeight / s);
  const f = innerWidth > 900 ? .62 : .54;
  hz = Math.round(H * f);
  document.documentElement.style.setProperty('--hz', f * innerHeight + 'px');
  cv.width = base.width = W; cv.height = base.height = H;
  rebuild();
}
let queued = false;
window.Scene = {
  set(o) { if ('ph' in o) ph = o.ph; if ('dark' in o) dark = o.dark; if (!queued) { queued = true; requestAnimationFrame(() => { queued = false; rebuild(); }); } },
  get ph() { return ph; }, get pal() { return pal; }, get dark() { return dark; }, calm,
};
addEventListener('resize', resize); resize();
if (!calm) setInterval(() => { if (!document.hidden) frame(performance.now() / 1000); }, 110);
})();
