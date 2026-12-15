/* =========================================
   NOTESMATE ADMIN CONTENT LIBRARY
   PHASE 4.1
   LIVE DASHBOARD ANALYTICS
========================================= */

import {

    initialiseAdminFirebase,

    verifyAdminAccess

} from "./firebase-config.js";

import {

    registerAdminModule

} from "./admin.js";

import {

    getCourseById

} from "./academic-config.js";

import {

    createPage,

    decodePage,

    mountSmartEditor

} from "./smart-editor.js?v=34";

import {

    collection,

    collectionGroup,

    onSnapshot,

    getDocsFromServer,

    doc,

    runTransaction,

    serverTimestamp,

    Bytes

} from "https://www.gstatic.com/firebasejs/11.10.0/firebase-firestore.js";


/* =========================================
   01. CONTENT CATEGORIES
========================================= */

const CATEGORIES = {

    notes: "Digital Notes",

    pyq: "Previous Year Questions",

    mst: "MST Papers",

    end: "End-Sem Papers",

    practical: "Practical Experiments",

    viva: "Viva Questions"

};


/* =========================================
   02. DOM UTILITIES
========================================= */

const get = id => document.getElementById(id);

function make(tag, className = "", text = "") {

    const element = document.createElement(tag);

    element.className = className;

    element.textContent = text;

    return element;

}

function button(text, callback, className = "") {

    const element = make(

        "button",

        className,

        text

    );

    element.type = "button";

    element.addEventListener("click", callback);

    return element;

}


/* =========================================
   03. LIVE DATABASE STATE
========================================= */

const libraryState = {

    active: false,

    generation: 0,

    content: [],

    units: new Map(),

    subjects: new Map(),

    ready: new Set(),

    unsubscribers: [],

    listeners: new Set(),

    error: "",

    loading: true,

    admin: null

};


/* =========================================
   04. ADMIN SESSION CHECK
========================================= */

function dashboardAvailable() {

    const dashboard = get("adminDashboard");

    const logout = get("adminLogoutBtn");

    return Boolean(

        dashboard &&

        !dashboard.hidden &&

        !dashboard.hasAttribute("inert") &&

        logout &&

        !logout.disabled &&

        !document.documentElement.classList.contains(

            "admin-booting"

        ) &&

        !document.documentElement.classList.contains(

            "admin-signing-out"

        )

    );

}


/* =========================================
   05. PREPARE CONTENT RECORDS
========================================= */

function getContentRecords() {

    return libraryState.content

        .map(item => {

            const unit =

                libraryState.units.get(item.unitId);

            const subject = unit

                ? libraryState.subjects.get(

                    unit.subjectId

                )

                : null;

            const courseId =

                unit?.courseId || "";

            const courseName =

                getCourseById(courseId)?.name ||

                courseId ||

                "Unknown Course";

            const academicActive = Boolean(

                unit?.active === true &&

                subject?.active === true

            );

            const active = Boolean(

                academicActive &&

                !item.isUnpublished

            );

            return {

                ...item,

                courseId,

                courseName,

                semester: unit?.semester || "—",

                subjectName:

                    subject?.name || "Unknown Subject",

                subjectCode:

                    subject?.code || "",

                unitNumber:

                    unit?.unitNumber || "—",

                unitTitle:

                    unit?.title || "",

                active,
                academicActive,
                categoryName:

                    CATEGORIES[item.category] ||

                    item.category,

                pageCount:

                    Array.isArray(item.counts)

                        ? item.counts.length

                        : 0

            };

        })

        .sort((a, b) => {

            return (

                (b.createdAt?.toMillis?.() || 0) -

                (a.createdAt?.toMillis?.() || 0)

            );

        });

}


/* =========================================
   06. UPDATE STAT NUMBER
========================================= */

function updateNumber(id, value) {

    const element = get(id);

    if (!element) return;

    const formatted =

        typeof value === "number"

            ? value.toLocaleString("en-IN")

            : value;

    if (element.textContent === formatted) {

        return;

    }

    element.textContent = formatted;

    element.classList.remove("nm41-number-update");

    void element.offsetWidth;

    element.classList.add("nm41-number-update");

}


/* =========================================
   07. UPDATE PROGRESS BAR
========================================= */

function updateProgress(id, count, total) {

    updateNumber(id, count);

    const number = get(id);

    if (!number) return;

    const row = number.closest(".nm-content-stat");

    const track = row?.querySelector(

        ".nm-stat-track"

    );

    if (!track) return;

    let fill = track.querySelector("span");

    if (!fill) {

        fill = make("span", "nm41-progress-fill");

        track.append(fill);

    }

    const percentage = total

        ? (count / total) * 100

        : 0;

    fill.style.width = percentage + "%";

    track.title =

        percentage.toFixed(1) + "% of published content";

    track.setAttribute("role", "progressbar");

    track.setAttribute("aria-valuemin", "0");

    track.setAttribute("aria-valuemax", "100");

    track.setAttribute(

        "aria-valuenow",

        String(Math.round(percentage))

    );

}


/* =========================================
   08. DASHBOARD STATUS
========================================= */

function updateStatus(text, type = "live") {

    const total = get("nmTotalContent");

    const card = total?.closest(".nm-stat-card");

    const status = card?.querySelector("small");

    if (!status) return;

    status.textContent = text;

    status.dataset.nm41Status = type;

}


