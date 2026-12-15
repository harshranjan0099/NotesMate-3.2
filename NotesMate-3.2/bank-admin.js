// =====================================================
// NOTESMATE IMPORTANT QUESTIONS BANK
// ADMIN MANAGEMENT SYSTEM
// =====================================================


// =====================================================
// 01. IMPORTS
// =====================================================

import {

    initialiseAdminFirebase

} from "./firebase-config.js";

import {

    ACADEMIC_COURSES,
    ACADEMIC_SEMESTERS

} from "./academic-config.js";

import {

    collection,
    query,
    orderBy,
    limit,
    onSnapshot

} from "https://www.gstatic.com/firebasejs/11.10.0/firebase-firestore.js";

import {

    api,
    el,
    btn,
    field,
    options,
    unique,
    modal,
    question,
    fonts

} from "./bank-ui.js?v=5";


// =====================================================
// 02. CONFIGURATION
// =====================================================

const courses = ACADEMIC_COURSES.map(

    course => course.name

);

const sems = ACADEMIC_SEMESTERS;

const priorities = [

    "Must prepare",
    "Important",
    "Practice"

];

const marks = [

    "2",
    "5",
    "10"

];


// =====================================================
// 03. ACADEMIC PATH SELECTION
// =====================================================

function pathFields(root) {

    const grid = el(

        root,
        "div",
        "",
        "qbGrid"

    );

    const f = {

        course: field(

            grid,
            "Course",
            "select",
            courses

        ),

        sem: field(

            grid,
            "Semester",
            "select",
            sems

        )

    };

    for (const key of [

        "subject",
        "unit",
        "topic"

    ]) {

        const input = field(

            grid,

            key[0].toUpperCase() + key.slice(1),

            "input",

            null,

            "Select or type a new " + key

        );

        f[key] = input;

        input.maxLength = 150;

        const list = el(

            grid,
            "datalist"

        );

        list.id = "qb" + crypto.randomUUID();

        input.setAttribute(

            "list",
            list.id

        );

    }

    function read() {

        return Object.fromEntries(

            Object.entries(f).map(

                ([key, input]) => [

                    key,
                    input.value.trim()

                ]

            )

        );

    }

    return {

        f,
        read

    };

}


function ready(path) {

    return Object.values(path).every(Boolean);

}


// =====================================================
// 04. EXCEL AND CSV LIBRARY LOADER
// =====================================================

function lib(type) {

    const meta = type === "xlsx"

        ? [

            "ExcelJS",

            "exceljs@4.4.0/dist/exceljs.min.js",

            "Pqp51FUN2/qzfxZxBCtF0stpc9ONI6MYZpVqmo8m20SoaQCzf+arZvACkLkirlPz"

        ]

        : [

            "Papa",

            "papaparse@5.7.2/papaparse.min.js",

            "/HGnRi2Ej2h2bnS4VpWRnrB7uyzCvpJC32TbogOmorvnZYHNXz3bd73C42Msq7a2"

        ];


    if (window[meta[0]]) {

        return Promise.resolve(

            window[meta[0]]

        );

    }


    return new Promise((resolve, reject) => {

        const script = document.createElement(

            "script"

        );

        script.src =

            "https://cdn.jsdelivr.net/npm/" +

            meta[1];

        script.crossOrigin = "anonymous";

        script.integrity = "sha384-" + meta[2];

        script.onload = () => {

            resolve(window[meta[0]]);

        };

        script.onerror = () => {

            reject(

                new Error(

                    "Import library unavailable. Try JSON import."

                )

            );

        };

        document.head.append(script);

    });

}


// =====================================================
// 05. BULK FILE IMPORT
// =====================================================

async function parse(file) {

    if (!file) {

        throw new Error(

            "Please select a file."

        );

    }

    if (file.size > 3000000) {

        throw new Error(

            "Maximum import file size is 3 MB."

        );

    }

    const ext = file.name

        .split(".")

        .pop()

        .toLowerCase();

    let rows;


    // JSON IMPORT

    if (ext === "json") {

        rows = JSON.parse(

            await file.text()

        );

    }


    // CSV IMPORT

    else if (ext === "csv") {

        const Papa = await lib(ext);

        const parsed = Papa.parse(

            await file.text(),

            {

                header: true,

                skipEmptyLines: "greedy",

                transformHeader: text =>

                    text.trim().toLowerCase()

            }

        );

        if (parsed.errors.length) {

            throw new Error(

                parsed.errors[0].message

            );

        }

        rows = parsed.data;

    }


    // EXCEL IMPORT

    else if (ext === "xlsx") {

        const Excel = await lib(ext);

        const workbook = new Excel.Workbook();

        await workbook.xlsx.load(

            await file.arrayBuffer()

        );

        const sheet = workbook.worksheets[0];

        if (!sheet) {

            throw new Error(

                "Excel sheet is empty."

            );

        }

        const keys = [];

        sheet.getRow(1).eachCell(

            (cell, index) => {

                keys[index] = cell.text

                    .trim()

                    .toLowerCase();

            }

        );

        rows = [];

        sheet.eachRow((row, index) => {

            if (index === 1) return;

            const item = {};

            keys.forEach((key, column) => {

                if (

                    [

                        "question",
                        "answer",
                        "marks",
                        "priority",
                        "font"

                    ].includes(key)

                ) {

                    item[key] = row

                        .getCell(column)

                        .text;

                }

            });

            rows.push(item);

        });

    }

    else {

        throw new Error(

            "Use XLSX, CSV or JSON."

        );

    }


    // VALIDATE ROWS

    if (

        !Array.isArray(rows) ||

        !rows.length ||

        rows.length > 100

    ) {

        throw new Error(

            "Import between 1 and 100 questions."

        );

    }


    return rows.map((row, index) => {

        if (

            typeof row?.question !== "string" ||

            !row.question.trim() ||

            typeof row.answer !== "string" ||

            !row.answer.trim() ||

            !marks.includes(String(row.marks).trim())

        ) {

            throw new Error(

                "Check question, answer and marks in row " +

                (index + 1)

            );

        }

        return {

            question: row.question.trim(),

            answer: row.answer.trim(),

            marks: String(row.marks).trim(),

            priority: priorities.includes(row.priority)

                ? row.priority

                : "Important",

            font: fonts.includes(row.font)

                ? row.font

                : fonts[0],

            diagrams: Array.isArray(row.diagrams)

                ? row.diagrams

                : [],

            published: false

        };

    });

}


