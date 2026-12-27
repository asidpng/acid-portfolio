(() => {
  const $ = id => document.getElementById(id);
  const studio=$('studio'), tab=$('boomTab'), deck=$('deck'), bay=$('bay');
  const tapes = [...document.querySelectorAll('#tapes .tape')];
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const screws = [[13,13],[307,13],[13,188],[307,188],[160,171]].map(([x,y]) =>
    `<use href="#bolt" transform="translate(${x} ${y}) rotate(${x-y}) scale(1.34)"/>`).join('');
  function reel(x) {
    return `<g transform="translate(${x} 111)">
      <circle r="26" fill="#141113" stroke="#494440" stroke-width="2"/>
      <circle r="21" fill="url(#alloy)" stroke="#eee8d7" stroke-width="2"/>
      <g class="reel">
        <circle r="13" fill="#17161a" stroke="#eeeae2" stroke-width="6" stroke-dasharray="6.8 6.81"/>
        <circle r="18" fill="none" stroke="#88867b" stroke-width="2.5" stroke-dasharray="9.4 9.45"/>
      </g></g>`;
  }
  tapes.forEach((tape,i) => {
    const name=tape.textContent;
    tape.setAttribute('aria-label',name);
    tape.innerHTML=`<svg viewBox="0 0 320 205" aria-hidden="true">
      <rect x="1" y="6" width="318" height="198" rx="12" fill="#09080a"/>
      <rect x="2" y="2" width="316" height="196" rx="11" fill="url(#bakelite)" stroke="#09090b" stroke-width="3"/>
      <rect x="5" y="5" width="310" height="189" rx="9" fill="currentColor" opacity=".21"/>
      <rect x="6" y="6" width="308" height="188" rx="8" fill="url(#grain)" stroke="#fff" stroke-opacity=".23"/>
      <path d="M12 4H305" stroke="#fff" opacity=".45" stroke-width="2"/>
      <path d="M11 24v152m298-152v152" stroke="#0f0d10" stroke-width="15" stroke-dasharray="2 2.5"/>
      <rect x="19" y="15" width="282" height="140" rx="12" fill="#131114" stroke="#a3978a" stroke-width="1.5"/>
      <rect x="22" y="18" width="276" height="133" rx="9" fill="#f3ecd9"/>
      <rect x="22" y="18" width="276" height="133" rx="9" fill="currentColor" opacity=".15"/>
      <path d="M22 72H298V142Q298 151 289 151H31Q22 151 22 142Z" fill="currentColor"/>
      <path d="M22 86H298V131H22Z" fill="#17161a"/>
      <path d="M22 94H298M22 104H298M22 114H298M22 124H298" stroke="currentColor" stroke-width="6"/>
      <rect x="31" y="27" width="35" height="36" rx="4" fill="currentColor" stroke="#29252a" stroke-width="2"/>
      <g fill="#211e21">
        <text x="48" y="55" font-family="Arial,sans-serif" font-weight="900" font-size="27" text-anchor="middle">A</text>
        <text x="181" y="56" text-anchor="middle" font-family="Pangolin, sans-serif" font-size="${i===4?32:36}" transform="rotate(-1 181 56)">${name}</text>
        <path d="M74 63H289" stroke="#8c8376"/>
        <text x="29" y="146" font-size="14" font-weight="900" font-family="Arial,sans-serif">0${i+1}</text>
        <text x="267" y="146" font-size="14" font-weight="900" font-family="Arial,sans-serif">C60</text>
      </g>
      <rect x="55" y="77" width="210" height="68" rx="33" fill="#080809" stroke="#d7ccba" stroke-width="2"/>
      <rect x="59" y="81" width="202" height="60" rx="30" fill="url(#bakelite)"/>
      <rect x="123" y="90" width="74" height="40" rx="4" fill="#91877b" stroke="#090909" stroke-width="3"/>
      <path d="M124 91H${149+i*6}q7 19 0 38H124ZM196 91H${188-i*3}q-6 19 0 38H196Z" fill="#2f201e"/>
      <path d="M125 95h70" stroke="#ede2c9" stroke-width="5" stroke-dasharray="1.5 5.5"/>
      <rect x="123" y="91" width="74" height="39" fill="url(#lens)"/>
      ${reel(90)}${reel(230)}
      <g font-family="monospace" font-size="9" font-weight="bold" fill="#d2cbc0">
        <text x="22" y="172">ACID</text><text x="22" y="183">TYPE I</text><text x="265" y="172">NR OFF</text>
      </g>
      <path d="M61 197l10-37h178l10 37Z" fill="url(#bakelite)" stroke="#121115" stroke-width="3"/>
      <path d="M62 197l10-35h176l10 35Z" fill="url(#grain)"/>
      <path d="M72 162H248" stroke="#93918b" stroke-width="1.5"/>
      <g fill="#09080b" stroke="#64625c" stroke-width="1.8"><circle cx="92" cy="183" r="8"/><circle cx="228" cy="183" r="8"/>
        <rect x="113" y="177" width="16" height="12" rx="3"/><rect x="191" y="177" width="16" height="12" rx="3"/></g>
      <rect x="6" y="6" width="308" height="188" rx="8" fill="url(#lens)" opacity=".55"/>
      ${screws}</svg>`;
  });

  // На обложке, в деке и в полёте используется одна и та же кассета.
  function visual(tape) {
    const el=document.createElement('span');
    el.className='replica '+tape.classList[1];
    el.setAttribute('aria-hidden','true');
    el.append(tape.firstElementChild.cloneNode(true));
    return el;
  }
  let current, drag, busy=false, session=0, suppress=0;
  const name=tape=>tape.getAttribute('aria-label');
  const timing=ms=>reduced.matches?0:ms;
  const pause=ms=>new Promise(resolve=>setTimeout(resolve,timing(ms)));
  function move(el,frames,duration,easing='cubic-bezier(.25,.78,.28,1)') {
    return el.animate(frames,{duration:timing(duration),easing,fill:'both'});
  }
  function flight(tape,rect) {
    const el=visual(tape);
    el.classList.add('floating');
    Object.assign(el.style,{left:rect.left+'px',top:rect.top+'px',width:rect.width+'px'});
    studio.append(el);
    return el;
  }
  function relative(from,to) {
    return 'translate('+(to.left-from.left)+'px,'+(to.top-from.top)+'px) scale('+to.width/from.width+')';
  }
  function showTape(tape) {
    bay.replaceChildren();
    if(tape) bay.append(visual(tape));
    deck.classList.toggle('loaded',!!tape);
    deck.setAttribute('aria-label',tape?'Извлечь кассету «'+name(tape)+'»':'Магнитофон. Вставь кассету');
  }
  function sync(id) {
    if(studio.open) close();
    current=tapes.find(t=>t.hash==='#'+id);
    showTape(current);
    if(current) {
      const art=$(id).querySelector('.artwork');
      if(!art.firstElementChild) art.append(visual(current));
    }
  }
  function close() {
    session++;
    busy=false; drag=null;
    studio.classList.remove('carrying','busy');
    studio.querySelectorAll('.floating').forEach(el=>el.remove());
    tapes.forEach(t=>t.classList.remove('picked'));
    deck.classList.remove('ready','unlatched','running');
    deck.getAnimations({subtree:true}).forEach(a=>{if(a instanceof Animation && !a.animationName && !a.transitionProperty)a.cancel();});
    studio.close();
    showTape(current);
  }
  function openStudio(){
    session++;
    const origin=current ? $('switchTape') : tab.querySelector('svg');
    const start=origin.getBoundingClientRect();
    studio.showModal();
    const end=deck.getBoundingClientRect();
    const intro=move(deck,[{transform:relative(end,start)},{transform:'none'}],510);
    (current||tapes[0]).focus({preventScroll:true});
    return intro.finished.then(()=>intro.cancel(),()=>{});
  }
  tab.onclick=openStudio;
  $('switchTape').onclick=openStudio;
  document.querySelectorAll('.artwork').forEach(btn=>btn.onclick=openStudio);
  // Быстрые ссылки тоже проходят через деку. Esc прерывает переход.
  document.querySelectorAll('[data-load]').forEach(link=>link.onclick=async e=>{
    if(e.ctrlKey||e.metaKey||e.shiftKey||e.altKey) return;
    const tape=tapes.find(t=>t.hash===link.hash);
    if(!tape) return;
    e.preventDefault();
    const opened=openStudio(), token=session;
    await opened;
    if(session===token && !busy && !drag && studio.open) load(tape);
  });
  $('leaveStudio').onclick=close;
  studio.addEventListener('cancel',e=>{e.preventDefault();close();});

  // Дверца наклоняется вперёд. Кассета проходит через верхнюю кромку под стекло.
  async function eject(token) {
    const old=bay.firstElementChild;
    if(!old) return;
    deck.classList.remove('loaded');
    await move(old,[{transform:'none'},{transform:'translateY(-108%)'}],270).finished;
    if(token!==session) return;
    const rect=old.getBoundingClientRect();
    const el=flight(current,rect);
    bay.replaceChildren();
    const anim=move(el,[{transform:'none'},{transform:relative(rect,current.getBoundingClientRect())}],360);
    anim.onfinish=()=>el.remove();
  }
  async function load(tape,el) {
    if(busy) return;
    const token=session;
    busy=true;
    studio.classList.add('busy');
    if(tape) {
      el ||= flight(tape,tape.getBoundingClientRect());
      tape.classList.add('picked');
    }
    try {
      Synth.latch(.45);
      deck.classList.add('unlatched');
      await pause(260);
      if(token!==session) return;
      await eject(token);
      if(token!==session) return;
      if(tape) {
        const insert=visual(tape);
        insert.style.visibility='hidden';
        insert.style.transform='translateY(-108%)';
        bay.append(insert);
        const start=el.getBoundingClientRect(), end=insert.getBoundingClientRect();
        // Сначала выравниваем кассету над декой, затем опускаем её в паз.
        await move(el,[{transform:'none'},{transform:relative(start,end)+' scaleY('+end.height*start.width/(start.height*end.width)+')'}],340).finished;
        if(token!==session) return;
        el.remove();
        insert.style.visibility='';
        insert.style.transform='';
        await move(insert,[{transform:'translateY(-108%)'},{transform:'translateY(-4%)',offset:.83},{transform:'none'}],365,'cubic-bezier(.42,0,.7,1)').finished;
        if(token!==session) return;
        Synth.latch(.6);
      }
      deck.classList.remove('unlatched','ready');
      await pause(270);
      if(token!==session) return;
      Synth.latch(.9);
      deck.classList.toggle('loaded',!!tape);
      deck.classList.toggle('running',!!tape);
      await pause(tape?440:100);
      if(token!==session) return;
      close();
      if(tape) {
        if(location.hash===tape.hash) document.querySelector(tape.hash+' h1').focus();
        else location.hash=tape.hash;
      } else if(current) $('logo').click();
    } catch (error) {
      if(token!==session) return;
      close();
      if(tape) location.hash=tape.hash;
      console.warn('Cassette transition',error);
    }
  }
  function over(e) {
    const b=deck.getBoundingClientRect(), pad=e.pointerType==='touch'?22:8;
    return e.clientX>b.left-pad && e.clientX<b.right+pad && e.clientY>b.top-pad && e.clientY<b.bottom+pad;
  }
  function cancel() {
    if(!drag) return;
    const {tape,el}=drag;
    drag=null;
    tape.classList.remove('picked');
    studio.classList.remove('carrying');
    deck.classList.remove('ready','unlatched');
    if(el) {
      const dest=relative(el.getBoundingClientRect(),tape.getBoundingClientRect());
      move(el,[{transform:'none'},{transform:dest}],220).onfinish=()=>el.remove();
    }
  }
  for(const tape of tapes) {
    tape.addEventListener('dragstart',e=>e.preventDefault());
    tape.addEventListener('pointerdown',e=>{
      if(busy||drag||!e.isPrimary||e.button!==0||e.ctrlKey||e.metaKey||e.shiftKey) return;
      suppress=0;
      drag={tape,id:e.pointerId,x:e.clientX,y:e.clientY};
      tape.setPointerCapture(e.pointerId);
    });
    tape.addEventListener('pointermove',e=>{
      if(drag?.id!==e.pointerId) return;
      if(!drag.el) {
        if(Math.hypot(e.clientX-drag.x,e.clientY-drag.y)<6) return;
        drag.el=flight(tape,tape.getBoundingClientRect());
        tape.classList.add('picked');
        studio.classList.add('carrying');
        deck.classList.add('unlatched');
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
      studio.classList.remove('carrying');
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
  deck.onclick=()=>{
    if(busy||drag) return;
    if(current) load(null);
    else tapes[0].focus();
  };
  window.Tapes={sync};
})();