/* =========================================
   09. RECENT CONTENT TABLE
========================================= */

function renderRecentContent(records) {

    const table = get("nmRecentContent");

    if (!table) return;

    table.replaceChildren();

    if (!records.length) {

        const row = make("tr");

        const cell = make(

            "td",

            "nm-table-empty",

            "No content published yet."

        );

        cell.colSpan = 5;

        row.append(cell);

        table.append(row);

        return;

    }

    records.slice(0, 10).forEach(record => {

        const row = make("tr", "nm41-recent-row");

        const titleCell = make("td");

        const title = make(

            "strong",

            "nm41-recent-title",

            record.title

        );

        const subtitle = make(

            "small",

            "nm41-recent-subtitle",

            record.subjectName +

            " · Unit " +

            record.unitNumber

        );

        titleCell.append(title, subtitle);

        const course = make(

            "td",

            "",

            record.courseName

        );

        const semester = make(

            "td",

            "",

            "Semester " + record.semester

        );

        const category = make(

            "td",

            "",

            record.categoryName

        );

        const statusCell = make("td");

        const status = make(

            "span",

            "nm41-published-badge",

            "● Published"

        );

        statusCell.append(status);

        row.append(

            titleCell,

            course,

            semester,

            category,

            statusCell

        );

        table.append(row);

    });

}


/* =========================================
   10. EXACT DASHBOARD CALCULATION
========================================= */

function renderDashboard() {

    if (

        !libraryState.active ||

        !dashboardAvailable()

    ) return;

    if (libraryState.error) {

        updateStatus(

            "Unable to sync",

            "error"

        );

        return;

    }

    if (libraryState.loading) {

        updateStatus(

            "Connecting to Firebase…",

            "loading"

        );

        return;

    }

    const records = getContentRecords()

        .filter(record => record.active);

    const total = records.length;

    const counts = {

        notes: 0,

        pyq: 0,

        mst: 0,

        end: 0,

        practical: 0,

        viva: 0

    };

    records.forEach(record => {

        if (

            Object.hasOwn(counts, record.category)

        ) {

            counts[record.category]++;

        }

    });

    updateNumber(

        "nmTotalContent",

        total

    );

    updateProgress(

        "nmNotesCount",

        counts.notes,

        total

    );

    updateProgress(

        "nmPyqCount",

        counts.pyq,

        total

    );

    updateProgress(

        "nmMstCount",

        counts.mst,

        total

    );

    updateProgress(

        "nmEndSemCount",

        counts.end,

        total

    );

    updateProgress(

        "nmPracticalCount",

        counts.practical + counts.viva,

        total

    );

    renderRecentContent(records);

    const time = new Date().toLocaleTimeString(

        "en-IN",

        {

            hour: "2-digit",

            minute: "2-digit",

            second: "2-digit",

            hour12: true

        }

    );

    updateStatus(

        "● Live · " + time,

        "live"

    );

}


/* =========================================
   11. REFRESH CONNECTED INTERFACES
========================================= */

function refreshInterfaces() {

    renderDashboard();

    libraryState.listeners.forEach(callback => {

        callback();

    });

}


/* =========================================
   12. FIREBASE REALTIME CONNECTION
========================================= */

async function startLibrarySync() {

    if (

        libraryState.active ||

        !dashboardAvailable()

    ) return;

    libraryState.active = true;

    libraryState.loading = true;

    libraryState.error = "";

    libraryState.ready.clear();

    const generation = ++libraryState.generation;

    function valid() {

        return (

            libraryState.active &&

            generation === libraryState.generation &&

            dashboardAvailable()

        );

    }

    renderDashboard();

    try {

        const admin = await initialiseAdminFirebase();

        const verification = await verifyAdminAccess();

        if (!valid()) return;

        if (

            !verification.authorized ||

            verification.role !== "owner" ||

            verification.uid !== admin.auth.currentUser?.uid

        ) {

            throw new Error(

                "Administrator verification failed."

            );

        }

        libraryState.admin = admin;

        function subscribe(name, reference, process) {

            const unsubscribe = onSnapshot(

                reference,

                {

                    includeMetadataChanges: true

                },

                snapshot => {

                    if (!valid()) return;

                    if (

                        snapshot.metadata.fromCache ||

                        snapshot.metadata.hasPendingWrites

                    ) {

                        libraryState.ready.delete(name);

                        libraryState.loading = true;

                        updateStatus(

                            "Waiting for server…",

                            "loading"

                        );

                        return;

                    }

                    process(snapshot);

                    libraryState.ready.add(name);

                    libraryState.loading =

                        libraryState.ready.size !== 3;

                    refreshInterfaces();

                },

                error => {

                    if (!valid()) return;

                    console.error(

                        "[NotesMate Live Library]",

                        error

                    );

                    libraryState.error = error.code ||

                        "Firebase connection failed";

                    libraryState.loading = false;

                    refreshInterfaces();

                }

            );

            libraryState.unsubscribers.push(

                unsubscribe

            );

        }


        /* LIVE SUBJECTS */

        subscribe(

            "subjects",

            collection(admin.db, "subjects"),

            snapshot => {

                libraryState.subjects = new Map(

                    snapshot.docs.map(item => [

                        item.id,

                        item.data()

                    ])

                );

            }

        );


        /* LIVE UNITS */

        subscribe(

            "units",

            collection(admin.db, "units"),

            snapshot => {

                libraryState.units = new Map(

                    snapshot.docs.map(item => [

                        item.id,

                        item.data()

                    ])

                );

            }

        );


        /* LIVE PUBLISHED CONTENT */

        subscribe(

            "content",

            collectionGroup(admin.db, "items"),

            snapshot => {

                libraryState.content =

                    snapshot.docs

                        .map(item => {

                            const path =

                                item.ref.path.split("/");

                            if (

                                path.length !== 6 ||

                                path[0] !== "units" ||

                                !["nmBooks", "nmHidden"].includes(path[2]) ||

                                path[4] !== "items" ||

                                !Object.hasOwn(

                                    CATEGORIES,

                                    path[3]

                                )

                            ) {

                                return null;

                            }

                            const data = item.data();

                            return {

                                ...data,

                                id: item.id,

                                reference: item.ref,
                                isUnpublished: path[2] === "nmHidden",

                                publishedReference: doc(

                                    admin.db,

                                    "units",

                                    path[1],

                                    "nmBooks",

                                    path[3],

                                    "items",

                                    item.id

                                ),

                                hiddenReference: doc(

                                    admin.db,

                                    "units",

                                    path[1],

                                    "nmHidden",

                                    path[3],

                                    "items",

                                    item.id

                                ),

                                unitId: path[1],

                                category: path[3]

                            };

                        })

                        .filter(Boolean);

            }

        );

    } catch (error) {

        if (!valid()) return;

        console.error(

            "[NotesMate Library]",

            error

        );

        libraryState.error = error.message;

        libraryState.loading = false;

        refreshInterfaces();

    }

}


