// =====================================================
// NOTESMATE AI QUESTIONS PREDICTOR
// STUDENT QUESTION BANK SYSTEM
// =====================================================


// =====================================================
// 01. IMPORTS
// =====================================================

import {

  auth,
  appCheck,
  onAuthStateChanged

} from "./firebase-config.js";

import {

  api,
  el,
  btn,
  field,
  options,
  unique,
  question,
  modal

} from "./bank-ui.js?v=6";


// =====================================================
// 02. WORKSPACE ELEMENTS
// =====================================================

const $ = id => document.getElementById(id);

const workspace = $("workspace");

const hero = $("spOverviewHero");

const navigation = $("sideLinks");


let activeSession = null;

let root = null;

let activeDialog = null;

let epoch = 0;


// =====================================================
// 03. NAVIGATION SYSTEM
// =====================================================

function visit(page) {
  /* NOTESMATE 3.5 PREDICTOR ROUTE FIX */

  if (page === "ai-predictor") {

    page = "predictor";

  }

  window.dispatchEvent(

    new CustomEvent(

      "nm:visit",

      {

        detail: page

      }

    )

  );

}


function currentRoute() {

  return location.hash.split("/")[1] || "all";

}


function uuid() {

  return crypto.randomUUID()

    .replaceAll("-", "");

}


// =====================================================
/* ==========================================
   NOTESMATE 3.4
   SMART NAVIGATION SYSTEM
========================================== */

const nmNavigationItems = [

  {

    id: "all",

    title: "Home",

    short: "Home",

    icon: `

            <path d="M3 10.5 12 3l9 7.5"/>

            <path d="M5 9.5V20h5v-6h4v6h5V9.5"/>

        `

  },

  {

    id: "ai-predictor",

    title: "AI Question Predictor",

    short: "Predictor",

    icon: `

            <path d="
                M10 3
                L12.5 9.5
                L19 12
                L12.5 14.5
                L10 21
                L7.5 14.5
                L1 12
                L7.5 9.5
                Z
            "/>

            <path d="M19 2v6M16 5h6"/>

            <path d="M20 17v4M18 19h4"/>

        `

  },

  {

    id: "ai-mcq",

    title: "AI MCQ Practice",

    short: "MCQs",

    icon: `

            <rect
                x="4"
                y="3"
                width="16"
                height="18"
                rx="4"
            />

            <path d="m7 9 1.5 1.5L11 8"/>

            <path d="M14 9h3"/>

            <path d="m7 15 1.5 1.5L11 14"/>

            <path d="M14 15h3"/>

        `

  },

  {

    id: "ai-flashcards",

    title: "AI Flashcards",

    short: "Flashcards",

    icon: `

            <rect
                x="3"
                y="7"
                width="16"
                height="14"
                rx="3"
            />

            <path d="
                M7 4h11
                a3 3 0 0 1 3 3
                v9
            "/>

            <path d="M7 12h8M7 16h5"/>

        `

  },

  {

    id: "bookmarks",

    title: "Revision",

    short: "Revision",

    icon: `

            <path d="
                M6 3h12
                a2 2 0 0 1 2 2
                v16
                l-8-5
                -8 5
                V5
                a2 2 0 0 1 2-2
                Z
            "/>

            <path d="m9 10 2 2 4-4"/>

        `

  }

];


/* ==========================================
   CREATE CUSTOM SVG
========================================== */

function nmGetNavigationIcon(item) {

  return `

        <svg

            viewBox="0 0 24 24"

            fill="none"

            stroke="currentColor"

            stroke-width="1.8"

            stroke-linecap="round"

            stroke-linejoin="round"

            aria-hidden="true"

        >

            ${item.icon}

        </svg>

    `;

}


/* ==========================================
   SIDEBAR BUTTONS
========================================== */

function installBookmarks() {

  if (!navigation) return;

  const home = navigation.querySelector(

    '[data-section="all"]'

  );

  const services = navigation.querySelector(

    '[data-section="services"]'

  );

  if (!home || !services) return;

  if (navigation.querySelector("#npLibrary")) {

    return;

  }

  /* HOME ICON */

  const homeData = nmNavigationItems[0];

  home.dataset.nmRoute = "all";

  home.innerHTML = `

        <span class="sp-nav-icon nm34Icon">

            ${nmGetNavigationIcon(homeData)}

        </span>

        <span>Home</span>

    `;

  home.setAttribute("aria-label", "Home");


  /* AI AND REVISION BUTTONS */

  nmNavigationItems.slice(1).forEach(item => {

    const button = document.createElement(
      "button"
    );

    button.type = "button";

    button.className = "sp-nav-button nm34SideButton";

    button.dataset.nmRoute = item.id;

    button.setAttribute(
      "aria-label",
      item.title
    );

    if (item.id === "bookmarks") {

      button.id = "npLibrary";

    }

    button.innerHTML = `

            <span class="sp-nav-icon nm34Icon">

                ${nmGetNavigationIcon(item)}

            </span>

            <span>${item.title}</span>

        `;

    button.addEventListener("click", () => {

      visit(item.id);

    });

    services.before(button);

  });

  nm34UpdateNavigation(currentRoute());

}


/* ==========================================
   BOTTOM NAVIGATION
========================================== */

function nm34InstallBottomBar() {

  if (!workspace) return;

  if (document.getElementById("nm34BottomBar")) {

    return;

  }

  const bar = document.createElement("nav");

  bar.id = "nm34BottomBar";

  bar.setAttribute(

    "aria-label",

    "Quick study navigation"

  );

  /* FIRST FOUR ITEMS ONLY */

  nmNavigationItems.slice(0, 4).forEach(item => {

    const button = document.createElement(
      "button"
    );

    button.type = "button";

    button.className = "nm34BottomButton";

    button.dataset.nmRoute = item.id;

    button.setAttribute(

      "aria-label",

      item.title

    );

    button.innerHTML = `

            <span class="nm34Icon">

                ${nmGetNavigationIcon(item)}

            </span>

            <span class="nm34Label">

                ${item.short}

            </span>

        `;

    button.addEventListener("click", () => {

      visit(item.id);

    });

    bar.append(button);

  });

  workspace.append(bar);

}


