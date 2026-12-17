
/* =========================================================
   NOTESMATE — PRIVATE DAILY TASK MANAGER
   SP4 — FIREBASE CONNECTED STUDY PLANNER

   Features:
   - Create / Edit / Delete
   - Deadline date and time
   - Completion tracking
   - Overdue indicators
   - Real-time Firestore synchronisation
   - Private UID-based storage
   - Secure lifecycle cleanup
   - Lightweight deadline scheduling
========================================================= */

"use strict";


import {

    auth,

    db

} from "./firebase-config.js";


import {

    collection,

    doc,

    query,

    orderBy,

    limit,

    onSnapshot,

    runTransaction,

    serverTimestamp,

    Timestamp

} from "https://www.gstatic.com/firebasejs/11.10.0/firebase-firestore.js";


/* =========================================================
   01. CONFIGURATION
========================================================= */

const CONFIG = Object.freeze({

    maxTitleLength: 150,

    maxVisibleTasks: 100,

    successDuration: 3000,

    maxTimerDelay: 2147483647

});


/* =========================================================
   02. DOM REFERENCES
========================================================= */

const $ = id => document.getElementById(id);

let refreshDeadlinePicker;

const E = {

    workspace: $("workspace"),

    panel: $("spDailyTasks"),

    overview: $("spOverviewHero"),

    add: $("spAddTaskBtn"),

    dialog: $("spTaskDialog"),

    dialogTitle: $("spTaskDialogTitle"),

    form: $("spTaskForm"),

    title: $("spTaskTitle"),

    date: $("spTaskDate"),

    time: $("spTaskTime"),

    formStatus: $("spTaskFormStatus"),

    list: $("spTaskList"),

    progress: $("spTaskProgress"),

    progressText: $("spTaskProgressText"),

    status: $("spTaskStatus")

};


/* =========================================================
   03. TASK CONTROLLER STATE
========================================================= */

const state = {

    initialized: false,

    active: false,

    verified: false,

    busy: false,

    user: null,

    tasks: [],

    editingId: null,

    editingVersion: null,

    generation: 0,

    unsubscribe: null,

    deadlineTimer: null,

    toastTimer: null,

    confirmation: null,

    sessionGuard: null,

    notify: null

};


/* =========================================================
   04. SAFE DOM UTILITIES
========================================================= */

function make(tag, className = "", text = "") {

    const node = document.createElement(tag);

    if (className) {

        node.className = className;

    }

    if (text !== "") {

        node.textContent = text;

    }

    return node;

}


const ICONS = Object.freeze({

    check:

        '<path d="m5 12 4 4L19 6"/>',

    edit:

        '<path d="m14 5 5 5M4 20l4-1L21 6l-5-5L3 14z"/>',

    delete:

        '<path d="M3 6h18M9 6V3h6v3M5 6l1 15h12l1-15M10 10v7M14 10v7"/>',

    calendar:

        '<rect x="3" y="5" width="18" height="16" rx="3"/>' +

        '<path d="M7 3v4m10-4v4M3 10h18m-13 5 3 3 5-5"/>',

    clock:

        '<circle cx="12" cy="12" r="9"/>' +

        '<path d="M12 7v5l4 2"/>',

    warning:

        '<path d="M12 3 2 21h20L12 3zM12 9v5m0 3h.01"/>'

});


function icon(name, size = 20) {

    const wrapper = make("span");

    const path =

        ICONS[name] || ICONS.calendar;

    wrapper.innerHTML = `

        <svg

            viewBox="0 0 24 24"

            width="${size}"

            height="${size}"

            fill="none"

            stroke="currentColor"

            stroke-width="1.7"

            stroke-linecap="round"

            stroke-linejoin="round"

            aria-hidden="true"

        >

            ${path}

        </svg>

    `;

    wrapper.setAttribute("aria-hidden", "true");

    return wrapper;

}


/* =========================================================
   05. SESSION VERIFICATION
========================================================= */

function available() {

    try {

        return Boolean(

            state.active &&

            state.user &&

            auth.currentUser === state.user &&

            !E.workspace.hidden &&

            !E.workspace.inert &&

            state.sessionGuard?.()

        );

    } catch {

        return false;

    }

}


function isCurrent(generation, user) {

    return available() &&

        generation === state.generation &&

        user === state.user;

}


function canWrite() {

    return available() &&

        state.verified &&

        !state.busy &&

        navigator.onLine !== false;

}


/* =========================================================
   06. FIRESTORE PATHS
========================================================= */

function taskCollection(user) {

    return collection(

        db,

        "users",

        user.uid,

        "tasks"

    );

}


function taskDocument(user, taskId) {

    return doc(

        taskCollection(user),

        taskId

    );

}


/* =========================================================
   07. LOCAL DATE / TIME UTILITIES

   Browser local timezone is used for task entry.
   Firestore stores the corresponding absolute timestamp.
========================================================= */

function pad(value) {

    return String(value).padStart(2, "0");

}


function localDateString(date) {

    return [

        date.getFullYear(),

        pad(date.getMonth() + 1),

        pad(date.getDate())

    ].join("-");

}


