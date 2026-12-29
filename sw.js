// A cada versão publicada, mude o nome do CACHE (o teste confere).
const CACHE = 'ingles-0.9.1', FILES = ['./', 'index.html', 'app.js', 'screens.js', 'sheets.js', 'ui.js', 'logic.js', 'fsrs.js', 'lessons.js', 'stories.js', 'art.js', 'store.js', 'voice.js', 'cloud.js', 'sdk.js', 'platform.js', 'style.css', 'icon.svg', 'icon-192.png', 'manifest.webmanifest', 'privacidade.html'];
addEventListener('install', e => e.waitUntil(caches.open(CACHE).then(c => c.addAll(FILES.map(f => new Request(f, { cache: 'reload' })))).then(() => skipWaiting())));
addEventListener('activate', e => e.waitUntil(caches.keys().then(k => Promise.all(k.filter(x => x.startsWith('ingles-') && x !== CACHE).map(x => caches.delete(x)))).then(() => clients.claim())));
addEventListener('fetch', e => {
  if (e.request.method !== 'GET' || new URL(e.request.url).origin !== location.origin) return;
  // Os arquivos vêm sempre do mesmo pacote salvo: abre rápido, funciona sem internet e nunca mistura versões.
  // Uma versão nova baixa inteira em segundo plano e vale na próxima abertura.
  // Só a entrada do app usa './'. As outras páginas, como a de privacidade, abrem elas mesmas.
  const home = e.request.mode === 'navigate' && new URL(e.request.url).pathname === new URL('./', location).pathname;
  e.respondWith(caches.open(CACHE).then(c => c.match(home ? './' : e.request, { ignoreSearch: true })).then(r => r || fetch(e.request)));
});
