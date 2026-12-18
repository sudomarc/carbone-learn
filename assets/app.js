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
    toggle.addEventListener("click", function () {
      var next = root.getAttribute("data-theme") === "dark" ? "light" : "dark";
      root.setAttribute("data-theme", next);
      try { localStorage.setItem("carbone-learn-theme", next); } catch (e) {}
    });
  }

  var KEY = "carbone-learn-progress-html-css";
  function readProgress() {
    try { return JSON.parse(localStorage.getItem(KEY) || "[]"); } catch (e) { return []; }
  }
  function writeProgress(list) {
    try { localStorage.setItem(KEY, JSON.stringify(list)); } catch (e) {}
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
