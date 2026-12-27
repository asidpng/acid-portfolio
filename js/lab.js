// Общий журнал достижений и локальная консоль. Ввод не исполняется как код.
(() => {
  const $ = id => document.getElementById(id);
  const items = {
    boo: ['Пойман с поличным', 'Коснись призрака.', 'ghost'],
    night: ['Ночная смена', 'Выключи свет на заводе.', 'bulb'],
    alarm: ['Техника безопасности', 'Опусти pH до нуля.', 'danger'],
    mutant: ['Кислотный дождь', 'Подними pH до 14.', 'eye'],
    bass: ['Саундчек', 'Запусти бас на кассете «Кислота».', 'wave'],
    rave: ['После смены', 'Найди секрет в «Кислоте».', 'star'],
    wash: ['Без очереди', 'Запишись на мойку в демо WashTime.', 'car'],
    photo: ['На память', 'Сохрани открытку в фотобудке.', 'camera'],
    shell: ['Системный доступ', 'Открой терминал.', 'screen']
  };
  const earned = new Set();
  try {
    const saved = JSON.parse(localStorage.getItem('acid.badges') || '[]');
    if (Array.isArray(saved)) for (const id of Object.keys(items)) if (saved.includes(id)) earned.add(id);
  } catch {}
  const total = Object.keys(items).length;
  let timeout;
  function refresh() {
    $('score').textContent = earned.size + '/' + total;
    $('trophy').setAttribute('aria-label', 'Достижения, открыто ' + earned.size + ' из ' + total);
    document.querySelector('.progress').style.setProperty('--done', earned.size / total * 100 + '%');
    for (const li of $('collection').children) {
      const won = earned.has(li.dataset.id);
      li.classList.toggle('won', won);
      li.querySelector('em').textContent = won ? '✓' : '·';
      li.querySelector('em').setAttribute('aria-label', won ? 'Открыто' : 'Не открыто');
    }
  }
  function unlock(id) {
    if (earned.has(id)) return;
    earned.add(id);
    try { localStorage.setItem('acid.badges', JSON.stringify([...earned])); } catch {}
    refresh();
    $('trophy').classList.add('new');
    const toast = $('toast');
    (document.querySelector('dialog[open]') || document.body).append(toast);
    toast.textContent = '★ ' + items[id][0] + '  ·  ' + earned.size + '/' + total;
    toast.hidden = false;
    clearTimeout(timeout);
    timeout = setTimeout(() => { toast.hidden = true; }, 2450);
  }
  for (const [id, [name, hint, icon]] of Object.entries(items)) {
    const li = document.createElement('li');
    li.dataset.id = id;
    li.innerHTML = '<i data-px="' + icon + '"></i><div><b>' + name + '</b><p>' + hint + '</p></div><em></em>';
    $('collection').append(li);
  }
  refresh();

  function open(id) {
    document.querySelector('dialog[open]')?.close();
    const panel = $(id);
    if (id === 'badges') $('trophy').classList.remove('new');
    panel.showModal();
    panel.querySelector('.body').scrollTop = 0;
  }
  document.querySelectorAll('dialog:not(#studio)').forEach(panel => {
    panel.querySelector('.x').onclick = () => panel.close();
    panel.addEventListener('click', e => {
      if (e.target !== panel) return;
      const r = panel.getBoundingClientRect();
      if (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom) panel.close();
    });
    panel.addEventListener('close', () => {
      if (panel.contains($('toast'))) document.body.append($('toast'));
    });
  });
  $('trophy').onclick = () => open('badges');
  $('ghost').addEventListener('poke', () => unlock('boo'));
  for (const id of ['play', 'dice']) $(id).addEventListener('click', () => {
    if (Synth.playing) unlock('bass');
  });

  function attach(actions) {
    const terminal = $('terminal'), input = $('cmd'), log = $('history');
    function print(line) {
      const row = document.createElement('div');
      row.textContent = line;
      log.append(row);
      if (log.children.length > 60) log.firstChild.remove();
      log.scrollTop = log.scrollHeight;
    }
    function toggle() {
      if (terminal.open) return terminal.close();
      open('terminal');
      unlock('shell');
      input.focus();
      log.scrollTop = log.scrollHeight;
    }
    $('consoleKey').onclick = toggle;
    addEventListener('keydown', e => {
      if (e.repeat || e.altKey || e.ctrlKey || e.metaKey || e.isComposing) return;
      if (e.code !== 'Backquote' && !['`','~','ё','Ё'].includes(e.key)) return;
      if (document.querySelector('dialog[open]') && !terminal.open && !$('badges').open) return;
      e.preventDefault();
      toggle();
    });
    print('ACID OS  /  лаборатория 07\nВведи help для списка команд.');
    function run(line) {
      const cmd = line.trim().toLowerCase();
      if (!cmd) return;
      print('acid> ' + line);
      if (cmd === 'help') return print('ph 0…14    изменить среду\nlight      сменить свет\nrave       вечеринка\nstop       остановить звук и вечеринку\nprojects   открыть проекты\nbadges     достижения\nclear      очистить экран\nexit       выйти');
      if (cmd === 'exit') return terminal.close();
      if (cmd === 'clear') return log.replaceChildren();
      if (cmd === 'badges') return open('badges');
      if (cmd === 'projects') { terminal.close(); location.hash = 'projects'; return; }
      if (cmd === 'stop') { actions.stop(); return print('Воспроизведение остановлено.'); }
      if (cmd === 'light') { $('light').click(); return print(Scene.dark ? 'Ночь' : 'День'); }
      if (cmd === 'rave') { terminal.close(); return actions.rave(); }
      if (cmd === 'ph') return print('pH ' + Scene.ph);
      if (cmd.startsWith('ph ')) {
        const val = cmd.slice(3).trim().replace(',', '.');
        if (!/^\d{1,2}(\.\d)?$/.test(val) || Number(val) > 14) return print('Укажи pH от 0 до 14 с шагом 0,1.');
        actions.ph(Number(val));
        terminal.close();
        return;
      }
      print('Не знаю такую команду. Набери help.');
    }
    $('command').onsubmit = e => { e.preventDefault(); const line = input.value; input.value = ''; run(line); };
    $('shortcuts').onclick = e => { if (e.target.matches('button')) run(e.target.textContent); };
  }
  window.Lab = { attach, open, unlock };
})();
