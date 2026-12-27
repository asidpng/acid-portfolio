// Все способы выбора кассет используют тот же hash-маршрут.
(() => {
  const tapes = [...document.querySelectorAll('#tapes .tape')];
  const root = document.documentElement;
  const deck = document.getElementById('deck'), bay = document.getElementById('bay');
  const hint = document.getElementById('hint');
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  let drag, machine, current, suppress = 0;
  const reel = x => `<g transform="translate(${x} 79)">
    <circle r="16" stroke="#18151a" stroke-width="3" fill="#ddd5c8"/>
    <g class="reel"><circle r="10.5" stroke="#fff9e9" stroke-width="4" fill="#252127"/>
    <circle r="9" stroke="#fff9e9" stroke-width="6" stroke-dasharray="4.7 4.725" fill="none"/></g></g>`;
  const screws = [[10,10],[218,10],[10,130],[218,130],[114,119]].map(([x,y]) =>
    `<g transform="translate(${x} ${y}) rotate(${x-y})"><circle r="4.7" fill="#a69c90" stroke="#17131a" stroke-width="2"/><path d="M-3 0H3M0-3V3" stroke="#241e22" stroke-width="1.5"/></g>`).join('');
  tapes.forEach((tape,i) => {
    const name = tape.textContent;
    tape.setAttribute('aria-label',name);
    tape.innerHTML = `<svg viewBox="0 0 228 142" aria-hidden="true">
      <rect x="3" y="6" width="222" height="134" rx="9" fill="#17121b" stroke="#17121b" stroke-width="4"/>
      <rect x="2" y="2" width="224" height="133" rx="9" fill="currentColor" stroke="#19141b" stroke-width="4"/>
      <rect x="6" y="6" width="216" height="125" rx="6" fill="none" stroke="#ffffff52" stroke-width="3"/>
      <path d="M6 17v101m216-101v101" stroke="#17121b" stroke-width="6" stroke-dasharray="1 3" opacity=".36"/>
      <rect x="14" y="12" width="200" height="95" rx="7" fill="#fff6dc" stroke="#231c23" stroke-width="3"/>
      <path d="M16 53H212V99Q212 105 205 105H23Q16 105 16 99Z" fill="#2a232c"/>
      <path d="M16 65H212M16 73H212M16 81H212" stroke="currentColor" stroke-width="6"/>
      <path d="M16 89H212" stroke="#fff6dc" stroke-width="3"/>
      <rect x="21" y="20" width="23" height="24" rx="3" fill="currentColor" stroke="#241c22" stroke-width="2"/>
      <text x="32.5" y="39" text-anchor="middle" fill="#151318" font-size="18" font-family="monospace" font-weight="bold">A</text>
      <path d="M52 47H204" stroke="#9e8d7f" stroke-width="1.5"/>
      <text x="128" y="41" text-anchor="middle" fill="#241923" font-family="Pangolin, sans-serif" font-size="${i===4?23:26}">${name}</text>
      <rect x="44" y="56" width="140" height="46" rx="22" fill="#15131a" stroke="#63565a" stroke-width="2"/>
      <rect x="89" y="66" width="50" height="26" rx="3" fill="#928280"/>
      <path d="M90 67H107Q114 79 107 91H90ZM138 67H131Q126 79 131 91H138Z" fill="#38272b"/>
      <path d="M92 68H136" stroke="#fff4dd" stroke-dasharray="2 4" stroke-width="4"/>
      <path d="M90 83L114 66H124L94 91H90Z" fill="#fff4dd" opacity=".22"/>
      ${reel(66)}${reel(162)}
      <text x="188" y="101" font-size="12" font-family="monospace" fill="#fff6dc">0${i+1}</text>
      <path d="M42 135L49 112H179L186 135Z" fill="#231c2455" stroke="#231c24" stroke-width="2.5"/>
      <path d="M51 115H177" stroke="#ffffff80" stroke-width="2"/>
      <g fill="#211b23"><circle cx="65" cy="126" r="5"/><circle cx="163" cy="126" r="5"/>
      <rect x="81" y="122" width="10" height="8" rx="2"/><rect x="137" y="122" width="10" height="8" rx="2"/></g>
      ${screws}</svg>`;
  });
  function visual(tape) {
    const el = document.createElement('span');
    el.className = 'replica ' + tape.classList[1];
    el.setAttribute('aria-hidden','true');
    el.append(tape.firstElementChild.cloneNode(true));
    return el;
  }
  function sync(id) {
    const tape = tapes.find(t => t.hash === '#' + id);
    if (machine && machine.tape !== tape) { machine.anim.cancel(); machine = null; }
    current = tape;
    bay.replaceChildren();
    if (tape) bay.append(visual(tape));
    deck.classList.toggle('loaded',!!tape);
    deck.setAttribute('aria-label',tape ? 'Извлечь кассету «' + tape.getAttribute('aria-label') + '»' : 'Магнитофон. Перетащи сюда кассету');
    hint.firstChild.nodeValue = tape ? 'Извлечь' : 'Вставь кассету';
  }
  function floating(tape) {
    const el = visual(tape), rect = tape.getBoundingClientRect();
    el.classList.add('floating');
    Object.assign(el.style,{left:rect.left+'px',top:rect.top+'px',width:rect.width+'px'});
    document.body.append(el);
    return el;
  }
  function travel(el, dest, duration) {
    const r=el.getBoundingClientRect(), end=dest.getBoundingClientRect();
    const transform = 'translate('+(end.left-r.left)+'px,'+(end.top-r.top)+'px) scale('+end.width/r.width+')';
    const anim = el.animate([{transform:'none'},{transform}],{duration:reduced.matches?0:duration,easing:'cubic-bezier(.3,.75,.3,1)',fill:'forwards'});
    anim.oncancel = () => el.remove();
    anim.onfinish = () => el.remove();
    return anim;
  }
  function load(tape, el) {
    if (machine) { el?.remove(); return; }
    if (!el) el=floating(tape);
    if (current && current!==tape) {
      const eject=visual(current), rect=bay.getBoundingClientRect();
      eject.classList.add('floating');
      Object.assign(eject.style,{left:rect.left+'px',top:rect.top+'px',width:rect.width+'px'});
      document.body.append(eject);
      bay.replaceChildren();
      travel(eject,current,240);
    }
    const anim=travel(el,bay,290);
    machine={tape,anim};
    tape.classList.add('picked');
    deck.classList.add('ready');
    const clear=()=>{ el.remove();tape.classList.remove('picked');deck.classList.remove('ready');machine=null; };
    anim.oncancel=clear;
    anim.onfinish=()=>{
      clear();
      if(location.hash!==tape.hash) location.hash=tape.hash;
      else sync(tape.hash.slice(1));
      deck.animate([{transform:'translateY(3px)'},{transform:'none'}],{duration:reduced.matches?0:185});
    };
    Synth.blip(190,72,.075);
  }
  function over(e) {
    const b=deck.getBoundingClientRect(), pad=e.pointerType==='touch'?24:10;
    return e.clientX>b.left-pad && e.clientX<b.right+pad && e.clientY>b.top-pad && e.clientY<b.bottom+pad;
  }
  function cancel() {
    if(!drag) return;
    const {tape,el}=drag;
    drag=null;
    tape.classList.remove('picked');
    root.classList.remove('carrying');
    deck.classList.remove('ready');
    if(el) travel(el,tape,210);
  }
  for(const tape of tapes) {
    tape.addEventListener('dragstart',e=>e.preventDefault());
    tape.addEventListener('pointerdown',e=>{
      if(machine || drag || !e.isPrimary || e.button!==0 || e.metaKey || e.ctrlKey || e.shiftKey) return;
      suppress=0;
      drag={tape,id:e.pointerId,x:e.clientX,y:e.clientY};
      tape.setPointerCapture(e.pointerId);
    });
    tape.addEventListener('pointermove',e=>{
      if(drag?.id!==e.pointerId) return;
      if(!drag.el) {
        if(Math.hypot(e.clientX-drag.x,e.clientY-drag.y)<6) return;
        drag.el=floating(tape);
        tape.classList.add('picked'); root.classList.add('carrying');
      }
      const el=drag.el;
      el.style.left=e.clientX-el.offsetWidth/2+'px';
      el.style.top=e.clientY-el.offsetHeight/2+'px';
      deck.classList.toggle('ready',over(e));
    });
    tape.addEventListener('pointerup',e=>{
      if(drag?.id!==e.pointerId) return;
      if(!drag.el) {drag=null;return;}
      suppress=performance.now()+450;
      if(!over(e)) return cancel();
      const el=drag.el; drag=null;
      root.classList.remove('carrying');
      load(tape,el);
    });
    for(const event of ['pointercancel','lostpointercapture']) tape.addEventListener(event,e=>{if(drag?.id===e.pointerId) cancel();});
    tape.addEventListener('click',e=>{
      if(e.metaKey||e.ctrlKey||e.shiftKey||e.altKey) return;
      e.preventDefault();
      if(e.detail && performance.now()<suppress) return;
      load(tape);
    });
  }
  addEventListener('blur',cancel);
  addEventListener('keydown',e=>{if(e.key==='Escape' && (drag||machine)){e.stopImmediatePropagation();cancel();machine?.anim.cancel();}});
  deck.onclick=()=>{
    if(machine || drag) return;
    if(!current) { tapes[0].focus(); return; }
    const el=visual(current), b=bay.getBoundingClientRect();
    el.classList.add('floating');
    Object.assign(el.style,{left:b.left+'px',top:b.top+'px',width:b.width+'px'});
    document.body.append(el);
    travel(el,current,250);
    document.querySelector(current.hash+' .x').click();
  };
  window.Tapes={sync};
})();
