(() => {
  const $ = id => document.getElementById(id);
  // Пример смены на два бокса. Интервалы в минутах от 10:00.
  const bays = [[[0,45],[105,165]], [[30,60],[135,180]]];
  const services = [
    ['Кузов', 30, [550,650,750,850]],
    ['Салон', 30, [450,500,600,700]],
    ['Воск', 15, [250,300,350,400]]
  ];
  const time = t => (10 + Math.floor(t / 60)) + ':' + String(t % 60).padStart(2, '0');
  function available(start, duration) {
    return bays.findIndex(schedule => schedule.every(([a,b]) => start >= b || start + duration <= a));
  }
  function setupWash() {
    const form = $('booking'), slots = $('slots'), car = $('car');
    const choices = services.map(([name, minutes], i) => {
      const row = document.createElement('label');
      row.innerHTML = '<input type="checkbox">' + name + ' · ' + minutes + ' мин <b></b>';
      $('services').append(row);
      const input = row.querySelector('input');
      input.checked = i === 0;
      return { input, cost: row.querySelector('b') };
    });
    let selected = null, duration, amount;
    function update() {
      duration = amount = 0;
      choices.forEach(({input, cost}, i) => {
        const [, minutes, prices] = services[i];
        const price = prices[car.selectedIndex];
        cost.textContent = price + ' ₽';
        if (input.checked) { duration += minutes; amount += price; }
      });
      const times = [];
      if (duration) for (let t = 0; t + duration <= 240; t += 15) {
        if (available(t, duration) >= 0) times.push(t);
      }
      if (!times.includes(selected)) selected = times[0] ?? null;
      slots.replaceChildren();
      for (const t of times) {
        const button = document.createElement('button');
        button.type = 'button'; button.textContent = time(t);
        button.setAttribute('aria-pressed', t === selected);
        button.onclick = () => {
          slots.querySelector('[aria-pressed=true]')?.setAttribute('aria-pressed', false);
          selected = t; button.setAttribute('aria-pressed', true);
        };
        slots.append(button);
      }
      if (!times.length) slots.textContent = duration ? 'Нет свободных боксов. Выбери меньше услуг или сбрось демо.' : 'Выбери услугу.';
      $('bill').textContent = amount + ' ₽  ·  ' + duration + ' мин';
      $('book').disabled = selected === null;
    }
    form.onchange = update;
    form.onsubmit = e => {
      e.preventDefault();
      if (selected === null) return;
      const bay = available(selected, duration);
      if (bay < 0) return update();
      bays[bay].push([selected, selected + duration]);
      $('receipt').textContent = '✓ Демо-запись создана\nЗавтра с ' + time(selected) + ' до ' + time(selected + duration) +
        '\nБокс №' + (bay + 1) + '  ·  ' + car.selectedOptions[0].textContent + '  ·  ' + amount + ' ₽';
      form.hidden = true;
      $('receipt').hidden = $('again').hidden = false;
      $('again').focus();
      Lab.unlock('wash');
    };
    $('again').onclick = () => {
      form.hidden = false;
      $('receipt').hidden = $('again').hidden = true;
      update(); car.focus();
    };
    $('resetWash').onclick = () => {
      bays.forEach(bay => bay.splice(2));
      form.reset(); choices[0].input.checked = true; selected = null;
      $('again').click();
    };
    update();
  }

  function setupCamera(actions) {
    const panel = $('acid-portfolio'), card = $('card'), ctx = card.getContext('2d');
    const poses = ['happy', 'love', 'wow', 'dizzy', 'boo', 'grumpy'];
    let pose = 0, original, timer;
    function capture() {
      if (!panel.open) return;
      const background = Scene.snapshot(), ghost = Ghost.snapshot();
      ctx.imageSmoothingEnabled = false;
      ctx.drawImage(background, 0, 0, 1000, 650);
      ctx.imageSmoothingEnabled = true;
      const size = ghost.tagName === 'IMG' ? 294 : 460;
      ctx.save();
      ctx.translate(500, 214);
      if (ghost.tagName === 'IMG') ctx.rotate([0,.16,-.16,.35,-.35,.08][pose]);
      ctx.drawImage(ghost, -size / 2, -size / 2, size, size);
      ctx.restore();
      ctx.fillStyle = getComputedStyle(document.documentElement).getPropertyValue('--ground');
      ctx.fillRect(0, 475, 1000, 175);
      ctx.fillStyle = '#fffdf3'; ctx.font = '700 84px Handjet, monospace';
      ctx.fillText('acid.dev', 46, 588);
      ctx.fillStyle = getComputedStyle(document.documentElement).getPropertyValue('--key');
      ctx.font = '600 52px Handjet, monospace';
      ctx.textAlign = 'right'; ctx.fillText('pH ' + Scene.ph, 952, 580); ctx.textAlign = 'left';
    }
    function preview() {
      $('colorValue').textContent = Scene.ph;
      $('saveCard').disabled = true;
      clearTimeout(timer);
      timer = setTimeout(() => requestAnimationFrame(() => {
        if (!panel.open) return;
        capture(); $('saveCard').disabled = false;
      }), 180);
    }
    $('color').oninput = () => { actions.setPh(+$('color').value, true); preview(); };
    $('lighting').onclick = () => { actions.setDark(!Scene.dark); preview(); };
    $('pose').onclick = () => { pose = (pose + 1) % poses.length; Ghost.mood(poses[pose]); preview(); };
    $('saveCard').onclick = () => {
      const a = document.createElement('a');
      a.download = 'acid-ph-' + Scene.ph + '.png';
      a.href = card.toDataURL('image/png'); a.click();
      Lab.unlock('photo');
    };
    panel.addEventListener('close', () => {
      clearTimeout(timer);
      actions.setPh(original.ph, true); actions.setDark(original.dark); Ghost.mood('idle');
    });
    return () => {
      actions.endParty();
      original = { ph: Scene.ph, dark: Scene.dark };
      $('color').value = Scene.ph;
      $('pose').textContent = $('ghost').querySelector('canvas').hidden ? 'Наклон' : 'Эмоция';
      Ghost.mood(poses[pose]);
      preview();
    };
  }
  window.Demos = { attach(actions) {
    setupWash();
    const camera = setupCamera(actions);
    document.querySelectorAll('[data-demo]').forEach(button => button.onclick = () => {
      Lab.open(button.dataset.demo);
      if (button.dataset.demo === 'acid-portfolio') camera();
    });
  } };
})();