/* ==========================================
   ACTIVE NAVIGATION MANAGEMENT
========================================== */

function nm34UpdateNavigation(page) {

  let selected = page;

  if (

    page === "predictor" ||

    page === "paper"

  ) {

    selected = "ai-predictor";

  }

  document.querySelectorAll(

    "#sideLinks [data-nm-route], " +

    "#nm34BottomBar [data-nm-route]"

  ).forEach(button => {

    const active =

      button.dataset.nmRoute === selected;

    button.classList.toggle(

      "active",

      active

    );

    button.classList.toggle(

      "nm34Active",

      active

    );

    if (active) {

      button.setAttribute(

        "aria-current",

        "page"

      );

    } else {

      button.removeAttribute(

        "aria-current"

      );

    }

  });

}


/* ==========================================
   BLANK AI PAGES
========================================== */

function nm34RenderBlankPage(page) {

  if (!workspace) return;

  const desk = workspace.querySelector(

    ".sp-desk"

  );

  if (!desk) return;

  document.getElementById(

    "nm34BlankPage"

  )?.remove();

  workspace.classList.remove(

    "nm34BlankMode"

  );

  const blankPages = [

    "ai-predictor",

    "ai-mcq",

    "ai-flashcards"

  ];

  if (!blankPages.includes(page)) return;

  const item = nmNavigationItems.find(

    entry => entry.id === page

  );

  if (!item) return;

  workspace.classList.add(

    "nm34BlankMode"

  );

  const section = document.createElement(

    "section"

  );

  section.id = "nm34BlankPage";

  section.setAttribute(

    "aria-label",

    item.title

  );

  section.innerHTML = `

        <div class="nm34PageHeading">

            <span class="nm34PageIcon">

                ${nmGetNavigationIcon(item)}

            </span>

            <h2>${item.title}</h2>

        </div>

        <div class="nm34FutureContent"></div>

    `;

  desk.append(section);

}


/* ==========================================
   SMOOTH PAGE ANIMATION
========================================== */

/* ==========================================
   NOTESMATE 4.0
   OPTIMISED PAGE TRANSITIONS
========================================== */

function nm34AnimatePage(page) {

  if (!workspace || workspace.hidden) {

    return;

  }

  const reducedMotion = window.matchMedia(

    "(prefers-reduced-motion: reduce)"

  ).matches;

  if (reducedMotion) return;

  const mobile = window.matchMedia(

    "(max-width: 768px)"

  ).matches;

  /* ======================================
     SINGLE ANIMATION ENGINE
  ====================================== */

  function animateElement(

    element,

    distance = 10,

    duration = 240,

    delay = 0

  ) {

    if (!element || !element.animate) {

      return;

    }

    /* CANCEL PREVIOUS ANIMATION */

    element.nm34Animation?.cancel();

    const animation = element.animate(

      [

        {

          opacity: 0.35,

          transform:

            "translate3d(0," +

            distance +

            "px,0)"

        },

        {

          opacity: 1,

          transform:

            "translate3d(0,0,0)"

        }

      ],

      {

        duration,

        delay,

        easing:

          "cubic-bezier(.22,.8,.25,1)",

        fill: "backwards"

      }

    );

    element.nm34Animation = animation;

    animation.onfinish = () => {

      if (

        element.nm34Animation === animation

      ) {

        element.nm34Animation = null;

      }

    };

  }

  /* ======================================
     HOME PAGE
  ====================================== */

  if (page === "all") {

    const heading = workspace.querySelector(

      ".desk-top"

    );

    const hero = workspace.querySelector(

      "#spOverviewHero"

    );

    const content = workspace.querySelector(

      "#dashContent"

    );

    animateElement(

      heading,

      7,

      210,

      0

    );

    animateElement(

      hero,

      10,

      250,

      25

    );

    animateElement(

      content,

      10,

      260,

      45

    );

    return;

  }

  /* ======================================
     WORKING PREDICTOR
  ====================================== */

  if (

    page === "predictor" ||

    page === "ai-predictor"

  ) {

    const predictor = document.getElementById(

      "qbStudent"

    );

    animateElement(

      predictor,

      mobile ? 8 : 12,

      mobile ? 210 : 260,

      0

    );

    return;

  }

  /* ======================================
     MCQ AND FLASHCARDS
  ====================================== */

  if (

    page === "ai-mcq" ||

    page === "ai-flashcards"

  ) {

    const screen = document.getElementById(

      "nm34BlankPage"

    );

    animateElement(

      screen,

      mobile ? 8 : 12,

      mobile ? 210 : 260,

      0

    );

    return;

  }

  /* ======================================
     REVISION
  ====================================== */

  if (page === "bookmarks") {

    const heading = workspace.querySelector(

      ".nmRevisionHeading"

    );

    animateElement(

      heading,

      8,

      220,

      0

    );

  }

}

/* ==========================================
   HEADER LOGO CLICK TO HOME
========================================== */

document.addEventListener(

  "click",

  event => {

    const logo = event.target.closest(

      "header.nm-header > a.logo"

    );

    if (!logo) return;

    if (!workspace || workspace.hidden) return;

    event.preventDefault();

    event.stopImmediatePropagation();

    visit("all");

  },

  true

);


/* ==========================================
   INITIALISE NAVIGATION
========================================== */

if (navigation) {

  const navigationObserver =

    new MutationObserver(

      installBookmarks

    );

  navigationObserver.observe(

    navigation,

    {

      childList: true

    }

  );

  installBookmarks();

}

nm34InstallBottomBar();

nm34UpdateNavigation(currentRoute());

// =====================================================
// 05. OPEN QUESTIONS PREDICTOR
// =====================================================