function localTimeString(date) {

    return [

        pad(date.getHours()),

        pad(date.getMinutes())

    ].join(":");

}


function readDeadline() {

    const date = E.date.value;

    const time = E.time.value;

    if (!date || !time) {

        return null;

    }

    const result = new Date(

        `${date}T${time}:00`

    );

    if (!Number.isFinite(result.getTime())) {

        return null;

    }

    if (

        localDateString(result) !== date ||

        localTimeString(result) !== time

    ) {

        return null;

    }

    return result;

}


function formatDeadline(timestamp) {

    const date = timestamp.toDate();

    const today = new Date();

    const tomorrow = new Date();

    tomorrow.setDate(today.getDate() + 1);

    let dayLabel;

    if (

        localDateString(date) ===

        localDateString(today)

    ) {

        dayLabel = "Today";

    } else if (

        localDateString(date) ===

        localDateString(tomorrow)

    ) {

        dayLabel = "Tomorrow";

    } else {

        dayLabel = date.toLocaleDateString(

            "en-IN",

            {

                day: "numeric",

                month: "short",

                year: "numeric"

            }

        );

    }

    const time = date.toLocaleTimeString(

        "en-IN",

        {

            hour: "numeric",

            minute: "2-digit",

            hour12: true

        }

    );

    return `${dayLabel} · ${time}`;

}


/* =========================================================
   08. STATUS AND ERROR HANDLING
========================================================= */

function setStatus(message, type = "info") {

    E.status.textContent = message;

    E.status.dataset.state = type;

}


function setFormStatus(message, type = "error") {

    E.formStatus.textContent = message;

    E.formStatus.dataset.state = type;

}


function errorMessage(error) {

    switch (error?.code) {

        case "permission-denied":

            return "Task access denied. Check your account or Firestore rules.";

        case "unauthenticated":

            return "Your session has expired. Please sign in again.";

        case "unavailable":

            return "Connection unavailable. Please reconnect and retry.";

        case "resource-exhausted":

            return "Database usage limit reached. Please try again later.";

        case "nm-task-missing":

            return "This task no longer exists.";

        case "nm-task-conflict":

            return "This task was changed on another device. Close the editor and try again.";

        case "nm-session-changed":

            return "Your account session changed.";

        default:

            return "Unable to complete the task operation. Please try again.";

    }

}


function taskError(code) {

    return Object.assign(

        new Error(code),

        { code }

    );

}


function notify(message, type = "success") {

    if (!available()) return;

    if (typeof state.notify === "function") {

        state.notify(message, type);

    }

}


/* =========================================================
   09. BUTTON STATE MANAGEMENT
========================================================= */

function updateControls() {

    const allowed = canWrite();

    E.add.disabled =

        !allowed ||

        state.tasks.length >= CONFIG.maxVisibleTasks;

    E.list.querySelectorAll(

        "button, input[type='checkbox']"

    ).forEach(control => {

        control.disabled = !allowed;

    });

}


function setBusy(busy) {

    state.busy = busy;

    E.form.setAttribute(

        "aria-busy",

        String(busy)

    );

    E.form.querySelectorAll(

        "input, button"

    ).forEach(control => {

        control.disabled = busy;

    });

    updateControls();

}


/* =========================================================
   10. TASK SORTING AND VALIDATION
========================================================= */

function validTaskRecord(record) {

    return (

        typeof record.title === "string" &&

        record.title.length > 0 &&

        record.title.length <= CONFIG.maxTitleLength &&

        typeof record.completed === "boolean" &&

        record.deadline instanceof Timestamp &&

        record.createdAt instanceof Timestamp &&

        record.updatedAt instanceof Timestamp

    );

}


function sortTasks(tasks) {

    return [...tasks].sort((a, b) => {

        return Number(a.completed) -

            Number(b.completed) ||

            a.deadline.toMillis() -

            b.deadline.toMillis() ||

            a.createdAt.toMillis() -

            b.createdAt.toMillis();

    });

}


/* =========================================================
   11. PROGRESS BAR
========================================================= */

function renderProgress() {

    if (!state.verified) {

        E.progress.value = 0;

        E.progressText.textContent = "—";

        return;

    }

    const total = state.tasks.length;

    const completed = state.tasks.filter(

        task => task.completed

    ).length;

    E.progress.value = total

        ? Math.round(completed / total * 100)

        : 0;

    E.progressText.textContent =

        `${completed}/${total} completed`;

}


/* =========================================================
   12. TASK CARD BUTTONS
========================================================= */

function actionButton(

    name,

    label,

    callback,

    extraClass = ""

) {

    const button = make(

        "button",

        "sp-task-action " + extraClass

    );

    button.type = "button";

    button.title = label;

    button.setAttribute(

        "aria-label",

        label

    );

    button.append(icon(name, 17));

    button.addEventListener(

        "click",

        callback

    );

    return button;

}


/* =========================================================
   13. INDIVIDUAL TASK CARD
========================================================= */