// =====================================================
// 06. DIAGRAM EDITOR
// =====================================================

function diagramEditor(

    signal,
    initial,
    commit

) {

    const dialog = modal(

        "Diagram Studio"

    );

    const inner = el(

        dialog,
        "section",
        "",
        "qbCard"

    );

    const message = el(

        inner,
        "p",
        "",
        "qbHint"

    );

    const name = field(

        inner,
        "Diagram title"

    );

    name.value = initial?.name || "";

    name.maxLength = 120;


    const order = field(

        inner,
        "Library order"

    );

    order.type = "number";

    order.min = "0";

    order.max = "9999";

    order.value = initial?.order || 0;


    const file = field(

        inner,
        "Choose a PNG, JPG or WebP"

    );

    file.type = "file";

    file.accept =

        "image/png,image/jpeg,image/webp";


    // CANVAS

    const canvas = el(

        inner,
        "canvas"

    );

    canvas.width = 1100;

    canvas.height = 760;

    const context = canvas.getContext("2d");


    const help = el(

        inner,

        "p",

        "Drag to move the diagram. Use crop mode to select an area.",

        "qbHint"

    );


    const zoom = field(

        inner,
        "Image size"

    );

    zoom.type = "range";

    zoom.min = "0.1";

    zoom.max = "4";

    zoom.step = "0.01";

    zoom.value = "1";


    const tools = el(

        inner,
        "div",
        "",
        "qbActions"

    );


    let source;

    let original;

    let x = 0;

    let y = 0;

    let drawWidth;

    let drawHeight;

    let mode = "move";

    let drag = null;

    let box = null;


    // DRAW IMAGE

    function paint() {

        context.fillStyle = "#ffffff";

        context.fillRect(

            0,
            0,
            canvas.width,
            canvas.height

        );

        if (!source) return;

        context.drawImage(

            source,

            x,

            y,

            drawWidth * Number(zoom.value),

            drawHeight * Number(zoom.value)

        );

        if (box) {

            context.fillStyle =

                "rgba(129,100,237,0.20)";

            context.fillRect(...box);

            context.strokeStyle = "#6046dc";

            context.lineWidth = 4;

            context.strokeRect(...box);

        }

    }


    // FIT IMAGE

    function fit(image) {

        source = image;

        zoom.value = "1";

        mode = "move";

        box = null;

        const ratio = Math.min(

            1250 / image.width,

            1250 / image.height,

            1

        );

        canvas.width = Math.max(

            1,

            Math.round(image.width * ratio)

        );

        canvas.height = Math.max(

            1,

            Math.round(image.height * ratio)

        );

        drawWidth = canvas.width;

        drawHeight = canvas.height;

        x = 0;

        y = 0;

        paint();

    }


    // LOAD IMAGE

    function load(src) {

        const image = new Image();

        image.onload = () => {

            original = image;

            fit(image);

            message.textContent = "";

        };

        image.onerror = () => {

            message.textContent =

                "Unable to open this image.";

        };

        image.src = src;

    }


    if (initial) {

        load(initial.src);

    } else {

        paint();

    }


    // FILE UPLOAD

    file.onchange = () => {

        const selected = file.files[0];

        if (!selected) return;

        if (

            ![

                "image/png",
                "image/jpeg",
                "image/webp"

            ].includes(selected.type) ||

            selected.size > 8000000

        ) {

            message.textContent =

                "Choose a PNG, JPG or WebP up to 8 MB.";

            return;

        }

        const reader = new FileReader();

        reader.onload = () => {

            load(reader.result);

        };

        reader.readAsDataURL(selected);

    };


    // RESIZE IMAGE

    zoom.oninput = () => {

        if (!source) return;

        x = (

            canvas.width -

            drawWidth * Number(zoom.value)

        ) / 2;

        y = (

            canvas.height -

            drawHeight * Number(zoom.value)

        ) / 2;

        box = null;

        paint();

    };


    // MOUSE AND MOBILE TOUCH POSITION

    function point(event) {

        const rect = canvas.getBoundingClientRect();

        return [

            Math.max(

                0,

                Math.min(

                    canvas.width,

                    (event.clientX - rect.left) *

                    canvas.width / rect.width

                )

            ),

            Math.max(

                0,

                Math.min(

                    canvas.height,

                    (event.clientY - rect.top) *

                    canvas.height / rect.height

                )

            )

        ];

    }


    // START DRAG

    canvas.onpointerdown = event => {

        if (!source) return;

        canvas.setPointerCapture(

            event.pointerId

        );

        drag = [

            ...point(event),

            x,

            y

        ];

    };


    // MOVE OR SELECT CROP AREA

    canvas.onpointermove = event => {

        if (!drag) return;

        const [a, b] = point(event);

        const [u, v, left, top] = drag;

        if (mode === "move") {

            x = left + a - u;

            y = top + b - v;

        } else {

            box = [

                Math.min(a, u),

                Math.min(b, v),

                Math.abs(a - u),

                Math.abs(b - v)

            ];

        }

        paint();

    };


    canvas.onpointerup = () => {

        drag = null;

    };


    canvas.onpointercancel = () => {

        drag = null;

    };


    // MOVE BUTTON

    btn(tools, "Move", () => {

        mode = "move";

        box = null;

        paint();

        help.textContent =

            "Drag the diagram to reposition it.";

    });


    // CROP BUTTON

    btn(tools, "Crop", () => {

        mode = "crop";

        help.textContent =

            "Select an area and click Apply crop.";

    });


    // APPLY CROP

    btn(tools, "Apply crop", () => {

        if (

            !box ||

            box[2] < 20 ||

            box[3] < 20

        ) {

            message.textContent =

                "Select a larger area.";

            return;

        }

        const [left, top, width, height] = box;

        box = null;

        paint();

        const cropped = document.createElement(

            "canvas"

        );

        cropped.width = Math.round(width);

        cropped.height = Math.round(height);

        cropped.getContext("2d").drawImage(

            canvas,

            left,

            top,

            width,

            height,

            0,

            0,

            cropped.width,

            cropped.height

        );

        fit(cropped);

        message.textContent =

            "Diagram cropped successfully.";

    });


    // RESET DIAGRAM

    btn(tools, "Reset", () => {

        if (original) {

            fit(original);

            message.textContent = "";

        }

    });


    // SAVE DIAGRAM

    const save = btn(

        tools,

        initial

            ? "Update shared diagram"

            : "Save diagram",

        async () => {

            if (

                !source ||

                !name.value.trim() ||

                box

            ) {

                message.textContent =

                    "Add a title, select an image and apply any crop.";

                return;

            }

            if (

                initial &&

                !confirm(

                    "Update this diagram everywhere it is used?"

                )

            ) {

                return;

            }

            save.disabled = true;

            message.textContent =

                "Saving diagram…";

            try {

                let src;

                for (const quality of [

                    0.90,
                    0.78,
                    0.64,
                    0.50

                ]) {

                    src = canvas.toDataURL(

                        "image/webp",

                        quality

                    );

                    if (src.length <= 420000) {

                        break;

                    }

                }

                if (src.length > 420000) {

                    throw new Error(

                        "Crop further or choose a smaller image."

                    );

                }

                await commit({

                    id: initial?.id,

                    name: name.value.trim(),

                    order: Number(order.value),

                    src

                });

                dialog.close();

            } catch (error) {

                message.textContent = error.message;

            } finally {

                save.disabled = false;

            }

        },

        "primary"

    );


    signal.addEventListener(

        "abort",

        () => dialog.close(),

        {

            once: true

        }

    );

}