document.addEventListener(

  "click",

  event => {

    const opener = event.target.closest(

      "#openAIPredictor"

    );

    if (!opener) return;

    event.preventDefault();

    event.stopImmediatePropagation();

    visit("predictor");

  },

  true

);


// =====================================================
// 06. CLEANUP PREVIOUS SCREEN
// =====================================================

function closeScreen() {

  epoch++;

  if (activeDialog) {

    activeDialog.onclose = null;

    activeDialog.close();

    activeDialog.remove();

    activeDialog = null;

  }


  document

    .querySelectorAll(".qbZoom")

    .forEach(element => {

      element.closest("dialog")?.close();

    });


  root?.remove();

  root = null;


  workspace?.classList.remove(

    "qbOpen",

    "qbLibrary"

  );


  $("npLibrary")?.removeAttribute(

    "aria-current"

  );

}


// =====================================================
// 07. ACCOUNT BASED SESSION
// =====================================================
/* ==========================================
   NOTESMATE 3.5
   REVISION SESSION CACHE
========================================== */

function nm35ClearRevision(session) {

  if (!session) return;

  session.nm35RevisionVersion =

    (session.nm35RevisionVersion || 0) + 1;

  session.nm35RevisionCache = null;

  session.nm35RevisionPromise = null;

}


/* ==========================================
   FETCH ALL AVAILABLE REVISION PAGES
========================================== */

async function nm35FetchRevisionPages(

  session,

  action,

  legacy,

  version

) {

  const result = [];

  const seenCursors = new Set();

  let after = "";

  while (true) {

    if (

      session !== activeSession ||

      session.user !== auth.currentUser ||

      session.nm35RevisionVersion !== version

    ) {

      throw new Error("Session changed.");

    }

    const response = await session.request(

      action,

      {

        after

      }

    );

    const items = Array.isArray(response.items)

      ? response.items

      : [];

    items.forEach(item => {

      result.push({

        ...item,

        nm35Legacy: legacy

      });

    });

    if (!response.more) break;

    const cursor =

      response.after ||

      items.at(-1)?.id;

    if (

      !cursor ||

      seenCursors.has(cursor)

    ) {

      throw new Error(

        "Unable to retrieve all saved questions."

      );

    }

    seenCursors.add(cursor);

    after = cursor;

  }

  return result;

}


/* ==========================================
   PRELOAD REVISION
========================================== */

function nm35PreloadRevision(session) {

  if (!session) {

    return Promise.resolve([]);

  }

  /* RETURN EXISTING CACHE */

  if (Array.isArray(session.nm35RevisionCache)) {

    return Promise.resolve(

      session.nm35RevisionCache

    );

  }

  /* PREVENT DUPLICATE REQUESTS */

  if (session.nm35RevisionPromise) {

    return session.nm35RevisionPromise;

  }

  const version =

    session.nm35RevisionVersion || 0;

  session.nm35RevisionVersion = version;

  const request = (async () => {

    const current = await nm35FetchRevisionPages(

      session,

      "bookmarks",

      false,

      version

    );

    const previous = await nm35FetchRevisionPages(

      session,

      "legacy",

      true,

      version

    );

    if (

      session !== activeSession ||

      session.user !== auth.currentUser ||

      session.nm35RevisionVersion !== version

    ) {

      throw new Error("Session changed.");

    }

    const combined = [

      ...current,

      ...previous

    ];

    /* PREVENT DUPLICATES */

    const uniqueItems = new Map();

    combined.forEach(item => {

      const key =

        (item.nm35Legacy ? "old:" : "new:") +

        item.id;

      uniqueItems.set(key, item);

    });

    session.nm35RevisionCache = [

      ...uniqueItems.values()

    ];

    return session.nm35RevisionCache;

  })();

  session.nm35RevisionPromise = request;

  const finish = () => {

    if (

      session.nm35RevisionPromise === request

    ) {

      session.nm35RevisionPromise = null;

    }

  };

  request.then(finish, finish);

  return request;

}


/* ==========================================
   REFRESH AFTER SAVING A QUESTION
========================================== */

function nm35RefreshRevision(session) {

  if (!session) return;

  nm35ClearRevision(session);

  nm35PreloadRevision(session)

    .catch(() => { });

}


/* ==========================================
   REMOVE ITEM FROM MEMORY
========================================== */

function nm35RemoveCachedQuestion(

  session,

  id,

  legacy

) {

  if (!Array.isArray(session.nm35RevisionCache)) {

    return;

  }

  session.nm35RevisionCache =

    session.nm35RevisionCache.filter(item => {

      return !(

        item.id === id &&

        item.nm35Legacy === legacy

      );

    });

}
function getSession() {

  if (!auth.currentUser) return null;

  if (

    activeSession?.user === auth.currentUser

  ) {

    return activeSession;

  }

  const user = auth.currentUser;

  const session = {

    user,

    request: api({

      auth,

      appCheck

    }),

    key: "qb5:" + user.uid,

    busy: false,

    catalog: null,

    draft: null,

    last: null,

    pending: null,

    filter: null,

    focusRequest: false

  };


  activeSession = session;


  try {

    session.draft = JSON.parse(

      sessionStorage.getItem(

        session.key

      ) || "null"

    );

  } catch {

    session.draft = null;

  }


  return session;

}


// =====================================================
// 08. REMEMBER CURRENT QUESTION SET
// =====================================================

function remember(session, draft) {

  session.draft = draft;

  try {

    sessionStorage.setItem(

      session.key,

      JSON.stringify(draft)

    );

  } catch {

    // Continue without browser storage

  }

}


// =====================================================
// 09. BACKGROUND CONNECTION AFTER LOGIN
// =====================================================

onAuthStateChanged(

  auth,

  user => {

    if (!user) {

      closeScreen();

      if (activeSession) {

        try {

          sessionStorage.removeItem(

            activeSession.key

          );

        } catch {

          // Browser storage unavailable

        }

      }

      activeSession = null;

      return;

    }


    const session = getSession();

    if (!session) return;


    if (!session.catalog) {

      session.catalog = session

        .request("catalog")

        .catch(() => null);

    }

  }

);


