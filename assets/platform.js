/* CARBONE Learn — couche plateforme : reprise, tableau de bord, objectif
   hebdomadaire bienveillant, badges de compétence, révision espacée,
   notes, favoris, onboarding, recherche. Tout est local, sans serveur. */
(function () {
  var STEPS = [
    ["lecon-0-preparer-ton-espace-de-travail", "Leçon 0 · Préparer ton espace de travail"],
    ["lecon-1-decouvrir-le-web", "Leçon 1 · Découvrir le web et préparer ses outils"],
    ["lecon-2-structure-html", "Leçon 2 · La structure d’une page HTML"],
    ["lecon-3-textes-liens-images", "Leçon 3 · Textes, liens et images"],
    ["lecon-4-listes-formulaires", "Leçon 4 · Listes, tableaux et formulaires"],
    ["lecon-5-premiers-styles-css", "Leçon 5 · Premiers styles CSS"],
    ["lecon-6-modele-de-boite", "Leçon 6 · Le modèle de boîte"],
    ["lecon-7-flexbox", "Leçon 7 · Mise en page avec Flexbox"],
    ["lecon-8-responsive-projet-final", "Leçon 8 · Responsive et page personnelle"],
    ["projet-cafe-etape-1-structure", "Projet café · Étape 1 : la structure"],
    ["projet-cafe-etape-2-menu-horaires", "Projet café · Étape 2 : menu et horaires"],
    ["projet-cafe-etape-3-style-css", "Projet café · Étape 3 : le style"],
    ["projet-cafe-etape-4-formulaire-reservation", "Projet café · Étape 4 : la réservation"]
  ];
  var BADGES = [
    ["premiere-page", "Première page créée"], ["titre", "Titres maîtrisés"],
    ["structure", "Structure HTML"], ["lien-image", "Liens et images"],
    ["liste", "Listes"], ["formulaire", "Formulaires"],
    ["css-couleurs", "Couleurs CSS"], ["boite", "Modèle de boîte"],
    ["flexbox", "Flexbox"], ["responsive", "Responsive"],
    ["page-finale", "Page personnelle"], ["cafe-structure", "Site de café : structure"],
    ["cartes", "Cartes de menu"], ["cafe-style", "Site de café : style"],
    ["reservation", "Réservation en ligne"]
  ];
  var REVISION = [
    ["Quelle balise contient le titre principal visible d’une page ?", ["<h1>", "<title>", "<head>"], 0, "Le <h1> est le grand titre visible. Le <title> est dans l’onglet du navigateur."],
    ["Quel attribut relie un lien à son adresse ?", ["src", "href", "alt"], 1, "href donne l’adresse du lien. src sert pour les images."],
    ["En CSS, comment vise-t-on tous les paragraphes ?", ["#p", ".p", "p"], 2, "Le sélecteur p vise toutes les balises <p>."],
    ["Que fait display: flex sur un conteneur ?", ["Il aligne ses enfants en ligne ou colonne", "Il cache le conteneur", "Il change la police"], 0, "Flexbox aligne et répartit les éléments enfants."],
    ["À quoi sert l’attribut required dans un formulaire ?", ["À rendre le champ obligatoire", "À colorer le champ", "À envoyer le formulaire"], 0, "required empêche l’envoi si le champ est vide."],
    ["Quelle règle rend un site adapté au téléphone ?", ["@media (max-width: 640px)", "@phone", "responsive: true"], 0, "La media query applique des styles selon la largeur d’écran."],
    ["Dans le modèle de boîte, que fait padding ?", ["Espace à l’intérieur, entre le contenu et la bordure", "Espace à l’extérieur", "Épaisseur du texte"], 0, "padding = respiration intérieure de la boîte."],
    ["Quel type de champ pour un numéro de téléphone ?", ["type=\"tel\"", "type=\"phone\"", "type=\"number\""], 0, "type=\"tel\" ouvre le clavier téléphonique sur mobile."]
  ];

  function read(key, fallback) {
    try { var v = JSON.parse(localStorage.getItem(key)); return v == null ? fallback : v; }
    catch (e) { return fallback; }
  }
  function write(key, value) { try { localStorage.setItem(key, JSON.stringify(value)); } catch (e) {} }
  function done() {
    var list = read("carbone-learn-progress-html-css", []);
    if (!Array.isArray(list)) return [];
    return STEPS.map(function (s) { return s[0]; })
      .filter(function (slug) { return list.indexOf(slug) !== -1; });
  }
  function challenges() {
    var list = read("carbone-learn-atelier", []);
    if (!Array.isArray(list)) return [];
    return BADGES.map(function (b) { return b[0]; })
      .filter(function (id) { return list.indexOf(id) !== -1; });
  }
  function rootPrefix() {
    var s = document.querySelector('script[src*="assets/platform.js"]');
    return s ? s.getAttribute("src").replace(/assets\/platform\.js.*$/, "") : "";
  }
  function nextStep() {
    var d = done();
    for (var i = 0; i < STEPS.length; i++) if (d.indexOf(STEPS[i][0]) === -1) return { slug: STEPS[i][0], title: STEPS[i][1], index: i };
    return null;
  }
  function recordActivity() {
    var days = read("carbone-learn-activity", []);
    var today = new Date().toISOString().slice(0, 10);
    if (days.indexOf(today) === -1) { days.push(today); write("carbone-learn-activity", days); }
  }
  function weekInfo() {
    var days = read("carbone-learn-activity", []);
    var now = new Date(); var dow = (now.getDay() + 6) % 7;
    var monday = new Date(now); monday.setDate(now.getDate() - dow); monday.setHours(0,0,0,0);
    var activeThisWeek = days.filter(function (d) { return new Date(d + "T12:00:00") >= monday; }).length;
    var goal = read("carbone-learn-weekly-goal", 2);
    return { activeDays: activeThisWeek, goal: goal, reached: activeThisWeek >= goal };
  }

  window.CARBONE_PLATFORM = {
    steps: STEPS, badges: BADGES, revision: REVISION,
    done: done, challenges: challenges, nextStep: nextStep, weekInfo: weekInfo,
    read: read, write: write, rootPrefix: rootPrefix
  };

  document.addEventListener("carbone-challenge-passed", recordActivity);

  document.addEventListener("DOMContentLoaded", function () {
    var root = rootPrefix();

    /* Service worker : hors-ligne après la première visite */
    if ("serviceWorker" in navigator) {
      navigator.serviceWorker.register(root + "sw.js").catch(function () {});
    }

    /* Bouton Reprendre géant sur l’accueil */
    var slot = document.getElementById("resume-slot");
    if (slot) {
      var d = done(); var nx = nextStep();
      if (d.length > 0 && nx) {
        slot.innerHTML = '<section class="section callout resume-card"><p class="eyebrow">Content de te revoir</p>' +
          "<h2>Reprendre : " + nx.title + "</h2>" +
          "<p>Tu as terminé <strong>" + d.length + " étape(s) sur " + STEPS.length + "</strong>. On reprend exactement où tu t’étais arrêté, sans pression.</p>" +
          '<p><a class="button primary resume-btn" href="cours/html-css/' + nx.slug + '.html">▶ Reprendre maintenant</a> ' +
          '<a class="button" href="tableau-de-bord.html">Mon apprentissage</a></p></section>';
      } else if (!nx) {
        slot.innerHTML = '<section class="section callout resume-card"><h2>🎉 Cours terminé !</h2>' +
          "<p>Tu as fini les " + STEPS.length + " étapes du cours HTML et CSS. Récupère ton attestation et montre ton projet.</p>" +
          '<p><a class="button primary resume-btn" href="attestation.html">Voir mon attestation</a></p></section>';
      }
    }

    /* Catalogue : recherche + filtres */
    var search = document.getElementById("catalog-search");
    if (search) {
      var cards = Array.prototype.slice.call(document.querySelectorAll("#cours .card"));
      var filterBtns = Array.prototype.slice.call(document.querySelectorAll("[data-filter]"));
      var activeFilter = "tous";
      var empty = document.getElementById("catalog-empty");
      function apply() {
        var q = search.value.trim().toLowerCase(); var visible = 0;
        cards.forEach(function (card) {
          var text = card.textContent.toLowerCase();
          var level = (card.getAttribute("data-level") || "").toLowerCase();
          var available = card.getAttribute("data-available") === "oui";
          var okQ = !q || text.indexOf(q) !== -1;
          var okF = activeFilter === "tous" ||
            (activeFilter === "disponible" && available) ||
            (activeFilter === "bientot" && !available) ||
            level === activeFilter;
          card.style.display = okQ && okF ? "" : "none";
          if (okQ && okF) visible++;
        });
        if (empty) empty.hidden = visible !== 0;
      }
      search.addEventListener("input", apply);
      filterBtns.forEach(function (btn) {
        btn.addEventListener("click", function () {
          activeFilter = btn.getAttribute("data-filter");
          filterBtns.forEach(function (b) { b.classList.toggle("primary", b === btn); });
          apply();
        });
      });
    }


    /* Lecteur de leçon : barre fixe étape x/13, sommaire, taille du texte */
    var article = document.querySelector("article.lesson[data-lesson]");
    if (article) {
      var slugNow = article.getAttribute("data-lesson");
      var idx = STEPS.map(function (x) { return x[0]; }).indexOf(slugNow);
      var bar = document.createElement("div");
      bar.className = "lesson-bar";
      var doneList = done();
      var firstOpen = STEPS.findIndex(function (st) { return doneList.indexOf(st[0]) === -1; });
      var sommaire = STEPS.map(function (st, i) {
        var isDone = doneList.indexOf(st[0]) !== -1;
        if (firstOpen !== -1 && i > firstOpen) {
          return "<li>🔒 " + st[1] + "</li>";
        }
        return '<li><a href="' + st[0] + '.html">' + (isDone ? "✓ " : "") + st[1] + "</a></li>";
      }).join("");
      bar.innerHTML = "<span><strong>Étape " + (idx + 1) + " / " + STEPS.length + "</strong></span>" +
        '<details class="sommaire"><summary>Sommaire du cours</summary><ol>' + sommaire + "</ol></details>" +
        '<span class="text-size"><button type="button" id="text-minus" aria-label="Texte plus petit">A-</button>' +
        '<button type="button" id="text-plus" aria-label="Texte plus grand">A+</button></span>' +
        '<span id="offline-badge">' + (navigator.onLine ? "" : "📴 Hors-ligne : le cours reste disponible") + "</span>";
      article.insertBefore(bar, article.firstChild);
      var size = read("carbone-learn-text-size", 100);
      function applySize() { document.documentElement.style.fontSize = size + "%"; write("carbone-learn-text-size", size); }
      applySize();
      bar.querySelector("#text-minus").addEventListener("click", function () { size = Math.max(90, size - 10); applySize(); });
      bar.querySelector("#text-plus").addEventListener("click", function () { size = Math.min(140, size + 10); applySize(); });
      window.addEventListener("offline", function () {
        var b = document.getElementById("offline-badge");
        if (b) b.textContent = "📴 Hors-ligne : le cours reste disponible";
      });
      window.addEventListener("online", function () {
        var b = document.getElementById("offline-badge");
        if (b) b.textContent = "";
      });
    }

    /* Note personnelle + favori sur chaque leçon */
    var lessonMain = document.querySelector("article.lesson[data-lesson]");
    if (lessonMain) {
      var slug = lessonMain.getAttribute("data-lesson");
      var notes = read("carbone-learn-notes", {});
      var favs = read("carbone-learn-favorites", []);
      var box = document.createElement("section");
      box.className = "section callout note-box";
      box.innerHTML = "<h2>Ma note sur cette étape</h2>" +
        "<p>Écris ici ce que tu veux retenir. C’est enregistré sur ton appareil, automatiquement.</p>" +
        '<p><textarea id="lesson-note" rows="3" style="width:100%" placeholder="Exemple : ne pas oublier de fermer les balises…"></textarea></p>' +
        '<p><button class="button" id="lesson-fav" type="button"></button> ' +
        '<span id="note-saved" role="status"></span></p>';
      lessonMain.appendChild(box);
      var ta = box.querySelector("#lesson-note");
      ta.value = notes[slug] || "";
      ta.addEventListener("input", function () {
        notes[slug] = ta.value; write("carbone-learn-notes", notes);
        box.querySelector("#note-saved").textContent = "✓ Enregistré";
      });
      var favBtn = box.querySelector("#lesson-fav");
      function favLabel() { favBtn.textContent = favs.indexOf(slug) !== -1 ? "★ Dans mes favoris" : "☆ Ajouter aux favoris"; }
      favLabel();
      favBtn.addEventListener("click", function () {
        var i = favs.indexOf(slug);
        if (i === -1) favs.push(slug); else favs.splice(i, 1);
        write("carbone-learn-favorites", favs); favLabel();
      });
    }
  });
})();