/* =========================================
   13. STOP LIVE CONNECTION
========================================= */

function stopLibrarySync() {

    libraryState.active = false;

    libraryState.generation++;

    libraryState.unsubscribers.forEach(

        unsubscribe => unsubscribe()

    );

    libraryState.unsubscribers = [];

    libraryState.content = [];

    libraryState.units.clear();

    libraryState.subjects.clear();

    libraryState.ready.clear();

    libraryState.admin = null;

    libraryState.error = "";

    libraryState.loading = true;

    const preview = get("nm41Preview");

    if (preview) {

        preview.close();

        preview.remove();

    }

}


/* =========================================
   14. LIVE DASHBOARD LIFECYCLE
========================================= */

function synchronizeLibrary() {

    if (dashboardAvailable()) {

        if (!libraryState.active) {

            startLibrarySync();

        }

    } else if (libraryState.active) {

        stopLibrarySync();

    }

}

const dashboardObserver = new MutationObserver(

    synchronizeLibrary

);

const dashboard = get("adminDashboard");

const logout = get("adminLogoutBtn");

if (dashboard) {

    dashboardObserver.observe(dashboard, {

        attributes: true,

        attributeFilter: [

            "hidden",

            "inert"

        ]

    });

}

if (logout) {

    dashboardObserver.observe(logout, {

        attributes: true,

        attributeFilter: ["disabled"]

    });

}

dashboardObserver.observe(

    document.documentElement,

    {

        attributes: true,

        attributeFilter: ["class"]

    }

);

window.addEventListener("offline", () => {

    if (libraryState.active) {

        updateStatus(

            "● Offline · Last synced data",

            "error"

        );

    }

});

window.addEventListener("online", () => {

    if (dashboardAvailable()) {

        stopLibrarySync();

        startLibrarySync();

    }

});

window.addEventListener("pagehide", stopLibrarySync);

window.addEventListener("pageshow", synchronizeLibrary);


/* =========================================
   15. ADMIN DOCUMENT PREVIEW
========================================= */

async function openPreview(record) {

    if (

        !dashboardAvailable() ||

        !libraryState.active

    ) return;

    const oldPreview = get("nm41Preview");

    oldPreview?.remove();

    const dialog = make(

        "dialog",

        "nm41-preview nmbook"

    );

    dialog.id = "nm41Preview";

    const header = make(

        "div",

        "nm41-preview-header"

    );

    const heading = make(

        "strong",

        "",

        record.title

    );

    const close = button(

        "✕",

        () => dialog.close(),

        "nm41-close"

    );

    close.setAttribute(

        "aria-label",

        "Close preview"

    );

    header.append(heading, close);

    const content = make(

        "div",

        "nm41-preview-content"

    );

    content.append(

        make(

            "div",

            "notice",

            "Opening your document…"

        )

    );

    dialog.append(header, content);

    document.body.append(dialog);

    dialog.showModal();

    dialog.addEventListener("close", () => {

        dialog.remove();

    });

    try {

        const snapshot = await getDocsFromServer(

            collection(

                record.publishedReference,

                "parts"

            )

        );

        if (

            !dialog.open ||

            !dashboardAvailable()

        ) return;

        const chunks = new Map(

            snapshot.docs.map(item => [

                item.id,

                item.data().body.toUint8Array()

            ])

        );

        if (

            !Array.isArray(record.counts) ||

            !record.counts.length ||

            record.counts.length > 100

        ) {

            throw new Error(

                "Invalid document structure."

            );

        }

        let partIndex = 0;

        const fragment =

            document.createDocumentFragment();

        record.counts.forEach((count, index) => {

            if (

                !Number.isInteger(count) ||

                count < 1 ||

                count > 100

            ) {

                throw new Error(

                    "Invalid document page."

                );

            }

            const parts = [];

            for (let i = 0; i < count; i++) {

                const part = chunks.get(

                    String(partIndex++)

                );

                if (!part) {

                    throw new Error(

                        "Incomplete content."

                    );

                }

                parts.push(part);

            }

            const bytes = new Uint8Array(

                parts.reduce(

                    (total, part) =>

                        total + part.length,

                    0

                )

            );

            let offset = 0;

            parts.forEach(part => {

                bytes.set(part, offset);

                offset += part.length;

            });

            const page = createPage(

                record.title,

                record.access,

                (index + 1) +

                " / " +

                record.counts.length

            );

            page.querySelector(".subline")

                .textContent =

                record.subjectName +

                " — Unit " +

                record.unitNumber +

                " · " +

                record.unitTitle;

            page.querySelector(".body")

                .append(decodePage(bytes));

            fragment.append(page);

        });

        content.replaceChildren(fragment);

    } catch (error) {

        console.error(error);

        content.replaceChildren(

            make(

                "div",

                "notice",

                "Unable to open this document."

            )

        );

    }

}


