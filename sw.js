// Lumo : toujours essayer la version en ligne d'abord, pour recevoir les mises à jour.
// La copie en cache ne sert que si le téléphone n'a pas de connexion.
const CACHE_NAME = 'lumo-v2';

self.addEventListener('install', function(event) {
    self.skipWaiting();
    event.waitUntil(
        caches.open(CACHE_NAME).then(function(cache) {
            return cache.addAll(['/']);
        })
    );
});

self.addEventListener('activate', function(event) {
    event.waitUntil(
        caches.keys().then(function(noms) {
            return Promise.all(noms.filter(function(n) { return n !== CACHE_NAME; })
                                   .map(function(n) { return caches.delete(n); }));
        }).then(function() { return self.clients.claim(); })
    );
});

self.addEventListener('fetch', function(event) {
    if (event.request.method !== 'GET') return;
    const url = new URL(event.request.url);
    if (url.origin !== self.location.origin) return; // Supabase, météo, polices : jamais en cache

    event.respondWith(
        fetch(event.request).then(function(reponse) {
            if (reponse.ok) {
                const copie = reponse.clone();
                caches.open(CACHE_NAME).then(function(cache) { cache.put(event.request, copie); });
            }
            return reponse;
        }).catch(function() {
            return caches.match(event.request).then(function(r) { return r || caches.match('/'); });
        })
    );
});
