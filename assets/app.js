(function () {
  var root = document.documentElement;
  var saved = null;
  try { saved = localStorage.getItem("carbone-learn-theme"); } catch (e) {}
  if (saved === "dark" || saved === "light") {
    root.setAttribute("data-theme", saved);
  } else if (window.matchMedia("(prefers-color-scheme: dark)").matches) {
    root.setAttribute("data-theme", "dark");
  }
  document.getElementById("theme-toggle").addEventListener("click", function () {
    var next = root.getAttribute("data-theme") === "dark" ? "light" : "dark";
    root.setAttribute("data-theme", next);
    try { localStorage.setItem("carbone-learn-theme", next); } catch (e) {}
  });

  var buttons = Array.prototype.slice.call(document.querySelectorAll(".filter"));
  var cards = Array.prototype.slice.call(document.querySelectorAll(".card"));
  var status = document.getElementById("filter-status");
  buttons.forEach(function (button) {
    button.addEventListener("click", function () {
      var filter = button.getAttribute("data-filter");
      buttons.forEach(function (b) {
        var active = b === button;
        b.classList.toggle("is-active", active);
        b.setAttribute("aria-pressed", active ? "true" : "false");
      });
      var shown = 0;
      cards.forEach(function (card) {
        var categories = (card.getAttribute("data-category") || "").split(" ");
        var visible = filter === "tous" || categories.indexOf(filter) !== -1;
        card.hidden = !visible;
        if (visible) shown += 1;
      });
      status.textContent = shown + (shown > 1 ? " tutoriels affichés" : " tutoriel affiché");
    });
  });
})();
