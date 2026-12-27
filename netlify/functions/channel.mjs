// Public, fixed source only. No Telegram credentials or client-supplied URLs.
const source = 'https://t.me/s/aciddevAI';
const entities = { amp:'&',lt:'<',gt:'>',quot:'"',apos:"'",nbsp:' ',hellip:'…',mdash:'—',ndash:'–' };
function decode(s) {
  return s.replace(/&(#x[\da-f]+|#\d+|[a-z]+);/gi, (original, key) => {
    if (key[0] !== '#') return entities[key] ?? original;
    const n = key[1].toLowerCase() === 'x' ? parseInt(key.slice(2),16) : Number(key.slice(1));
    return n <= 0x10ffff ? String.fromCodePoint(n) : '';
  });
}

function extract(html) {
  const posts = new Map();
  const chunks = html.split(/\bdata-post=["']aciddevai\/(\d+)["']/i);
  for (let i=1; i<chunks.length; i+=2) {
    const id = Number(chunks[i]), block = chunks[i+1];
    if (!Number.isSafeInteger(id) || id<1 || posts.has(id)) continue;
    const raw = block.match(/<div\b[^>]*class="[^"]*\btgme_widget_message_text\b[^"]*"[^>]*>([\s\S]*?)<\/div>/i)?.[1] || '';
    const text = decode(raw.replace(/<br\s*\/?>/gi,'\n').replace(/<[^>]*>/g,'')).trim();
    if (/^(?:Channel created|Канал создан|Создан канал)[.!]?$/i.test(text) || /class="[^"]*\btgme_widget_message_service\b/.test(block)) continue;
    const date = block.match(/<time\b[^>]*datetime="([^"]+)"/i)?.[1];
    if (!date || isNaN(Date.parse(date))) continue;
    const photo = block.match(/(?:tgme_widget_message_photo_wrap|tgme_widget_message_video_thumb|tgme_widget_message_photo)[^>]*?background(?:-image)?:\s*url\(['"]?(https:\/\/[^'")\s]+)/i)?.[1];
    const image = photo && /^https:\/\/(?:[\w-]+\.)*(?:cdn-telegram\.org|telesco\.pe|t\.me)\//i.test(photo) ? decode(photo) : null;
    const media = block.includes('tgme_widget_message_video') ? 'Видео' : image ? 'Фото' : 'Публикация';
    posts.set(id, {id, date, text, media, image});
  }
  return [...posts.values()].sort((a,b)=>b.id-a.id).slice(0,3);
}

export default async function channel(request) {
  if (request.method !== 'GET') return new Response(null,{status:405,headers:{Allow:'GET'}});
  try {
    const response = await fetch(source, {signal:AbortSignal.timeout(7000),headers:{Accept:'text/html'}});
    if (!response.ok) throw Error('Telegram HTTP ' + response.status);
    const posts = extract(await response.text());
    if (!posts.length) throw Error('No public preview');
    return Response.json({posts}, {headers:{
      'Cache-Control':'public, max-age=30',
      'Netlify-CDN-Cache-Control':'public, s-maxage=180, stale-while-revalidate=300, stale-if-error=3600'
    }});
  } catch (e) {
    console.warn('Channel feed:', e.message);
    return Response.json({posts:[]}, {status:503,headers:{'Cache-Control':'no-store'}});
  }
}
