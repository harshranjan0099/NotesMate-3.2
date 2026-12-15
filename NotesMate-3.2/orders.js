
/* =========================================================
   NOTESMATE — SERVICE ORDERS
   PREMIUM EDITION

   Features:
   - Custom animated dropdown
   - Dynamic price calculator
   - Account-specific draft saving
   - Form validation
   - WhatsApp ordering
   - Mobile navigation
   - Scroll animations
   - FAQ animations
   - Error recovery
========================================================= */

"use strict";


/* =========================================================
   01. WEBSITE CONFIGURATION
========================================================= */

const WHATSAPP_NUMBER = "919801265656";

const CONFIG = {

  minPages: 5,

  maxPages: 50,

  maxQuantity: 50,

  maxDiagrams: 100,

  diagramPrice: 5,

  urgentCharge: 99,

  draftExpiry: 7 * 24 * 60 * 60 * 1000,

  draftVersion: 1

};


/* =========================================================
   02. SERVICE CONFIGURATION
========================================================= */

const SERVICES = {

  assignment: {

    name: "Assignment Writing",

    price: 249,

    singular: "assignment",

    plural: "assignments",

    icon: "▤",

    color: "#b49aff"

  },

  notes: {

    name: "Notes Writing",

    price: 149,

    singular: "unit",

    plural: "units",

    icon: "◈",

    color: "#67e8f9"

  },

  custom: {

    name: "Custom Notes Writing",

    price: 7,

    singular: "page",

    plural: "pages",

    icon: "✎",

    color: "#f9cb74"

  },

  qa: {

    name: "Lab File Writing",

    price: 19,

    singular: "experiment",

    plural: "experiments",

    icon: "⚗",

    color: "#63e6b5"

  }

};


/* =========================================================
   03. DOM ELEMENTS
========================================================= */

const $ = id => document.getElementById(id);

const serviceSelect = $("service");

const servicePicker = $("servicePicker");

const serviceTrigger = $("serviceTrigger");

const serviceOptions = $("serviceOptions");

const serviceValue = $("serviceValue");

const pagesInput = $("pages");

const pagesWrap = $("pagesWrap");

const quantityInput = $("quantity");

const quantityWrap = $("quantityWrap");

const quantityLabel = $("quantityLabel");

const assignmentExtras = $("assignmentExtras");

const diagramsInput = $("diagrams");

const urgentInput = $("urgent");

const subjectInput = $("subject");

const deadlineInput = $("deadline");

const detailsInput = $("details");

const totalPrice = $("totalPrice");

const priceExplanation = $("priceExplanation");

const paymentSummary = $("paymentSummary");

const orderForm = $("orderForm");

const formMessage = $("formMessage");

const submitOrder = $("submitOrder");

const orderRecovery = $("orderRecovery");

const openWhatsApp = $("openWhatsApp");

const copyOrder = $("copyOrder");

const clearDraft = $("clearDraft");

const estimateBox =
  document.querySelector(".estimate-box");

const menuToggle = $("menuToggle");

const nav = $("nav");


/* =========================================================
   04. APPLICATION STATE
========================================================= */

let activeUserId = null;

let draftTimer = null;

let lastOrderMessage = "";

let lastDisplayedPrice = "";

let isSubmitting = false;

let submitTimer = null;

let storageWarningShown = false;

const reducedMotion = window.matchMedia(
  "(prefers-reduced-motion: reduce)"
);


/* =========================================================
   05. GENERAL HELPER FUNCTIONS
========================================================= */

function formatMoney(amount) {

  return new Intl.NumberFormat("en-IN", {

    style: "currency",

    currency: "INR",

    minimumFractionDigits: 0,

    maximumFractionDigits: 2

  }).format(amount);

}


function selectedMode() {

  return document.querySelector(
    'input[name="mode"]:checked'
  )?.value || "";

}


function validService(value) {

  return Object.prototype.hasOwnProperty.call(
    SERVICES,
    value
  );

}


function currentService() {

  return validService(serviceSelect.value)

    ? SERVICES[serviceSelect.value]

    : null;

}


function quantityWord(service, quantity) {

  return quantity === 1

    ? service.singular

    : service.plural;

}


/* =========================================================
   06. LOCAL DATE HANDLING

   Prevents UTC timezone problems.
========================================================= */

function localToday() {

  const date = new Date();

  const year = date.getFullYear();

  const month = String(
    date.getMonth() + 1
  ).padStart(2, "0");

  const day = String(
    date.getDate()
  ).padStart(2, "0");

  return `${year}-${month}-${day}`;

}


function updateMinimumDeadline() {

  deadlineInput.min = localToday();

}


function readableDate(value) {

  if (!value) return "Not specified";

  const parts = value.split("-").map(Number);

  if (parts.length !== 3) return value;

  const [year, month, day] = parts;

  const date = new Date(
    year,
    month - 1,
    day
  );

  return date.toLocaleDateString("en-IN", {

    day: "numeric",

    month: "long",

    year: "numeric"

  });

}


/* =========================================================
   07. FORM NOTIFICATIONS
========================================================= */

function showMessage(text, type = "success") {

  formMessage.textContent = text;

  formMessage.dataset.type = type;

}


function clearMessage() {

  formMessage.textContent = "";

  delete formMessage.dataset.type;

}


function storageWarning() {

  if (storageWarningShown) return;

  storageWarningShown = true;

  showMessage(

    "Draft saving is unavailable in this browser. Your order details may be lost when you refresh.",

    "warning"

  );

}


/* =========================================================
   08. CUSTOM ANIMATED SERVICE DROPDOWN
========================================================= */

