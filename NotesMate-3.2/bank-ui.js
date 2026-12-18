// =====================================================
// NOTESMATE QUESTION BANK
// SHARED STUDENT AND ADMIN UI
// =====================================================


// =====================================================
// 01. FIREBASE APP CHECK
// =====================================================

import {

    getToken

} from "https://www.gstatic.com/firebasejs/11.10.0/firebase-app-check.js";


// =====================================================
// 02. AUTOMATIC CSS LOADING
// =====================================================

const css = document.createElement("link");

css.rel = "stylesheet";

css.href = new URL(

    "./bank.css?v=43",

    import.meta.url

);

document.head.append(css);


// =====================================================
// 03. AVAILABLE ANSWER FONTS
// =====================================================

export const fonts = [

    "Manrope",

    "Arial",

    "Georgia",

    "Times New Roman",

    "Verdana",

    "Trebuchet MS",

    "Courier New",

    "system-ui",

    "serif",

    "cursive"

];


// =====================================================
// 04. BACKEND CONFIGURATION
// =====================================================

const BACKEND_URL =

    "https://notesmate-ai-backend.onrender.com/importantQuestions";

const REQUEST_TIMEOUT = 115000;


// =====================================================
// 05. SECURE BACKEND CONNECTION
// =====================================================

export function api(

    firebase,

    admin = false

) {

    const user = firebase.auth.currentUser;


    const send = async (

        action,

        body = {}

    ) => {


        // Check current login session

        if (

            !user ||

            firebase.auth.currentUser !== user

        ) {

            throw new Error(

                "Please sign in again."

            );

        }


        // Get Firebase authentication token
        // and Firebase App Check token

        const [

            token,

            proof

        ] = await Promise.all([

            user.getIdToken(),

            getToken(firebase.appCheck)

        ]);


        // Prevent account switching during request

        if (

            firebase.auth.currentUser !== user

        ) {

            throw new Error(

                "Your login session has changed."

            );

        }


        let response;


        try {

            response = await fetch(

                BACKEND_URL,

                {

                    method: "POST",

                    redirect: "error",

                    cache: "no-store",

                    signal: AbortSignal.timeout(

                        REQUEST_TIMEOUT

                    ),

                    headers: {

                        "Content-Type": "application/json",

                        Authorization: "Bearer " + token,

                        "X-Firebase-AppCheck": proof.token

                    },

                    body: JSON.stringify({

                        data: {

                            ...body,

                            admin,

                            action

                        }

                    })

                }

            );

        } catch (error) {
            throw Object.assign(new Error(
                "Connection interrupted. Check your saved progress before trying again."
            ), { transient: true, cause: error });
        }

        // Read backend response

        const json = await response

            .json()

            .catch(() => null);


        // Verify same account after response

        if (

            user !== firebase.auth.currentUser

        ) {

            throw new Error(

                "Your login session has changed."

            );

        }


        // Handle backend errors

        if (

            !response.ok ||

            !json?.result

        ) {

            throw Object.assign(new Error(
                json?.error?.message || "NotesMate AI is temporarily unavailable."
            ), { transient: [502, 503, 504].includes(response.status) });

        }


        return json.result;

    };

    const reads = new Set(["mcqStatus", "examUsage", "notesList", "notesOpen"]);
    return async (action, body = {}) => {
        const started = Date.now();
        for (let attempt = 0; ; attempt++) {
            try {
                return await send(action, body);
            } catch (error) {
                if (admin || !reads.has(action) || !error.transient ||
                    attempt >= 3 || Date.now() - started > 60000 ||
                    navigator.onLine === false) throw error;
                await new Promise(resolve => setTimeout(resolve,
                    [2500, 8000, 20000][attempt] + Math.random() * 800));
            }
        }
    };

}


// =====================================================
// 06. SAFE HTML ELEMENT CREATOR
// =====================================================

export function el(

    parent,

    tag,

    text = "",

    className = ""

) {

    const element = document.createElement(tag);

    element.className = className;

    element.textContent = text;

    parent.append(element);

    return element;

}