// =====================================================
// 07. STUDENT CONTENT REQUESTS INBOX
// =====================================================

async function inbox(

    root,
    firebase,
    call,
    ctx

) {

    const bar = el(

        root,
        "div",
        "",
        "qbRow"

    );

    const status = el(

        bar,
        "span",
        "",
        "qbHint"

    );

    const list = el(

        root,
        "div"

    );

    const more = btn(

        root,

        "Older requests",

        () => load(true)

    );

    more.hidden = true;

    let cursor = "";

    let version = 0;

    let live = false;


    async function load(append = false) {

        const current = ++version;

        try {

            const result = await call(

                "inbox",

                {

                    after: append ? cursor : ""

                }

            );

            if (

                !ctx.isCurrent() ||

                current !== version

            ) {

                return;

            }

            if (!append) {

                list.replaceChildren();

            }

            cursor = result.rows.at(-1)?.stamp;

            more.hidden = !result.more;

            status.textContent =

                (live ? "Live inbox" : "Content requests") +

                " · " +

                (

                    result.rows.length

                        ? "Newest first"

                        : "No requests"

                );


            for (const row of result.rows) {

                const card = el(

                    list,
                    "article",
                    "",
                    "qbCard"

                );

                el(

                    card,

                    "small",

                    [

                        row.course,

                        "Semester " + row.sem,

                        row.subject,

                        row.unit

                    ]

                        .filter(Boolean)

                        .join(" · ")

                );

                el(

                    card,
                    "h3",
                    row.topic

                );

                el(

                    card,
                    "p",
                    row.message

                );

                el(

                    card,

                    "p",

                    new Date(row.created)

                        .toLocaleString() +

                    " · UID " +

                    row.uid,

                    "qbHint"

                );


                // RESOLVE REQUEST

                const done = btn(

                    card,

                    row.done

                        ? "Resolved · Reopen"

                        : "Mark resolved",

                    async () => {

                        done.disabled = true;

                        try {

                            await call(

                                "resolve",

                                {

                                    id: row.id,

                                    done: !row.done

                                }

                            );

                            row.done = !row.done;

                            done.textContent = row.done

                                ? "Resolved · Reopen"

                                : "Mark resolved";

                        } catch (error) {

                            status.textContent = error.message;

                        } finally {

                            done.disabled = false;

                        }

                    }

                );

            }

        } catch (error) {

            status.textContent = error.message;

        }

    }


    btn(

        bar,

        "Refresh",

        () => load()

    );


    // REAL TIME REQUEST LISTENER

    let stop;


    function subscribe() {

        stop?.();

        stop = null;

        if (

            document.hidden ||

            !ctx.isCurrent()

        ) {

            return;

        }

        const requestsQuery = query(

            collection(

                firebase.db,

                "qbRequests"

            ),

            orderBy(

                "stamp",

                "desc"

            ),

            limit(1)

        );

        stop = onSnapshot(

            requestsQuery,

            () => {

                live = true;

                load();

            },

            () => {

                live = false;

                load();

            }

        );

    }


    document.addEventListener(

        "visibilitychange",

        subscribe,

        {

            signal: ctx.signal

        }

    );


    subscribe();


    return () => {

        stop?.();

    };

}


