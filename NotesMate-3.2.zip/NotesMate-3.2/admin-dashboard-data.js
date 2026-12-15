
/* =========================================================
   NOTESMATE — LIVE ADMIN COMMAND CENTER
   PHASE 3.3 — DASHBOARD DATA CONTROLLER

   Features:
   - Actual registered student count
   - Server-side count aggregation
   - Owner permission verification
   - Loading and error states
   - Automatic count refresh
   - Network recovery
   - Session lifecycle cleanup

   No fake statistics.
   No duplicate authentication instance.
========================================================= */

"use strict";


/* =========================================================
   01. FIREBASE IMPORTS
========================================================= */

import {

    initialiseAdminFirebase,

    verifyAdminAccess,

    collection,

    getCountFromServer

} from "./firebase-config.js";


/* =========================================================
   02. CONTROLLER CONFIGURATION
========================================================= */

const CONFIG = Object.freeze({

    refreshInterval: 60_000,

    requestTimeout: 20_000,

    collectionName: "users"

});


/* =========================================================
   03. DOM REFERENCES
========================================================= */

const E = {

    dashboard:
        document.getElementById("adminDashboard"),

    overview:
        document.getElementById("nmPageDashboard"),

    studentCount:
        document.getElementById("nmTotalStudents"),

    logoutButton:
        document.getElementById("adminLogoutBtn")

};


/* =========================================================
   04. INTERNAL STATE
========================================================= */

const state = {

    initialized: false,

    active: false,

    busy: false,

    generation: 0,

    interval: null,

    observer: null,

    admin: null,

    lastUpdated: null,

    retryButton: null,

    status: null,

    card: null,

    suspended: false

};


/* =========================================================
   05. STRUCTURE VALIDATION
========================================================= */

function validateElements() {

    const missing = Object.entries(E)

        .filter(([, element]) => !element)

        .map(([name]) => name);

    if (missing.length > 0) {

        console.error(

            "[NotesMate Dashboard Data] Missing elements:",

            missing

        );

        return false;

    }

    return true;

}


/* =========================================================
   06. DASHBOARD AVAILABILITY

   Interface lifecycle check only.
   Actual authorization is enforced by Firebase.
========================================================= */

function isAvailable() {

    return Boolean(

        !state.suspended &&

        E.dashboard &&

        !E.dashboard.hidden &&

        !E.dashboard.hasAttribute("inert") &&

        !E.overview.hidden &&

        !E.logoutButton.disabled &&

        !document.documentElement.classList.contains(

            "admin-booting"

        ) &&

        !document.documentElement.classList.contains(

            "admin-signing-out"

        )

    );

}


/* =========================================================
   07. CHECK CURRENT REQUEST
========================================================= */

function isCurrent(generation, user = null) {

    if (

        !state.active ||

        generation !== state.generation ||

        !isAvailable()

    ) {

        return false;

    }

    if (

        user &&

        state.admin?.auth.currentUser !== user

    ) {

        return false;

    }

    return true;

}


/* =========================================================
   08. REQUEST TIMEOUT

   Prevents indefinite loading.
   Does not cancel the underlying Firebase request.
========================================================= */

function withTimeout(promise) {

    let timer;

    const timeout = new Promise((_, reject) => {

        timer = setTimeout(() => {

            const error = new Error(

                "Dashboard request timed out."

            );

            error.code = "notesmate/dashboard-timeout";

            reject(error);

        }, CONFIG.requestTimeout);

    });

    return Promise.race([promise, timeout])

        .finally(() => {

            clearTimeout(timer);

        });

}


/* =========================================================
   09. CREATE CARD CONTROLS
========================================================= */

function prepareStudentCard() {

    state.card = E.studentCount.closest(

        ".nm-stat-card"

    );

    if (!state.card) {

        return false;

    }

    state.status = state.card.querySelector("small");

    if (!state.status) {

        state.status = document.createElement("small");

        state.card.append(state.status);

    }

    state.status.setAttribute("role", "status");

    state.status.setAttribute("aria-live", "polite");

    const button = document.createElement("button");

    button.type = "button";

    button.className = "nm-stat-refresh";

    button.title = "Refresh registered student count";

    button.setAttribute(

        "aria-label",

        "Refresh registered student count"

    );

    button.innerHTML = `

        <svg

            viewBox="0 0 24 24"

            fill="none"

            stroke="currentColor"

            stroke-width="1.7"

            stroke-linecap="round"

            stroke-linejoin="round"

            aria-hidden="true"

        >

            <path d="M20 7v5h-5"/>

            <path d="M20 12a8 8 0 1 0-2.4 5.7"/>

        </svg>

    `;

    button.disabled = true;

    button.addEventListener("click", () => {

        void refreshStudentCount();

    });

    state.card.append(button);

    state.retryButton = button;

    return true;

}


/* =========================================================
   10. CARD DISPLAY STATES
========================================================= */

