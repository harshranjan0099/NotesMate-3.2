
/* =========================================================
   NOTESMATE — ADVANCED ADMIN SESSION CONTROLLER

   PHASE 2.3.1

   - Refresh-persistent administrator session
   - Server verification on every restoration
   - 20-minute inactivity timeout
   - 8-hour maximum session duration
   - Periodic owner permission verification
   - Premium session warning dialog
   - Automatic draft recovery
   - Animated refresh confirmation
   - Secure logout
   - Browser history protection
========================================================= */

"use strict";

import {

    createDraftController

} from "./admin-drafts.js";


/* =========================================================
   01. SECURITY CONFIGURATION
========================================================= */

const CONFIG = Object.freeze({

    inactivityLimit: 20 * 60 * 1000,
    googlePopupTimeout: 20 * 1000,

    maximumSession: 8 * 60 * 60 * 1000,

    warningDuration: 60 * 1000,

    permissionInterval: 2 * 60 * 1000,

    requestTimeout: 15000,

    initializationTimeout: 20000,

    activityWriteInterval: 5000

});

const SESSION_KEY = "nm-admin-session-v2";
/* Independent admin loader */

const boot = window.nmAdminBoot;

function bootFailed() {

    return boot?.hasFailed() === true;

}


/* =========================================================
   02. HTML ELEMENTS
========================================================= */

const $ = id => document.getElementById(id);

const E = {

    gate: $("adminGate"),

    dashboard: $("adminDashboard"),

    login: $("adminLoginBtn"),

    loginLabel: $("adminLoginLabel"),

    status: $("authStatus"),

    statusText: $("authStatusText"),

    progress: $("authProgress"),

    progressText: $("authProgressText"),

    error: $("authError"),

    errorText: $("authErrorText"),

    recovery: $("authRecovery"),

    retry: $("adminRetryBtn"),

    cancel: $("adminCancelBtn"),

    logout: $("adminLogoutBtn"),

    refresh: $("adminRefreshBtn"),

    identity: $("adminIdentity"),

    sessionStatus: $("adminSessionStatus"),

    clock: $("adminSessionClock"),

    dialog: $("adminActionDialog"),

    dialogClose: $("adminDialogClose"),

    dialogIcon: $("adminDialogIcon"),

    dialogEyebrow: $("adminDialogEyebrow"),

    dialogTitle: $("adminDialogTitle"),

    dialogMessage: $("adminDialogMessage"),

    dialogNote: $("adminDialogNote"),

    dialogCountdown: $("adminDialogCountdown"),

    countdownValue: $("adminCountdownValue"),

    countdownBar: $("adminCountdownBar"),

    dialogConfirm: $("adminDialogConfirm"),

    dialogCancel: $("adminDialogCancel"),

    toastRegion: $("adminToastRegion"),

    draftTitle: $("adminDraftTitle"),

    draftContent: $("adminDraftContent"),

    draftStatus: $("adminDraftStatus"),

    saveDraft: $("adminSaveDraftBtn"),

    discardDraft: $("adminDiscardDraftBtn")

};


/* =========================================================
   03. APPLICATION STATE
========================================================= */

let firebase = null;

let admin = null;

let verifiedUser = null;

let session = null;

let draft = null;

let generation = 0;

let initialized = false;

let busy = false;

let leaving = false;

let restartRequired = false;

let checkingPermissions = false;

let lastPermissionCheck = 0;

let lastActivityWrite = 0;

let unsubscribeAuth = null;

let clockTimer = null;

let dialogMode = null;

let confirmAction = null;

let cancelAction = null;

let lastClockText = "";


/* =========================================================
   04. TIMEOUT UTILITY
========================================================= */

function withTimeout(promise, milliseconds) {

    let timer;

    return Promise.race([

        promise,

        new Promise((_, reject) => {

            timer = setTimeout(() => {

                const error = new Error(

                    "Request timed out."

                );

                error.code = "nm-timeout";

                reject(error);

            }, milliseconds);

        })

    ]).finally(() => clearTimeout(timer));

}


/* =========================================================
   05. USER INTERFACE STATE
========================================================= */

function setStatus(message, state = "idle") {

    E.statusText.textContent = message;

    E.status.dataset.state = state;

}


function setProgress(message) {

    E.progressText.textContent = message;

    E.progress.hidden = false;

}


function hideError() {

    E.error.hidden = true;

    E.errorText.textContent = "";

    E.recovery.hidden = true;

    E.retry.disabled = true;

    E.cancel.disabled = true;

}