// =====================================================
// 08. ADMIN MODULE ENTRY
// =====================================================

export async function mount(

    page,
    ctx

) {

    const firebase =

        await initialiseAdminFirebase();

    if (!ctx.isCurrent()) return;

    const call = api(

        firebase,

        true

    );

    ctx.container.replaceChildren();


    const root = el(

        ctx.container,
        "section",
        "",
        "qb"

    );


    // CONTENT REQUESTS PAGE

    if (page === "requests") {

        return inbox(

            root,

            firebase,

            call,

            ctx

        );

    }


    // QUESTION BANK PAGE

    const select = el(

        root,
        "section",
        "",
        "qbCard"

    );

    el(

        select,

        "small",

        "01 / ACADEMIC PATH"

    );

    el(

        select,

        "h3",

        "Choose or create a topic"

    );


    const {

        f,
        read

    } = pathFields(select);


    const status = el(

        select,

        "p",

        "Choose an existing topic or create a new one.",

        "qbHint"

    );

    status.setAttribute(

        "role",

        "status"

    );


    const area = el(

        root,

        "div"

    );


    let catalog = [];

    let sequence = 0;


    // EXISTING SUBJECT, UNIT AND TOPIC OPTIONS

    function suggest() {

        const values = read();

        let rows = catalog;

        for (const key of [

            "subject",

            "unit",

            "topic"

        ]) {

            options(

                f[key].list,

                unique(

                    rows.map(row => row[key])

                )

            );

            rows = rows.filter(

                row => row[key] === values[key]

            );

        }

    }


    // LOAD ADMIN QUESTION CATALOG

    async function reloadCatalog() {

        const current = read();

        try {

            const result = await call(

                "catalog",

                current

            );

            if (

                !ctx.isCurrent() ||

                read().course !== current.course ||

                read().sem !== current.sem

            ) {

                return;

            }

            catalog = result.topics;

            suggest();

            status.textContent =

                catalog.length +

                " topics · Select existing names or type new ones.";

        } catch (error) {

            status.textContent = error.message;

        }

    }


    // CASCADING ACADEMIC FILTERS

    for (const [key, input] of Object.entries(f)) {

        input.oninput = () => {

            sequence++;

            area.replaceChildren();

            const next = {

                course: [

                    "subject",
                    "unit",
                    "topic"

                ],

                sem: [

                    "subject",
                    "unit",
                    "topic"

                ],

                subject: [

                    "unit",
                    "topic"

                ],

                unit: [

                    "topic"

                ]

            };

            for (const item of next[key] || []) {

                f[item].value = "";

            }

            if (

                ["course", "sem"].includes(key)

            ) {

                catalog = [];

                reloadCatalog();

            }

            suggest();

        };

    }


    // OPEN QUESTION BANK

    const open = btn(

        select,

        "Open question bank",

        async () => {

            if (!ready(read())) {

                status.textContent =

                    "Complete course, semester, subject, unit and topic.";

                return;

            }

            const branch = read();

            const current = ++sequence;

            const valid = () =>

                current === sequence &&

                ctx.isCurrent();

            open.disabled = true;

            try {

                const result = await call(

                    "bank",

                    branch

                );

                if (valid()) {

                    area.replaceChildren();

                    studio(

                        area,

                        branch,

                        result,

                        call,

                        ctx,

                        valid,

                        reloadCatalog

                    );

                }

            } catch (error) {

                status.textContent = error.message;

            } finally {

                open.disabled = false;

            }

        },

        "primary"

    );


    await reloadCatalog();

}


