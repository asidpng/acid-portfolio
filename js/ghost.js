// 3D-призрак: тело из шейдера, лицо рисуется на canvas и лежит на поверхности
(() => {
const box = document.getElementById('ghost'), canvas = box.querySelector('canvas');
const poster = box.querySelector('img');
function poke() { box.dispatchEvent(new CustomEvent('poke', { bubbles: true })); }
let renderer;
try { renderer = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: true }); }
catch (e) { // нет WebGL: показываем плоского призрака
  canvas.hidden = true; box.querySelector('img').hidden = false;
  box.addEventListener('click', poke);
  window.Ghost = { snapshot: () => poster, tint() {},  mood() {}, hide(cb) { box.style.opacity = 0; setTimeout(() => { box.style.opacity = 1; cb && cb(); }, 1100); }, beat() {}, get hidden() { return box.style.opacity === '0'; } };
  return;
}
const calm = Scene.calm;
let mutant = false, alarm = false;
let quality = (navigator.deviceMemory <= 2 || navigator.hardwareConcurrency <= 2) ? .75 : 1;
let pixels = 0, resizeTimer;
function fit() {
  const width = box.clientWidth || 320;
  const scale = Math.min(devicePixelRatio || 1, 1.65) * quality;
  const size = Math.min(800, Math.max(128, Math.round(width * scale)));
  if (pixels === size) return;
  pixels = size;
  renderer.setSize(size, size, false);
  U.cell.value = Math.max(1, 2 * size / width);
}
// Дождаться конца анимации окна, прежде чем менять буфер WebGL.
function queueFit() { clearTimeout(resizeTimer); resizeTimer = setTimeout(fit, 110); }
if (window.ResizeObserver) new ResizeObserver(queueFit).observe(box);
else addEventListener('resize', queueFit);
const scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(28, 1, .1, 30);
cam.position.z = 7.3;
const root = new THREE.Group(); scene.add(root);
scene.add(new THREE.HemisphereLight(0xffffff, 0x665577, 1.6));
const sun = new THREE.DirectionalLight(0xffffff, 2.4); sun.position.set(-2, 4, 5); scene.add(sun);

/* лицо */
const fc = document.createElement('canvas'); fc.width = fc.height = 512;
const f = fc.getContext('2d'), tex = new THREE.CanvasTexture(fc);
tex.premultiplyAlpha = true;
const INK = '#1d1524';
let mood = 'idle', blink = false;
function ell(x, y, w, h, c, a = 0) { f.fillStyle = c; f.beginPath(); f.ellipse(x, y, w, h, a, 0, 7); f.fill(); }
function line(w, fn, c = INK) { f.strokeStyle = c; f.lineWidth = w; f.lineCap = f.lineJoin = 'round'; f.beginPath(); fn(); f.stroke(); }
function heart(x, y, s) { f.fillStyle = '#ee2f5b'; f.beginPath(); f.moveTo(x, y + s); f.bezierCurveTo(x - s * 1.7, y - s * .1, x - s * .8, y - s * 1.3, x, y - s * .4); f.bezierCurveTo(x + s * .8, y - s * 1.3, x + s * 1.7, y - s * .1, x, y + s); f.fill(); }
function mouth(w, h) { // открытый рот с языком
  f.save(); f.beginPath(); f.moveTo(256 - w, 322); f.quadraticCurveTo(256, 332, 256 + w, 322); f.bezierCurveTo(256 + w, 322 + h * 1.3, 256 - w, 322 + h * 1.3, 256 - w, 322);
  f.fillStyle = INK; f.fill(); f.clip(); ell(256, 322 + h * 1.05, w * .7, h * .45, '#ff6c86'); f.restore();
}
function face() {
  f.clearRect(0, 0, 512, 512);
  const L = 182, R = 330, Y = 272;
  ell(L - 40, 326, 27, 15, '#ff7d9288'); ell(R + 40, 326, 27, 15, '#ff7d9288');
  const eyes = (w, h) => [L, R].forEach(x => { ell(x, Y, w, h, INK); ell(x - w * .3, Y - h * .42, w * .34, w * .38, '#fff'); ell(x + w * .3, Y + h * .4, w * .17, w * .18, '#fff'); });
  if (mood === 'sleep') { [L, R].forEach(x => line(9, () => f.arc(x, Y - 6, 24, .35, 2.8))); ell(256, 334, 9, 11, INK); }
  else if (mood === 'happy') { [L, R].forEach(x => line(11, () => f.arc(x, Y + 14, 25, 3.5, 5.93))); mouth(34, 36); }
  else if (mood === 'love') { heart(L, Y, 30); heart(R, Y, 30); mouth(28, 28); }
  else if (mood === 'wow') { eyes(30, 34); ell(256, 344, 15, 21, INK); }
  else if (mood === 'boo') { eyes(33, 46); mouth(50, 62); }
  else if (mood === 'dizzy') { [L, R].forEach(x => line(7, () => { for (let a = 0; a < 15; a += .3) f.lineTo(x + Math.cos(a) * a * 2, Y + Math.sin(a) * a * 2); })); line(8, () => { f.moveTo(222, 340); f.bezierCurveTo(240, 320, 250, 360, 262, 338); f.bezierCurveTo(272, 322, 282, 352, 292, 336); }); }
  else if (mood === 'grumpy') { eyes(24, 28); line(11, () => { f.moveTo(L - 30, 226); f.lineTo(L + 26, 246); f.moveTo(R + 30, 226); f.lineTo(R - 26, 246); }); line(9, () => f.arc(256, 358, 24, 3.7, 5.7)); }
  else { if (blink) [L, R].forEach(x => line(9, () => { f.moveTo(x - 22, Y + 4); f.lineTo(x + 22, Y + 4); })); else eyes(26, 38); line(8, () => { f.moveTo(230, 322); f.quadraticCurveTo(243, 340, 256, 324); f.quadraticCurveTo(269, 340, 282, 322); }); }
  if (mutant) {
    ell(256, 200, 36, 27, INK);
    ell(256, 200, 29, 21, '#ddff54');
    ell(256, 200, 7, 18, INK);
    ell(249, 192, 5, 5, '#fff');
  }
  tex.needsUpdate = true;
}