function updateLoginButton() {

    E.login.disabled =

        !initialized ||

        busy ||

        leaving ||

        restartRequired ||

        Boolean(admin?.auth.currentUser);

    E.login.classList.toggle(

        "is-authenticating",

        busy

    );

    E.login.setAttribute(

        "aria-busy",

        String(busy)

    );

    E.loginLabel.textContent = busy

        ? "Authenticating..."

        : "Authenticate with Google";

}


/* =========================================================
   06. ANIMATED TOAST NOTIFICATIONS
========================================================= */

function toast(message, type = "success") {

    const item = document.createElement("div");

    item.className = "admin-toast";

    item.dataset.type = type;

    const symbol = document.createElement("span");

    symbol.className = "admin-toast-symbol";

    symbol.textContent = type === "success" ? "✓" : "!";

    const text = document.createElement("span");

    text.textContent = message;

    item.append(symbol, text);

    E.toastRegion.append(item);

    while (E.toastRegion.children.length > 3) {

        E.toastRegion.firstElementChild.remove();

    }

    setTimeout(() => {

        item.classList.add("toast-exit");

        setTimeout(() => item.remove(), 250);

    }, 3500);

}


/* =========================================================
   07. SESSION STORAGE
========================================================= */

function readSession(uid) {

    try {

        const data = JSON.parse(

            sessionStorage.getItem(SESSION_KEY)

        );

        if (

            !data ||

            data.uid !== uid ||

            !Number.isFinite(data.startedAt) ||

            !Number.isFinite(data.lastActivity) ||

            data.startedAt > data.lastActivity ||

            data.lastActivity > Date.now()

        ) {

            return null;

        }

        return data;

    } catch {

        return null;

    }

}


function persistSession() {

    if (!session) return false;

    try {

        sessionStorage.setItem(

            SESSION_KEY,

            JSON.stringify(session)

        );

        lastActivityWrite = Date.now();

        return true;

    } catch {

        return false;

    }

}


function removeSession() {

    try {

        sessionStorage.removeItem(SESSION_KEY);

    } catch { }

    session = null;

}


function remainingTime() {

    if (!session) return 0;

    const now = Date.now();

    if (now < session.lastActivity) return 0;

    return Math.max(

        0,

        Math.min(

            session.lastActivity +

            CONFIG.inactivityLimit - now,

            session.startedAt +

            CONFIG.maximumSession - now

        )

    );

}


function formatTime(milliseconds) {

    const seconds = Math.max(

        0,

        Math.ceil(milliseconds / 1000)

    );

    const minutes = Math.floor(seconds / 60);

    return String(minutes).padStart(2, "0") +

        ":" +

        String(seconds % 60).padStart(2, "0");

}


/* =========================================================
   08. SESSION VALIDATION
========================================================= */

function currentAttempt(token, user) {

    return Boolean(

        !leaving &&

        !bootFailed() &&

        token === generation &&

        admin &&

        admin.auth.currentUser === user

    );

}


function hasAdminSession() {

    return Boolean(

        !leaving &&

        verifiedUser &&

        admin?.auth.currentUser === verifiedUser &&

        session?.uid === verifiedUser.uid &&

        remainingTime() > 0 &&

        !E.dashboard.hidden &&

        !E.dashboard.hasAttribute("inert")

    );

}


/* =========================================================
   09. PREMIUM DIALOG CONTROLLER
========================================================= */

function closeDialog() {

    dialogMode = null;

    confirmAction = null;

    cancelAction = null;

    if (E.dialog.open) {

        E.dialog.close();

    }

}


function openDialog(options) {

    closeDialog();

    dialogMode = options.mode;

    confirmAction = options.onConfirm || null;

    cancelAction = options.onCancel || null;

    E.dialogIcon.textContent = options.icon || "↻";

    E.dialogEyebrow.textContent = options.eyebrow ||

        "SESSION PROTECTION";

    E.dialogTitle.textContent = options.title;

    E.dialogMessage.textContent = options.message;

    E.dialogNote.hidden = !options.note;

    E.dialogNote.textContent = options.note || "";

    E.dialogCountdown.hidden = !options.countdown;

    E.dialogConfirm.textContent = options.confirmLabel ||

        "Confirm ↗";

    E.dialogCancel.textContent = options.cancelLabel ||

        "Cancel";

    E.dialogConfirm.disabled = false;

    E.dialogCancel.disabled = false;

    E.dialogClose.hidden = options.mode === "timeout";

    E.dialog.showModal();

}


function cancelDialog() {

    const action = cancelAction;

    closeDialog();

    if (action) action();

}


E.dialogConfirm.addEventListener("click", () => {

    const action = confirmAction;

    closeDialog();

    if (action) action();

});


E.dialogCancel.addEventListener(

    "click",

    cancelDialog

);


E.dialogClose.addEventListener(

    "click",

    cancelDialog

);


E.dialog.addEventListener("cancel", event => {

    event.preventDefault();

    cancelDialog();

});


