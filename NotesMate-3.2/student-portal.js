




/* =========================================================
   NOTESMATE — STUDENT PORTAL CONTROLLER
   SP3 — PREMIUM STUDENT EXPERIENCE

   - Personalised overview
   - Six academic workspaces
   - Responsive sidebar
   - Lightweight navigation animations
   - One-time scroll reveals
   - Notification interface
   - Settings interface
   - Dark / Light theme
   - Secure session lifecycle cleanup

   Existing script.js owns Firebase authentication.
   No independent authentication or database writes.
========================================================= */

"use strict";
import {

    db as profileDatabase,

    doc as profileDocument,

    updateDoc as updateStudentProfile

} from "./firebase-config.js";

import {

    getStudentAcademicContext

} from "./academic-config.js";
import {

    initialiseStudentTasks,

    activateStudentTasks,

    clearStudentTasks

} from "./student-tasks.js";


/* =========================================================
   01. CONFIGURATION
========================================================= */

const CONFIG = Object.freeze({

    mobileBreakpoint: 900,

    animationDuration: 2000,

    toastDuration: 3000

});


/* =========================================================
   02. ACADEMIC SECTION DEFINITIONS
========================================================= */

const SECTIONS = Object.freeze([

    {

        id: "notes",

        title: "Digital Notes",

        subtitle: "YOUR DIGITAL NOTEBOOK",

        description:
            "Understand concepts with organised subject-wise and unit-wise study notes.",

        feature:
            "Study smarter, one concept at a time.",

        emptyTitle:
            "Your digital notebook is getting ready",

        emptyMessage:
            "Published notes for your course and semester will appear here.",

        layout: "notebook",

        icon: "notes"

    },

    {

        id: "pyq",

        title: "Previous Year Questions",

        sidebarTitle: "PYQs",

        subtitle: "EXAM QUESTION ARCHIVE",

        description:
            "Explore previous examination papers and practise important questions.",

        feature:
            "Understand the examination pattern.",

        emptyTitle:
            "Question paper archive in preparation",

        emptyMessage:
            "Available previous year questions will be organised by subject and unit.",

        layout: "papers",

        icon: "pyq"

    },

    {

        id: "mst",

        title: "MST Important Questions",

        subtitle: "MID-SEMESTER PREPARATION",

        description:
            "Focus on important topics and prepare confidently for your mid-semester tests.",

        feature:
            "Make every revision session count.",

        emptyTitle:
            "Your MST preparation space is ready",

        emptyMessage:
            "Important MST questions will appear here after academic publishing.",

        layout: "revision",

        icon: "mst"

    },

    {

        id: "end",

        title: "End-Sem Important Questions",

        subtitle: "FINAL EXAM PREPARATION",

        description:
            "Organise your final examination revision with subject-wise important questions.",

        feature:
            "Finish your semester with confidence.",

        emptyTitle:
            "Final examination resources coming soon",

        emptyMessage:
            "Published end-sem preparation material will appear in this workspace.",

        layout: "exam",

        icon: "end"

    },

    {

        id: "practical",

        title: "Practical Experiments",

        subtitle: "YOUR DIGITAL LABORATORY",

        description:
            "Explore practical file resources, experiment procedures and laboratory preparation.",

        feature:
            "Take your learning beyond theory.",

        emptyTitle:
            "Your practical laboratory is getting ready",

        emptyMessage:
            "Experiment PDFs will appear here in their academic sequence.",

        layout: "laboratory",

        icon: "practical"

    },

    {

        id: "viva",

        title: "Viva Questions",

        subtitle: "ORAL EXAM PREPARATION",

        description:
            "Build confidence for practical viva and oral examinations.",

        feature:
            "Prepare confidently for every question.",

        emptyTitle:
            "Your viva preparation space is ready",

        emptyMessage:
            "Subject-wise viva resources will appear here after publishing.",

        layout: "viva",

        icon: "viva"

    }

]);


/* =========================================================
   03. LOCAL SVG ICON LIBRARY
========================================================= */

const ICONS = Object.freeze({

    overview:

        `<g class="nm-sidebar-ai-icon">

        <path
            class="nm-ai-main-star"
            d="M12 4
               C12.8 9.2 14.8 11.2 20 12
               C14.8 12.8 12.8 14.8 12 20
               C11.2 14.8 9.2 12.8 4 12
               C9.2 11.2 11.2 9.2 12 4Z"
            fill="currentColor"
            stroke="none"
        />

        <path
            class="nm-ai-small-star"
            d="M19 1V7M16 4H22"
            stroke="currentColor"
            stroke-width="1.8"
            stroke-linecap="round"
        />

        <path
            class="nm-ai-tiny-star"
            d="M5 17V23M2 20H8"
            stroke="currentColor"
            stroke-width="1.8"
            stroke-linecap="round"
        />

    </g>`,

    notes:

        '<path d="M12 5v15"/>' +
        '<path d="M3 5c4-2 6-1 9 1 3-2 5-3 9-1v14c-4-2-6-1-9 1-3-2-5-3-9-1z"/>' +
        '<path d="m6 9 3 1m6 0 3-1M6 13l3 1m6 0 3-1"/>',

    pyq:

        '<rect x="7" y="3" width="13" height="16" rx="2"/>' +
        '<path d="M4 7v14h12M10 8h7m-7 4h7m-7 4h4"/>',

    mst:

        '<circle cx="11" cy="13" r="9"/>' +
        '<circle cx="11" cy="13" r="5"/>' +
        '<circle cx="11" cy="13" r="1"/>' +
        '<path d="M11 13 21 3m-1 5 1-5-5 1"/>',

    end:

        '<path d="m2 9 10-5 10 5-10 5z"/>' +
        '<path d="M6 11v6c4 3 8 3 12 0v-6m4-2v7"/>',

    practical:

        '<path d="M9 3h6M10 3v7L4 19a1.5 1.5 0 0 0 1 2h14a1.5 1.5 0 0 0 1-2l-6-9V3M7 16h10"/>' +
        '<circle cx="11" cy="18" r=".7"/>',

    viva:

        '<path d="M21 11a8 8 0 0 1-8 8H4l2-4a8 8 0 1 1 15-4z"/>' +
        '<path d="M9 9h7M9 13h5"/>',

    services:

        '<rect x="3" y="7" width="18" height="14" rx="2"/>' +
        '<path d="M8 7V5a4 4 0 0 1 8 0v2"/>',

    request:

        '<rect x="3" y="4" width="18" height="14" rx="3"/>' +
        '<path d="m7 18-2 4 6-4M8 9h8m-8 4h5"/>',

    library:

        '<rect x="3" y="4" width="5" height="16" rx="1"/>' +
        '<rect x="10" y="4" width="5" height="16" rx="1"/>' +
        '<path d="m17 5 4 14M5 8h1m6 0h1"/>',

    check:

        '<circle cx="12" cy="12" r="9"/>' +
        '<path d="m8 12 3 3 5-6"/>',

    info:

        '<circle cx="12" cy="12" r="9"/>' +
        '<path d="M12 11v5m0-8h.01"/>',

    error:

        '<circle cx="12" cy="12" r="9"/>' +
        '<path d="M12 7v6m0 4h.01"/>',

    clock:

        '<circle cx="12" cy="12" r="9"/>' +
        '<path d="M12 7v5l4 2"/>',

    arrow:

        '<path d="M5 12h14m-6-6 6 6-6 6"/>',

    layers:

        '<path d="m3 8 9-5 9 5-9 5z"/>' +
        '<path d="m3 12 9 5 9-5m-18 4 9 5 9-5"/>',

    search:

        '<circle cx="10" cy="10" r="6"/>' +
        '<path d="m15 15 5 5"/>'

});


/* =========================================================
   04. SAFE DOM UTILITIES
========================================================= */

function $(id) {

    return document.getElementById(id);

}