/* материал */
const V = () => new THREE.Vector3(1, 1, 1);
const U = { time: { value: 0 }, sway: { value: 0 }, fade: { value: 0 }, look: { value: new THREE.Vector2() }, face: { value: tex }, shade: { value: V() }, rim: { value: V() }, glow: { value: 0 }, cell: { value: 2 }, mutation: { value: 0 } };
const FRAG = part => `
uniform sampler2D face; uniform vec3 shade, rim; uniform float fade, glow, cell, mutation; uniform vec2 look;
varying vec3 vN, vE, vP;
float bayer(vec2 p){ vec2 a=mod(floor(p),4.); float v=0.; vec2 b=mod(a,2.), c=floor(a/2.);
  v=(b.x!=b.y?2.:0.)+(b.y>0.?1.:0.); return (v*4.+(c.x!=c.y?2.:0.)+(c.y>0.?1.:0.)+.5)/16.; }
void main(){
  if (fade > bayer(gl_FragCoord.xy/cell)) discard;
  vec3 n = normalize(vN), e = normalize(vE); float nv = dot(n, e);
  if (nv < 0.) { gl_FragColor = vec4(mix(shade*.8, rim, glow*.4), 1.); return; }
  float l = dot(n, normalize(vec3(-.45,.75,.6)));
  vec3 c = mix(shade, vec3(1.), smoothstep(-.55,.45,l));
  float fr = pow(1.-nv, 2.6);
  c = mix(c, rim, fr*mix(.75,1.,glow));
  c += rim * glow * .1;
  float s = pow(max(dot(reflect(-normalize(vec3(-.5,.9,.8)), n), e), 0.), 60.); c += s*.35;
  c = mix(c, c * vec3(.55,1.,.32) + vec3(.02,.14,.08), mutation);
  ${part}
  gl_FragColor = vec4(c, 1.);
}`;
const FACE = `if (vP.z > 0.) { vec2 q = vec2((vP.x-look.x)*.5+.5, (vP.y-look.y+.6)*.5);
  if (q.x>0. && q.x<1. && q.y>0. && q.y<1.) { vec4 t = texture2D(face, q); c = c*(1.-t.a)+t.rgb; } }`;
const body = new THREE.Mesh(new THREE.PlaneGeometry(1, 1, 98, 50), new THREE.ShaderMaterial({
  uniforms: U, side: THREE.DoubleSide, fragmentShader: FRAG(FACE),
  vertexShader: `uniform float time, sway, mutation; varying vec3 vN, vE, vP;
vec3 P(vec2 q){ float a=q.x*6.2831853, v=q.y, r, y;
  if (v<.4){ float t=v/.4*1.5707963; r=sin(t); y=.3+cos(t); } else { float k=(v-.4)/.6; r=1.+.14*k*k; y=.3-1.42*k; }
  float h=smoothstep(.45,1.,v); h*=h; float w=sin(a*7.+time*1.6);
  r+=h*.09*w; y+=h*.12*w;
  y+=mutation*(.19*h*w+.05*sin(3.*a+time)*sin(v*3.14));
  vec3 p=vec3(sin(a)*r,y,cos(a)*r);
  p.x+=h*(sin(time*1.7+y*2.)*.09-sway*.55); p.z+=h*cos(time*1.3)*.07; return p; }
void main(){ vec2 q=vec2(uv.x, clamp(1.-uv.y,.004,1.)); vec3 p=P(q); float e=.004;
  vec3 n=cross(P(q+vec2(0.,e))-P(q-vec2(0.,e*.9)), P(q+vec2(e,0.))-P(q-vec2(e,0.)));
  vP=p; vN=normalMatrix*normalize(n); vec4 m=modelViewMatrix*vec4(p,1.); vE=-m.xyz; gl_Position=projectionMatrix*m; }`,
}));
body.frustumCulled = false; root.add(body);
const armMat = new THREE.ShaderMaterial({ uniforms: U, fragmentShader: FRAG(''),
  vertexShader: `varying vec3 vN, vE, vP; void main(){ vP=position; vN=normalMatrix*normal; vec4 m=modelViewMatrix*vec4(position,1.); vE=-m.xyz; gl_Position=projectionMatrix*m; }` });