function createTaskCard(task, animate = false) {

    const card = make(

        "article",

        "sp-task-item"

    );

    card.dataset.taskId = task.id;

    if (animate) {

        card.classList.add("is-new");

    }

    const overdue =

        !task.completed &&

        task.deadline.toMillis() < Date.now();

    card.classList.toggle(

        "is-completed",

        task.completed

    );

    card.classList.toggle(

        "is-overdue",

        overdue

    );


    /* COMPLETION BUTTON */

    const check = make(

        "button",

        "sp-task-check"

    );

    check.type = "button";

    check.setAttribute(

        "aria-pressed",

        String(task.completed)

    );

    check.setAttribute(

        "aria-label",

        task.completed

            ? "Mark task as incomplete"

            : "Mark task as completed"

    );

    if (task.completed) {

        check.append(icon("check", 19));

    } else {

        check.append(

            make(

                "span",

                "sp-task-checkbox-empty"

            )

        );

    }

    check.addEventListener(

        "click",

        () => void toggleTask(task)

    );


    /* TASK DESCRIPTION */

    const copy = make(

        "div",

        "sp-task-copy"

    );

    const title = make(

        "strong",

        "",

        task.title

    );

    const deadline = make(

        "span",

        "sp-task-deadline"

    );

    deadline.append(

        icon("clock", 12),

        make(

            "span",

            "",

            formatDeadline(task.deadline)

        )

    );

    const tag = make(

        "span",

        "sp-task-tag",

        task.completed

            ? "Completed"

            : overdue

                ? "Overdue"

                : "Pending"

    );

    if (task.completed) {

        tag.classList.add("is-done");

    } else if (overdue) {

        tag.classList.add("is-overdue");

    }

    copy.append(

        title,

        deadline,

        tag

    );


    /* EDIT / DELETE */

    const actions = make(

        "div",

        "sp-task-actions"

    );

    actions.append(

        actionButton(

            "edit",

            "Edit task",

            () => openEditor(task)

        ),

        actionButton(

            "delete",

            "Delete task",

            () => confirmDelete(task),

            "is-delete"

        )

    );

    card.append(

        check,

        copy,

        actions

    );

    return card;

}


/* =========================================================
   14. RENDER TASK LIST
========================================================= */

function renderTasks() {

    if (!available()) return;

    const previousIds = new Set(

        Array.from(

            E.list.querySelectorAll("[data-task-id]"),

            node => node.dataset.taskId

        )

    );

    const previousScroll = E.list.scrollTop;

    E.list.replaceChildren();

    renderProgress();

    if (!state.verified) {

        E.list.append(

            make(

                "div",

                "sp-task-empty",

                "Waiting for verified task data..."

            )

        );

        updateControls();

        return;

    }

    if (!state.tasks.length) {

        const empty = make(

            "div",

            "sp-task-empty sp-task-empty-premium"

        );

        const symbol = icon("calendar", 32);

        symbol.className = "sp-task-empty-icon";

        empty.append(

            symbol,

            make(

                "strong",

                "",

                "A fresh start!"

            ),

            make(

                "p",

                "",

                "Add your first study task and make today productive."

            )

        );

        E.list.append(empty);

    } else {

        const fragment =

            document.createDocumentFragment();

        for (const task of sortTasks(state.tasks)) {

            fragment.append(

                createTaskCard(

                    task,

                    !previousIds.has(task.id)

                )

            );

        }

        E.list.append(fragment);

    }

    E.list.scrollTop = previousScroll;

    updateControls();

    scheduleDeadlineUpdate();

}


/* =========================================================
   15. BATTERY-FRIENDLY DEADLINE ENGINE

   No continuous setInterval.
   Schedule only the next necessary deadline update.
========================================================= */

function stopDeadlineTimer() {

    clearTimeout(state.deadlineTimer);

    state.deadlineTimer = null;

}


function scheduleDeadlineUpdate() {

    stopDeadlineTimer();

    if (

        !available() ||

        !state.verified ||

        document.hidden ||

        E.overview.hidden

    ) return;

    const now = Date.now();

    const futureDeadlines = state.tasks

        .filter(task =>

            !task.completed &&

            task.deadline.toMillis() > now

        )

        .map(task => task.deadline.toMillis());

    const midnight = new Date();

    midnight.setHours(24, 0, 0, 0);

    const nextUpdate = Math.min(

        midnight.getTime(),

        ...futureDeadlines

    );

    const delay = Math.min(

        CONFIG.maxTimerDelay,

        Math.max(

            100,

            nextUpdate - now + 100

        )

    );

    state.deadlineTimer = setTimeout(() => {

        if (available()) {

            renderTasks();

        }

    }, delay);

}


/* =========================================================
   16. ADD / EDIT TASK DIALOG
========================================================= */

function openEditor(task = null) {

    if (!canWrite()) return;

    if (

        !task &&

        state.tasks.length >= CONFIG.maxVisibleTasks

    ) return;

    state.editingId = task?.id || null;

    state.editingVersion = task?.updatedAt || null;

    E.dialogTitle.textContent =

        task

            ? "Edit Daily Task"

            : "Add Daily Task";

    E.form.reset();

    setFormStatus("");

    if (task) {

        const date = task.deadline.toDate();

        E.title.value = task.title;

        E.date.value = localDateString(date);

        E.time.value = localTimeString(date);

    } else {

        const nextHour = new Date(

            Date.now() + 60 * 60 * 1000

        );

        nextHour.setSeconds(0, 0);

        E.date.value =

            localDateString(nextHour);

        E.time.value =

            localTimeString(nextHour);

    }
    refreshDeadlinePicker();
    if (!E.dialog.open) {

        E.dialog.showModal();

    }

    /* Prevent automatic mobile keyboard */

    const closeButton = E.dialog.querySelector(
        '[data-sp-close="spTaskDialog"]'
    );

    if (closeButton) {

        closeButton.focus({

            preventScroll: true

        });

    }

}