// =====================================================
// 10. ROUTE LISTENER
// =====================================================

/* ==========================================
   NOTESMATE 3.4 ROUTE LISTENER
========================================== */

/* ==========================================
   NOTESMATE 3.5
   UNIFIED NAVIGATION
========================================== */

function nm34HandleRoute(page) {

  /* REDIRECT OLD PREDICTOR ROUTE */

  if (page === "ai-predictor") {

    history.replaceState(

      {

        nmPage: "predictor"

      },

      "",

      "#dashboard/predictor"

    );

    page = "predictor";

  }

  /* CLEAR REVISION CACHE ON LOGOUT */

  if (page === "logout") {

    if (activeSession) {

      nm35ClearRevision(activeSession);

    }

    nm35CloseConfirmation();

  }

  /* BACKGROUND REVISION PRELOAD */

  if (

    page !== "logout" &&

    auth.currentUser

  ) {

    const session = getSession();

    if (session) {

      nm35PreloadRevision(session)
        .catch(() => { });

    }

  }

  /* RENDER CURRENT PAGE */

  nm35CloseConfirmation();

  render(page);

  nm34RenderBlankPage(page);

  nm34UpdateNavigation(page);

  if (page === "logout") return;

  nm34AnimatePage(page);

}

window.addEventListener(

  "nm:route",

  event => {

    nm34HandleRoute(event.detail);

  }

);

if (workspace && !workspace.hidden) {

  nm34HandleRoute(currentRoute());

}


// =====================================================
// 11. MAIN PREDICTOR SCREEN
// =====================================================