// =====================================================
// 07. COMMON BUTTON CREATOR
// =====================================================

export function btn(

    parent,

    label,

    callback,

    className = ""

) {

    const button = el(

        parent,

        "button",

        label,

        className

    );

    button.type = "button";

    button.onclick = callback;

    return button;

}


// =====================================================
// 08. DROPDOWN OPTIONS
// =====================================================

export function options(

    select,

    values,

    placeholder = ""

) {

    const previousValue = select.value;


    select.replaceChildren();


    // Default placeholder

    if (placeholder) {

        select.append(

            new Option(

                placeholder,

                ""

            )

        );

    }


    // Add available options

    for (const entry of values) {

        const [

            value,

            name

        ] = Array.isArray(entry)

                ? entry

                : [entry, entry];


        select.append(

            new Option(

                name,

                value

            )

        );

    }


    // Preserve previously selected value
    // when it is still available

    if (

        previousValue &&

        [...select.options].some(

            option =>

                option.value === previousValue

        )

    ) {

        select.value = previousValue;

    }

}


// =====================================================
// 09. COMMON FORM FIELD CREATOR
// =====================================================

export function field(

    parent,

    label,

    tag = "input",

    values,

    placeholder

) {

    const wrapper = el(

        parent,

        "label",

        label

    );


    const input = el(

        wrapper,

        tag

    );


    if (values) {

        options(

            input,

            values,

            placeholder

        );

    } else if (placeholder) {

        input.placeholder = placeholder;

    }


    return input;

}


// =====================================================
// 10. REMOVE DUPLICATES AND SORT
// =====================================================

export const unique = (list) =>

    [...new Set(list)]

        .sort(

            (a, b) =>

                a.localeCompare(

                    b,

                    undefined,

                    {

                        numeric: true

                    }

                )

        );


// =====================================================
// 11. COMMON POPUP SYSTEM
// =====================================================

export function modal(

    title,

    onclose

) {

    const dialog = el(

        document.body,

        "dialog",

        "",

        "qb qbPaper"

    );


    dialog.setAttribute(

        "aria-label",

        title

    );


    // Match current student portal theme

    const workspace = document

        .getElementById("workspace");


    if (

        workspace &&

        !workspace.hidden &&

        workspace.dataset.spTheme

    ) {

        dialog.dataset.spTheme =

            workspace.dataset.spTheme;

    }


    // Popup Header

    const header = el(

        dialog,

        "div",

        "",

        "qbBar"

    );


    // Popup Title

    el(

        header,

        "strong",

        title

    );


    // Close Button

    const closeButton = btn(

        header,

        "×",

        () => dialog.close(),

        "qbX"

    );


    closeButton.setAttribute(

        "aria-label",

        "Close"

    );


    closeButton.title = "Close";


    // Remove popup when closed

    dialog.onclose = () => {

        dialog.remove();

        onclose?.();

    };


    // Show Native Modal

    dialog.showModal();


    return dialog;

}

/* ==========================================
   NOTESMATE 4.2
   RICH ANSWER RENDERER
========================================== */