/* =========================================================
   17. FIRESTORE TRANSACTION GUARD
========================================================= */

function assertSession(generation, user) {

    if (!isCurrent(generation, user)) {

        throw taskError("nm-session-changed");

    }

}


function assertRecord(snapshot, expectedVersion) {

    if (!snapshot.exists()) {

        throw taskError("nm-task-missing");

    }

    const actualVersion =

        snapshot.data().updatedAt;

    if (

        !actualVersion ||

        !expectedVersion ||

        !actualVersion.isEqual(expectedVersion)

    ) {

        throw taskError("nm-task-conflict");

    }

}


/* =========================================================
   18. SAVE NEW OR EDITED TASK
========================================================= */

async function saveTask(event) {

    event.preventDefault();

    if (!canWrite() || !E.dialog.open) return;

    const title = E.title.value

        .trim()

        .replace(/\s+/g, " ");

    const deadline = readDeadline();

    const editingId = state.editingId;

    const expectedVersion = state.editingVersion;

    const existing = state.tasks.find(

        task => task.id === editingId

    );

    if (

        !title ||

        title.length > CONFIG.maxTitleLength

    ) {

        setFormStatus(

            "Enter a task name of up to 150 characters."

        );

        return;

    }

    if (!deadline) {

        setFormStatus(

            "Choose a valid completion date and time."

        );

        return;

    }

    const unchangedDeadline =

        existing &&

        localDateString(existing.deadline.toDate()) === E.date.value &&

        localTimeString(existing.deadline.toDate()) === E.time.value;

    if (

        !unchangedDeadline &&

        deadline.getTime() <= Date.now()

    ) {

        setFormStatus(

            "Completion deadline must be in the future."

        );

        return;

    }

    if (

        !editingId &&

        state.tasks.length >= CONFIG.maxVisibleTasks

    ) {

        setFormStatus(

            "Task list limit reached. Delete an older task first."

        );

        return;

    }

    const user = state.user;

    const generation = state.generation;

    setBusy(true);

    setFormStatus(

        "Saving your task...",

        "loading"

    );

    try {

        const reference = editingId

            ? taskDocument(user, editingId)

            : doc(taskCollection(user));

        await runTransaction(

            db,

            async transaction => {

                assertSession(generation, user);

                if (editingId) {

                    const snapshot =

                        await transaction.get(reference);

                    assertSession(generation, user);

                    assertRecord(

                        snapshot,

                        expectedVersion

                    );

                    transaction.update(

                        reference,

                        {

                            title,

                            deadline: unchangedDeadline

                                ? snapshot.data().deadline

                                : Timestamp.fromDate(deadline),

                            updatedAt: serverTimestamp()

                        }

                    );

                } else {

                    transaction.set(

                        reference,

                        {

                            title,

                            deadline: Timestamp.fromDate(deadline),

                            completed: false,

                            createdAt: serverTimestamp(),

                            updatedAt: serverTimestamp()

                        }

                    );

                }

            }

        );

        if (!isCurrent(generation, user)) return;

        E.dialog.close();

        notify(

            editingId

                ? "Task updated successfully."

                : "Task added successfully."

        );

    } catch (error) {

        if (!isCurrent(generation, user)) return;

        setFormStatus(

            errorMessage(error)

        );

        console.warn(

            "[NotesMate Tasks]",

            error?.code || "save-failed"

        );

    } finally {

        if (isCurrent(generation, user)) {

            setBusy(false);

        }

    }

}


/* =========================================================
   19. TOGGLE TASK COMPLETION
========================================================= */

async function toggleTask(task) {

    if (!canWrite()) return;

    const user = state.user;

    const generation = state.generation;

    setBusy(true);

    try {

        await runTransaction(

            db,

            async transaction => {

                assertSession(generation, user);

                const reference =

                    taskDocument(user, task.id);

                const snapshot =

                    await transaction.get(reference);

                assertSession(generation, user);

                assertRecord(

                    snapshot,

                    task.updatedAt

                );

                transaction.update(

                    reference,

                    {

                        completed: !task.completed,

                        updatedAt: serverTimestamp()

                    }

                );

            }

        );

        if (!isCurrent(generation, user)) return;

        notify(

            task.completed

                ? "Task marked as pending."

                : "Great work! Task completed."

        );

    } catch (error) {

        if (!isCurrent(generation, user)) return;

        setStatus(

            errorMessage(error),

            "error"

        );

    } finally {

        if (isCurrent(generation, user)) {

            setBusy(false);

        }

    }

}


/* =========================================================
   20. PREMIUM DELETE CONFIRMATION
========================================================= */

