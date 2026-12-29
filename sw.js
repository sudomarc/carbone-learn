/* CARBONE Learn — hors-ligne après la première visite.
   Cache versionné : changer VERSION à chaque mise à jour du cours. */
var VERSION = "carbone-learn-v2-20261229";
var CORE = [
  "./", "index.html", "compte.html", "tableau-de-bord.html", "aide.html",
  "a-propos.html", "glossaire.html", "attestation.html", "recherche.html",
  "verification.html", "manifest.webmanifest",
  "assets/styles.css", "assets/app.js", "assets/db.js", "assets/platform.js",
  "assets/challenges.js", "assets/workshop.js", "assets/favicon.svg",
  "assets/icon-192.png", "assets/icon-512.png",
  "assets/illustrations/cafe-site.svg", "assets/illustrations/css-selecteur.svg",
  "assets/illustrations/espace-travail.svg", "assets/illustrations/flexbox.svg",
  "assets/illustrations/formulaire.svg", "assets/illustrations/liens-images.svg",
  "assets/illustrations/modele-boite.svg", "assets/illustrations/responsive.svg",
  "assets/illustrations/roles-web.svg", "assets/illustrations/structure-html.svg",
  "data/base.json", "cours/html-css/index.html"
];
var LESSONS = [
  "lecon-0-preparer-ton-espace-de-travail", "lecon-1-decouvrir-le-web",
  "lecon-2-structure-html", "lecon-3-textes-liens-images",
  "lecon-4-listes-formulaires", "lecon-5-premiers-styles-css",
  "lecon-6-modele-de-boite", "lecon-7-flexbox",
  "lecon-8-responsive-projet-final", "projet-cafe-etape-1-structure",
  "projet-cafe-etape-2-menu-horaires", "projet-cafe-etape-3-style-css",
  "projet-cafe-etape-4-formulaire-reservation"
].map(function (s) { return "cours/html-css/" + s + ".html"; });

self.addEventListener("install", function (event) {
  event.waitUntil(
    caches.open(VERSION).then(function (cache) {
      return cache.addAll(CORE.concat(LESSONS)).catch(function () {
        return Promise.all(CORE.concat(LESSONS).map(function (url) {
          return cache.add(url).catch(function () {});
        }));
      });
    }).then(function () { return self.skipWaiting(); })
  );
});

self.addEventListener("activate", function (event) {
  event.waitUntil(
    caches.keys().then(function (keys) {
      return Promise.all(keys.filter(function (k) { return k !== VERSION; })
        .map(function (k) { return caches.delete(k); }));
    }).then(function () { return self.clients.claim(); })
  );
});

self.addEventListener("fetch", function (event) {
  if (event.request.method !== "GET") return;
  /* Ne jamais intercepter l'API (autre origine) : ses réponses ne doivent
     ni être mises en cache, ni être remplacées par index.html hors-ligne. */
  if (new URL(event.request.url).origin !== self.location.origin) return;
  event.respondWith(
    fetch(event.request).then(function (response) {
      if (response.ok) {
        var copy = response.clone();
        caches.open(VERSION).then(function (cache) { cache.put(event.request, copy); });
      }
      return response;
    }).catch(function () {
      return caches.match(event.request, { ignoreSearch: true }).then(function (cached) {
        if (cached) return cached;
        if (event.request.mode === "navigate") return caches.match("index.html");
        return new Response("", { status: 504, statusText: "Hors-ligne" });
      });
    })
  );
});