function setDropdown(open, returnFocus = false) {

  serviceOptions.hidden = !open;

  serviceTrigger.setAttribute(
    "aria-expanded",
    String(open)
  );

  if (!open && returnFocus) {

    serviceTrigger.focus();

  }

}


function syncDropdown() {

  const service = currentService();

  if (!service) return;

  serviceValue.textContent = service.name;

  serviceOptions.querySelectorAll(
    ".order-option"
  ).forEach(option => {

    const selected =
      option.dataset.service ===
      serviceSelect.value;

    option.classList.toggle(
      "selected",
      selected
    );

    option.setAttribute(

      "aria-pressed",

      String(selected)

    );

  });

}


function selectService(value) {

  if (!validService(value)) return;

  serviceSelect.value = value;

  serviceSelect.dispatchEvent(

    new Event("change", {

      bubbles: true

    })

  );

}


function buildCustomDropdown() {

  serviceOptions.textContent = "";

  Object.entries(SERVICES).forEach(
    ([key, service], index) => {

      const option =
        document.createElement("button");

      option.type = "button";

      option.className = "order-option";

      option.dataset.service = key;

      option.style.setProperty(

        "--option-index",

        index

      );

      option.style.setProperty(

        "--accent",

        service.color

      );


      /* Animated service icon */

      const icon =
        document.createElement("span");

      icon.className = "option-icon";

      icon.textContent = service.icon;

      icon.setAttribute(
        "aria-hidden",
        "true"
      );


      /* Service name */

      const name =
        document.createElement("span");

      name.className = "option-name";

      name.textContent = service.name;


      /* Selected checkmark */

      const check =
        document.createElement("span");

      check.className = "option-check";

      check.textContent = "✓";

      check.setAttribute(
        "aria-hidden",
        "true"
      );

      option.append(
        icon,
        name,
        check
      );

      option.addEventListener(
        "click",
        () => {

          selectService(key);

          setDropdown(
            false,
            true
          );

        }
      );

      serviceOptions.appendChild(
        option
      );

    }
  );


  /* Preserve native select as underlying form value */

  serviceSelect.hidden = true;

  servicePicker.hidden = false;

  serviceTrigger.setAttribute(
    "aria-label",
    "Choose a writing service"
  );

  syncDropdown();

}


/* Open or close custom dropdown */

serviceTrigger.addEventListener(
  "click",
  () => {

    setDropdown(
      serviceOptions.hidden
    );

  }
);


/* Close when clicking outside */

document.addEventListener(
  "click",
  event => {

    if (
      !servicePicker.contains(
        event.target
      )
    ) {

      setDropdown(false);

    }

  }
);


/* Keyboard accessibility */

servicePicker.addEventListener(
  "keydown",
  event => {

    const options = Array.from(

      serviceOptions.querySelectorAll(
        ".order-option"
      )

    );

    if (
      event.key === "Escape" &&
      !serviceOptions.hidden
    ) {

      event.preventDefault();

      setDropdown(
        false,
        true
      );

      return;

    }

    if (

      event.key !== "ArrowDown" &&

      event.key !== "ArrowUp" &&

      event.key !== "Home" &&

      event.key !== "End"

    ) {

      return;

    }

    event.preventDefault();

    if (serviceOptions.hidden) {

      setDropdown(true);

    }

    const currentIndex = options.indexOf(
      document.activeElement
    );

    let nextIndex = 0;

    if (event.key === "Home") {

      nextIndex = 0;

    } else if (event.key === "End") {

      nextIndex =
        options.length - 1;

    } else if (event.key === "ArrowDown") {

      nextIndex =

        (currentIndex + 1) %

        options.length;

    } else {

      nextIndex = currentIndex < 0

        ? options.length - 1

        : (
          currentIndex - 1 +
          options.length
        ) % options.length;

    }

    options[nextIndex]?.focus();

  }
);


/* =========================================================
   09. DYNAMIC FORM FIELD VISIBILITY
========================================================= */

function updateFormFields() {

  const type = serviceSelect.value;

  const service = currentService();

  if (!service) return;

  const isCustom =
    type === "custom";

  const isAssignment =
    type === "assignment";


  /* Custom page count */

  pagesWrap.hidden = !isCustom;

  pagesInput.required = isCustom;

  pagesInput.disabled = !isCustom;


  /* Assignment / unit / experiment quantity */

  quantityWrap.hidden = isCustom;

  quantityInput.required = !isCustom;

  quantityInput.disabled = isCustom;


  /* Dynamic quantity label */

  quantityLabel.textContent =

    `Number of ${service.plural}`;


  /* Assignment additional charges */

  assignmentExtras.hidden =
    !isAssignment;

  diagramsInput.disabled =
    !isAssignment;

  urgentInput.disabled =
    !isAssignment;

}


/* =========================================================
   10. SAFE NUMBER VALIDATION
========================================================= */

function getInteger(input, min, max, label) {

  const raw = input.value.trim();

  if (!raw) {

    return {

      valid: false,

      message:
        `Please enter ${label}.`

    };

  }

  const number = Number(raw);

  if (

    !Number.isInteger(number) ||

    number < min ||

    number > max

  ) {

    return {

      valid: false,

      message:

        `${label} must be a whole number between ${min} and ${max}.`

    };

  }

  return {

    valid: true,

    value: number

  };

}


/* =========================================================
   11. COMPLETE PRICE CALCULATION
========================================================= */