function confirmDelete(task) {

    if (

        !canWrite() ||

        state.confirmation?.open

    ) return;

    const dialog = make(

        "dialog",

        "sp-dialog sp-task-delete-dialog"

    );

    dialog.dataset.spTheme =

        E.workspace.dataset.spTheme || "dark";

    dialog.setAttribute(

        "aria-label",

        "Confirm task deletion"

    );

    const symbol = icon("delete", 30);

    symbol.className = "sp-task-delete-icon";

    const actions = make(

        "div",

        "sp-dialog-actions"

    );

    const cancel = make(

        "button",

        "sp-secondary-button",

        "Keep Task"

    );

    cancel.type = "button";

    const remove = make(

        "button",

        "sp-danger-button",

        "Yes, Delete"

    );

    remove.type = "button";

    cancel.addEventListener(

        "click",

        () => dialog.close()

    );

    remove.addEventListener(

        "click",

        () => {

            dialog.close();

            void deleteTask(task);

        }

    );

    actions.append(

        cancel,

        remove

    );

    dialog.append(

        symbol,

        make(

            "h2",

            "",

            "Delete this task?"

        ),

        make(

            "p",

            "",

            task.title

        ),

        make(

            "p",

            "",

            "This task will be permanently removed from your personal planner."

        ),

        actions

    );

    dialog.addEventListener(

        "close",

        () => {

            dialog.replaceChildren();

            dialog.remove();

            if (state.confirmation === dialog) {

                state.confirmation = null;

            }

        },

        { once: true }

    );

    document.body.append(dialog);

    state.confirmation = dialog;

    dialog.showModal();

    cancel.focus();

}


/* =========================================================
   21. DELETE TASK
========================================================= */

async function deleteTask(task) {

    if (!canWrite()) return;

    const user = state.user;

    const generation = state.generation;

    setBusy(true);

    try {

        await runTransaction(

            db,

            async transaction => {

                assertSession(generation, user);

                const reference =

                    taskDocument(user, task.id);

                const snapshot =

                    await transaction.get(reference);

                assertSession(generation, user);

                assertRecord(

                    snapshot,

                    task.updatedAt

                );

                transaction.delete(reference);

            }

        );

        if (!isCurrent(generation, user)) return;

        notify("Task deleted successfully.");

    } catch (error) {

        if (!isCurrent(generation, user)) return;

        setStatus(

            errorMessage(error),

            "error"

        );

    } finally {

        if (isCurrent(generation, user)) {

            setBusy(false);

        }

    }

}


/* =========================================================
   22. FIRESTORE LISTENER CLEANUP
========================================================= */

function stopListener() {

    state.unsubscribe?.();

    state.unsubscribe = null;

    stopDeadlineTimer();

}


/* =========================================================
   23. REAL-TIME TASK SYNCHRONISATION
========================================================= */

function subscribeTasks() {

    if (!available()) return;

    stopListener();

    state.verified = false;

    state.tasks = [];

    const generation = ++state.generation;

    const user = state.user;

    renderTasks();

    setStatus(

        "Connecting to your personal planner...",

        "loading"

    );

    if (navigator.onLine === false) {

        setStatus(

            "Offline. Reconnect to access your saved tasks.",

            "error"

        );

        return;

    }

    const tasksQuery = query(

        taskCollection(user),

        orderBy("createdAt", "desc"),

        limit(CONFIG.maxVisibleTasks)

    );

    state.unsubscribe = onSnapshot(

        tasksQuery,

        {

            includeMetadataChanges: true

        },

        snapshot => {

            if (!isCurrent(generation, user)) return;

            if (

                snapshot.metadata.fromCache ||

                snapshot.metadata.hasPendingWrites

            ) {

                if (

                    snapshot.metadata.fromCache

                ) {

                    state.verified = false;

                    state.tasks = [];

                    renderTasks();

                }

                setStatus(

                    "Waiting for server confirmation...",

                    "loading"

                );

                updateControls();

                return;

            }

            const records = snapshot.docs.map(

                item => ({

                    ...item.data(),

                    id: item.id

                })

            );

            if (!records.every(validTaskRecord)) {

                state.verified = false;

                state.tasks = [];

                renderTasks();

                setStatus(

                    "Some task records could not be verified.",

                    "error"

                );

                return;

            }

            state.tasks = records;

            state.verified = true;

            renderTasks();

            setStatus(

                records.length >= CONFIG.maxVisibleTasks

                    ? "Showing up to 100 tasks. Delete older tasks to add more."

                    : "Tasks synced securely",

                "success"

            );

        },

        error => {

            if (!isCurrent(generation, user)) return;

            state.tasks = [];

            state.verified = false;

            stopListener();

            renderTasks();

            setStatus(

                errorMessage(error),

                "error"

            );

            console.warn(

                "[NotesMate Tasks]",

                error?.code || "listener-failed"

            );

        }

    );

}


/* =========================================================
   24. CONNECTION RECOVERY
========================================================= */

function handleOffline() {

    if (!available()) return;

    state.verified = false;

    state.tasks = [];

    stopDeadlineTimer();

    renderTasks();

    setStatus(

        "You are offline. Saved tasks will return after reconnection.",

        "error"

    );

}


