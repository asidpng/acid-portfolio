// Кислотный бас на 8 шагов. Фильтр зависит от pH
(() => {
const NOTES = [58, 55, 53, 51, 48, 46, 36], NAMES = ['си-бемоль', 'соль', 'фа', 'ми-бемоль', 'до', 'си-бемоль ниже', 'низкое до']; // MIDI, сверху вниз
const grid = document.getElementById('grid'), play = document.getElementById('play'), tempo = document.getElementById('tempo');
let pattern = [6, 4, 6, 3, 6, 1, 4, 5], ctx, out, timer, step = 0, next = 0, last = null;
let muted = false;

function audio() {
  if (!ctx) {
    ctx = new (window.AudioContext || window.webkitAudioContext)();
    out = ctx.createGain(); out.gain.value = muted ? 0 : .5;
    const comp = ctx.createDynamicsCompressor(); out.connect(comp); comp.connect(ctx.destination);
  }
  if (ctx.state === 'suspended') ctx.resume();
  return ctx;
}
function env(node, t, peak, len) { node.gain.setValueAtTime(peak, t); node.gain.exponentialRampToValueAtTime(.001, t + len); }
function bass(t, midi, accent, len) {
  const o = ctx.createOscillator(), fl = ctx.createBiquadFilter(), g = ctx.createGain(), hz = 440 * 2 ** ((midi - 69) / 12);
  o.type = 'sawtooth'; o.frequency.setValueAtTime(last || hz, t); o.frequency.exponentialRampToValueAtTime(hz, t + .04); last = hz;
  const acid = 1 - Scene.ph / 14; // 1 = самая кислая
  fl.type = 'lowpass'; fl.Q.value = 6 + acid * 16;
  const top = 380 + acid * acid * 3600 * (accent ? 1.4 : 1);
  fl.frequency.setValueAtTime(top, t); fl.frequency.exponentialRampToValueAtTime(140, t + len * 1.5);
  env(g, t, accent ? .42 : .3, len * 1.6);
  o.connect(fl).connect(g).connect(out); o.start(t); o.stop(t + len * 1.7);
}
function kick(t) { const o = ctx.createOscillator(), g = ctx.createGain(); o.frequency.setValueAtTime(150, t); o.frequency.exponentialRampToValueAtTime(42, t + .12); env(g, t, .8, .28); o.connect(g).connect(out); o.start(t); o.stop(t + .3); }
let noise;
function hat(t) {
  if (!noise) { noise = ctx.createBuffer(1, 4000, ctx.sampleRate); const d = noise.getChannelData(0); for (let i = 0; i < 4000; i++) d[i] = Math.random() * 2 - 1; }
  const s = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain(); s.buffer = noise; f.type = 'highpass'; f.frequency.value = 7000; env(g, t, .16, .06); s.connect(f).connect(g).connect(out); s.start(t);
}
function schedule() {
  const len = 60 / tempo.value / 4;
  if (next < ctx.currentTime) next = ctx.currentTime + .03; // вкладка спала
  while (next < ctx.currentTime + .12) {
    const s = step, n = pattern[s];
    if (n != null) bass(next, NOTES[n], s % 4 === 3, len);
    if (s % 4 === 0) kick(next); if (s % 4 === 2) hat(next);
    setTimeout(() => { if (!timer) return; show(s); if (s % 4 === 0) Ghost.beat(); }, (next - ctx.currentTime) * 1000);
    next += len; step = (step + 1) % 8;
  }
}
function show(s) { grid.querySelectorAll('button').forEach(b => b.classList.toggle('now', +b.dataset.s === s)); }
function start() { if (timer) return; audio(); step = 0; next = ctx.currentTime + .05; timer = setInterval(schedule, 30); play.textContent = 'Стоп'; play.setAttribute('aria-pressed', true); }
function stop() { clearInterval(timer); timer = null; show(-1); play.textContent = 'Играть'; play.setAttribute('aria-pressed', false); }

NOTES.forEach((_, n) => { for (let s = 0; s < 8; s++) { const b = document.createElement('button'); b.dataset.n = n; b.dataset.s = s; b.setAttribute('aria-label', 'Шаг ' + (s + 1) + ', ' + NAMES[n]); grid.append(b); } });
function paint() { grid.querySelectorAll('button').forEach(b => b.setAttribute('aria-pressed', pattern[b.dataset.s] === +b.dataset.n)); }
grid.addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; const s = +b.dataset.s, n = +b.dataset.n; pattern[s] = pattern[s] === n ? null : n; paint(); if (!timer && pattern[s] != null) { audio(); bass(ctx.currentTime + .01, NOTES[n], true, .14); } });
play.onclick = () => timer ? stop() : start();
document.getElementById('dice').onclick = () => { pattern = pattern.map((_, i) => i === 0 ? 6 : Math.random() < .18 ? null : Math.random() < .35 ? 6 : Math.floor(Math.random() * 7)); paint(); start(); };
tempo.oninput = () => { document.getElementById('bpm').value = tempo.value; };
paint();

window.Synth = {
  start, stop, get playing() { return !!timer; },
  latch(force = 1) {
    if (muted || !(window.AudioContext || window.webkitAudioContext)) return;
    const ac = audio(), n = Math.round(ac.sampleRate * .055);
    const buffer = ac.createBuffer(1, n, ac.sampleRate), samples = buffer.getChannelData(0);
    for (let i=0; i<n; i++) samples[i]=(Math.random()*2-1)*Math.exp(-7*i/n);
    for (const [offset, tone, level] of [[0, 1700, .45], [.035, 490, .78]]) {
      const src=ac.createBufferSource(), filter=ac.createBiquadFilter(), gain=ac.createGain();
      src.buffer=buffer;
      filter.type='lowpass'; filter.frequency.value=tone; filter.Q.value=4;
      gain.gain.value=force*level;
      src.connect(filter).connect(gain).connect(out);
      src.start(ac.currentTime+offset);
    }
  },
  mute(m) { muted = m; if (out) out.gain.value = m ? 0 : .5; },
  blip(a = 520, b = 260, len = .09) { if (muted) return; audio(); const t = ctx.currentTime, o = ctx.createOscillator(), g = ctx.createGain(); o.type = 'square'; o.frequency.setValueAtTime(a, t); o.frequency.exponentialRampToValueAtTime(b, t + len); env(g, t, .09, len); o.connect(g).connect(out); o.start(t); o.stop(t + len); },
};
})();
