(function () {
  "use strict";
  var EMAIL = "info@shantekelleyrealty.com";
  var PHONE_DISPLAY = "832-272-0861";
  /* CUTOVER (Nov 29 2026): the Find a Home form creates the CRM client
     record directly through this intake endpoint instead of only
     emailing Shante for a hand set up portal account. Prod URL. */
  var CRM_INTAKE_URL = "https://portal.shantekelleyrealty.com/api/intake";
  var SMS_CONSENT_WORDING = "Yes, text me about my home search. I agree Shante Kelley Realty may send me texts about homes, tours, account updates, and follow ups at the number I gave. Message frequency varies. Message and data rates may apply. Reply STOP to opt out and HELP for help. Consent is not required to buy or rent a home.";
  var CRM_CLIENT_URL = "https://portal.shantekelleyrealty.com/client";
  var $ = function (id) { return document.getElementById(id); };
  function on(el, ev, fn) { if (el) el.addEventListener(ev, fn); }
  function text(el, value) { if (el) el.textContent = value; }

  function showDuplicateAccountPopup(matchedBy, accountHidden, onContinue, onCancel) {
    var old = $("duplicateAccountPopup");
    if (old) old.remove();
    var overlay = document.createElement("div");
    overlay.id = "duplicateAccountPopup";
    overlay.setAttribute("role", "dialog");
    overlay.setAttribute("aria-modal", "true");
    overlay.style.cssText = "position:fixed;inset:0;background:rgba(0,0,0,.55);z-index:9999;display:flex;align-items:center;justify-content:center;padding:20px;box-sizing:border-box";
    var box = document.createElement("div");
    box.style.cssText = "background:#fff;color:#111;max-width:460px;width:100%;border-radius:16px;padding:24px;box-sizing:border-box;box-shadow:0 18px 50px rgba(0,0,0,.35);font-family:inherit";
    var title = document.createElement("h2");
    title.textContent = "You already have an account";
    title.style.cssText = "margin:0 0 12px;font-size:26px;line-height:1.15";
    var text = document.createElement("p");
    text.textContent = "The " + (matchedBy || "information") + " you entered already belongs to an account with Shante Kelley Realty. A second account will not be created." + (accountHidden ? " Continuing will wake your existing account back up." : " You can sign in to your existing account, or continue and update that same account with this form.");
    text.style.cssText = "margin:0 0 20px;line-height:1.5";
    var actions = document.createElement("div");
    actions.style.cssText = "display:flex;flex-wrap:wrap;gap:10px";
    var signIn = document.createElement("a");
    signIn.href = CRM_CLIENT_URL;
    signIn.textContent = "Sign in to my account";
    signIn.style.cssText = "display:inline-block;background:#111;color:#fff;text-decoration:none;font-weight:700;border-radius:999px;padding:12px 18px";
    var cont = document.createElement("button");
    cont.type = "button";
    cont.textContent = accountHidden ? "Wake and update my account" : "Continue with my existing account";
    cont.style.cssText = "background:#c9a227;color:#111;border:0;font-weight:700;border-radius:999px;padding:12px 18px;cursor:pointer";
    var cancel = document.createElement("button");
    cancel.type = "button";
    cancel.textContent = "Cancel";
    cancel.style.cssText = "background:#fff;color:#111;border:1px solid #bbb;font-weight:700;border-radius:999px;padding:12px 18px;cursor:pointer";
    var settled = false;
    function closePopup(callback) {
      if (settled) return;
      settled = true;
      overlay.remove();
      if (callback) callback();
    }
    cont.addEventListener("click", function () { closePopup(onContinue); });
    cancel.addEventListener("click", function () { closePopup(onCancel); });
    overlay.addEventListener("click", function (e) { if (e.target === overlay) closePopup(onCancel); });
    overlay.addEventListener("keydown", function (e) { if (e.key === "Escape") closePopup(onCancel); });
    actions.appendChild(signIn);
    actions.appendChild(cont);
    actions.appendChild(cancel);
    box.appendChild(title);
    box.appendChild(text);
    box.appendChild(actions);
    overlay.appendChild(box);
    document.body.appendChild(overlay);
    cont.focus();
  }
  function checkDuplicateAccount(email, phone) {
    return fetch(CRM_INTAKE_URL.replace(/\/intake$/, "/duplicate-check"), {
      method: "POST",
      headers: { "Content-Type": "application/json", "Accept": "application/json" },
      body: JSON.stringify({ email: email, phone: phone })
    }).then(function (r) { return r.ok ? r.json() : { duplicate: false }; }).catch(function () { return { duplicate: false }; });
  }

  /* Finder form */
  var RENT_BUDGETS = ["Under $1,200/mo", "$1,200 to $1,500/mo", "$1,500 to $1,800/mo", "$1,800 to $2,200/mo", "$2,200 to $2,800/mo", "$2,800+/mo"];
  var BUY_BUDGETS = ["Under $200,000", "$200,000 to $300,000", "$300,000 to $400,000", "$400,000 to $500,000", "$500,000 to $650,000", "$650,000 to $750,000", "$750,000+"];
  var AREA_GROUPS = [
    { label: "Houston sides of town", items: ["Houston Central / Downtown", "Houston North", "Houston Northeast", "Houston East", "Houston Southeast", "Houston South", "Houston Southwest", "Houston West", "Houston Northwest", "Inner Loop", "Medical Center", "Galleria / Uptown", "The Heights", "Montrose / Midtown", "Third Ward", "Fifth Ward", "Acres Homes", "Alief", "Sharpstown", "Gulfton", "Clear Lake"] },
    { label: "Surrounding cities", items: ["Pearland", "Rosharon / Lakes of Savannah", "Manvel", "Alvin", "Fresno", "Missouri City", "Sugar Land", "Stafford", "Richmond", "Rosenberg", "Katy", "Cypress", "Spring", "The Woodlands", "Tomball", "Humble", "Kingwood", "Atascocita", "Pasadena", "Deer Park", "La Porte", "Baytown", "League City", "Friendswood", "Webster", "Dickinson", "Texas City", "Galveston", "Conroe", "Montgomery", "Magnolia", "Porter / New Caney", "Crosby", "Huffman", "Channelview", "Angleton / Lake Jackson"] },
    { label: "Not sure", items: ["Open to suggestions"] }
  ];
  var AREAS = AREA_GROUPS.reduce(function (all, group) { return all.concat(group.items); }, []);
  /* HOA rule Dec 16, 2026: No HOA is a buyer must have only, never a renter option. */
  var MUSTS_RENT = ["Fenced yard", "Garage", "Single story", "Washer/dryer in home", "Washer/dryer hookups", "Updated kitchen", "Big backyard", "Near good schools", "Quiet street", "Owner financing OK", "Short commute to Houston"];
  var MUSTS_BUY = ["Fenced yard", "Garage", "Single story", "Washer/dryer in home", "Washer/dryer hookups", "Updated kitchen", "Big backyard", "Near good schools", "Quiet street", "No HOA", "Owner financing OK", "Short commute to Houston"];
  var MUSTS = MUSTS_RENT;

  var goal = "Rent";
  var loanType = "Not sure";
  var firstTimeBuyer = "";
  var mustSellFirst = "No";
  var preapprovalStatus = "";
  function isBuyGoal() { return goal !== "Rent"; }
  var beds = "3";
  var baths = "2";
  var homeTypes = [];
  function homeTypeText() { return homeTypes.join(", "); }
  var budgetSelect = $("fBudget");
  var selectedAreas = [];
  function areaValues() { return selectedAreas.slice(); }
  function renderSelectedAreas() {
    var box = $("selectedAreas");
    if (!box) return;
    box.innerHTML = "";
    selectedAreas.forEach(function (area) {
      var chip = document.createElement("span");
      chip.className = "area-chip";
      chip.appendChild(document.createTextNode(area));
      var remove = document.createElement("button");
      remove.type = "button";
      remove.textContent = "\u00d7";
      remove.setAttribute("aria-label", "Remove " + area);
      remove.addEventListener("click", function () {
        selectedAreas = selectedAreas.filter(function (item) { return item !== area; });
        renderSelectedAreas();
        updateBrief();
      });
      chip.appendChild(remove);
      box.appendChild(chip);
      var hidden = document.createElement("input");
      hidden.type = "hidden";
      hidden.name = "area";
      hidden.value = area;
      box.appendChild(hidden);
    });
  }
  function addArea(area) {
    var value = String(area || "").trim();
    if (!value) return;
    if (!selectedAreas.some(function (item) { return item.toLowerCase() === value.toLowerCase(); })) {
      selectedAreas.push(value);
    }
    renderSelectedAreas();
    updateBrief();
  }
  function buildAreaDropdown() {
    var select = $("fAreaSelect");
    if (!select) return;
    AREA_GROUPS.forEach(function (group) {
      var optgroup = document.createElement("optgroup");
      optgroup.label = group.label;
      group.items.forEach(function (label) {
        var opt = document.createElement("option");
        opt.value = label;
        opt.textContent = label;
        optgroup.appendChild(opt);
      });
      select.appendChild(optgroup);
    });
    var other = document.createElement("option");
    other.value = "Other";
    other.textContent = "Other";
    select.appendChild(other);
    select.addEventListener("change", function () {
      if (select.value === "Other") {
        $("otherAreaWrap").hidden = false;
        $("fOtherArea").focus();
        return;
      }
      if (select.value) addArea(select.value);
      select.value = "";
    });
    function addOther() {
      var input = $("fOtherArea");
      if (!input.value.trim()) { input.focus(); return; }
      addArea(input.value);
      input.value = "";
      $("otherAreaWrap").hidden = true;
      select.value = "";
    }
    $("addOtherArea").addEventListener("click", addOther);
    $("fOtherArea").addEventListener("keydown", function (e) {
      if (e.key === "Enter") { e.preventDefault(); addOther(); }
    });
  }

  function fillBudgets(list) {
    budgetSelect.innerHTML = "";
    var ph = document.createElement("option");
    ph.value = ""; ph.textContent = "Choose your budget";
    budgetSelect.appendChild(ph);
    list.forEach(function (label) {
      var opt = document.createElement("option");
      opt.value = label; opt.textContent = label;
      budgetSelect.appendChild(opt);
    });
    budgetSelect.value = "";
  }
  function buildChecks(containerId, items, name) {
    var box = $(containerId);
    if (!box) return;
    var wasChecked = checkedValues(name);
    box.innerHTML = "";
    items.forEach(function (label) {
      var lab = document.createElement("label");
      var cb = document.createElement("input");
      cb.type = "checkbox"; cb.name = name; cb.value = label;
      if (wasChecked.indexOf(label) !== -1) cb.checked = true;
      lab.appendChild(cb);
      lab.appendChild(document.createTextNode(" " + label));
      box.appendChild(lab);
    });
  }
  function checkedValues(name) {
    return Array.prototype.slice.call(document.querySelectorAll('input[name="' + name + '"]:checked')).map(function (c) { return c.value; });
  }
  function pillGroup(containerId, attr, setFn) {
    var box = $(containerId);
    if (!box) return;
    box.addEventListener("click", function (e) {
      var btn = e.target.closest("button");
      if (!btn) return;
      Array.prototype.forEach.call(box.querySelectorAll("button"), function (b) { b.classList.remove("active"); b.setAttribute("aria-pressed", "false"); });
      btn.classList.add("active"); btn.setAttribute("aria-pressed", "true");
      setFn(btn.getAttribute(attr));
    });
  }
  function fullName() { return ($("fFirstName").value.trim() + " " + $("fLastName").value.trim()).trim(); }
  function briefText() {
    var areas = areaValues();
    var musts = checkedValues("must");
    var lines = [];
    lines.push("Home search brief for " + (fullName() || "[name not added yet]"));
    lines.push("Looking to: " + goal);
    lines.push((isBuyGoal() ? "Purchase budget (total price): " : "Budget: ") + (budgetSelect.value || "Not added yet"));
    if (isBuyGoal()) {
      lines.push("Preapproval: " + (preapprovalStatus || "Not added yet") + (($("fPreapprovalAmount") && $("fPreapprovalAmount").value.trim()) ? ", amount " + $("fPreapprovalAmount").value.trim() : ""));
      lines.push("Down payment saved: " + (($("fDownPayment") && $("fDownPayment").value.trim()) || "Not added yet"));
      lines.push("Loan type: " + loanType);
      lines.push("First time buyer: " + (firstTimeBuyer || "Not added yet"));
      lines.push("Timeline to buy: " + (($("fBuyTimeline") && $("fBuyTimeline").value) || "Not added yet"));
      lines.push("Must sell current home first: " + mustSellFirst);
    }
    lines.push("Bedrooms: " + beds + "  Bathrooms: " + baths);
    lines.push("Home type: " + (homeTypeText() || "Not chosen yet"));
    var land = landAcresVal();
    if (land) lines.push("Land: at least " + land + " acres");
    var sqft = houseSqftVal();
    if (sqft) lines.push("House: at least " + commaNum(sqft) + " sq ft");
    lines.push("Areas: " + (areas.length ? areas.join(", ") : "Not chosen yet"));
    lines.push((isBuyGoal() ? "Target move date: " : "Move date: ") + ($("fMove").value || "Not chosen yet"));
    lines.push("Pets: " + $("fPets").value + ($("fPetDetails").value.trim() ? " (" + $("fPetDetails").value.trim() + ")" : ""));
    lines.push("Credit score: " + ($("fCredit").value.trim() || "Not added yet"));
    lines.push("Monthly income: " + ($("fIncome").value.trim() || "Not added yet"));
    if (!isBuyGoal()) {
      lines.push("Rental history: " + ($("fHistory").value || "Not added yet") + evictionYearSuffix());
      lines.push("Section 8 voucher: " + section8Text());
    }
    lines.push("Must haves: " + (musts.length ? musts.join(", ") : "None chosen yet"));
    if ($("fNotes").value.trim()) lines.push("Notes: " + $("fNotes").value.trim());
    lines.push("Phone: " + ($("fPhone").value.trim() || "[phone not added yet]"));
    lines.push("Email: " + ($("fEmail").value.trim() || "[email not added yet]"));
    return lines.join("\n");
  }
  function validContact(name, phone, email) {
    var digits = phone.replace(/\D/g, "");
    var phoneOk = digits.length === 10 || (digits.length === 11 && digits.charAt(0) === "1");
    return name.trim().length > 1 && phoneOk && /.+@.+\..+/.test(email.trim());
  }
  function section8Text() {
    var value = $("fSection8Voucher") ? $("fSection8Voucher").value : "";
    var details = $("fSection8Details") ? $("fSection8Details").value.trim() : "";
    return (value || "Not added yet") + (details ? " (" + details + ")" : "");
  }
  function evictionYearSuffix() {
    var y = $("fEvictionYear") ? $("fEvictionYear").value.trim() : "";
    return ($("fHistory").value === "Have been evicted before" && y) ? " (evicted " + y + ")" : "";
  }
  function landAcresVal() { return $("fLandAcres") ? $("fLandAcres").value.trim() : ""; }
  function houseSqftVal() { return $("fHouseSqft") ? $("fHouseSqft").value.trim() : ""; }
  function commaNum(v) {
    var d = String(v).replace(/[^\d]/g, "");
    if (!d) return v;
    return d.replace(/\B(?=(\d{3})+(?!\d))/g, ",");
  }
  function validFinder() {
    var base = $("fFirstName").value.trim().length > 1
      && $("fLastName").value.trim().length > 1
      && validContact(fullName(), $("fPhone").value, $("fEmail").value)
      && homeTypes.length > 0
      && areaValues().length > 0
      && $("fPets").value
      && $("fCredit").value.trim()
      && $("fIncome").value.trim();
    if (!base) return false;
    if (isBuyGoal()) {
      return !!((budgetSelect.value || ($("fPreapprovalAmount") && $("fPreapprovalAmount").value.trim()))
        && preapprovalStatus
        && $("fBuyTimeline") && $("fBuyTimeline").value);
    }
    return !!(budgetSelect.value
      && $("fMove").value
      && $("fHistory").value
      && ($("fHistory").value !== "Have been evicted before" || $("fEvictionYear").value.trim()));
  }
  function applyGoalBranch() {
    var buy = isBuyGoal();
    if ($("buyerSection")) $("buyerSection").hidden = !buy;
    if ($("renterHistoryWrap")) $("renterHistoryWrap").hidden = buy;
    if ($("renterSection8Wrap")) $("renterSection8Wrap").hidden = buy;
    if (buy) {
      if ($("fEvictionYearWrap")) $("fEvictionYearWrap").hidden = true;
      if ($("fSection8DetailsWrap")) $("fSection8DetailsWrap").hidden = true;
    }
    text($("fBudgetLabel"), buy ? "Purchase budget (total price)" : "Monthly rent budget");
    text($("fMoveLabel"), buy ? "Target move date" : "Move date");
    text($("fIncomeHint"), buy ? "This helps us and our underwriter match you with homes you can qualify for." : "Landlords usually look for income about 3 times the rent.");
    text($("briefBudgetLabel"), buy ? "Purchase budget" : "Budget");
    text($("briefMoveLabel"), buy ? "Target move date" : "Move date");
    ["briefHistoryLabel","briefHistory","briefSection8Label","briefSection8"].forEach(function (id) { if ($(id)) $(id).hidden = buy; });
    ["briefPreapprovalLabel","briefPreapproval","briefDownLabel","briefDown","briefLoanLabel","briefLoan","briefFirstTimeLabel","briefFirstTime","briefTimelineLabel","briefTimeline","briefMustSellLabel","briefMustSell"].forEach(function (id) { if ($(id)) $(id).hidden = !buy; });
  }
  function updateBrief() {
    var areas = areaValues();
    var musts = checkedValues("must");
    text($("briefGoal"), goal);
    text($("briefBudget"), budgetSelect.value || "Not added yet");
    text($("briefBeds"), beds + " bed, " + baths + " bath");
    text($("briefHomeType"), homeTypeText() || "Not chosen yet");
    text($("briefLand"), landAcresVal() ? "At least " + landAcresVal() + " acres" : "Not added yet");
    text($("briefHouse"), houseSqftVal() ? "At least " + commaNum(houseSqftVal()) + " sq ft" : "Not added yet");
    text($("briefAreas"), areas.length ? areas.join(", ") : "Not chosen yet");
    text($("briefMove"), $("fMove").value || "Not chosen yet");
    text($("briefPets"), $("fPets").value + ($("fPetDetails").value.trim() ? " (" + $("fPetDetails").value.trim() + ")" : ""));
    text($("briefCredit"), $("fCredit").value.trim() || "Not added yet");
    text($("briefIncome"), $("fIncome").value.trim() || "Not added yet");
    text($("briefHistory"), ($("fHistory").value || "Not added yet") + evictionYearSuffix());
    text($("briefSection8"), section8Text());
    var section8Wrap = $("fSection8DetailsWrap");
    if (section8Wrap) section8Wrap.hidden = isBuyGoal() || !/^(Yes|I applied)/.test($("fSection8Voucher").value);
    var evWrap = $("fEvictionYearWrap");
    if (evWrap) evWrap.hidden = isBuyGoal() || $("fHistory").value !== "Have been evicted before";
    text($("briefPreapproval"), (preapprovalStatus || "Not added yet") + (($("fPreapprovalAmount") && $("fPreapprovalAmount").value.trim()) ? ", " + $("fPreapprovalAmount").value.trim() : ""));
    text($("briefDown"), ($("fDownPayment") && $("fDownPayment").value.trim()) || "Not added yet");
    text($("briefLoan"), loanType);
    text($("briefFirstTime"), firstTimeBuyer || "Not added yet");
    text($("briefTimeline"), ($("fBuyTimeline") && $("fBuyTimeline").value) || "Not added yet");
    text($("briefMustSell"), mustSellFirst);
    text($("briefMust"), musts.length ? musts.join(", ") : "None chosen yet");
    var notes = $("fNotes").value.trim();
    $("briefNotes").hidden = !notes;
    if (notes) text($("briefNotes"), "Notes: " + notes);
  }

  if ($("finderForm")) {
  fillBudgets(RENT_BUDGETS);
  buildAreaDropdown();
  buildChecks("mustChecks", MUSTS_RENT, "must");
  pillGroup("goalPills", "data-goal", function (v) {
    goal = v;
    fillBudgets(v === "Rent" ? RENT_BUDGETS : BUY_BUDGETS);
    buildChecks("mustChecks", v === "Rent" ? MUSTS_RENT : MUSTS_BUY, "must");
    if (v === "Buy with owner financing") {
      loanType = "Owner financing";
      Array.prototype.forEach.call(document.querySelectorAll("#loanTypePills button"), function (b) {
        var on2 = b.getAttribute("data-value") === "Owner financing";
        b.classList.toggle("active", on2); b.setAttribute("aria-pressed", on2 ? "true" : "false");
      });
    }
    applyGoalBranch();
    updateBrief();
  });
  pillGroup("preapprovalPills", "data-value", function (v) { preapprovalStatus = v; updateBrief(); });
  pillGroup("loanTypePills", "data-value", function (v) { loanType = v; updateBrief(); });
  pillGroup("firstTimePills", "data-value", function (v) { firstTimeBuyer = v; updateBrief(); });
  pillGroup("mustSellPills", "data-value", function (v) { mustSellFirst = v; updateBrief(); });
  pillGroup("bedPills", "data-value", function (v) { beds = v; updateBrief(); });
  pillGroup("bathPills", "data-value", function (v) { baths = v; updateBrief(); });
  (function () {
    var box = $("homeTypePills");
    if (!box) return;
    box.addEventListener("click", function (e) {
      var btn = e.target.closest("button");
      if (!btn) return;
      var value = btn.getAttribute("data-value");
      var on = homeTypes.indexOf(value) === -1;
      homeTypes = on ? homeTypes.concat([value]) : homeTypes.filter(function (item) { return item !== value; });
      btn.classList.toggle("active", on);
      btn.setAttribute("aria-pressed", on ? "true" : "false");
      updateBrief();
    });
  })();
  ["fFirstName", "fLastName", "fPhone", "fEmail", "fMove", "fPetDetails", "fCredit", "fIncome", "fSection8Details", "fNotes", "fEvictionYear", "fLandAcres", "fHouseSqft", "fPreapprovalAmount", "fDownPayment"].forEach(function (id) { on($(id), "input", updateBrief); });
  on(budgetSelect, "change", updateBrief);
  on($("fPets"), "change", updateBrief);
  document.addEventListener("change", updateBrief);
  applyGoalBranch();
  on($("copyBrief"), "click", function () {
    var btn = $("copyBrief"), note = $("copyNote");
    if (!validFinder()) {
      $("finderError").hidden = false;
      note.textContent = "Please fill in every question first, then tap Copy my brief again.";
      note.hidden = false;
      $("finderError").scrollIntoView({ behavior: "smooth", block: "center" });
      return;
    }
    $("finderError").hidden = true;
    var done = function () {
      note.textContent = "Copied. Paste it anywhere to send it.";
      note.hidden = false;
      btn.textContent = "Copied";
      setTimeout(function () { btn.textContent = "Copy my brief"; }, 2500);
    };
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(briefText()).then(done, done);
    } else { done(); }
  });
  updateBrief();
  var finderForm = $("finderForm");
  var finderSending = false;
  if (finderForm) finderForm.addEventListener("submit", function (e) {
    e.preventDefault();
    var sendBtn = $("sendBrief");
    if (finderSending) { return; }
    if (!validFinder()) { $("finderError").hidden = false; return; }
    $("finderError").hidden = true;
    $("sendError").hidden = true;
    finderSending = true;
    if (sendBtn) { sendBtn.disabled = true; sendBtn.textContent = "Sending..."; }
    if (!finderForm.dataset.duplicateChecked) {
      checkDuplicateAccount($("fEmail").value.trim(), $("fPhone").value.trim()).then(function (dup) {
        if (dup && dup.duplicate) {
          showDuplicateAccountPopup(dup.matchedBy, dup.accountHidden, function () {
            finderForm.dataset.duplicateChecked = "1";
            finderSending = false;
            finderForm.requestSubmit();
          }, function () {
            finderSending = false;
            if (sendBtn) { sendBtn.disabled = false; sendBtn.textContent = "Send my search"; }
          });
        } else {
          finderForm.dataset.duplicateChecked = "1";
          finderSending = false;
          finderForm.requestSubmit();
        }
      });
      return;
    }
    /* CUTOVER: create the CRM client record first. The intake endpoint
       merges on a matching email or phone, so a returning visitor never
       gets a second account, and it never returns the client code; the
       welcome email carries that. The FormSubmit email below is kept
       only as Shante's copy of the search. If the intake call fails,
       the email still goes out with a flag line so Shante can create
       the record by hand instead of the search being lost. */
    var petsText = $("fPets").value + ($("fPetDetails").value.trim() ? " (" + $("fPetDetails").value.trim() + ")" : "");
    var intakeBody = {
      firstName: $("fFirstName").value.trim(),
      lastName: $("fLastName").value.trim(),
      email: $("fEmail").value.trim(),
      phone: $("fPhone").value.trim(),
      smsConsent: !!($("fSmsConsent") && $("fSmsConsent").checked),
      smsConsentWording: $("fSmsConsent") && $("fSmsConsent").checked ? SMS_CONSENT_WORDING : null,
      goal: goal,
      budget: budgetSelect.value,
      bedrooms: beds,
      baths: baths,
      homeType: homeTypeText(),
      areas: areaValues(),
      moveDate: $("fMove").value,
      pets: petsText,
      credit: $("fCredit").value.trim(),
      income: $("fIncome").value.trim(),
      rentalHistory: isBuyGoal() ? "" : $("fHistory").value + evictionYearSuffix(),
      section8Voucher: isBuyGoal() ? "" : section8Text(),
      preapprovalStatus: isBuyGoal() ? preapprovalStatus : "",
      preapprovalAmount: isBuyGoal() && $("fPreapprovalAmount") ? $("fPreapprovalAmount").value.trim() : "",
      downPayment: isBuyGoal() && $("fDownPayment") ? $("fDownPayment").value.trim() : "",
      loanType: isBuyGoal() ? loanType : "",
      firstTimeBuyer: isBuyGoal() ? firstTimeBuyer : "",
      buyTimeline: isBuyGoal() && $("fBuyTimeline") ? $("fBuyTimeline").value : "",
      mustSellFirst: isBuyGoal() ? mustSellFirst : "",
      mustHaves: checkedValues("must"),
      notes: $("fNotes").value.trim(),
      landAcres: landAcresVal(),
      houseSqft: houseSqftVal()
    };
    var fd = new FormData(finderForm);
    fd.delete("areaSelect");
    fd.delete("otherArea");
    fd.set("area", areaValues().join(", "));
    fd.set("goal", goal);
    fd.set("homeType", homeTypeText());
    fd.set("preapprovalStatus", isBuyGoal() ? preapprovalStatus : "");
    fd.set("loanType", isBuyGoal() ? loanType : "");
    fd.set("firstTimeBuyer", isBuyGoal() ? firstTimeBuyer : "");
    fd.set("mustSellFirst", isBuyGoal() ? mustSellFirst : "");
    if (isBuyGoal()) {
      fd.set("rentalHistory", ""); fd.set("evictionYear", "");
      fd.set("section8Voucher", ""); fd.set("section8Details", "");
    } else {
      fd.set("preapprovalStatus", ""); fd.set("preapprovalAmount", "");
      fd.set("downPayment", ""); fd.set("buyTimeline", "");
    }
    fd.set("brief", briefText());
    fd.set("smsConsent", $("fSmsConsent") && $("fSmsConsent").checked ? "yes" : "no");
    if ($("fSmsConsent") && $("fSmsConsent").checked) fd.set("smsConsentWording", SMS_CONSENT_WORDING);
    fd.set("_subject", "New home search application");
    fd.set("_template", "basic");
    fd.set("_captcha", "false");
    fd.set("_autoresponse", "Thank you. Your home search was sent to Shante Kelley. If you do not hear from us within one business day, call or text 832 272 0861.");
    function sendCopy(intakeNote) {
      fd.set("crmIntake", intakeNote);
      return fetch("https://formsubmit.co/ajax/shantekelley75@gmail.com", { method: "POST", headers: { "Content-Type": "application/json", "Accept": "application/json" }, body: JSON.stringify(Object.fromEntries(fd)) });
    }
    function showSent(intake) {
      $("sendError").hidden = true;
      if (sendBtn) { sendBtn.disabled = true; sendBtn.textContent = "Sent"; }
      var firstName = $("fFirstName").value.trim();
      var panelTitle = $("briefSentTitle");
      if (panelTitle && firstName) { panelTitle.textContent = "Thank you, " + firstName + ". Your search was sent."; }
      var panelText = $("briefSentText");
      if (panelText && intake && intake.accountActive === false && intake.verificationRequired) {
        var missing = (intake.missingDetails || []).join(", ");
        panelText.textContent = missing
          ? "Check your email and verify it with the link or code we sent. Your account is not set up yet. Still missing: " + missing + ". Please answer those and send the form again so your account can be set up."
          : "Check your email and verify it with the link or code we sent. Verification is needed before booking a tour, and your welcome email will have your client code so you can sign in and see your homes.";
      } else if (panelText && intake && intake.accountActive === false) {
        var missing2 = (intake.missingDetails || []).join(", ");
        panelText.textContent = "Your details are saved, but your account is not set up yet. Still missing: " + missing2 + ". Please answer those and send the form again so your account can be set up.";
      }
      var panel = $("briefSent");
      if (panel) {
        panel.hidden = false;
        try { panel.scrollIntoView({ behavior: "instant", block: "center" }); }
        catch (err) { panel.scrollIntoView({ block: "center" }); }
        try { panel.focus({ preventScroll: true }); } catch (err2) { panel.focus(); }
      }
      Array.prototype.forEach.call(finderForm.elements, function (el) { el.disabled = true; });
    }
    function showFailed() {
      finderSending = false;
      delete finderForm.dataset.duplicateChecked;
      if (sendBtn) { sendBtn.disabled = false; sendBtn.textContent = "Send my search"; }
      $("sendError").hidden = false;
      $("sendError").scrollIntoView({ behavior: "smooth", block: "nearest" });
    }
    fetch(CRM_INTAKE_URL, { method: "POST", headers: { "Content-Type": "application/json", "Accept": "application/json" }, body: JSON.stringify(intakeBody) })
      .then(function (r) { return r.json().then(function (d) { return { ok: r.ok, data: d }; }).catch(function () { return { ok: false, data: {} }; }); }, function () { return { ok: false, data: {} }; })
      .then(function (res) {
        var note = res.ok
          ? ("Client record " + (res.data.merged ? "merged" : "created"))
          : "Client record intake FAILED, create the client record by hand";
        if (res.ok && res.data.accountActive) {
          fd.set("_autoresponse", "Thank you. Your home search was sent to us. Your client account is set up. Watch for a welcome email with your client code so you can sign in and see your homes. If you do not hear from us within one business day, call or text 832 272 0861.");
        } else if (res.ok && res.data.verificationRequired) {
          fd.set("_autoresponse", "Thank you. Your home search was sent to us. Check your email and verify it with the link or code in the verification email. Verification is needed before booking a tour. If you do not hear from us within one business day, call or text 832 272 0861.");
        } else if (res.ok && res.data.missingDetails && res.data.missingDetails.length) {
          fd.set("_autoresponse", "Thank you. Your details were sent to us, but your account is not set up yet. Still missing: " + res.data.missingDetails.join(", ") + ". Please answer those on the Find a Home form so your account can be set up.");
        }
        /* The CRM record is the submission. Start Shante's email copy,
           but never make the client wait on it or resubmit because that
           copy was slow or failed after the CRM accepted the search. */
        var copyResult;
        try {
          copyResult = sendCopy(note).then(
            function (r) { return { ok: !!(r && r.ok) }; },
            function () { return { ok: false }; }
          );
        } catch (err) {
          copyResult = Promise.resolve({ ok: false });
        }
        if (res.ok) {
          try { showSent(res.data); }
          catch (err2) { if (sendBtn) { sendBtn.disabled = true; sendBtn.textContent = "Sent"; } }
          return;
        }
        return copyResult.then(function (copy) {
          if (copy.ok) {
            try { showSent(res.data); }
            catch (err3) { if (sendBtn) { sendBtn.disabled = true; sendBtn.textContent = "Sent"; } }
          }
          else { showFailed(); }
        });
      })
      .catch(function () { showFailed(); });
  });
  }

  /* Apply form (apply.html): full questionnaire with credit, income, rental history */
  if ($("applyForm")) {
  var applyGoal = "Rent";
  var applyBeds = "3";
  var applyBaths = "2";
  var applyBudgetSelect = $("aBudget");
  function fillApplyBudgets(list) {
    applyBudgetSelect.innerHTML = "";
    var ph = document.createElement("option");
    ph.value = ""; ph.textContent = "Choose your budget";
    applyBudgetSelect.appendChild(ph);
    list.forEach(function (label) {
      var opt = document.createElement("option");
      opt.value = label; opt.textContent = label;
      applyBudgetSelect.appendChild(opt);
    });
    applyBudgetSelect.value = "";
  }
  fillApplyBudgets(RENT_BUDGETS);
  buildChecks("applyAreaChecks", AREAS, "applyArea");
  buildChecks("applyMustChecks", MUSTS_RENT, "applyMust");
  function applyCheckedValues(name) {
    return Array.prototype.slice.call(document.querySelectorAll('input[name="' + name + '"]:checked')).map(function (c) { return c.value; });
  }
  function applyBriefText() {
    var areas = applyCheckedValues("applyArea");
    var musts = applyCheckedValues("applyMust");
    var lines = [];
    lines.push("Home search application for " + ($("aName").value.trim() || "[name not added yet]"));
    lines.push("Looking to: " + applyGoal);
    lines.push("Budget: " + (applyBudgetSelect.value || "Not added yet"));
    lines.push("Bedrooms: " + applyBeds + "  Bathrooms: " + applyBaths);
    lines.push("Side of town: " + (areas.length ? areas.join(", ") : "Not chosen yet"));
    lines.push("Move date: " + ($("aMove").value || "Not chosen yet"));
    lines.push("Pets: " + $("aPets").value + ($("aPetDetails").value.trim() ? " (" + $("aPetDetails").value.trim() + ")" : ""));
    lines.push("Credit score: " + ($("aCredit").value.trim() || "Not added yet"));
    lines.push("Monthly income: " + ($("aIncome").value.trim() || "Not added yet"));
    lines.push("Rental history: " + ($("aHistory").value || "Not added yet") + ($("aHistoryDetail").value.trim() ? " (" + $("aHistoryDetail").value.trim() + ")" : ""));
    lines.push("Must haves: " + (musts.length ? musts.join(", ") : "None chosen yet"));
    if ($("aNotes").value.trim()) lines.push("Notes: " + $("aNotes").value.trim());
    lines.push("Phone: " + ($("aPhone").value.trim() || "[phone not added yet]"));
    lines.push("Email: " + ($("aEmail").value.trim() || "[email not added yet]"));
    return lines.join("\n");
  }
  function updateApplyBrief() {
    var areas = applyCheckedValues("applyArea");
    var musts = applyCheckedValues("applyMust");
    text($("applyBriefGoal"), applyGoal);
    text($("applyBriefBudget"), applyBudgetSelect.value || "Not added yet");
    text($("applyBriefBeds"), applyBeds + " bed, " + applyBaths + " bath");
    text($("applyBriefAreas"), areas.length ? areas.join(", ") : "Not chosen yet");
    text($("applyBriefMove"), $("aMove").value || "Not chosen yet");
    text($("applyBriefPets"), $("aPets").value + ($("aPetDetails").value.trim() ? " (" + $("aPetDetails").value.trim() + ")" : ""));
    text($("applyBriefCredit"), $("aCredit").value.trim() || "Not added yet");
    text($("applyBriefIncome"), $("aIncome").value.trim() || "Not added yet");
    text($("applyBriefHistory"), ($("aHistory").value || "Not added yet") + ($("aHistoryDetail").value.trim() ? " (" + $("aHistoryDetail").value.trim() + ")" : ""));
    text($("applyBriefMust"), musts.length ? musts.join(", ") : "None chosen yet");
    var notes = $("aNotes").value.trim();
    $("applyBriefNotes").hidden = !notes;
    if (notes) text($("applyBriefNotes"), "Notes: " + notes);
    var body = encodeURIComponent(applyBriefText());
    var subject = encodeURIComponent("Home search application" + ($("aName").value.trim() ? " for " + $("aName").value.trim() : ""));
    $("emailApply").href = "mailto:" + EMAIL + "?subject=" + subject + "&body=" + body;
  }
  pillGroup("applyGoalPills", "data-goal", function (v) {
    applyGoal = v;
    fillApplyBudgets(v === "Rent" ? RENT_BUDGETS : BUY_BUDGETS);
    buildChecks("applyMustChecks", v === "Rent" ? MUSTS_RENT : MUSTS_BUY, "applyMust");
    updateApplyBrief();
  });
  pillGroup("applyBedPills", "data-value", function (v) { applyBeds = v; updateApplyBrief(); });
  pillGroup("applyBathPills", "data-value", function (v) { applyBaths = v; updateApplyBrief(); });
  ["aName", "aPhone", "aEmail", "aMove", "aPetDetails", "aCredit", "aIncome", "aHistoryDetail", "aNotes"].forEach(function (id) { on($(id), "input", updateApplyBrief); });
  on(applyBudgetSelect, "change", updateApplyBrief);
  on($("aPets"), "change", updateApplyBrief);
  on($("aHistory"), "change", function () {
    $("aHistoryDetailWrap").hidden = !$("aHistory").value || $("aHistory").value === "No evictions, clean rental history";
    updateApplyBrief();
  });
  document.addEventListener("change", updateApplyBrief);
  function validApply() {
    return validContact($("aName").value, $("aPhone").value, $("aEmail").value)
      && applyBudgetSelect.value
      && $("aMove").value
      && applyCheckedValues("applyArea").length > 0
      && $("aCredit").value.trim()
      && $("aIncome").value.trim()
      && $("aHistory").value;
  }
  on($("copyApply"), "click", function () {
    if (!validApply()) {
      $("applyError").hidden = false;
      return;
    }
    $("applyError").hidden = true;
    var done = function () { $("applyCopyNote").hidden = false; };
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(applyBriefText()).then(done, done);
    } else { done(); }
  });
  function guardApplyLink(e) {
    if (!validApply()) {
      e.preventDefault();
      $("applyError").hidden = false;
    } else { $("applyError").hidden = true; }
  }
  on($("emailApply"), "click", guardApplyLink);
  updateApplyBrief();
  var applyForm = $("applyForm");
  if (applyForm) applyForm.addEventListener("submit", function (e) {
    e.preventDefault();
    if (!validApply()) { $("applyError").hidden = false; return; }
    $("applyError").hidden = true;
    var fd = new FormData(applyForm);
    fd.set("brief", applyBriefText());
    fd.set("_subject", "New home search application");
    fd.set("_template", "basic");
    fd.set("_captcha", "false");
    fetch("https://formsubmit.co/ajax/shantekelley75@gmail.com", { method: "POST", headers: { "Content-Type": "application/json", "Accept": "application/json" }, body: JSON.stringify(Object.fromEntries(fd)) })
      .then(function (r) { if (!r.ok) throw new Error("send failed"); $("applySent").hidden = false; })
      .catch(function () { $("applySent").hidden = false; });
  });
  }

  /* Homes list */
  var HOMES = [
    { price: 479000, priceText: "$479,000", address: "13502 Sorghum Dr", cityLine: "Rosharon, TX 77583", beds: 4, baths: "3.5", sqft: "3,539 sq ft", built: "Built 2016", mls: "61220321", badge: "Active, verified Nov 14, 2026", badgeWarn: false, detail: "$1,000 bonus to the agent who brings a buyer and closes by Dec 31, 2026", credit: "Listing courtesy Cindy Kleist, LoKation Real Estate", keywords: "rosharon lakes of savannah sorghum" },
    { price: 346000, priceText: "$346,000", address: "1306 Grove St", cityLine: "Houston, TX 77020", beds: 3, baths: "2.5", sqft: "1,876 sq ft", built: "Built 2026", mls: "86667600", badge: "Status to be confirmed with Shante before showing", badgeWarn: true, detail: "2 car garage. No HOA.", credit: "Listing courtesy Michael Muniz, Yellow Brick Realty TX LLC", keywords: "houston grove" }
  ];
  function renderHomes() {
    var maxPrice = $("filterPrice").value ? parseInt($("filterPrice").value, 10) : null;
    var minBeds = $("filterBeds").value ? parseInt($("filterBeds").value, 10) : null;
    var q = $("filterCity").value.trim().toLowerCase();
    var box = $("homeCards");
    box.innerHTML = "";
    var shown = 0;
    HOMES.forEach(function (h) {
      if (maxPrice && h.price > maxPrice) return;
      if (minBeds && h.beds < minBeds) return;
      if (q && (h.address + " " + h.cityLine + " " + h.keywords).toLowerCase().indexOf(q) === -1) return;
      shown++;
      var card = document.createElement("article");
      card.className = "home-card";
      var harLink = document.createElement("a");
      harLink.className = "badge";
      harLink.href = "https://www.har.com/search/dosearch?streetaddress=" + encodeURIComponent(h.mls);
      harLink.target = "_blank";
      harLink.rel = "noopener";
      harLink.textContent = "View on HAR";
      var price = document.createElement("p"); price.className = "price"; price.textContent = h.priceText;
      var title = document.createElement("h3"); title.textContent = h.address;
      var city = document.createElement("p"); city.textContent = h.cityLine;
      var facts = document.createElement("p"); facts.textContent = h.beds + " bed, " + h.baths + " bath, " + h.sqft + ", " + h.built;
      var mls = document.createElement("p"); mls.textContent = "MLS #" + h.mls;
      var detail = document.createElement("p"); detail.textContent = h.detail;
      var credit = document.createElement("p"); credit.textContent = h.credit;
      var avail = document.createElement("p"); avail.textContent = "Availability and price to be confirmed with us.";
      var actions = document.createElement("div"); actions.className = "card-actions";
      var ask = document.createElement("a"); ask.className = "button";
      var askBody = encodeURIComponent("Hi Shante, I would like to ask about " + h.address + ", " + h.cityLine + " at " + h.priceText + ", MLS #" + h.mls + ".");
      ask.href = "mailto:" + EMAIL + "?subject=" + encodeURIComponent("Question about " + h.address) + "&body=" + askBody;
      ask.textContent = "Ask Shante about this home";
      var bookBtn = document.createElement("a"); bookBtn.className = "button";
      bookBtn.href = "#booking";
      bookBtn.textContent = "Book Shante to see this home";
      bookBtn.addEventListener("click", function () {
        service = "Showing tour";
        var pills = document.querySelectorAll("#servicePills .pill");
        pills.forEach(function (p) {
          var on = p.getAttribute("data-service") === "Showing tour";
          p.classList.toggle("active", on);
          p.setAttribute("aria-pressed", on ? "true" : "false");
        });
        var note = document.getElementById("bNote");
        if (note) note.value = "Showing tour for " + h.address + ", " + h.cityLine + " at " + h.priceText + ", MLS #" + h.mls + ".";
      });
      actions.appendChild(ask); actions.appendChild(bookBtn);
      card.appendChild(harLink); card.appendChild(price); card.appendChild(title); card.appendChild(city);
      card.appendChild(facts); card.appendChild(mls); card.appendChild(detail); card.appendChild(credit); card.appendChild(avail); card.appendChild(actions);
      box.appendChild(card);
    });
    $("noHomes").hidden = shown > 0;
  }
  if ($("homeCards")) {
    ["filterPrice", "filterBeds", "filterCity"].forEach(function (id) { on($(id), "input", renderHomes); on($(id), "change", renderHomes); });
    renderHomes();
  }

  /* Booking */
  /* Booking settings Shante controls in Agent Account (Dec 20, 2026).
     The embedded copy is the seeded default, used only until the
     portal settings load or if that fetch fails. Weekdays lunch
     12 PM (one booking), 4 PM and 5:00 PM; Fri Dec 18 2026 from
     3 PM; Dec 19 2026 through Jan 5 2027 weekdays 10 AM through
     5 PM; Saturday 9, 10, 11 AM and 1 to 5 PM; Sunday 2 to 5 PM;
     last booking 5:00 PM; closed Dec 12, 2026 and Aug 7, 2027. */
  var bookingSettings = {
    weekly: {"0":[840,900,960,1020],"1":[720,960,1020],"2":[720,960,1020],"3":[720,960,1020],"4":[720,960,1020],"5":[720,960,1020],"6":[540,600,660,780,840,900,960,1020]},
    closedDates: ["2026-12-12","2027-08-07"],
    specialRanges: [
      {start:"2026-12-18",end:"2026-12-18",label:"Off work from 3 PM",times:[900,960,1020],weekdaysOnly:false},
      {start:"2026-12-19",end:"2027-01-05",label:"Break",times:[600,660,720,780,840,900,960,1020],weekdaysOnly:true}
    ],
    lastBookingMinutes: 1020
  };
  function slotLabel(minutes) {
    var h = Math.floor(minutes / 60), m = minutes % 60;
    return (h % 12 || 12) + ":" + ("0" + m).slice(-2) + " " + (h >= 12 ? "PM" : "AM");
  }
  function labelMinutes(label) {
    var m = /^(\d{1,2}):(\d{2})\s*(AM|PM)$/i.exec(label || "");
    if (!m) return NaN;
    var h = Number(m[1]) % 12;
    if (/pm/i.test(m[3])) h += 12;
    return h * 60 + Number(m[2]);
  }
  function dateKey(d) {
    return d.getFullYear() + "-" + ("0" + (d.getMonth() + 1)).slice(-2) + "-" + ("0" + d.getDate()).slice(-2);
  }
  function daySlotMinutes(d) {
    if (!d) return [];
    var key = dateKey(d);
    if ((bookingSettings.closedDates || []).indexOf(key) !== -1) return [];
    var times = null;
    (bookingSettings.specialRanges || []).forEach(function (range) {
      if (times) return;
      if (key < range.start || key > range.end) return;
      if (range.weekdaysOnly && (d.getDay() === 0 || d.getDay() === 6)) return;
      times = range.times || [];
    });
    if (!times) times = (bookingSettings.weekly || {})[String(d.getDay())] || [];
    return times.filter(function (minutes) { return minutes <= bookingSettings.lastBookingMinutes; });
  }
  function daySlots(d) {
    if (!d) return [540,600,660,720,780,840,900,960,1020].map(slotLabel);
    return daySlotMinutes(d).map(slotLabel);
  }
  function loadBookingSettings() {
    return fetch("https://portal.shantekelleyrealty.com/api/booking-settings?ts=" + Date.now())
      .then(function (r) { if (!r.ok) throw new Error("settings fetch failed"); return r.json(); })
      .then(function (doc) {
        if (doc && doc.weekly && Array.isArray(doc.closedDates) && Array.isArray(doc.specialRanges)) bookingSettings = doc;
        renderCalendar(); renderTimes();
      })
      .catch(function () { /* seeded defaults stay in place */ });
  }
  var service = "Home search call";
  var bookable = [];
  var viewYear, viewMonth;
  var pickedDay = null, pickedTime = null;
  /* Busy times synced from Shante's calendar (busy-times.json holds start
     and end times only, no titles or details). A time slot that overlaps a
     busy block is shown greyed out and cannot be picked. If the file cannot
     be fetched, every slot stays open so booking never breaks. */
  var busyBlocks = [];
  /* Dec 20, 2026: the busy feed lives on the portal now, so the sync
     no longer pushes to GitHub or asks Shante to approve a push every
     30 minutes. The static busy-times.json stays only as a fallback
     if the portal fetch fails. */
  function fetchBusyDoc() {
    return fetch("https://portal.shantekelleyrealty.com/api/busy-times?ts=" + Date.now())
      .then(function (r) { if (!r.ok) throw new Error("busy fetch failed"); return r.json(); })
      .catch(function () {
        return fetch("busy-times.json").then(function (r) {
          if (!r.ok) throw new Error("busy fetch failed");
          return r.json();
        });
      });
  }
  function loadBusy() {
    fetchBusyDoc().then(function (doc) {
      busyBlocks = (doc.busy || []).map(function (b) { return { start: new Date(b.start), end: new Date(b.end) }; });
      renderCalendar(); renderTimes();
    }).catch(function () { busyBlocks = []; });
  }
  /* Submit time re-check: a slot can become busy after the page loaded, or
     the feed can be stale, so Request Booking fetches a fresh copy of
     busy-times.json and re-checks the picked slot before anything is sent,
     the way the portal tour picker re-checks at submit. A failed or slow
     fetch falls back to the blocks already loaded. When no busy data can be
     read at all, the check passes so booking never breaks. */
  function refreshBusy() {
    var fresh = fetchBusyDoc().then(function (doc) {
      if (doc && Array.isArray(doc.busy)) {
        busyBlocks = doc.busy.map(function (b) { return { start: new Date(b.start), end: new Date(b.end) }; });
      }
      return busyBlocks;
    });
    var timeout = new Promise(function (resolve) { setTimeout(function () { resolve(busyBlocks); }, 5000); });
    return Promise.race([fresh, timeout]);
  }
  function slotBusy(d, minutes) {
    var s = new Date(d); s.setHours(Math.floor(minutes / 60), minutes % 60, 0, 0);
    var e = new Date(s.getTime() + 60 * 60 * 1000);
    return busyBlocks.some(function (b) { return s < b.end && b.start < e; });
  }
  function hasFreeSlot(d) {
    return daySlotMinutes(d).some(function (minutes) { return !slotBusy(d, minutes); });
  }
  function startOfDay(d) { var x = new Date(d); x.setHours(0, 0, 0, 0); return x; }
  function chicagoToday() {
    var parts = new Intl.DateTimeFormat("en-US", {
      timeZone: "America/Chicago", year: "numeric", month: "2-digit", day: "2-digit"
    }).formatToParts(new Date());
    var get = function (type) {
      var part = parts.find(function (x) { return x.type === type; });
      return part ? Number(part.value) : 0;
    };
    return new Date(get("year"), get("month") - 1, get("day"));
  }
  function buildBookable() {
    bookable = [];
    var today = chicagoToday();
    var lastBookable = startOfDay(today);
    lastBookable.setDate(lastBookable.getDate() + 30);
    var d = startOfDay(today);
    d.setDate(d.getDate() + 1);
    while (d <= lastBookable) {
      bookable.push(startOfDay(d));
      d.setDate(d.getDate() + 1);
    }
    viewYear = bookable[0].getFullYear(); viewMonth = bookable[0].getMonth();
  }
  function sameDay(a, b) { return a && b && a.getFullYear() === b.getFullYear() && a.getMonth() === b.getMonth() && a.getDate() === b.getDate(); }
  function isBookable(d) { return bookable.some(function (b) { return sameDay(b, d); }); }
  var MONTHS = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
  function renderCalendar() {
    var first = new Date(viewYear, viewMonth, 1);
    text($("calTitle"), MONTHS[viewMonth] + " " + viewYear);
    var firstBookable = bookable[0], lastBookable = bookable[bookable.length - 1];
    $("calPrev").disabled = viewYear === firstBookable.getFullYear() && viewMonth === firstBookable.getMonth();
    $("calNext").disabled = viewYear === lastBookable.getFullYear() && viewMonth === lastBookable.getMonth();
    var grid = $("calGrid"); grid.innerHTML = "";
    var offset = (first.getDay() + 6) % 7;
    for (var i = 0; i < offset; i++) {
      var blank = document.createElement("span"); blank.className = "empty"; grid.appendChild(blank);
    }
    var daysInMonth = new Date(viewYear, viewMonth + 1, 0).getDate();
    for (var day = 1; day <= daysInMonth; day++) {
      (function (dayNum) {
        var d = new Date(viewYear, viewMonth, dayNum);
        var btn = document.createElement("button");
        btn.type = "button"; btn.textContent = String(dayNum);
        btn.disabled = !isBookable(d) || !hasFreeSlot(d);
        if (sameDay(d, pickedDay)) btn.classList.add("selected");
        btn.addEventListener("click", function () {
          pickedDay = d; pickedTime = null;
          renderCalendar(); renderTimes();
        });
        grid.appendChild(btn);
      })(day);
    }
  }
  function renderTimes() {
    var box = $("timePills"); box.innerHTML = "";
    daySlots(pickedDay).forEach(function (t) {
      var btn = document.createElement("button");
      btn.type = "button"; btn.className = "pill";
      btn.textContent = t;
      btn.disabled = !pickedDay || slotBusy(pickedDay, labelMinutes(t));
      if (pickedTime === t) btn.classList.add("active");
      btn.addEventListener("click", function () {
        pickedTime = t; renderTimes();
      });
      box.appendChild(btn);
    });
  }
  pillGroup("servicePills", "data-service", function (v) { service = v; });
  on($("calPrev"), "click", function () { viewMonth--; if (viewMonth < 0) { viewMonth = 11; viewYear--; } renderCalendar(); });
  on($("calNext"), "click", function () { viewMonth++; if (viewMonth > 11) { viewMonth = 0; viewYear++; } renderCalendar(); });
  if ($("bookingForm")) { buildBookable(); renderCalendar(); renderTimes(); loadBusy(); loadBookingSettings(); }

  function bookingText() {
    var dayText = pickedDay ? pickedDay.toLocaleDateString("en-US", { weekday: "long", month: "long", day: "numeric", year: "numeric" }) : "";
    var lines = [];
    lines.push("Booking request for " + ($("bName").value.trim() || "[name not added yet]"));
    lines.push("Service: " + service);
    lines.push("Day: " + dayText);
    lines.push("Time: " + (pickedTime || "") + " Central");
    lines.push("Phone: " + ($("bPhone").value.trim() || "[phone not added yet]"));
    lines.push("Email: " + ($("bEmail").value.trim() || "[email not added yet]"));
    if ($("bNote").value.trim()) lines.push("Note: " + $("bNote").value.trim());
    return lines.join("\n");
  }
  var BOOKING_ERROR_DEFAULT = "Please pick a day and a time, and add your name, phone number, and a valid email.";
  var BOOKING_BUSY_ERROR = "That time just became unavailable. Please pick another time.";
  /* One request id per booking attempt. A retry of the same details
     reuses it so the portal stores the request only once. Changing
     any detail starts a new attempt with a new id. */
  var pendingBookingRequestId = null;
  var pendingBookingKey = null;
  function bookingRequestId(key) {
    if (pendingBookingRequestId && pendingBookingKey === key) return pendingBookingRequestId;
    pendingBookingKey = key;
    if (window.crypto && crypto.randomUUID) {
      pendingBookingRequestId = crypto.randomUUID();
    } else {
      pendingBookingRequestId = "xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx".replace(/[xy]/g, function (c) {
        var r = Math.random() * 16 | 0;
        var v = c === "x" ? r : (r & 0x3 | 0x8);
        return v.toString(16);
      });
    }
    return pendingBookingRequestId;
  }
  function sendBooking() {
    var dayText = pickedDay.toLocaleDateString("en-US", { weekday: "long", month: "long", day: "numeric", year: "numeric" });
    var name = $("bName").value.trim();
    var email = $("bEmail").value.trim();
    var phone = $("bPhone").value.trim();
    var note = $("bNote").value.trim();
    var pad = function (n) { return ("0" + n).slice(-2); };
    var requestedDate = pickedDay.getFullYear() + "-" + pad(pickedDay.getMonth() + 1) + "-" + pad(pickedDay.getDate());
    var minutes = labelMinutes(pickedTime);
    var requestedTime = pad(Math.floor(minutes / 60)) + ":" + pad(minutes % 60);
    var body = encodeURIComponent(bookingText());
    var subject = encodeURIComponent("Booking request, " + service + ", " + name);
    $("emailBooking").href = "mailto:" + EMAIL + "?subject=" + subject + "&body=" + body;
    var chatStatus = $("bookingChatStatus");
    if (chatStatus) { chatStatus.textContent = "Sending your booking request to us."; chatStatus.hidden = false; }
    $("bookingSummary").hidden = true;
    var botField = document.querySelector("#bookingForm [name='bot-field']");
    var key = JSON.stringify([name, email, phone, service, requestedDate, requestedTime, note]);
    /* The portal is the record of truth. Success shows only after the
       portal confirms it stored the request. The note rides along as
       the private chat message when one was written. */
    return fetch("https://portal.shantekelleyrealty.com/api/booking-message", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        name: name,
        email: email,
        phone: phone,
        service: service,
        day: dayText,
        time: pickedTime + " Central",
        requestedDate: requestedDate,
        requestedTime: requestedTime,
        message: note,
        requestId: bookingRequestId(key),
        botField: botField ? botField.value : ""
      })
    }).then(function (r) {
      return r.json().catch(function () { return {}; }).then(function (data) {
        if (!r.ok || !data.ok) throw new Error("booking request failed");
      });
    }).then(function () {
      /* Secondary copies only, sent after the portal stored the
         request. The email copy keeps the same fields and subject
         as before. Neither copy decides success. */
      var bfd = new FormData($("bookingForm"));
      bfd.set("service", service);
      bfd.set("day", dayText);
      bfd.set("time", pickedTime + " Central");
      fetch("/", { method: "POST", headers: { "Content-Type": "application/x-www-form-urlencoded" }, body: new URLSearchParams(bfd).toString() }).catch(function () {});
      var sfd = new FormData($("bookingForm"));
      sfd.set("service", service);
      sfd.set("day", dayText);
      sfd.set("time", pickedTime + " Central");
      sfd.set("_subject", "Booking request, " + service + ", " + name);
      fetch("https://formsubmit.co/ajax/shantekelley75@gmail.com", { method: "POST", headers: { "Content-Type": "application/json", "Accept": "application/json" }, body: JSON.stringify(Object.fromEntries(sfd)) }).catch(function () {});
      text($("bookingSummaryText"), service + " on " + dayText + " at " + pickedTime + " Central, for " + name + ". Shante will confirm by phone or email.");
      $("bookingSummary").hidden = false;
      $("bookingSummary").scrollIntoView({ behavior: "smooth", block: "nearest" });
      if (chatStatus) chatStatus.textContent = note ? "Booking request and message sent to us." : "Booking request sent to us.";
    }).catch(function () {
      text($("bookingError"), "Your booking request did not go through online. Please use the email link below or text Shante.");
      $("bookingError").hidden = false;
      text($("bookingSummaryText"), "Please email the request to us so we can confirm your time.");
      $("bookingSummary").hidden = false;
      $("bookingSummary").scrollIntoView({ behavior: "smooth", block: "nearest" });
      if (chatStatus) { chatStatus.hidden = true; chatStatus.textContent = ""; }
    });
  }
  on($("requestBooking"), "click", function () {
    buildBookable();
    var ok = pickedDay && isBookable(pickedDay) && pickedTime && validContact($("bName").value, $("bPhone").value, $("bEmail").value);
    text($("bookingError"), BOOKING_ERROR_DEFAULT);
    $("bookingError").hidden = !!ok;
    if (!ok) return;
    var btn = $("requestBooking");
    if (btn) { btn.disabled = true; btn.textContent = "Checking that time..."; }
    var finish = function () { if (btn) { btn.disabled = false; btn.textContent = "Request this booking"; } };
    refreshBusy().catch(function () { return busyBlocks; }).then(function () {
      if (slotBusy(pickedDay, labelMinutes(pickedTime))) {
        pickedTime = null;
        text($("bookingError"), BOOKING_BUSY_ERROR);
        $("bookingError").hidden = false;
        $("bookingSummary").hidden = true;
        renderCalendar(); renderTimes();
        finish();
        return;
      }
      $("bookingError").hidden = true;
      sendBooking().then(finish, finish);
    });
  });

  /* Smooth in page navigation and hash aliases */
  var ALIASES = {
    "find-a-home": "finder", "create-an-account": "finder", "signup": "finder",
    "homes": "homes", "search": "homes", "home-search": "homes",
    "book": "booking", "book-online": "booking",
    "get-in-touch": "contact"
  };
  function scrollToId(id) {
    var el = $(id);
    if (el) el.scrollIntoView({ behavior: "smooth" });
  }
  function handleHash() {
    var raw = (window.location.hash || "").replace(/^#/, "");
    if (!raw) return;
    var target = ALIASES[raw] || raw;
    if ($(target)) scrollToId(target);
  }
  document.querySelectorAll(".topnav a, .hero-actions a").forEach(function (a) {
    a.addEventListener("click", function (e) {
      var href = a.getAttribute("href") || "";
      if (href.charAt(0) !== "#") return; /* real page link: let the browser go there */
      var target = href.replace(/^#/, "");
      if ($(target)) {
        e.preventDefault();
        history.replaceState(null, "", "#" + target);
        scrollToId(target);
      }
    });
  });
  function highlightNav() {
    var ids = ["finder", "booking", "next", "areas", "contact"].filter(function (id) { return $(id); });
    if (!ids.length) return;
    var current = ids[0];
    ids.forEach(function (id) {
      var el = $(id);
      if (el && el.getBoundingClientRect().top <= 120) current = id;
    });
    document.querySelectorAll(".topnav a").forEach(function (a) {
      a.classList.toggle("active", a.getAttribute("data-nav") === current);
    });
  }
  window.addEventListener("scroll", highlightNav, { passive: true });
  window.addEventListener("hashchange", handleHash);
  handleHash();
  highlightNav();

  /* Create an Account form: saves to Netlify AND on the visitor's device */
  (function () {
    var KEY = "shanteAccount";
    function readSaved() { try { return JSON.parse(localStorage.getItem(KEY) || "null"); } catch (e) { return null; } }
    function acctText() {
      var lines = [];
      lines.push("Create an account for " + ($("aFirst").value.trim() + " " + $("aLast").value.trim()).trim());
      lines.push("Email: " + $("aEmail").value.trim());
      lines.push("Phone: " + $("aPhone").value.trim());
      lines.push("City or ZIP: " + $("aCity").value.trim());
      lines.push("Looking to: " + $("aGoal").value);
      lines.push("Max price: " + $("aPrice").value.trim());
      return lines.join("\n");
    }
    function acctValid() {
      return $("aFirst").value.trim().length > 1 && $("aLast").value.trim().length > 1 && /.+@.+\..+/.test($("aEmail").value.trim());
    }
    function syncAcct() {
      var body = encodeURIComponent(acctText());
      $("emailAccount").href = "mailto:" + EMAIL + "?subject=" + encodeURIComponent("Create an account") + "&body=" + body;
    }
    /* Prefill name, phone, email on the finder, booking, and contact pages from a saved account */
    var saved = readSaved();
    if (saved) {
      var map = { fFirstName: saved.firstName || "", fLastName: saved.lastName || "", bName: saved.firstName && saved.lastName ? saved.firstName + " " + saved.lastName : "", cName: saved.firstName && saved.lastName ? saved.firstName + " " + saved.lastName : "", fPhone: saved.phone || "", bPhone: saved.phone || "", cPhone: saved.phone || "", fEmail: saved.email || "", bEmail: saved.email || "", cEmail: saved.email || "", aFirst: saved.firstName || "", aLast: saved.lastName || "", aEmail: saved.email || "", aPhone: saved.phone || "", aCity: saved.cityZip || "", aPrice: saved.maxPrice || "" };
      Object.keys(map).forEach(function (id) { var el = $(id); if (el && map[id] && !el.value) el.value = map[id]; });
      if ($("aGoal") && saved.goal) $("aGoal").value = saved.goal;
      if (saved.goal) {
        var goalBtn = document.querySelector('#goalPills button[data-goal="' + saved.goal + '"]');
        if (goalBtn && !goalBtn.classList.contains("active")) goalBtn.click();
      }
      if ($("accountSaved")) $("accountSaved").hidden = false;
    }
    var form = $("accountForm");
    if (!form) return;
    ["aFirst", "aLast", "aEmail", "aPhone", "aCity", "aPrice"].forEach(function (id) { on($(id), "input", syncAcct); });
    on($("aGoal"), "change", syncAcct);
    ["emailAccount"].forEach(function (id) {
      on($(id), "click", function (e) { if (!acctValid()) { e.preventDefault(); $("accountError").hidden = false; } else { $("accountError").hidden = true; } });
    });
    form.addEventListener("submit", function (e) {
      e.preventDefault();
      if (!acctValid()) { $("accountError").hidden = false; return; }
      $("accountError").hidden = true;
      if (!form.dataset.duplicateChecked) {
        checkDuplicateAccount($("aEmail").value.trim(), $("aPhone").value.trim()).then(function (dup) {
          if (dup && dup.duplicate) {
            showDuplicateAccountPopup(dup.matchedBy, dup.accountHidden, function () {
              form.dataset.duplicateChecked = "1";
              form.requestSubmit();
            });
          } else {
            form.dataset.duplicateChecked = "1";
            form.requestSubmit();
          }
        });
        return;
      }
      var data = { firstName: $("aFirst").value.trim(), lastName: $("aLast").value.trim(), email: $("aEmail").value.trim(), phone: $("aPhone").value.trim(), cityZip: $("aCity").value.trim(), goal: $("aGoal").value, maxPrice: $("aPrice").value.trim() };
      try { localStorage.setItem(KEY, JSON.stringify(data)); } catch (err) {}
      /* CUTOVER: create the CRM client record directly. The FormSubmit
         email is not used here; the old Netlify Forms post below stays
         only as the fallback when the intake call fails, so the account
         still reaches Shante. */
      var intakeAccount = {
        firstName: data.firstName, lastName: data.lastName,
        email: data.email, phone: data.phone, goal: data.goal,
        budget: data.maxPrice, areas: data.cityZip ? [data.cityZip] : []
      };
      fetch(CRM_INTAKE_URL, { method: "POST", headers: { "Content-Type": "application/json", "Accept": "application/json" }, body: JSON.stringify(intakeAccount) })
        .then(function (r) { if (!r.ok) throw new Error("intake failed"); return r.json(); })
        .then(function (d) {
          var el = $("accountSaved");
          if (d && d.accountActive) {
            el.textContent = "Your account is set up, and your welcome email has your client code so you can sign in and see your homes. Your name, phone, and email will already be filled in on the Find a Home and Book a Time pages when you come back on this device.";
          } else if (d && d.verificationRequired) {
            el.textContent = "Check your email and verify it with the link or code we sent. Your account is set up as soon as your email is verified. Your name, phone, and email will already be filled in on the Find a Home and Book a Time pages when you come back on this device.";
          } else if (d && d.missingDetails && d.missingDetails.length) {
            el.textContent = "Your details are saved, but your account is not set up yet. Still missing: " + d.missingDetails.join(", ") + ". Please answer those on the Find a Home form so your account can be set up.";
          }
          el.hidden = false; el.scrollIntoView({ behavior: "smooth", block: "nearest" });
        })
        .catch(function () {
          var fd = new FormData(form);
          fetch("/", { method: "POST", headers: { "Content-Type": "application/x-www-form-urlencoded" }, body: new URLSearchParams(fd).toString() })
            .then(function () { $("accountSaved").hidden = false; $("accountSaved").scrollIntoView({ behavior: "smooth", block: "nearest" }); })
            .catch(function () { $("accountSaved").hidden = false; });
        });
    });
    syncAcct();
  })();

  /* Get in Touch form */
  (function () {
    var form = $("contactForm");
    if (!form) return;
    function msgText() {
      var lines = [];
      lines.push("Message for Shante from " + $("cName").value.trim());
      lines.push("Phone: " + $("cPhone").value.trim());
      lines.push("Email: " + $("cEmail").value.trim());
      lines.push("Message: " + $("cMsg").value.trim());
      return lines.join("\n");
    }
    function msgValid() {
      return $("cName").value.trim().length > 1 && /.+@.+\..+/.test($("cEmail").value.trim());
    }
    function syncMsg() {
      var body = encodeURIComponent(msgText());
      $("emailContact").href = "mailto:" + EMAIL + "?subject=" + encodeURIComponent("Message for Shante") + "&body=" + body;
    }
    ["cName", "cPhone", "cEmail", "cMsg"].forEach(function (id) { on($(id), "input", syncMsg); });
    ["emailContact"].forEach(function (id) {
      on($(id), "click", function (e) { if (!msgValid()) { e.preventDefault(); $("contactError").hidden = false; } else { $("contactError").hidden = true; } });
    });
    form.addEventListener("submit", function (e) {
      e.preventDefault();
      if (!msgValid()) { $("contactError").hidden = false; return; }
      $("contactError").hidden = true;
      var fd = new FormData(form);
      fetch("/", { method: "POST", headers: { "Content-Type": "application/x-www-form-urlencoded" }, body: new URLSearchParams(fd).toString() })
        .then(function () { $("contactSent").hidden = false; })
        .catch(function () { $("contactSent").hidden = false; });
    });
    syncMsg();
  

})();
})();