function calculateEstimate() {

  const type = serviceSelect.value;

  const service = currentService();

  if (!service) {

    return {

      valid: false,

      message:
        "Please select a valid service."

    };

  }

  let quantity;

  let diagrams = 0;

  let urgent = false;


  /* Custom notes */

  if (type === "custom") {

    const result = getInteger(

      pagesInput,

      CONFIG.minPages,

      CONFIG.maxPages,

      "Page count"

    );

    if (!result.valid) return result;

    quantity = result.value;

  }


  /* Other services */

  else {

    const result = getInteger(

      quantityInput,

      1,

      CONFIG.maxQuantity,

      "Quantity"

    );

    if (!result.valid) return result;

    quantity = result.value;

  }


  /* Assignment extras */

  if (type === "assignment") {

    const result = getInteger(

      diagramsInput,

      0,

      CONFIG.maxDiagrams,

      "Diagram count"

    );

    if (!result.valid) return result;

    diagrams = result.value;

    urgent = urgentInput.checked;

  }


  /* Calculate all amounts */

  const baseAmount =
    service.price * quantity;

  const diagramAmount =
    diagrams * CONFIG.diagramPrice;

  const urgentAmount = urgent

    ? CONFIG.urgentCharge

    : 0;

  const amount =

    baseAmount +

    diagramAmount +

    urgentAmount;


  /* Price breakdown */

  const breakdown = [

    `${quantity} ${quantityWord(service, quantity)} × ${formatMoney(service.price)} = ${formatMoney(baseAmount)}`

  ];

  if (diagrams > 0) {

    breakdown.push(

      `${diagrams} diagrams × ${formatMoney(CONFIG.diagramPrice)} = ${formatMoney(diagramAmount)}`

    );

  }

  if (urgent) {

    breakdown.push(

      `Urgent request: + ${formatMoney(urgentAmount)}`

    );

  }

  return {

    valid: true,

    type,

    service,

    quantity,

    diagrams,

    urgent,

    baseAmount,

    diagramAmount,

    urgentAmount,

    amount,

    breakdown

  };

}


/* =========================================================
   12. ANIMATED PRICE UPDATE
========================================================= */

function animatePrice(value) {

  if (value === lastDisplayedPrice) {

    return;

  }

  lastDisplayedPrice = value;

  totalPrice.textContent = value;

  if (reducedMotion.matches) {

    return;

  }

  if (typeof totalPrice.animate !== "function") {

    return;

  }

  totalPrice.getAnimations().forEach(animation => {

    animation.cancel();

  });

  totalPrice.animate(

    [
      {
        transform: "scale(0.97)",
        opacity: 0.8
      },

      {
        transform: "scale(1.04)",
        opacity: 1
      },

      {
        transform: "scale(1)",
        opacity: 1
      }
    ],

    {
      duration: 250,
      easing: "ease-out"
    }

  );

}


totalPrice.addEventListener(
  "animationend",
  () => {

    totalPrice.classList.remove(
      "price-pop"
    );

  }
);


/* =========================================================
   13. LIVE PRICE ESTIMATE
========================================================= */

function updateEstimate() {

  updateFormFields();

  syncDropdown();

  const estimate =
    calculateEstimate();

  const mode =
    selectedMode();


  /* Invalid quantity or service */

  if (!estimate.valid) {

    estimateBox.classList.add(
      "invalid"
    );

    animatePrice("—");

    priceExplanation.textContent =
      estimate.message;

    paymentSummary.textContent =

      "Enter valid details to calculate your estimate.";

    return estimate;

  }


  /* Valid estimate */

  estimateBox.classList.remove(
    "invalid"
  );

  animatePrice(
    formatMoney(estimate.amount)
  );

  priceExplanation.textContent =

    estimate.breakdown.join("\n");


  /* Payment calculation */

  if (mode.startsWith("Online")) {

    paymentSummary.textContent =

      `Online: 100% advance after final quote confirmation · ${formatMoney(estimate.amount)}`;

  } else if (
    mode.startsWith("Offline")
  ) {

    const advance =
      Math.round(
        estimate.amount * 100 / 2
      ) / 100;

    const remaining =
      estimate.amount - advance;

    paymentSummary.textContent =

      `Offline: 50% advance ${formatMoney(advance)} · 50% at handover ${formatMoney(remaining)}`;

  } else {

    paymentSummary.textContent =

      "Choose your preferred writing format.";

  }

  return estimate;

}


/* =========================================================
   14. ACCOUNT-SPECIFIC DRAFT STORAGE
========================================================= */

/* =========================================================
   14. PRIVATE ORDER SESSION
   NOTESMATE SECURITY FOUNDATION — PHASE 1.6
========================================================= */

let orderSessionGeneration = 0;


/* Remove legacy NotesMate order drafts */

function clearLegacyOrderDrafts() {

  try {

    const keys = [];

    for (let i = 0; i < localStorage.length; i++) {

      const key = localStorage.key(i);

      if (
        key &&
        key.startsWith("nm-service-draft-")
      ) {

        keys.push(key);

      }

    }

    keys.forEach(key => {

      localStorage.removeItem(key);

    });

  } catch {

    // Browser storage may be unavailable.

  }

}

clearLegacyOrderDrafts();


/* Verify active page session */

function hasVerifiedOrderSession() {

  return (

    typeof activeUserId === "string" &&

    activeUserId.length > 0 &&

    typeof window.nmServiceAccess === "function" &&

    window.nmServiceAccess(activeUserId) === true

  );

}


/* Preserve compatibility with existing functions.
   No order data is stored permanently. */

function draftKey() {

  return null;

}

function saveDraft() {

  clearTimeout(draftTimer);

}

function scheduleDraftSave() {

  clearTimeout(draftTimer);

}

function restoreDraft() {

  return false;

}


/* =========================================================
   15. PRIVATE ORDER DATA CLEANUP
========================================================= */

