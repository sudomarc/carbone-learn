/* Pour les tests qui lisent le code : ne regarder que le vrai CSS des
   balises <style>, commentaires retirés. Sinon un commentaire contenant
   les bonnes règles faisait passer le défi sans aucun style appliqué. */
function carboneStyleText(code) {
  var out = [], re = /<style[^>]*>([\s\S]*?)<\/style>/gi, m;
  while ((m = re.exec(code || "")) !== null) out.push(m[1]);
  return out.join("\n").replace(/\/\*[\s\S]*?\*\//g, "");
}
function carboneLuminance(rgb) {
  var m = /rgba?\((\d+),\s*(\d+),\s*(\d+)(?:,\s*([\d.]+))?\)/.exec(rgb || "");
  if (!m || (m[4] !== undefined && parseFloat(m[4]) === 0)) return null;
  return (0.2126 * m[1] + 0.7152 * m[2] + 0.0722 * m[3]) / 255;
}

window.CARBONE_CHALLENGES = [
{
  id: "titre", lesson: "lecon-1-decouvrir-le-web.html", title: "Ton premier titre",
  text: "<p>Une page web commence par un grand titre, avec la balise <code>&lt;h1&gt;</code>, et un paragraphe avec <code>&lt;p&gt;</code>.</p><p><strong>Ta mission :</strong> remplace le texte du titre par ton prénom, et écris un paragraphe qui dit ta ville.</p>",
  starter: "<h1>Écris ton prénom ici</h1>\n<p>Écris ta ville ici.</p>",
  tests: [
    ["Il y a un titre h1 avec du texte", d => { const h = d.querySelector("h1"); return !!h && h.textContent.trim().length >= 2 && !/Écris ton prénom/.test(h.textContent); }],
    ["Il y a un paragraphe avec du texte", d => { const p = d.querySelector("p"); return !!p && p.textContent.trim().length >= 5 && !/Écris ta ville/.test(p.textContent); }]
  ],
  hints: ["Clique dans le code, entre <h1> et </h1>, et tape ton prénom à la place du texte.", "Exemple : <h1>Bonjour, je suis Aïcha</h1> puis <p>Je vis à Conakry.</p>"],
  solution: "<h1>Bonjour, je suis Aïcha</h1>\n<p>Je vis à Conakry, en Guinée.</p>"
},
{
  id: "structure", lesson: "lecon-2-structure-html.html", title: "La structure d’une page",
  text: "<p>Une vraie page est organisée : un <code>&lt;header&gt;</code> en haut, un <code>&lt;main&gt;</code> au centre, un <code>&lt;footer&gt;</code> en bas.</p><p><strong>Ta mission :</strong> entoure le titre avec un header, le paragraphe avec un main, et ajoute un footer avec ton nom.</p>",
  starter: "<h1>Ma page</h1>\n<p>Bienvenue sur ma page personnelle.</p>\n<!-- Ajoute header, main et footer -->",
  tests: [
    ["Il y a un header qui contient le h1", d => !!d.querySelector("header h1")],
    ["Il y a un main qui contient un paragraphe", d => !!d.querySelector("main p")],
    ["Il y a un footer avec du texte", d => { const f = d.querySelector("footer"); return !!f && f.textContent.trim().length >= 3; }]
  ],
  hints: ["Écris <header> juste avant <h1> et </header> juste après </h1>.", "Même principe pour main autour du paragraphe, puis <footer><p>Page créée par ton prénom</p></footer> à la fin."],
  solution: "<header>\n  <h1>Ma page</h1>\n</header>\n<main>\n  <p>Bienvenue sur ma page personnelle.</p>\n</main>\n<footer>\n  <p>Page créée par Aïcha — 2026</p>\n</footer>"
},
{
  id: "lien-image", lesson: "lecon-3-textes-liens-images.html", title: "Un lien et une image",
  text: "<p>Un lien se crée avec <code>&lt;a href=\"adresse\"&gt;texte&lt;/a&gt;</code>. Une image avec <code>&lt;img src=\"...\" alt=\"description\"&gt;</code> — le <code>alt</code> décrit l’image à ceux qui ne la voient pas.</p><p><strong>Ta mission :</strong> ajoute un lien vers un site que tu aimes, avec un texte descriptif, et une image avec un vrai texte alternatif.</p>",
  starter: "<h1>Mes liens</h1>\n<!-- Ajoute un lien et une image ici -->",
  tests: [
    ["Il y a un lien avec une adresse https", d => { const a = d.querySelector("a[href]"); return !!a && /^https:\/\/[^\s/]+\.[^\s/]+/.test(a.getAttribute("href")); }],
    ["Le texte du lien est descriptif (pas « cliquez ici »)", d => { const a = d.querySelector("a"); return !!a && a.textContent.trim().length >= 4 && !/cliquez ici/i.test(a.textContent); }],
    ["Il y a une image avec un alt descriptif", d => { const i = d.querySelector("img"); return !!i && !!(i.getAttribute("src") || "").trim() && (i.getAttribute("alt") || "").trim().length >= 10; }]
  ],
  hints: ["Exemple de lien : <a href=\"https://developer.mozilla.org/fr/\">la documentation MDN</a>", "Pour l’image, tu peux utiliser cette adresse : https://picsum.photos/400/250 avec un alt comme « Photo d’illustration de ma page »."],
  solution: "<h1>Mes liens</h1>\n<p>Je m’entraîne avec <a href=\"https://developer.mozilla.org/fr/\">la documentation MDN en français</a>.</p>\n<img src=\"https://picsum.photos/400/250\" alt=\"Photo d’illustration choisie pour ma page personnelle\">"
},
{
  id: "liste", lesson: "lecon-4-listes-formulaires.html", title: "Une liste de tes sujets",
  text: "<p>Une liste à puces : <code>&lt;ul&gt;</code> contient des <code>&lt;li&gt;</code>, un par élément.</p><p><strong>Ta mission :</strong> crée une liste de trois choses que tu veux apprendre.</p>",
  starter: "<h2>Ce que je veux apprendre</h2>\n<!-- Crée ta liste ici -->",
  tests: [
    ["Il y a une liste ul", d => !!d.querySelector("ul")],
    ["La liste contient au moins 3 éléments li avec du texte", d => [...d.querySelectorAll("ul li")].filter(li => li.textContent.trim().length >= 2).length >= 3]
  ],
  hints: ["Commence par <ul>, puis un <li>...</li> par sujet, puis </ul>.", "Exemple : <ul><li>HTML</li><li>CSS</li><li>JavaScript</li></ul>"],
  solution: "<h2>Ce que je veux apprendre</h2>\n<ul>\n  <li>Créer des pages HTML</li>\n  <li>Styliser avec CSS</li>\n  <li>Publier un site en ligne</li>\n</ul>"
},
{
  id: "formulaire", lesson: "lecon-4-listes-formulaires.html", title: "Un formulaire qui se valide",
  text: "<p>Chaque champ a une étiquette <code>&lt;label for=\"nom\"&gt;</code> reliée par le même nom dans <code>id=\"nom\"</code>. L’attribut <code>required</code> rend le champ obligatoire.</p><p><strong>Ta mission :</strong> complète le formulaire : étiquette et champ nom obligatoire, champ téléphone de type tel, bouton d’envoi.</p>",
  starter: "<form>\n  <!-- Étiquette + champ nom (obligatoire) -->\n  <!-- Étiquette + champ téléphone (type tel) -->\n  <!-- Bouton d’envoi -->\n</form>",
  tests: [
    ["Il y a un champ nom obligatoire", d => !!d.querySelector("input[type='text'][required], input:not([type])[required]")],
    ["Une étiquette est reliée à un champ (for = id)", d => [...d.querySelectorAll("label[for]")].some(l => d.getElementById(l.getAttribute("for")))],
    ["Il y a un champ téléphone de type tel", d => !!d.querySelector("input[type='tel']")],
    ["Il y a un bouton d’envoi", d => !!d.querySelector("button[type='submit'], input[type='submit']")]
  ],
  hints: ["Champ nom : <label for=\"nom\">Ton nom</label> <input id=\"nom\" name=\"nom\" type=\"text\" required>", "Téléphone : même principe avec type=\"tel\". Bouton : <button type=\"submit\">Envoyer</button>"],
  solution: "<form>\n  <label for=\"nom\">Ton nom</label>\n  <input id=\"nom\" name=\"nom\" type=\"text\" required>\n  <label for=\"telephone\">Ton téléphone</label>\n  <input id=\"telephone\" name=\"telephone\" type=\"tel\" required>\n  <button type=\"submit\">Envoyer</button>\n</form>"
},
{
  id: "css-couleurs", lesson: "lecon-5-premiers-styles-css.html", title: "Tes premières couleurs CSS",
  text: "<p>Le CSS vit dans une balise <code>&lt;style&gt;</code> : un sélecteur, puis des propriétés entre accolades.</p><p><strong>Ta mission :</strong> donne au titre une couleur, et au paragraphe une hauteur de ligne de 1.6 pour bien respirer.</p>",
  starter: "<style>\n  /* Écris tes règles ici */\n</style>\n<h1>Ma page en couleurs</h1>\n<p>Ce paragraphe doit devenir facile à lire, avec des lignes bien espacées.</p>",
  tests: [
    ["Le titre a une couleur personnalisée et visible", (d, w) => { const h = d.querySelector("h1"); if (!h) return false; const c = getComputedStyle(h).color, l = carboneLuminance(c); return c !== "rgb(0, 0, 0)" && l !== null && l < 0.85; }],
    ["Le paragraphe a un line-height de 1.6", d => { const p = d.querySelector("p"); if (!p) return false; const lh = parseFloat(getComputedStyle(p).lineHeight), fs = parseFloat(getComputedStyle(p).fontSize); return Math.abs(lh / fs - 1.6) < 0.05; }]
  ],
  hints: ["Règle du titre : h1 { color: #1e5c3a; }", "Règle du paragraphe : p { line-height: 1.6; }"],
  solution: "<style>\n  h1 { color: #1e5c3a; }\n  p { line-height: 1.6; }\n</style>\n<h1>Ma page en couleurs</h1>\n<p>Ce paragraphe doit devenir facile à lire, avec des lignes bien espacées.</p>"
},
{
  id: "boite", lesson: "lecon-6-modele-de-boite.html", title: "La carte et le modèle de boîte",
  text: "<p>Chaque élément est une boîte : contenu, <code>padding</code> (air intérieur), <code>border</code>, <code>margin</code> (air extérieur).</p><p><strong>Ta mission :</strong> transforme la section en carte : fond coloré, padding généreux, bordure visible.</p>",
  starter: "<style>\n  .carte {\n    /* fond, padding, bordure */\n  }\n</style>\n<section class=\"carte\">\n  <h2>Mon projet</h2>\n  <p>Je construis le site d’un commerce de mon quartier.</p>\n</section>",
  tests: [
    ["La carte a un fond coloré", d => { const c = d.querySelector(".carte"); return !!c && getComputedStyle(c).backgroundColor !== "rgba(0, 0, 0, 0)"; }],
    ["La carte a un padding d’au moins 12px", d => { const c = d.querySelector(".carte"); return !!c && parseFloat(getComputedStyle(c).paddingTop) >= 12; }],
    ["La carte a une bordure visible", d => { const c = d.querySelector(".carte"); return !!c && parseFloat(getComputedStyle(c).borderTopWidth) >= 1; }]
  ],
  hints: ["Dans .carte, ajoute background: #fffaf0;", "Puis padding: 1.5rem; et border: 3px solid #161613;"],
  solution: "<style>\n  .carte {\n    background: #fffaf0;\n    padding: 1.5rem;\n    border: 3px solid #161613;\n  }\n</style>\n<section class=\"carte\">\n  <h2>Mon projet</h2>\n  <p>Je construis le site d’un commerce de mon quartier.</p>\n</section>"
},
{
  id: "flexbox", lesson: "lecon-7-flexbox.html", title: "Flexbox : nom à gauche, menu à droite",
  text: "<p><code>display: flex</code> aligne les enfants d’un conteneur. <code>justify-content: space-between</code> les pousse aux deux extrémités.</p><p><strong>Ta mission :</strong> mets le nom du site à gauche et le menu à droite, dans l’en-tête.</p>",
  starter: "<style>\n  header {\n    /* flex ici */\n  }\n</style>\n<header>\n  <p><strong>Café Baobab</strong></p>\n  <nav>Menu · Horaires · Réserver</nav>\n</header>",
  tests: [
    ["L’en-tête est en display flex", d => { const h = d.querySelector("header"); return !!h && getComputedStyle(h).display === "flex"; }],
    ["Les éléments sont répartis aux extrémités (space-between)", d => { const h = d.querySelector("header"); return !!h && getComputedStyle(h).justifyContent === "space-between"; }]
  ],
  hints: ["Dans header, écris display: flex;", "Ajoute justify-content: space-between; et align-items: center;"],
  solution: "<style>\n  header {\n    display: flex;\n    justify-content: space-between;\n    align-items: center;\n  }\n</style>\n<header>\n  <p><strong>Café Baobab</strong></p>\n  <nav>Menu · Horaires · Réserver</nav>\n</header>"
},
{
  id: "cartes", lesson: "projet-cafe-etape-2-menu-horaires.html", title: "Le menu du café en cartes",
  text: "<p>Le menu d’un café, ce sont des cartes alignées qui passent à la ligne quand l’écran rétrécit : <code>flex-wrap: wrap</code>.</p><p><strong>Ta mission :</strong> aligne les trois produits en cartes flexibles, avec un espace entre elles.</p>",
  starter: "<style>\n  .menu { /* flex + wrap + gap */ }\n  .produit { border: 3px solid #161613; padding: 1rem; /* flex: 1 1 10rem */ }\n</style>\n<div class=\"menu\">\n  <article class=\"produit\"><h3>Café serré</h3><p>10 000 GNF</p></article>\n  <article class=\"produit\"><h3>Jus frais</h3><p>15 000 GNF</p></article>\n  <article class=\"produit\"><h3>Croissant</h3><p>12 000 GNF</p></article>\n</div>",
  tests: [
    ["Le menu est en display flex", d => { const m = d.querySelector(".menu"); return !!m && getComputedStyle(m).display === "flex"; }],
    ["Les cartes passent à la ligne (flex-wrap)", d => { const m = d.querySelector(".menu"); return !!m && getComputedStyle(m).flexWrap === "wrap"; }],
    ["Il y a un espace entre les cartes (gap)", d => { const m = d.querySelector(".menu"); return !!m && parseFloat(getComputedStyle(m).columnGap) > 0; }]
  ],
  hints: ["Dans .menu : display: flex; flex-wrap: wrap; gap: 1rem;", "Dans .produit, ajoute flex: 1 1 10rem; pour des cartes de même largeur."],
  solution: "<style>\n  .menu { display: flex; flex-wrap: wrap; gap: 1rem; }\n  .produit { border: 3px solid #161613; padding: 1rem; flex: 1 1 10rem; }\n</style>\n<div class=\"menu\">\n  <article class=\"produit\"><h3>Café serré</h3><p>10 000 GNF</p></article>\n  <article class=\"produit\"><h3>Jus frais</h3><p>15 000 GNF</p></article>\n  <article class=\"produit\"><h3>Croissant</h3><p>12 000 GNF</p></article>\n</div>"
},
{
  id: "responsive", lesson: "lecon-8-responsive-projet-final.html", title: "Responsive : le téléphone d’abord",
  text: "<p>Sur téléphone, une image ne doit jamais dépasser l’écran : <code>max-width: 100%</code>. Et une <code>@media</code> query adapte les styles aux petits écrans.</p><p><strong>Ta mission :</strong> rends l’image fluide et réduis la taille du titre sur les écrans de 640px maximum.</p>",
  starter: "<style>\n  h1 { font-size: 2.5rem; }\n  /* image fluide + media query */\n</style>\n<h1>Le café de quartier</h1>\n<img src=\"https://picsum.photos/800/400\" alt=\"Photo d’illustration du café\">",
  tests: [
    ["L’image est fluide (max-width 100%)", (d, w, code) => /img\s*{[^}]*max-width\s*:\s*100%/.test(carboneStyleText(code))],
    ["Il y a une media query pour petits écrans", (d, w, code) => /@media\s*\(\s*max-width\s*:/.test(carboneStyleText(code))],
    ["Dans la media query, le titre rétrécit", (d, w, code) => { const m = carboneStyleText(code).match(/@media[^{]*{([\s\S]*?)}\s*}/); return !!m && /h1\s*{[^}]*font-size/.test(m[1]); }]
  ],
  hints: ["Image fluide : img { max-width: 100%; height: auto; }", "Media query : @media (max-width: 640px) { h1 { font-size: 1.8rem; } }"],
  solution: "<style>\n  h1 { font-size: 2.5rem; }\n  img { max-width: 100%; height: auto; }\n  @media (max-width: 640px) {\n    h1 { font-size: 1.8rem; }\n  }\n</style>\n<h1>Le café de quartier</h1>\n<img src=\"https://picsum.photos/800/400\" alt=\"Photo d’illustration du café\">"
},
{
  id: "reservation", lesson: "projet-cafe-etape-4-formulaire-reservation.html", title: "La réservation complète",
  text: "<p>Le formulaire du café, champ par champ : nom, téléphone, date, nombre de personnes, emplacement.</p><p><strong>Ta mission :</strong> construis le formulaire complet, chaque champ avec son étiquette reliée.</p>",
  starter: "<h2>Réserver une table</h2>\n<form>\n  <!-- nom (text, required) -->\n  <!-- téléphone (tel, required) -->\n  <!-- date (date, required) -->\n  <!-- personnes (number, min 1, max 12) -->\n  <!-- emplacement (select : terrasse / intérieur) -->\n  <!-- bouton Réserver -->\n</form>",
  tests: [
    ["Champ nom obligatoire avec étiquette reliée", d => { const i = d.querySelector("input[type='text'][required]"); return !!i && !!i.id && !!d.querySelector("label[for='" + i.id + "']"); }],
    ["Champ téléphone de type tel", d => !!d.querySelector("input[type='tel']")],
    ["Champ date de type date", d => !!d.querySelector("input[type='date']")],
    ["Nombre de personnes borné (min et max)", d => { const i = d.querySelector("input[type='number']"); return !!i && i.hasAttribute("min") && i.hasAttribute("max"); }],
    ["Menu déroulant avec au moins 2 options", d => { const s = d.querySelector("select"); return !!s && s.querySelectorAll("option").length >= 2; }],
    ["Bouton de réservation", d => !!d.querySelector("button[type='submit'], input[type='submit']")]
  ],
  hints: ["Chaque champ suit le même modèle : <label for=\"x\">Texte</label> <input id=\"x\" name=\"x\" type=\"...\">", "Personnes : type=\"number\" min=\"1\" max=\"12\". Emplacement : <select> avec deux <option>."],
  solution: "<h2>Réserver une table</h2>\n<form>\n  <label for=\"nom\">Ton nom</label>\n  <input id=\"nom\" name=\"nom\" type=\"text\" required>\n  <label for=\"telephone\">Ton téléphone</label>\n  <input id=\"telephone\" name=\"telephone\" type=\"tel\" required>\n  <label for=\"date\">Date</label>\n  <input id=\"date\" name=\"date\" type=\"date\" required>\n  <label for=\"personnes\">Nombre de personnes</label>\n  <input id=\"personnes\" name=\"personnes\" type=\"number\" min=\"1\" max=\"12\" required>\n  <label for=\"emplacement\">Terrasse ou intérieur ?</label>\n  <select id=\"emplacement\" name=\"emplacement\">\n    <option value=\"terrasse\">Terrasse</option>\n    <option value=\"interieur\">Intérieur</option>\n  </select>\n  <button type=\"submit\">Réserver</button>\n</form>"
},
{
  id: "page-finale", lesson: "lecon-8-responsive-projet-final.html", title: "Défi final : ta page personnelle",
  text: "<p>Tout ce que tu as appris, dans une seule page : structure, titre, image décrite, liste, cartes flex, formulaire, styles et responsive.</p><p><strong>Ta mission :</strong> construis ta page personnelle complète. Les 8 tests doivent passer.</p>",
  starter: "<style>\n  /* tes styles */\n</style>\n<!-- header avec h1, main avec image + liste + cartes + formulaire, footer -->",
  tests: [
    ["Structure complète : header, main, footer", d => !!d.querySelector("header") && !!d.querySelector("main") && !!d.querySelector("footer")],
    ["Un titre h1 avec ton nom", d => { const h = d.querySelector("h1"); return !!h && h.textContent.trim().length >= 3; }],
    ["Une image avec un vrai alt", d => { const i = d.querySelector("img"); return !!i && (i.getAttribute("alt") || "").trim().length >= 10; }],
    ["Une liste d’au moins 3 éléments", d => d.querySelectorAll("li").length >= 3],
    ["Des cartes ou une rangée en flex", (d, w, code) => /display\s*:\s*flex/.test(carboneStyleText(code))],
    ["Un formulaire avec étiquette reliée et champ obligatoire", d => !!d.querySelector("form input[required]") && [...d.querySelectorAll("label[for]")].some(l => d.getElementById(l.getAttribute("for")))],
    ["Des styles personnalisés (couleur ou fond)", (d, w, code) => /(color|background)\s*:/.test(carboneStyleText(code))],
    ["Du responsive (media query ou image fluide)", (d, w, code) => /@media/.test(carboneStyleText(code)) || /max-width\s*:\s*100%/.test(carboneStyleText(code))]
  ],
  hints: ["Reprends les morceaux des défis précédents : structure, puis image, liste, cartes, formulaire.", "Pour les styles, commence par body { font-family: sans-serif; } h1 { color: #1e5c3a; } img { max-width: 100%; }"],
  solution: "<style>\n  body { font-family: sans-serif; line-height: 1.6; }\n  h1 { color: #1e5c3a; }\n  img { max-width: 100%; height: auto; }\n  .cartes { display: flex; flex-wrap: wrap; gap: 1rem; }\n  .carte { border: 3px solid #161613; padding: 1rem; flex: 1 1 10rem; }\n  @media (max-width: 640px) { h1 { font-size: 1.8rem; } }\n</style>\n<header><h1>Bonjour, je suis Aïcha</h1></header>\n<main>\n  <img src=\"https://picsum.photos/600/300\" alt=\"Photo d’illustration de ma page personnelle\">\n  <h2>Ce que j’apprends</h2>\n  <ul><li>HTML</li><li>CSS</li><li>Publier un site</li></ul>\n  <div class=\"cartes\">\n    <article class=\"carte\"><h3>Projet 1</h3><p>Le site d’un café.</p></article>\n    <article class=\"carte\"><h3>Projet 2</h3><p>Ma page personnelle.</p></article>\n  </div>\n  <form>\n    <label for=\"nom\">Ton nom</label>\n    <input id=\"nom\" name=\"nom\" type=\"text\" required>\n    <button type=\"submit\">Me contacter</button>\n  </form>\n</main>\n<footer><p>Page créée par Aïcha — 2026</p></footer>"
}
];

window.CARBONE_CHALLENGES.push(
{
  id: "premiere-page", title: "Ta première page, ici même",
  text: "<p>Avant même d’installer quoi que ce soit, prouve que tu sais écrire une page : un titre <code>&lt;h1&gt;</code> et un paragraphe <code>&lt;p&gt;</code>.</p><p><strong>Ta mission :</strong> écris ton prénom dans le titre et ce que tu veux apprendre dans le paragraphe.</p>",
  starter: "<!-- Écris ton h1 et ton p ici -->",
  tests: [
    ["Il y a un titre h1 avec ton texte", d => { const h = d.querySelector("h1"); return !!h && h.textContent.trim().length >= 2; }],
    ["Il y a un paragraphe avec ton texte", d => { const p = d.querySelector("p"); return !!p && p.textContent.trim().length >= 10; }]
  ],
  hints: ["Commence par <h1>Ton prénom</h1>", "Puis <p>Je veux apprendre à créer des sites web.</p>"],
  solution: "<h1>Bonjour, je suis Aïcha</h1>\n<p>Je veux apprendre à créer des sites web pour les commerces de mon quartier.</p>"
},
{
  id: "cafe-structure", title: "La structure du site du café",
  text: "<p>Le site du café commence par sa structure : en-tête avec navigation, section d’accueil, pied de page.</p><p><strong>Ta mission :</strong> construis le squelette : header avec le nom et un menu de liens d’ancre, main avec un h1 et un bouton lien vers #reservation, footer.</p>",
  starter: "<!-- header + nav, main + h1 + lien réservation, footer -->",
  tests: [
    ["Il y a un header avec une navigation", d => !!d.querySelector("header nav")],
    ["Le menu contient au moins 2 liens d’ancre", d => [...d.querySelectorAll("nav a[href^='#']")].length >= 2],
    ["Il y a un main avec un h1", d => !!d.querySelector("main h1")],
    ["Il y a un lien vers la réservation", d => !!d.querySelector("a[href='#reservation']")],
    ["Il y a un footer", d => !!d.querySelector("footer")]
  ],
  hints: ["Menu : <nav><a href=\"#menu\">Menu</a> <a href=\"#reservation\">Réserver</a></nav>", "Bouton : <a href=\"#reservation\">Réserver une table</a> dans le main."],
  solution: "<header>\n  <p><strong>Café Baobab</strong></p>\n  <nav><a href=\"#menu\">Menu</a> <a href=\"#horaires\">Horaires</a> <a href=\"#reservation\">Réserver</a></nav>\n</header>\n<main>\n  <h1>Le café de quartier, le goût de Conakry.</h1>\n  <a href=\"#reservation\">Réserver une table</a>\n</main>\n<footer><p>Café Baobab — Conakry</p></footer>"
},
{
  id: "cafe-style", title: "L’identité visuelle du café",
  text: "<p>On habille le café : en-tête coloré, bouton visible, texte lisible.</p><p><strong>Ta mission :</strong> donne un fond foncé à l’en-tête avec du texte clair, et une couleur vive au bouton de réservation.</p>",
  starter: "<style>\n  /* header, bouton */\n</style>\n<header><p><strong>Café Baobab</strong></p></header>\n<main><h1>Bienvenue</h1><a class=\"bouton\" href=\"#reservation\">Réserver</a></main>",
  tests: [
    ["L’en-tête a un fond foncé", d => { const h = d.querySelector("header"); if (!h) return false; const l = carboneLuminance(getComputedStyle(h).backgroundColor); return l !== null && l < 0.5; }],
    ["Le texte de l’en-tête est clair sur fond foncé", d => { const h = d.querySelector("header"); if (!h) return false; const l = carboneLuminance(getComputedStyle(h).color); return l !== null && l > 0.6; }],
    ["Le bouton a un fond coloré", d => { const b = d.querySelector(".bouton"); return !!b && getComputedStyle(b).backgroundColor !== "rgba(0, 0, 0, 0)"; }]
  ],
  hints: ["En-tête : header { background: #1e5c3a; color: #f4efe3; padding: 1rem; }", "Bouton : .bouton { background: #ffd23f; color: #161613; padding: 0.7rem 1.2rem; }"],
  solution: "<style>\n  header { background: #1e5c3a; color: #f4efe3; padding: 1rem; }\n  .bouton { background: #ffd23f; color: #161613; padding: 0.7rem 1.2rem; text-decoration: none; font-weight: bold; }\n</style>\n<header><p><strong>Café Baobab</strong></p></header>\n<main><h1>Bienvenue</h1><a class=\"bouton\" href=\"#reservation\">Réserver</a></main>"
}
);
