(function () {
  var KEY = "carbone-learn-atelier";
  function readDone() {
    try { return JSON.parse(localStorage.getItem(KEY) || "[]"); } catch (e) { return []; }
  }
  function saveDone(list) {
    try { localStorage.setItem(KEY, JSON.stringify(list)); } catch (e) {}
  }
  window.CARBONE_CHALLENGE_DONE = readDone;

  document.querySelectorAll(".inline-challenge").forEach(function (box) {
    var id = box.getAttribute("data-challenge");
    var challenge = (window.CARBONE_CHALLENGES || []).filter(function (c) { return c.id === id; })[0];
    if (!challenge) return;
    var hintIndex = 0;
    var alreadyDone = readDone().indexOf(id) !== -1;

    box.innerHTML =
      '<p class="eyebrow">À toi de coder — dans la leçon</p>' +
      "<h2>" + challenge.title + "</h2>" +
      '<div class="challenge-text">' + challenge.text + "</div>" +
      "<h3>Tests à réussir pour continuer</h3>" +
      '<ul class="test-list"></ul>' +
      '<div class="workshop-grid">' +
      '<div><label class="workshop-label" for="code-editor-' + id + '">Ton code</label>' +
      '<textarea class="code-editor" id="code-editor-' + id + '" spellcheck="false" aria-label="Éditeur de code du défi. Tabulation insère des espaces, Échap sort de l’éditeur."></textarea></div>' +
      '<div><p class="workshop-label">Aperçu en direct</p>' +
      '<iframe class="preview" title="Aperçu de ton code" sandbox="allow-same-origin"></iframe></div>' +
      "</div>" +
      '<p class="challenge-feedback" role="status"></p>' +
      '<div class="workshop-actions">' +
      '<button class="button primary check-btn" type="button">Vérifier : ai-je trouvé ?</button>' +
      '<button class="button hint-btn" type="button">Indice</button>' +
      '<button class="button reset-btn" type="button">Recommencer</button>' +
      '<button class="button solution-btn" type="button">Voir la solution</button>' +
      "</div>" +
      '<div class="hint-box"></div>';

    var editor = box.querySelector(".code-editor");
    var preview = box.querySelector(".preview");
    var list = box.querySelector(".test-list");
    var feedback = box.querySelector(".challenge-feedback");
    editor.value = challenge.starter;

    challenge.tests.forEach(function (t) {
      var li = document.createElement("li");
      li.textContent = t[0];
      list.appendChild(li);
    });

    function updatePreview() {
      preview.srcdoc = '<!doctype html><html lang="fr"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><style>body{font-family:system-ui,sans-serif;padding:1rem;color:#161613}</style></head><body>' + editor.value + "</body></html>";
    }

    function markPassed() {
      var done = readDone();
      if (done.indexOf(id) === -1) { done.push(id); saveDone(done); }
      box.classList.add("challenge-passed");
      document.dispatchEvent(new CustomEvent("carbone-challenge-passed", { detail: { id: id } }));
    }

    function runTests() {
      var doc = preview.contentDocument;
      var items = list.querySelectorAll("li");
      var passed = 0;
      challenge.tests.forEach(function (t, i) {
        var ok = false;
        try { ok = !!t[1](doc, preview.contentWindow, editor.value); } catch (e) { ok = false; }
        items[i].className = ok ? "pass" : "fail";
        items[i].textContent = (ok ? "✓ " : "✗ ") + t[0];
        if (ok) passed++;
      });
      if (passed === challenge.tests.length) {
        feedback.className = "challenge-feedback found";
        feedback.textContent = "✓ Trouvé ! Tous les tests passent (" + passed + "/" + challenge.tests.length + "). Tu peux passer à la suite de la leçon.";
        markPassed();
      } else {
        feedback.className = "challenge-feedback not-found";
        feedback.textContent = "✗ Pas encore trouvé : " + passed + "/" + challenge.tests.length + " tests réussis. Regarde les tests en rouge, corrige ton code, puis revérifie. Tu ne pourras passer à l’étape suivante que lorsque tout sera vert.";
      }
    }

    box.querySelector(".check-btn").addEventListener("click", function () {
      updatePreview();
      setTimeout(runTests, 400);
    });
    box.querySelector(".hint-btn").addEventListener("click", function () {
      var hintBox = box.querySelector(".hint-box");
      var p = document.createElement("p");
      p.className = "hint";
      if (hintIndex < challenge.hints.length) {
        p.textContent = "Indice " + (hintIndex + 1) + " : " + challenge.hints[hintIndex];
        hintIndex++;
      } else {
        p.textContent = "Tu as tous les indices. Relis l’explication juste au-dessus, ou regarde la solution puis réécris-la toi-même.";
      }
      hintBox.appendChild(p);
    });
    box.querySelector(".reset-btn").addEventListener("click", function () {
      editor.value = challenge.starter;
      hintIndex = 0;
      box.querySelector(".hint-box").innerHTML = "";
      feedback.textContent = "";
      list.querySelectorAll("li").forEach(function (li, i) {
        li.className = "";
        li.textContent = challenge.tests[i][0];
      });
      updatePreview();
    });
    box.querySelector(".solution-btn").addEventListener("click", function () {
      if (confirm("Voir la solution ? Essaie d’abord avec les indices, tu apprendras plus.")) {
        editor.value = challenge.solution;
        updatePreview();
        feedback.className = "challenge-feedback";
        feedback.textContent = "Voici une solution possible. Lis-la, comprends chaque ligne, puis clique Recommencer et réécris-la toi-même, puis vérifie.";
      }
    });

    var timer = null;
    editor.addEventListener("input", function () {
      clearTimeout(timer);
      timer = setTimeout(updatePreview, 300);
    });
    editor.addEventListener("keydown", function (e) {
      if (e.key === "Escape") { editor.blur(); return; }
      if (e.key === "Tab") {
        e.preventDefault();
        editor.setRangeText("  ", editor.selectionStart, editor.selectionEnd, "end");
        updatePreview();
      }
    });

    if (alreadyDone) {
      box.classList.add("challenge-passed");
      feedback.className = "challenge-feedback found";
      feedback.textContent = "✓ Défi déjà réussi. Tu peux le refaire pour t’entraîner, ou continuer la leçon.";
      list.querySelectorAll("li").forEach(function (li, i) {
        li.className = "pass";
        li.textContent = "✓ " + challenge.tests[i][0];
      });
    }
    updatePreview();
  });
})();
