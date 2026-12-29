(function () {
  var root = document.documentElement;
  var saved = null;
  try { saved = localStorage.getItem("carbone-learn-theme"); } catch (e) {}
  if (saved === "dark" || saved === "light") {
    root.setAttribute("data-theme", saved);
  } else if (window.matchMedia("(prefers-color-scheme: dark)").matches) {
    root.setAttribute("data-theme", "dark");
  }
  var toggle = document.getElementById("theme-toggle");
  if (toggle) {
    var syncToggle = function () {
      toggle.setAttribute("aria-pressed", root.getAttribute("data-theme") === "dark" ? "true" : "false");
    };
    syncToggle();
    toggle.addEventListener("click", function () {
      var next = root.getAttribute("data-theme") === "dark" ? "light" : "dark";
      root.setAttribute("data-theme", next);
      syncToggle();
      try { localStorage.setItem("carbone-learn-theme", next); } catch (e) {}
    });
  }

  var KEY = "carbone-learn-progress-html-css";
  function readProgress() {
    try { return JSON.parse(localStorage.getItem(KEY) || "[]"); } catch (e) { return []; }
  }
  function writeProgress(list) {
    try { localStorage.setItem(KEY, JSON.stringify(list)); } catch (e) {}
    if (window.CARBONE_DB) window.CARBONE_DB.syncProgress();
  }

  // Course page: progress bar + lesson checkmarks
  var rows = document.querySelectorAll(".lesson-row");
  if (rows.length) {
    var done = readProgress();
    var count = 0;
    rows.forEach(function (row) {
      if (done.indexOf(row.getAttribute("data-lesson")) !== -1) {
        row.classList.add("done");
        count += 1;
      }
    });
    var label = document.getElementById("progress-label");
    var bar = document.getElementById("progress-bar");
    var fill = document.getElementById("progress-fill");
    if (label) label.textContent = "Ta progression : " + count + (count > 1 ? " étapes terminées" : " étape terminée") + " sur " + rows.length;
    if (bar) bar.setAttribute("aria-valuenow", String(count));
    if (fill) fill.style.width = (count / rows.length * 100) + "%";
  }

  // Lesson page: mark as done
  var doneButton = document.querySelector("[data-done]");
  if (doneButton) {
    var slug = doneButton.getAttribute("data-done");
    function refreshDone() {
      var isDone = readProgress().indexOf(slug) !== -1;
      doneButton.setAttribute("aria-pressed", isDone ? "true" : "false");
      doneButton.textContent = isDone ? "✓ Leçon terminée" : "Marquer cette leçon comme terminée";
    }
    refreshDone();
    doneButton.addEventListener("click", function () {
      var list = readProgress();
      var idx = list.indexOf(slug);
      if (idx === -1) list.push(slug); else list.splice(idx, 1);
      writeProgress(list);
      refreshDone();
    });
  }

  // Parcours verrouillé : on ne passe à l’étape suivante que si le défi est trouvé
  var ORDER = ["lecon-0-preparer-ton-espace-de-travail","lecon-1-decouvrir-le-web","lecon-2-structure-html","lecon-3-textes-liens-images","lecon-4-listes-formulaires","lecon-5-premiers-styles-css","lecon-6-modele-de-boite","lecon-7-flexbox","lecon-8-responsive-projet-final","projet-cafe-etape-1-structure","projet-cafe-etape-2-menu-horaires","projet-cafe-etape-3-style-css","projet-cafe-etape-4-formulaire-reservation"];

  // Page du cours : verrouiller les étapes après la première non terminée
  if (rows.length) {
    var doneList = readProgress();
    var firstOpen = ORDER.findIndex(function (slug) { return doneList.indexOf(slug) === -1; });
    rows.forEach(function (row) {
      var slug = row.getAttribute("data-lesson");
      var idx = ORDER.indexOf(slug);
      if (firstOpen !== -1 && idx > firstOpen) {
        row.classList.add("locked");
        var link = row.querySelector("a");
        if (link) {
          link.setAttribute("aria-disabled", "true");
          link.textContent = "🔒 " + link.textContent;
          link.addEventListener("click", function (e) {
            e.preventDefault();
            alert("Étape verrouillée : termine d’abord l’étape en cours et réussis son défi interactif pour débloquer la suite.");
          });
        }
      }
    });
  }

  // Page leçon : bouton suivant et validation verrouillés tant que les défis ne sont pas trouvés
  var challengeBoxes = document.querySelectorAll(".inline-challenge");
  if (challengeBoxes.length && doneButton) {
    var lessonSlug = doneButton.getAttribute("data-done");
    var nextLink = document.querySelector(".lesson-nav a.next-lesson");
    function challengesPassed() {
      var doneChallenges = window.CARBONE_CHALLENGE_DONE ? window.CARBONE_CHALLENGE_DONE() : [];
      return Array.prototype.every.call(challengeBoxes, function (box) {
        return doneChallenges.indexOf(box.getAttribute("data-challenge")) !== -1;
      });
    }
    function refreshGate() {
      var passed = challengesPassed() || readProgress().indexOf(lessonSlug) !== -1;
      doneButton.disabled = !passed;
      doneButton.textContent = readProgress().indexOf(lessonSlug) !== -1
        ? "✓ Leçon terminée"
        : (passed ? "Marquer cette leçon comme terminée" : "🔒 Réussis le défi interactif pour terminer la leçon");
      if (nextLink) {
        nextLink.classList.toggle("locked", !passed);
        nextLink.setAttribute("aria-disabled", passed ? "false" : "true");
        if (!passed && nextLink.textContent.indexOf("🔒") === -1) {
          nextLink.textContent = "🔒 " + nextLink.textContent;
        }
        if (passed) nextLink.textContent = nextLink.textContent.replace("🔒 ", "");
      }
      var gateNote = document.getElementById("gate-note");
      if (gateNote) {
        gateNote.textContent = passed
          ? "✓ Défi trouvé : l’étape suivante est débloquée."
          : "🔒 Étape suivante verrouillée : réussis le défi interactif de cette leçon (tous les tests en vert) pour continuer.";
      }
    }
    if (nextLink) {
      nextLink.addEventListener("click", function (e) {
        if (!challengesPassed() && readProgress().indexOf(lessonSlug) === -1) {
          e.preventDefault();
          var first = document.querySelector(".inline-challenge:not(.challenge-passed)") || challengeBoxes[0];
          first.scrollIntoView({ behavior: "smooth" });
          alert("Pas encore : réussis d’abord le défi interactif de cette leçon. Quand tous les tests seront verts, l’étape suivante se débloquera.");
        }
      });
    }
    document.addEventListener("carbone-challenge-passed", function () {
      if (challengesPassed()) {
        var list = readProgress();
        if (list.indexOf(lessonSlug) === -1) { list.push(lessonSlug); writeProgress(list); }
      }
      refreshGate();
    });
    refreshGate();
  }

  // Quiz
  document.querySelectorAll(".quiz").forEach(function (quiz) {
    var feedback = quiz.querySelector(".quiz-feedback");
    quiz.querySelectorAll(".quiz-option").forEach(function (option) {
      option.addEventListener("click", function () {
        var right = option.getAttribute("data-correct") === "true";
        quiz.querySelectorAll(".quiz-option").forEach(function (o) {
          o.classList.remove("right", "wrong");
        });
        option.classList.add(right ? "right" : "wrong");
        feedback.textContent = (right ? "Bonne réponse. " : "Pas tout à fait. ") + (feedback.getAttribute("data-why") || "");
      });
    });
  });
})();