function clearPrivateOrderData() {

  orderSessionGeneration++;

  clearTimeout(draftTimer);

  clearTimeout(submitTimer);

  activeUserId = null;

  lastOrderMessage = "";

  isSubmitting = false;


  /* Close any pending confirmation dialog */

  document.querySelectorAll(
    ".nm-clear-dialog"
  ).forEach(dialog => {

    if (dialog.open) {

      dialog.close();

    }

    dialog.remove();

  });


  /* Remove private order information */

  orderForm.reset();

  subjectInput.value = "";

  deadlineInput.value = "";

  detailsInput.value = "";

  pagesInput.value = "";

  quantityInput.value = "1";

  diagramsInput.value = "0";

  urgentInput.checked = false;


  subjectInput.setCustomValidity("");

  deadlineInput.setCustomValidity("");


  /* Clear prepared WhatsApp data */

  hideOrderRecovery();

  $("manualOrderCopy")?.remove();

  clearMessage();

  setSubmitting(false);

  setDropdown(false);

  closeMenu();

  updateMinimumDeadline();

  updateEstimate();

}


/* =========================================================
   16. VERIFIED FIREBASE ACCOUNT CONNECTION
========================================================= */

window.addEventListener(

  "nm-service-locked",

  () => {

    clearPrivateOrderData();

  }

);


window.addEventListener(

  "nm-service-ready",

  event => {

    const uid = event.detail?.uid;

    if (

      typeof uid !== "string" ||

      !uid ||

      typeof window.nmServiceAccess !== "function" ||

      !window.nmServiceAccess(uid)

    ) {

      clearPrivateOrderData();

      return;

    }


    clearPrivateOrderData();

    activeUserId = uid;
    setSubmitting(false);

    updateMinimumDeadline();

    updateEstimate();

  }

);


/* Clear private information before leaving the page */

window.addEventListener(

  "pagehide",

  () => {

    clearPrivateOrderData();

    const page = $("servicePage");

    if (page) {

      page.hidden = true;

    }

  }

);


/* Recheck the session when returning to the tab */

/* Recheck the order session when returning
   to the current browser tab */

document.addEventListener(

  "visibilitychange",

  () => {

    if (document.visibilityState !== "visible") {

      return;

    }

    if (

      activeUserId &&

      !hasVerifiedOrderSession()

    ) {

      /* Remove private order information */

      clearPrivateOrderData();

      /* Lock invalid form interaction */

      orderForm.setAttribute("inert", "");

      submitOrder.disabled = true;

      /* Authentication recovery is managed
         by services.html */

      return;

    }

    updateMinimumDeadline();

  }

);


/* =========================================================
   17. WHATSAPP RECOVERY STATE
========================================================= */

function hideOrderRecovery() {

  orderRecovery.hidden = true;

  openWhatsApp.removeAttribute("href");

  openWhatsApp.hidden = false;

  lastOrderMessage = "";

  $("manualOrderCopy")?.remove();

  copyOrder.textContent =

    "Copy order summary";

}


/* =========================================================
   18. FORM CHANGE HANDLING
========================================================= */

function handleFormUpdate() {

  subjectInput.setCustomValidity("");

  deadlineInput.setCustomValidity("");

  clearMessage();

  hideOrderRecovery();

  updateEstimate();

  scheduleDraftSave();

}


serviceSelect.addEventListener(

  "change",

  handleFormUpdate

);


[

  pagesInput,

  quantityInput,

  diagramsInput,

  subjectInput,

  deadlineInput,

  detailsInput

].forEach(input => {

  input.addEventListener(

    "input",

    handleFormUpdate

  );

});


urgentInput.addEventListener(

  "change",

  handleFormUpdate

);


document.querySelectorAll(

  'input[name="mode"]'

).forEach(input => {

  input.addEventListener(

    "change",

    handleFormUpdate

  );

});


/* =========================================================
   19. SERVICE CARD SELECTION
========================================================= */

document.querySelectorAll(

  "[data-service-link]"

).forEach(link => {

  link.addEventListener(

    "click",

    event => {

      const service =
        link.dataset.serviceLink;

      if (!validService(service)) {

        return;

      }

      event.preventDefault();

      selectService(service);

      setDropdown(false);

      const orderSection =
        $("order");

      orderSection.scrollIntoView({

        behavior: reducedMotion.matches

          ? "auto"

          : "smooth",

        block: "start"

      });


      /* Update URL without extra history entries */

      try {

        history.replaceState(

          history.state,

          "",

          "#order"

        );

      } catch (error) {

        console.warn(error);

      }

      serviceTrigger.focus({

        preventScroll: true

      });

    }

  );

});


/* =========================================================
   20. PREMIUM CLEAR FORM CONFIRMATION
========================================================= */