const arms = [-1, 1].map(s => {
  const piv = new THREE.Group(); piv.position.set(s * .95, -.12, .22);
  const m = new THREE.Mesh(new THREE.SphereGeometry(.2, 32, 24), armMat); m.scale.set(1.55, .95, .95); m.position.x = s * .2; piv.add(m); root.add(piv); return piv;
});

/* лабораторные очки на лбу: когда призрак прячется, они остаются висеть */
const goggles = new THREE.Group(); root.add(goggles);
const frameM = new THREE.MeshStandardMaterial({ color: 0x2a2230, roughness: .35 }), strapM = new THREE.MeshStandardMaterial({ color: 0xff6a13, roughness: .8 }), lensM = new THREE.MeshStandardMaterial({ color: 0xffc23d, roughness: .08, metalness: .25 });
const rad = d => d * Math.PI / 180;
const strap = new THREE.Mesh(new THREE.TorusGeometry(.93, .045, 12, 90), strapM); strap.scale.z = 1.8; // спереди выше, сзади ниже
strap.rotation.x = Math.PI / 2 - rad(13); strap.position.set(0, .71, -.09); goggles.add(strap);
[-1, 1].forEach(s => {
  const h = new THREE.Group(), az = rad(21) * s, el = rad(37);
  h.position.set(Math.sin(az) * Math.cos(el), Math.sin(el), Math.cos(az) * Math.cos(el)).multiplyScalar(1.06);
  h.lookAt(h.position.clone().multiplyScalar(2)); h.position.y += .3;
  h.add(new THREE.Mesh(new THREE.TorusGeometry(.235, .07, 16, 48), frameM));
  const lens = new THREE.Mesh(new THREE.SphereGeometry(.225, 32, 20), lensM); lens.scale.z = .38; h.add(lens);
  goggles.add(h);
});

/* движение */
let tx = 0, ty = 0, rx = 0, ry = 0, spin = 0, vs = 0, drag = null, moved = 0, hop = 0, hidden = false, wave = 0, last = performance.now(), nextBlink = 2, moodTimer, active = last;
addEventListener('pointermove', e => {
  active = performance.now(); if (mood === 'sleep') api.mood('wow', 1200);
  const r = box.getBoundingClientRect();
  tx = Math.max(-1, Math.min(1, (e.clientX - r.left - r.width / 2) / (innerWidth * .4)));
  ty = Math.max(-1, Math.min(1, (e.clientY - r.top - r.height / 2) / (innerHeight * .5)));
  if (drag !== null) { const d = e.clientX - drag; drag = e.clientX; moved += Math.abs(d); spin += d * .012; vs = d * .6; }
}, { passive: true });
box.addEventListener('pointerdown', e => { drag = e.clientX || 1; moved = 0; try { box.setPointerCapture(e.pointerId); } catch {} });
const drop = () => { if (drag !== null && Math.abs(vs) > 14) api.mood('dizzy', 2200); drag = null; };
addEventListener('pointerup', drop); addEventListener('pointercancel', drop);
box.addEventListener('pointerenter', () => { wave = 1; });
box.addEventListener('click', e => { if (moved > 8) { moved = 0; return; } moved = 0; poke(); });

