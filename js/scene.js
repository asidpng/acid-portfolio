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

const cv = document.getElementById('scene');
let city;
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
let pal, ph = 3, dark = false;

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
  if (!cv.hidden) document.querySelector('meta[name=theme-color]').content = css(top);
}

// Индексы цветов храним отдельно. Геометрия города меняется только при resize.
// Пиксельная панорама. Индексы палитры рисуем сразу в массив, без
// считывания canvas (в браузерах с защитой от трекинга оно бывает искажено).
function plant(W, hz, indices) {
  const stacks = [], lamps = [];
  const scale = hz / 110;
  const span = W / scale;
  const narrow = span < 148;
  const edge = 11, wall = 10, sun = 8, side = 12, trim = 13, steel = 14;
  // Координаты отсчитываются вверх от основания цехов.
  function rect(x,y,w,h,c) {
    const l = Math.max(0, Math.round(x * scale));
    const r = Math.min(W, Math.max(l + 1, Math.round((x + w) * scale)));
    if (r <= l) return;
    const bottom = hz - Math.round(y * scale);
    const top = Math.max(0, Math.min(bottom - 1, hz - Math.round((y + h) * scale)));
    for (let j = top; j < bottom; j++) indices.fill(c, j * W + l, j * W + r);
  }
  const lamp = (x,h) => lamps.push([Math.round(x*scale),hz-Math.round(h*scale)]);
  const plume = (x,h,size) => stacks.push([x*scale,hz-h*scale,size]);
  function stack(x,h,w) {
    for (let i=0; i<h; i++) {
      const r = w * (.5 - .14*i/h);
      rect(x-r,i,2*r,1,edge);
      const stripe = i>h-24 && (h-i)%10<5;
      rect(x-r+1,i,2*r-2,1,stripe ? trim : side);
      rect(x-r+1,i,1.3,1,stripe ? sun : wall);
    }
    for (const y of [h-24,h-3]) {
      rect(x-w*.6,y,w*1.2,2,edge);
      rect(x-w*.6,y+2,w*1.2,1,steel);
    }
    lamp(x,h+1); plume(x,h,.86);
  }
  function tower(x,h,w) {
    for(let i=0;i<h;i++) {
      const r=w*(.32+.36*(i/h-.7)**2);
      rect(x-r,i,r*2,1,edge);
      rect(x-r+1,i,r*1.65,1,side);
      rect(x-r+1,i,r*.91,1,wall);
      rect(x-r+1,i,1,1,steel);
    }
    rect(x-w*.39,h-3,w*.78,3,edge);
    rect(x-w*.36,h-2,w*.72,1,trim);
    plume(x,h,1.24);
  }
  function mill(x,w,h) {
    rect(x,0,w,h,edge);
    rect(x+1,0,w-2,h-2,side);
    const n = Math.round(w/10), step=w/n;
    for(let j=0;j<n;j++) {
      const a=x+j*step;
      for(let i=0;i<step;i++) {
        const rise=Math.floor(i*6/step);
        rect(a+i,h-2,1,3+rise,edge);
        rect(a+i,h+rise,1,1,steel);
      }
      rect(a+1,h-8,step-1,5,edge);
      rect(a+2,h-7,step*.3,3,sun);
      rect(a+step*.6,h-7,step*.24,3,j%3===0 ? steel : trim);
      rect(a,0,1,h-2,edge);
      rect(a+2,1,step-3,Math.max(3,h-11),edge);
      rect(a+3,2,step-5,1,wall);
    }
  }
  function pipe(x,y,w) {
    rect(x,y,w,4,edge); rect(x,y+2,w,1,trim);
    for(let i=2;i<w;i+=8) {
      rect(x+i,y-1,2,6,edge); rect(x+i,y+2,1,2,steel);
    }
  }
  // Дальний ряд, мостки и ограждения.
  for(let x=-3,i=0;x<span;x+=11,i++) {
    const h=14+(i*17)%19;
    rect(x,0,10,h,9); rect(x+2,h,3,4,9);
    if(i%3===0) rect(x+5,h,2,12,9);
    rect(x,26,12,2,side); rect(x,30,12,1,side);
    rect(x+2,28,1,3,side); rect(x+7,28,1,3,side);
  }
  for(const x of [span*.21,span*.81]) {
    const dir = x<span/2 ? 1 : -1;
    stack(x-dir*(narrow?8:11),55,7);
    stack(x,66,8);
    if(!narrow) tower(x+dir*21,40,31);
  }
  if(span>115) {
    tower(span*.48,48,38);
    stack(span*.57,58,7);
    stack(span*.57+10,51,6);
  } else tower(span*.5,42,30);
  for(let x=0,i=0;x<span;x+=32,i++) mill(x,32,14+i%3*3);
  for(const x of [span*.20,span*.81]) {
    const w=narrow?27:42;
    pipe(x-w*.8,10,w*1.6);
    mill(x-w/2,w,23);
    rect(x-w/2-2,0,4,20,edge);rect(x-w/2-1,1,1,18,trim);
    lamp(x+w/2-1,30);
  }
  rect(0,0,span,2,edge);
  return { stacks, lamps };
}