function confirmClearDraft() {

  return new Promise(resolve => {

    const dialog =
      document.createElement("dialog");

    dialog.className =
      "nm-clear-dialog";

    Object.assign(

      dialog.style,

      {

        width: "min(420px, 90vw)",

        maxWidth: "90vw",

        border:
          "1px solid #a78bfa88",

        borderRadius: "22px",

        background: "#151a30",

        color: "#f2f4ff",

        padding: "25px",

        boxShadow:
          "0 25px 80px #00000088"

      }

    );

    dialog.setAttribute(

      "aria-labelledby",

      "clearDraftTitle"

    );

    dialog.innerHTML = `

            <div style="
                text-align:center;
                padding:5px 0;
            ">

                <div style="
                    display:grid;
                    place-items:center;
                    width:62px;
                    height:62px;
                    margin:0 auto 18px;
                    border-radius:18px;
                    background:#fb718512;
                    border:1px solid #fb718555;
                    color:#fb7185;
                    font-size:30px;
                ">

                    ↻

                </div>

                <h3 id="clearDraftTitle"
                    style="
                        margin:0 0 12px;
                        font-size:24px;
                        color:#ffffff;
                    ">

                    Clear your order?

                </h3>

                <p style="
                    color:#a8b1ce;
                    font-size:14px;
                    line-height:1.8;
                ">

                    Your current order details
                    and saved draft will be removed.

                </p>

                <div style="
                    display:grid;
                    gap:12px;
                    margin-top:22px;
                ">

                    <button
                        type="button"
                        class="btn btn-quiet"
                        data-cancel
                        autofocus>

                        No, keep my order

                    </button>

                    <button
                        type="button"
                        class="btn btn-full"
                        data-confirm
                        style="
                            background:#9f2949;
                            color:white;
                            border:1px solid #fb718577;
                        ">

                        Yes, clear everything

                    </button>

                </div>

            </div>

        `;

    document.body.appendChild(dialog);

    let completed = false;

    function finish(result) {

      if (completed) return;

      completed = true;

      if (dialog.open) {

        dialog.close();

      }

      dialog.remove();

      resolve(result);

    }

    /* Resolve pending confirmation if session is locked */

    dialog.addEventListener(

      "close",

      () => finish(false),

      { once: true }

    );
    dialog.querySelector(
      "[data-cancel]"
    ).onclick = () => finish(false);

    dialog.querySelector(
      "[data-confirm]"
    ).onclick = () => finish(true);

    dialog.addEventListener(

      "cancel",

      event => {

        event.preventDefault();

        finish(false);

      }

    );

    dialog.addEventListener(

      "click",

      event => {

        if (
          event.target === dialog
        ) {

          const rect =
            dialog.getBoundingClientRect();

          if (

            event.clientX < rect.left ||

            event.clientX > rect.right ||

            event.clientY < rect.top ||

            event.clientY > rect.bottom

          ) {

            finish(false);

          }

        }

      }

    );

    if (
      typeof dialog.showModal ===
      "function"
    ) {

      try {

        dialog.showModal();

        if (
          !reducedMotion.matches &&
          typeof dialog.animate ===
          "function"
        ) {

          dialog.animate(

            [

              {
                opacity: 0,
                transform:
                  "translateY(15px) scale(.96)"
              },

              {
                opacity: 1,
                transform:
                  "translateY(0) scale(1)"
              }

            ],

            {

              duration: 300,

              easing: "ease-out"

            }

          );

        }

      } catch {

        finish(

          window.confirm(

            "Clear your current order and saved draft?"

          )

        );

      }

    } else {

      finish(

        window.confirm(

          "Clear your current order and saved draft?"

        )

      );

    }

  });

}


/* Clear current order */

clearDraft.addEventListener(

  "click",

  async () => {

    if (!hasVerifiedOrderSession()) return;

    const generation = orderSessionGeneration;

    const confirmed =
      await confirmClearDraft();

    if (

      !confirmed ||

      generation !== orderSessionGeneration ||

      !hasVerifiedOrderSession()

    ) {

      return;

    }

    clearTimeout(draftTimer);

    const key = draftKey();

    if (key) {

      try {

        localStorage.removeItem(key);

      } catch {

        storageWarning();

        return;

      }

    }

    orderForm.reset();

    subjectInput.setCustomValidity("");

    deadlineInput.setCustomValidity("");

    hideOrderRecovery();

    updateMinimumDeadline();

    updateEstimate();

    showMessage(

      "Your order form has been cleared. ✓"

    );

    serviceTrigger.focus();

  }

);


/* =========================================================
   21. COMPLETE ORDER VALIDATION
========================================================= */

function validateOrder() {

  updateMinimumDeadline();

  subjectInput.setCustomValidity("");

  deadlineInput.setCustomValidity("");


  /* Verify authentication state */

  if (!hasVerifiedOrderSession()) {

    showMessage(

      "Your account is not verified. Please refresh and try again.",

      "error"

    );

    return null;

  }


  /* Service and quantity validation */

  const estimate =
    calculateEstimate();

  if (!estimate.valid) {

    showMessage(

      estimate.message,

      "error"

    );

    return null;

  }


  /* Writing format validation */

  const mode =
    selectedMode();

  if (

    mode !== "Online - typed" &&

    mode !== "Offline - handwritten"

  ) {

    showMessage(

      "Please select your writing format.",

      "error"

    );

    return null;

  }


  /* Subject validation */

  const subject =
    subjectInput.value.trim();

  if (!subject) {

    subjectInput.setCustomValidity(

      "Please enter your subject or topic."

    );

    subjectInput.reportValidity();

    showMessage(

      "Please enter your subject or topic.",

      "error"

    );

    return null;

  }

  if (subject.length > 120) {

    showMessage(

      "Your subject must be within 120 characters.",

      "error"

    );

    return null;

  }


  /* Deadline validation */

  const deadline =
    deadlineInput.value;

  if (

    !deadline ||

    deadline < localToday()

  ) {

    deadlineInput.setCustomValidity(

      "Please choose today or a future date."

    );

    deadlineInput.reportValidity();

    showMessage(

      "Please choose a valid deadline.",

      "error"

    );

    return null;

  }


  /* Additional details validation */

  const details =
    detailsInput.value.trim();

  if (details.length > 1000) {

    showMessage(

      "Additional details must be within 1000 characters.",

      "error"

    );

    return null;

  }


  /* Native browser validation */

  if (!orderForm.reportValidity()) {

    return null;

  }

  return {

    estimate,

    mode,

    subject,

    deadline,

    details

  };

}


/* =========================================================
   22. PROFESSIONAL WHATSAPP ORDER MESSAGE
========================================================= */

