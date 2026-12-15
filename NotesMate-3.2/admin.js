
/* =========================================================
   NOTESMATE — ADMIN COMMAND CENTER
   PHASE 3.2.3 — DASHBOARD NAVIGATION CONTROLLER

   THEME:
   Crimson Red + Obsidian Black

   RESPONSIBILITIES:
   - Dashboard navigation
   - SVG icon rendering
   - Mobile sidebar
   - Workspace lifecycle
   - Quick actions
   - Session-based interface reset

   Authentication remains controlled by admin-auth.js.
   Database authorization remains controlled by
   Firebase Security Rules.
========================================================= */

"use strict";


/* =========================================================
   01. DASHBOARD CONFIGURATION
========================================================= */

const CONFIG = Object.freeze({

    mobileBreakpoint: 900,

    defaultPage: "dashboard",

    animationDuration: 350,

    debug: false

});


/* =========================================================
   02. PROFESSIONAL SVG ICON LIBRARY

   Local inline SVG icons.
   No external CDN or icon library required.
========================================================= */

const ICONS = Object.freeze({

    dashboard: `
        <rect x="3" y="3" width="7" height="7" rx="1.3"/>
        <rect x="14" y="3" width="7" height="7" rx="1.3"/>
        <rect x="3" y="14" width="7" height="7" rx="1.3"/>
        <rect x="14" y="14" width="7" height="7" rx="1.3"/>
    `,

    analytics: `
        <path d="M3 3v18h18"/>
        <rect x="7" y="12" width="3" height="6" rx=".7"/>
        <rect x="12" y="8" width="3" height="10" rx=".7"/>
        <rect x="17" y="4" width="3" height="14" rx=".7"/>
    `,

    courses: `
        <path d="m2 10 10-6 10 6-10 6-10-6Z"/>
        <path d="M6 13v5c3 3 9 3 12 0v-5"/>
        <path d="M22 10v7"/>
    `,

    subjects: `
        <path d="M4 3h12a3 3 0 0 1 3 3v15H7a3 3 0 0 1-3-3V3Z"/>
        <path d="M4 17h15"/>
        <path d="M8 7h7M8 11h7"/>
    `,

    upload: `
        <path d="M12 16V3"/>
        <path d="m7 8 5-5 5 5"/>
        <path d="M4 15v5a1 1 0 0 0 1 1h14a1 1 0 0 0 1-1v-5"/>
    `,

    library: `
        <rect x="3" y="4" width="5" height="16" rx="1"/>
        <rect x="10" y="4" width="5" height="16" rx="1"/>
        <path d="m17 5 4-1 3 15-4 1Z" transform="translate(-1 0)"/>
        <path d="M5 8h1M12 8h1"/>
    `,

    notifications: `
        <path d="M18 8a6 6 0 0 0-12 0c0 7-3 7-3 9h18c0-2-3-2-3-9"/>
        <path d="M10 21h4"/>
    `,

    students: `
        <circle cx="9" cy="7" r="3"/>
        <path d="M3 21v-3a6 6 0 0 1 12 0v3"/>
        <path d="M16 4a3 3 0 0 1 0 6"/>
        <path d="M17 14a5 5 0 0 1 4 5v2"/>
    `,

    memberships: `
        <path d="m3 6 5 5 4-8 4 8 5-5-2 12H5L3 6Z"/>
        <path d="M5 21h14"/>
    `,

    orders: `
        <rect x="3" y="7" width="18" height="14" rx="2"/>
        <path d="M8 8V5a4 4 0 0 1 8 0v3"/>
        <path d="M8 12h.01M16 12h.01"/>
    `,

    drafts: `
        <path d="M5 3h9l5 5v13H5Z"/>
        <path d="M14 3v6h5"/>
        <path d="M8 13h8M8 17h6"/>
    `,

    security: `
        <path d="m12 2 9 4v6c0 5-4 8-9 10-5-2-9-5-9-10V6l9-4Z"/>
        <path d="m8 12 3 3 5-6"/>
    `,

    settings: `
        <circle cx="12" cy="12" r="3"/>
        <path d="M12 2v3M12 19v3M2 12h3M19 12h3"/>
        <path d="m5 5 2 2m10 10 2 2M5 19l2-2M17 7l2-2"/>
        <circle cx="12" cy="12" r="7"/>
    `,

    menu: `
        <path d="M4 6h16M4 12h16M4 18h16"/>
    `,

    close: `
        <path d="m6 6 12 12M18 6 6 18"/>
    `,

    arrow: `
        <path d="M5 12h14"/>
        <path d="m12 5 7 7-7 7"/>
    `,

    refresh: `
        <path d="M20 7v5h-5"/>
        <path d="M20 12a8 8 0 1 0-2.4 5.7"/>
    `,

    development: `
        <rect x="3" y="4" width="18" height="16" rx="2"/>
        <path d="m7 9 3 3-3 3M13 15h4"/>
    `,

    info: `
        <circle cx="12" cy="12" r="9"/>
        <path d="M12 11v5"/>
        <path d="M12 7h.01"/>
    `

});


