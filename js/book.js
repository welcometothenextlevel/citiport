/* ==========================================================================
   CITIPORT — booking flow (book.html only)
   Vanilla JS, no dependencies. Three-step form, in-memory state, a simple
   zone-based fare estimate, and two clearly-separated completion paths:
   a real (placeholder) enquiry submission, and an obvious payment demo.
   ========================================================================== */
(function () {
  "use strict";

  /* ------------------------------------------------------------------------
     REPLACE THESE TWO PLACEHOLDERS TO GO LIVE — see README.md for details.
     ------------------------------------------------------------------------ */

  // Formspree-style endpoint for "Request booking". While this still
  // contains square brackets, the form shows a demo confirmation instead of
  // making a network request. Replace with a real endpoint (e.g.
  // "https://formspree.io/f/xxxxxxxx") to receive real booking requests.
  var FORM_ENDPOINT = "[FORM_ENDPOINT]";

  // Stripe Payment Link for "Pay now". While this still contains square
  // brackets, the button shows an explanatory demo message instead of
  // opening a payment page. Replace with a real Stripe Payment Link URL
  // (e.g. "https://buy.stripe.com/xxxxxxxx") to accept real card payments.
  var STRIPE_PAYMENT_LINK = "[STRIPE_PAYMENT_LINK]";

  var form = document.getElementById("bookingForm");
  if (!form) return; // book.js only runs on book.html

  /* ---- zone lookup for the fare estimate ---- */
  var ZONE_LABELS = {
    cbd: "Sydney CBD",
    eastern: "Eastern Suburbs",
    innerwest: "Inner West",
    northshore: "North Shore & Chatswood",
    western: "Western Sydney & Parramatta",
    airport: "Sydney Airport (T1/T2/T3)",
    circularquay: "Circular Quay Cruise Terminal",
    whitebay: "White Bay Cruise Terminal",
    other: "Other Sydney suburb"
  };

  // Known popular-route fares (matches fares.html exactly). Keyed by
  // "zoneA|zoneB" sorted alphabetically so lookup direction doesn't matter.
  var FARE_OVERRIDES = {
    "airport|cbd": 75,
    "airport|eastern": 85,
    "airport|western": 95,
    "airport|northshore": 80,
    "circularquay|airport": 80,
    "cbd|whitebay": 60
  };

  // Distance "band" per zone, used to derive an estimate for any pair not
  // covered above — a simple distance-band lookup, not a mapping API.
  var ZONE_BAND = {
    airport: 0, cbd: 1, eastern: 1, circularquay: 1, whitebay: 1,
    innerwest: 1, northshore: 2, other: 2, western: 3
  };

  function fareKey(a, b) {
    return [a, b].sort().join("|");
  }

  function estimateFare(pickup, dropoff, isReturn) {
    if (!pickup || !dropoff) return null;
    var key = fareKey(pickup, dropoff);
    var base;
    if (pickup === dropoff) {
      base = 45; // short local hop within the same area
    } else if (FARE_OVERRIDES.hasOwnProperty(key)) {
      base = FARE_OVERRIDES[key];
    } else {
      var diff = Math.abs((ZONE_BAND[pickup] || 2) - (ZONE_BAND[dropoff] || 2));
      base = Math.round((55 + diff * 12) / 5) * 5;
    }
    return isReturn ? base * 2 : base;
  }

  /* ------------------------------------------------------------------------
     Step navigation
     ------------------------------------------------------------------------ */
  var steps = Array.prototype.slice.call(form.querySelectorAll(".booking-step"));
  var progressItems = Array.prototype.slice.call(document.querySelectorAll(".booking-progress li"));
  var currentStep = 1;

  function showStep(n) {
    currentStep = n;
    steps.forEach(function (panel) {
      panel.classList.toggle("is-active", Number(panel.dataset.stepPanel) === n);
    });
    progressItems.forEach(function (item) {
      var s = Number(item.dataset.step);
      item.classList.toggle("is-active", s === n);
      item.classList.toggle("is-done", s < n);
    });
    var activePanel = form.querySelector('.booking-step[data-step-panel="' + n + '"]');
    if (activePanel) {
      var heading = activePanel.querySelector("h2");
      if (heading) heading.setAttribute("tabindex", "-1"), heading.focus({ preventScroll: true });
      activePanel.scrollIntoView({ behavior: "smooth", block: "start" });
    }
  }

  function fieldsInStep(n) {
    var panel = form.querySelector('.booking-step[data-step-panel="' + n + '"]');
    return Array.prototype.slice.call(panel.querySelectorAll("input[required], select[required], textarea[required]"))
      .filter(function (el) { return el.offsetParent !== null; }); // skip hidden (e.g. flight number)
  }

  function validateStep(n) {
    var ok = true;
    fieldsInStep(n).forEach(function (el) {
      var field = el.closest(".field");
      var valid = el.checkValidity();
      if (field) field.classList.toggle("has-error", !valid);
      if (!valid) ok = false;
    });
    return ok;
  }

  form.addEventListener("click", function (e) {
    var nextBtn = e.target.closest("[data-next-step]");
    var prevBtn = e.target.closest("[data-prev-step]");
    if (nextBtn) {
      if (!validateStep(currentStep)) return;
      if (currentStep === 2) populateSummary();
      showStep(Math.min(currentStep + 1, 3));
    } else if (prevBtn) {
      showStep(Math.max(currentStep - 1, 1));
    }
  });

  /* ---- one-way / return toggle ---- */
  var tripTypeInput = document.getElementById("tripType");
  document.querySelectorAll("[data-trip-type]").forEach(function (btn) {
    btn.addEventListener("click", function () {
      document.querySelectorAll("[data-trip-type]").forEach(function (b) {
        b.classList.toggle("is-active", b === btn);
        b.setAttribute("aria-pressed", String(b === btn));
      });
      tripTypeInput.value = btn.dataset.tripType;
    });
  });

  /* ---- flight number field only shows for airport pickup/drop-off ---- */
  var pickupArea = document.getElementById("pickupArea");
  var dropoffArea = document.getElementById("dropoffArea");
  var flightField = document.getElementById("flightNumberField");

  function syncFlightField() {
    var showFlight = pickupArea.value === "airport" || dropoffArea.value === "airport";
    flightField.hidden = !showFlight;
  }
  pickupArea.addEventListener("change", syncFlightField);
  dropoffArea.addEventListener("change", syncFlightField);

  /* ---- prefill from the homepage quote widget (?pickup=&dropoff=&date=&pax=) ---- */
  (function prefillFromQuery() {
    var params = new URLSearchParams(window.location.search);
    var pickup = params.get("pickup");
    var dropoff = params.get("dropoff");
    var date = params.get("date");
    var pax = params.get("pax");
    if (pickup && ZONE_LABELS[pickup]) pickupArea.value = pickup;
    if (dropoff && ZONE_LABELS[dropoff]) dropoffArea.value = dropoff;
    if (date) document.getElementById("tripDate").value = date;
    if (pax) document.getElementById("passengers").value = pax;
    syncFlightField();
  })();

  /* ---- minimum date = today ---- */
  var dateInput = document.getElementById("tripDate");
  var today = new Date();
  var todayStr = today.getFullYear() + "-" + String(today.getMonth() + 1).padStart(2, "0") + "-" + String(today.getDate()).padStart(2, "0");
  dateInput.min = todayStr;

  /* ------------------------------------------------------------------------
     Step 3 — summary + fare estimate
     ------------------------------------------------------------------------ */
  function fmtTime12(t) {
    if (!t) return "";
    var parts = t.split(":");
    var h = Number(parts[0]);
    var m = parts[1];
    var suffix = h >= 12 ? "pm" : "am";
    var h12 = h % 12 || 12;
    return h12 + ":" + m + suffix;
  }

  function populateSummary() {
    var tripType = tripTypeInput.value === "return" ? "Return" : "One-way";
    var pickup = pickupArea.value, dropoff = dropoffArea.value;
    var pickupAddr = document.getElementById("pickupAddress").value.trim();
    var dropoffAddr = document.getElementById("dropoffAddress").value.trim();
    var date = dateInput.value, time = document.getElementById("tripTime").value;
    var pax = document.getElementById("passengers").value;
    var luggage = document.getElementById("luggage").value;
    var childSeats = document.getElementById("childSeats").value;
    var ndis = document.getElementById("ndisBooking").checked;
    var flight = document.getElementById("flightNumber").value.trim();
    var name = document.getElementById("contactName").value.trim();
    var email = document.getElementById("contactEmail").value.trim();
    var phone = document.getElementById("contactPhone").value.trim();
    var instructions = document.getElementById("contactInstructions").value.trim();

    document.getElementById("sumTripType").textContent = tripType;
    document.getElementById("sumPickup").textContent = (ZONE_LABELS[pickup] || "—") + (pickupAddr ? " — " + pickupAddr : "");
    document.getElementById("sumDropoff").textContent = (ZONE_LABELS[dropoff] || "—") + (dropoffAddr ? " — " + dropoffAddr : "");

    var flightRow = document.getElementById("sumFlightRow");
    if (flight) { flightRow.hidden = false; document.getElementById("sumFlight").textContent = flight; }
    else { flightRow.hidden = true; }

    var dateLabel = date ? new Date(date + "T00:00:00").toLocaleDateString("en-AU", { weekday: "short", day: "numeric", month: "short", year: "numeric" }) : "—";
    document.getElementById("sumDateTime").textContent = dateLabel + (time ? " at " + fmtTime12(time) : "");
    document.getElementById("sumPax").textContent = pax + (Number(pax) === 1 ? " passenger" : " passengers");
    document.getElementById("sumLuggage").textContent = luggage + " bag" + (Number(luggage) === 1 ? "" : "s") + " · " + childSeats + " child seat" + (Number(childSeats) === 1 ? "" : "s");

    var ndisRow = document.getElementById("sumNdisRow");
    ndisRow.hidden = !ndis;

    document.getElementById("sumContact").textContent = name + " · " + phone + " · " + email;

    var instrRow = document.getElementById("sumInstructionsRow");
    if (instructions) { instrRow.hidden = false; document.getElementById("sumInstructions").textContent = instructions; }
    else { instrRow.hidden = true; }

    var fare = estimateFare(pickup, dropoff, tripTypeInput.value === "return");
    document.getElementById("fareAmount").textContent = fare ? "$" + fare : "$—";
  }

  /* ------------------------------------------------------------------------
     "Pay now" — clearly a demo, never a fake card form
     ------------------------------------------------------------------------ */
  var payNowBtn = document.getElementById("payNowBtn");
  var payPanel = document.getElementById("payPanel");
  var payPanelMessage = document.getElementById("payPanelMessage");
  var summaryBlock = document.getElementById("bookingSummary");

  payNowBtn.addEventListener("click", function () {
    var isLive = STRIPE_PAYMENT_LINK.indexOf("[") !== 0;
    if (isLive) {
      window.open(STRIPE_PAYMENT_LINK, "_blank", "noopener");
      payPanelMessage.textContent = "A secure Stripe payment page has opened in a new tab. Come back here once you've paid.";
    } else {
      payPanelMessage.textContent = "Online payment isn't switched on for this demo site yet. In the live version, this button opens a secure Stripe payment page for the estimated fare shown above. Choose “Request booking” instead to test the enquiry flow.";
    }
    payPanel.classList.add("is-active");
    document.getElementById("step3BackRow").hidden = true;
    [].forEach.call(document.querySelectorAll(".pay-options, .fares-table-note"), function (el) { el.style.display = "none"; });
  });

  document.getElementById("payPanel").addEventListener("click", function (e) {
    if (e.target.closest("[data-back-to-summary]")) {
      payPanel.classList.remove("is-active");
      document.getElementById("step3BackRow").hidden = false;
      [].forEach.call(document.querySelectorAll(".pay-options, .fares-table-note"), function (el) { el.style.display = ""; });
    }
  });

  /* ------------------------------------------------------------------------
     "Request booking" — submits to FORM_ENDPOINT (or shows the demo
     confirmation directly while the placeholder is still in place)
     ------------------------------------------------------------------------ */
  form.addEventListener("submit", function (e) {
    e.preventDefault();
    if (!validateStep(2)) { showStep(2); return; }

    var confirmPanel = document.getElementById("confirmPanel");
    var isLive = FORM_ENDPOINT.indexOf("[") !== 0;

    function showConfirmed() {
      summaryBlock.style.display = "none";
      document.querySelector(".fare-estimate").style.display = "none";
      document.querySelector(".pay-options").style.display = "none";
      document.querySelector(".fares-table-note").style.display = "none";
      document.getElementById("step3BackRow").hidden = true;
      confirmPanel.classList.add("is-active");
    }

    if (!isLive) {
      showConfirmed();
      return;
    }

    var payload = new FormData(form);
    fetch(FORM_ENDPOINT, { method: "POST", body: payload, headers: { Accept: "application/json" } })
      .then(showConfirmed)
      .catch(showConfirmed);
  });
})();