/* =========================================================
   10. PRIVATE INTERFACE LOCKING
========================================================= */

function lockDashboard({

    preserveDraft = true

} = {}) {

    clearInterval(clockTimer);

    clockTimer = null;

    closeDialog();

    E.dashboard.hidden = true;

    E.dashboard.setAttribute("inert", "");

    if (draft) {

        draft.destroy({

            preserve: preserveDraft

        });

        draft = null;

    }

    E.draftTitle.value = "";

    E.draftContent.value = "";

    E.draftStatus.textContent =

        "No unpublished changes";

    E.draftStatus.dataset.state = "idle";

    verifiedUser = null;

    E.identity.textContent = "";

    E.sessionStatus.textContent = "";

    E.clock.textContent = "--:--";

    lastClockText = "";

    E.logout.disabled = true;

    E.refresh.disabled = true;

    E.gate.hidden = false;

    E.gate.removeAttribute("inert");

    document.title =

        "NotesMate — Administrator Access";

}


/* =========================================================
   11. SAFE ERROR RECOVERY
========================================================= */

function showError(message, restart = false) {

    lockDashboard();

    E.progress.hidden = true;

    restartRequired = restartRequired || restart;

    E.errorText.textContent = message;

    E.error.hidden = false;

    E.recovery.hidden = false;

    E.retry.disabled = false;

    E.retry.textContent = restartRequired

        ? "Reload Admin Portal ↻"

        : "Try Authentication Again ↻";

    E.cancel.disabled = false;

    E.cancel.textContent =

        "Return to Student Portal";

    setStatus(

        "Administrator access remains locked.",

        "error"

    );

    updateLoginButton();

}


function errorMessage(error) {

    switch (error?.code) {

        case "auth/popup-closed-by-user":

            return "Google authentication was cancelled.";

        case "auth/popup-blocked":

            return "Allow Google sign-in popups and retry.";

        case "auth/network-request-failed":

            return "Network connection failed. Please retry.";

        case "auth/unauthorized-domain":

            return "This domain is not authorised in Firebase.";

        case "auth/user-disabled":

            return "This Google account is unavailable.";

        case "nm-timeout":

            return "Verification timed out. Reload the portal.";

        default:

            return "Administrator authentication could not be completed.";

    }

}


/* =========================================================
   12. VERIFIED DRAFT INITIALISATION
========================================================= */

function initializeDraft(user) {

    draft = createDraftController({

        uid: user.uid,

        editorId: "academic-preview",

        fields: {

            title: E.draftTitle,

            content: E.draftContent

        },

        statusElement: E.draftStatus

    });

    if (draft.restore()) {

        toast("Previous academic draft recovered.");

    }

}


/* =========================================================
   13. SERVER OWNER VERIFICATION
========================================================= */

async function verifyOwner(user, token) {

    const result = await withTimeout(

        firebase.verifyAdminAccess(),

        CONFIG.requestTimeout

    );

    if (!currentAttempt(token, user)) {

        throw new Error("Session changed.");

    }

    if (

        result.authorized !== true ||

        result.uid !== user.uid ||

        result.role !== "owner"

    ) {

        const error = new Error(

            "Owner permission verification failed."

        );

        error.code = "nm-access-denied";

        throw error;

    }

    lastPermissionCheck = Date.now();

    return result;

}


/* =========================================================
   14. VERIFIED DASHBOARD ENTRY
========================================================= */

function unlockDashboard(user, token) {

    if (

        !currentAttempt(token, user) ||

        session?.uid !== user.uid ||

        remainingTime() <= 0

    ) {

        throw new Error("Invalid administrator session.");

    }

    verifiedUser = user;

    hideError();

    E.progress.hidden = true;

    E.identity.textContent =

        "Signed in as: " +

        (user.displayName || user.email || "Administrator");

    E.sessionStatus.textContent =

        "Owner access verified · 20-minute inactivity limit";

    initializeDraft(user);

    E.gate.hidden = true;

    E.gate.setAttribute("inert", "");

    E.dashboard.removeAttribute("inert");

    E.dashboard.hidden = false;

    E.logout.disabled = false;

    E.refresh.disabled = false;

    document.title =

        "NotesMate — Administrator Console";

    clearInterval(clockTimer);

    clockTimer = setInterval(

        sessionTick,

        1000

    );

    sessionTick();

    window.scrollTo(0, 0);

}


/* =========================================================
   15. SECURE SESSION TERMINATION
========================================================= */

