
/* =========================================================
   NOTESMATE — ACADEMIC COMMAND CENTER
   PHASE 3.4 — FUNCTIONAL ACADEMIC MANAGEMENT

   - Course and semester selection
   - Subject creation and editing
   - Unit creation and editing
   - Archive and restore
   - Duplicate prevention
   - Real-time Firestore subscriptions
   - Verified owner operations
   - Workspace lifecycle cleanup
========================================================= */

"use strict";


/* =========================================================
   01. IMPORTS
========================================================= */

import {

    initialiseAdminFirebase,
    verifyAdminAccess

} from "./firebase-config.js";


import {

    collection,
    doc,
    query,
    where,
    onSnapshot,
    runTransaction,
    serverTimestamp

} from "https://www.gstatic.com/firebasejs/11.10.0/firebase-firestore.js";


import {

    registerAdminModule,
    createIcon

} from "./admin.js";


import {

    ACADEMIC_COURSES,
    ACADEMIC_SEMESTERS,
    ACADEMIC_LIMITS,
    getCourseById,
    isValidAcademicContext,
    isValidUnitNumber,
    normalizeAcademicText

} from "./academic-config.js";


/* =========================================================
   02. SAFE DOM UTILITIES
========================================================= */

function element(tag, className = "", text = "") {

    const node = document.createElement(tag);

    if (className) {

        node.className = className;

    }

    if (text !== "") {

        node.textContent = text;

    }

    return node;

}


function icon(name, size = 20) {

    const node = element("span", "ac-icon");

    node.innerHTML = createIcon(name, size);

    node.setAttribute("aria-hidden", "true");

    return node;

}


function button(text, action, primary = false) {

    const node = element(

        "button",

        primary ? "ac-button ac-primary" : "ac-button",

        text

    );

    node.type = "button";

    node.addEventListener("click", action);

    return node;

}


function field(labelText, input) {

    const wrapper = element("label", "ac-field");

    wrapper.append(

        element("span", "ac-field-label", labelText),

        input

    );

    return wrapper;

}


function inputField({

    placeholder = "",

    maximum = 120,

    value = "",

    required = true,

    type = "text"

} = {}) {

    const input = element("input", "ac-input");

    input.type = type;

    input.placeholder = placeholder;

    input.maxLength = maximum;

    input.required = required;

    input.value = value;

    input.autocomplete = "off";

    return input;

}


function textareaField(value, maximum) {

    const input = element("textarea", "ac-input");

    input.rows = 4;

    input.maxLength = maximum;

    input.value = value || "";

    return input;

}


function emptyState(text) {

    const wrapper = element("div", "ac-empty");

    wrapper.append(

        icon("subjects", 28),

        element("p", "", text)

    );

    return wrapper;

}


/* =========================================================
   03. ERROR MESSAGES
========================================================= */

function errorMessage(error) {

    switch (error?.code) {

        case "permission-denied":

            return "Access denied. Check owner permission and academic rules.";

        case "unavailable":

            return "Database unavailable. Check your internet connection.";

        case "resource-exhausted":

            return "Firestore quota reached. Try again later.";

        case "failed-precondition":

            return "Database configuration or index required. Check Console.";

        case "ac-duplicate":

            return "This academic record already exists.";

        case "ac-parent":

            return "Restore the parent subject before managing active units.";

        case "ac-missing":

            return "This record no longer exists.";

        case "ac-conflict":

            return "Record changed elsewhere. Close and reopen the editor.";

        case "ac-session":

            return "Administrator session is no longer available.";

        default:

            return "Operation could not be confirmed. Check your connection.";

    }

}


function academicError(code) {

    return Object.assign(

        new Error(code),

        { code }

    );

}


/* =========================================================
   04. STABLE DOCUMENT IDENTIFIERS
========================================================= */

function subjectDocumentId(courseId, semester, code) {

    return `${courseId}_${semester}_${code}`;

}


function unitDocumentId(subjectId, unitNumber) {

    return `${subjectId}_unit_${unitNumber}`;

}


function sameVersion(a, b) {

    return Boolean(

        a && b &&

        typeof a.isEqual === "function" &&

        a.isEqual(b)

    );

}


/* =========================================================
   05. ACADEMIC MODULE
========================================================= */