/* =========================================
   16. CONTENT LIBRARY INTERFACE
========================================= */

function mountContentLibrary({

    container,

    signal,

    isCurrent

}) {

    const root = make("section", "nm41-library");

    const hero = make("div", "nm41-hero");

    const heroText = make("div");

    heroText.append(

        make(

            "small",

            "",

            "ACADEMIC RESOURCE MANAGEMENT"

        ),

        make(

            "h2",

            "",

            "Content Library"

        ),

        make(

            "p",

            "",

            "Search, filter and preview your published resources."

        )

    );

    const refresh = button(

        "↻ Refresh",

        () => {

            stopLibrarySync();

            startLibrarySync();

            render();

        },

        "nm41-refresh"

    );

    hero.append(heroText, refresh);


    /* SUMMARY CARDS */

    const summary = make("div", "nm41-summary");

    const filters = make("div", "nm41-filters");

    const search = make("input");

    search.type = "search";

    search.placeholder =

        "Search title, subject or unit...";

    function createFilter(label) {

        const select = make("select");

        select.setAttribute("aria-label", label);

        select.append(new Option(label, ""));

        return select;

    }

    const course = createFilter("All Courses");

    const semester = createFilter("All Semesters");

    const category = createFilter("All Categories");

    const access = createFilter("All Access Types");

    const subject = createFilter("All Subjects");

    const unit = createFilter("All Units");

    const status = createFilter("All Status");

    Object.entries(CATEGORIES).forEach(

        ([id, name]) => {

            category.append(new Option(name, id));

        }

    );

    access.append(

        new Option("Free Content", "free"),

        new Option("Premium Content", "premium")

    );

    status.append(

        new Option(

            "Published",

            "published"

        ),

        new Option(

            "Unpublished",

            "unpublished"

        ),

        new Option(

            "Archived",

            "archived"

        )

    );

    const resetButton = button(

        "Clear Filters",

        () => {

            search.value = "";

            [

                course,

                semester,

                category,

                access,

                subject,

                unit,

                status

            ].forEach(select => {

                select.value = "";

            });

            render();

        },

        "nm41-clear"

    );

    filters.append(

        search,

        course,

        semester,

        category,

        access,

        subject,

        unit,

        status,

        resetButton

    );

    const resultCount = make(

        "div",

        "nm41-result-count"

    );

    const cards = make(

        "div",

        "nm41-content-grid"

    );

    root.append(

        hero,

        summary,

        filters,

        resultCount,

        cards

    );

    container.replaceChildren(root);


    /* =====================================
       17. FILTER HELPERS
    ===================================== */

    function fillFilter(select, label, values) {

        const previous = select.value;

        select.replaceChildren(

            new Option(label, "")

        );

        [...new Set(values)]

            .filter(Boolean)

            .sort((a, b) =>

                String(a).localeCompare(

                    String(b),

                    "en",

                    { numeric: true }

                )

            )

            .forEach(value => {

                select.append(

                    new Option(value, value)

                );

            });

        if (

            Array.from(select.options)

                .some(option =>

                    option.value === previous

                )

        ) {

            select.value = previous;

        }

    }

    function summaryCard(label, value, type) {

        const card = make(

            "article",

            "nm41-summary-card " + type

        );

        card.append(

            make("small", "", label),

            make("strong", "", String(value))

        );

        return card;

    }


    /* =====================================
       18. RENDER LIBRARY
    ===================================== */

    function render() {

        if (

            signal.aborted ||

            !isCurrent()

        ) return;

        cards.replaceChildren();

        summary.replaceChildren();

        if (libraryState.error) {

            resultCount.textContent =

                "Unable to load content — " +

                libraryState.error;

            return;

        }

        if (libraryState.loading) {

            resultCount.textContent =

                "Loading content from Firebase…";

            return;

        }

        const records = getContentRecords();

        const published = records.filter(

            item => item.active

        );

        const free = published.filter(

            item => item.access === "free"

        );

        const premium = published.filter(

            item => item.access === "premium"

        );

        summary.append(

            summaryCard(

                "PUBLISHED CONTENT",

                published.length,

                "total"

            ),

            summaryCard(

                "FREE CONTENT",

                free.length,

                "free"

            ),

            summaryCard(

                "PREMIUM CONTENT",

                premium.length,

                "premium"

            ),

            summaryCard(

                "UNPUBLISHED",

                records.filter(

                    item => item.isUnpublished

                ).length,

                "unpublished"

            ),

            summaryCard(

                "ARCHIVED",

                records.filter(

                    item =>

                        !item.academicActive &&

                        !item.isUnpublished

                ).length,

                "archived"

            )

        );

        fillFilter(

            course,

            "All Courses",

            records.map(item => item.courseName)

        );

        fillFilter(

            semester,

            "All Semesters",

            records.map(item => String(item.semester))

        );

        fillFilter(

            subject,

            "All Subjects",

            records.map(item => item.subjectName)

        );

        fillFilter(

            unit,

            "All Units",

            records.map(

                item => "Unit " + item.unitNumber

            )

        );

        const keyword = search.value

            .trim()

            .toLowerCase();

        const filtered = records.filter(item => {

            const searchable = [

                item.title,

                item.courseName,

                item.subjectName,

                item.subjectCode,

                item.unitTitle,

                item.categoryName,

                "Unit " + item.unitNumber

            ].join(" ").toLowerCase();

            return (

                (!keyword ||

                    searchable.includes(keyword)) &&

                (!course.value ||

                    item.courseName === course.value) &&

                (!semester.value ||

                    String(item.semester) === semester.value) &&

                (!category.value ||

                    item.category === category.value) &&

                (!access.value ||

                    item.access === access.value) &&

                (!subject.value ||

                    item.subjectName === subject.value) &&

                (!unit.value ||

                    "Unit " + item.unitNumber === unit.value) &&

                (!status.value ||

                    (

                        item.isUnpublished

                            ? "unpublished"

                            : item.academicActive

                                ? "published"

                                : "archived"

                    ) === status.value)

            );

        });

        resultCount.textContent =

            "Showing " +

            filtered.length +

            " of " +

            records.length +

            " resources";

        if (!filtered.length) {

            cards.append(

                make(

                    "div",

                    "nm41-empty",

                    "No matching content found."

                )

            );

            return;

        }


        /* =================================
           19. CONTENT CARDS
        ================================= */

        filtered.forEach(record => {

            const card = make(

                "article",

                "nm41-content-card"

            );

            const top = make(

                "div",

                "nm41-card-top"

            );

            const categoryBadge = make(

                "span",

                "nm41-category",

                record.categoryName

            );

            const premium =

                record.access === "premium";

            const accessBadge = make(

                "span",

                premium

                    ? "nm41-access premium"

                    : "nm41-access free",

                premium

                    ? "✦ Premium"

                    : "Free"

            );

            top.append(

                categoryBadge,

                accessBadge

            );

            const contentTitle = make(

                "h3",

                "",

                record.title

            );

            const courseText = make(

                "p",

                "",

                record.courseName +

                " · Semester " +

                record.semester

            );

            const subjectText = make(

                "p",

                "",

                record.subjectName +

                " · Unit " +

                record.unitNumber

            );

            const unitTitle = make(

                "p",

                "nm41-unit-title",

                record.unitTitle

            );

            const info = make(

                "div",

                "nm41-card-info"

            );

            const pageCount = make(

                "span",

                "",

                record.pageCount +

                (record.pageCount === 1

                    ? " Page"

                    : " Pages")

            );

            const date = record.createdAt?.toDate?.();

            const dateText = make(

                "span",

                "",

                date

                    ? date.toLocaleDateString(

                        "en-IN",

                        {

                            day: "numeric",

                            month: "short",

                            year: "numeric"

                        }

                    )

                    : "—"

            );

            info.append(pageCount, dateText);

            const footer = make(

                "div",

                "nm41-card-footer"

            );

            /* =========================================
    PHASE 4.2 CONTENT MANAGEMENT BUTTONS
 ========================================= */

            const stateBadge = make(

                "span",

                record.isUnpublished

                    ? "nm42-unpublished-badge"

                    : record.active

                        ? "nm41-published-badge"

                        : "nm41-archived-badge",

                record.isUnpublished

                    ? "● Unpublished"

                    : record.active

                        ? "● Published"

                        : "● Archived"

            );

            const previewButton = button(

                "View Content →",

                () => openPreview(record),

                "nm41-view"

            );

            const management = make(

                "div",

                "nm42-management"

            );


            /* EDIT BUTTON */

            const editButton = button(

                "✎ Edit",

                () => nm42EditContent(record),

                "nm42-edit"

            );


            /* UNPUBLISH AND REPUBLISH */

            const publishButton = button(

                record.isUnpublished

                    ? "↻ Republish"

                    : "◉ Unpublish",

                () => nm42TogglePublish(record),

                record.isUnpublished

                    ? "nm42-republish"

                    : "nm42-unpublish"

            );

            if (

                record.isUnpublished &&

                !record.academicActive

            ) {

                publishButton.disabled = true;

                publishButton.title =

                    "Restore the subject and unit first.";

            }


            /* FREE AND PREMIUM CHANGE */

            const accessButton = button(

                record.access === "premium"

                    ? "Make Free"

                    : "✦ Make Premium",

                () => nm42ChangeAccess(record),

                "nm42-access-button"

            );


            /* DELETE BUTTON */

            const deleteButton = button(

                "Delete",

                () => nm42DeleteContent(record),

                "nm42-delete"

            );

            management.append(

                editButton,

                publishButton,

                accessButton,

                deleteButton

            );

            footer.append(

                stateBadge,

                previewButton,

                management

            );

            card.append(

                top,

                contentTitle,

                courseText,

                subjectText,

                unitTitle,

                info,

                footer

            );

            cards.append(card);

        });

    }


    /* =====================================
       20. SEARCH AND FILTER EVENTS
    ===================================== */

    search.addEventListener("input", render);

    [

        course,

        semester,

        category,

        access,

        subject,

        unit,

        status

    ].forEach(select => {

        select.addEventListener("change", render);

    });

    libraryState.listeners.add(render);

    render();

    function dispose() {

        libraryState.listeners.delete(render);

        const preview = get("nm41Preview");

        if (preview) {

            preview.close();

            preview.remove();

        }

        root.remove();

    }

    signal.addEventListener(

        "abort",

        dispose,

        { once: true }

    );

    return dispose;

}


