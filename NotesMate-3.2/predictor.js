import { equations } from "./study.js?v=64";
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

} from "./bank-ui.js?v=43-recovery1";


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

    id: "ai-notes",
    title: "AI Notes Generator",
    short: "Notes",
    icon: `<rect x="3" y="3" width="15" height="18" rx="3"/><path d="M7 8h5M7 12h3M11 18l1-4 8-8 2 2-8 8z"/>`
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

  /* ALL FIVE NAVIGATION ITEMS */

  nmNavigationItems.forEach(item => {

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

    "ai-notes"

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

  section.innerHTML = '<div class="nm34FutureContent"></div>';

  desk.append(section);
  if (page === "ai-notes") {
    const host = section.querySelector(".nm34FutureContent");
    const session = getSession();
    const live = () => !!session && session === activeSession && session.user === auth.currentUser;
    const loader = document.createElement("div");
    loader.className = "nm79Loading";
    loader.setAttribute("role", "status");
    loader.innerHTML = '<b aria-hidden="true">N.</b><strong>NotesMate AI</strong><span>Loading notes and daily usage…</span>';
    host.before(loader);
    host.hidden = true;
    host.setAttribute("aria-busy", "true");
    const ready = () => {
      loader.remove();
      host.hidden = false;
      host.removeAttribute("aria-busy");
    };
    import("./notes-generator.js?v=80").then(({ mountNotes }) => {
      if (!host.isConnected) return;
      if (!live()) throw new Error("Session unavailable");
      return mountNotes(host, session, live);
    }).catch(() => { host.textContent = "Notes could not load. Refresh the page."; }).finally(ready);
  }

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

    page === "ai-notes"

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

      nm72Connect("logout");

      return;

    }


    const session = getSession();

    if (!session) return;

    /* INITIALISE MCQ AFTER LOGIN */

    if (

      workspace &&

      !workspace.hidden &&

      typeof nm72Connect === "function"

    ) {

      nm72Connect(currentRoute());

    }
    /* PRELOAD AI USAGE */

    if (!session.nm41Usage) {

      session.request("examUsage")

        .then(response => {

          if (session === activeSession) {

            session.nm41Usage = response.usage;

          }

        })

        .catch(() => { });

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
/* ==========================================
   NOTESMATE V7.2
   MCQ AND HOME STREAK INTEGRATION
========================================== */

let nm72RouteVersion = 0;

let nm72Module = null;

async function nm72Connect(page) {

  const version = ++nm72RouteVersion;

  if (nm72Module) {

    nm72Module.mountMCQ(

      "cleanup",

      null,

      () => false

    );

  }

  if (

    page !== "all" &&

    page !== "ai-mcq"

  ) return;

  const session = getSession();

  if (!session) return;

  const live = () => (

    version === nm72RouteVersion &&

    session === activeSession &&

    session.user === auth.currentUser

  );

  try {

    nm72Module = await import(

      "./mcq-practice.js?v=82"

    );

    if (!live()) return;

    nm72Module.mountMCQ(

      page,

      session,

      live

    );

  } catch (error) {

    console.error(

      "NotesMate MCQ module error",

      error

    );

    if (page === "ai-mcq" && live()) {

      const host = document.querySelector(

        "#nm34BlankPage .nm34FutureContent"

      );

      if (host) {

        host.textContent =

          "MCQ Practice could not load. Please refresh.";

      }

    }

  }

}
// Reset nested scroll containers after navigation and browser history restoration.
let homeFrame;
function resetHomePosition() {
  cancelAnimationFrame(homeFrame);
  const reset = () => {
    if (!workspace || workspace.hidden || currentRoute() !== "all") return false;
    const origin = { top: 0, left: 0, behavior: "instant" };
    window.scrollTo(origin);
    workspace.scrollTo(origin);
    workspace.querySelectorAll(".sp-desk, #dashContent").forEach(el => el.scrollTo(origin));
    return true;
  };
  reset();
  homeFrame = requestAnimationFrame(() => {
    if (reset()) homeFrame = requestAnimationFrame(reset);
  });
}
window.addEventListener("pageshow", resetHomePosition);
window.addEventListener("popstate", resetHomePosition);

function nm34HandleRoute(page) {
  cancelAnimationFrame(homeFrame);
  /* RESET REVISION FOLDER ON NAVIGATION */

  if (activeSession) {

    activeSession.nm42Folder = null;

  }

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

  /* MCQ AND HOME STREAK */

  nm72Connect(page);

  if (page === "logout") return;

  nm34AnimatePage(page);
  if (page === "all") resetHomePosition();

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

  /* ==========================================
    NOTESMATE V6.3
    CLEAN PREDICTOR NAVIGATION
 ========================================== */

  const saved = page === "bookmarks";

  if (saved) {

    const bar = el(
      root,
      "div",
      "",
      "qbRow"
    );

    btn(
      bar,
      "← Back",
      () => visit("all")
    );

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

  /* ==========================================
    NOTESMATE 4.1
    MANUAL AI PREDICTOR
 ========================================== */

  const card = el(

    root,

    "section",

    "",

    "qbCard nm41Predictor"

  );

  const draft = session.nm41Draft || {};

  card.innerHTML = `

    <div class="nm41Top">

        <span class="nm41AI">

            ✦ NOTESMATE AI

        </span>

        <span class="nm41Usage">

            Checking usage...

        </span>

    </div>

    <h2>AI Question Predictor</h2>

    <p class="nm41Description">

        Enter a subject and topic to generate
        exam-oriented questions.

    </p>

    <form class="nm41Form">

        <div class="nm41Fields">

            <label>

                Subject

                <input

                    type="text"

                    name="subject"

                    maxlength="80"

                    placeholder="Enter your subject"

                    autocomplete="off"

                    required

                >

            </label>

            <label>

                Topic

                <input

                    type="text"

                    name="topic"

                    maxlength="140"

                    placeholder="Enter the topic"

                    autocomplete="off"

                    required

                >

            </label>

        </div>

        <div class="nm41Group">

            <strong>Marks per Question</strong>

            <div class="nm41Marks">

                <label>

                    <input
                        type="radio"
                        name="marks"
                        value="2"
                        checked
                    >

                    <span>2 Marks</span>

                </label>

                <label>

                    <input
                        type="radio"
                        name="marks"
                        value="5"
                    >

                    <span>5 Marks</span>

                </label>

                <label>

                    <input
                        type="radio"
                        name="marks"
                        value="10"
                    >

                    <span class="nm41Ten">

                        10 Marks

                    </span>

                </label>

            </div>

        </div>

       <!-- NOTESMATE 5.4 PREMIUM QUESTION SELECTION -->

<fieldset class="nm54Count">

    <legend>
        Number of Questions
    </legend>

    <div class="nm54Choices">

        <label>

            <input
                type="radio"
                name="count"
                value="1"
                checked
            >

            <span>1</span>

        </label>

        <label>

            <input
                type="radio"
                name="count"
                value="2"
            >

            <span>2</span>

        </label>

        <label>

            <input
                type="radio"
                name="count"
                value="3"
            >

            <span>3</span>

        </label>

        <label>

            <input
                type="radio"
                name="count"
                value="4"
            >

            <span>4</span>

        </label>

        <label>

            <input
                type="radio"
                name="count"
                value="5"
            >

            <span>5</span>

        </label>

    </div>

</fieldset>

        <div class="nm63Instructions">

    <div class="nm63InstructionTitle">

        * INSTRUCTIONS

    </div>

    <div class="nm63InstructionText">

        Enter your subject and a specific topic clearly
        for accurate, exam-oriented questions and answers.

    </div>

    <div class="nm63InstructionText">Enter only one topic at a time.</div>

</div>

        <button

            type="submit"

            class="nm41Generate"

            disabled

        >

            ✦ Generate Questions

        </button>

        <p class="nm41Message" role="status"></p>

    </form>

`;

  const form = card.querySelector(".nm41Form");

  const subject = form.elements.namedItem("subject");

  const topic = form.elements.namedItem("topic");

  const count = form.elements.namedItem("count");

  const ten = form.querySelector(

    'input[name="marks"][value="10"]'

  );

  const generate = form.querySelector(

    ".nm41Generate"

  );

  const message = form.querySelector(

    ".nm41Message"

  );

  const usageBadge = card.querySelector(

    ".nm41Usage"

  );
  /* ==========================================
     NOTESMATE 4.2
     DYNAMIC PREDICT BUTTON
  ========================================== */

  function nm42UpdatePredictButton() {

    const number = Number(count.value);

    const plural = number > 1;

    if (session.busy) {

      generate.textContent = plural

        ? "Predicting Questions..."

        : "Predicting Question...";

    } else {

      generate.textContent = plural

        ? "✦ Predict Questions"

        : "✦ Predict Question";

    }

  }

  /* ==========================================
     NOTESMATE 5.4
     PREMIUM QUESTION COUNT HANDLER
  ========================================== */

  form.querySelector(".nm54Count")
    .addEventListener("change", () => {

      nm42UpdatePredictButton();

    });
  const output = el(

    root,

    "div",

    "",

    "nm41Output"

  );

  /* RESTORE PREVIOUS INPUT */

  subject.value = draft.subject || "";

  topic.value = draft.topic || "";

  count.value = String(draft.count || 1);
  nm42UpdatePredictButton();

  if ([2, 5, 10].includes(draft.marks)) {

    form.elements.namedItem("marks").value =

      String(draft.marks);

  }

  /* ==========================================
     UPDATE USAGE DISPLAY
  ========================================== */

  function updateUsage(usage) {

    if (!usage || !live()) return;

    session.nm41Usage = usage;

    const membershipName = {

      free: "Basic",

      basic: "Basic",

      premium: "Premium",

      ultra: "Ultra"

    }[usage.plan] || "Basic";

    usageBadge.textContent =

      membershipName +

      " • " +

      usage.remaining +

      " / " +

      usage.limit +

      " left today";
    /* NOTESMATE 4.3
    SERVER VERIFIED 10 MARK ACCESS */

    /* ULTRA AND PREMIUM ACCESS */

    ten.disabled = !(

      usage.plan === "ultra" ||

      usage.plan === "premium" ||

      usage.canTen === true

    );

    form.querySelector(".nm41Ten").textContent =

      ten.disabled

        ? "🔒 10 Marks"

        : "10 Marks";

    if (ten.disabled && ten.checked) {

      form.querySelector(

        'input[name="marks"][value="2"]'

      ).checked = true;

    }

    generate.disabled =

      session.busy ||

      usage.remaining <= 0;

    if (usage.remaining <= 0) {

      message.textContent =

        "Daily usage limit reached.";

    }

  }

  /* ==========================================
     DISPLAY GENERATED QUESTIONS
  ========================================== */

  /* ==========================================
    NOTESMATE 4.2
    PREDICTED QUESTIONS POPUP
 ========================================== */

  function showQuestions(items) {

    if (!live()) return;

    if (!items?.length) return;

    if (activeDialog?.open) return;

    const title = items.length === 1

      ? "Predicted Question"

      : items.length + " Predicted Questions";

    const dialog = modal(

      title,

      () => {

        if (activeDialog === dialog) {

          activeDialog = null;

        }

      }

    );

    activeDialog = dialog;

    dialog.classList.add("nm42Paper");

    /* INSTRUCTION */

    el(

      dialog,

      "p",

      "Tap a question to reveal its answer.",

      "nm42Instruction"

    );

    /* QUESTIONS LIST */

    const list = el(

      dialog,

      "div",

      "",

      "nm42QuestionList"

    );

    items.forEach((item, index) => {

      const {

        actions,

        msg,

        page

      } = question(

        list,

        item,

        index,

        async () => null,

        false

      );

      page.classList.add("nm42QuestionCard");
      /* NOTESMATE 6.1 MATHEMATICAL RENDERING */

      equations(page);

      page.style.setProperty(

        "--entry-delay",

        Math.min(index * 65, 260) + "ms"

      );

      /* ANSWER EXPANSION */

      const details = page.querySelector(

        "details"

      );

      if (details) {

        details.open = false;

        details.addEventListener(

          "toggle",

          () => {

            page.classList.toggle(

              "nm42Expanded",

              details.open

            );

            if (!details.open) return;

            const answer = details.querySelector(

              ".qbAnswer"

            );

            if (

              answer &&

              answer.animate &&

              !window.matchMedia(

                "(prefers-reduced-motion: reduce)"

              ).matches

            ) {

              answer.animate(

                [

                  {

                    opacity: 0,

                    transform: "translateY(-8px)"

                  },

                  {

                    opacity: 1,

                    transform: "translateY(0)"

                  }

                ],

                {

                  duration: 260,

                  easing: "ease-out"

                }

              );

            }

          }

        );

      } else {

        msg.textContent =

          "Answer unavailable for this question.";

      }

      /* SAVE TO REVISION */

      const save = btn(

        actions,

        item.nm42Saved

          ? "✓ Saved"

          : "♡ Save to Revision",

        async () => {

          save.disabled = true;

          save.textContent = "Saving...";

          try {

            await session.request(

              "examSave",

              {

                id: item.id

              }

            );

            if (session !== activeSession) {

              return;

            }

            item.nm42Saved = true;

            nm35RefreshRevision(session);

            save.textContent = "✓ Saved";

            msg.textContent =

              "Saved to Revision.";

          } catch (error) {

            save.disabled = false;

            save.textContent =

              "♡ Save to Revision";

            msg.textContent = error.message;

          }

        },

        "nm42SaveButton"

      );

      save.disabled = Boolean(item.nm42Saved);

    });

    dialog.scrollTop = 0;

  }

  /* ==========================================
     LOAD MEMBERSHIP AND USAGE
  ========================================== */

  async function refreshUsage() {

    try {

      if (session.nm41Usage) {

        updateUsage(session.nm41Usage);

      }

      const response = await session.request(

        "examUsage"

      );

      if (!live()) return;

      updateUsage(response.usage);

    } catch (error) {

      if (!live()) return;

      message.textContent = error.message;

      usageBadge.textContent = "Usage unavailable";

      btn(

        card,

        "Retry",

        () => render("predictor")

      );

    }

  }

  refreshUsage();

  /* RESTORE PREVIOUS RESULTS */

  /* VIEW PREVIOUS PREDICTION */

  function nm42PreviousButton() {

    output.replaceChildren();

    if (!session.nm41Results?.length) return;

    btn(

      output,

      "View Last Prediction",

      () => showQuestions(session.nm41Results),

      "nm42PreviousButton"

    );

  }

  nm42PreviousButton();

  /* ==========================================
     GENERATE QUESTIONS
  ========================================== */

  form.onsubmit = async event => {

    event.preventDefault();

    if (session.busy || generate.disabled) {

      return;

    }

    const fields = {

      subject: subject.value.trim(),

      topic: topic.value.trim(),

      marks: Number(

        form.elements.namedItem("marks").value

      ),

      count: Number(count.value)

    };

    if (!fields.subject || !fields.topic) {

      message.textContent =

        "Please enter subject and topic.";

      return;

    }

    if (

      fields.count >

      session.nm41Usage.remaining

    ) {

      message.textContent =

        "You don't have enough usages remaining.";

      return;

    }

    session.nm41Draft = fields;

    const signature = JSON.stringify(fields);

    if (

      !session.nm41Pending ||

      session.nm41Pending.signature !== signature

    ) {

      session.nm41Pending = {

        signature,

        rid: uuid()

      };

    }

    session.busy = true;

    generate.disabled = true;

    generate.classList.add("nm41Busy");

    nm42UpdatePredictButton();

    message.textContent =

      fields.count === 1

        ? "Predicting your question..."

        : "Predicting your questions...";

    try {

      const response = await session.request(

        "examGenerate",

        {

          ...fields,

          rid: session.nm41Pending.rid

        }

      );

      if (session !== activeSession) return;

      session.nm41Pending = null;

      session.nm41Results = response.items;

      session.nm41Usage = response.usage;

      if (!live()) return;

      showQuestions(response.items);

      /* ==========================================
    NOTESMATE 5.3
    SMART GENERATION RESULT
 ========================================== */

      const ready = response.items.length;

      if (ready === fields.count) {

        message.textContent =

          ready === 1

            ? "Your question is ready."

            : "All " + ready +
            " questions are ready.";

      } else {

        const remaining = fields.count - ready;

        message.textContent =

          ready + " of " +

          fields.count +

          " questions are ready. " +

          "Only " + ready +

          " usage(s) deducted. " +

          "Request " + remaining +

          " more to complete your set.";

      }

      nm42PreviousButton();

    } catch (error) {

      if (session !== activeSession) {

        return;

      }

      if (live()) {

        message.textContent = error.message;

      }

      /* REFRESH REAL SERVER USAGE */

      try {

        const result = await session.request(

          "examUsage"

        );

        if (

          session === activeSession &&

          result?.usage

        ) {

          session.nm41Usage = result.usage;

        }

      } catch {

        if (live()) {

          message.textContent +=

            " Usage could not be refreshed.";

        }

      }

    } finally {

      session.busy = false;

      if (live()) {

        generate.classList.remove("nm41Busy");

        nm42UpdatePredictButton();

        updateUsage(session.nm41Usage);

      } else if (

        session === activeSession &&

        currentRoute() === "predictor"

      ) {

        render("predictor");

      }

    }

  };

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
/* ==========================================
   NOTESMATE 4.2
   REVISION FOLDER ENGINE
========================================== */

function nm42Normalize(value) {

  return String(value || "")

    .normalize("NFKC")

    .trim()

    .replace(/\s+/g, " ")

    .toLowerCase();

}


function nm42Folders(

  container,

  list,

  questions,

  session,

  live,

  subjectKey,

  topicKey

) {

  const subjects = new Map();

  questions.forEach(item => {

    const subject = item.subject ||

      "Other Subjects";

    const topic = item.topic ||

      "General Questions";

    const sKey = nm42Normalize(subject);

    const tKey = nm42Normalize(topic);

    if (!subjects.has(sKey)) {

      subjects.set(sKey, {

        title: subject,

        topics: new Map(),

        items: []

      });

    }

    const group = subjects.get(sKey);

    group.items.push(item);

    if (!group.topics.has(tKey)) {

      group.topics.set(tKey, {

        title: topic,

        items: []

      });

    }

    group.topics.get(tKey).items.push(item);

  });

  /* OPEN ANOTHER FOLDER */

  function openFolder(subject, topic) {

    if (!live()) return;

    session.nm42Folder = {

      subject,

      topic

    };

    render("bookmarks");

  }

  /* CREATE FOLDER CARD */

  function createFolder(

    title,

    subtitle,

    number,

    onClick,

    type

  ) {

    const tile = btn(

      list,

      "",

      onClick,

      "nm42Folder"

    );

    tile.dataset.type = type;

    tile.style.setProperty(

      "--folder-delay",

      Math.min(number * 55, 320) + "ms"

    );

    const icon = el(

      tile,

      "span",

      "",

      "nm42FolderIcon"

    );

    icon.innerHTML = type === "subject"

      ? `

                <svg viewBox="0 0 24 24"

                    fill="none"

                    stroke="currentColor"

                    stroke-width="1.8"

                    stroke-linecap="round"

                    stroke-linejoin="round">

                    <path d="
                        M3 6a2 2 0 0 1 2-2h5
                        l2 3h7a2 2 0 0 1 2 2
                        v9a2 2 0 0 1-2 2H5
                        a2 2 0 0 1-2-2Z
                    "/>

                    <path d="M3 10h18"/>

                </svg>

            `

      : `

                <svg viewBox="0 0 24 24"

                    fill="none"

                    stroke="currentColor"

                    stroke-width="1.8"

                    stroke-linecap="round"

                    stroke-linejoin="round">

                    <rect
                        x="5"
                        y="3"
                        width="15"
                        height="18"
                        rx="3"
                    />

                    <path d="M9 8h7M9 12h7M9 16h4"/>

                </svg>

            `;

    icon.setAttribute("aria-hidden", "true");

    const copy = el(

      tile,

      "span",

      "",

      "nm42FolderCopy"

    );

    el(copy, "strong", title);

    el(copy, "small", subtitle);

    el(

      tile,

      "span",

      "›",

      "nm42FolderArrow"

    );

  }

  const selectedSubject = subjects.get(subjectKey);

  /* LEVEL 1 — SUBJECTS */

  if (!selectedSubject) {

    let index = 0;

    subjects.forEach((group, key) => {

      createFolder(

        group.title,

        group.topics.size +

        " Topics · " +

        group.items.length +

        " Saved Questions",

        index++,

        () => openFolder(key, null),

        "subject"

      );

    });

    return null;

  }

  const selectedTopic =

    selectedSubject.topics.get(topicKey);

  /* LEVEL 2 — TOPICS */

  if (!selectedTopic) {

    const back = btn(

      container,

      "← All Subjects",

      () => openFolder(null, null),

      "nm42FolderBack"

    );

    list.before(back);

    const heading = el(

      container,

      "h3",

      selectedSubject.title,

      "nm42FolderHeading"

    );

    list.before(heading);

    let index = 0;

    selectedSubject.topics.forEach(

      (topic, key) => {

        createFolder(

          topic.title,

          topic.items.length +

          " Saved Questions",

          index++,

          () => openFolder(subjectKey, key),

          "topic"

        );

      }

    );

    return null;

  }

  /* LEVEL 3 — SAVED QUESTIONS */

  const back = btn(

    container,

    "← All Topics",

    () => openFolder(subjectKey, null),

    "nm42FolderBack"

  );

  list.before(back);

  const heading = el(

    container,

    "h3",

    selectedSubject.title +

    " · " +

    selectedTopic.title,

    "nm42FolderHeading"

  );

  list.before(heading);

  return selectedTopic.items;

}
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

  /* ==========================================
    SUBJECT AND TOPIC FOLDERS
 ========================================== */

  if (!savedQuestions.length) {

    note.textContent =

      "Your Revision Box is empty.";

    return;

  }

  const folder = session.nm42Folder || {};

  const questions = nm42Folders(

    container,

    list,

    savedQuestions,

    session,

    live,

    folder.subject,

    folder.topic

  );

  if (!questions) {

    return;

  }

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
        /* REVISION EQUATION FORMATTING */

        equations(page);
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

                if (!list.children.length && live()) {

                  session.nm42Folder = null;

                  render("bookmarks");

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

    /* ==========================================
    NOTESMATE 5.4
    REVISION QUESTION BOXES
 ========================================== */

    const copy = el(

      tile,

      "span",

      "",

      "nmCopy nm54QuestionCopy"

    );

    /* QUESTION NUMBER */

    el(

      copy,

      "strong",

      "Question",

      "nmTopic nm54QuestionTitle"

    );

    tile.setAttribute(
      "aria-label",
      "Open saved question " + (index + 1)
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