function buildOrderMessage(order) {

  const {

    estimate,

    mode,

    subject,

    deadline,

    details

  } = order;

  const payment = mode.startsWith("Online")

    ? "100% advance after final quote confirmation"

    : "50% advance + 50% at physical handover";

  const message = [

    "*NOTESMATE — SERVICE REQUEST*",

    "",

    "Hello NotesMate!",

    "I would like to request a quote for the following service.",

    "",

    "*ORDER DETAILS*",

    `Service: ${estimate.service.name}`,

    `Format: ${mode}`,

    `Quantity: ${estimate.quantity} ${quantityWord(estimate.service, estimate.quantity)}`,

    `Subject / Topic: ${subject}`,

    `Required by: ${readableDate(deadline)}`

  ];


  /* Assignment-specific information */

  if (

    estimate.type ===
    "assignment"

  ) {

    message.push(

      `Additional diagrams: ${estimate.diagrams}`,

      `Urgent request: ${estimate.urgent ? "Yes" : "No"}`

    );

  }


  /* Complete price breakdown */

  message.push(

    "",

    "*PRICE BREAKDOWN*",

    ...estimate.breakdown,

    "",

    `*Estimated total: ${formatMoney(estimate.amount)}*`,

    `Payment terms: ${payment}`

  );


  /* Payment split */

  if (
    mode.startsWith("Offline")
  ) {

    message.push(

      `Advance estimate: ${formatMoney(estimate.amount / 2)}`,

      `Remaining estimate: ${formatMoney(estimate.amount / 2)}`

    );

  }

  message.push(

    "",

    "*ADDITIONAL DETAILS*",

    details || "None",

    "",

    "Please confirm availability, the final quote, delivery date and payment details.",

    "",

    "Thank you!"

  );

  return message.join("\n");

}


/* =========================================================
   23. SAFE COPY MESSAGE FUNCTION
========================================================= */

async function copyText(text) {

  if (

    navigator.clipboard &&

    window.isSecureContext

  ) {

    try {

      await navigator.clipboard.writeText(
        text
      );

      return true;

    } catch {

      /* Try fallback below */

    }

  }


  /* Older browser fallback */

  const textarea =
    document.createElement("textarea");

  textarea.value = text;

  textarea.style.position = "fixed";

  textarea.style.top = "0";

  textarea.style.left = "-9999px";

  textarea.setAttribute(

    "readonly",

    ""

  );

  document.body.appendChild(textarea);

  textarea.select();

  textarea.setSelectionRange(

    0,

    textarea.value.length

  );

  let copied = false;

  try {

    copied =
      document.execCommand("copy");

  } catch {

    copied = false;

  }

  textarea.remove();

  return copied;

}


copyOrder.addEventListener(

  "click",

  async () => {

    if (

      !hasVerifiedOrderSession() ||

      !lastOrderMessage

    ) {

      showMessage(

        "Prepare your order summary first.",

        "warning"

      );

      return;

    }

    const generation = orderSessionGeneration;

    const messageToCopy = lastOrderMessage;

    const copied = await copyText(

      messageToCopy

    );

    if (

      generation !== orderSessionGeneration ||

      !hasVerifiedOrderSession() ||

      lastOrderMessage !== messageToCopy

    ) {

      return;

    }

    if (copied) {

      copyOrder.textContent =
        "Copied successfully ✓";

      showMessage(

        "Order summary copied. You can paste it into WhatsApp."

      );

    } else {

      showMessage(

        "Automatic copying is unavailable. You can copy the message manually below.",

        "warning"

      );

      const existing =
        $("manualOrderCopy");

      if (existing) {

        existing.remove();

      }

      const textarea =
        document.createElement(
          "textarea"
        );

      textarea.id =
        "manualOrderCopy";

      textarea.value =
        lastOrderMessage;

      textarea.readOnly = true;

      textarea.rows = 8;

      textarea.setAttribute(

        "aria-label",

        "Order summary to copy"

      );

      orderRecovery.after(textarea);

      textarea.focus();

      textarea.select();

    }

  }

);


/* =========================================================
   24. ORDER SUBMISSION BUTTON STATE
========================================================= */

function setSubmitting(state) {

  isSubmitting = state;

  submitOrder.disabled =

    state || !hasVerifiedOrderSession();

  submitOrder.classList.toggle(

    "is-loading",

    state

  );

  submitOrder.setAttribute(

    "aria-busy",

    String(state)

  );

  if (state) {

    submitOrder.textContent =

      "Preparing your order...";

  } else {

    submitOrder.innerHTML =

      'Continue to WhatsApp <span>↗</span>';

  }

}


/* =========================================================
   25. WHATSAPP ORDER SUBMISSION
========================================================= */

orderForm.addEventListener(

  "submit",

  event => {

    event.preventDefault();


    /* Prevent accidental duplicate clicks */

    if (

      isSubmitting ||

      !hasVerifiedOrderSession()

    ) {

      return;

    }

    clearMessage();

    hideOrderRecovery();

    $("manualOrderCopy")?.remove();


    /* Validate all details */

    const order =
      validateOrder();

    if (!order) return;


    /* Prepare message */

    const message =
      buildOrderMessage(order);

    lastOrderMessage = message;


    /* Preserve user's draft */

    saveDraft();


    /* Validate WhatsApp number */

    if (

      !/^91\d{10}$/.test(
        WHATSAPP_NUMBER
      )

    ) {

      orderRecovery.hidden = false;

      openWhatsApp.hidden = true;

      showMessage(

        "WhatsApp contact is temporarily unavailable. You can still copy your order summary.",

        "error"

      );

      return;

    }


    /* Generate WhatsApp URL */

    const whatsappURL =

      `https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(message)}`;


    /* Prepare permanent fallback link */

    openWhatsApp.href =
      whatsappURL;

    openWhatsApp.hidden = false;

    orderRecovery.hidden = false;


    /* Temporarily lock submission */

    setSubmitting(true);

    clearTimeout(submitTimer);


    /* Open directly from click event.
       No artificial delay, to avoid popup blockers. */

    try {

      window.open(

        whatsappURL,

        "_blank",

        "noopener,noreferrer"

      );

      showMessage(

        "Your order summary is ready. Send it in WhatsApp to request confirmation. If WhatsApp did not open, use the link below."

      );

    } catch (error) {

      console.error(

        "WhatsApp opening failed:",

        error

      );

      showMessage(

        "Unable to open WhatsApp automatically. Use the Open WhatsApp or Copy order summary button below.",

        "warning"

      );

    }


    /* Restore submit button */

    submitTimer = setTimeout(

      () => {

        setSubmitting(false);

      },

      1000

    );

  }

);


