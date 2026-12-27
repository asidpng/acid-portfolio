// Telegram загружается только при открытии кассеты.
(() => {
  const posts=document.getElementById('posts'), status=document.getElementById('feedStatus');
  const retry=document.getElementById('retryFeed');
  const date=new Intl.DateTimeFormat('ru-RU',{day:'numeric',month:'long',year:'numeric'});
  let active=false, loading=false, last=0, timer;
  function show(items) {
    const list=document.createDocumentFragment();
    for(const entry of items.slice(0,3)) {
      const url='https://t.me/aciddevAI/'+entry.id;
      const item=document.createElement('article');
      const when=document.createElement('time');
      when.dateTime=entry.date; when.textContent=date.format(new Date(entry.date))+'  /  №'+entry.id;
      item.append(when);
      if(entry.image) {
        const image=new Image();
        image.alt='';image.loading='lazy';image.referrerPolicy='no-referrer';
        image.onerror=()=>image.remove();
        image.src=entry.image;
        item.append(image);
      }
      const [headline,...rest]=entry.text.split('\n');
      const title=document.createElement('h3');
      title.textContent=headline.length>112 ? headline.slice(0,110)+'…' : (headline||entry.media);
      item.append(title);
      const full=headline.length>112 ? entry.text : rest.join('\n').trim();
      if(full) {
        const desc=document.createElement('p');
        desc.textContent=full;
        item.append(desc);
        if(full.length>230 || full.split('\n').length>5) {
          const expand=document.createElement('button');
          expand.className='expand';
          expand.textContent='Читать целиком';
          desc.className='short';
          expand.setAttribute('aria-expanded','false');
          expand.onclick=()=>{
            const short=desc.classList.toggle('short');
            expand.setAttribute('aria-expanded',!short);
            expand.textContent=short?'Читать целиком':'Свернуть';
          };
          item.append(expand);
        }
      }
      const link=document.createElement('a');
      link.textContent='Пост в Telegram ↗';link.href=url;link.target='_blank';link.rel='noopener';
      item.append(link);
      list.append(item);
    }
    posts.replaceChildren(list);
  }
  async function update() {
    if(!active || loading || Date.now()-last<60000) return;
    loading=true;
    retry.hidden=true;
    if(!posts.childElementCount) status.textContent='Загружаю посты…';
    const controller=new AbortController(), timeout=setTimeout(()=>controller.abort(),11000);
    try {
      const response=await fetch('/.netlify/functions/channel',{signal:controller.signal});
      if(!response.ok) throw Error();
      const data=await response.json();
      if(!data.posts?.length) throw Error();
      const stamp=JSON.stringify(data.posts);
      if(stamp!==posts.dataset.stamp) { show(data.posts); posts.dataset.stamp=stamp; }
      last=Date.now();
      status.textContent='';
    } catch {
      status.textContent=posts.childElementCount?'Не удалось обновить ленту.':'Лента временно недоступна. Канал можно открыть по ссылке выше.';
      retry.hidden=false;
    } finally { clearTimeout(timeout); loading=false; }
  }
  retry.onclick=update;
  window.Channel={setVisible(on){
    active=on; clearInterval(timer);
    if(on) { update(); timer=setInterval(()=>{if(!document.hidden)update();},180000); }
  }};
})();