/* =========================================================
   03. ADMIN MODULE DEFINITIONS
========================================================= */
// =====================================================
// PHASE 5.0
// NOTESMATE QUESTION BANK SIDEBAR
// =====================================================

const bankAnchor = document.querySelector(

    '.nm-nav-link[data-admin-page="library"]'

);


if (

    bankAnchor &&

    !document.querySelector(

        '.nm-nav-link[data-admin-page="bank"]'

    )

) {

    bankAnchor.insertAdjacentHTML(

        "afterend",

        `

      <!-- IMPORTANT QUESTIONS BANK -->

      <button
        type="button"
        class="nm-nav-link"
        data-admin-page="bank"
      >

        <span class="nm-nav-icon"></span>

        <span>Important Questions</span>

      </button>


      <!-- STUDENT CONTENT REQUESTS -->

      <button
        type="button"
        class="nm-nav-link"
        data-admin-page="requests"
      >

        <span class="nm-nav-icon"></span>

        <span>Content Requests</span>

      </button>

    `

    );

}


// =====================================================
// END OF QUESTION BANK SIDEBAR
// =====================================================
const PAGES = Object.freeze({
    // ============================================
    // IMPORTANT QUESTIONS BANK
    // ============================================

    bank: {

        title: "Important Questions",

        description:

            "Create, manage and publish exam-oriented question banks with detailed solutions and diagrams.",

        icon: "library"

    },


    // ============================================
    // STUDENT CONTENT REQUESTS
    // ============================================

    requests: {

        title: "Content Requests",

        description:

            "Review student requests, identify missing topics and manage new question requirements.",

        icon: "notifications"

    },

    dashboard: {

        title: "Platform Overview",

        description:
            "Manage academic resources, students and platform operations.",

        icon: "dashboard"

    },

    analytics: {

        title: "Live Analytics",

        description:
            "Monitor verified platform statistics, student registrations and academic activity.",

        icon: "analytics"

    },

    courses: {

        title: "Courses & Semesters",

        description:
            "Create and manage the academic course and semester structure.",

        icon: "courses"

    },

    subjects: {

        title: "Subjects & Units",

        description:
            "Organise academic subjects, units and learning resources.",

        icon: "subjects"

    },

    upload: {

        title: "Content Upload Studio",

        description:
            "Prepare and publish digital notes, PYQs, MST papers, End-Sem papers and practical resources.",

        icon: "upload"

    },

    library: {

        title: "Content Library",

        description:
            "Search, organise, edit and manage published academic resources.",

        icon: "library"

    },

    notifications: {

        title: "Notification Center",

        description:
            "Create announcements and deliver academic updates to eligible student portals.",

        icon: "notifications"

    },

    students: {

        title: "Student Management",

        description:
            "Manage registered student profiles, academic information and account status.",

        icon: "students"

    },

    memberships: {

        title: "Premium Memberships",

        description:
            "Manage verified premium memberships, activation and expiration information.",

        icon: "memberships"

    },

    orders: {

        title: "Service Orders",

        description:
            "Manage student service requests, order progress and delivery information.",

        icon: "orders"

    },

    drafts: {

        title: "Draft Recovery Studio",

        description:
            "Recover and prepare unpublished academic content.",

        icon: "drafts"

    },

    security: {

        title: "Security Center",

        description:
            "Manage future security monitoring, access controls and verified administrative activity.",

        icon: "security"

    },

    settings: {

        title: "Platform Settings",

        description:
            "Manage NotesMate administration and platform configuration.",

        icon: "settings"

    }

});


/* =========================================================
   04. CONTROLLER STATE
========================================================= */

const state = {

    initialized: false,

    active: false,

    activePage: null,

    sidebarOpen: false,

    destroyed: false,

    navigationGeneration: 0,

    moduleCleanup: null,

    moduleAbortController: null,

    lifecycleController: null,

    dashboardObserver: null,

    previousFocus: null

};


/* =========================================================
   05. DOM REFERENCES
========================================================= */

const E = {

    dashboard:
        document.getElementById("adminDashboard"),

    sidebar:
        document.getElementById("nmAdminSidebar"),

    navigation:
        document.getElementById("nmAdminNavigation"),

    sidebarToggle:
        document.getElementById("nmSidebarToggle"),

    sidebarBackdrop:
        document.getElementById("nmSidebarBackdrop"),

    overviewPage:
        document.getElementById("nmPageDashboard"),

    draftsPage:
        document.getElementById("nmPageDrafts"),

    moduleWorkspace:
        document.getElementById("nmModuleWorkspace"),

    moduleTitle:
        document.getElementById("nmModuleTitle"),

    moduleDescription:
        document.getElementById("nmModuleDescription"),

    moduleContent:
        document.getElementById("nmModuleContent"),

    main:
        document.querySelector(
            "#adminDashboard .nm-admin-main"
        ),

    adminIdentity:
        document.getElementById("adminIdentity"),

    logoutButton:
        document.getElementById("adminLogoutBtn")

};


/* =========================================================
   06. RESPONSIVE BREAKPOINT
========================================================= */