function handleOnline() {

    if (!available()) return;

    if (state.busy) {

        /*
           Existing Firestore listener will recover.
           Avoid invalidating an unfinished transaction.
        */

        return;

    }

    subscribeTasks();

}


/* =========================================================
   25. CONTROLLER INITIALISATION
========================================================= */

export function initialiseStudentTasks({

    isSessionReady,

    showToast

}) {

    if (state.initialized) return;

    if (typeof isSessionReady !== "function") {

        throw new Error(

            "Daily Tasks requires a verified session guard."

        );

    }

    state.sessionGuard = isSessionReady;

    state.notify = showToast;

    state.initialized = true;

    E.add.disabled = true;
    refreshDeadlinePicker = installDeadlinePicker(E);
    E.add.addEventListener(

        "click",

        () => openEditor()

    );

    E.form.addEventListener(

        "submit",

        saveTask

    );

    E.dialog.addEventListener(

        "cancel",

        event => {

            if (state.busy) {

                event.preventDefault();

            }

        }

    );

    E.dialog.addEventListener(

        "close",

        () => {

            state.editingId = null;

            state.editingVersion = null;

            E.form.reset();

            setFormStatus("");

        }

    );

    window.addEventListener(

        "offline",

        handleOffline

    );

    window.addEventListener(

        "online",

        handleOnline

    );

    document.addEventListener(

        "visibilitychange",

        () => {

            if (document.hidden) {

                stopDeadlineTimer();

            } else if (available()) {

                renderTasks();

            }

        }

    );

    const overviewObserver =

        new MutationObserver(() => {

            if (E.overview.hidden) {

                stopDeadlineTimer();

            } else if (available()) {

                renderTasks();

            }

        });

    overviewObserver.observe(

        E.overview,

        {

            attributes: true,

            attributeFilter: ["hidden"]

        }

    );

    console.info(

        "[NotesMate] Daily Task Manager ready."

    );

}


/* =========================================================
   26. ACTIVATE VERIFIED STUDENT SESSION
========================================================= */

export function activateStudentTasks(user) {

    if (

        !state.initialized ||

        !user ||

        auth.currentUser !== user ||

        !state.sessionGuard?.()

    ) return;

    if (

        state.active &&

        state.user === user

    ) {

        scheduleDeadlineUpdate();

        return;

    }

    clearStudentTasks();

    state.user = user;

    state.active = true;

    subscribeTasks();

}


/* =========================================================
   27. PRIVATE TASK SESSION CLEANUP
========================================================= */

export function clearStudentTasks() {

    if (!state.initialized) return;

    state.active = false;

    state.verified = false;

    ++state.generation;

    stopListener();

    clearTimeout(state.toastTimer);

    state.toastTimer = null;

    if (E.dialog.open) {

        E.dialog.close();

    }

    if (state.confirmation?.open) {

        state.confirmation.close();

    }

    state.confirmation?.remove();

    state.confirmation = null;

    state.user = null;

    state.tasks = [];

    state.editingId = null;

    state.editingVersion = null;

    state.busy = false;

    E.form.reset();

    E.form.removeAttribute("aria-busy");

    E.form.querySelectorAll(

        "input, button"

    ).forEach(control => {

        control.disabled = false;

    });

    E.list.replaceChildren();

    E.progress.value = 0;

    E.progressText.textContent = "—";

    E.status.textContent = "";

    E.formStatus.textContent = "";

    E.add.disabled = true;

}
/* =====================================================
   NOTESMATE — SP4.1
   PREMIUM ANIMATED DATE & TIME PICKER
===================================================== */