/* =========================================
   21. REGISTER CONTENT LIBRARY
========================================= */

registerAdminModule(

    "library",

    mountContentLibrary

);

synchronizeLibrary();

console.info(

    "[NotesMate] Phase 4.1 Content Library loaded."

);
/* =========================================
   NOTESMATE PHASE 4.2
   INDIVIDUAL CONTENT MANAGEMENT
========================================= */

let nm42Busy = false;


/* =========================================
   01. PREMIUM TOAST NOTIFICATIONS
========================================= */

function nm42Toast(text, type = "success") {

    document.getElementById(

        "nm42Toast"

    )?.remove();

    const toast = make(

        "div",

        "nm42-toast " + type,

        text

    );

    toast.id = "nm42Toast";

    toast.setAttribute("role", "status");

    document.body.append(toast);

    setTimeout(() => {

        toast.remove();

    }, 4000);

}


/* =========================================
   02. PROFESSIONAL CONFIRMATION POPUP
========================================= */

function nm42Confirm({

    title,

    description,

    confirmText,

    danger = false,

    requireDelete = false

}) {

    return new Promise(resolve => {

        const dialog = make(

            "dialog",

            "nm42-dialog"

        );

        const icon = make(

            "div",

            danger

                ? "nm42-dialog-icon danger"

                : "nm42-dialog-icon",

            danger ? "!" : "✦"

        );

        const heading = make(

            "h3",

            "",

            title

        );

        const text = make(

            "p",

            "",

            description

        );

        const actions = make(

            "div",

            "nm42-dialog-actions"

        );

        const input = make("input");

        input.placeholder = "Type DELETE to confirm";

        function finish(result) {

            dialog.close();

            dialog.remove();

            resolve(result);

        }

        const cancel = button(

            "Cancel",

            () => finish(false),

            "nm42-cancel"

        );

        const confirmButton = button(

            confirmText,

            () => finish(true),

            danger

                ? "nm42-confirm danger"

                : "nm42-confirm"

        );

        if (requireDelete) {

            confirmButton.disabled = true;

            input.addEventListener("input", () => {

                confirmButton.disabled =

                    input.value !== "DELETE";

            });

        }

        actions.append(

            cancel,

            confirmButton

        );

        dialog.append(

            icon,

            heading,

            text

        );

        if (requireDelete) {

            dialog.append(input);

        }

        dialog.append(actions);

        dialog.addEventListener("cancel", event => {

            event.preventDefault();

            finish(false);

        });

        document.body.append(dialog);

        dialog.showModal();

    });

}