const mobileMedia = window.matchMedia(

    `(max-width: ${CONFIG.mobileBreakpoint}px)`

);


/* =========================================================
   07. FUTURE MODULE REGISTRY

   Future academic, student, membership and notification
   modules will register their mount functions here.
========================================================= */

const moduleRegistry = new Map();


/* =========================================================
   08. DEBUG LOGGER
========================================================= */

function debugLog(...messages) {

    if (!CONFIG.debug) {

        return;

    }

    console.info(

        "[NotesMate Dashboard]",

        ...messages

    );

}


/* =========================================================
   09. VALIDATE DASHBOARD STRUCTURE
========================================================= */

function validateElements() {

    const missing = Object.entries(E)

        .filter(([, element]) => !element)

        .map(([name]) => name);

    if (missing.length > 0) {

        console.error(

            "[NotesMate Dashboard] Missing elements:",

            missing

        );

        return false;

    }

    return true;

}


/* =========================================================
   10. SVG ICON GENERATOR

   Only predefined local SVG markup is used.
   Never insert user-provided HTML into this function.
========================================================= */

function createIcon(name, size = 20) {

    const validName = Object.prototype.hasOwnProperty.call(

        ICONS,

        name

    )

        ? name

        : "development";

    const safeSize = Math.min(

        64,

        Math.max(12, Number(size) || 20)

    );

    return `

        <svg

            xmlns="http://www.w3.org/2000/svg"

            width="${safeSize}"

            height="${safeSize}"

            viewBox="0 0 24 24"

            fill="none"

            stroke="currentColor"

            stroke-width="1.65"

            stroke-linecap="round"

            stroke-linejoin="round"

            aria-hidden="true"

            focusable="false"

        >

            ${ICONS[validName]}

        </svg>

    `;

}


/* =========================================================
   11. RENDER SIDEBAR ICONS
========================================================= */

function renderNavigationIcons() {

    const buttons = E.navigation.querySelectorAll(

        "[data-admin-page]"

    );

    buttons.forEach((button) => {

        const page = button.dataset.adminPage;

        if (!Object.hasOwn(PAGES, page)) {

            return;

        }

        const iconContainer = button.querySelector(

            ".nm-nav-icon"

        );

        if (!iconContainer) {

            return;

        }

        iconContainer.innerHTML = createIcon(

            PAGES[page].icon

        );

        iconContainer.setAttribute(

            "aria-hidden",

            "true"

        );

    });

}


/* =========================================================
   12. RENDER STATISTICS ICONS
========================================================= */

function renderStatisticsIcons() {

    const icons = [

        "students",

        "subjects",

        "memberships",

        "orders"

    ];

    const containers = E.dashboard.querySelectorAll(

        ".nm-stat-icon"

    );

    containers.forEach((container, index) => {

        container.innerHTML = createIcon(

            icons[index] || "dashboard",

            24

        );

        container.setAttribute(

            "aria-hidden",

            "true"

        );

    });

}


/* =========================================================
   13. RENDER QUICK ACTION ICONS
========================================================= */

function renderQuickActionIcons() {

    const buttons = E.dashboard.querySelectorAll(

        "[data-admin-target]"

    );

    buttons.forEach((button) => {

        const page = button.dataset.adminTarget;

        if (!Object.hasOwn(PAGES, page)) {

            return;

        }

        const iconContainer = button.querySelector(

            "span"

        );

        if (!iconContainer) {

            return;

        }

        iconContainer.innerHTML = createIcon(

            PAGES[page].icon,

            19

        );

        iconContainer.setAttribute(

            "aria-hidden",

            "true"

        );

    });

}


/* =========================================================
   14. MOBILE TOGGLE ICON
========================================================= */

function updateToggleIcon() {

    const iconContainer = E.sidebarToggle.querySelector(

        "span"

    );

    if (!iconContainer) {

        return;

    }

    iconContainer.innerHTML = createIcon(

        state.sidebarOpen ? "close" : "menu"

    );

    E.sidebarToggle.setAttribute(

        "aria-expanded",

        String(state.sidebarOpen)

    );

    E.sidebarToggle.setAttribute(

        "aria-label",

        state.sidebarOpen

            ? "Close administrator navigation"

            : "Open administrator navigation"

    );

}


/* =========================================================
   15. WORKSPACE AVAILABILITY

   This is an interface lifecycle check only.

   It does NOT replace Firebase authentication,
   Firestore rules or backend authorization.
========================================================= */

function isDashboardAvailable() {

    return Boolean(

        E.dashboard &&

        !E.dashboard.hidden &&

        !E.dashboard.hasAttribute("inert") &&

        E.logoutButton &&

        !E.logoutButton.disabled &&

        !state.destroyed &&

        !document.documentElement.classList.contains(

            "admin-booting"

        ) &&

        !document.documentElement.classList.contains(

            "admin-signing-out"

        )

    );

}


/* =========================================================
   16. ACTIVE NAVIGATION INDICATOR
========================================================= */