function render(page) {

  closeScreen();

  if (!workspace || !hero) return;

  if (

    ![

      "predictor",

      "bookmarks",

      "paper"

    ].includes(page)

  ) {

    return;

  }


  const session = getSession();

  if (!session) return;


  const revision = epoch;


  function live() {

    return (

      revision === epoch &&

      session === activeSession &&

      session.user === auth.currentUser

    );

  }


  root = el(

    hero,

    "section",

    "",

    "qb"

  );

  root.id = "qbStudent";


  workspace.classList.add(

    "qbOpen"

  );


  // =====================================================
  // 12. TOP NAVIGATION BAR
  // =====================================================
  // =====================================================
  // 12. TOP NAVIGATION BAR
  // =====================================================

  const bar = el(

    root,

    "div",

    "",

    "qbRow"

  );

  const saved = page === "bookmarks";

  /* BACK BUTTON */

  btn(

    bar,

    saved ? "← Back" : "← NotesMate AI",

    () => visit("all")

  );

  /* REVISION PAGE */

  if (saved) {

    workspace.classList.add("qbLibrary");

    navigation
      ?.querySelectorAll("[data-section]")
      .forEach(button => {

        button.classList.remove("active");

        button.removeAttribute("aria-current");

      });

    $("npLibrary")?.setAttribute(

      "aria-current",

      "page"

    );

  } else {

    btn(

      bar,

      "Revision",

      () => visit("bookmarks")

    );

  }

  /* SCROLL TO TOP */


  /* OPEN REVISION LIBRARY */

  if (saved) {

    return library(

      root,

      session,

      live

    );

  }

  // =====================================================
  // 13. PREDICTOR HEADER
  // =====================================================

  const card = el(

    root,

    "section",

    "",

    "qbCard"

  );


  const header = el(

    card,

    "div",

    "",

    "qbRow"

  );


  el(

    header,

    "small",

    "✦ NOTESMATE AI / EXAM PREP"

  );


  const quota = el(

    header,

    "strong",

    "",

    "qbBadge"

  );

  quota.hidden = true;


  el(

    card,

    "h2",

    "AI Questions Predictor"

  );


  const info = el(

    card,

    "p",

    "",

    "qbHint"

  );


  // =====================================================
  // 14. ACADEMIC SELECTION FORM
  // =====================================================

  const form = el(

    card,

    "form"

  );


  const grid = el(

    form,

    "div",

    "",

    "qbGrid"

  );


  const subject = field(

    grid,

    "Subject",

    "select",

    [],

    "Choose subject"

  );


  const unit = field(

    grid,

    "Unit",

    "select",

    [],

    "Choose unit"

  );


  const topic = field(

    form,

    "Topic",

    "select",

    [],

    "Choose topic"

  );


  subject.disabled = true;

  unit.disabled = true;

  topic.disabled = true;


  for (const input of [

    subject,

    unit,

    topic

  ]) {

    input.required = true;

  }


  // =====================================================
  // 15. MARKS AND QUESTION COUNT
  // =====================================================

  const settings = el(

    form,

    "div",

    "",

    "qbGrid"

  );


  const marks = field(

    settings,

    "Marks per question",

    "select",

    [

      ["all", "Mixed Marks"],

      ["2", "2 Marks"],

      ["5", "5 Marks"],

      ["10", "10 Marks"]

    ]

  );


  const count = field(

    settings,

    "Number of questions",

    "select",

    [

      ["1", "1 Question"],

      ["2", "2 Questions"],

      ["5", "5 Questions"],

      ["10", "10 Questions"]

    ]

  );


  // =====================================================
  // 16. ANSWER MODE
  // =====================================================

  const mode = field(

    form,

    "Choose question format",

    "select",

    [

      [

        "answer",

        "Question with Answer"

      ],

      [

        "question",

        "Question Only"

      ]

    ]

  );


  const generate = el(

    form,

    "button",

    "✦ Predict Questions",

    "primary"

  );

  generate.type = "submit";

  generate.disabled = true;


  const notice = el(

    card,

    "p",

    "",

    "qbHint"

  );

  notice.setAttribute(

    "role",

    "status"

  );


  const refresh = btn(

    card,

    "Refresh topics & limits",

    () => {

      if (session.busy) return;

      session.catalog = null;

      session.last = null;

      render("predictor");

    }

  );


  // =====================================================
  // 17. TOPIC MASTERED SECTION
  // =====================================================

  const finished = el(

    root,

    "section",

    "",

    "qbCard mastered"

  );

  finished.hidden = true;


  // =====================================================
  // 18. STUDENT CONTENT REQUEST FORM
  // =====================================================

  const box = el(

    root,

    "section",

    "",

    "qbCard"

  );

  box.id = "qbRequest";


  el(

    box,

    "small",

    "CONTENT REQUEST"

  );


  el(

    box,

    "h3",

    "Need more questions?"

  );


  el(

    box,

    "p",

    "Request a missing topic or ask for additional exam practice questions.",

    "qbHint"

  );


  const requestForm = el(

    box,

    "form"

  );


  const topicName = field(

    requestForm,

    "Topic name",

    "input",

    null,

    "Enter the topic you need"

  );

  topicName.required = true;

  topicName.maxLength = 150;


  const message = field(

    requestForm,

    "Message",

    "textarea",

    null,

    "Mention your subject, unit and the questions you need."

  );

  message.required = true;

  message.maxLength = 800;


  const sendButton = el(

    requestForm,

    "button",

    "Send Request",

    "primary"

  );

  sendButton.type = "submit";


  const requestStatus = el(

    requestForm,

    "p",

    "",

    "qbHint"

  );

  requestStatus.setAttribute(

    "role",

    "status"

  );


  // =====================================================
  // 19. SEND REQUEST TO ADMIN
  // =====================================================

  requestForm.onsubmit = async event => {

    event.preventDefault();

    if (sendButton.disabled) return;


    if (

      !topicName.value.trim() ||

      !message.value.trim()

    ) {

      requestStatus.textContent =

        "Enter the topic and your message.";

      return;

    }


    sendButton.disabled = true;

    sendButton.textContent = "Sending…";

    requestStatus.textContent = "";


    try {

      await session.request(

        "request",

        {

          topic: topicName.value.trim(),

          subject: subject.value,

          unit: unit.value,

          message: message.value.trim()

        }

      );


      if (!live()) return;


      requestStatus.textContent =

        "✓ Your request has been sent to NotesMate.";

      message.value = "";

    } catch (error) {

      if (live()) {

        requestStatus.textContent = error.message;

      }

    } finally {

      sendButton.disabled = false;

      sendButton.textContent = "Send Request";

    }

  };


  // =====================================================
  // 20. CURRENT TOPIC AND CATALOG
  // =====================================================

  let catalog = null;

  let version = 0;

  let mastered = false;


  function selectedTopic() {

    return catalog?.topics.find(

      item => item.tid === topic.value

    );

  }


  function updateButton() {

    generate.disabled =

      !selectedTopic() ||

      !catalog?.usage.remaining ||

      session.busy ||

      mastered;


    refresh.disabled = session.busy;


    if (session.busy) {

      generate.textContent =

        "Preparing questions…";

    } else if (mastered) {

      generate.textContent =

        "✓ Topic Mastered";

    } else if (

      catalog &&

      !catalog.usage.remaining

    ) {

      generate.textContent =

        "Daily Limit Reached";

    } else {

      generate.textContent =

        "✦ Predict Questions";

    }

  }


  // =====================================================
  // 21. TOPIC PROGRESS CHECK
  // =====================================================

  function change() {

    const current = ++version;

    mastered = false;

    finished.hidden = true;

    notice.textContent = "";

    const meta = selectedTopic();


    if (meta) {

      topicName.value = meta.topic;

    }


    updateButton();


    if (

      meta &&

      page !== "paper" &&

      !session.busy

    ) {

      session.request(

        "progress",

        {

          tid: meta.tid,

          count: 1,

          mode: "question",

          marks: marks.value,

          rid: uuid()

        }

      )

        .then(response => {

          if (

            live() &&

            version === current &&

            !session.busy &&

            response.progress

          ) {

            result(

              response,

              meta

            );

          }

        })

        .catch(() => {

          // Student can still submit a request

        });

    }

  }


  // =====================================================
  // 22. SUBJECT WISE UNIT FILTER
  // =====================================================

  function loadUnits() {

    if (!catalog) return;


    const available = catalog.topics

      .filter(

        item =>

          item.subject === subject.value

      )

      .map(

        item => item.unit

      );


    options(

      unit,

      unique(available),

      "Choose unit"

    );


    unit.disabled =

      !subject.value ||

      session.busy;


    loadTopics();

  }


  // =====================================================
  // 23. UNIT WISE TOPIC FILTER
  // =====================================================

  function loadTopics() {

    if (!catalog) return;


    const available = catalog.topics

      .filter(

        item =>

          item.subject === subject.value &&

          item.unit === unit.value

      )

      .sort(

        (a, b) =>

          a.topic.localeCompare(b.topic)

      )

      .map(

        item => [

          item.tid,

          item.topic

        ]

      );


    options(

      topic,

      available,

      "Choose topic"

    );


    topic.disabled =

      !unit.value ||

      session.busy;


    change();

  }


  // =====================================================
  // 24. SELECTION EVENTS
  // =====================================================

  subject.onchange = () => {

    unit.value = "";

    topic.value = "";

    loadUnits();

  };


  unit.onchange = () => {

    topic.value = "";

    loadTopics();

  };


  topic.onchange = change;

  marks.onchange = change;


  // =====================================================
  // 25. MEMBERSHIP USAGE DISPLAY
  // =====================================================

  function display(usage) {

    if (!catalog || !usage) return;


    catalog.usage = usage;

    quota.hidden = false;


    quota.textContent =

      usage.plan.toUpperCase() +

      " · " +

      usage.remaining +

      "/" +

      usage.limit +

      " left";


    // Premium answer restriction

    mode.options[0].disabled =

      !usage.answers;


    if (!usage.answers) {

      mode.value = "question";

      mode.options[0].text =

        "🔒 Question with Answer · Premium";

    } else {

      mode.options[0].text =

        "Question with Answer";

    }


    info.textContent =

      catalog.course +

      " · Semester " +

      catalog.sem +

      " · Resets at 5:30 AM IST";


    updateButton();

  }


  // =====================================================
  // 26. TOPIC MASTERED ACTIONS
  // =====================================================

  function masteryActions(

    parent,

    meta,

    popup = null

  ) {

    const row = el(

      parent,

      "div",

      "",

      "qbActions"

    );


    btn(

      row,

      "Revise Saved Questions",

      () => {

        session.filter = meta;

        visit("bookmarks");

      }

    );


    btn(

      row,

      "Request More Questions From This Topic",

      () => {

        if (popup) {

          session.focusRequest = true;

          popup.close();

          return;

        }


        topicName.value = meta.topic;


        box.scrollIntoView({

          block: "center"

        });


        message.focus({

          preventScroll: true

        });

      },

      "primary"

    );

  }


  // =====================================================
  // 27. QUESTION PAPER RESULT
  // =====================================================

  function result(response, meta) {

    mastered = response.mastered === true;

    display(response.usage);


    // =====================================================
    // CLEAN QUESTION GENERATION INTERFACE
    // =====================================================

    if (

      response.progress ||

      response.items.length ||

      mastered

    ) {

      notice.textContent = "";

    } else if (!response.usage.remaining) {

      notice.textContent =

        "Daily limit reached. Resets at 5:30 AM IST.";

    } else {

      notice.textContent =

        "Try Mixed Marks.";

    }


    // =====================================================
    // 28. SHOW TOPIC MASTERED CARD
    // =====================================================

    finished.replaceChildren();

    finished.hidden = !mastered;


    if (mastered) {

      el(

        finished,

        "small",

        "ALL AVAILABLE QUESTIONS COMPLETED"

      );


      el(

        finished,

        "h3",

        "Topic Mastered"

      );


      el(

        finished,

        "p",

        meta.topic

      );


      el(

        finished,

        "p",

        "You have completed all currently available questions from this topic.",

        "qbHint"

      );


      masteryActions(

        finished,

        meta

      );

    }


    // =====================================================
    // 29. PDF STYLE POPUP READER
    // =====================================================

    if (

      response.items.length &&

      currentRoute() === "paper"

    ) {

      const dialog = modal(

        meta.topic +

        " · " +

        response.items.length +

        " Questions",

        () => {

          if (!live()) return;


          activeDialog = null;


          if (

            history.state?.nmFrom ===

            "#dashboard/predictor"

          ) {

            history.back();

          } else {

            history.replaceState(

              {},

              "",

              "#dashboard/predictor"

            );

            render("predictor");

          }

        }

      );


      activeDialog = dialog;


      el(

        dialog,

        "p",

        session.draft?.mode === "answer"

          ? "Tap a question to reveal its answer."

          : "Save questions for future revision.",

        "qbHint"

      );


      response.items.forEach(

        (item, index) => {

          const {

            actions,

            msg

          } = question(

            dialog,

            {

              ...item,

              subject: meta.subject,

              unit: meta.unit,

              topic: meta.topic

            },

            index,

            figure => session.request(

              "picture",

              {

                id: item.id,

                figure

              }

            )

          );


          // =====================================================
          // 30. SAVE INDIVIDUAL QUESTION
          // =====================================================

          const saveButton = btn(

            actions,

            "	♡ Save to Revision",

            async () => {

              saveButton.disabled = true;

              saveButton.textContent =

                "Saving…";


              try {

                await session.request(

                  "bookmark",

                  {

                    id: item.id

                  }

                );


                saveButton.textContent =

                  "✓ Saved";
                /* Refresh Revision after successful save */

                nm35RefreshRevision(session);


                msg.textContent =

                  "Saved to Revision.";

              } catch (error) {

                msg.textContent = error.message;

                saveButton.textContent =

                  "♡ Bookmark";

                saveButton.disabled = false;

              }

            }

          );

        }

      );


      // =====================================================
      // 31. POPUP TOPIC MASTERED MESSAGE
      // =====================================================

      if (mastered) {

        const complete = el(

          dialog,

          "section",

          "",

          "qbCard mastered"

        );


        el(

          complete,

          "h3",

          "Topic Mastered"

        );


        el(

          complete,

          "p",

          "You have viewed all available questions from this topic."

        );


        masteryActions(

          complete,

          meta,

          dialog

        );

      }

    }

  }


  // =====================================================
  // 32. REQUEST QUESTIONS FROM BACKEND
  // =====================================================

  async function issue(

    body,

    restore = false

  ) {

    const meta = selectedTopic();


    if (

      !meta ||

      session.busy

    ) {

      return;

    }


    version++;

    session.busy = true;

    notice.textContent = "";

    updateButton();


    for (const input of form.querySelectorAll(

      "select"

    )) {

      input.disabled = true;

    }


    try {

      const response = await session.request(

        "draw",

        {

          ...body,

          restore

        }

      );


      if (session !== activeSession) return;


      session.last = {

        body,

        res: response

      };


      catalog.usage = response.usage;


      if (!live()) return;


      session.catalog = Promise.resolve(

        catalog

      );


      if (

        response.items.length &&

        !restore

      ) {

        visit("paper");

        return;

      }


      result(

        response,

        meta

      );

    } catch (error) {

      if (live()) {

        notice.textContent = error.message;


        // Reuse request ID during retry

        if (!restore) {

          session.pending = body;

        }

      }

    } finally {

      session.busy = false;


      if (live()) {

        subject.disabled = false;

        unit.disabled = !subject.value;

        topic.disabled = !unit.value;

        count.disabled = false;

        marks.disabled = false;

        mode.disabled = false;


        display(catalog.usage);

      } else if (

        activeSession === session &&

        root?.isConnected &&

        currentRoute() === "predictor"

      ) {

        render("predictor");

      }

    }

  }


  // =====================================================
  // 33. GENERATE BUTTON SUBMISSION
  // =====================================================

  form.onsubmit = event => {

    event.preventDefault();


    if (

      generate.disabled ||

      session.busy

    ) {

      return;

    }


    if (

      !subject.value ||

      !unit.value ||

      !topic.value

    ) {

      notice.textContent =

        "Please select subject, unit and topic.";

      return;

    }


    const fields = {

      tid: topic.value,

      count: Number(count.value),

      marks: marks.value,

      mode: mode.value

    };


    const body = {

      ...fields,

      rid: uuid()

    };


    if (

      session.pending &&

      Object.keys(fields).every(

        key =>

          fields[key] === session.pending[key]

      )

    ) {

      body.rid = session.pending.rid;

    }


    session.pending = null;


    remember(

      session,

      body

    );


    issue(body);

  };


  // =====================================================
  // 34. LOAD AVAILABLE QUESTION BANK
  // =====================================================

  (async () => {

    try {

      const preload = session.catalog;

      session.catalog = null;


      catalog =

        (preload && await preload) ||

        await session.request("catalog");


      if (!live()) return;


      if (!catalog.topics.length) {

        notice.textContent =

          "No published questions are available for your course yet. You can request a topic below.";

      }


      options(

        subject,

        unique(

          catalog.topics.map(

            item => item.subject

          )

        ),

        "Choose subject"

      );


      subject.disabled =

        !catalog.topics.length;


      // =====================================================
      // 35. RESTORE PREVIOUS SELECTION
      // =====================================================

      const draft = session.draft;


      const meta = catalog.topics.find(

        item => item.tid === draft?.tid

      );


      if (meta) {

        subject.value = meta.subject;

        loadUnits();


        unit.value = meta.unit;

        loadTopics();


        topic.value = meta.tid;

        marks.value = draft.marks;

        mode.value = draft.mode;

        count.value = String(draft.count);


        change();

      }


      display(catalog.usage);


      // =====================================================
      // 36. AUTOMATIC REQUEST BOX SCROLL
      // =====================================================

      if (

        session.focusRequest &&

        page === "predictor"

      ) {

        session.focusRequest = false;


        if (meta) {

          topicName.value = meta.topic;

        }


        box.scrollIntoView({

          block: "center"

        });


        message.focus({

          preventScroll: true

        });

      }


      // =====================================================
      // 37. RESTORE QUESTION PAPER AFTER REFRESH
      // =====================================================

      if (

        meta &&

        page === "paper" &&

        session.last?.body.rid === draft.rid &&

        session.last.body.mode === mode.value

      ) {

        result(

          {

            ...session.last.res,

            usage: catalog.usage

          },

          meta

        );

      } else if (

        meta &&

        page === "paper"

      ) {

        await issue(

          draft,

          true

        );

      } else if (

        !meta &&

        page === "paper"

      ) {

        history.replaceState(

          {},

          "",

          "#dashboard/predictor"

        );

        notice.textContent =

          "Select a topic to prepare a question set.";

      }

    } catch (error) {

      if (!live()) return;


      notice.textContent =

        error.message ||

        "Unable to load topics. Please refresh.";

    }

  })();

}