async function terminateSession({

    reason = "Administrator session closed.",

    preserveDraft = false,

    error = false

} = {}) {

    ++generation;

    busy = true;

    lockDashboard({

        preserveDraft

    });

    removeSession();

    hideError();

    updateLoginButton();

    setStatus("Closing administrator session...", "loading");

    setProgress("Securing your workspace...");

    let success = false;

    try {

        if (admin) {

            await withTimeout(

                firebase.signOutAdmin(),

                CONFIG.requestTimeout

            );

        }

        success = !admin?.auth.currentUser;

    } catch {

        restartRequired = true;

    }

    busy = false;

    if (leaving) return;

    E.progress.hidden = true;

    if (!success) {

        showError(

            "Sign-out could not be confirmed. Reload the portal before continuing.",

            true

        );

        return;

    }

    if (error) {

        showError(reason);

    } else {

        setStatus(reason, "idle");

        toast(reason);

        updateLoginButton();

        E.login.focus();

    }

}



/* =========================================================
   16. SMART GOOGLE ADMIN LOGIN
   PHASE 2.3.4

   - 10-second popup timeout
   - Automatic cancellation recovery
   - Expired attempt protection
   - Duplicate request prevention
========================================================= */


function googlePopupWithTimeout(popupRequest) {

    let timeoutId;

    const timeoutPromise = new Promise((_, reject) => {

        timeoutId = setTimeout(() => {

            const error = new Error(
                "Google authentication timed out."
            );

            error.code = "notesmate/google-popup-timeout";

            reject(error);

        }, CONFIG.googlePopupTimeout);

    });

    return Promise.race([

        popupRequest,

        timeoutPromise

    ]).finally(() => {

        clearTimeout(timeoutId);

    });

}


/* Reset cancelled or expired login attempts */

function recoverGoogleLogin(message) {

    ++generation;

    lockDashboard({

        preserveDraft: true

    });

    removeSession();

    hideError();

    E.progress.hidden = true;

    busy = false;

    setStatus(message, "idle");

    updateLoginButton();

    toast(message, "info");

    if (!E.login.disabled) {

        E.login.focus();

    }

}


/* Main Google authentication controller */

async function loginAdministrator() {

    if (

        busy ||

        leaving ||

        restartRequired ||

        animatedSignoutRunning ||

        !initialized ||

        !admin ||

        admin.auth.currentUser

    ) return;


    const token = ++generation;

    busy = true;

    hideError();

    updateLoginButton();


    setStatus(

        "Waiting for Google authentication...",

        "loading"

    );

    setProgress(

        "Complete Google sign-in within 20 seconds."

    );


    try {

        /* Open Google popup immediately */

        const popupRequest = firebase.signInWithPopup(

            admin.auth,

            admin.provider

        );


        /* Apply maximum waiting duration */

        const credential = await googlePopupWithTimeout(

            popupRequest

        );


        const user = credential.user;


        /* Reject invalid or outdated attempts */

        if (!currentAttempt(token, user)) {

            throw new Error(

                "Authentication session changed."

            );

        }


        /* Independently verify owner permissions */

        setStatus(

            "Verifying administrator access...",

            "loading"

        );

        setProgress(

            "Verifying owner permissions..."

        );


        await verifyOwner(user, token);


        if (!currentAttempt(token, user)) return;


        /* Create verified administrator session */

        session = {

            uid: user.uid,

            startedAt: Date.now(),

            lastActivity: Date.now()

        };


        if (!persistSession()) {

            const error = new Error(

                "Session storage unavailable."

            );

            error.code = "nm-storage-unavailable";

            throw error;

        }


        unlockDashboard(user, token);

        toast("Administrator access verified.");


    } catch (error) {

        if (

            leaving ||

            token !== generation

        ) return;


        const code = error?.code;


        /* Normal cancellation and timeout recovery */

        const cancelled =

            code === "auth/popup-closed-by-user" ||

            code === "auth/cancelled-popup-request" ||

            code === "auth/user-cancelled";


        const timedOut =

            code === "notesmate/google-popup-timeout";


        if (cancelled || timedOut) {

            const message = timedOut

                ? "Sign-in timed out. Please try again."

                : "Sign-in cancelled. You can try again.";


            /* Clean up any partially authenticated account */

            if (admin.auth.currentUser) {

                await terminateSession({

                    reason: message,

                    preserveDraft: true

                });

            } else {

                recoverGoogleLogin(message);

            }

            return;

        }


        /* Handle genuine authentication errors */

        const message =

            code === "nm-access-denied"

                ? "Access denied. This account is not authorised to administer NotesMate."

                : code === "nm-storage-unavailable"

                    ? "Browser session storage is unavailable. Enable it and retry."

                    : errorMessage(error);


        if (!admin.auth.currentUser) {

            busy = false;

            showError(message);

            return;

        }


        await terminateSession({

            reason: message,

            preserveDraft: true,

            error: true

        });


    } finally {

        /* Do not overwrite a newer authentication attempt */

        if (

            !leaving &&

            token === generation

        ) {

            busy = false;

            updateLoginButton();

        }

    }

}


