// Разделы, шкала pH, свет, реплики призрака, секрет
(() => {
const $ = s => document.querySelector(s), root = document.documentElement;
const store = { get(k) { try { return localStorage.getItem('acid.' + k); } catch { return null; } }, set(k, v) { try { localStorage.setItem('acid.' + k, v); } catch {} } };

/* пиксельные значки */
const ICONS = {
  tape: ['.##########.', '############', '#..........#', '#..##..##..#', '#..##..##..#', '#..........#', '############', '##........##'],
  trophy: ['..#######..','###########','#.#######.#','##.#####.##','.###...###.','....###....','.....#.....','....###....','..#######..'],
  play: ['##.....','####...','######.','#######','######.','####...','##.....'],
  danger: ['.....#.....','....###....','...##.##...','..###.###..','.#########.','####...####','###########'],
  star: ['....#....','...###...','#########','.#######.','..#####..','.###.###.','##.....##'],
  eye: ['...#####...','.##.....##.','#...###...#','#...###...#','.##.....##.','...#####...'],
  car: ['..#######..','.#.......#.','###########','##..###..##','###########','.##.....##.'],
  camera: ['...####...','##########','###....###','##..##..##','##..##..##','###....###','##########'],
  ghost: ['..######..', '.########.', '.########.', '##.####.##', '##.####.##', '##########', '##########', '##########', '#.##..##.#'],
  screen: ['############', '#..........#', '#.#........#', '#..#.......#', '#.#..###...#', '#..........#', '############', '....####....', '..########..'],
  mail: ['############', '##........##', '#.#......#.#', '#..#....#..#', '#...#..#...#', '#....##....#', '#..........#', '#..........#', '############'],
  wave: ['..#.........', '.###........', '.#.#....#...', '##.#...###..', '#..##..#.#..', '#...#.##.##.', '....#.#...#.', '....###...##', '.....#.....#'],
  bulb: ['...####...', '..#....#..', '.#......#.', '.#..##..#.', '.#..##..#.', '..#.##.#..', '...####...', '...####...', '....##....'],
  speaker: ['....#...#.', '...##....#', '.####..#.#', '#####...##', '#####...##', '#####...##', '.####..#.#', '...##....#', '....#...#.'],
};
document.querySelectorAll('[data-px]').forEach(el => {
  const rows = ICONS[el.dataset.px]; let d = '';
  rows.forEach((r, y) => [...r].forEach((c, x) => { if (c === '#') d += 'M' + x + ' ' + y + 'h1v1h-1z'; }));
  el.innerHTML = '<svg viewBox="0 0 ' + rows[0].length + ' ' + rows.length + '" shape-rendering="crispEdges" aria-hidden="true"><path fill="currentColor" d="' + d + '"/></svg>';
});

/* реплики */
const bubble = $('#bubble'); let typing, hush;
function say(text, ms = 4200) {
  clearInterval(typing); clearTimeout(hush); bubble.hidden = false; bubble.textContent = text;
  if (!Scene.calm) { let i = 0; bubble.textContent = ''; typing = setInterval(() => { bubble.textContent = text.slice(0, ++i); if (i >= text.length) clearInterval(typing); }, 24); }
  hush = setTimeout(() => { bubble.hidden = true; }, ms);
}

/* разделы */
const pages = ['about', 'projects', 'contacts', 'synth', 'content'];
let current = '';
function route(first) {
  const id = pages.includes(location.hash.slice(1)) ? location.hash.slice(1) : '';
  if (!first && id === current) return;
  if (current === 'synth' && !rave) Synth.stop();
  if (id && rave) endParty();
  document.querySelectorAll('dialog[open]:not(#studio)').forEach(panel => panel.close());
  pages.forEach(p => { $('#' + p).hidden = p !== id; });
  document.querySelectorAll('.tape').forEach(a => a.hash === '#' + id ? a.setAttribute('aria-current', 'page') : a.removeAttribute('aria-current'));
  root.classList.toggle('open', !!id);
  root.dataset.record = id;
  $('#stage').hidden = $('#intro').hidden = $('#scene').hidden = !!id;
  clearInterval(typing); clearTimeout(hush); bubble.hidden = true;
  Tapes.sync(id);
  Covers.show(id);
  Channel.setVisible(id === 'content');
  if (id) {
    const title = $('#' + id + ' h1');
    document.title = title.textContent + ' · acid.dev';
    title.focus({ preventScroll: true });
  } else {
    document.title = 'acid.dev';
    if (!first && current) $('#boomTab').focus({ preventScroll: true });
  }
  current = id;
  scrollTo(0, 0);
}
function home() {
  if (!location.hash) return;
  history.pushState(null, '', location.pathname + location.search);
  route();
}
if ('scrollRestoration' in history) history.scrollRestoration = 'manual';
addEventListener('hashchange', () => route());
document.addEventListener('click', e => {
  if (e.target.closest('a[href="#"]') && !e.metaKey && !e.ctrlKey && !e.shiftKey && !e.altKey) { e.preventDefault(); home(); }
  if (e.target.closest('.key,.x')) Synth.blip();
});
addEventListener('keydown', e => { if (e.key === 'Escape' && current && !document.querySelector('dialog[open]')) home(); });

/* призрак */
const POKES = [['boo', 'БУ!'], ['happy', 'Очки забыл, вернулся'], ['love', 'Ладно, ты мне нравишься'], ['grumpy', 'Я вообще-то работаю'], ['wow', 'Ты меня видишь?!'], ['happy', 'Потяни меня, покружимся']];
let pokes = 0;
$('#ghost').addEventListener('poke', () => {
  root.classList.add('touched');
  if (Ghost.hidden) { say('Эй, очки не трогай'); return; }
  bubble.hidden = true; Synth.blip(700, 90, .25);
  Ghost.hide(() => { const [m, t] = POKES[pokes++ % POKES.length]; Ghost.mood(m, 2600); say(t, 3200); Synth.blip(180, 640, .16); });
});

/* pH и свет */
const NAMES = ['кислота из аккумулятора', 'желудочный сок', 'лимон', 'уксус', 'томатный сок', 'чёрный кофе', 'молоко', 'чистая вода', 'морская вода', 'пищевая сода', 'мыло', 'нашатырь', 'известковая вода', 'отбеливатель', 'средство для труб'];
const ph = $('#ph'); let phTimer;
function setPh(v, quiet) {
  v = Math.round(v * 10) / 10;
  ph.value = $('#ph2').value = v; const n = Math.round(v), prev = Scene.ph;
  $('#phout').value = v;
  $('#phnum').textContent = 'pH ' + v; $('#phname').textContent = NAMES[n]; ph.setAttribute('aria-valuetext', 'pH ' + v + ', ' + NAMES[n]);
  const incident = v === 0 || v === 14;
  root.classList.toggle('alarm', v === 0);
  root.classList.toggle('mutant', v === 14);
  $('#hazard').hidden = !incident;
  if (incident) $('#hazard b').textContent = v === 0 ? 'АВАРИЯ' : 'КИСЛОТНЫЙ ДОЖДЬ';
  if (!quiet && incident && prev !== v) {
    Lab.unlock(v === 0 ? 'alarm' : 'mutant');
    Ghost.mood(v === 0 ? 'wow' : 'grumpy', 3300);
    say(v === 0 ? 'Ты что натворил?!' : 'Я вижу всё!', 3400);
    if (!Scene.calm) {
      Synth.blip(v === 0 ? 360 : 900, v === 0 ? 760 : 110, .48);
      if (v === 0) setTimeout(() => { if (Scene.ph === 0 && !document.hidden) Synth.blip(760, 360, .44); }, 440);
    }
  }
  Scene.set({ ph: +v });
  if (!quiet) { $('#phbox').classList.add('show'); clearTimeout(phTimer); phTimer = setTimeout(() => $('#phbox').classList.remove('show'), 1600); }
}
function choosePh(v) { stopRave(); setPh(v); store.set('ph', v); }
[ph, $('#ph2')].forEach(el => el.addEventListener('input', () => choosePh(+el.value)));
function setDark(on) { Scene.set({ dark: on }); $('#light').setAttribute('aria-pressed', on); $('#light').setAttribute('aria-label', on ? 'Включить свет' : 'Выключить свет'); }
$('#light').onclick = () => { const on = !Scene.dark; setDark(on); if (on) Lab.unlock('night'); store.set('dark', +on); Ghost.mood(on ? 'boo' : 'wow', 1800); say(on ? 'Зато я свечусь' : 'Ай, ярко', 2600); };
function setSound(on) { Synth.mute(!on); $('#sound').setAttribute('aria-pressed', on); $('#sound').setAttribute('aria-label', on ? 'Выключить звуки' : 'Включить звуки'); }
$('#sound').onclick = () => { const on = $('#sound').getAttribute('aria-pressed') !== 'true'; setSound(on); store.set('sound', +on); };

/* почта */
$('#copy').onclick = async e => {
  const b = e.currentTarget, mail = 'cryptonikgem@gmail.com'; let ok = true;
  try { await navigator.clipboard.writeText(mail); } catch { const t = document.createElement('textarea'); t.value = mail; document.body.append(t); t.select(); ok = document.execCommand('copy'); t.remove(); }
  b.textContent = ok ? 'Скопировано' : 'Не вышло, выдели вручную'; setTimeout(() => { b.textContent = 'Скопировать'; }, 2000);
};

/* новые репозитории подтягиваются сами */
fetch('https://api.github.com/users/cryptonikgem-sys/repos?per_page=100&sort=pushed').then(r => r.ok ? r.json() : []).then(list => {
  list.filter(r => !r.fork && !['washtime', 'acid-portfolio'].includes(r.name)).forEach(r => {
    const el = document.createElement('article'); el.className = 'project';
    const h = document.createElement('h3'), p = document.createElement('p'), a = document.createElement('a');
    h.textContent = r.name; p.textContent = r.description || r.language || ''; p.style.marginBottom = '16px';
    a.className = 'key'; a.href = r.html_url; a.target = '_blank'; a.rel = 'noopener'; a.textContent = 'Код на GitHub';
    el.append(h, p, a); $('#more').append(el);
  });
}).catch(() => {});

/* секрет: набрать acid или пять раз нажать на логотип */
let typed = '', taps = [], rave = null;
function stopRave() { if (rave) { clearInterval(rave.id); if (rave.music) Synth.stop(); const back = rave.ph; rave = null; return back; } }
function startRave() {
  if (current) home();
  if (rave) return;
  Lab.unlock('rave');
  const t0 = performance.now(), from = +ph.value, music = !Synth.playing; Synth.start(); Ghost.mood('love', 12000); say('КИСЛОТНАЯ ВЕЧЕРИНКА', 5000);
  rave = { ph: from, music, id: setInterval(() => {
    const t = (performance.now() - t0) / 12000;
    if (t >= 1) { setPh(stopRave(), true); return; }
    if (Scene.calm) return;
    setPh(Math.max(.1, Math.min(13.9, 7 - 7 * Math.cos(t * Math.PI * 2))), true); // один плавный проход по шкале
    if (Math.random() < .28) { const i = new Image(); i.src = 'img/ghost.svg'; i.alt = ''; i.className = 'flyer'; i.style.cssText = 'left:' + Math.random() * 94 + 'vw;--dx:' + (Math.random() * 200 - 100) + 'px;--dr:' + (Math.random() * 80 - 40) + 'deg'; document.body.append(i); setTimeout(() => i.remove(), 4100); }
  }, 90) };
}
addEventListener('keydown', e => { if (document.querySelector('dialog[open]') || !/^Key/.test(e.code) || e.ctrlKey || e.metaKey) return; typed = (typed + e.code[3]).slice(-4); if (typed === 'ACID') startRave(); });
$('#logo').addEventListener('click', () => { const n = Date.now(); taps = taps.filter(t => n - t < 2500).concat(n); if (taps.length >= 5) { taps = []; startRave(); } });

const saved = parseFloat(store.get('ph'));
setPh(saved >= 0 && saved <= 14 ? saved : 3, true); setDark(store.get('dark') === '1'); setSound(store.get('sound') !== '0');
function endParty() {
  const savedPh = stopRave();
  if (savedPh != null) setPh(savedPh, true);
}
Lab.attach({ ph: choosePh, rave: startRave, stop() { endParty(); Synth.stop(); } });
Demos.attach({ endParty, setDark, setPh });
route(true);
})();
