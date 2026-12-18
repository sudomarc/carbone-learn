# CARBONE Learn API

Serveur gratuit Cloudflare : Worker `carbone-learn-api` + base D1 `carbone-learn`.
URL : https://carbone-learn-api.elom-karl-patrick.workers.dev

Règle de Patrick : déploiement MANUEL uniquement, jamais automatique.
Pour mettre à jour : redéployer `worker.js` à la main (dashboard Cloudflare
ou API), en gardant le binding D1 `DB`. Le schéma est dans `schema.sql`.

Routes : /api/health, /api/signup, /api/login, /api/me, /api/progress,
/api/attestation (POST + GET /api/attestation/:code), /api/questions,
/api/waitlist.