/* =========================================
   03. VERIFY ADMIN BEFORE CHANGES
========================================= */

async function nm42Verify() {

    if (!dashboardAvailable()) {

        throw new Error(

            "Administrator session has expired."

        );

    }

    if (navigator.onLine === false) {

        throw new Error(

            "Please reconnect to the internet."

        );

    }

    const admin = await initialiseAdminFirebase();

    const verification = await verifyAdminAccess();

    if (

        !verification.authorized ||

        verification.role !== "owner" ||

        verification.uid !== admin.auth.currentUser?.uid

    ) {

        throw new Error(

            "Administrator verification failed."

        );

    }

    return admin;

}


/* =========================================
   04. CHECK LATEST DOCUMENT VERSION
========================================= */

function nm42CheckVersion(snapshot, record) {

    if (!snapshot.exists()) {

        throw new Error(

            "Content has already been changed or removed."

        );

    }

    const data = snapshot.data();

    if (

        (data.revision || 0) !==

        (record.revision || 0)

    ) {

        throw new Error(

            "This content was updated elsewhere. Reopen it before making changes."

        );

    }

    return data;

}


/* =========================================
   05. INDIVIDUAL UNPUBLISH AND REPUBLISH
========================================= */

async function nm42TogglePublish(record) {

    if (nm42Busy) return;

    const republish = record.isUnpublished;

    if (

        republish &&

        !record.academicActive

    ) {

        nm42Toast(

            "Restore the subject and unit first.",

            "error"

        );

        return;

    }

    const approved = await nm42Confirm({

        title: republish

            ? "Republish Content?"

            : "Unpublish Content?",

        description: republish

            ? `"${record.title}" will become available to matching students again.`

            : `"${record.title}" will be hidden from students. Your saved pages and diagrams will remain available in the admin library.`,

        confirmText: republish

            ? "Republish Now"

            : "Unpublish",

        danger: !republish

    });

    if (!approved || nm42Busy) return;

    nm42Busy = true;

    try {

        const admin = await nm42Verify();

        const source = republish

            ? record.hiddenReference

            : record.publishedReference;

        const destination = republish

            ? record.publishedReference

            : record.hiddenReference;

        await runTransaction(

            admin.db,

            async transaction => {

                const current =

                    await transaction.get(source);

                const existing =

                    await transaction.get(destination);

                const data = nm42CheckVersion(

                    current,

                    record

                );

                if (existing.exists()) {

                    throw new Error(

                        "A conflicting copy already exists. Refresh the library."

                    );

                }

                const updated = {

                    title: data.title,

                    access: data.access,

                    counts: data.counts,

                    createdAt: data.createdAt,

                    updatedAt: serverTimestamp(),

                    revision: (data.revision || 0) + 1

                };

                if (!republish) {

                    updated.unpublishedAt =

                        serverTimestamp();

                }

                transaction.set(

                    destination,

                    updated

                );

                transaction.delete(source);

            }

        );

        nm42Toast(

            republish

                ? "✓ Content republished successfully."

                : "✓ Content unpublished successfully."

        );

    } catch (error) {

        console.error(error);

        nm42Toast(

            error.message ||

            "Unable to update publication status.",

            "error"

        );

    } finally {

        nm42Busy = false;

    }

}


