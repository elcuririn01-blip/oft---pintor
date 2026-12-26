// Atualize a versão ao publicar mudanças nos recursos do aplicativo.
const root = self.registration.scope;
const prefix = 'pintor-pc:' + root + ':';
const version = prefix + '4';
const paths = [
  './', 'pintura.js', 'manifest.webmanifest', 'instalar.css', 'instalar.js', 'servicos.js', 'propostas.js?v=8',
  'icons/icon-192.png', 'icons/icon-512.png', 'icons/maskable-512.png', 'icons/apple-touch-icon.png',
  '../app/icone.svg', '../app/simbolo.svg?v=4', '../app/simbolo.svg', '../app/oficina-app.css?v=4',
  '../app/vendor/ph-bold.css', '../app/vendor/Phosphor-Bold.woff2', '../app/vendor/pdf.js',
  '../assets/manrope.woff2',
  ...['audio','calculo','cliente','ferramentas','perdas','pintura','tinta','tempo']
    .map(name => '../app/ilustracoes/' + name + '.svg')
];
const files = new Set(paths.map(path => new URL(path, root).href));
self.addEventListener('install', event => {
  event.waitUntil((async () => {
    const cache = await caches.open(version);
    await cache.addAll([...files].map(url => new Request(url, {cache:'reload'})));
    await self.skipWaiting();
  })());
});
self.addEventListener('activate', event => {
  event.waitUntil((async () => {
    const keys = await caches.keys();
    await Promise.all(keys.filter(k => k.startsWith(prefix) && k !== version).map(k => caches.delete(k)));
    await self.clients.claim();
  })());
});
self.addEventListener('fetch', event => {
  const request = event.request;
  if (request.method !== 'GET') return;
  const url = new URL(request.url);
  const isHome = request.mode === 'navigate' &&
    [root, root + 'index.html'].includes(url.origin + url.pathname);
  if (!isHome && !files.has(url.href)) return;
  event.respondWith((async () => {
    const cache = await caches.open(version);
    const stored = await cache.match(isHome ? root : request);
    return stored || fetch(request);
  })());
});