/* =========================================================
   26. PREMIUM MOBILE NAVIGATION
========================================================= */

function closeMenu(returnFocus = false) {

  nav.classList.remove("open");

  menuToggle.setAttribute(

    "aria-expanded",

    "false"

  );

  menuToggle.setAttribute(

    "aria-label",

    "Open navigation"

  );

  menuToggle.textContent = "☰";

  if (returnFocus) {

    menuToggle.focus();

  }

}


function openMenu() {

  nav.classList.add("open");

  menuToggle.setAttribute(

    "aria-expanded",

    "true"

  );

  menuToggle.setAttribute(

    "aria-label",

    "Close navigation"

  );

  menuToggle.textContent = "×";

}


menuToggle.addEventListener(

  "click",

  () => {

    if (
      nav.classList.contains("open")
    ) {

      closeMenu();

    } else {

      openMenu();

    }

  }

);


/* Close navigation after selecting a link */

nav.querySelectorAll("a").forEach(

  link => {

    link.addEventListener(

      "click",

      () => {

        closeMenu();

      }

    );

  }

);


/* Close menu when clicking outside */

document.addEventListener(

  "click",

  event => {

    if (

      nav.classList.contains("open") &&

      !nav.contains(event.target) &&

      !menuToggle.contains(event.target)

    ) {

      closeMenu();

    }

  }

);


/* Close navigation using Escape */

document.addEventListener(

  "keydown",

  event => {

    if (

      event.key === "Escape" &&

      nav.classList.contains("open")

    ) {

      closeMenu(true);

    }

  }

);


/* Automatically close mobile menu on desktop */

const desktopMedia =

  window.matchMedia("(min-width: 901px)");

function handleDesktopMenu(event) {

  if (event.matches) {

    closeMenu();

  }

}

if (desktopMedia.addEventListener) {

  desktopMedia.addEventListener(

    "change",

    handleDesktopMenu

  );

} else if (desktopMedia.addListener) {

  desktopMedia.addListener(

    handleDesktopMenu

  );

}


/* =========================================================
   27. ACTIVE NAVIGATION LINK
========================================================= */

function setupActiveNavigation() {

  if (
    !("IntersectionObserver" in window)
  ) {

    return;

  }

  const sectionIds = [

    "services",

    "how-it-works",

    "pricing",

    "faq"

  ];

  const links = Array.from(

    nav.querySelectorAll(
      'a[href^="#"]'
    )

  );

  const observer =
    new IntersectionObserver(

      entries => {

        entries.forEach(entry => {

          if (
            !entry.isIntersecting
          ) {

            return;

          }

          links.forEach(link => {

            const active =

              link.getAttribute(
                "href"
              ) === `#${entry.target.id}`;

            if (active) {

              link.style.color =
                "#c4b5fd";

              link.setAttribute(

                "aria-current",

                "location"

              );

            } else {

              link.style.removeProperty(
                "color"
              );

              link.removeAttribute(
                "aria-current"
              );

            }

          });

        });

      },

      {

        rootMargin:
          "-15% 0px -55% 0px",

        threshold: 0

      }

    );

  sectionIds.forEach(id => {

    const section = $(id);

    if (section) {

      observer.observe(section);

    }

  });

}


/* =========================================================
   28. PREMIUM FAQ ANIMATIONS
========================================================= */

function setupFAQs() {

  document.querySelectorAll(

    ".faq-list details"

  ).forEach(details => {

    const summary =
      details.querySelector(
        "summary"
      );

    const answer =
      details.querySelector(
        ".faq-answer"
      );

    if (
      !summary || !answer
    ) {

      return;

    }

    let animation = null;

    let closing = false;


    /* Smooth opening and closing */

    summary.addEventListener(

      "click",

      event => {

        if (

          reducedMotion.matches ||

          typeof details.animate !==
          "function"

        ) {

          return;

        }

        event.preventDefault();

        const startHeight =
          details.getBoundingClientRect().height;

        if (animation) {

          animation.cancel();

          animation = null;

        }

        const shouldClose =
          details.open && !closing;

        details.style.overflow =
          "hidden";

        details.style.height =
          `${startHeight}px`;

        let endHeight;

        if (shouldClose) {

          closing = true;

          const styles =
            getComputedStyle(details);

          endHeight =

            summary.getBoundingClientRect().height +

            parseFloat(
              styles.borderTopWidth
            ) +

            parseFloat(
              styles.borderBottomWidth
            );

        } else {

          closing = false;

          details.open = true;

          details.style.height = "auto";

          endHeight =
            details.getBoundingClientRect().height;

          details.style.height =
            `${startHeight}px`;

        }

        const currentAnimation =
          details.animate(

            {

              height: [

                `${startHeight}px`,

                `${endHeight}px`

              ]

            },

            {

              duration: 320,

              easing:
                "cubic-bezier(.22,1,.36,1)"

            }

          );

        animation =
          currentAnimation;

        currentAnimation.onfinish = () => {

          if (
            animation !==
            currentAnimation
          ) {

            return;

          }

          details.open =
            !shouldClose;

          details.style.height = "";

          details.style.overflow = "";

          closing = false;

          animation = null;

        };

      }

    );

  });

}