// =====================================================
// 09. QUESTION STUDIO
// =====================================================

function studio(

    root,

    branch,

    result,

    call,

    ctx,

    valid,

    reloadCatalog

) {

    let rows = result.rows;

    let pictures = result.images;

    let editing = null;

    let selected = new Set();

    let attached = [];

    let page = 0;


    const card = el(

        root,
        "section",
        "",
        "qbCard"

    );


    el(

        card,

        "small",

        "02 / QUESTION STUDIO"

    );


    const title = el(

        card,

        "h3",

        "New question"

    );


    const grid = el(

        card,
        "div",
        "",
        "qbGrid"

    );


    const mark = field(

        grid,

        "Marks",

        "select",

        marks

    );


    const priority = field(

        grid,

        "Importance",

        "select",

        priorities

    );


    const prompt = field(

        card,

        "Question",

        "textarea"

    );

    prompt.maxLength = 1000;

    prompt.placeholder =

        "Enter the exam-oriented question here…";


    const font = field(

        card,

        "Answer font",

        "select",

        fonts

    );


    const toolbar = el(

        card,
        "div",
        "",
        "qbActions"

    );


    const answer = field(

        card,

        "Detailed solution",

        "textarea",

        null,

        "Write your detailed solution here…"

    );

    answer.rows = 9;

    answer.maxLength = 20000;


    font.onchange = () => {

        answer.style.fontFamily = font.value;

    };


    // =====================================================
    // 10. TEXT FORMATTING TOOLBAR
    // =====================================================

    for (const [label, token] of [

        ["Bold", "**"],

        ["Italic", "*"],

        ["Underline", "__"],

        ["Highlight", "=="],

        ["Heading", "## "],

        ["Point", "1. "]

    ]) {

        btn(toolbar, label, () => {

            const start = answer.selectionStart;

            const end = answer.selectionEnd;

            const text = answer.value.slice(

                start,

                end

            ) || "Text";


            answer.setRangeText(

                token +

                text +

                (

                    token.endsWith(" ")

                        ? ""

                        : token

                ),

                start,

                end,

                "end"

            );


            answer.focus();


            answer.setSelectionRange(

                start + token.length,

                start + token.length + text.length

            );

        });

    }


    // =====================================================
    // 11. TOPIC DIAGRAM LIBRARY
    // =====================================================

    const figures = el(

        card,
        "div",
        "",
        "qbPanel"

    );


    el(

        figures,

        "h4",

        "Topic diagram library"

    );


    const library = el(

        figures,
        "div",
        "",
        "qbActions"

    );


    const used = el(

        figures,
        "div"

    );


    const note = el(

        card,
        "p",
        "",
        "qbHint"

    );

    note.setAttribute(

        "role",

        "status"

    );


    const actions = el(

        card,
        "div",
        "",
        "qbActions"

    );


    // =====================================================
    // 12. MANAGE EXISTING QUESTIONS
    // =====================================================

    const bank = el(

        root,
        "section",
        "",
        "qbCard"

    );


    el(

        bank,

        "small",

        "03 / MANAGE QUESTIONS"

    );


    const stats = el(

        bank,

        "h3"

    );


    const search = field(

        bank,

        "Search this bank",

        "input",

        null,

        "Search question or answer…"

    );


    const bulk = el(

        bank,
        "div",
        "",
        "qbActions"

    );


    const picked = el(

        bank,
        "p",
        "",
        "qbHint"

    );


    const list = el(

        bank,

        "div"

    );


    // =====================================================
    // 13. BULK IMPORT INTERFACE
    // =====================================================

    const tools = el(

        root,
        "section",
        "",
        "qbCard"

    );


    el(

        tools,

        "small",

        "04 / BULK UPLOAD AND DRAFTS"

    );


    el(

        tools,

        "h3",

        "Import into " + branch.topic

    );


    el(

        tools,

        "p",

        "Upload Excel, CSV or JSON. Maximum 100 questions per import. All imports are saved as drafts."

    );


    const file = field(

        tools,

        "Choose file"

    );

    file.type = "file";

    file.accept = ".xlsx,.csv,.json";


    const importStatus = el(

        tools,
        "p",
        "",
        "qbHint"

    );


    // =====================================================
    // 14. REFRESH AND SAVE SYSTEM
    // =====================================================

    async function refresh() {

        const latest = await call(

            "bank",

            branch

        );

        if (!valid()) return;

        rows = latest.rows;

        pictures = latest.images;

        selected.clear();

        page = 0;

        drawPictures();

        render();

        reloadCatalog();

    }


    async function save(batch) {

        if (!valid()) {

            throw new Error(

                "Reopen the selected topic."

            );

        }

        if (

            !batch.length ||

            batch.length > 100

        ) {

            throw new Error(

                "Select between 1 and 100 questions."

            );

        }

        const saved = await call(

            "save",

            {

                ...branch,

                rows: batch

            }

        );

        await refresh();

        return saved.saved;

    }


    function image(id) {

        return call(

            "image",

            {

                id

            }

        );

    }


    // =====================================================
    // 15. ATTACH AND MANAGE DIAGRAMS
    // =====================================================

    function drawPictures() {

        library.replaceChildren();

        used.replaceChildren();


        const choose = field(

            library,

            "Library",

            "select",

            pictures.map(picture => [

                picture.id,

                picture.order +

                " · " +

                picture.name

            ]),

            "Choose diagram"

        );


        async function edit(id) {

            try {

                const original = id

                    ? await image(id)

                    : null;

                if (!valid()) return;

                diagramEditor(

                    ctx.signal,

                    original,

                    async picture => {

                        const saved = await call(

                            "figure",

                            {

                                ...branch,

                                ...picture

                            }

                        );

                        if (

                            !attached.includes(saved.id) &&

                            attached.length < 5

                        ) {

                            attached.push(saved.id);

                        }

                        await refresh();

                    }

                );

            } catch (error) {

                note.textContent = error.message;

            }

        }


        btn(

            library,

            "+ Add diagram",

            () => edit()

        );


        btn(

            library,

            "Edit / Crop",

            () => {

                if (!choose.value) {

                    note.textContent =

                        "Select a diagram first.";

                    return;

                }

                edit(choose.value);

            }

        );


        btn(

            library,

            "Attach",

            () => {

                if (!choose.value) {

                    note.textContent =

                        "Select a diagram.";

                    return;

                }

                if (attached.includes(choose.value)) {

                    note.textContent =

                        "Diagram already attached.";

                    return;

                }

                if (attached.length >= 5) {

                    note.textContent =

                        "Maximum 5 diagrams per question.";

                    return;

                }

                attached.push(choose.value);

                drawPictures();

            }

        );


        attached.forEach((id, index) => {

            const row = el(

                used,
                "div",
                "",
                "qbActions"

            );

            const name = pictures.find(

                picture => picture.id === id

            )?.name || "Missing diagram";


            el(

                row,

                "span",

                (index + 1) + ". " + name

            );


            if (index > 0) {

                btn(

                    row,

                    "↑ Move up",

                    () => {

                        [

                            attached[index],

                            attached[index - 1]

                        ] = [

                                attached[index - 1],

                                attached[index]

                            ];

                        drawPictures();

                    }

                );

            }


            btn(

                row,

                "Detach",

                () => {

                    attached.splice(index, 1);

                    drawPictures();

                }

            );

        });

    }


    // =====================================================
    // 16. QUESTION DATA COLLECTION
    // =====================================================

    function input(published) {

        return {

            id: editing?.id,

            updated: editing?.updated,

            question: prompt.value.trim(),

            answer: answer.value.trim(),

            marks: mark.value,

            priority: priority.value,

            font: font.value,

            diagrams: [...attached],

            published

        };

    }


    // =====================================================
    // 17. LOAD EXISTING QUESTION INTO EDITOR
    // =====================================================

    function populate(row = null) {

        editing = row;

        title.textContent = row

            ? "Edit question"

            : "New question";


        prompt.value = row?.question || "";

        answer.value = row?.answer || "";

        mark.value = row?.marks || "5";

        priority.value =

            row?.priority || "Important";

        font.value = row?.font || fonts[0];

        font.onchange();

        attached = [

            ...(row?.diagrams || [])

        ];

        drawPictures();

    }


    // =====================================================
    // 18. STUDENT PREVIEW
    // =====================================================

    function preview(row) {

        if (!row.question) {

            note.textContent =

                "Enter a question to preview.";

            return;

        }

        const dialog = modal(

            "Student Preview"

        );

        question(

            dialog,

            {

                ...branch,

                ...row

            },

            0,

            image,

            true

        );

        ctx.signal.addEventListener(

            "abort",

            () => dialog.close(),

            {

                once: true

            }

        );

    }


    // =====================================================
    // 19. EDITOR ACTION BUTTONS
    // =====================================================

    btn(

        actions,

        "New",

        () => {

            if (

                (prompt.value.trim() || answer.value.trim()) &&

                !confirm("Clear the current editor?")

            ) {

                return;

            }

            populate();

            note.textContent = "";

        }

    );


    btn(

        actions,

        "Preview",

        () => preview(input(false))

    );


    for (const state of [

        false,
        true

    ]) {

        btn(

            actions,

            state

                ? "Publish"

                : "Save as draft",

            async () => {

                if (

                    !prompt.value.trim() ||

                    !answer.value.trim()

                ) {

                    note.textContent =

                        "Enter both question and solution.";

                    return;

                }

                actions

                    .querySelectorAll("button")

                    .forEach(button => {

                        button.disabled = true;

                    });


                note.textContent =

                    "Saving question…";


                try {

                    await save([

                        input(state)

                    ]);

                    populate();

                    note.textContent = state

                        ? "Question published successfully."

                        : "Draft saved successfully.";

                } catch (error) {

                    note.textContent = error.message;

                } finally {

                    actions

                        .querySelectorAll("button")

                        .forEach(button => {

                            button.disabled = false;

                        });

                }

            },

            state ? "primary" : ""

        );

    }


    // =====================================================
    // 20. SEARCH AND QUESTION LIST
    // =====================================================

    function filtered() {

        const value = search.value

            .trim()

            .toLowerCase();

        return rows.filter(row =>

            (

                row.question +

                " " +

                row.answer

            )

                .toLowerCase()

                .includes(value)

        );

    }


    function counter() {

        picked.textContent =

            selected.size +

            " questions selected";

    }


    function render() {

        list.replaceChildren();

        const found = filtered();

        const published = rows.filter(

            row => row.published

        ).length;


        stats.textContent =

            rows.length +

            " Total · " +

            published +

            " Published · " +

            (rows.length - published) +

            " Drafts";


        counter();


        if (!found.length) {

            el(

                list,

                "p",

                "No questions found.",

                "qbHint"

            );

            return;

        }


        const visible = found.slice(

            page * 20,

            page * 20 + 20

        );


        for (const row of visible) {

            const tile = el(

                list,
                "div",
                "",
                "qbPanel"

            );


            const label = el(

                tile,

                "label"

            );


            const checkbox = el(

                label,

                "input"

            );

            checkbox.type = "checkbox";

            checkbox.checked = selected.has(row.id);


            label.append(

                document.createTextNode(

                    (

                        row.published

                            ? "Published"

                            : "Draft"

                    ) +

                    " · " +

                    row.marks +

                    " Marks · " +

                    row.priority

                )

            );


            checkbox.onchange = () => {

                if (checkbox.checked) {

                    if (selected.size >= 100) {

                        checkbox.checked = false;

                        picked.textContent =

                            "Maximum 100 questions.";

                        return;

                    }

                    selected.add(row.id);

                } else {

                    selected.delete(row.id);

                }

                counter();

            };


            el(

                tile,

                "p",

                row.question

            );


            const buttons = el(

                tile,
                "div",
                "",
                "qbActions"

            );


            btn(

                buttons,

                "Preview",

                () => preview(row)

            );


            btn(

                buttons,

                "Edit",

                () => {

                    populate(row);

                    card.scrollIntoView({

                        block: "start"

                    });

                }

            );


            btn(

                buttons,

                row.published

                    ? "Unpublish"

                    : "Publish",

                async event => {

                    const button = event.currentTarget;

                    button.disabled = true;

                    try {

                        await save([{

                            ...row,

                            published: !row.published

                        }]);

                    } catch (error) {

                        picked.textContent = error.message;

                    } finally {

                        button.disabled = false;

                    }

                }

            );

        }


        // PAGINATION

        if (page > 0) {

            btn(

                list,

                "← Previous",

                () => {

                    page--;

                    render();

                }

            );

        }


        if (found.length > (page + 1) * 20) {

            btn(

                list,

                "Next →",

                () => {

                    page++;

                    render();

                }

            );

        }

    }


    search.oninput = () => {

        page = 0;

        render();

    };


    // =====================================================
    // 21. BULK QUESTION SELECTION
    // =====================================================

    btn(

        bulk,

        "Select matches (100 max)",

        () => {

            selected = new Set(

                filtered()

                    .slice(0, 100)

                    .map(row => row.id)

            );

            render();

        }

    );


    btn(

        bulk,

        "Clear selection",

        () => {

            selected.clear();

            render();

        }

    );


    // =====================================================
    // 22. BULK EDIT QUESTIONS
    // =====================================================

    btn(

        bulk,

        "Bulk edit",

        () => {

            if (!selected.size) {

                picked.textContent =

                    "Select questions first.";

                return;

            }

            const dialog = modal(

                "Bulk edit · " + selected.size

            );


            const pane = el(

                dialog,
                "section",
                "",
                "qbCard"

            );


            const newMarks = field(

                pane,

                "Marks",

                "select",

                marks,

                "Keep existing marks"

            );


            const newPriority = field(

                pane,

                "Priority",

                "select",

                priorities,

                "Keep existing priority"

            );


            const visibility = field(

                pane,

                "Visibility",

                "select",

                [

                    "Publish",

                    "Unpublish"

                ],

                "Keep existing visibility"

            );


            const message = el(

                pane,

                "p"

            );


            btn(

                pane,

                "Apply changes",

                async event => {

                    const button = event.currentTarget;

                    button.disabled = true;

                    try {

                        const batch = rows

                            .filter(row =>

                                selected.has(row.id)

                            )

                            .map(row => ({

                                ...row,

                                marks:

                                    newMarks.value ||

                                    row.marks,

                                priority:

                                    newPriority.value ||

                                    row.priority,

                                published:

                                    visibility.value

                                        ? visibility.value === "Publish"

                                        : row.published

                            }));

                        await save(batch);

                        dialog.close();

                    } catch (error) {

                        message.textContent = error.message;

                    } finally {

                        button.disabled = false;

                    }

                },

                "primary"

            );


            ctx.signal.addEventListener(

                "abort",

                () => dialog.close(),

                {

                    once: true

                }

            );

        }

    );


    // =====================================================
    // 23. CLONE QUESTIONS
    // =====================================================

    btn(

        bulk,

        "Clone selected",

        () => {

            if (!selected.size) {

                picked.textContent =

                    "Select questions first.";

                return;

            }

            const dialog = modal(

                "Clone questions as drafts"

            );


            const pane = el(

                dialog,
                "section",
                "",
                "qbCard"

            );


            const target = pathFields(pane);


            for (const key of Object.keys(target.f)) {

                target.f[key].value = branch[key];

            }


            const message = el(

                pane,

                "p",

                "Change the course, semester or topic. Attached diagrams will also be copied."

            );


            btn(

                pane,

                "Create copies",

                async event => {

                    const button = event.currentTarget;

                    button.disabled = true;

                    try {

                        if (!ready(target.read())) {

                            throw new Error(

                                "Complete the target academic details."

                            );

                        }

                        const saved = await call(

                            "clone",

                            {

                                target: target.read(),

                                ids: [...selected]

                            }

                        );

                        picked.textContent =

                            saved.saved +

                            " drafts cloned successfully.";

                        dialog.close();

                        reloadCatalog();

                    } catch (error) {

                        message.textContent = error.message;

                    } finally {

                        button.disabled = false;

                    }

                },

                "primary"

            );


            ctx.signal.addEventListener(

                "abort",

                () => dialog.close(),

                {

                    once: true

                }

            );

        }

    );


    // =====================================================
    // 24. IMPORT QUESTIONS AS DRAFTS
    // =====================================================

    btn(

        tools,

        "Import drafts",

        async event => {

            const button = event.currentTarget;

            button.disabled = true;

            try {

                const batch = await parse(

                    file.files[0]

                );

                if (!valid()) return;

                if (

                    confirm(

                        "Import " +

                        batch.length +

                        " questions into " +

                        branch.topic +

                        "?"

                    )

                ) {

                    const amount = await save(batch);

                    importStatus.textContent =

                        amount +

                        " questions imported successfully.";

                    file.value = "";

                }

            } catch (error) {

                importStatus.textContent = error.message;

            } finally {

                button.disabled = false;

            }

        },

        "primary"

    );


    // =====================================================
    // 25. OPTIONAL OPENAI DRAFT ASSISTANT
    // =====================================================

    el(

        tools,

        "h3",

        "AI Draft Assistant"

    );


    el(

        tools,

        "p",

        "Admin only. Uses paid OpenAI credits. Review generated answers before publishing."

    );


    const grid2 = el(

        tools,
        "div",
        "",
        "qbGrid"

    );


    const size = field(

        grid2,

        "Marks",

        "select",

        marks

    );


    const count = field(

        grid2,

        "Number of questions",

        "select",

        [

            "1",

            "2",

            "3",

            "5"

        ]

    );


    const aiNote = el(

        tools,
        "p",
        "",
        "qbHint"

    );


    btn(

        tools,

        "Generate paid drafts",

        async event => {

            if (

                !confirm(

                    "Use OpenAI credits to generate " +

                    count.value +

                    " questions?"

                )

            ) {

                return;

            }


            const button = event.currentTarget;

            button.disabled = true;

            aiNote.textContent =

                "Preparing exam-oriented drafts…";


            try {

                const draft = await call(

                    "draft",

                    {

                        ...branch,

                        marks: size.value,

                        count: Number(count.value)

                    }

                );

                if (!valid()) return;


                aiNote.textContent =

                    "Drafts generated. Review before saving.";


                const dialog = modal(

                    "Review generated drafts"

                );


                const pane = el(

                    dialog,
                    "section",
                    "",
                    "qbCard"

                );


                const edits = draft.rows.map(

                    (row, index) => {

                        el(

                            pane,

                            "h3",

                            "Question " + (index + 1)

                        );


                        const prompt = field(

                            pane,

                            "Question",

                            "textarea"

                        );


                        const solution = field(

                            pane,

                            "Solution",

                            "textarea"

                        );


                        prompt.value = row.question;

                        solution.value = row.answer;

                        solution.rows = 7;


                        return () => ({

                            ...row,

                            question: prompt.value.trim(),

                            answer: solution.value.trim(),

                            published: false

                        });

                    }

                );


                const message = el(

                    pane,

                    "p",

                    "Tokens used: " +

                    (

                        draft.tokens ||

                        "Check OpenAI dashboard"

                    )

                );


                btn(

                    pane,

                    "Save drafts",

                    async event => {

                        const saveButton = event.currentTarget;

                        saveButton.disabled = true;

                        try {

                            await save(

                                edits.map(

                                    getQuestion => getQuestion()

                                )

                            );

                            dialog.close();

                            aiNote.textContent =

                                "Drafts saved. Review and publish when ready.";

                        } catch (error) {

                            message.textContent = error.message;

                        } finally {

                            saveButton.disabled = false;

                        }

                    },

                    "primary"

                );


                ctx.signal.addEventListener(

                    "abort",

                    () => dialog.close(),

                    {

                        once: true

                    }

                );

            } catch (error) {

                aiNote.textContent = error.message;

            } finally {

                button.disabled = false;

            }

        }

    );


    // =====================================================
    // 26. INITIAL RENDER
    // =====================================================

    populate();

    render();

}


// =====================================================
// END OF NOTESMATE QUESTION BANK ADMIN SYSTEM
// =====================================================