function mapCity(image, W, H, hz) {
  const base = document.createElement('canvas');
  image.width = base.width = W; image.height = base.height = H;
  const b = base.getContext('2d'), g = image.getContext('2d');
  // небо с упорядоченным дизерингом
  const raster = b.createImageData(W, H), indices = new Uint8Array(W * H), N = 6;

  const sx = W * (W > H ? .74 : .3), sy = hz * .4, sr = hz * .2;
  for (let y = 0, p = 0; y < H; y++) for (let x = 0; x < W; x++, p += 4) {
    const th = (BAYER[(y & 7) * 8 + (x & 7)] + .5) / 64;
    let c = y >= hz ? 7 : Math.min(N, Math.floor(y / hz * N + th));
    if (y < hz) {
      const r = Math.hypot(x - sx, y - sy);
      if (r < sr || (r < sr * 1.7 && (1 - (r - sr) / (sr * .7)) * .5 > th)) c = 8;
    }
    indices[p / 4] = c; raster.data[p + 3] = 255;
  }
  const { stacks, lamps } = plant(W, hz, indices);
  for (let i=0; i<26; i++) {
    const x = Math.floor(W * (i % 2 ? .77 : 0) + (i*37) % (W*.21));
    const p = (hz + 2 + i*31 % Math.max(1,H-hz-3)) * W + x;
    indices.fill(10, p, p + Math.min(W-x,3+i%13));
  }
  return { W, H, hz, g, base, b, indices, raster, stacks, lamps, image };
}
function drawBase({ b, raster, indices }) {
  const colors = Array.from({ length: 7 }, (_, i) => mix(pal.top, pal.bottom, i / 6));
  colors.push(pal.ground, pal.sun, mix(pal.far, pal.bottom, .45), pal.far,
    mix(pal.ink, [0,0,0], dark ? .62 : .22), mix(pal.ink, pal.far, .46),
    mix(pal.sun, pal.key, .45), mix(pal.far, pal.key, .52));
  const pixels = raster.data;
  for (let i = 0, p = 0; i < indices.length; i++, p += 4) {
    const c = colors[indices[i]];
    pixels[p] = c[0]; pixels[p + 1] = c[1]; pixels[p + 2] = c[2];
  }
  b.putImageData(raster, 0, 0);
}

function frame(t, { W, H, hz, g, base, stacks, lamps } = city) {
  const alarm = ph === 0;
  if (calm) t = 0;
  g.drawImage(base, 0, 0);
  g.fillStyle = alarm ? '#781335' : css(mix(pal.bottom, pal.sun, dark ? .25 : .6));
  const u = hz / 110;
  for (const [x, y, k] of stacks) for (let i = 0; i < 6; i++) {
    const a = (i / 6 + t * (alarm ? .14 : .062) + x * .13) % 1, r = (alarm ? 1.45 : 1) * (2 + a * 5) * u * k * (a > .75 ? (1 - a) * 4 : 1);
    const cx = x + (a * a * 17 + Math.sin(a * 7 + x)) * u, cy = y - a * 26 * u * k - r * .4;
    for (let q = -Math.ceil(r); q <= r; q++) { const h = Math.sqrt(Math.max(0, r * r - q * q)); if (h >= 1) g.fillRect(Math.round(cx - h), Math.round(cy + q), Math.round(h * 2), 1); }
  }
  if (alarm) {
    const pulse = .65 + Math.sin(t * 4) * .3;
    for (const [x, y] of stacks) {
      g.fillStyle = 'rgba(255,24,16,' + pulse + ')';
      g.fillRect(Math.floor(x)-4, Math.floor(y)-5, 9, 6);
      g.fillStyle = '#fff499';
      g.fillRect(Math.floor(x)-1, Math.floor(y)-4, 3, 3);
    }
    g.fillStyle = 'rgba(240,15,0,' + pulse * .16 + ')';
    g.fillRect(0, 0, W, hz);
  } else if (ph === 14) {
    g.fillStyle = '#acff78';
    for (let i = 0; i < W / 4; i++) {
      const y = Math.floor((i * 43 + t * (46 + i % 5 * 10)) % hz);
      g.fillRect(Math.floor((i * 157 - y * .2 + W) % W), y, 1, 2 + i % 5);
    }
  }
  const size = Math.max(1, Math.round(u));
  g.fillStyle = alarm || Math.floor(t * 1.4) % 2 ? '#fffebb' : '#ff5735';
  for (const [x, y] of lamps) g.fillRect(x - size, y - size, 2 * size, 2 * size);
}
function rebuild() { palette(); drawBase(city); frame(performance.now() / 1000); if (window.Ghost) Ghost.tint(pal, dark); }
function resize() {
  const s = innerWidth > 900 ? 4 : 3;
  const W = Math.ceil(innerWidth / s), H = Math.ceil(innerHeight / s);
  const f = innerWidth > 900 ? .62 : .54;
  const hz = Math.round(H * f);
  document.documentElement.style.setProperty('--hz', f * innerHeight + 'px');
  city = mapCity(cv, W, H, hz); rebuild();
}
// Отдельный пейзаж с постоянным соотношением сторон для открыток.
let postcard;
function snapshot() {
  postcard ??= mapCity(document.createElement('canvas'), 250, 163, 108);
  drawBase(postcard);
  frame(performance.now() / 1000, postcard);
  return postcard.image;
}
let queued = false;
window.Scene = {
  snapshot,
  set(o) { if ((o.ph ?? ph) === ph && (o.dark ?? dark) === dark) return; if ('ph' in o) ph = o.ph; if ('dark' in o) dark = o.dark; if (!queued) { queued = true; requestAnimationFrame(() => { queued = false; rebuild(); }); } },
  get ph() { return ph; }, get pal() { return pal; }, get dark() { return dark; }, calm,
};
addEventListener('resize', resize); resize();
if (!calm) setInterval(() => { if (!document.hidden && !cv.hidden && !document.getElementById('studio').open) frame(performance.now() / 1000); }, 110);
})();
