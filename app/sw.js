// Diz! — mantém o aplicativo e os modelos disponíveis sem internet.
// Com internet, a tela principal vem sempre da versão mais nova publicada;
// sem internet (ou com sinal muito fraco), vem da cópia guardada no aparelho.
const CACHE = 'diz-v5';
const FILES = ['./', 'index.html', 'manifest.webmanifest', 'icon-192.png', 'icon-512.png', 'icon-maskable-512.png',
  'modelos/Diz-modelo-questionario.xlsx', 'modelos/Diz-modelo-questionario.docx', 'modelos/Diz-texto-para-IA.txt'];
self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(FILES.map(u => new Request(u, {cache: 'reload'})))).then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k.indexOf('diz-') === 0 && k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});
const timeout = ms => new Promise((_, rej) => setTimeout(() => rej(new Error('timeout')), ms));
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET') return;
  const url = new URL(e.request.url);
  if (url.origin !== location.origin) return;
  const isPage = e.request.mode === 'navigate' || /\/(index\.html)?$/.test(url.pathname);
  if (isPage) {
    e.respondWith((async () => {
      try {
        const r = await Promise.race([fetch(e.request, {cache: 'no-store'}), timeout(4000)]);
        if (r && r.ok) { const c = await caches.open(CACHE); await c.put('index.html', r.clone()); return r; }
        throw new Error('resposta inválida');
      } catch (err) {
        return (await caches.match('index.html')) || (await caches.match(e.request, {ignoreSearch: true})) || Response.error();
      }
    })());
    return;
  }
  e.respondWith(caches.match(e.request, {ignoreSearch: true}).then(hit => {
    const net = fetch(e.request).then(r => { if (r && r.ok) { const cp = r.clone(); caches.open(CACHE).then(c => c.put(e.request, cp)); } return r; }).catch(() => hit);
    return hit || net;
  }));
});