function createElement(

    tag,

    className = "",

    text = ""

) {

    const node = document.createElement(tag);

    if (className) {

        node.className = className;

    }

    if (text !== "") {

        node.textContent = text;

    }

    return node;

}


function createIcon(name, size = 22) {

    const wrapper = createElement("span");

    const safeIcon =

        Object.hasOwn(ICONS, name)

            ? ICONS[name]

            : ICONS.info;

    wrapper.innerHTML = `

        <svg

            viewBox="0 0 24 24"

            width="${Number(size) || 22}"

            height="${Number(size) || 22}"

            fill="none"

            stroke="currentColor"

            stroke-width="1.65"

            stroke-linecap="round"

            stroke-linejoin="round"

            aria-hidden="true"

        >

            ${safeIcon}

        </svg>

    `;

    wrapper.setAttribute("aria-hidden", "true");

    return wrapper;

}


function makeButton(text, action, primary = false) {

    const button = createElement(

        "button",

        primary

            ? "sp-primary-button"

            : "sp-secondary-button",

        text

    );

    button.type = "button";

    button.addEventListener("click", action);

    return button;

}


function reducedMotion() {

    return window.matchMedia(

        "(prefers-reduced-motion: reduce)"

    ).matches;

}


/* =========================================================
   05. PORTAL DOM REFERENCES
========================================================= */

const E = {

    workspace: $("workspace"),

    header: $("workspaceHeader"),

    sidebar: $("spSidebar"),

    navigation: $("sideLinks"),

    desk: document.querySelector(".sp-desk"),

    content: $("dashContent"),

    overview: $("spOverviewHero"),

    course: $("courseTitle"),

    semester: $("semesterTitle"),

    menu: $("spMenuBtn"),

    closeMenu: $("spCloseMenu"),

    backdrop: $("spSidebarBackdrop"),

    studentName: $("spStudentName"),

    welcomeName: $("spWelcomeName"),

    sidebarAvatar: $("spSidebarAvatar"),

    notificationButton: $("spNotificationBtn"),

    settingsButton: $("spHeaderSettings"),

    sidebarSettings: $("spSidebarSettings"),

    notificationDialog: $("spNotificationDialog"),

    settingsDialog: $("spSettingsDialog"),

    settingsAvatar: $("spSettingsAvatar"),

    displayName: $("spDisplayName"),

    email: $("spProfileEmail"),

    photoInput: $("spPhotoInput"),

    choosePhoto: $("spChoosePhoto"),

    removePhoto: $("spRemovePhoto"),

    saveProfile: $("spSaveProfile"),

    profileStatus: $("spProfileStatus"),

    addTask: $("spAddTaskBtn"),

    taskDialog: $("spTaskDialog"),

    taskForm: $("spTaskForm"),

    taskList: $("spTaskList"),

    taskProgress: $("spTaskProgress"),

    taskProgressText: $("spTaskProgressText"),

    taskStatus: $("spTaskStatus"),

    unreadCount: $("spUnreadCount"),

    overlay: $("spSessionOverlay"),

    overlayTitle: $("spSessionTitle"),

    overlayMessage: $("spSessionMessage"),

    overlayProgress: $("spSessionProgress"),

    toastRegion: $("spToastRegion")

};


/* =========================================================
   06. CONTROLLER STATE
========================================================= */

const state = {

    initialized: false,

    active: false,

    user: null,

    profile: null,

    context: null,

    activePage: null,

    renderKey: null,

    theme: "dark",

    sidebarOpen: false,

    previousFocus: null,

    revealObserver: null,

    animationTimer: null,

    toastTimers: new Set(),

    requestDialog: null,

    sessionGuard: null

};

const mobileQuery = window.matchMedia(

    `(max-width: ${CONFIG.mobileBreakpoint}px)`

);


/* =========================================================
   07. VERIFIED SESSION GUARD
========================================================= */

function isAvailable() {

    try {

        return Boolean(

            state.active &&

            state.user &&

            state.context &&

            E.workspace &&

            !E.workspace.hidden &&

            !E.workspace.hasAttribute("inert") &&

            typeof state.sessionGuard === "function" &&

            state.sessionGuard()

        );

    } catch {

        return false;

    }

}


/* =========================================================
   08. STUDENT SIDEBAR CONSTRUCTION
========================================================= */

function makeNavButton(id, title, iconName) {

    const button = createElement(

        "button",

        "sp-nav-button"

    );

    button.type = "button";

    button.dataset.section = id;

    const symbol = createIcon(iconName, 20);

    symbol.className = "sp-nav-icon";

    button.append(

        symbol,

        createElement("span", "", title)

    );

    return button;

}


/* ==========================================
   NOTESMATE 3.4
   NEW STUDENT SIDEBAR
========================================== */

function buildNavigation() {

    E.navigation.replaceChildren();

    E.navigation.setAttribute(
        "role",
        "navigation"
    );

    E.navigation.setAttribute(
        "aria-label",
        "Student workspace navigation"
    );

    /* HOME */

    E.navigation.append(

        makeNavButton(

            "all",
            "Home",
            "overview"

        )

    );

    /* SERVICE ORDERS */

    E.navigation.append(

        makeNavButton(

            "services",
            "Service Orders",
            "services"

        )

    );

}