const api = window.Ghost = {
  snapshot() {
    // Полноразмерный кадр даже при свёрнутой сцене на телефоне.
    const size = Math.max(512, pixels);
    if (size === pixels) { renderer.render(scene, cam); return canvas; }
    renderer.setSize(size, size, false);
    renderer.render(scene, cam);
    const copy = document.createElement('canvas');
    copy.width = copy.height = size;
    copy.getContext('2d').drawImage(canvas, 0, 0);
    renderer.setSize(pixels, pixels, false);
    renderer.render(scene, cam);
    return copy;
  },
  tint(p, dark) {
    alarm = Scene.ph === 0;
    if (mutant !== (Scene.ph === 14)) {
      mutant = Scene.ph === 14;
      U.mutation.value = +mutant;
      face();
    }
    const v = (u, c, k = 1) => u.value.set(c[0] / 255 * k, c[1] / 255 * k, c[2] / 255 * k);
    v(U.shade, dark ? p.key.map((c, i) => c * .5 + p.far[i] * .35) : p.key.map(c => c * .62 + 255 * .3)); v(U.rim, p.key); U.glow.value = dark ? 1 : 0;
    const hex = c => (Math.round(c[0]) << 16) + (Math.round(c[1]) << 8) + Math.round(c[2]);
    lensM.color.setHex(hex(p.key)); strapM.color.setHex(hex(p.far)); lensM.emissive.setHex(hex(p.key)); lensM.emissiveIntensity = dark ? .55 : .12;
    if (alarm) { lensM.color.setHex(0xf53e0e); lensM.emissive.setHex(0xff3f00); lensM.emissiveIntensity = .55; }
  },
  mood(m, ms) { clearTimeout(moodTimer); mood = m; face(); if (ms) moodTimer = setTimeout(() => { mood = 'idle'; face(); }, ms); },
  hide(cb) { if (hidden) return; hidden = true; setTimeout(() => { hidden = false; hop = 1; cb && cb(); }, 1500); },
  beat() { hop = Math.max(hop, .6); active = performance.now(); },
  get hidden() { return hidden; },
};
let deadline = 0, previous = 0, slow = 0, recover = 0;
function tick(now) {
  requestAnimationFrame(tick);
  if (document.hidden) { last = now; previous = 0; return; }
  const moving = drag !== null || now - active < 850 || Math.abs(vs) > .05 || hop > .01 || hidden;
  const period = 1000 / (moving ? 60 : (calm || mood === 'sleep') ? 12 : 30);
  const gap = now - previous;
  previous = now;
  if (moving && gap < 120 && gap > 0) {
    slow = Math.max(0, slow + (gap > 27 ? 1 : -1));
    recover = gap < 20 ? recover + 1 : 0;
    if (slow >= 16 || recover >= 180) {
      quality = Math.max(.62, Math.min(1, quality + (slow >= 16 ? -.16 : .08)));
      slow = recover = 0; fit();
    }
  }
  if (now + 1 < Math.min(deadline, last + period)) return;
  deadline = deadline < now - period || deadline > now + period ? now + period : deadline + period;
  const dt = Math.min(.05, (now - last) / 1000), t = now / 1000; last = now;
  const k = 1 - Math.exp(-dt * 6);
  const pry = ry; ry += (tx * .55 - ry) * k; rx += (ty * .28 - rx) * k;
  if (!drag) { spin += vs * dt * .8; vs *= Math.exp(-dt * 3); const home = Math.round(spin / 6.28319) * 6.28319; if (Math.abs(vs) < 3) spin += (home - spin) * k * .7; }
  U.sway.value += (Math.max(-1, Math.min(1, (ry - pry) / Math.max(dt, .001) * .12 + vs * .03)) - U.sway.value) * k;
  U.time.value = calm ? 0 : t * 1.3;
  U.look.value.set(tx * .1, -ty * .09);
  U.fade.value += ((hidden ? 1.05 : 0) - U.fade.value) * (1 - Math.exp(-dt * 9)); if (!hidden && U.fade.value < .02) U.fade.value = 0;
  hop *= Math.exp(-dt * 6); wave *= Math.exp(-dt * .9);
  const bob = calm ? 0 : Math.sin(t * 1.6) * .07;
  root.position.y = -.06 + bob + hop * .16; root.scale.set(1 + hop * .05, 1 - hop * .06, 1 + hop * .05);
  root.rotation.set(rx, ry + spin, calm ? 0 : Math.sin(t * 1.1) * .03);
  const protect = alarm && !hidden ? 1 : 0;
  goggles.position.y += ((hidden ? -.25 : -.68 * protect) - goggles.position.y) * k;
  goggles.position.z += (.22 * protect - goggles.position.z) * k; goggles.rotation.z = hidden ? Math.sin(t * 9) * .06 : 0;
  arms[0].rotation.z = .45 + bob * 2 - (mood === 'boo' ? 1.1 : 0); arms[1].rotation.z = -.45 - bob * 2 + (mood === 'boo' ? 1.1 : 0) + wave * (1.1 + Math.sin(t * 11) * .35);
  if (mood === 'idle') {
    if (t > nextBlink) { blink = !blink; nextBlink = t + (blink ? .12 : 1.8 + Math.random() * 3); face(); }
    if (now - active > 30000) { mood = 'sleep'; face(); }
  }
  renderer.render(scene, cam);
}
fit(); face(); api.tint(Scene.pal, Scene.dark); requestAnimationFrame(tick);
})();
