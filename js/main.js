/* ==========================================================================
   CITIPORT — shared script
   Mobile nav drawer · scroll reveal · active nav link
   Respects prefers-reduced-motion.
   ========================================================================== */
(function () {
  "use strict";

  var reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var body = document.body;

  /* ---- mobile nav drawer ---- */
  var toggle = document.querySelector(".menu-toggle");
  var nav = document.querySelector(".nav-links");
  var scrim = document.querySelector(".nav-scrim");

  function closeMenu() {
    body.classList.remove("menu-open");
    if (toggle) toggle.setAttribute("aria-expanded", "false");
  }
  function openMenu() {
    body.classList.add("menu-open");
    if (toggle) toggle.setAttribute("aria-expanded", "true");
  }

  if (toggle && nav) {
    toggle.addEventListener("click", function () {
      if (body.classList.contains("menu-open")) closeMenu(); else openMenu();
    });
    nav.addEventListener("click", function (e) {
      if (e.target.closest("a") && body.classList.contains("menu-open")) closeMenu();
    });
    if (scrim) scrim.addEventListener("click", closeMenu);
    document.addEventListener("keydown", function (e) {
      if (e.key === "Escape" && body.classList.contains("menu-open")) {
        closeMenu();
        toggle.focus();
      }
    });
  }

  /* ---- active nav link (relative-path aware) ---- */
  var here = window.location.pathname.split("/").pop() || "index.html";
  document.querySelectorAll(".nav-link").forEach(function (link) {
    var target = link.getAttribute("href").split("/").pop();
    if (target === here || (here === "" && target === "index.html")) {
      link.classList.add("active");
    }
  });

  /* ---- scroll reveal ---- */
  var revealEls = document.querySelectorAll(".reveal");
  document.querySelectorAll("[data-stagger]").forEach(function (group) {
    var i = 0;
    group.querySelectorAll(":scope > .reveal").forEach(function (el) {
      el.style.setProperty("--i", i++);
    });
  });

  if (reduceMotion || !("IntersectionObserver" in window)) {
    revealEls.forEach(function (el) { el.classList.add("is-visible"); });
  } else {
    var revObs = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (entry.isIntersecting) {
          entry.target.classList.add("is-visible");
          revObs.unobserve(entry.target);
        }
      });
    }, { threshold: 0.12, rootMargin: "0px 0px -8% 0px" });
    revealEls.forEach(function (el) { revObs.observe(el); });
  }

  /* ---- homepage quote widget: hands off to the full booking flow ---- */
  var quoteForm = document.getElementById("quoteWidgetForm");
  if (quoteForm) {
    quoteForm.addEventListener("submit", function (e) {
      e.preventDefault();
      var params = new URLSearchParams();
      var pickup = document.getElementById("qwPickup").value;
      var dropoff = document.getElementById("qwDropoff").value;
      var date = document.getElementById("qwDate").value;
      var pax = document.getElementById("qwPax").value;
      if (pickup) params.set("pickup", pickup);
      if (dropoff) params.set("dropoff", dropoff);
      if (date) params.set("date", date);
      if (pax) params.set("pax", pax);
      window.location.href = "./book.html?" + params.toString();
    });
  }
})();