/* =========================================
   06. CHANGE FREE / PREMIUM ACCESS
========================================= */

async function nm42ChangeAccess(record) {

    if (nm42Busy) return;

    const newAccess =

        record.access === "premium"

            ? "free"

            : "premium";

    const approved = await nm42Confirm({

        title: newAccess === "premium"

            ? "Make Premium?"

            : "Make Free?",

        description:

            `"${record.title}" will receive the ${newAccess} label. Membership payment enforcement is not enabled yet.`,

        confirmText: newAccess === "premium"

            ? "Make Premium"

            : "Make Free"

    });

    if (!approved || nm42Busy) return;

    nm42Busy = true;

    try {

        const admin = await nm42Verify();

        await runTransaction(

            admin.db,

            async transaction => {

                const snapshot =

                    await transaction.get(

                        record.reference

                    );

                const data = nm42CheckVersion(

                    snapshot,

                    record

                );

                transaction.update(

                    record.reference,

                    {

                        access: newAccess,

                        updatedAt: serverTimestamp(),

                        revision:

                            (data.revision || 0) + 1

                    }

                );

            }

        );

        nm42Toast(

            "✓ Content access updated successfully."

        );

    } catch (error) {

        console.error(error);

        nm42Toast(

            error.message,

            "error"

        );

    } finally {

        nm42Busy = false;

    }

}


/* =========================================
   07. PERMANENT CONTENT DELETE
========================================= */

async function nm42DeleteContent(record) {

    if (nm42Busy) return;

    const approved = await nm42Confirm({

        title: "Permanently Delete Content?",

        description:

            `"${record.title}" and all its saved pages and diagrams will be permanently deleted. This action cannot be undone.`,

        confirmText: "Delete Permanently",

        danger: true,

        requireDelete: true

    });

    if (!approved || nm42Busy) return;

    nm42Busy = true;

    try {

        const admin = await nm42Verify();

        const partsSnapshot =

            await getDocsFromServer(

                collection(

                    record.publishedReference,

                    "parts"

                )

            );

        await runTransaction(

            admin.db,

            async transaction => {

                const current =

                    await transaction.get(

                        record.reference

                    );

                const otherReference =

                    record.isUnpublished

                        ? record.publishedReference

                        : record.hiddenReference;

                const other =

                    await transaction.get(

                        otherReference

                    );

                nm42CheckVersion(

                    current,

                    record

                );

                if (other.exists()) {

                    throw new Error(

                        "A conflicting copy exists. Refresh the content library."

                    );

                }

                partsSnapshot.docs.forEach(part => {

                    transaction.delete(part.ref);

                });

                transaction.delete(

                    record.reference

                );

            }

        );

        nm42Toast(

            "✓ Content permanently deleted."

        );

    } catch (error) {

        console.error(error);

        nm42Toast(

            error.message ||

            "Unable to delete content.",

            "error"

        );

    } finally {

        nm42Busy = false;

    }

}


/* =========================================
   08. EDIT CONTENT
   TITLE AND ACCESS MANAGEMENT
========================================= */