export function rich(parent, value) {

    const lines = String(value || "")

        .split(/\r?\n/);

    /* SAFE TEXT FORMATTING */

    function formatText(target, text) {

        const parts = String(text).split(

            /(\*\*[^*]+\*\*|==[^=]+==|__[^_]+__|\*[^*]+\*)/g

        );

        parts.forEach((part, index) => {

            if (index % 2 === 0) {

                target.append(

                    document.createTextNode(part)

                );

                return;

            }

            const type = {

                "**": "strong",

                "==": "mark",

                "__": "u"

            }[part.slice(0, 2)] || "em";

            const length = type === "em" ? 1 : 2;

            el(

                target,

                type,

                part.slice(length, -length)

            );

        });

    }

    /* TABLE CELLS */

    function cells(line) {

        return line

            .trim()

            .replace(/^\||\|$/g, "")

            .split("|")

            .map(cell => cell.trim());

    }

    function isTableLine(line) {

        const text = String(line || "").trim();

        return text.startsWith("|") &&

            text.endsWith("|");

    }

    for (let i = 0; i < lines.length; i++) {

        const line = lines[i].trim();

        if (!line) continue;

        /* TABLE DETECTION */

        if (

            isTableLine(line) &&

            isTableLine(lines[i + 1]) &&

            cells(lines[i + 1]).every(cell =>

                /^:?-{3,}:?$/.test(cell)

            )

        ) {

            const wrapper = el(

                parent,

                "div",

                "",

                "nm42TableWrap"

            );

            const table = el(wrapper, "table");

            const head = el(table, "thead");

            const headRow = el(head, "tr");

            cells(line).forEach(text => {

                const heading = el(

                    headRow,

                    "th"

                );

                heading.scope = "col";

                formatText(heading, text);

            });

            const body = el(table, "tbody");

            i += 2;

            while (

                i < lines.length &&

                isTableLine(lines[i])

            ) {

                const row = el(body, "tr");

                cells(lines[i]).forEach(text => {

                    const cell = el(row, "td");

                    formatText(cell, text);

                });

                i++;

            }

            i--;

            continue;

        }

        /* HEADINGS */

        const heading = line.startsWith("## ");

        const block = el(

            parent,

            heading ? "h4" : "p"

        );

        formatText(

            block,

            line.replace(/^## /, "")

        );

    }

}

// =====================================================
// 13. DIAGRAM VIEWER
// =====================================================

function openDiagram(

    picture,

    image

) {

    const dialog = modal(

        picture.name || "Diagram"

    );


    const viewer = el(

        dialog,

        "div",

        "",

        "qbZoom"

    );


    const enlargedImage =

        image.cloneNode();


    enlargedImage.loading = "eager";


    enlargedImage.alt =

        picture.name || "Study diagram";


    viewer.append(enlargedImage);

}


// =====================================================
// 14. LAZY DIAGRAM LOADING
// =====================================================

function loadDiagram(

    parent,

    diagramId,

    load

) {

    const figure = el(

        parent,

        "figure"

    );


    const draw = async () => {

        figure.replaceChildren();


        const loading = el(

            figure,

            "p",

            "Loading diagram…",

            "qbHint"

        );


        try {

            const picture = await load(

                diagramId

            );


            // Stop if user closed the reader

            if (!figure.isConnected) {

                return;

            }


            // Validate supported image format

            if (

                !picture ||

                typeof picture.src !== "string" ||

                !/^data:image\/(png|webp|jpeg);base64,/.test(

                    picture.src

                )

            ) {

                throw new Error(

                    "Invalid diagram."

                );

            }


            loading.remove();


            // Display Image

            const image = el(

                figure,

                "img"

            );


            image.alt =

                picture.name || "Study diagram";


            image.loading = "lazy";

            image.decoding = "async";


            image.onerror = () => {

                figure.replaceChildren();

                btn(

                    figure,

                    "Retry diagram",

                    draw

                );

            };


            image.src = picture.src;


            // Diagram title

            el(

                figure,

                "figcaption",

                picture.name || "Diagram"

            );


            // Enlarge button

            btn(

                figure,

                "Enlarge diagram",

                () => openDiagram(

                    picture,

                    image

                )

            );


        } catch (error) {

            if (!figure.isConnected) {

                return;

            }


            figure.replaceChildren();


            el(

                figure,

                "p",

                "Unable to load diagram.",

                "qbHint"

            );


            btn(

                figure,

                "Retry diagram",

                draw

            );

        }

    };


    draw();

}


// =====================================================
// 15. PDF STYLE QUESTION CARD
// =====================================================

export function question(

    parent,

    row,

    index,

    load,

    opened = false

) {


    // Create question paper page

    const page = el(

        parent,

        "article",

        "",

        "qbPage"

    );


    // Page Header

    const header = el(

        page,

        "div",

        "",

        "qbRow"

    );


    // Question Number

    el(

        header,

        "small",

        "NOTESMATE   /   " +

        String(index + 1).padStart(2, "0")

    );


    // Bookmark and other action buttons

    const actions = el(

        header,

        "div",

        "",

        "qbActions"

    );


    // Subject, Unit and Topic

    const academicDetails = [

        row.subject,

        row.unit,

        row.topic

    ]

        .filter(Boolean)

        .join(" · ");


    if (academicDetails) {

        el(

            page,

            "small",

            academicDetails

        );

    }


    // Marks and importance

    const questionDetails = [

        row.marks

            ? row.marks + " Marks"

            : "",

        row.priority

    ]

        .filter(Boolean)

        .join(" · ");


    if (questionDetails) {

        el(

            page,

            "p",

            questionDetails,

            "qbTag"

        );

    }


    // Expandable question

    const details = el(

        page,

        "details"

    );


    el(

        details,

        "summary",

        row.question

    );


    // Question status messages

    const msg = el(

        page,

        "p",

        "",

        "qbHint"

    );


    msg.setAttribute(

        "role",

        "status"

    );


    // =====================================================
    // 16. QUESTION ONLY MODE
    // =====================================================

    if (!row.answer) {

        const heading =

            document.createElement("h3");


        heading.textContent = row.question;


        details.replaceWith(heading);


        return {

            actions,

            msg,

            page

        };

    }


    // =====================================================
    // 17. QUESTION WITH ANSWER MODE
    // =====================================================

    const answer = el(

        details,

        "div",

        "",

        "qbAnswer"

    );


    // Apply admin selected font

    answer.style.fontFamily =

        fonts.includes(row.font)

            ? row.font

            : "inherit";


    // Display formatted solution

    if (row.runs) {

        paintAnswer(

            answer,

            row.answer,

            JSON.parse(row.runs),

            row.font

        );

    } else {

        rich(

            answer,

            row.answer

        );

    }


    // =====================================================
    // 18. LOAD DIAGRAMS ONLY WHEN ANSWER OPENS
    // =====================================================

    let loaded = false;


    details.ontoggle = () => {

        if (

            !details.open ||

            loaded

        ) {

            return;

        }


        loaded = true;


        const diagrams = Array.isArray(

            row.diagrams

        )

            ? row.diagrams

            : [];


        for (const diagramId of diagrams) {

            loadDiagram(

                answer,

                diagramId,

                load

            );

        }

    };


    // Admin preview can open answers immediately

    details.open = opened;


    return {

        actions,

        msg,

        page

    };

}
// =====================================================
// NOTESMATE 3.3
// SELECTED TEXT FORMATTING ENGINE
// =====================================================

export function paintAnswer(

    box,
    text,
    runs,
    base

) {

    box.replaceChildren();

    box.style.fontFamily = fonts.includes(base)

        ? base

        : "cursive";

    let position = 0;


    for (const [end, font, mask] of runs) {

        const span = el(

            box,

            "span",

            text.slice(position, end)

        );


        if (fonts.includes(font)) {

            span.style.fontFamily = font;

        }


        if (mask & 1) {

            span.style.fontWeight = "900";

        }


        if (mask & 2) {

            span.style.fontStyle = "italic";

        }


        if (mask & 4) {

            span.style.textDecoration = "underline";

        }


        if (mask & 8) {

            span.style.background = "#ffeb91";

            span.style.color = "#182038";

        }


        if (mask & 16) {

            span.style.fontSize = "1.2em";

        }


        position = end;

    }


    box.append(

        document.createTextNode(

            text.slice(position)

        )

    );

}


// =====================================================
// ADMIN SELECTED TEXT EDITOR
// =====================================================

export function setupEditor(

    answer,
    font,
    toolbar

) {

    const panel = el(

        toolbar,
        "div",
        "",
        "qbTools"

    );


    const picker = field(

        panel,

        "Selected text",

        "select",

        fonts,

        "Choose font"

    );


    const preview = document.createElement(

        "div"

    );


    preview.className = "qbProof";


    answer.parentElement.after(preview);


    let styles = [];

    let old = "";

    let start = 0;

    let end = 0;

    let legacy = false;


    const blank = ["", 0];


    // COMPRESS FORMATTING DATA

    function runs() {

        const result = [];

        for (

            let i = 0;

            i < styles.length;

            i++

        ) {

            const [family, mask] = styles[i];

            const last = result.at(-1);


            if (

                last &&

                last[1] === family &&

                last[2] === mask

            ) {

                last[0]++;

            } else {

                result.push([

                    i + 1,

                    family,

                    mask

                ]);

            }

        }

        return result;

    }


    // LIVE ANSWER PREVIEW

    function show() {

        preview.hidden = !answer.value;

        answer.style.fontFamily = font.value;

        paintAnswer(

            preview,

            answer.value,

            runs(),

            font.value

        );

    }


    // DETECT SELECTED TEXT

    function selection() {

        start = answer.selectionStart;

        end = answer.selectionEnd;

        panel.hidden = start === end;

        picker.value = "";

    }


    for (const event of [

        "select",

        "keyup",

        "pointerup",

        "focus",

        "selectionchange"

    ]) {

        answer.addEventListener(

            event,

            selection

        );

    }


    // PRESERVE TEXT AND SPACING

    answer.oninput = () => {

        const value = answer.value;

        let left = 0;

        let right = 0;


        while (

            left < old.length &&

            left < value.length &&

            old[left] === value[left]

        ) {

            left++;

        }


        while (

            right <

            Math.min(old.length, value.length) - left

            &&

            old[old.length - 1 - right] ===

            value[value.length - 1 - right]

        ) {

            right++;

        }


        styles = styles

            .slice(0, left)

            .concat(

                Array(

                    value.length - left - right

                ).fill(blank),

                styles.slice(

                    old.length - right

                )

            );


        old = value;

        legacy = false;

        selection();

        show();

    };


    font.onchange = show;


    // APPLY SELECTED FONT OR FORMATTING

    function apply(family, bit) {

        if (start >= end) return;


        legacy = false;


        const allSelected = styles

            .slice(start, end)

            .every(item => item[1] & bit);


        for (

            let i = start;

            i < end;

            i++

        ) {

            const [name, mask] = styles[i];


            styles[i] = family !== null

                ? [family, mask]

                : [

                    name,

                    allSelected

                        ? mask & ~bit

                        : mask | bit

                ];

        }


        show();

        picker.value = "";

    }


    // SELECTED FONT

    picker.onchange = () => {

        if (picker.value) {

            apply(picker.value, 0);

        }

    };


    // RESET FONT

    btn(

        panel,

        "Default",

        () => apply("", 0)

    );


    // FORMATTING BUTTONS

    for (const [index, name] of [

        "Bold",

        "Italic",

        "Underline",

        "Highlight",

        "Heading"

    ].entries()) {

        btn(

            panel,

            name,

            () => apply(

                null,

                1 << index

            )

        );

    }


    // ADD NUMBERED POINT

    btn(

        toolbar,

        "Point",

        () => {

            answer.setRangeText(

                "1. ",

                answer.selectionStart,

                answer.selectionStart,

                "end"

            );

            answer.dispatchEvent(

                new Event("input")

            );

            answer.focus();

        }

    );


    return {

        load(row) {

            old = answer.value;

            legacy = Boolean(row && !row.runs);

            styles = Array(old.length).fill(blank);


            let position = 0;


            for (const [end, family, mask] of

                JSON.parse(row?.runs || "[]")

            ) {

                styles.fill(

                    [family, mask],

                    position,

                    end

                );

                position = end;

            }


            panel.hidden = true;

            start = 0;

            end = 0;

            show();

        },


        save() {

            return legacy

                ? null

                : JSON.stringify(runs());

        }

    };

}

// =====================================================
// END OF NOTESMATE SHARED UI
// =====================================================