/* END — SMART GOOGLE ADMIN LOGIN */



/* =========================================================
   17. REFRESH SESSION RESTORATION
========================================================= */

async function restoreAdministrator(user, token) {

    session = readSession(user.uid);

    if (!session || remainingTime() <= 0) {

        await terminateSession({

            reason: "Your previous session expired. Authenticate again.",

            preserveDraft: true

        });

        return;

    }

    setStatus("Restoring administrator session...", "loading");

    setProgress("Rechecking your owner permissions...");

    await verifyOwner(user, token);

    if (!currentAttempt(token, user)) return;

    if (remainingTime() <= 0) {

        await terminateSession({

            reason: "Administrator session expired.",

            preserveDraft: true

        });

        return;

    }

    /* Refresh does not reset the inactivity timer */

    unlockDashboard(user, token);

    toast("Secure administrator session restored.");

}


/* =========================================================
   18. PERIODIC PERMISSION REVALIDATION
========================================================= */

async function revalidatePermissions() {

    if (

        !verifiedUser ||

        checkingPermissions ||

        busy ||

        leaving

    ) return false;

    if (!hasAdminSession()) {

        await expireSession();

        return false;

    }

    const user = verifiedUser;

    const token = generation;

    checkingPermissions = true;

    try {

        await verifyOwner(user, token);

        if (

            !currentAttempt(token, user) ||

            verifiedUser !== user

        ) return false;

        if (remainingTime() <= 0) {

            await expireSession();

            return false;

        }

        return true;

    } catch {

        if (!currentAttempt(token, user)) return false;

        await terminateSession({

            reason: "Administrator permissions could not be verified. Authenticate again.",

            preserveDraft: true,

            error: true

        });

        return false;

    } finally {

        checkingPermissions = false;

    }

}


/* =========================================================
   19. SMART ACTIVITY TRACKING
========================================================= */

function recordActivity(event) {

    if (

        !event.isTrusted ||

        !verifiedUser ||

        leaving ||

        busy ||

        document.visibilityState !== "visible" ||

        dialogMode === "timeout"

    ) return;

    if (!hasAdminSession()) {

        expireSession();

        return;

    }

    session.lastActivity = Date.now();

    if (

        Date.now() - lastActivityWrite >=

        CONFIG.activityWriteInterval

    ) {

        if (!persistSession()) {

            terminateSession({

                reason: "Session storage became unavailable.",

                preserveDraft: true,

                error: true

            });

        }

    }

}


for (const event of [

    "pointerdown",

    "keydown",

    "input",

    "wheel"

]) {

    document.addEventListener(

        event,

        recordActivity,

        { passive: true }

    );

}


/* =========================================================
   20. SESSION TIMEOUT
========================================================= */

async function expireSession() {

    if (!verifiedUser || busy || leaving) return;

    await terminateSession({

        reason: "Session expired. Sign in to recover your temporary draft.",

        preserveDraft: true

    });

}


async function continueSession() {

    if (!hasAdminSession()) {

        await expireSession();

        return;

    }

    if (checkingPermissions) {

        showTimeoutWarning();

        return;

    }

    const success = await revalidatePermissions();

    if (!success || !hasAdminSession()) return;

    session.lastActivity = Date.now();

    if (!persistSession()) {

        await terminateSession({

            reason: "Unable to renew session safely.",

            preserveDraft: true,

            error: true

        });

        return;

    }

    toast("Administrator session extended.");

    sessionTick();

}


function showTimeoutWarning() {

    if (

        !verifiedUser ||

        dialogMode === "timeout"

    ) return;

    openDialog({

        mode: "timeout",

        icon: "◷",

        eyebrow: "INACTIVITY PROTECTION",

        title: "Session expiring soon",

        message: "Your administrator session is approaching its inactivity or maximum duration limit.",

        note: "Temporary text drafts will be retained for the same owner in this tab, if storage is available.",

        countdown: true,

        confirmLabel: "Continue Session ↗",

        cancelLabel: "Sign Out",

        onConfirm: continueSession,

        onCancel: () => terminateSession({

            reason: "Administrator session closed.",

            preserveDraft: true

        })

    });

}


function sessionTick() {

    if (!verifiedUser || leaving || busy) return;

    const remaining = remainingTime();

    if (remaining <= 0) {

        expireSession();

        return;

    }

    const value = formatTime(remaining);

    if (lastClockText !== value) {

        E.clock.textContent = value;

        lastClockText = value;

    }

    if (remaining <= CONFIG.warningDuration) {

        showTimeoutWarning();

        E.countdownValue.textContent = value;

        E.countdownBar.style.width =

            Math.min(

                100,

                remaining / CONFIG.warningDuration * 100

            ) + "%";

    }

    if (

        document.visibilityState === "visible" &&

        Date.now() - lastPermissionCheck >=

        CONFIG.permissionInterval &&

        !checkingPermissions

    ) {

        revalidatePermissions();

    }

}