function setStatus(status, message) {

    state.card.dataset.dataState = status;

    state.card.setAttribute(

        "aria-busy",

        String(status === "loading")

    );

    state.status.textContent = message;

}


function setBusy(busy) {

    state.busy = busy;

    if (state.retryButton) {

        state.retryButton.disabled =

            busy || !state.active || !isAvailable();

        state.retryButton.classList.toggle(

            "is-loading",

            busy

        );

    }

}


/* =========================================================
   11. COUNT FORMATTING
========================================================= */

const countFormatter = new Intl.NumberFormat(

    "en-IN"

);


const timeFormatter = new Intl.DateTimeFormat(

    "en-IN",

    {

        hour: "2-digit",

        minute: "2-digit",

        second: "2-digit",

        hour12: true

    }

);


/* =========================================================
   12. DISPLAY SUCCESSFUL COUNT
========================================================= */

function renderCount(count) {

    E.studentCount.textContent =

        countFormatter.format(count);

    state.lastUpdated = new Date();

    setStatus(

        "success",

        `Verified at ${timeFormatter.format(state.lastUpdated)}`

    );

    E.studentCount.classList.remove(

        "nm-count-updated"

    );

    requestAnimationFrame(() => {

        if (state.active && isAvailable()) {

            E.studentCount.classList.add(

                "nm-count-updated"

            );

        }

    });

}


/* =========================================================
   13. ERROR HANDLING
========================================================= */

function getErrorMessage(error) {

    switch (error?.code) {

        case "permission-denied":

            return "Access denied. Owner permission required.";

        case "unauthenticated":

            return "Administrator authentication required.";

        case "unavailable":

            return "Database unavailable. Retry connection.";

        case "resource-exhausted":

            return "Database quota reached.";

        case "deadline-exceeded":

        case "notesmate/dashboard-timeout":

            return "Request timed out. Tap refresh to retry.";

        case "notesmate/owner-verification-failed":

            return "Owner verification unavailable.";

        default:

            return "Unable to retrieve student count.";

    }

}


function renderError(error) {

    E.studentCount.textContent = "—";

    state.lastUpdated = null;

    setStatus(

        "error",

        getErrorMessage(error)

    );

    console.warn(

        "[NotesMate Dashboard Data]",

        error?.code || "request-failed"

    );

}


/* =========================================================
   14. ACTUAL SERVER STUDENT COUNT
========================================================= */

async function refreshStudentCount() {

    if (

        !state.active ||

        state.busy ||

        !isAvailable()

    ) {

        return;

    }

    if (navigator.onLine === false) {

        renderOffline();

        return;

    }

    const generation = ++state.generation;

    let user = null;

    setBusy(true);

    setStatus(

        "loading",

        "Fetching verified student count..."

    );

    try {

        const admin = await withTimeout(

            initialiseAdminFirebase()

        );

        if (!isCurrent(generation)) {

            return;

        }

        state.admin = admin;

        user = admin.auth.currentUser;

        if (!user) {

            const error = new Error(

                "Administrator authentication required."

            );

            error.code = "unauthenticated";

            throw error;

        }


        /* Verify owner permissions */

        const permission = await withTimeout(

            verifyAdminAccess()

        );

        if (!isCurrent(generation, user)) {

            return;

        }

        if (

            permission.authorized !== true ||

            permission.role !== "owner" ||

            permission.uid !== user.uid

        ) {

            const error = new Error(

                "Owner verification failed."

            );

            error.code =

                permission.reason === "access-denied"

                    ? "permission-denied"

                    : "notesmate/owner-verification-failed";

            throw error;

        }


        /* Use the named administrator database */

        const usersCollection = collection(

            admin.db,

            CONFIG.collectionName

        );


        /* Retrieve only the aggregate count */

        const snapshot = await withTimeout(

            getCountFromServer(usersCollection)

        );


        /* Reject obsolete or post-logout responses */

        if (!isCurrent(generation, user)) {

            return;

        }

        const count = snapshot.data().count;

        if (

            !Number.isSafeInteger(count) ||

            count < 0

        ) {

            throw new Error(

                "Invalid student count received."

            );

        }

        renderCount(count);

    } catch (error) {

        if (

            isCurrent(generation) &&

            (

                !user ||

                state.admin?.auth.currentUser === user

            )

        ) {

            renderError(error);

        }

    } finally {

        if (

            generation === state.generation &&

            state.active

        ) {

            setBusy(false);

        }

    }

}


/* =========================================================
   15. OFFLINE STATE
========================================================= */

function renderOffline() {

    if (!state.active || !isAvailable()) {

        return;

    }

    /*
       Ignore pending server responses from the
       previous connection state.
    */

    state.generation += 1;

    setBusy(false);

    E.studentCount.textContent = "—";

    state.lastUpdated = null;

    setStatus(

        "offline",

        "Offline — waiting for connection"

    );

}