function updateNavigation(page) {

    E.navigation.querySelectorAll(

        "[data-section]"

    ).forEach(button => {

        const selected =

            button.dataset.section === page &&
            location.hash.split("/")[1] !== "bookmarks";

        button.classList.toggle(

            "active",

            selected

        );

        if (selected) {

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


/* =========================================================
   09. STUDENT IDENTITY
========================================================= */

function getStudentName() {

    const value =

        state.profile?.name ||

        state.user?.displayName ||

        "Student";

    return String(value)

        .trim()

        .slice(0, 150) || "Student";

}


function renderAvatar(

    container,

    name,

    photo = state.profile?.photo || ""

) {

    if (!container) return;

    container.replaceChildren();


    if (

        typeof photo === "string" &&

        photo.length <= 60000 &&

        /^data:image\/jpeg;base64,[A-Za-z0-9+/]+={0,2}$/
            .test(photo)

    ) {

        const image = document.createElement("img");

        image.alt = "";

        image.decoding = "async";

        image.draggable = false;


        image.onerror = () => {

            if (image.parentElement === container) {

                container.textContent =

                    Array.from(name.trim())[0]

                        ?.toUpperCase() || "S";

            }

        };


        image.src = photo;

        container.append(image);

        return;

    }


    container.textContent =

        Array.from(name.trim())[0]

            ?.toUpperCase() || "S";

}


function renderIdentity() {

    const name = getStudentName();

    const firstName =

        name.split(/\s+/)[0];

    E.studentName.textContent = name;

    E.welcomeName.textContent = firstName;

    E.course.textContent =

        state.context.courseName;

    E.semester.textContent =

        `Semester ${state.context.semester}`;

    E.displayName.value = name;

    E.email.value =

        state.profile?.email ||

        state.user?.email ||

        "";

    renderAvatar(

        E.sidebarAvatar,

        name

    );

    renderAvatar(

        E.settingsAvatar,

        name

    );

}


/* =========================================================
   10. RESPONSIVE MOBILE SIDEBAR
========================================================= */

function setSidebarAvailability() {

    const unavailable =

        mobileQuery.matches &&

        !state.sidebarOpen;

    E.sidebar.inert = unavailable;

    if (unavailable) {

        E.sidebar.setAttribute(

            "aria-hidden",

            "true"

        );

    } else {

        E.sidebar.removeAttribute(

            "aria-hidden"

        );

    }

}


function openSidebar() {

    if (

        !isAvailable() ||

        !mobileQuery.matches ||

        state.sidebarOpen

    ) return;

    state.previousFocus =

        document.activeElement;

    state.sidebarOpen = true;

    E.workspace.classList.add(

        "sp-sidebar-open"

    );

    document.body.classList.add(

        "sp-menu-locked"

    );

    E.backdrop.hidden = false;

    E.menu.setAttribute(

        "aria-expanded",

        "true"

    );

    E.menu.setAttribute(

        "aria-label",

        "Close navigation"

    );

    E.sidebar.setAttribute(

        "role",

        "dialog"

    );

    E.sidebar.setAttribute(

        "aria-modal",

        "true"

    );

    E.sidebar.setAttribute(

        "aria-label",

        "Student navigation"

    );

    E.desk.inert = true;

    E.header.inert = true;

    setSidebarAvailability();

    E.closeMenu.focus({

        preventScroll: true

    });

}


function closeSidebar({

    restoreFocus = true

} = {}) {

    const wasOpen = state.sidebarOpen;

    state.sidebarOpen = false;

    E.workspace.classList.remove(

        "sp-sidebar-open"

    );

    document.body.classList.remove(

        "sp-menu-locked"

    );

    E.backdrop.hidden = true;

    E.menu.setAttribute(

        "aria-expanded",

        "false"

    );

    E.menu.setAttribute(

        "aria-label",

        "Open navigation"

    );

    E.sidebar.removeAttribute("role");

    E.sidebar.removeAttribute("aria-modal");

    E.sidebar.removeAttribute("aria-label");

    E.desk.inert = false;

    E.header.inert = false;

    if (

        wasOpen &&

        restoreFocus &&

        isAvailable()

    ) {

        if (

            state.previousFocus?.isConnected &&

            !E.sidebar.contains(state.previousFocus)

        ) {

            state.previousFocus.focus({

                preventScroll: true

            });

        } else if (mobileQuery.matches) {

            E.menu.focus({

                preventScroll: true

            });

        }

    }

    setSidebarAvailability();

    state.previousFocus = null;

}


/* MOBILE KEYBOARD FOCUS MANAGEMENT */

function handleSidebarKeyboard(event) {

    if (!state.sidebarOpen) return;

    if (event.key === "Escape") {

        event.preventDefault();

        closeSidebar();

        return;

    }

    if (event.key !== "Tab") return;

    const controls = Array.from(

        E.sidebar.querySelectorAll(

            'button:not([disabled]), ' +

            'a[href], ' +

            'input:not([disabled]), ' +

            '[tabindex="0"]'

        )

    ).filter(node =>

        node.getClientRects().length > 0

    );

    if (!controls.length) {

        event.preventDefault();

        return;

    }

    const first = controls[0];

    const last = controls[controls.length - 1];

    if (

        event.shiftKey &&

        (

            document.activeElement === first ||

            !E.sidebar.contains(document.activeElement)

        )

    ) {

        event.preventDefault();

        last.focus();

    } else if (

        !event.shiftKey &&

        (

            document.activeElement === last ||

            !E.sidebar.contains(document.activeElement)

        )

    ) {

        event.preventDefault();

        first.focus();

    }

}


/* =========================================================
   11. ONE-TIME SCROLL REVEALS
========================================================= */

function stopRevealObserver() {

    state.revealObserver?.disconnect();

    state.revealObserver = null;

}


function setupScrollReveals() {

    stopRevealObserver();

    const cards = E.content.querySelectorAll(

        ".sp-scroll-reveal"

    );

    if (

        reducedMotion() ||

        !("IntersectionObserver" in window)

    ) {

        return;

    }

    state.revealObserver =

        new IntersectionObserver(

            (entries, observer) => {

                if (!isAvailable()) {

                    observer.disconnect();

                    return;

                }

                for (const entry of entries) {

                    if (!entry.isIntersecting) {

                        continue;

                    }

                    entry.target.classList.add(

                        "is-visible"

                    );

                    observer.unobserve(

                        entry.target

                    );

                }

            },

            {

                threshold: 0.12

            }

        );

    cards.forEach(card => {

        state.revealObserver.observe(card);

    });

}


/* =========================================================
   12. TWO-SECOND WORKSPACE ANIMATION ENGINE
========================================================= */

function stopPageAnimation() {

    clearTimeout(state.animationTimer);

    state.animationTimer = null;

    E.content.classList.remove(

        "sp-page-enter"

    );

}


function animatePage() {

    stopPageAnimation();

    if (

        !isAvailable() ||

        reducedMotion() ||

        document.hidden

    ) return;

    E.content.classList.add(

        "sp-page-enter"

    );

    state.animationTimer = setTimeout(

        () => {

            E.content.classList.remove(

                "sp-page-enter"

            );

            state.animationTimer = null;

        },

        CONFIG.animationDuration

    );

}


/* =========================================================
   13. OVERVIEW CATEGORY CARDS
========================================================= */

function createLibraryCard(section) {

    const card = createElement(

        "button",

        "sp-library-card sp-scroll-reveal"

    );

    card.type = "button";

    card.dataset.section = section.id;

    const symbol = createIcon(

        section.icon,

        26

    );

    symbol.className = "sp-library-icon";

    const arrow = createElement(

        "span",

        "sp-library-arrow",

        "↗"

    );

    arrow.setAttribute(

        "aria-hidden",

        "true"

    );

    card.append(

        symbol,

        arrow,

        createElement(

            "h3",

            "",

            section.title

        ),

        createElement(

            "p",

            "",

            section.feature

        ),

        createElement(

            "span",

            "sp-library-link",

            "Open workspace →"

        )

    );

    return card;

}


function renderOverview() {

    E.overview.hidden = false;

    const wrapper = createElement(

        "section",

        "sp-overview-library"

    );

    const heading = createElement(

        "div",

        "sp-section-heading"

    );

    heading.append(

        createElement(

            "h2",

            "",

            "Explore your library"

        ),

        createElement(

            "p",

            "",

            "Everything you need for your course and semester."

        )

    );

    const grid = createElement(

        "div",

        "sp-library-grid"

    );

    for (const section of SECTIONS) {

        grid.append(

            createLibraryCard(section)

        );

    }

    wrapper.append(

        heading,

        grid

    );

    E.content.replaceChildren(wrapper);

    setupScrollReveals();

}


/* =========================================================
   14. CATEGORY-SPECIFIC STUDY WORKSPACE
========================================================= */

function createSectionHero(section) {

    const hero = createElement(

        "section",

        "sp-section-hero sp-animate-step-1"

    );

    const symbol = createIcon(

        section.icon,

        34

    );

    symbol.className = "sp-section-icon";

    const copy = createElement("div");

    copy.append(

        createElement(

            "small",

            "",

            section.subtitle

        ),

        createElement(

            "h2",

            "",

            section.title

        ),

        createElement(

            "p",

            "",

            section.description

        )

    );

    hero.append(symbol, copy);

    return hero;

}


/* =========================================================
   15. ACADEMIC SUBJECT / UNIT FILTER PLACEHOLDERS

   Actual choices will be supplied by verified Firebase
   academic records in the real-time integration phase.
========================================================= */

function createField(label, control) {

    const field = createElement(

        "label",

        "sp-field"

    );

    field.append(

        createElement("span", "", label),

        control

    );

    return field;

}


function createPendingSelect(placeholder) {

    const select = createElement(

        "select",

        "sp-input"

    );

    const option = createElement(

        "option",

        "",

        placeholder

    );

    option.value = "";

    select.append(option);

    select.disabled = true;

    return select;

}


import { connectAcademicFilters } from "./student-academic.js?v=32";
import { mountReader } from "./smart-editor.js?v=44";
let stopReader = () => { };
let stopAcademic = () => { };
function createAcademicFilters(section) {

    const filters = createElement(

        "section",

        "sp-academic-filters sp-animate-step-2"

    );

    filters.setAttribute(

        "aria-label",

        section.title + " filters"

    );

    const subject = createPendingSelect(

        "Loading subjects…"

    );

    subject.id = "spAcademicSubject";

    const unit = createPendingSelect(

        "Choose a subject first"

    );

    unit.id = "spAcademicUnit";

    filters.append(

        createField(

            "SELECT SUBJECT",

            subject

        ),

        createField(

            "SELECT UNIT",

            unit

        )

    );

    stopAcademic = connectAcademicFilters(subject, unit, state.context);
    return filters;

}


/* =========================================================
   16. DISTINCT SECTION FEATURES
========================================================= */

function createFeatureStrip(section) {

    const strip = createElement(

        "div",

        "sp-section-feature-strip"

    );

    const features = {

        notes: [

            ["notes", "Subject-wise notebooks"],

            ["layers", "Unit-wise organisation"]

        ],

        pyq: [

            ["pyq", "Question paper archive"],

            ["clock", "Previous exam practice"]

        ],

        mst: [

            ["mst", "Important topics"],

            ["check", "Focused revision"]

        ],

        end: [

            ["end", "Final exam resources"],

            ["layers", "Complete unit structure"]

        ],

        practical: [

            ["practical", "Experiment library"],

            ["notes", "Practical file resources"]

        ],

        viva: [

            ["viva", "Oral exam preparation"],

            ["check", "Concept-based questions"]

        ]

    };

    for (const [iconName, label] of

        features[section.id] || []) {

        const item = createElement(

            "div",

            "sp-section-feature"

        );

        item.append(

            createIcon(iconName, 19),

            createElement(

                "span",

                "",

                label

            )

        );

        strip.append(item);

    }

    return strip;

}


/* =========================================================
   17. LIBRARY EMPTY STATE
========================================================= */

function createEmptyLibrary(section) {

    const library = createElement(

        "section",

        "sp-library-empty sp-animate-step-3"

    );

    library.id = "spResourceList";

    library.dataset.category = section.id;

    const symbol = createIcon(

        section.icon,

        31

    );

    symbol.className = "sp-empty-icon";

    library.append(

        symbol,

        createElement(

            "h3",

            "",

            section.emptyTitle

        ),

        createElement(

            "p",

            "",

            section.emptyMessage

        ),

        createElement(

            "small",

            "sp-preview-note",

            "Academic publishing integration pending"

        )

    );

    return library;

}


/* =========================================================
   18. REQUEST A RESOURCE INTERFACE
========================================================= */

function openResourceRequest(section) {

    if (!isAvailable()) return;

    if (state.requestDialog?.open) return;

    const dialog = createElement(

        "dialog",

        "sp-dialog"

    );

    dialog.dataset.spTheme = state.theme;

    dialog.setAttribute(

        "aria-label",

        "Request an academic resource"

    );

    const heading = createElement(

        "div",

        "sp-dialog-heading"

    );

    const copy = createElement("div");

    copy.append(

        createElement(

            "small",

            "",

            "HELP US BUILD THE LIBRARY"

        ),

        createElement(

            "h2",

            "",

            "Request a Resource"

        )

    );

    const close = makeButton(

        "×",

        () => dialog.close()

    );

    close.className = "sp-dialog-close";

    close.setAttribute(

        "aria-label",

        "Close resource request"

    );

    heading.append(copy, close);

    const context = createElement(

        "p",

        "sp-preview-note",

        `${state.context.courseName} · ` +

        `Semester ${state.context.semester} · ` +

        section.title

    );

    const title = createElement("input");

    title.type = "text";

    title.maxLength = 150;

    title.placeholder =

        "e.g. Unit 2 study resources";

    const details = createElement("textarea");

    details.rows = 4;

    details.maxLength = 500;

    details.placeholder =

        "Describe the resource you need...";

    const form = createElement(

        "form",

        "sp-request-form"

    );

    const send = makeButton(

        "Send Resource Request",

        () => { },

        true

    );

    send.disabled = true;

    const note = createElement(

        "p",

        "sp-preview-note",

        "Request delivery is not connected yet. " +

        "Nothing entered here will be sent or saved."

    );

    form.addEventListener(

        "submit",

        event => event.preventDefault()

    );

    form.append(

        createField(

            "Resource Title",

            title

        ),

        createField(

            "Additional Details",

            details

        ),

        note,

        send

    );

    dialog.append(

        heading,

        context,

        form

    );

    dialog.addEventListener(

        "close",

        () => {

            dialog.replaceChildren();

            dialog.remove();

            if (state.requestDialog === dialog) {

                state.requestDialog = null;

            }

        },

        { once: true }

    );

    document.body.append(dialog);

    state.requestDialog = dialog;

    dialog.showModal();

}


function createRequestFooter(section) {

    const footer = createElement(

        "section",

        "sp-resource-request sp-animate-step-4"

    );

    const copy = createElement(

        "div",

        "sp-request-copy"

    );

    const symbol = createIcon(

        "request",

        21

    );

    symbol.className = "sp-request-icon";

    const description = createElement("div");

    description.append(

        createElement(

            "h3",

            "",

            "Can't find what you need?"

        ),

        createElement(

            "p",

            "",

            "Request a resource for your academic workspace."

        )

    );

    copy.append(

        symbol,

        description

    );

    footer.append(

        copy,

        makeButton(

            "Request a Resource →",

            () => openResourceRequest(section)

        )

    );

    return footer;

}


/* =========================================================
   19. RENDER INDIVIDUAL ACADEMIC WORKSPACE
========================================================= */

function renderAcademicSection(section) {

    E.overview.hidden = true;

    const view = createElement(

        "section",

        "sp-academic-view"

    );

    view.dataset.category = section.id;

    view.dataset.layout = section.layout;

    const back = makeButton(

        "← Back to NotesMate AI",

        () => { }

    );

    /*
       Existing script.js handles data-section navigation.
       Do not create an independent router.
    */

    back.dataset.section = "all";

    back.classList.add(

        "sp-back-overview"

    );

    const hero = createSectionHero(section);

    hero.append(

        createFeatureStrip(section)

    );

    view.append(

        back,

        hero,

        createAcademicFilters(section),



        createRequestFooter(section)

    );

    const reader = mountReader(section, view);
    stopReader = reader.stop;
    view.insertBefore(reader.root, view.lastElementChild);
    E.content.replaceChildren(view);

}


/* =========================================================
   20. NOTIFICATION CENTER
========================================================= */

function openNotifications() {

    if (!isAvailable()) return;

    closeSidebar();

    if (!E.notificationDialog.open) {

        E.notificationDialog.showModal();

    }

}


/* =========================================================
   21. PERSONAL SETTINGS
========================================================= */

function openSettings() {

    if (!isAvailable()) return;

    closeSidebar();

    renderIdentity();

    sp91ResetDraft();

    E.displayName.readOnly = false;

    E.email.readOnly = true;


    E.profileStatus.dataset.state = "normal";

    E.profileStatus.textContent =

        "Update your display name or profile photo. Email cannot be changed.";


    if (!E.settingsDialog.open) {

        E.settingsDialog.showModal();

    }

}


/* =========================================================
   22. DARK / LIGHT THEME ENGINE

   Session-only in this phase.
   No persistent storage or Firebase write.
========================================================= */
// =====================================================
// NOTESMATE 3.3
// ACCOUNT BASED THEME STORAGE
// =====================================================

function nmGetSavedTheme(uid) {

    if (!uid) return "dark";

    try {

        const savedTheme = localStorage.getItem(

            "notesmate_theme_" + uid

        );

        return savedTheme === "light"

            ? "light"

            : "dark";

    } catch {

        return "dark";

    }

}


function nmSaveTheme(uid, theme) {

    if (!uid) return;

    try {

        localStorage.setItem(

            "notesmate_theme_" + uid,

            theme === "light"

                ? "light"

                : "dark"

        );

    } catch {

        // Continue if browser storage is unavailable.

    }

}
function applyTheme(theme) {

    if (!isAvailable()) return;

    state.theme =

        theme === "light"

            ? "light"

            : "dark";
    // Save selected theme for current student

    nmSaveTheme(

        state.user?.uid,

        state.theme

    );
    E.workspace.dataset.spTheme =

        state.theme;

    E.header.dataset.spTheme =

        state.theme;

    E.toastRegion.dataset.spTheme =

        state.theme;

    document.querySelectorAll(

        ".sp-dialog"

    ).forEach(dialog => {

        dialog.dataset.spTheme =

            state.theme;

    });

    document.querySelectorAll(

        "[data-sp-theme-choice]"

    ).forEach(button => {

        button.setAttribute(

            "aria-pressed",

            String(

                button.dataset.spThemeChoice ===

                state.theme

            )

        );

    });

}


/* =========================================================
   23. SUCCESS / ERROR TOASTS
========================================================= */

function clearToasts() {

    for (const timer of state.toastTimers) {

        clearTimeout(timer);

    }

    state.toastTimers.clear();

    E.toastRegion.replaceChildren();

}


export function studentPortalToast(

    message,

    type = "info"

) {

    if (!isAvailable()) return;

    clearToasts();

    const kind =

        ["success", "error", "info"].includes(type)

            ? type

            : "info";

    const toast = createElement(

        "div",

        "sp-toast"

    );

    toast.dataset.state = kind;

    const symbol = createIcon(

        kind === "success" ? "check" : kind,

        19

    );

    symbol.className = "sp-toast-icon";

    toast.append(

        symbol,

        createElement(

            "span",

            "",

            String(message).slice(0, 300)

        )

    );

    E.toastRegion.append(toast);

    const exitTimer = setTimeout(() => {

        state.toastTimers.delete(exitTimer);

        if (!toast.isConnected) return;

        toast.classList.add("is-exiting");

        const removeTimer = setTimeout(() => {

            toast.remove();

            state.toastTimers.delete(removeTimer);

        }, reducedMotion() ? 0 : 300);

        state.toastTimers.add(removeTimer);

    }, CONFIG.toastDuration - 300);

    state.toastTimers.add(exitTimer);

}


/* =========================================================
   24. DIALOG SAFETY AND COMMON EVENTS
========================================================= */

function closePrivateDialogs() {

    [

        E.taskDialog,

        E.notificationDialog,

        E.settingsDialog,

        state.requestDialog

    ].forEach(dialog => {

        if (dialog?.open) {

            dialog.close();

        }

    });

    if (state.requestDialog) {

        state.requestDialog.remove();

        state.requestDialog = null;

    }

}


/* =========================================================
   25. TEMPORARY DISABLED FEATURES
========================================================= */


function preparePendingFeatures() {

    E.saveProfile.disabled = true;

    E.choosePhoto.disabled = false;

    E.removePhoto.disabled = true;

    E.displayName.readOnly = false;

    E.email.readOnly = true;

    E.unreadCount.hidden = true;

}



/* =========================================================
   26. CONTROLLER INITIALISATION
========================================================= */

export function initialiseStudentPortal({

    isSessionReady

}) {

    if (state.initialized) return;

    if (typeof isSessionReady !== "function") {

        throw new Error(

            "Student Portal requires a verified session guard."

        );

    }

    if (

        !E.workspace ||

        !E.content ||

        !E.sidebar ||

        !E.navigation

    ) {

        throw new Error(

            "Student Portal HTML structure is incomplete."

        );

    }

    state.sessionGuard = isSessionReady;

    state.initialized = true;
    initialiseStudentTasks({

        isSessionReady: isAvailable,

        showToast: studentPortalToast

    });

    buildNavigation();

    preparePendingFeatures();

    setSidebarAvailability();

    E.menu.addEventListener(

        "click",

        () => {

            if (state.sidebarOpen) {

                closeSidebar();

            } else {

                openSidebar();

            }

        }

    );

    E.closeMenu.addEventListener(

        "click",

        () => closeSidebar()

    );

    E.backdrop.addEventListener(

        "click",

        () => closeSidebar()

    );

    E.notificationButton.addEventListener(

        "click",

        openNotifications

    );

    E.settingsButton.addEventListener(

        "click",

        openSettings

    );

    E.sidebarSettings.addEventListener(

        "click",

        openSettings

    );

    $("profileBtn").addEventListener(

        "click",

        () => closeSidebar()

    );

    $("logout").addEventListener(

        "click",

        () => closeSidebar()

    );

    document.querySelectorAll(

        "[data-sp-close]"

    ).forEach(button => {

        button.addEventListener("click", () => {

            const dialog = $(

                button.dataset.spClose

            );

            if (dialog?.open) {

                dialog.close();

            }

        });

    });

    document.querySelectorAll(

        "[data-sp-theme-choice]"

    ).forEach(button => {

        button.addEventListener(

            "click",

            () => {

                if (!isAvailable()) return;

                applyTheme(

                    button.dataset.spThemeChoice

                );

            }

        );

    });

    sp91InitialiseProfileEditor();
    E.taskForm.addEventListener(

        "submit",

        event => {

            if (E.addTask.disabled) {

                event.preventDefault();

            }

        }

    );

    document.addEventListener(

        "keydown",

        handleSidebarKeyboard

    );

    mobileQuery.addEventListener(

        "change",

        () => {

            closeSidebar({

                restoreFocus: false

            });

            setSidebarAvailability();

        }

    );

    document.addEventListener(

        "visibilitychange",

        () => {

            if (document.hidden) {

                stopPageAnimation();

                stopRevealObserver();

            } else if (isAvailable()) {

                setupScrollReveals();

            }

        }

    );

    console.info(

        "[NotesMate] Student Portal controller ready."

    );

}


/* =========================================================
   27. SECURE STUDENT WORKSPACE RENDERING

   Called only by the existing authenticated script.js.
========================================================= */

export function renderStudentPortal({

    profile,

    user,

    section = "all"

}) {

    if (

        !state.initialized ||

        !state.sessionGuard?.() ||

        !user ||

        !user.uid

    ) {

        clearStudentPortal();

        return false;

    }

    const context =

        getStudentAcademicContext(profile);

    if (!context) {

        clearStudentPortal();

        return false;

    }

    const newSession =

        !state.active ||

        state.user?.uid !== user.uid;

    // =====================================================
    // RESTORE PREVIOUSLY SELECTED THEME
    // =====================================================

    if (newSession) {

        clearStudentPortal();

        state.theme = nmGetSavedTheme(

            user.uid

        );

    }

    state.active = true;

    state.user = user;

    state.profile = profile;
    nmRenderBadge(profile?.plan);

    state.context = context;
    activateStudentTasks(user);

    const definition = SECTIONS.find(

        item => item.id === section

    );

    const page = definition

        ? definition.id

        : "all";

    const key = [

        user.uid,

        context.courseId,

        context.semester,

        page

    ].join("|");

    const needsRender =

        state.renderKey !== key;

    state.activePage = page;

    renderIdentity();

    applyTheme(state.theme);

    updateNavigation(page);

    closeSidebar({

        restoreFocus: true

    });

    if (!needsRender) {

        return true;

    }

    stopRevealObserver();

    stopPageAnimation();

    closePrivateDialogs();

    stopReader();
    stopAcademic();
    state.renderKey = key;

    if (page === "all") {

        renderOverview();

    } else {

        renderAcademicSection(definition);

    }

    animatePage();

    return true;

}


/* =========================================================
   28. PRIVATE SESSION CLEANUP

   Must run whenever script.js clears private student UI.
========================================================= */

export function clearStudentPortal() {
    sp91ClearProfileEditor();

    if (!state.initialized) return;

    stopReader();
    stopAcademic();
    state.active = false;
    clearStudentTasks();

    stopRevealObserver();

    stopPageAnimation();

    clearToasts();

    closeSidebar({

        restoreFocus: false

    });

    closePrivateDialogs();

    state.user = null;

    state.profile = null;

    state.context = null;

    state.activePage = null;

    state.renderKey = null;

    state.theme = "dark";

    E.workspace.dataset.spTheme = "dark";

    E.header.dataset.spTheme = "dark";

    E.toastRegion.dataset.spTheme = "dark";

    document.querySelectorAll(

        ".sp-dialog"

    ).forEach(dialog => {

        dialog.dataset.spTheme = "dark";

    });

    E.content.replaceChildren();

    E.overview.hidden = true;

    E.course.textContent = "";

    E.semester.textContent = "";

    E.studentName.textContent = "Student";

    E.welcomeName.textContent = "Student";

    E.sidebarAvatar.textContent = "S";

    E.settingsAvatar.textContent = "S";

    E.displayName.value = "";

    E.email.value = "";

    E.photoInput.value = "";

    E.taskForm.reset();

    E.taskList.replaceChildren(

        createElement(

            "div",

            "sp-task-empty",

            "Your study planner will appear here."

        )

    );

    E.taskProgress.value = 0;

    E.taskProgressText.textContent = "—";

    $("spTaskFormStatus").textContent = "";

    E.profileStatus.textContent = "";

    E.unreadCount.hidden = true;

    E.unreadCount.textContent = "";

    E.navigation.querySelectorAll(

        "[data-section]"

    ).forEach(button => {

        button.classList.remove("active");

        button.removeAttribute("aria-current");

    });

    E.overlay.hidden = true;

    E.overlayTitle.textContent = "";

    E.overlayMessage.textContent = "";

    E.overlayProgress.classList.remove(

        "sp-progress-2s",

        "sp-progress-3s"

    );

    preparePendingFeatures();

}
/* =====================================================
   NOTESMATE — SP9.1
   STUDENT PROFILE EDITOR
===================================================== */

let sp91DraftPhoto = "";

let sp91Saving = false;

let sp91Processing = false;

let sp91EditorVersion = 0;

let sp91Initialised = false;


/* PROFILE STATUS */

function sp91Status(message, type = "normal") {

    E.profileStatus.textContent = message;

    E.profileStatus.dataset.state = type;

}


/* UPDATE BUTTON AVAILABILITY */

function sp91UpdateControls() {

    const name = E.displayName.value.trim();

    const currentName = getStudentName();

    const currentPhoto = state.profile?.photo || "";

    const changed =

        name !== currentName ||

        sp91DraftPhoto !== currentPhoto;


    const busy = sp91Saving || sp91Processing;


    E.saveProfile.disabled =

        busy ||

        !changed ||

        !name ||

        name.length > 100;


    E.choosePhoto.disabled = busy;

    E.removePhoto.disabled =

        busy || !sp91DraftPhoto;

    E.displayName.readOnly = busy;

    E.email.readOnly = true;

    E.photoInput.disabled = busy;


    E.saveProfile.textContent =

        sp91Saving

            ? "Saving..."

            : "Save Profile";

}


/* RESET DRAFT */

function sp91ResetDraft() {

    sp91EditorVersion++;

    sp91Processing = false;

    sp91DraftPhoto = state.profile?.photo || "";

    E.photoInput.value = "";

    E.displayName.value = getStudentName();


    renderAvatar(

        E.settingsAvatar,

        getStudentName(),

        sp91DraftPhoto

    );


    sp91UpdateControls();

}


/* CLEAR PRIVATE PROFILE DATA */

function sp91ClearProfileEditor() {

    sp91EditorVersion++;

    sp91DraftPhoto = "";

    sp91Saving = false;

    sp91Processing = false;

    E.photoInput.value = "";

    E.photoInput.disabled = false;

    E.settingsAvatar.replaceChildren();

    E.sidebarAvatar.replaceChildren();

    E.saveProfile.textContent = "Save Profile";

    E.saveProfile.disabled = true;

}


/* PROFILE PHOTO COMPRESSION */

async function sp91CompressPhoto(file) {

    const allowedTypes = [

        "image/jpeg",

        "image/png",

        "image/webp"

    ];


    if (!allowedTypes.includes(file.type)) {

        throw new Error(

            "Please select a JPG, PNG or WebP image."

        );

    }


    if (file.size > 5 * 1024 * 1024) {

        throw new Error(

            "Photo size must be below 5 MB."

        );

    }


    const url = URL.createObjectURL(file);

    const image = new Image();


    try {

        image.src = url;

        await image.decode();


        if (

            !image.naturalWidth ||

            !image.naturalHeight ||

            image.naturalWidth *
            image.naturalHeight > 25000000

        ) {

            throw new Error(

                "Please select a smaller image."

            );

        }


        const canvas =
            document.createElement("canvas");


        canvas.width = 160;

        canvas.height = 160;


        const context = canvas.getContext("2d");


        if (!context) {

            throw new Error(

                "Unable to process this image."

            );

        }


        const size = Math.min(

            image.naturalWidth,

            image.naturalHeight

        );


        const x =
            (image.naturalWidth - size) / 2;

        const y =
            (image.naturalHeight - size) / 2;


        context.imageSmoothingEnabled = true;

        context.imageSmoothingQuality = "high";


        context.fillStyle = "#171b34";

        context.fillRect(0, 0, 160, 160);


        context.drawImage(

            image,

            x,

            y,

            size,

            size,

            0,

            0,

            160,

            160

        );


        let photo = canvas.toDataURL(

            "image/jpeg",

            .82

        );


        if (photo.length > 60000) {

            photo = canvas.toDataURL(

                "image/jpeg",

                .60

            );

        }


        if (

            photo.length > 60000 ||

            !photo.startsWith("data:image/jpeg;base64,")

        ) {

            throw new Error(

                "Unable to compress this photo."

            );

        }


        return photo;


    } finally {

        URL.revokeObjectURL(url);

    }

}


/* PHOTO SELECTION */

async function sp91SelectPhoto() {

    if (

        !isAvailable() ||

        sp91Saving ||

        sp91Processing

    ) return;


    const file = E.photoInput.files?.[0];

    if (!file) return;


    const version = sp91EditorVersion;

    const user = state.user;


    sp91Processing = true;

    sp91UpdateControls();


    sp91Status(

        "Preparing your photo...",

        "loading"

    );


    try {

        const photo =
            await sp91CompressPhoto(file);


        if (

            !isAvailable() ||

            state.user !== user ||

            version !== sp91EditorVersion ||

            !E.settingsDialog.open

        ) return;


        sp91DraftPhoto = photo;


        renderAvatar(

            E.settingsAvatar,

            E.displayName.value,

            photo

        );


        sp91Status(

            "Photo ready. Click Save Profile to apply.",

            "success"

        );


    } catch (error) {

        if (

            version !== sp91EditorVersion ||

            state.user !== user

        ) return;


        sp91Status(

            error.message ||

            "Unable to process this photo.",

            "error"

        );


    } finally {

        if (version === sp91EditorVersion) {

            sp91Processing = false;

            E.photoInput.value = "";

            sp91UpdateControls();

        }

    }

}


/* SAVE PROFILE TO FIRESTORE */

async function sp91SaveProfile(event) {

    event.preventDefault();


    if (

        !isAvailable() ||

        sp91Saving ||

        sp91Processing ||

        E.saveProfile.disabled

    ) return;


    const name = E.displayName.value.trim();


    if (

        !name ||

        name.length > 100

    ) {

        sp91Status(

            "Enter a valid display name.",

            "error"

        );

        return;

    }


    const user = state.user;

    const profile = state.profile;

    const photo = sp91DraftPhoto;


    const changes = {};


    if (name !== getStudentName()) {

        changes.name = name;

    }


    if (photo !== (profile.photo || "")) {

        changes.photo = photo;

    }


    if (!Object.keys(changes).length) return;


    sp91Saving = true;

    sp91UpdateControls();


    sp91Status(

        "Saving your profile...",

        "loading"

    );


    try {

        const reference = profileDocument(

            profileDatabase,

            "users",

            user.uid

        );


        await updateStudentProfile(

            reference,

            changes

        );


        if (

            !isAvailable() ||

            state.user !== user ||

            state.profile !== profile

        ) return;


        Object.assign(profile, changes);


        renderIdentity();


        sp91DraftPhoto = profile.photo || "";


        sp91Status(

            "Profile updated successfully.",

            "success"

        );


    } catch (error) {

        if (

            !isAvailable() ||

            state.user !== user

        ) return;


        console.error(

            "Profile update failed:",

            error.code

        );


        sp91Status(

            error.code === "permission-denied"

                ? "Profile update denied. Check Firestore rules."

                : "Unable to save. Please try again.",

            "error"

        );


    } finally {

        if (state.user === user) {

            sp91Saving = false;

            sp91UpdateControls();

        }

    }

}


/* INITIALISE PROFILE CONTROLS */

function sp91InitialiseProfileEditor() {

    if (sp91Initialised) return;

    sp91Initialised = true;


    const shortcut =
        document.getElementById("spProfileShortcut");


    shortcut?.addEventListener(

        "click",

        openSettings

    );


    shortcut?.addEventListener(

        "keydown",

        event => {

            if (

                event.key === "Enter" ||

                event.key === " "

            ) {

                event.preventDefault();

                openSettings();

            }

        }

    );


    /* PHOTO PICKER */

    function choosePhoto() {

        if (

            !isAvailable() ||

            sp91Saving ||

            sp91Processing

        ) return;


        E.photoInput.click();

    }


    E.choosePhoto.addEventListener(

        "click",

        choosePhoto

    );


    E.settingsAvatar.setAttribute(

        "role",

        "button"

    );

    E.settingsAvatar.tabIndex = 0;


    E.settingsAvatar.setAttribute(

        "aria-label",

        "Choose profile photo"

    );


    E.settingsAvatar.addEventListener(

        "click",

        choosePhoto

    );


    E.settingsAvatar.addEventListener(

        "keydown",

        event => {

            if (

                event.key === "Enter" ||

                event.key === " "

            ) {

                event.preventDefault();

                choosePhoto();

            }

        }

    );


    E.photoInput.addEventListener(

        "change",

        sp91SelectPhoto

    );


    /* REMOVE PHOTO */

    E.removePhoto.addEventListener(

        "click",

        () => {

            if (

                !isAvailable() ||

                sp91Saving ||

                sp91Processing

            ) return;


            sp91DraftPhoto = "";

            E.photoInput.value = "";


            renderAvatar(

                E.settingsAvatar,

                E.displayName.value || "Student",

                ""

            );


            sp91Status(

                "Click Save Profile to remove your photo."

            );


            sp91UpdateControls();

        }

    );


    /* DISPLAY NAME EDITING */

    E.displayName.addEventListener(

        "input",

        () => {

            if (!isAvailable()) return;


            if (!sp91DraftPhoto) {

                renderAvatar(

                    E.settingsAvatar,

                    E.displayName.value || "Student",

                    ""

                );

            }


            sp91UpdateControls();

        }

    );


    /* FORM SUBMISSION */

    document.getElementById(

        "spProfileForm"

    ).addEventListener(

        "submit",

        sp91SaveProfile

    );


    /* DISCARD UNSAVED PREVIEW */

    E.settingsDialog.addEventListener(

        "close",

        () => {

            sp91EditorVersion++;

            sp91Processing = false;

            sp91DraftPhoto = "";

            E.photoInput.value = "";

        }

    );

}
/* =========================================
   NOTESMATE V3.6
   HEADER AND SETTINGS UPGRADE
========================================= */
/* ==========================================
   NOTESMATE MEMBERSHIP BADGES
========================================== */

/* ==========================================
   NOTESMATE 5.2
   PREMIUM MEMBERSHIP ICONS
========================================== */

function nmRenderBadge(plan) {

    const bell = document.getElementById(
        "spNotificationBtn"
    );

    if (!bell) return;

    const key = String(plan || "")
        .trim()
        .toLowerCase();

    let tier = "basic";

    if (key === "ultra") {

        tier = "ultra";

    } else if (
        key === "premium" ||
        key === "pro"
    ) {

        tier = "premium";
    }

    const badge =
        document.getElementById("nmMember") ||
        document.createElement("span");

    badge.id = "nmMember";

    badge.dataset.tier = tier;

    const names = {

        basic: "Lite",
        premium: "Pro",
        ultra: "Ultra"

    };

    badge.setAttribute(
        "aria-label",
        names[tier] + " membership"
    );

    badge.setAttribute("role", "button");

    badge.setAttribute("tabindex", "0");

    badge.setAttribute(
        "aria-haspopup",
        "dialog"
    );

    badge.setAttribute(
        "aria-controls",
        "nmPlans"
    );

    badge.setAttribute(
        "aria-label",
        names[tier] + " membership — Compare plans"
    );

    badge.style.setProperty(
        "pointer-events",
        "auto",
        "important"
    );

    badge.style.setProperty(
        "cursor",
        "pointer",
        "important"
    );

    badge.title = names[tier] + " Membership";

    const icons = {

        /* =====================================
           LITE — EMERALD CRYSTAL
        ===================================== */

        basic: `

            <svg
                class="nm52BadgeIcon nm52LiteIcon"
                viewBox="0 0 64 64"
                fill="none"
                aria-hidden="true"
            >

                <defs>

                    <linearGradient
                        id="nm52LiteGradient"
                        x1="0%"
                        y1="0%"
                        x2="100%"
                        y2="100%"
                    >

                        <stop offset="0%"
                            stop-color="#ffffff"/>

                        <stop offset="30%"
                            stop-color="#72ffdb"/>

                        <stop offset="65%"
                            stop-color="#00c997"/>

                        <stop offset="100%"
                            stop-color="#006b54"/>

                    </linearGradient>

                </defs>

                <path
                    d="
                    M32 3
                    C36 22 42 28 61 32
                    C42 36 36 42 32 61
                    C28 42 22 36 3 32
                    C22 28 28 22 32 3Z
                    "
                    fill="url(#nm52LiteGradient)"
                    stroke="#acffe7"
                    stroke-width="1.5"
                />

                <path
                    d="M32 5L32 59M5 32H59"
                    stroke="#dffff6"
                    stroke-width="1"
                    opacity=".8"
                />

                <path
                    d="M32 5L38 26L59 32L38 38L32 59"
                    fill="#ffffff"
                    opacity=".18"
                />

            </svg>

        `,

        /* =====================================
           PRO — SAPPHIRE DIAMOND
        ===================================== */

        premium: `

            <svg
                class="nm52BadgeIcon nm52ProIcon"
                viewBox="0 0 64 64"
                fill="none"
                aria-hidden="true"
            >

                <defs>

                    <linearGradient
                        id="nm52ProGradient"
                        x1="0%"
                        y1="0%"
                        x2="100%"
                        y2="100%"
                    >

                        <stop offset="0%"
                            stop-color="#e8fcff"/>

                        <stop offset="30%"
                            stop-color="#59d9ff"/>

                        <stop offset="65%"
                            stop-color="#1877ff"/>

                        <stop offset="100%"
                            stop-color="#3126ba"/>

                    </linearGradient>

                </defs>

                <path
                    d="M5 23L18 8H46L59 23L32 57Z"
                    fill="url(#nm52ProGradient)"
                    stroke="#a5edff"
                    stroke-width="2"
                    stroke-linejoin="round"
                />

                <path
                    d="M5 23H59L32 57Z"
                    fill="#1742ba"
                    opacity=".35"
                />

                <path
                    d="M18 8L32 23L46 8
                       M5 23H59
                       M18 23L32 57L46 23
                       M18 8L18 23
                       M46 8L46 23"
                    stroke="#b5efff"
                    stroke-width="1.4"
                    stroke-linejoin="round"
                />

                <path
                    d="M18 23L32 23L32 57Z"
                    fill="#7bdeff"
                    opacity=".55"
                />

                <path
                    class="nm52ProShine"
                    d="M18 8L32 23L46 8Z"
                    fill="#ffffff"
                    opacity=".7"
                />

            </svg>

        `,

        /* =====================================
           ULTRA — ROYAL CRYSTAL CROWN
        ===================================== */

        ultra: `

            <svg
                class="nm52BadgeIcon nm52UltraIcon"
                viewBox="0 0 80 70"
                fill="none"
                aria-hidden="true"
            >

                <defs>

                    <linearGradient
                        id="nm52CrownPurple"
                        x1="0%"
                        y1="0%"
                        x2="100%"
                        y2="100%"
                    >

                        <stop offset="0%"
                            stop-color="#f5d0ff"/>

                        <stop offset="30%"
                            stop-color="#b867ff"/>

                        <stop offset="65%"
                            stop-color="#7022bf"/>

                        <stop offset="100%"
                            stop-color="#330565"/>

                    </linearGradient>

                    <linearGradient
                        id="nm52CrownGold"
                        x1="0%"
                        y1="0%"
                        x2="100%"
                        y2="0%"
                    >

                        <stop offset="0%"
                            stop-color="#b77928"/>

                        <stop offset="25%"
                            stop-color="#ffe9ac"/>

                        <stop offset="50%"
                            stop-color="#ffffff"/>

                        <stop offset="75%"
                            stop-color="#f8c868"/>

                        <stop offset="100%"
                            stop-color="#b77928"/>

                    </linearGradient>

                </defs>

                <!-- FIXED CROWN BODY -->

                <g class="nm52CrownBody">

                    <path
                        d="
                        M6 17
                        L24 30
                        L40 5
                        L56 30
                        L74 17
                        L65 51
                        Q40 57 15 51
                        Z
                        "
                        fill="url(#nm52CrownPurple)"
                        stroke="url(#nm52CrownGold)"
                        stroke-width="2.3"
                        stroke-linejoin="round"
                    />

                    <path
                        d="M6 17L24 30L15 51Z"
                        fill="#dcb0ff"
                        opacity=".55"
                    />

                    <path
                        d="M24 30L40 5L40 47Z"
                        fill="#e4baff"
                        opacity=".38"
                    />

                    <path
                        d="M40 5L56 30L40 47Z"
                        fill="#8129d6"
                        opacity=".85"
                    />

                    <path
                        d="M56 30L74 17L65 51Z"
                        fill="#ce8aff"
                        opacity=".45"
                    />

                    <path
                        d="
                        M15 51L24 30L40 47
                        L56 30L65 51
                        M24 30L40 5L56 30
                        "
                        stroke="#edd3ff"
                        stroke-width="1"
                        opacity=".75"
                    />

                    <path
                        d="M40 22L47 32L40 42L33 32Z"
                        fill="#f2c9ff"
                        stroke="#fff1c6"
                        stroke-width="1.4"
                    />

                    <path
                        d="M40 22L40 42L33 32Z"
                        fill="#9850ef"
                    />

                    <circle
                        cx="40"
                        cy="5"
                        r="2.5"
                        fill="#fff1b0"
                    />

                    <circle
                        cx="6"
                        cy="17"
                        r="2"
                        fill="#ffe6a3"
                    />

                    <circle
                        cx="74"
                        cy="17"
                        r="2"
                        fill="#ffe6a3"
                    />

                </g>

                <!-- GOLDEN CROWN BASE -->

                <ellipse
                    cx="40"
                    cy="54"
                    rx="26"
                    ry="6"
                    fill="#53148b"
                    stroke="url(#nm52CrownGold)"
                    stroke-width="2.5"
                />

                <!-- ROTATING GOLDEN LIGHT -->

                <ellipse
                    class="nm52CrownBase"
                    cx="40"
                    cy="54"
                    rx="26"
                    ry="6"
                    pathLength="100"
                    fill="none"
                    stroke="#fff4c4"
                    stroke-width="3"
                    stroke-linecap="round"
                    stroke-dasharray="16 34 16 34"
                />

                <!-- CENTER BASE REFLECTION -->

                <ellipse
                    cx="40"
                    cy="54"
                    rx="17"
                    ry="2"
                    fill="#e5acff"
                    opacity=".5"
                />

            </svg>

        `
    };

    badge.innerHTML = icons[tier];

    bell.after(badge);
}
function nm36UpgradeStudentLayout() {

    const premiumButton =
        document.getElementById("premiumBtn");

    const settingsButton =
        document.getElementById("spHeaderSettings");

    const settingsDialog =
        document.getElementById("spSettingsDialog");

    const changeCourseButton =
        document.getElementById("profileBtn");

    const logoutButton =
        document.getElementById("logout");


    /* =====================================
       MOVE PREMIUM BUTTON TO HEADER
    ===================================== */

    if (

        premiumButton &&

        settingsButton

    ) {

        settingsButton.before(premiumButton);

        premiumButton.replaceChildren();

        const plusLabel =
            document.createElement("span");

        plusLabel.textContent = "✦ Plus";

        const price =
            document.createElement("span");

        price.className = "nm-plus-price";

        price.textContent = "· ₹119";

        premiumButton.append(

            plusLabel,

            price

        );

        premiumButton.setAttribute(

            "aria-label",

            "NotesMate Plus membership ₹119 per month"

        );

        premiumButton.title =

            "Explore NotesMate Plus";

    }


    /* =====================================
       SETTINGS ACCOUNT SECTION
    ===================================== */

    if (

        settingsDialog &&

        changeCourseButton &&

        logoutButton &&

        !settingsDialog.querySelector(

            ".nm-account-section"

        )

    ) {

        const section =
            document.createElement("section");

        section.className =
            "nm-account-section";

        const heading =
            document.createElement("h3");

        heading.textContent =
            "Account Management";

        const description =
            document.createElement("p");

        description.className =
            "nm-account-description";

        description.textContent =

            "Manage your academic preferences and account session.";

        const actions =
            document.createElement("div");

        actions.className =
            "nm-account-actions";


        /* CHANGE COURSE */

        changeCourseButton.setAttribute(

            "aria-label",

            "Change course and semester"

        );

        const courseLabel =

            changeCourseButton.querySelector("span");

        if (courseLabel) {

            courseLabel.textContent =

                "Change Course & Semester";

        }


        /* LOG OUT */

        const logoutLabel =

            logoutButton.querySelector("span");

        if (logoutLabel) {

            logoutLabel.textContent = "Log Out";

        }


        /* CLOSE SETTINGS BEFORE EXISTING ACTION */

        function closeSettingsFirst() {

            if (settingsDialog.open) {

                settingsDialog.close();

            }

        }

        changeCourseButton.addEventListener(

            "click",

            closeSettingsFirst,

            true

        );

        logoutButton.addEventListener(

            "click",

            closeSettingsFirst,

            true

        );


        /* MOVE EXISTING BUTTONS */

        actions.append(

            changeCourseButton,

            logoutButton

        );

        section.append(

            heading,

            description,

            actions

        );

        settingsDialog.append(section);

    }

}


/* =========================================
   INITIALISE UPGRADED LAYOUT
========================================= */

if (document.readyState === "loading") {

    document.addEventListener(

        "DOMContentLoaded",

        nm36UpgradeStudentLayout,

        { once: true }

    );

} else {

    nm36UpgradeStudentLayout();

}

/* END — SP9.1 PROFILE EDITOR */


/* =========================================================
   END — NOTESMATE STUDENT PORTAL CONTROLLER
   SP3
========================================================= */