function updateActiveNavigation(page) {

    const buttons = E.navigation.querySelectorAll(

        "[data-admin-page]"

    );

    buttons.forEach((button) => {

        const active =

            button.dataset.adminPage === page;

        button.classList.toggle(

            "is-active",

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


/* =========================================================
   17. FOCUS HELPERS
========================================================= */

function focusElement(element) {

    if (!element || !element.isConnected) {

        return;

    }

    try {

        element.focus({

            preventScroll: true

        });

    } catch {

        element.focus();

    }

}


function focusWorkspaceHeading(workspace) {

    if (!workspace || workspace.hidden) {

        return;

    }

    const heading = workspace.querySelector("h2");

    if (!heading) {

        return;

    }

    heading.setAttribute("tabindex", "-1");

    focusElement(heading);

}


/* =========================================================
   18. OPEN MOBILE SIDEBAR
========================================================= */

function openSidebar() {

    if (

        !mobileMedia.matches ||

        !isDashboardAvailable() ||

        state.sidebarOpen

    ) {

        return;

    }

    state.previousFocus = document.activeElement;

    state.sidebarOpen = true;

    E.sidebar.removeAttribute("inert");

    E.sidebar.removeAttribute("aria-hidden");

    E.sidebarBackdrop.hidden = false;

    E.sidebarBackdrop.tabIndex = -1;

    E.dashboard.classList.add(

        "nm-sidebar-open"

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

        "Administrator navigation"

    );

    E.main.setAttribute("inert", "");

    updateToggleIcon();

    const activeButton = E.navigation.querySelector(

        ".nm-nav-link.is-active"

    );

    const firstButton = E.navigation.querySelector(

        "[data-admin-page]"

    );

    focusElement(

        activeButton || firstButton

    );

    debugLog("Mobile sidebar opened.");

}


/* =========================================================
   19. CLOSE MOBILE SIDEBAR
========================================================= */

function closeSidebar({

    restoreFocus = true

} = {}) {

    const wasOpen = state.sidebarOpen;

    state.sidebarOpen = false;

    E.dashboard.classList.remove(

        "nm-sidebar-open"

    );

    E.main.removeAttribute("inert");

    E.sidebar.removeAttribute("role");

    E.sidebar.removeAttribute("aria-modal");

    E.sidebar.removeAttribute("aria-label");

    E.sidebarBackdrop.hidden = true;

    if (

        wasOpen &&

        mobileMedia.matches &&

        isDashboardAvailable() &&

        (

            restoreFocus ||

            E.sidebar.contains(document.activeElement)

        )

    ) {

        focusElement(

            state.previousFocus?.isConnected

                ? state.previousFocus

                : E.sidebarToggle

        );

    }

    if (mobileMedia.matches) {

        E.sidebar.setAttribute("inert", "");

        E.sidebar.setAttribute(

            "aria-hidden",

            "true"

        );

    } else {

        E.sidebar.removeAttribute("inert");

        E.sidebar.removeAttribute("aria-hidden");

    }

    state.previousFocus = null;

    updateToggleIcon();

    debugLog("Mobile sidebar closed.");

}


/* =========================================================
   20. TOGGLE MOBILE SIDEBAR
========================================================= */

function toggleSidebar() {

    if (state.sidebarOpen) {

        closeSidebar();

    } else {

        openSidebar();

    }

}


/* =========================================================
   21. SIDEBAR KEYBOARD NAVIGATION
========================================================= */

function handleKeyboard(event) {

    if (

        !state.sidebarOpen ||

        !mobileMedia.matches ||

        !isDashboardAvailable()

    ) {

        return;

    }

    /*
       Existing session warning and logout dialogs
       retain their native keyboard behaviour.
    */

    if (document.querySelector("dialog[open]")) {

        return;

    }

    if (event.key === "Escape") {

        event.preventDefault();

        closeSidebar();

        return;

    }

    if (event.key !== "Tab") {

        return;

    }

    const focusable = Array.from(

        E.sidebar.querySelectorAll(

            'button:not(:disabled), a[href], input:not(:disabled), [tabindex="0"]'

        )

    ).filter((element) => {

        return element.getClientRects().length > 0;

    });

    if (focusable.length === 0) {

        event.preventDefault();

        return;

    }

    const first = focusable[0];

    const last = focusable[focusable.length - 1];

    const current = document.activeElement;

    if (!E.sidebar.contains(current)) {

        event.preventDefault();

        focusElement(

            event.shiftKey ? last : first

        );

        return;

    }

    if (event.shiftKey && current === first) {

        event.preventDefault();

        focusElement(last);

    } else if (!event.shiftKey && current === last) {

        event.preventDefault();

        focusElement(first);

    }

}


/* =========================================================
   22. RESPONSIVE LAYOUT SYNCHRONIZATION
========================================================= */

function syncResponsiveLayout() {

    closeSidebar({

        restoreFocus: false

    });

}


/* =========================================================
   23. FUTURE MODULE CLEANUP

   Removes active module listeners and cancels
   obsolete asynchronous work where supported.
========================================================= */

function cleanupActiveModule() {

    state.navigationGeneration += 1;

    if (state.moduleAbortController) {

        state.moduleAbortController.abort();

        state.moduleAbortController = null;

    }

    const cleanup = state.moduleCleanup;

    state.moduleCleanup = null;

    if (typeof cleanup === "function") {

        try {

            cleanup();

        } catch (error) {

            console.warn(

                "[NotesMate Dashboard] Module cleanup failed.",

                error

            );

        }

    }

    E.moduleContent.replaceChildren();

}


/* =========================================================
   24. HIDE ALL WORKSPACES
========================================================= */

function hideAllWorkspaces() {

    E.overviewPage.hidden = true;

    E.draftsPage.hidden = true;

    E.moduleWorkspace.hidden = true;

}


/* =========================================================
   25. SAFE PLACEHOLDER WORKSPACE

   No fake statistics.
   No false database connection status.
   No simulated publishing or membership activation.
========================================================= */

function renderModulePlaceholder(page) {

    const definition = PAGES[page];

    if (!definition) {

        return;

    }

    const container = document.createElement(

        "article"

    );

    container.className = "nm-module-empty";

    const icon = document.createElement("div");

    icon.className = "nm-module-empty-icon";

    icon.innerHTML = createIcon(

        definition.icon,

        31

    );

    icon.setAttribute("aria-hidden", "true");

    const heading = document.createElement("h3");

    heading.textContent = definition.title;

    const description = document.createElement("p");

    description.textContent = definition.description;

    const status = document.createElement("div");

    status.className = "nm-module-status";

    status.textContent = "MODULE NOT CONNECTED";

    const note = document.createElement("p");

    note.textContent =

        "This management workspace will be activated after its database integration and access controls are implemented.";

    const backButton = document.createElement("button");

    backButton.type = "button";

    backButton.className = "secondary-button";

    backButton.dataset.adminTarget = "dashboard";

    backButton.textContent = "Return to Dashboard";

    container.append(

        icon,

        heading,

        description,

        status,

        note,

        backButton

    );

    E.moduleContent.replaceChildren(container);

}


/* =========================================================
   26. MODULE LOADING STATE
========================================================= */

function renderModuleLoading() {

    const container = document.createElement(

        "div"

    );

    container.className = "nm-module-empty";

    container.setAttribute("role", "status");

    const spinner = document.createElement("span");

    spinner.className = "auth-spinner";

    spinner.setAttribute("aria-hidden", "true");

    const heading = document.createElement("h3");

    heading.textContent = "Opening workspace...";

    const description = document.createElement("p");

    description.textContent =

        "Initialising the selected management module.";

    container.append(

        spinner,

        heading,

        description

    );

    E.moduleContent.replaceChildren(container);

}


/* =========================================================
   27. MODULE ERROR RECOVERY
========================================================= */

function renderModuleError(page) {

    const container = document.createElement("div");

    container.className = "nm-module-empty";

    container.setAttribute("role", "alert");

    const icon = document.createElement("div");

    icon.className = "nm-module-empty-icon";

    icon.innerHTML = createIcon("info", 31);

    const heading = document.createElement("h3");

    heading.textContent = "Workspace unavailable";

    const description = document.createElement("p");

    description.textContent =

        "The selected module could not be initialised. You can retry or return to the dashboard.";

    const retry = document.createElement("button");

    retry.type = "button";

    retry.className = "secondary-button";

    retry.dataset.adminRetry = page;

    retry.textContent = "Retry Workspace";

    const back = document.createElement("button");

    back.type = "button";

    back.className = "secondary-button";

    back.dataset.adminTarget = "dashboard";

    back.textContent = "Return to Dashboard";

    container.append(

        icon,

        heading,

        description,

        retry,

        back

    );

    E.moduleContent.replaceChildren(container);

}


/* =========================================================
   28. LOAD REGISTERED MANAGEMENT MODULE

   Future modules receive their own container and
   AbortSignal.

   Each module must return a cleanup function when
   it creates subscriptions or other resources.
========================================================= */

async function mountRegisteredModule(page) {

    const mount = moduleRegistry.get(page);

    if (!mount) {

        renderModulePlaceholder(page);

        return;

    }

    const generation = state.navigationGeneration;

    const controller = new AbortController();

    state.moduleAbortController = controller;

    renderModuleLoading();

    /*
       A separate container prevents an obsolete async
       module from replacing a newer workspace.
    */

    const moduleContainer = document.createElement("div");

    moduleContainer.className = "nm-mounted-module";

    E.moduleContent.replaceChildren(moduleContainer);

    renderModuleLoading();

    moduleContainer.append(

        ...E.moduleContent.childNodes

    );

    E.moduleContent.replaceChildren(moduleContainer);

    function isCurrent() {

        return Boolean(

            generation === state.navigationGeneration &&

            state.activePage === page &&

            !controller.signal.aborted &&

            isDashboardAvailable()

        );

    }

    try {

        const cleanup = await mount({

            container: moduleContainer,

            signal: controller.signal,

            isCurrent

        });

        if (!isCurrent()) {

            if (typeof cleanup === "function") {

                cleanup();

            }

            return;

        }

        state.moduleCleanup =

            typeof cleanup === "function"

                ? cleanup

                : null;

    } catch (error) {

        if (!isCurrent()) {

            return;

        }

        controller.abort();

        console.error(

            "[NotesMate Dashboard] Module error:",

            page,

            error

        );

        renderModuleError(page);

    }

}


/* =========================================================
   29. MAIN WORKSPACE NAVIGATION
========================================================= */

/* =========================================================
   PREMIUM WORKSPACE TRANSITION ENGINE
========================================================= */

let activeWorkspaceAnimation = null;

function animateWorkspace(workspace) {

    if (!workspace || workspace.hidden) return;

    if (activeWorkspaceAnimation) {

        activeWorkspaceAnimation.cancel();

        activeWorkspaceAnimation = null;

    }

    if (

        window.matchMedia(

            "(prefers-reduced-motion: reduce)"

        ).matches

    ) return;

    if (typeof workspace.animate !== "function") {

        return;

    }

    const animation = workspace.animate(

        [

            {

                opacity: 0,

                transform:
                    "translateY(14px) scale(.985)"

            },

            {

                opacity: 1,

                transform:
                    "translateY(0) scale(1)"

            }

        ],

        {

            duration: 450,

            easing: "cubic-bezier(.22, 1, .36, 1)",

            fill: "none"

        }

    );

    activeWorkspaceAnimation = animation;

    animation.onfinish = () => {

        if (activeWorkspaceAnimation === animation) {

            activeWorkspaceAnimation = null;

        }

    };

}

function navigateTo(

    page,

    {

        force = false,

        focus = true,

        scroll = true

    } = {}

) {

    if (

        !state.active ||

        !isDashboardAvailable()

    ) {

        return false;

    }

    if (!Object.hasOwn(PAGES, page)) {

        console.warn(

            "[NotesMate Dashboard] Invalid workspace:",

            page

        );

        return false;

    }

    if (

        !force &&

        state.activePage === page

    ) {

        closeSidebar({

            restoreFocus: true

        });

        return true;

    }

    cleanupActiveModule();

    hideAllWorkspaces();

    state.activePage = page;

    updateActiveNavigation(page);

    let workspace;

    if (page === "dashboard") {

        E.overviewPage.hidden = false;

        workspace = E.overviewPage;

    } else if (page === "drafts") {

        /*
           Keep the original draft editor DOM.
           Do not recreate or overwrite its fields.
        */

        E.draftsPage.hidden = false;

        workspace = E.draftsPage;

    } else {

        E.moduleTitle.textContent =

            PAGES[page].title;

        E.moduleDescription.textContent =

            PAGES[page].description;

        E.moduleWorkspace.hidden = false;

        workspace = E.moduleWorkspace;

        void mountRegisteredModule(page);

    }

    closeSidebar({

        restoreFocus: false

    });

    if (scroll) {

        window.scrollTo({

            top: 0,

            behavior: "instant"

        });

    }

    if (focus) {

        focusWorkspaceHeading(workspace);

    }
    animateWorkspace(workspace);

    debugLog(

        "Workspace opened:",

        page

    );

    return true;

}


/* =========================================================
   30. RESET DISPLAYED STATISTICS

   Actual data will only appear after Firebase
   integration.
========================================================= */

function resetStatistics() {

    const statisticIds = [

        "nmTotalStudents",

        "nmTotalContent",

        "nmTotalPremium",

        "nmTotalOrders",

        "nmNotesCount",

        "nmPyqCount",

        "nmMstCount",

        "nmEndSemCount",

        "nmPracticalCount"

    ];

    statisticIds.forEach((id) => {

        const element = document.getElementById(id);

        if (element) {

            element.textContent = "—";

        }

    });

    E.dashboard.querySelectorAll(

        ".nm-stat-card > small"

    ).forEach((element) => {

        element.textContent = "Data not connected";

    });

    E.dashboard.querySelectorAll(

        ".nm-stat-track > span"

    ).forEach((element) => {

        element.remove();

    });

    const tableBody = document.getElementById(

        "nmRecentContent"

    );

    if (!tableBody) {

        return;

    }

    const row = document.createElement("tr");

    const cell = document.createElement("td");

    cell.colSpan = 5;

    cell.className = "nm-table-empty";

    cell.textContent =

        "Content data is not connected yet.";

    row.append(cell);

    tableBody.replaceChildren(row);

}


/* =========================================================
   31. ACTIVATE DASHBOARD INTERFACE

   Runs only after the existing authentication
   controller has opened the dashboard.
========================================================= */

function activateDashboard() {

    if (

        state.active ||

        !isDashboardAvailable()

    ) {

        return;

    }

    state.active = true;

    state.activePage = null;

    syncResponsiveLayout();

    navigateTo(

        CONFIG.defaultPage,

        {

            force: true,

            focus: false,

            scroll: false

        }

    );

    debugLog("Dashboard interface activated.");

}


/* =========================================================
   32. DEACTIVATE DASHBOARD INTERFACE

   Called when the authentication controller
   locks or hides the administrator dashboard.

   Does not perform Firebase sign-out itself.
========================================================= */

function deactivateDashboard() {
    if (activeWorkspaceAnimation) {

        activeWorkspaceAnimation.cancel();

        activeWorkspaceAnimation = null;

    }

    state.active = false;

    state.activePage = null;

    cleanupActiveModule();

    closeSidebar({

        restoreFocus: false

    });

    hideAllWorkspaces();

    E.moduleTitle.textContent = "";

    E.moduleDescription.textContent = "";

    resetStatistics();

    updateActiveNavigation(

        CONFIG.defaultPage

    );

    /*
       Do not clear the existing draft fields here.

       Draft preservation and destruction are managed
       by admin-auth.js and admin-drafts.js.
    */

    debugLog("Dashboard interface deactivated.");

}


/* =========================================================
   33. AUTHENTICATION INTERFACE SYNCHRONIZATION
========================================================= */

function syncDashboardState() {

    if (state.destroyed) {

        return;

    }

    if (isDashboardAvailable()) {

        if (!state.active) {

            activateDashboard();

        }

    } else if (state.active) {

        deactivateDashboard();

    }

}


/* =========================================================
   34. OBSERVE EXISTING AUTHENTICATION LIFECYCLE

   No modifications to admin-auth.js required.

   MutationObserver is used for interface synchronization,
   not as a security boundary.
========================================================= */

function observeDashboardState() {

    state.dashboardObserver = new MutationObserver(

        syncDashboardState

    );

    state.dashboardObserver.observe(

        E.dashboard,

        {

            attributes: true,

            attributeFilter: [

                "hidden",

                "inert"

            ]

        }

    );

    state.dashboardObserver.observe(

        E.logoutButton,

        {

            attributes: true,

            attributeFilter: [

                "disabled"

            ]

        }

    );

    state.dashboardObserver.observe(

        document.documentElement,

        {

            attributes: true,

            attributeFilter: [

                "class"

            ]

        }

    );

}


/* =========================================================
   35. SIDEBAR AND QUICK ACTION EVENT DELEGATION
========================================================= */

function handleDashboardClick(event) {

    if (!isDashboardAvailable()) {

        return;

    }

    const target = event.target;

    if (!(target instanceof Element)) {

        return;

    }

    const retryButton = target.closest(

        "[data-admin-retry]"

    );

    if (

        retryButton &&

        E.moduleContent.contains(retryButton)

    ) {

        navigateTo(

            retryButton.dataset.adminRetry,

            {

                force: true

            }

        );

        return;

    }

    const navigationButton = target.closest(

        "[data-admin-page]"

    );

    if (

        navigationButton &&

        E.navigation.contains(navigationButton)

    ) {

        navigateTo(

            navigationButton.dataset.adminPage

        );

        return;

    }

    const quickAction = target.closest(

        "[data-admin-target]"

    );

    if (

        quickAction &&

        E.dashboard.contains(quickAction)

    ) {

        navigateTo(

            quickAction.dataset.adminTarget

        );

    }

}


/* =========================================================
   36. PAGE LIFECYCLE
========================================================= */

function handlePageHide() {

    deactivateDashboard();

}


function handlePageShow(event) {

    if (event.persisted) {

        /*
           Existing authentication controller handles
           BFCache recovery and session restoration.
        */

        deactivateDashboard();

        return;

    }

    syncDashboardState();

}


/* =========================================================
   37. ATTACH EVENT LISTENERS

   Single controller.
   No repeated listener registration.
========================================================= */

function bindEvents() {

    state.lifecycleController = new AbortController();

    const signal =

        state.lifecycleController.signal;

    E.dashboard.addEventListener(

        "click",

        handleDashboardClick,

        { signal }

    );

    E.sidebarToggle.addEventListener(

        "click",

        toggleSidebar,

        { signal }

    );

    E.sidebarBackdrop.addEventListener(

        "click",

        () => closeSidebar(),

        { signal }

    );

    document.addEventListener(

        "keydown",

        handleKeyboard,

        { signal }

    );

    window.addEventListener(

        "pagehide",

        handlePageHide,

        { signal }

    );

    window.addEventListener(

        "pageshow",

        handlePageShow,

        { signal }

    );

    mobileMedia.addEventListener(

        "change",

        syncResponsiveLayout

    );

}


/* =========================================================
   38. FUTURE MODULE REGISTRATION API

   Academic, content, students, memberships and
   notification modules can import this function.
========================================================= */

function registerAdminModule(page, mount) {

    if (!Object.hasOwn(PAGES, page)) {

        throw new Error(

            `Unknown administrator module: ${page}`

        );

    }

    if (

        page === "dashboard" ||

        page === "drafts"

    ) {

        throw new Error(

            "This workspace uses a dedicated static interface."

        );

    }

    if (typeof mount !== "function") {

        throw new TypeError(

            "Module mount handler must be a function."

        );

    }

    if (moduleRegistry.has(page)) {

        throw new Error(

            `Module already registered: ${page}`

        );

    }

    moduleRegistry.set(page, mount);

    debugLog(

        "Module registered:",

        page

    );

    if (

        state.active &&

        state.activePage === page

    ) {

        navigateTo(page, {

            force: true,

            focus: false,

            scroll: false

        });

    }

    /*
       Return an unregister function for future
       module lifecycle management.
    */

    return function unregister() {

        if (moduleRegistry.get(page) !== mount) {

            return;

        }

        moduleRegistry.delete(page);

        if (

            state.active &&

            state.activePage === page

        ) {

            navigateTo(page, {

                force: true,

                focus: false,

                scroll: false

            });

        }

    };

}


/* =========================================================
   39. DESTROY DASHBOARD CONTROLLER
========================================================= */

function destroyDashboardController() {

    if (state.destroyed) {

        return;

    }

    state.destroyed = true;

    if (state.dashboardObserver) {

        state.dashboardObserver.disconnect();

        state.dashboardObserver = null;

    }

    if (state.lifecycleController) {

        state.lifecycleController.abort();

        state.lifecycleController = null;

    }

    mobileMedia.removeEventListener(

        "change",

        syncResponsiveLayout

    );

    deactivateDashboard();

    moduleRegistry.clear();

}


/* =========================================================
   40. INITIALIZE DASHBOARD CONTROLLER
========================================================= */

function initializeDashboardController() {

    if (

        state.initialized ||

        state.destroyed

    ) {

        return;

    }

    if (!validateElements()) {

        return;

    }

    state.initialized = true;

    renderNavigationIcons();

    renderStatisticsIcons();

    renderQuickActionIcons();

    updateToggleIcon();

    resetStatistics();

    syncResponsiveLayout();

    bindEvents();

    observeDashboardState();

    syncDashboardState();

    console.info(

        "[NotesMate] Dashboard Navigation Controller ready."

    );

}


/* =========================================================
   41. CONTROLLER STARTUP
========================================================= */

if (document.readyState === "loading") {

    document.addEventListener(

        "DOMContentLoaded",

        initializeDashboardController,

        {

            once: true

        }

    );

} else {

    initializeDashboardController();

}


/* =========================================================
   42. PUBLIC MODULE EXPORTS

   These functions control interface navigation only.
   They do not grant administrator permissions.
========================================================= */

export {

    registerAdminModule,

    navigateTo,

    createIcon,

    destroyDashboardController

};


/* =========================================================
   END — NOTESMATE ADMIN COMMAND CENTER
   PHASE 3.2.3 — NAVIGATION CONTROLLER
========================================================= */
// =====================================================
// PHASE 5.0
// NOTESMATE QUESTION BANK MODULE INTEGRATION
// =====================================================


// =====================================================
// 01. IMPORTANT QUESTIONS BANK
// =====================================================

registerAdminModule(

    "bank",

    async (ctx) => {

        try {

            const module = await import(

                "./bank-admin.js?v=5"

            );


            // Stop if administrator changed section

            if (!ctx.isCurrent()) {

                return;

            }


            // Open Question Bank

            return await module.mount(

                "bank",

                ctx

            );

        } catch (error) {

            console.error(

                "Question Bank failed to load:",

                error

            );


            if (!ctx.isCurrent()) {

                return;

            }


            ctx.container.replaceChildren();


            const card = document.createElement(

                "section"

            );

            card.className = "qb qbCard";


            const title = document.createElement(

                "h3"

            );

            title.textContent =

                "Unable to open Question Bank";


            const message = document.createElement(

                "p"

            );

            message.textContent =

                "Please check your internet connection and try again.";


            const retry = document.createElement(

                "button"

            );

            retry.type = "button";

            retry.className = "primary";

            retry.textContent = "Try again";


            retry.onclick = () => {

                navigateTo(

                    "bank",

                    {

                        force: true,

                        focus: true,

                        scroll: true

                    }

                );

            };


            card.append(

                title,

                message,

                retry

            );


            ctx.container.append(card);

        }

    }

);


// =====================================================
// 02. STUDENT CONTENT REQUESTS
// =====================================================

registerAdminModule(

    "requests",

    async (ctx) => {

        try {

            const module = await import(

                "./bank-admin.js?v=5"

            );


            // Stop if administrator changed section

            if (!ctx.isCurrent()) {

                return;

            }


            // Open Content Requests

            return await module.mount(

                "requests",

                ctx

            );

        } catch (error) {

            console.error(

                "Content Requests failed to load:",

                error

            );


            if (!ctx.isCurrent()) {

                return;

            }


            ctx.container.replaceChildren();


            const card = document.createElement(

                "section"

            );

            card.className = "qb qbCard";


            const title = document.createElement(

                "h3"

            );

            title.textContent =

                "Unable to open Content Requests";


            const message = document.createElement(

                "p"

            );

            message.textContent =

                "Please check your internet connection and try again.";


            const retry = document.createElement(

                "button"

            );

            retry.type = "button";

            retry.className = "primary";

            retry.textContent = "Try again";


            retry.onclick = () => {

                navigateTo(

                    "requests",

                    {

                        force: true,

                        focus: true,

                        scroll: true

                    }

                );

            };


            card.append(

                title,

                message,

                retry

            );


            ctx.container.append(card);

        }

    }

);


// =====================================================
// END OF NOTESMATE QUESTION BANK INTEGRATION
// =====================================================