function mountAcademicManager({

    container,

    signal,

    isCurrent

}, mode = "subjects") {

    const state = {

        admin: null,

        user: null,

        disposed: false,

        busy: false,

        courseId: ACADEMIC_COURSES[0].id,

        semester: ACADEMIC_SEMESTERS[0],

        subjects: [],

        units: [],

        selectedSubjectId: null,

        subjectUnsubscribe: null,

        unitUnsubscribe: null,

        subjectGeneration: 0,

        unitGeneration: 0,

        subjectsVerified: false,

        unitsVerified: false,

        search: ""

    };


    /* =====================================================
       06. SESSION LIFECYCLE
    ===================================================== */

    function alive() {

        return (

            !state.disposed &&

            !signal.aborted &&

            isCurrent() &&

            (

                !state.user ||

                state.admin?.auth.currentUser === state.user

            )

        );

    }


    function selectedSubject() {

        return state.subjects.find(

            subject => subject.id === state.selectedSubjectId

        ) || null;

    }


    async function verifyOwner() {

        if (!alive()) {

            throw academicError("ac-session");

        }

        const result = await verifyAdminAccess();

        if (

            !alive() ||

            result.authorized !== true ||

            result.role !== "owner" ||

            result.uid !== state.user?.uid

        ) {

            throw academicError("permission-denied");

        }

    }


    /* =====================================================
       07. BUILD WORKSPACE
    ===================================================== */

    const root = element("div", "ac-root");

    const banner = element("section", "ac-banner");

    const bannerCopy = element("div");

    bannerCopy.append(

        element(

            "small",

            "ac-eyebrow",

            "ACADEMIC COMMAND CENTER"

        ),

        element(

            "h3",

            "",

            mode === "courses"

                ? "Courses & Semesters"

                : "Subjects & Units"

        ),

        element(

            "p",

            "",

            "Manage academic structure using your verified owner workspace."

        )

    );

    banner.append(

        icon("courses", 34),

        bannerCopy

    );


    /* LIVE CONNECTION STATUS */

    const connection = element(

        "div",

        "ac-connection",

        "Connecting to academic database..."

    );

    connection.setAttribute("role", "status");


    /* OPERATION MESSAGE */

    const notice = element("div", "ac-notice");

    notice.setAttribute("role", "status");

    notice.hidden = true;



    let noticeTimer = null;
    let noticeExitTimer = null;

    function clearNoticeTimers() {

        clearTimeout(noticeTimer);
        clearTimeout(noticeExitTimer);

        noticeTimer = null;
        noticeExitTimer = null;

    }

    function notify(message, type = "info") {

        if (!alive()) return;

        clearNoticeTimers();

        notice.classList.remove("ac-notice-exit");

        notice.hidden = false;

        notice.dataset.state = type;

        notice.textContent = message;

        if (type === "success") {

            noticeTimer = setTimeout(() => {

                if (!alive()) return;

                notice.classList.add("ac-notice-exit");

                noticeExitTimer = setTimeout(() => {

                    if (!alive()) return;

                    notice.hidden = true;

                    notice.textContent = "";

                    notice.classList.remove(
                        "ac-notice-exit"
                    );

                }, 300);

            }, 2700);

        }

    }



    /* =====================================================
       08. COURSE AND SEMESTER PICKERS
    ===================================================== */

    const filters = element("section", "ac-filter-grid");

    const courseSelect = element("select", "ac-input");

    for (const course of ACADEMIC_COURSES) {

        const option = element("option", "", course.name);

        option.value = course.id;

        courseSelect.append(option);

    }

    const semesterSelect = element("select", "ac-input");

    for (const semester of ACADEMIC_SEMESTERS) {

        const option = element(

            "option",

            "",

            `Semester ${semester}`

        );

        option.value = semester;

        semesterSelect.append(option);

    }

    filters.append(

        field("SELECT COURSE", courseSelect),

        field("SELECT SEMESTER", semesterSelect)

    );


    /* COURSE INFORMATION */

    const contextCard = element("div", "ac-context");

    const contextTitle = element("strong");

    const contextDescription = element("small");

    contextCard.append(

        icon("courses", 24),

        contextTitle,

        contextDescription

    );


    function renderContext() {

        contextTitle.textContent =

            getCourseById(state.courseId)?.name || "";

        contextDescription.textContent =

            `Semester ${state.semester} · Academic workspace`;

    }


    /* =====================================================
       09. SUBJECT PANEL
    ===================================================== */

    const subjectPanel = element("section", "ac-panel");

    const subjectHeader = element("div", "ac-panel-header");

    const subjectHeading = element("div");

    const subjectCount = element(

        "small",

        "ac-muted",

        "Waiting for database"

    );

    subjectHeading.append(

        element("h3", "", "Subject Library"),

        subjectCount

    );

    const addSubject = button(

        "+ Add Subject",

        () => openSubjectEditor(),

        true

    );

    subjectHeader.append(subjectHeading, addSubject);

    const searchInput = inputField({

        placeholder: "Search subject name or code...",

        required: false,

        maximum: 120

    });

    searchInput.setAttribute("aria-label", "Search subjects");

    const subjectList = element("div", "ac-list");

    subjectPanel.append(

        subjectHeader,

        searchInput,

        subjectList

    );


    /* =====================================================
       10. UNIT PANEL
    ===================================================== */

    const unitPanel = element("section", "ac-panel");

    const unitHeader = element("div", "ac-panel-header");

    const unitHeading = element("div");

    const unitTitle = element("h3", "", "Unit Manager");

    const unitCount = element(

        "small",

        "ac-muted",

        "Select a subject"

    );

    unitHeading.append(unitTitle, unitCount);

    const addUnit = button(

        "+ Add Unit",

        () => openUnitEditor(),

        true

    );

    unitHeader.append(unitHeading, addUnit);

    const unitList = element("div", "ac-list");

    unitPanel.append(

        unitHeader,

        unitList

    );


    /* TWO PANEL LAYOUT */

    const workspaceGrid = element("div", "ac-workspace-grid");

    workspaceGrid.append(subjectPanel, unitPanel);


    /* MANUAL RECONNECTION */

    const reconnect = button(

        "Reconnect Database",

        () => subscribeSubjects()

    );


    /* =====================================================
       11. EDITOR DIALOG
    ===================================================== */

    const dialog = element("dialog", "ac-dialog");

    const dialogTop = element("div", "ac-dialog-top");

    const dialogLabel = element(

        "small",

        "ac-eyebrow",

        "ACADEMIC EDITOR"

    );

    const closeDialogButton = button(

        "×",

        () => {

            if (!state.busy) dialog.close();

        }

    );

    closeDialogButton.setAttribute(

        "aria-label",

        "Close academic editor"

    );

    dialogTop.append(dialogLabel, closeDialogButton);

    const dialogTitle = element("h2");

    const dialogContent = element("div", "ac-dialog-content");

    dialog.setAttribute("aria-label", "Academic editor");

    dialog.append(

        dialogTop,

        dialogTitle,

        dialogContent

    );

    dialog.addEventListener("cancel", event => {

        if (state.busy) event.preventDefault();

    });

    dialog.addEventListener("close", () => {

        dialogContent.replaceChildren();

    });


    /* MOUNT COMPLETE INTERFACE */

    root.append(

        banner,

        connection,

        notice,

        filters,

        contextCard,

        workspaceGrid,

        reconnect,

        dialog

    );

    container.replaceChildren(root);


    /* =====================================================
       12. CONTROL AVAILABILITY
    ===================================================== */

    function updateControls() {

        const subject = selectedSubject();

        const unavailable =

            !alive() ||

            !state.admin ||

            !state.subjectsVerified ||

            state.busy;

        addSubject.disabled = unavailable;

        addUnit.disabled =

            unavailable ||

            !state.unitsVerified ||

            !subject ||

            subject.active !== true;

        courseSelect.disabled = state.busy;

        semesterSelect.disabled = state.busy;

        reconnect.disabled = !state.admin || state.busy;

        closeDialogButton.disabled = state.busy;

        root.querySelectorAll("[data-ac-write]")

            .forEach(control => {

                control.disabled = unavailable;

            });

    }


    /* =====================================================
       13. SUBJECT CARD RENDERING
    ===================================================== */

    function renderSubjects() {

        if (!alive()) return;

        subjectList.replaceChildren();

        if (!state.subjectsVerified) {

            subjectCount.textContent = "Awaiting server verification";

            subjectList.append(

                emptyState("Connecting to verified subject library...")

            );

            updateControls();

            return;

        }

        const activeCount = state.subjects.filter(

            item => item.active === true

        ).length;

        subjectCount.textContent =

            `${activeCount} active · ${state.subjects.length - activeCount} archived`;

        const search = state.search.toLowerCase();

        const visibleSubjects = state.subjects.filter(

            item =>

                `${item.name} ${item.code}`

                    .toLowerCase()

                    .includes(search)

        );

        if (!visibleSubjects.length) {

            subjectList.append(

                emptyState(

                    search

                        ? "No matching subjects."

                        : "No subjects yet. Add your first subject."

                )

            );

        }

        for (const subject of visibleSubjects) {

            const card = element("article", "ac-record");

            card.classList.toggle(

                "is-selected",

                subject.id === state.selectedSubjectId

            );

            card.classList.toggle(

                "is-archived",

                subject.active !== true

            );

            const header = element("div", "ac-record-header");

            const copy = element("div", "ac-record-copy");

            copy.append(

                element("h4", "", subject.name),

                element("small", "ac-muted", subject.code)

            );

            const status = element(

                "span",

                subject.active === true

                    ? "ac-tag ac-tag-active"

                    : "ac-tag ac-tag-archived",

                subject.active === true ? "ACTIVE" : "ARCHIVED"

            );

            header.append(

                icon("subjects", 22),

                copy,

                status

            );

            const actions = element("div", "ac-record-actions");

            const manage = button(

                "Manage Units",

                () => selectSubject(subject.id)

            );

            const edit = button(

                "Edit",

                () => openSubjectEditor(subject)

            );

            const archive = button(

                subject.active === true ? "Archive" : "Restore",

                () => confirmStatusChange("subjects", subject)

            );

            edit.dataset.acWrite = "";

            archive.dataset.acWrite = "";

            actions.append(manage, edit, archive);

            card.append(header);

            if (subject.description) {

                card.append(

                    element("p", "ac-description", subject.description)

                );

            }

            card.append(actions);

            subjectList.append(card);

        }

        updateControls();

    }


    /* =====================================================
       14. UNIT CARD RENDERING
    ===================================================== */

    function renderUnits() {

        if (!alive()) return;

        unitList.replaceChildren();

        const subject = selectedSubject();

        if (!subject) {

            unitTitle.textContent = "Unit Manager";

            unitCount.textContent = "Select a subject";

            unitList.append(

                emptyState("Choose a subject to manage its units.")

            );

            updateControls();

            return;

        }

        unitTitle.textContent = `${subject.name} — Units`;

        if (!state.unitsVerified) {

            unitCount.textContent = "Awaiting server verification";

            unitList.append(

                emptyState("Connecting to verified unit library...")

            );

            updateControls();

            return;

        }

        unitCount.textContent =

            subject.active !== true

                ? "Parent subject archived"

                : `${state.units.length} configured units`;

        if (!state.units.length) {

            unitList.append(

                emptyState("No units yet. Add your first academic unit.")

            );

        }

        for (const unit of state.units) {

            const card = element("article", "ac-record");

            card.classList.toggle(

                "is-archived",

                unit.active !== true

            );

            const header = element("div", "ac-record-header");

            const number = element(

                "span",

                "ac-unit-number",

                String(unit.unitNumber).padStart(2, "0")

            );

            const copy = element("div", "ac-record-copy");

            copy.append(

                element("small", "ac-muted", `UNIT ${unit.unitNumber}`),

                element("h4", "", unit.title)

            );

            const status = element(

                "span",

                unit.active === true

                    ? "ac-tag ac-tag-active"

                    : "ac-tag ac-tag-archived",

                unit.active === true ? "ACTIVE" : "ARCHIVED"

            );

            header.append(number, copy, status);

            const actions = element("div", "ac-record-actions");

            const edit = button(

                "Edit Unit",

                () => openUnitEditor(unit)

            );

            const archive = button(

                unit.active === true ? "Archive" : "Restore",

                () => confirmStatusChange("units", unit)

            );

            edit.dataset.acWrite = "";

            archive.dataset.acWrite = "";

            actions.append(edit, archive);

            card.append(header);

            if (unit.description) {

                card.append(

                    element("p", "ac-description", unit.description)

                );

            }

            card.append(actions);

            unitList.append(card);

        }

        updateControls();

    }


    /* =====================================================
       15. STOP REAL-TIME LISTENERS
    ===================================================== */

    function stopUnits() {

        state.unitGeneration += 1;

        state.unitUnsubscribe?.();

        state.unitUnsubscribe = null;

        state.units = [];

        state.unitsVerified = false;

    }


    function stopSubjects() {

        state.subjectGeneration += 1;

        state.subjectUnsubscribe?.();

        state.subjectUnsubscribe = null;

        state.subjects = [];

        state.subjectsVerified = false;

        state.selectedSubjectId = null;

        stopUnits();

    }


    /* =====================================================
       16. REAL-TIME SUBJECT SUBSCRIPTION
    ===================================================== */

    function subscribeSubjects() {

        if (!alive() || !state.admin || state.busy) return;

        stopSubjects();

        renderContext();

        renderSubjects();

        renderUnits();

        connection.textContent = "Connecting to academic database...";

        connection.dataset.state = "loading";

        const generation = state.subjectGeneration;

        const subjectQuery = query(

            collection(state.admin.db, "subjects"),

            where("courseId", "==", state.courseId),

            where("semester", "==", state.semester)

        );

        state.subjectUnsubscribe = onSnapshot(

            subjectQuery,

            { includeMetadataChanges: true },

            snapshot => {

                if (

                    !alive() ||

                    generation !== state.subjectGeneration

                ) return;


                /* Do not display unverified cached data. */

                if (

                    snapshot.metadata.fromCache ||

                    snapshot.metadata.hasPendingWrites

                ) {

                    state.subjectsVerified = false;

                    state.subjects = [];

                    connection.dataset.state = "loading";

                    connection.textContent = "Waiting for server confirmation...";

                    renderSubjects();

                    renderUnits();

                    return;

                }

                state.subjectsVerified = true;

                state.subjects = snapshot.docs

                    .map(item => ({

                        ...item.data(),

                        id: item.id

                    }))

                    .sort((a, b) => a.name.localeCompare(b.name));

                connection.dataset.state = "success";

                connection.textContent = "Academic database connected · Real-time sync";

                if (

                    state.selectedSubjectId &&

                    !selectedSubject()

                ) {

                    state.selectedSubjectId = null;

                    stopUnits();

                }

                renderSubjects();

                renderUnits();

            },

            error => {

                if (

                    !alive() ||

                    generation !== state.subjectGeneration

                ) return;

                stopSubjects();

                connection.dataset.state = "error";

                connection.textContent = errorMessage(error);

                renderSubjects();

                renderUnits();

            }

        );

    }


    /* =====================================================
       17. REAL-TIME UNIT SUBSCRIPTION
    ===================================================== */

    function selectSubject(subjectId) {

        if (

            !alive() ||

            !state.subjectsVerified ||

            state.busy

        ) return;

        if (!state.subjects.some(s => s.id === subjectId)) return;

        stopUnits();

        state.selectedSubjectId = subjectId;

        renderSubjects();

        renderUnits();

        const generation = state.unitGeneration;

        const unitQuery = query(

            collection(state.admin.db, "units"),

            where("subjectId", "==", subjectId)

        );

        state.unitUnsubscribe = onSnapshot(

            unitQuery,

            { includeMetadataChanges: true },

            snapshot => {

                if (

                    !alive() ||

                    generation !== state.unitGeneration ||

                    state.selectedSubjectId !== subjectId

                ) return;

                if (

                    snapshot.metadata.fromCache ||

                    snapshot.metadata.hasPendingWrites

                ) {

                    state.unitsVerified = false;

                    state.units = [];

                    renderUnits();

                    return;

                }

                state.unitsVerified = true;

                state.units = snapshot.docs

                    .map(item => ({

                        ...item.data(),

                        id: item.id

                    }))

                    .sort((a, b) => a.unitNumber - b.unitNumber);

                renderUnits();

            },

            error => {

                if (

                    !alive() ||

                    generation !== state.unitGeneration

                ) return;

                stopUnits();

                renderUnits();

                notify(errorMessage(error), "error");

            }

        );

    }


    /* =====================================================
       18. CONFIRMED DATABASE OPERATIONS
    ===================================================== */

    async function performOperation(task, successMessage) {

        if (!alive() || state.busy) return;

        state.busy = true;

        updateControls();

        const formControls = Array.from(

            dialogContent.querySelectorAll("input, textarea, button")

        );

        formControls.forEach(control => {

            control.disabled = true;

        });

        const status = dialogContent.querySelector(".ac-form-status");

        if (status) {

            status.textContent = "Verifying owner and saving to Firebase...";

        }

        try {

            await verifyOwner();

            await task();

            if (!alive()) return;

            if (dialog.open) {

                dialog.close();

            }

            notify(successMessage, "success");

        } catch (error) {

            if (!alive()) return;

            const message = errorMessage(error);

            if (status) {

                status.textContent = message;

            }

            notify(message, "error");

            console.warn(

                "[NotesMate Academic]",

                error?.code || "operation-failed"

            );

        } finally {

            if (alive()) {

                state.busy = false;

                formControls.forEach(control => {

                    control.disabled = false;

                });

                updateControls();

            }

        }

    }


    /* =====================================================
       19. EDITOR FORM UTILITIES
    ===================================================== */

    function createEditor(title, fields, onSubmit) {

        if (!alive() || state.busy || dialog.open) return;

        dialogTitle.textContent = title;

        const form = element("form", "ac-form");

        const status = element("p", "ac-form-status");

        status.setAttribute("role", "status");

        const submit = element(

            "button",

            "ac-button ac-primary",

            "Save to Firebase"

        );

        submit.type = "submit";

        const cancel = button(

            "Cancel",

            () => {

                if (!state.busy) dialog.close();

            }

        );

        const actions = element("div", "ac-dialog-actions");

        actions.append(submit, cancel);

        form.append(...fields, status, actions);

        form.addEventListener("submit", event => {

            event.preventDefault();

            if (!alive() || state.busy) return;

            onSubmit(status);

        });

        dialogContent.replaceChildren(form);

        dialog.showModal();

    }


    /* =====================================================
       20. SUBJECT CREATE AND EDIT
    ===================================================== */

    function openSubjectEditor(existing = null) {

        if (

            !alive() ||

            !state.subjectsVerified ||

            state.busy

        ) return;

        const courseId = state.courseId;

        const semester = state.semester;

        const name = inputField({

            placeholder: "e.g. Cell Biology",

            maximum: ACADEMIC_LIMITS.subjectName,

            value: existing?.name || ""

        });

        const code = inputField({

            placeholder: "e.g. BIO201",

            maximum: ACADEMIC_LIMITS.subjectCode,

            value: existing?.code || ""

        });

        code.readOnly = Boolean(existing);

        const description = textareaField(

            existing?.description,

            ACADEMIC_LIMITS.subjectDescription

        );

        createEditor(

            existing ? "Edit Subject" : "Create New Subject",

            [

                element(

                    "p",

                    "ac-muted",

                    `${getCourseById(courseId).name} · Semester ${semester}`

                ),

                field("SUBJECT NAME", name),

                field("UNIQUE SUBJECT CODE", code),

                element(

                    "small",

                    "ac-muted",

                    "Use letters, numbers, hyphens or underscores. Subject code cannot be changed after creation."

                ),

                field("DESCRIPTION (OPTIONAL)", description)

            ],

            status => {

                const cleanName = normalizeAcademicText(name.value);

                const cleanCode = code.value.trim().toUpperCase();

                const cleanDescription = description.value.trim();

                if (

                    !isValidAcademicContext(courseId, semester) ||

                    !cleanName ||

                    cleanName.length > ACADEMIC_LIMITS.subjectName ||

                    !/^[A-Z0-9][A-Z0-9_-]{0,29}$/.test(cleanCode) ||

                    cleanDescription.length > ACADEMIC_LIMITS.subjectDescription

                ) {

                    status.textContent = "Please enter valid subject details.";

                    return;

                }

                const id = existing?.id ||

                    subjectDocumentId(courseId, semester, cleanCode);

                const reference = doc(

                    state.admin.db,

                    "subjects",

                    id

                );

                void performOperation(

                    () => runTransaction(

                        state.admin.db,

                        async transaction => {

                            if (!alive()) {

                                throw academicError("ac-session");

                            }

                            const snapshot = await transaction.get(reference);

                            if (!alive()) {

                                throw academicError("ac-session");

                            }

                            if (existing) {

                                if (!snapshot.exists()) {

                                    throw academicError("ac-missing");

                                }

                                if (!sameVersion(

                                    snapshot.data().updatedAt,

                                    existing.updatedAt

                                )) {

                                    throw academicError("ac-conflict");

                                }

                                transaction.update(reference, {

                                    name: cleanName,

                                    description: cleanDescription,

                                    updatedAt: serverTimestamp()

                                });

                            } else {

                                if (snapshot.exists()) {

                                    throw academicError("ac-duplicate");

                                }

                                transaction.set(reference, {

                                    courseId,

                                    semester,

                                    name: cleanName,

                                    code: cleanCode,

                                    description: cleanDescription,

                                    active: true,

                                    createdAt: serverTimestamp(),

                                    updatedAt: serverTimestamp()

                                });

                            }

                        }

                    ),

                    existing

                        ? "Subject updated successfully."

                        : "New subject created successfully."

                );

            }

        );

    }


    /* =====================================================
       21. UNIT CREATE AND EDIT
    ===================================================== */

    function openUnitEditor(existing = null) {

        const subject = selectedSubject();

        if (

            !alive() ||

            !state.subjectsVerified ||

            !state.unitsVerified ||

            state.busy ||

            !subject ||

            subject.active !== true

        ) {

            notify(

                "Select an active subject before editing units.",

                "error"

            );

            return;

        }

        const number = inputField({

            type: "number",

            value: existing ? String(existing.unitNumber) : ""

        });

        number.min = "1";

        number.max = String(ACADEMIC_LIMITS.maximumUnitNumber);

        number.step = "1";

        number.readOnly = Boolean(existing);

        const title = inputField({

            placeholder: "e.g. Introduction to Cell Biology",

            maximum: ACADEMIC_LIMITS.unitTitle,

            value: existing?.title || ""

        });

        const description = textareaField(

            existing?.description,

            ACADEMIC_LIMITS.unitDescription

        );

        createEditor(

            existing ? "Edit Academic Unit" : "Create Academic Unit",

            [

                element("p", "ac-muted", subject.name),

                field("UNIT NUMBER (1–30)", number),

                field("UNIT TITLE", title),

                field("DESCRIPTION (OPTIONAL)", description)

            ],

            status => {

                const unitNumber = Number(number.value);

                const cleanTitle = normalizeAcademicText(title.value);

                const cleanDescription = description.value.trim();

                if (

                    !isValidUnitNumber(unitNumber) ||

                    !cleanTitle ||

                    cleanTitle.length > ACADEMIC_LIMITS.unitTitle ||

                    cleanDescription.length > ACADEMIC_LIMITS.unitDescription

                ) {

                    status.textContent = "Please enter valid unit details.";

                    return;

                }

                const id = existing?.id ||

                    unitDocumentId(subject.id, unitNumber);

                const reference = doc(

                    state.admin.db,

                    "units",

                    id

                );

                const parentReference = doc(

                    state.admin.db,

                    "subjects",

                    subject.id

                );

                void performOperation(

                    () => runTransaction(

                        state.admin.db,

                        async transaction => {

                            if (!alive()) {

                                throw academicError("ac-session");

                            }

                            const parent = await transaction.get(parentReference);

                            const snapshot = await transaction.get(reference);

                            if (!alive()) {

                                throw academicError("ac-session");

                            }

                            if (

                                !parent.exists() ||

                                parent.data().active !== true

                            ) {

                                throw academicError("ac-parent");

                            }

                            if (existing) {

                                if (!snapshot.exists()) {

                                    throw academicError("ac-missing");

                                }

                                if (!sameVersion(

                                    snapshot.data().updatedAt,

                                    existing.updatedAt

                                )) {

                                    throw academicError("ac-conflict");

                                }

                                transaction.update(reference, {

                                    title: cleanTitle,

                                    description: cleanDescription,

                                    updatedAt: serverTimestamp()

                                });

                            } else {

                                if (snapshot.exists()) {

                                    throw academicError("ac-duplicate");

                                }

                                transaction.set(reference, {

                                    subjectId: subject.id,

                                    courseId: subject.courseId,

                                    semester: subject.semester,

                                    unitNumber,

                                    title: cleanTitle,

                                    description: cleanDescription,

                                    active: true,

                                    createdAt: serverTimestamp(),

                                    updatedAt: serverTimestamp()

                                });

                            }

                        }

                    ),

                    existing

                        ? "Unit updated successfully."

                        : "New unit created successfully."

                );

            }

        );

    }


    /* =====================================================
       22. ARCHIVE AND RESTORE CONFIRMATION
    ===================================================== */

    function confirmStatusChange(collectionName, record) {

        if (

            !alive() ||

            !state.subjectsVerified ||

            state.busy ||

            dialog.open

        ) return;

        if (

            collectionName === "units" &&

            !state.unitsVerified

        ) return;

        const nextActive = record.active !== true;

        const action = nextActive ? "Restore" : "Archive";

        const recordName = record.name || record.title;

        const warning = nextActive

            ? "This record will become active again. Parent subject must be active for unit restoration."

            : "This record will be archived, not permanently deleted. Existing academic references will be preserved.";

        dialogTitle.textContent = `${action} academic record?`;

        const status = element("p", "ac-form-status");

        status.setAttribute("role", "status");

        const confirm = button(

            `Yes, ${action}`,

            () => {

                const reference = doc(

                    state.admin.db,

                    collectionName,

                    record.id

                );

                void performOperation(

                    () => runTransaction(

                        state.admin.db,

                        async transaction => {

                            if (!alive()) {

                                throw academicError("ac-session");

                            }

                            const snapshot = await transaction.get(reference);

                            if (!snapshot.exists()) {

                                throw academicError("ac-missing");

                            }

                            if (!sameVersion(

                                snapshot.data().updatedAt,

                                record.updatedAt

                            )) {

                                throw academicError("ac-conflict");

                            }

                            if (

                                collectionName === "units" &&

                                nextActive

                            ) {

                                const parent = await transaction.get(

                                    doc(

                                        state.admin.db,

                                        "subjects",

                                        record.subjectId

                                    )

                                );

                                if (

                                    !parent.exists() ||

                                    parent.data().active !== true

                                ) {

                                    throw academicError("ac-parent");

                                }

                            }

                            if (!alive()) {

                                throw academicError("ac-session");

                            }

                            transaction.update(reference, {

                                active: nextActive,

                                updatedAt: serverTimestamp()

                            });

                        }

                    ),

                    `${recordName} ${nextActive ? "restored" : "archived"} successfully.`

                );

            },

            true

        );

        const cancel = button(

            "Cancel",

            () => dialog.close()

        );

        const actions = element("div", "ac-dialog-actions");

        actions.append(confirm, cancel);

        dialogContent.replaceChildren(

            element("h3", "", recordName),

            element("p", "ac-description", warning),

            status,

            actions

        );

        dialog.showModal();

    }


    /* =====================================================
       23. FILTER EVENTS
    ===================================================== */

    function changeContext() {

        if (!alive() || state.busy) return;

        state.courseId = courseSelect.value;

        state.semester = semesterSelect.value;

        state.search = "";

        searchInput.value = "";

        if (!isValidAcademicContext(

            state.courseId,

            state.semester

        )) return;

        if (dialog.open) dialog.close();
        clearNoticeTimers();
        notice.hidden = true;

        subscribeSubjects();

    }


    courseSelect.addEventListener("change", changeContext);

    semesterSelect.addEventListener("change", changeContext);

    searchInput.addEventListener("input", () => {

        state.search = searchInput.value.trim();

        renderSubjects();

    });


    /* =====================================================
       24. NETWORK EVENTS
    ===================================================== */

    function handleOffline() {

        if (!alive()) return;

        stopSubjects();

        connection.dataset.state = "error";

        connection.textContent = "Offline — academic database unavailable";

        renderSubjects();

        renderUnits();

    }


    function handleOnline() {

        if (!alive()) return;

        if (state.admin && !state.busy) {

            subscribeSubjects();

        }

    }


    window.addEventListener("offline", handleOffline);

    window.addEventListener("online", handleOnline);


    /* =====================================================
       25. MODULE CLEANUP
    ===================================================== */

    function dispose() {

        if (state.disposed) return;

        state.disposed = true;
        clearNoticeTimers();

        stopSubjects();

        window.removeEventListener("offline", handleOffline);

        window.removeEventListener("online", handleOnline);

        if (dialog.open) {

            dialog.close();

        }

        dialogContent.replaceChildren();

        state.admin = null;

        state.user = null;

        root.remove();

    }


    signal.addEventListener(

        "abort",

        dispose,

        { once: true }

    );


    /* =====================================================
       26. MODULE INITIALISATION
    ===================================================== */

    async function initialize() {

        renderContext();

        renderSubjects();

        renderUnits();

        updateControls();

        try {

            const admin = await initialiseAdminFirebase();

            if (!alive()) return;

            state.admin = admin;

            state.user = admin.auth.currentUser;

            if (!state.user) {

                throw academicError("ac-session");

            }

            await verifyOwner();

            if (!alive()) return;

            subscribeSubjects();

        } catch (error) {

            if (!alive()) return;

            connection.dataset.state = "error";

            connection.textContent = errorMessage(error);

            state.admin = null;

            notify(

                "Return to Dashboard and reopen this workspace to retry.",

                "error"

            );

            updateControls();

        }

    }


    void initialize();

    return dispose;

}


/* =========================================================
   27. REGISTER ACADEMIC WORKSPACES
========================================================= */

registerAdminModule(

    "courses",

    context => mountAcademicManager(context, "courses")

);


registerAdminModule(

    "subjects",

    context => mountAcademicManager(context, "subjects")

);


console.info(

    "[NotesMate] Academic Management modules registered."

);


/* =========================================================
   END — NOTESMATE ACADEMIC COMMAND CENTER
   PHASE 3.4
========================================================= */