/* =========================================================
   29. PREMIUM SCROLL REVEAL ANIMATIONS
========================================================= */

function setupScrollAnimations() {

  if (

    !("IntersectionObserver" in window) ||

    reducedMotion.matches

  ) {

    return;

  }

  const elements =
    document.querySelectorAll(

      ".service-card, " +

      ".mode-card, " +

      ".step, " +

      ".calculator-card, " +

      ".final-cta, " +

      ".faq-list details, " +

      ".trust-strip, " +

      ".section-heading"

    );

  const observer =
    new IntersectionObserver(

      entries => {

        entries.forEach(entry => {

          if (
            !entry.isIntersecting
          ) {

            return;

          }

          const element =
            entry.target;

          element.classList.remove(

            "waiting"

          );

          element.classList.add(

            "revealed"

          );

          observer.unobserve(

            element

          );

        });

      },

      {

        threshold: 0.05,

        rootMargin:
          "0px 0px 30px 0px"

      }

    );

  elements.forEach(element => {

    element.classList.add(

      "service-reveal",

      "waiting"

    );

    observer.observe(element);

  });


  /* Safety fallback:
     Never permanently hide page content */

  setTimeout(() => {

    elements.forEach(element => {

      element.classList.remove(

        "waiting"

      );

    });

    observer.disconnect();

  }, 12000);

}


/* =========================================================
   30. PERFORMANCE OPTIMISATION
 
   Pause expensive decorative animations
   when outside the visible area.
========================================================= */

function setupAnimationPerformance() {

  if (!("IntersectionObserver" in window)) {

    return;

  }

  const decorativeElements =
    document.querySelectorAll(

      ".art-orbit, " +
      ".art-glow, " +
      ".paper, " +
      ".floating-tag, " +
      ".mini-sticker, " +
      ".hero-spark, " +
      ".coming-soon-label, " +
      ".calc-spark, " +
      ".final-cta"

    );

  const observer = new IntersectionObserver(

    entries => {

      entries.forEach(entry => {

        const state =
          entry.isIntersecting
            ? "running"
            : "paused";

        if (
          entry.target.style.animationPlayState
          !== state
        ) {

          entry.target.style.animationPlayState =
            state;

        }

      });

    },

    {
      threshold: 0
    }

  );

  decorativeElements.forEach(element => {

    observer.observe(element);

  });

}


/* =========================================================
   31. INTERNET CONNECTION HANDLING
========================================================= */

window.addEventListener(

  "offline",

  () => {

    if (!activeUserId) return;

    showMessage(

      "You are offline. You can continue preparing your order, but WhatsApp requires an internet connection.",

      "warning"

    );

    saveDraft();

  }

);


window.addEventListener(

  "online",

  () => {

    if (!activeUserId) return;

    showMessage(

      "Internet connection restored. You can continue with your order."

    );

  }

);


/* =========================================================
   32. BROWSER BACK / FORWARD RECOVERY
========================================================= */

window.addEventListener(

  "pageshow",

  () => {

    clearTimeout(submitTimer);

    setSubmitting(false);

    closeMenu();

    setDropdown(false);

    updateMinimumDeadline();

    updateEstimate();

  }

);


/* =========================================================
   33. CLEAN UP MANUAL COPY FIELD
========================================================= */

orderForm.addEventListener(

  "input",

  event => {

    if (

      event.target.id ===
      "manualOrderCopy"

    ) {

      return;

    }

    $("manualOrderCopy")?.remove();

  }

);

serviceSelect.addEventListener(

  "change",

  () => {

    $("manualOrderCopy")?.remove();

  }

);


/* =========================================================
   34. ADDITIONAL PREMIUM INTERACTION STYLES
 
   Scoped only to JavaScript-generated elements.
========================================================= */

function addInteractionStyles() {

  const style =
    document.createElement("style");

  style.textContent = `

        .nm-clear-dialog::backdrop {

            background: #050816bb;

            backdrop-filter: blur(7px);

            -webkit-backdrop-filter: blur(7px);

        }

        .nm-clear-dialog {

            max-height: 90vh;

            overflow-y: auto;

        }

        #manualOrderCopy {

            margin-top: 14px;

        }

        .order-option:focus-visible {

            border-color: #67e8f9;

            outline-offset: 1px;

        }

        @media (prefers-reduced-motion: reduce) {

            .nm-clear-dialog,

            .nm-clear-dialog::backdrop {

                animation: none !important;

                transition: none !important;

            }

        }

    `;

  document.head.appendChild(style);

}


/* =========================================================
   35. INITIALISE SERVICE ORDERS WEBSITE
========================================================= */

function initialiseOrders() {

  addInteractionStyles();

  updateMinimumDeadline();

  buildCustomDropdown();

  updateEstimate();

  setupActiveNavigation();

  setupFAQs();

  setupScrollAnimations();

  setupAnimationPerformance();

  if ($("year")) {

    $("year").textContent =

      new Date().getFullYear();

  }

  console.info(

    "NotesMate Service Orders — Premium Edition initialised."

  );

}


/* Start website */

/* Initialise existing Service Orders application */

window.nmOrdersReady = false;

initialiseOrders();

/* Mark successful JavaScript initialisation */

window.nmOrdersReady = true;


/* =========================================================
   END OF NOTESMATE PREMIUM SERVICE ORDERS JAVASCRIPT
========================================================= */
