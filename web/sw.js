// 신호가 약한 지하 마트에서도 마지막으로 받은 자료로 열리게 한다
const V = '__V__', IMG = __IMG__;
const CORE = ['index.html', 'item.html', 'find.html', 'quiz.html', 'list.html', 'value.html', 'deal.html', ...['app.js', 'dog.js', 'heap.js', 'core.js', 'art.js', 'ask.js', 'call.js', 'bark.mp3', 'style.css', 'data.json', 'body-r.woff2', 'body-b.woff2', 'body-eb.woff2'].map(f => `${f}?v=${V}`), ...IMG];
addEventListener('install', e => { e.waitUntil(caches.open(V).then(c => c.addAll(CORE)).then(() => skipWaiting())); });
addEventListener('activate', e => { e.waitUntil(caches.keys().then(k => Promise.all(k.filter(x => x !== V).map(x => caches.delete(x)))).then(() => clients.claim())); });
const net = (r, ms) => { const c = new AbortController(), t = setTimeout(() => c.abort(), ms); return fetch(r, { signal: c.signal }).finally(() => clearTimeout(t)); };
addEventListener('fetch', e => {
  const r = e.request, u = new URL(r.url);
  if (r.method !== 'GET' || u.origin !== location.origin || !u.href.startsWith(registration.scope)) return;
  const path = u.href.slice(registration.scope.length).split(/[?#]/)[0];
  if (r.mode === 'navigate') {
    // 페이지는 새것을 먼저 받고, 4초 안에 안 오면 저장해 둔 것을 연다
    e.respondWith(net(r, 4000).catch(async () => (await caches.match(path || 'index.html', { ignoreSearch: true }))
      || (/^g\/\d+\.html$/.test(path) ? Response.redirect(`${registration.scope}item.html#g${path.match(/\d+/)[0]}`) : caches.match('index.html'))));
  } else if (u.searchParams.get('v') === V || path.startsWith('img/')) {
    e.respondWith(caches.match(r).then(x => x || fetch(r).then(y => { if (y.ok) { const z = y.clone(); caches.open(V).then(c => c.put(r, z)); } return y; })));
  }
});