// =====================================================
// 38. STUDENT BOOKMARK LIBRARY
// =====================================================

/* =====================================================
   NOTESMATE 3.3
   MY REVISION BOX
===================================================== */
/* ==========================================
   NOTESMATE 3.5
   CUSTOM CONFIRMATION POPUP
========================================== */

function nm35CloseConfirmation() {

  const dialog = document.getElementById(

    "nm35ConfirmDialog"

  );

  if (dialog?.open) {

    dialog.close("cancel");

  }

}


function nm35ConfirmRemoval() {

  return new Promise(resolve => {

    nm35CloseConfirmation();

    const dialog = document.createElement(

      "dialog"

    );

    dialog.id = "nm35ConfirmDialog";

    dialog.dataset.spTheme =

      workspace?.dataset.spTheme || "dark";

    dialog.setAttribute(

      "aria-labelledby",

      "nm35ConfirmTitle"

    );

    dialog.setAttribute(

      "aria-describedby",

      "nm35ConfirmDescription"

    );

    dialog.innerHTML = `

            <div class="nm35ConfirmBody">

                <div class="nm35DeleteIcon">

                    <svg

                        viewBox="0 0 24 24"

                        fill="none"

                        stroke="currentColor"

                        stroke-width="1.8"

                        stroke-linecap="round"

                        stroke-linejoin="round"

                        aria-hidden="true"

                    >

                        <path d="M3 6h18"/>

                        <path d="M9 6V4h6v2"/>

                        <path d="M5 6l1 14h12l1-14"/>

                        <path d="M10 10v6M14 10v6"/>

                    </svg>

                </div>

                <h3 id="nm35ConfirmTitle">

                    Remove from Revision?

                </h3>

                <p id="nm35ConfirmDescription">

                    This question will be removed
                    from your Revision Box.

                </p>

                <div class="nm35ConfirmActions">

                    <button

                        type="button"

                        class="nm35CancelBtn"

                        autofocus

                    >

                        Keep it

                    </button>

                    <button

                        type="button"

                        class="nm35DeleteBtn"

                    >

                        Remove

                    </button>

                </div>

            </div>

        `;

    document.body.append(dialog);

    const cancel = dialog.querySelector(

      ".nm35CancelBtn"

    );

    const remove = dialog.querySelector(

      ".nm35DeleteBtn"

    );

    let closing = false;

    function finish(value) {

      if (closing) return;

      closing = true;

      cancel.disabled = true;

      remove.disabled = true;

      dialog.classList.add("nm35Closing");

      const reduced = window.matchMedia(

        "(prefers-reduced-motion: reduce)"

      ).matches;

      setTimeout(() => {

        if (dialog.open) {

          dialog.close(value);

        }

      }, reduced ? 0 : 160);

    }

    cancel.addEventListener("click", () => {

      finish("cancel");

    });

    remove.addEventListener("click", () => {

      finish("remove");

    });

    /* ESCAPE BUTTON */

    dialog.addEventListener("cancel", event => {

      event.preventDefault();

      finish("cancel");

    });

    /* CLICK OUTSIDE */

    dialog.addEventListener("click", event => {

      if (event.target === dialog) {

        finish("cancel");

      }

    });

    dialog.addEventListener("close", () => {

      const confirmed =

        dialog.returnValue === "remove";

      dialog.remove();

      resolve(confirmed);

    }, {

      once: true

    });

    dialog.showModal();

  });

}
/* ==========================================
   NOTESMATE 3.5
   INSTANT REVISION BOX
========================================== */