function nm42EditDetails(record) {

    if (nm42Busy) return;

    const dialog = make(

        "dialog",

        "nm42-dialog"

    );

    const heading = make(

        "h3",

        "",

        "Edit Content Details"

    );

    const description = make(

        "p",

        "",

        record.subjectName +

        " · Unit " +

        record.unitNumber

    );

    const titleLabel = make(

        "label",

        "nm42-label",

        "CONTENT TITLE"

    );

    const titleInput = make("input");

    titleInput.value = record.title;

    titleInput.maxLength = 160;

    const accessLabel = make(

        "label",

        "nm42-label",

        "ACCESS TYPE"

    );

    const accessSelect = make("select");

    accessSelect.append(

        new Option("Free Content", "free"),

        new Option("Premium Content", "premium")

    );

    accessSelect.value = record.access;

    const actions = make(

        "div",

        "nm42-dialog-actions"

    );

    const cancel = button(

        "Cancel",

        () => dialog.close(),

        "nm42-cancel"

    );

    const save = button(

        "Save Changes",

        async () => {

            if (nm42Busy) return;

            const newTitle = titleInput.value.trim();

            if (!newTitle) {

                titleInput.focus();

                return;

            }

            nm42Busy = true;

            save.disabled = true;

            save.textContent = "Saving…";

            try {

                const admin = await nm42Verify();

                await runTransaction(

                    admin.db,

                    async transaction => {

                        const snapshot =

                            await transaction.get(

                                record.reference

                            );

                        const data = nm42CheckVersion(

                            snapshot,

                            record

                        );

                        transaction.update(

                            record.reference,

                            {

                                title: newTitle,

                                access: accessSelect.value,

                                updatedAt:

                                    serverTimestamp(),

                                revision:

                                    (data.revision || 0) + 1

                            }

                        );

                    }

                );

                dialog.close();

                nm42Toast(

                    "✓ Content details updated."

                );

            } catch (error) {

                console.error(error);

                description.textContent = error.message;

                description.style.color = "#fb7185";

            } finally {

                nm42Busy = false;

                save.disabled = false;

                save.textContent = "Save Changes";

            }

        },

        "nm42-confirm"

    );

    actions.append(cancel, save);

    dialog.append(

        heading,

        description,

        titleLabel,

        titleInput,

        accessLabel,

        accessSelect,

        actions

    );

    dialog.addEventListener("close", () => {

        dialog.remove();

    });

    document.body.append(dialog);

    dialog.showModal();

}
/* =========================================
   NOTESMATE PHASE 4.3
   FULL CONTENT EDITOR
========================================= */

async function nm42EditContent(record) {

    if (

        nm42Busy ||

        !dashboardAvailable()

    ) return;

    if (

        document.getElementById(

            "nm43EditorOverlay"

        )

    ) return;

    nm42Busy = true;

    try {

        await nm42Verify();

        if (!dashboardAvailable()) return;


        /* CREATE EDITOR WORKSPACE */

        const overlay = make(

            "section",

            "nm43-editor-overlay"

        );

        overlay.id = "nm43EditorOverlay";

        const header = make(

            "div",

            "nm43-editor-header"

        );

        const headingBox = make(

            "div",

            "nm43-heading-box"

        );

        const label = make(

            "small",

            "",

            "NOTESMATE CONTENT MANAGEMENT"

        );

        const heading = make(

            "h2",

            "",

            "Edit Content"

        );

        const description = make(

            "p",

            "",

            record.courseName +

            " · Semester " +

            record.semester +

            " · " +

            record.categoryName

        );

        headingBox.append(

            label,

            heading,

            description

        );


        /* DISPLAY PUBLICATION STATUS */

        const badge = make(

            "span",

            record.isUnpublished

                ? "nm42-unpublished-badge"

                : record.active

                    ? "nm41-published-badge"

                    : "nm41-archived-badge",

            record.isUnpublished

                ? "● Unpublished"

                : record.active

                    ? "● Published"

                    : "● Archived"

        );


        /* EDITOR AREA */

        const editorContainer = make(

            "div",

            "nm43-editor-container"

        );

        const actions = make(

            "div",

            "nm43-header-actions"

        );

        const closeButton = button(

            "✕",

            () => {

                const backButton =

                    editorContainer.querySelector(

                        ".nmbook > .tools:last-child button"

                    );

                if (backButton) {

                    backButton.click();

                } else {

                    closeEditor();

                }

            },

            "nm43-editor-close"

        );

        closeButton.setAttribute(

            "aria-label",

            "Close content editor"

        );

        actions.append(

            badge,

            closeButton

        );

        header.append(

            headingBox,

            actions

        );

        overlay.append(

            header,

            editorContainer

        );

        document.body.append(overlay);

        document.body.classList.add(

            "nm43-editing"

        );


        /* CLEANUP */

        function closeEditor() {

            sessionObserver.disconnect();

            overlay.remove();

            document.body.classList.remove(

                "nm43-editing"

            );

            document.querySelectorAll(

                ".nm35pop"

            ).forEach(menu => menu.remove());

        }


        /* CLOSE ON ADMIN SESSION END */

        const sessionObserver = new MutationObserver(

            () => {

                if (!dashboardAvailable()) {

                    closeEditor();

                }

            }

        );

        sessionObserver.observe(

            document.getElementById(

                "adminDashboard"

            ),

            {

                attributes: true,

                attributeFilter: [

                    "hidden",

                    "inert"

                ]

            }

        );

        sessionObserver.observe(

            document.documentElement,

            {

                attributes: true,

                attributeFilter: ["class"]

            }

        );


        /* LOAD EXISTING SMART EDITOR */

        await mountSmartEditor(

            editorContainer,

            closeEditor,

            {

                courseId: record.courseId,

                semester: String(record.semester),

                category: record.category,

                editRecord: record

            }

        );

    } catch (error) {

        console.error(

            "[NotesMate Full Editor]",

            error

        );

        document.getElementById(

            "nm43EditorOverlay"

        )?.remove();

        document.body.classList.remove(

            "nm43-editing"

        );

        nm42Toast(

            error.message ||

            "Unable to open editor.",

            "error"

        );

    } finally {

        nm42Busy = false;

    }

}