/* =========================================================
   21. PREMIUM REFRESH CONFIRMATION
========================================================= */

function requestRefresh() {

    if (!hasAdminSession()) return;

    if (dialogMode === "timeout") return;

    const dirty = draft?.hasChanges() === true;

    openDialog({

        mode: "refresh",

        icon: "↻",

        title: "Refresh workspace?",

        eyebrow: "WORKSPACE PROTECTION",

        message: "Your current administrator session will be restored after fresh owner verification.",

        note: dirty

            ? "Unpublished changes detected. Save your temporary draft before refreshing."

            : "No unpublished changes detected.",

        confirmLabel: dirty

            ? "Save Draft & Refresh ↗"

            : "Refresh Workspace ↗",

        cancelLabel: "Continue Editing",

        onConfirm: () => {

            if (!hasAdminSession()) return;

            if (draft && !draft.flush()) {

                toast(

                    "Draft could not be saved. Refresh cancelled.",

                    "error"

                );

                return;

            }

            if (!persistSession()) {

                toast(

                    "Session could not be saved. Refresh cancelled.",

                    "error"

                );

                return;

            }

            draft?.allowNavigationOnce();

            location.reload();

        }

    });

}


E.refresh.addEventListener(

    "click",

    requestRefresh

);


/* Supported keyboard refresh shortcuts */

window.addEventListener("keydown", event => {

    if (!hasAdminSession()) return;

    const refreshShortcut =

        event.key === "F5" ||

        (

            (event.ctrlKey || event.metaKey) &&

            event.key.toLowerCase() === "r"

        );

    if (!refreshShortcut || !event.cancelable) return;

    event.preventDefault();

    requestRefresh();

});


/* =========================================================
   22. MANUAL DRAFT CONTROLS
========================================================= */

E.saveDraft.addEventListener("click", () => {

    if (!hasAdminSession() || !draft) return;

    if (!draft.hasChanges()) {

        toast("No changes to save.");

        return;

    }

    if (draft.flush()) {

        toast("Temporary draft saved successfully.");

    } else {

        toast("Unable to save draft.", "error");

    }

});


E.discardDraft.addEventListener("click", () => {

    if (!hasAdminSession() || !draft) return;

    openDialog({

        mode: "discard",

        icon: "×",

        title: "Clear your draft?",

        message: "This removes the current temporary draft. It cannot be recovered.",

        confirmLabel: "Clear Draft",

        cancelLabel: "Keep Editing",

        onConfirm: () => {

            if (!hasAdminSession() || !draft) return;

            if (draft.discard()) {

                toast("Draft cleared.");

            } else {

                toast("Could not clear saved draft.", "error");

            }

        }

    });

});


/* =========================================================
   PREMIUM ANIMATED SIGN-OUT CONTROLLER
   PHASE 2.3.3
========================================================= */

let animatedSignoutRunning = false;