/* =========================================================
   16. AUTOMATIC REFRESH
========================================================= */

function startRefreshInterval() {

    stopRefreshInterval();

    state.interval = setInterval(() => {

        if (

            document.visibilityState === "visible" &&

            state.active &&

            isAvailable() &&

            !state.busy

        ) {

            void refreshStudentCount();

        }

    }, CONFIG.refreshInterval);

}


function stopRefreshInterval() {

    if (state.interval !== null) {

        clearInterval(state.interval);

        state.interval = null;

    }

}


/* =========================================================
   17. ACTIVATE DASHBOARD DATA
========================================================= */

function activateData() {

    if (state.active || !isAvailable()) {

        return;

    }

    state.active = true;

    state.generation += 1;

    setBusy(false);

    startRefreshInterval();

    void refreshStudentCount();

}


/* =========================================================
   18. DEACTIVATE DASHBOARD DATA

   Clears displayed counts and invalidates pending
   requests when the workspace is closed or locked.
========================================================= */

function deactivateData() {

    state.active = false;

    state.generation += 1;

    state.lastUpdated = null;

    state.admin = null;

    stopRefreshInterval();

    setBusy(false);

    E.studentCount.textContent = "—";

    E.studentCount.classList.remove(

        "nm-count-updated"

    );

    setStatus(

        "idle",

        "Waiting for verified workspace"

    );

}


/* =========================================================
   19. SYNCHRONIZE DASHBOARD LIFECYCLE
========================================================= */

function syncDashboardData() {

    if (isAvailable()) {

        if (!state.active) {

            activateData();

        }

    } else if (state.active) {

        deactivateData();

    }

}


/* =========================================================
   20. AUTHENTICATION & NAVIGATION OBSERVER
========================================================= */

function observeDashboard() {

    state.observer = new MutationObserver(

        syncDashboardData

    );

    state.observer.observe(

        E.dashboard,

        {

            attributes: true,

            attributeFilter: [

                "hidden",

                "inert"

            ]

        }

    );

    state.observer.observe(

        E.overview,

        {

            attributes: true,

            attributeFilter: ["hidden"]

        }

    );

    state.observer.observe(

        E.logoutButton,

        {

            attributes: true,

            attributeFilter: ["disabled"]

        }

    );

    state.observer.observe(

        document.documentElement,

        {

            attributes: true,

            attributeFilter: ["class"]

        }

    );

}


/* =========================================================
   21. NETWORK RECOVERY
========================================================= */

function handleOnline() {

    if (state.active && isAvailable()) {

        void refreshStudentCount();

    }

}


function handleOffline() {

    renderOffline();

}


/* =========================================================
   22. TAB VISIBILITY
========================================================= */

function handleVisibilityChange() {

    if (

        document.visibilityState !== "visible" ||

        !state.active ||

        !isAvailable()

    ) {

        return;

    }

    const elapsed = state.lastUpdated

        ? Date.now() - state.lastUpdated.getTime()

        : Infinity;

    if (elapsed >= CONFIG.refreshInterval) {

        void refreshStudentCount();

    }

}


/* =========================================================
   23. PAGE LIFECYCLE
========================================================= */

function handlePageHide() {

    state.suspended = true;

    deactivateData();

}


function handlePageShow(event) {

    /*
       Existing admin-auth.js handles protected
       BFCache recovery and page reload.
    */

    if (event.persisted) {

        return;

    }

    state.suspended = false;

    syncDashboardData();

}


/* =========================================================
   24. BIND EVENTS
========================================================= */

function bindEvents() {

    window.addEventListener(

        "online",

        handleOnline

    );

    window.addEventListener(

        "offline",

        handleOffline

    );

    document.addEventListener(

        "visibilitychange",

        handleVisibilityChange

    );

    window.addEventListener(

        "pagehide",

        handlePageHide

    );

    window.addEventListener(

        "pageshow",

        handlePageShow

    );

}


/* =========================================================
   25. INITIALIZE CONTROLLER
========================================================= */

function initializeDashboardData() {

    if (state.initialized) {

        return;

    }

    if (!validateElements()) {

        return;

    }

    if (!prepareStudentCard()) {

        console.error(

            "[NotesMate Dashboard Data] Student card missing."

        );

        return;

    }

    state.initialized = true;

    bindEvents();

    observeDashboard();

    syncDashboardData();

    console.info(

        "[NotesMate] Live Dashboard Data Controller ready."

    );

}


/* =========================================================
   26. CONTROLLER STARTUP
========================================================= */

if (document.readyState === "loading") {

    document.addEventListener(

        "DOMContentLoaded",

        initializeDashboardData,

        {

            once: true

        }

    );

} else {

    initializeDashboardData();

}


/* =========================================================
   END — NOTESMATE LIVE COMMAND CENTER
   PHASE 3.3
========================================================= */