async function library(

  container,

  session,

  live

) {

  const filter = session.filter;

  session.filter = null;

  el(

    container,

    "h2",

    "My Revision Box",

    "nmRevisionHeading"

  );

  if (filter) {

    el(

      container,

      "p",

      filter.topic,

      "qbHint"

    );

    btn(

      container,

      "View all saved questions",

      () => render("bookmarks")

    );

  }

  const list = el(

    container,

    "div",

    "",

    "nmRevisionList"

  );

  const note = el(

    container,

    "p",

    "",

    "qbHint"

  );

  note.setAttribute("role", "status");

  /* ======================================
     GET SESSION CACHE
  ====================================== */

  let savedQuestions;

  try {

    savedQuestions = await nm35PreloadRevision(

      session

    );

    if (!live()) return;

  } catch (error) {

    if (!live()) return;

    note.textContent =

      "Couldn't open your Revision Box.";

    btn(

      container,

      "Try Again",

      () => render("bookmarks")

    );

    return;

  }

  /* TOPIC FILTER */

  const questions = filter

    ? savedQuestions.filter(item => {

      return (

        item.tid

          ? item.tid === filter.tid

          : item.topic === filter.topic &&

          item.subject === filter.subject

      );

    })

    : savedQuestions;

  /* EMPTY STATE */

  if (!questions.length) {

    note.textContent =

      "Your Revision Box is empty.";

    return;

  }

  /* ======================================
     CREATE QUESTION CARDS
  ====================================== */

  const fragment = document.createDocumentFragment();

  questions.forEach((item, index) => {

    const old = item.nm35Legacy;

    const model = old

      ? {

        ...item,

        answer: Array.isArray(item.points)

          ? item.points.map(

            (point, i) =>

              (i + 1) +

              ". " +

              (

                Array.isArray(point)

                  ? point.join(" ")

                  : String(point)

              )

          ).join("\n")

          : item.answer || "",

        diagrams: []

      }

      : item;

    /* CREATE TILE */

    const tile = btn(

      fragment,

      "",

      () => {

        if (!live() || activeDialog) return;

        const dialog = modal(

          "My Revision Box",

          () => {

            if (activeDialog === dialog) {

              activeDialog = null;

            }

          }

        );

        activeDialog = dialog;

        dialog.classList.add("nmReview");

        const {

          actions,

          msg,

          page

        } = question(

          dialog,

          model,

          Array.from(list.children)
            .indexOf(tile),

          figure => session.request(

            "picture",

            {

              id: item.id,

              figure

            }

          ),

          true

        );

        if (!model.answer) {

          el(

            page,

            "p",

            "No answer was included with this saved question.",

            "qbHint"

          );

        }

        /* ==========================
           REMOVE FROM REVISION
        ========================== */

        const remove = btn(

          actions,

          "Remove from Revision",

          async () => {

            const confirmed =

              await nm35ConfirmRemoval();

            if (

              !confirmed ||

              !live() ||

              !dialog.open

            ) {

              return;

            }

            remove.disabled = true;

            remove.textContent =

              "Removing...";

            try {

              await session.request(

                old

                  ? "legacyRemove"

                  : "remove",

                {

                  id: item.id

                }

              );

              /* UPDATE MEMORY CACHE */

              nm35RemoveCachedQuestion(

                session,

                item.id,

                old

              );

              if (!live()) return;

              if (dialog.open) {

                dialog.close();

              }

              /* REMOVE ANIMATION */

              tile.classList.add(

                "nm35Removing"

              );

              tile.disabled = true;

              setTimeout(() => {

                tile.remove();

                list.querySelectorAll(

                  ".nmIndex"

                ).forEach((number, i) => {

                  number.textContent =

                    String(i + 1)

                      .padStart(2, "0");

                });

                if (!list.children.length) {

                  note.textContent =

                    "Your Revision Box is empty.";

                }

              }, 220);

            } catch (error) {

              msg.textContent = error.message;

              remove.disabled = false;

              remove.textContent =

                "Remove from Revision";

            }

          },

          "nmRemoveRevision"

        );

      },

      "nmRevisionTile nm35RevisionEntry"

    );

    /* STAGGERED ANIMATION DELAY */

    tile.style.setProperty(

      "--nm35-delay",

      Math.min(index * 60, 420) + "ms"

    );

    /* QUESTION NUMBER */

    el(

      tile,

      "span",

      String(index + 1).padStart(2, "0"),

      "nmIndex"

    );

    /* SUBJECT AND TOPIC */

    const copy = el(

      tile,

      "span",

      "",

      "nmCopy"

    );

    el(

      copy,

      "small",

      model.subject || "Saved Question",

      "nmSubject"

    );

    el(

      copy,

      "strong",

      model.topic ||

      model.question ||

      "Review Question",

      "nmTopic"

    );

    /* MARKS */

    const marks = el(

      tile,

      "span",

      model.marks

        ? model.marks + " Marks"

        : "Marks N/A",

      "nmScore"

    );

    marks.dataset.marks =

      String(model.marks || "");

    /* ARROW */

    el(

      tile,

      "span",

      "›",

      "nmArrow"

    ).setAttribute(

      "aria-hidden",

      "true"

    );

  });

  /* INSERT ALL QUESTIONS TOGETHER */

  list.append(fragment);

}