async function animatedAdminSignout() {

    /* Prevent duplicate sign-out requests */

    if (

        animatedSignoutRunning ||

        busy ||

        leaving ||

        !hasAdminSession()

    ) return;


    const loader = document.getElementById(

        "adminSignoutLoader"

    );

    const title = document.getElementById(

        "adminSignoutTitle"

    );

    const message = document.getElementById(

        "adminSignoutMessage"

    );

    const status = document.getElementById(

        "adminSignoutStatus"

    );


    /* Fall back to normal logout if UI is missing */

    if (!loader || !title || !message || !status) {

        await terminateSession({

            reason: "Administrator session closed securely.",

            preserveDraft: false

        });

        return;

    }


    animatedSignoutRunning = true;

    const startedAt = Date.now();

    const minimumDuration = 3000;


    /* Display the animated sign-out screen */

    document.documentElement.classList.add(

        "admin-signing-out"

    );

    title.textContent = "Signing out securely...";

    message.textContent =

        "Closing your administrator session.";

    status.textContent =

        "SECURING YOUR WORKSPACE";

    loader.hidden = false;

    loader.setAttribute("aria-busy", "true");

    loader.setAttribute("tabindex", "-1");

    loader.focus({ preventScroll: true });


    try {

        /* Terminate actual access immediately.

           The existing session controller handles:

           - Dashboard locking
           - Draft cleanup
           - Session storage cleanup
           - Firebase administrator sign-out
           - Sign-out error recovery
        */

        await terminateSession({

            reason: "Administrator session closed securely.",

            preserveDraft: false

        });


        /* Keep login disabled until animation finishes */

        E.login.disabled = true;

        E.retry.disabled = true;


        /* Display only confirmed authentication results */

        if (

            admin &&

            admin.auth.currentUser === null &&

            !restartRequired

        ) {

            status.textContent = "SESSION CLOSED";

            message.textContent =

                "Returning to the administrator access portal.";

        } else {

            status.textContent = "VERIFICATION REQUIRED";

            message.textContent =

                "Preparing secure session recovery.";

        }

    } catch {

        /* Fail closed on an unexpected error */

        restartRequired = true;

        lockDashboard({

            preserveDraft: false

        });

        removeSession();

        showError(

            "Sign-out could not be confirmed. Reload the portal before continuing.",

            true

        );

        E.login.disabled = true;

        E.retry.disabled = true;

    } finally {

        /* Maintain the requested minimum 3-second animation */

        const elapsed = Date.now() - startedAt;

        const remaining = Math.max(

            0,

            minimumDuration - elapsed

        );

        if (remaining > 0) {

            await new Promise(resolve => {

                setTimeout(resolve, remaining);

            });

        }


        /* Do not reveal a page that is being unloaded */

        if (leaving) {

            animatedSignoutRunning = false;

            return;

        }


        /* Reveal the final login or recovery interface */

        loader.hidden = true;

        loader.setAttribute("aria-busy", "false");

        document.documentElement.classList.remove(

            "admin-signing-out"

        );

        animatedSignoutRunning = false;

        updateLoginButton();

        if (!E.recovery.hidden) {

            E.retry.disabled = false;

            E.retry.focus();

        } else if (!E.login.disabled) {

            E.login.focus();

        }

    }

}
/* =========================================================
   23. PREMIUM LOGOUT CONFIRMATION
========================================================= */

E.logout.addEventListener("click", () => {

    if (

        !hasAdminSession() ||

        animatedSignoutRunning ||

        dialogMode === "timeout"

    ) return;


    const hasUnpublishedDraft =

        draft?.hasChanges() === true;


    openDialog({

        mode: "logout",

        icon: "↗",

        eyebrow: "SECURE SESSION TERMINATION",

        title: "Are you sure you want to sign out?",

        message:

            "Your administrator session will be closed securely. You will need to authenticate again to access the command center.",

        note: hasUnpublishedDraft

            ? "Warning: Your unpublished temporary draft will be cleared when you sign out."

            : "Your student account sessions will remain unaffected.",

        confirmLabel: "Yes, Sign Out ↗",

        cancelLabel: "No, Stay Signed In",

        onConfirm: animatedAdminSignout

    });

});



/* =========================================================
   24. ADVANCED AUTHENTICATION STATE MONITOR

   - Identity change protection
   - Unexpected authentication cleanup
   - Expired login response protection
========================================================= */

function monitorAuthentication() {

    unsubscribeAuth = firebase.onAuthStateChanged(

        admin.auth,

        user => {

            if (leaving) return;


            /* Protect an already verified session */

            if (

                verifiedUser &&

                user !== verifiedUser

            ) {

                terminateSession({

                    reason:

                        "Administrator identity changed. Authenticate again.",

                    preserveDraft: true,

                    error: true

                });

                return;

            }


            /* Reject unexpected authentication outside
               an active login or restoration attempt */

            if (

                user &&

                !verifiedUser &&

                !busy &&

                initialized

            ) {

                terminateSession({

                    reason:

                        "Previous authentication attempt expired. Please sign in again.",

                    preserveDraft: true

                });

                return;

            }


            /* Refresh login button when auth state changes */

            if (!busy && !verifiedUser) {

                updateLoginButton();

            }

        },


        () => {

            if (leaving) return;

            ++generation;

            busy = false;

            lockDashboard();

            removeSession();

            showError(

                "Unable to monitor administrator authentication.",

                true

            );

        }

    );

}



/* =========================================================
   25. BROWSER LIFECYCLE PROTECTION
========================================================= */

document.addEventListener(

    "visibilitychange",

    () => {

        if (leaving || !verifiedUser) return;

        if (document.visibilityState === "hidden") {

            draft?.flush();

            persistSession();

        } else {

            sessionTick();

        }

    }

);


window.addEventListener("focus", () => {

    if (verifiedUser && !leaving) {

        sessionTick();

    }

});


window.addEventListener("pagehide", () => {

    leaving = true;

    ++generation;

    draft?.flush();

    if (session) persistSession();

    lockDashboard({

        preserveDraft: true

    });

    E.login.disabled = true;

    if (unsubscribeAuth) {

        unsubscribeAuth();

        unsubscribeAuth = null;

    }

});