function installDeadlinePicker({
    date,
    time,
    form,
    dialog
}) {

    const grid = date.closest(".sp-form-grid");

    if (!grid || !grid.contains(time)) {
        return () => { };
    }


    /* PICKER CONTAINER */

    const panel = document.createElement("section");

    panel.className = "nm-picker";

    panel.id = "nmDeadlinePanel";

    panel.hidden = true;

    grid.after(panel);


    /* HELPER FUNCTIONS */

    const pad = number =>
        String(number).padStart(2, "0");


    function make(parent, tag, text) {

        const element = document.createElement(tag);

        element.textContent = text;

        parent.append(element);

        return element;

    }


    function button(parent, text, label, action) {

        const element = make(
            parent,
            "button",
            text
        );

        element.type = "button";

        element.setAttribute(
            "aria-label",
            label
        );

        element.onclick = action;

        return element;

    }


    /* LIGHTWEIGHT ANIMATION ENGINE */

    function animate(element, x = 0, y = 0) {

        if (
            !element.animate ||
            window.matchMedia(
                "(prefers-reduced-motion: reduce)"
            ).matches
        ) {
            return;
        }

        element.animate(

            [
                {
                    opacity: 0.25,
                    transform:
                        `translate(${x}px, ${y}px)`
                },

                {
                    opacity: 1,
                    transform: "translate(0, 0)"
                }
            ],

            {
                duration: 280,

                easing:
                    "cubic-bezier(.22, 1, .36, 1)"
            }

        );

    }


    /* LOCAL DATE HELPERS */

    const local = () =>
        new Date(date.value + "T12:00:00");

    const today = () =>
        localDateString(new Date());


    let mode = "";

    let month;

    let original = "";


    /* CREATE CUSTOM DATE AND TIME BUTTONS */

    const triggers = [date, time].map(

        (input, index) => {

            const element = button(

                input.parentElement,

                "",

                "",

                () => open(
                    index ? "time" : "date"
                )

            );

            element.className = "nm-trigger";

            element.id = input.id + "Picker";

            element.setAttribute(
                "aria-controls",
                panel.id
            );

            if (input.labels?.length) {

                input.labels[0].htmlFor =
                    element.id;

            }

            input.hidden = true;

            return element;

        }

    );


    /* SYNC DISPLAY WITH ORIGINAL INPUTS */

    function sync() {

        const labels = [

            date.value

                ? local().toLocaleDateString(

                    "en-GB",

                    {
                        day: "numeric",
                        month: "short",
                        year: "numeric"
                    }

                )

                : "Select date",


            time.value

                ? new Date(

                    "2000-01-01T" + time.value

                ).toLocaleTimeString(

                    "en-US",

                    {
                        hour: "numeric",
                        minute: "2-digit",
                        hour12: true
                    }

                )

                : "Select time"

        ];


        triggers.forEach((element, index) => {

            element.textContent = labels[index];

            element.setAttribute(

                "aria-label",

                (
                    index
                        ? "Completion time, "
                        : "Completion date, "
                ) + labels[index]

            );

            element.setAttribute(

                "aria-expanded",

                String(

                    mode === (
                        index ? "time" : "date"
                    )

                )

            );

        });

    }


    /* CLOSE PICKER */

    function close(focus = false) {

        const current = mode;

        mode = "";

        panel.hidden = true;

        panel.replaceChildren();

        sync();

        if (focus && current) {

            triggers[
                current === "time" ? 1 : 0
            ].focus();

        }

    }


    /* OPEN PICKER */

    function open(key) {

        if (date.disabled || time.disabled) {
            return;
        }

        if (mode === key) {

            close(true);

            return;

        }

        mode = key;

        panel.hidden = false;

        panel.replaceChildren();

        sync();


        if (mode === "date") {

            month = date.value
                ? local()
                : new Date();

            month.setDate(1);

            calendar(0);

        } else {

            clock();

        }


        animate(panel, 0, -12);

        panel.scrollIntoView({
            block: "nearest"
        });

    }


    /* SELECT DATE */

    function pick(value) {

        if (date.disabled) return;

        date.value = value;

        close(true);

        animate(triggers[0], 0, -5);

    }


    /* =================================================
       PREMIUM CALENDAR
    ================================================= */

    function calendar(direction) {

        panel.replaceChildren();


        /* HEADER */

        const header = make(
            panel,
            "div",
            ""
        );

        header.className = "nm-row";


        const title = make(

            header,

            "strong",

            month.toLocaleDateString(

                "en-GB",

                {
                    month: "long",
                    year: "numeric"
                }

            )

        );

        title.setAttribute(
            "aria-live",
            "polite"
        );


        /* PREVIOUS AND NEXT MONTH */

        for (const step of [-1, 1]) {

            button(

                header,

                step < 0 ? "‹" : "›",

                step < 0
                    ? "Previous month"
                    : "Next month",

                () => {

                    month.setMonth(
                        month.getMonth() + step
                    );

                    calendar(step);

                }

            );

        }


        /* CALENDAR DAYS */

        const days = make(
            panel,
            "div",
            ""
        );

        days.className = "nm-days";


        const weekdays = [
            "Mo",
            "Tu",
            "We",
            "Th",
            "Fr",
            "Sa",
            "Su"
        ];


        weekdays.forEach(day => {

            make(days, "span", day);

        });


        const now = today();


        for (

            let d = new Date(month);

            d.getMonth() === month.getMonth();

            d.setDate(d.getDate() + 1)

        ) {

            const value = localDateString(d);

            const number = d.getDate();


            /* BLOCK PAST DATES */

            const past =
                value < now &&
                value !== original;


            const cell = past

                ? make(
                    days,
                    "span",
                    number
                )

                : button(

                    days,

                    number,

                    d.toDateString(),

                    () => pick(value)

                );


            /* CORRECT FIRST DAY ALIGNMENT */

            if (number === 1) {

                cell.style.gridColumnStart =

                    String(
                        (d.getDay() + 6) % 7 + 1
                    );

            }


            /* SELECTED DATE */

            if (!past) {

                cell.setAttribute(

                    "aria-pressed",

                    String(value === date.value)

                );

            }


            /* TODAY HIGHLIGHT */

            if (value === now) {

                cell.setAttribute(
                    "aria-current",
                    "date"
                );

            }

        }


        /* QUICK DATE SELECTION */

        const actions = make(
            panel,
            "div",
            ""
        );

        actions.className = "nm-row";


        ["Today", "Tomorrow"].forEach(

            (label, index) => {

                button(

                    actions,

                    label,

                    label,

                    () => {

                        const selected = new Date();

                        selected.setDate(
                            selected.getDate() + index
                        );

                        pick(
                            localDateString(selected)
                        );

                    }

                );

            }

        );


        /* MONTH SLIDE ANIMATION */

        if (direction) {

            header.querySelectorAll("button")[

                direction < 0 ? 0 : 1

            ].focus({

                preventScroll: true

            });

            animate(
                days,
                24 * direction,
                0
            );

        }

    }


    /* =================================================
       PREMIUM ANIMATED TIME PICKER
    ================================================= */

    function clock() {

        const row = make(
            panel,
            "div",
            ""
        );

        row.className = "nm-clock";


        let [hour, minute] = (

            time.value || "12:00"

        ).split(":").map(Number);


        const parts = [];


        /* UPDATE TIME DISPLAY */

        function update() {

            time.value =
                pad(hour) + ":" + pad(minute);


            parts[0].textContent =
                pad(hour % 12 || 12);

            parts[1].textContent =
                pad(minute);


            periods.forEach((element, index) => {

                element.setAttribute(

                    "aria-pressed",

                    String(

                        index === Math.floor(hour / 12)

                    )

                );

            });

            sync();

        }


        /* HOUR AND MINUTE CONTROLS */

        ["Hour", "Minute"].forEach(

            (label, index) => {

                const group = make(
                    row,
                    "div",
                    ""
                );

                group.className = "nm-spin";


                function turn(step) {

                    if (time.disabled) return;


                    if (index) {

                        minute =

                            (
                                (minute + step) % 60 + 60
                            ) % 60;

                    } else {

                        hour =

                            (
                                (hour + step) % 24 + 24
                            ) % 24;

                    }

                    update();

                    animate(

                        parts[index],

                        0,

                        step > 0 ? 14 : -14

                    );

                }


                /* INCREASE BUTTON */

                button(

                    group,

                    "⌃",

                    "Increase " + label,

                    () => turn(1)

                );


                /* TIME VALUE */

                const value = make(
                    group,
                    "strong",
                    ""
                );

                parts.push(value);

                value.tabIndex = 0;

                value.setAttribute(
                    "aria-label",
                    label
                );

                value.setAttribute(
                    "aria-live",
                    "polite"
                );


                /* KEYBOARD SUPPORT */

                value.onkeydown = event => {

                    if (

                        event.key === "ArrowUp" ||

                        event.key === "ArrowDown"

                    ) {

                        event.preventDefault();

                        turn(

                            event.key === "ArrowUp"

                                ? 1

                                : -1

                        );

                    }

                };


                /* MOBILE SWIPE SUPPORT */

                let start;


                value.onpointerdown = event => {

                    if (time.disabled) return;

                    start = event.clientY;

                    value.setPointerCapture(
                        event.pointerId
                    );

                };


                value.onpointermove = event => {

                    if (

                        start === undefined ||

                        !value.hasPointerCapture(
                            event.pointerId
                        )

                    ) {
                        return;
                    }


                    const steps = Math.trunc(

                        (start - event.clientY) / 18

                    );


                    if (steps) {

                        start -= steps * 18;

                        turn(steps);

                    }

                };


                value.onlostpointercapture = () => {

                    start = undefined;

                };


                /* MOUSE WHEEL SUPPORT */

                value.onwheel = event => {

                    if (

                        document.activeElement !== value ||

                        !event.deltaY

                    ) {
                        return;
                    }

                    event.preventDefault();

                    turn(
                        event.deltaY < 0 ? 1 : -1
                    );

                };


                /* DECREASE BUTTON */

                button(

                    group,

                    "⌄",

                    "Decrease " + label,

                    () => turn(-1)

                );


                if (!index) {

                    make(row, "b", ":");

                }

            }

        );


        /* AM AND PM CONTROL */

        const side = make(
            row,
            "div",
            ""
        );


        const periods = ["AM", "PM"].map(

            (label, index) => {

                return button(

                    side,

                    label,

                    label,

                    () => {

                        if (time.disabled) return;

                        hour =
                            hour % 12 + 12 * index;

                        update();

                        animate(side, 0, 5);

                    }

                );

            }

        );


        update();


        /* TIME PICKER FOOTER */

        const foot = make(
            panel,
            "div",
            ""
        );

        foot.className = "nm-row";


        make(

            foot,

            "span",

            "Swipe or use arrows"

        );


        button(

            foot,

            "Done",

            "Confirm time",

            () => {

                close(true);

                animate(triggers[1], 0, -5);

            }

        );

    }


    /* ESCAPE KEY SUPPORT */

    dialog.addEventListener(

        "cancel",

        event => {

            if (mode) {

                event.preventDefault();

                close(true);

            }

        }

    );


    /* RESET AND LOGOUT CLEANUP */

    form.addEventListener(

        "reset",

        () => {

            original = "";

            close();

            queueMicrotask(sync);

        }

    );


    /* ADD AND EDIT TASK SYNCHRONISATION */

    return () => {

        original = date.value;

        close();

    };

}


/* =====================================================
   END — SP4.1 PREMIUM DATE AND TIME PICKER
===================================================== */


/* =========================================================
   END — NOTESMATE DAILY TASK MANAGER
   SP4
========================================================= */
