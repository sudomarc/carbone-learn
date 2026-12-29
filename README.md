# CARBONE Learn

Cours en ligne gratuits en français du studio CARBONE : https://learn.carbone-tech.online/

Site statique (HTML/CSS/JS, sans build). Cours publié : HTML et CSS
(`cours/html-css/`, leçon 0 + 8 leçons + projet guidé café en 4 étapes
= 13 étapes, 15 défis interactifs vérifiés par tests dans les leçons,
verrouillage de l'étape suivante tant que le défi n'est pas trouvé).
Les autres cours du catalogue sont annoncés « en préparation », sans
fausses leçons.

Comptes et synchronisation : Worker `carbone-learn-api` + base D1
(voir `api/`). Sans compte ou hors-ligne, la progression reste dans le
navigateur (localStorage + IndexedDB) et se synchronise au retour du
réseau. L'attestation de fin de cours est honnête : ce n'est pas un
diplôme d'État, et son code se vérifie sur `verification.html`.

## Déploiement — MANUEL uniquement, jamais automatique

Le domaine n'est **pas** servi par GitHub Pages. Deux Workers Cloudflare,
redéployés à la main :

1. **Site** : Worker `carbone-learn-site`. Après un push sur ce repo,
   redéployer manuellement les assets du site dans ce Worker
   (dashboard Cloudflare ou API), sinon rien ne change en ligne.
2. **API** : Worker `carbone-learn-api` avec le binding D1 `DB`
   (voir `api/README.md`). À redéployer à la main quand `api/worker.js`
   change ; le schéma est dans `api/schema.sql`.

À chaque mise à jour du site :

- changer `VERSION` dans `sw.js` (sinon les élèves hors-ligne gardent
  l'ancien cache) ;
- changer le paramètre `?v=` des assets modifiés dans les pages HTML ;
- vérifier les **Content-Type**, pas seulement les codes HTTP 200 :
  une page servie en `application/octet-stream` se télécharge au lieu
  de s'ouvrir. Contrôler au minimum `/`, une leçon, `assets/app.js`
  (`text/javascript`), `assets/styles.css` (`text/css`),
  `manifest.webmanifest` et `data/base.json`.

## Développement local

```sh
python3 -m http.server 8000   # puis http://127.0.0.1:8000/
node --test tests/*.test.mjs   # régressions API (D1 simulée, aucun réseau)
```

Ne jamais tester contre l'API de production avec de vrais comptes.

## Règles à ne pas casser

- `data/base.json` public ne contient **aucun** utilisateur
  (`"users": []`). Les exports de compte/base contiennent l'empreinte
  des mots de passe : ne jamais les committer ni les publier.
- Aucune identité personnelle dans le code, les pages ou les URLs
  publiques ; le studio signe CARBONE.
- Un cours n'est publié que complet : programme, leçons, défis, quiz,
  projet. Les cours annoncés sans leçons restent « en préparation ».

## Ajouter un cours

1. Créer `cours/<slug>/index.html` (page du cours : objectifs, programme).
2. Créer les pages de leçons dans le même dossier, avec défi interactif
   (`assets/challenges.js` + `<section class="inline-challenge">`) et quiz.
3. Ajouter la carte du cours dans le catalogue de `index.html`, les URLs
   au sitemap, les pages au cache de `sw.js` (et changer `VERSION`).

Contact : contact@carbone-tech.online