window.addEventListener("pageshow", event => {

    if (event.persisted) {

        lockDashboard();

        location.reload();

    }

});


/* =========================================================
   26. AUTHENTICATION RECOVERY ACTIONS
========================================================= */

E.login.addEventListener(

    "click",

    loginAdministrator

);


E.retry.addEventListener("click", () => {

    if (busy || leaving) return;

    if (

        restartRequired ||

        !initialized ||

        admin?.auth.currentUser

    ) {

        location.reload();

        return;

    }

    loginAdministrator();

});


E.cancel.addEventListener("click", () => {

    location.replace("./index.html");

});


/* =========================================================
   27. ADMIN PORTAL INITIALISATION
========================================================= */


/* =========================================================
   ADMIN PORTAL INITIALISATION
   WITH PREMIUM BOOT EXPERIENCE
========================================================= */

async function initializeAdminPortal() {

    lockDashboard();

    hideError();

    busy = true;

    updateLoginButton();

    const token = ++generation;

    setStatus(

        "Initialising administration environment...",

        "loading"

    );

    setProgress("Connecting to Firebase...");

    boot?.update(

        "Initialising administration",

        "Connecting to Firebase authentication..."

    );

    boot?.step("bootStepFirebase", "active");

    try {

        /* LOAD FIREBASE CONFIGURATION */

        firebase = await withTimeout(

            import("./firebase-config.js"),

            CONFIG.initializationTimeout

        );

        if (

            leaving ||

            bootFailed() ||

            token !== generation

        ) return;


        /* INITIALISE SEPARATE ADMIN APP */

        admin = await withTimeout(

            firebase.initialiseAdminFirebase(),

            CONFIG.initializationTimeout

        );

        if (

            leaving ||

            bootFailed() ||

            token !== generation

        ) return;

        boot?.step("bootStepFirebase", "done");

        boot?.step("bootStepSession", "active");

        boot?.update(

            "Inspecting administrator session",

            "Checking your current authentication state..."

        );


        /* RESTORE FIREBASE AUTH STATE */

        await withTimeout(

            admin.auth.authStateReady(),

            CONFIG.initializationTimeout

        );

        if (

            leaving ||

            bootFailed() ||

            token !== generation

        ) return;

        boot?.step("bootStepSession", "done");

        initialized = true;

        monitorAuthentication();

        const existingUser = admin.auth.currentUser;


        /* EXISTING ADMINISTRATOR SESSION */

        if (existingUser) {

            const storedSession = readSession(

                existingUser.uid

            );

            if (storedSession) {

                boot?.step("bootStepOwner", "active");

                boot?.update(

                    "Restoring administrator session",

                    "Verifying identity and owner permissions..."

                );

            }

            await restoreAdministrator(

                existingUser,

                token

            );

            if (bootFailed() || leaving) {

                lockDashboard();

                return;

            }

            if (hasAdminSession()) {

                boot?.step("bootStepOwner", "done");

                boot?.update(

                    "Administrator access verified",

                    "Preparing your workspace..."

                );

            } else {

                boot?.step("bootStepOwner", "skipped");

            }

        }


        /* NO EXISTING AUTHENTICATED SESSION */

        else {

            removeSession();

            E.progress.hidden = true;

            boot?.step("bootStepOwner", "skipped");

            setStatus(

                "Ready. Administrator authentication required.",

                "idle"

            );

            boot?.update(

                "Authentication required",

                "Preparing administrator access portal..."

            );

        }

    } catch (error) {

        if (leaving || bootFailed()) return;

        initialized = Boolean(admin);

        boot?.step("bootStepOwner", "error");

        if (admin) {

            await terminateSession({

                reason:

                    "Administrator session could not be verified. " +

                    "Authenticate again.",

                preserveDraft: true,

                error: true

            });

        } else {

            restartRequired = true;

            showError(

                errorMessage(error),

                true

            );

        }

    } finally {

        busy = false;

        if (leaving) return;

        if (bootFailed()) {

            restartRequired = true;

            lockDashboard();

            E.login.disabled = true;

            return;

        }

        updateLoginButton();

        if (verifiedUser) {

            sessionTick();

        }

        /* Reveal only the final verified interface */

        boot?.finish();

    }

}



/* =========================================================
   28. START APPLICATION
========================================================= */

initializeAdminPortal().catch(() => {

    lockDashboard();

    E.login.disabled = true;

    E.statusText.textContent =

        "Admin Portal could not initialise. Reload the page.";

    boot?.fail(

        "An unexpected startup error occurred. " +

        "Please reload the administration portal."

    );

});


/* =========================================================
   END — NOTESMATE ADVANCED ADMIN SESSION CONTROLLER
========================================================= */
