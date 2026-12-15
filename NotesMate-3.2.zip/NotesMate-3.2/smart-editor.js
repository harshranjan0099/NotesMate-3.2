/* =========================================
   NOTESMATE SMART EDITOR V3.5
========================================= */

import {
    db,
    initialiseAdminFirebase,
    verifyAdminAccess
} from "./firebase-config.js";

import {
    collection,
    doc,
    query,
    where,
    getDocsFromServer,
    onSnapshot,
    writeBatch,
    runTransaction,
    Bytes,
    serverTimestamp
} from "https://www.gstatic.com/firebasejs/11.10.0/firebase-firestore.js";


/* =========================================
   01. AUTOMATIC CSS CONNECTION
========================================= */

const editorCSS = new URL(
    "./smart-editor.css?v=35",
    import.meta.url
).href;

if (!Array.from(document.styleSheets).some(
    sheet => sheet.href === editorCSS
)) {

    const link = document.createElement("link");

    link.rel = "stylesheet";
    link.href = editorCSS;

    document.head.append(link);

}


/* =========================================
   02. GOOGLE FONTS
========================================= */

const FONTS = [

    "Inter",
    "DM Sans",
    "Lato",
    "Nunito",
    "Poppins",
    "Roboto",
    "Open Sans",
    "Montserrat",
    "Merriweather",
    "Lora",

    "Caveat",
    "Kalam",
    "Patrick Hand",
    "Indie Flower",
    "Shadows Into Light",
    "Dancing Script",
    "Architects Daughter",
    "Handlee",
    "Satisfy",
    "Comic Neue"

];

const ALLOWED_FONTS = [

    ...FONTS,

    "Arial",
    "Georgia",
    "Verdana",
    "Tahoma",
    "Times New Roman",
    "Trebuchet MS",
    "Courier New",
    "system-ui"

];


/* =========================================
   03. STICKER COLLECTION
========================================= */

const STICKERS = [

    "★ IMPORTANT",
    "✎ Exam Question",
    "PYQ",
    "↻ Must Revise",
    "→",
    "←",
    "↑",
    "↓",
    "↗",
    "⇒",
    "□",
    "▭",
    "✓ Remember",
    "! Common Mistake",
    "◆ Definition",
    "★ Formula",
    "2 Marks",
    "5 Marks",
    "10 Marks",
    "Quick Tip",
    "Example",
    "MST",
    "Viva",
    "Key Point",
    "Frequently Asked",
    "Very Important",
    "Exam Alert",
    "Important Diagram",
    "Practice Question",
    "Revision",
    "Note",
    "Concept",
    "Difference Between",
    "Learn This",
    "Summary",
    "End Semester"

];

const STICKER_COLORS = [

    ["#ffe3e4", "#992132"],
    ["#e1edff", "#163d99"],
    ["#f1e2ff", "#69259e"],
    ["#fff1bd", "#764200"],
    ["#cff8eb", "#12534a"],
    ["#ffedd5", "#9a3412"]

];


/* =========================================
   04. HIGHLIGHT COLOURS
========================================= */

const COLORS = {

    Yellow: "#ffec83",
    Green: "#91f2c8",
    Blue: "#a6d9ff",
    Pink: "#ffb4d2",
    Orange: "#ffc18b",
    Purple: "#d7c0ff",
    Red: "#ff9e9e",
    Cyan: "#99f6ff",
    Lime: "#d9f99d",
    Peach: "#fed7aa",
    Clear: "transparent"

};


/* =========================================
   05. BASIC UTILITIES
========================================= */

function el(tag, className = "", text = "") {

    const node = document.createElement(tag);

    node.className = className;

    node.textContent = text;

    return node;

}

function btn(text, callback, className = "") {

    const button = el("button", className, text);

    button.type = "button";

    button.addEventListener("click", callback);

    return button;

}

function options(select, label, rows) {

    select.replaceChildren(

        new Option(label, ""),

        ...rows.map(

            ([value, text]) => new Option(text, value)

        )

    );

}

function errorMessage(error) {

    console.error("[NotesMate]", error);

    if (error.code === "permission-denied") {

        return "Access denied. Check Firestore rules and account permissions.";

    }

    return error.message || "Something went wrong.";

}


/* =========================================
   06. CUSTOM DROPDOWN MENU
========================================= */

function popup(anchor, items, onSelect, className = "") {

    document.querySelectorAll(".nm35pop")
        .forEach(menu => menu.remove());

    const menu = el("div", "nm35pop " + className);

    menu.setAttribute("popover", "auto");

    if (anchor.closest('[data-sp-theme="light"]')) {

        menu.classList.add("light");

    }

    function closeMenu() {

        menu.remove();

        anchor.setAttribute("aria-expanded", "false");

    }

    items.forEach(([value, text, selected, style]) => {

        const item = btn(text, () => {

            closeMenu();

            onSelect(value);

        });

        if (selected) {

            item.classList.add("chosen");

        }

        if (style) {

            Object.assign(item.style, style);

        }

        menu.append(item);

    });

    menu.addEventListener("mousedown", event => {

        event.preventDefault();

    });

    menu.addEventListener("keydown", event => {

        if (event.key === "Escape") {

            closeMenu();

            anchor.focus();

        }

        if (event.key === "ArrowDown") {

            event.preventDefault();

            (
                event.target.nextElementSibling ||
                menu.firstElementChild
            )?.focus();

        }

        if (event.key === "ArrowUp") {

            event.preventDefault();

            (
                event.target.previousElementSibling ||
                menu.lastElementChild
            )?.focus();

        }

    });

    menu.addEventListener("toggle", event => {

        if (event.newState === "closed") {

            closeMenu();

        }

    });

    document.body.append(menu);

    anchor.setAttribute("aria-expanded", "true");

    menu.showPopover();

    const rect = anchor.getBoundingClientRect();

    menu.style.width = Math.min(

        window.innerWidth - 24,

        Math.max(

            className === "swatches" ? 280 : 230,

            rect.width

        )

    ) + "px";

    menu.style.left = Math.max(

        10,

        Math.min(

            window.innerWidth - menu.offsetWidth - 10,

            rect.left

        )

    ) + "px";

    const hasSpaceBelow =

        rect.bottom + menu.offsetHeight + 10 <
        window.innerHeight;

    menu.style.top = Math.max(

        10,

        hasSpaceBelow

            ? rect.bottom + 7

            : rect.top - menu.offsetHeight - 7

    ) + "px";

    (
        menu.querySelector(".chosen") ||
        menu.firstElementChild
    )?.focus({ preventScroll: true });

}


/* =========================================
   07. PREMIUM SELECT DESIGN
========================================= */

function enhanceSelect(select, label) {

    const toggle = btn("", () => {

        const rows = Array.from(select.options)

            .filter(option => option.value)

            .map(option => [

                option.value,

                option.text,

                option.selected

            ]);

        popup(toggle, rows, value => {

            select.value = value;

            select.dispatchEvent(

                new Event("change", {
                    bubbles: true
                })

            );

            toggle.focus();

        });

    }, "nm35select");

    function sync() {

        toggle.textContent =

            select.selectedOptions[0]?.text || label;

        toggle.disabled =

            select.disabled ||

            !Array.from(select.options)
                .some(option => option.value);

        toggle.classList.toggle(

            "chosen",

            Boolean(select.value)

        );

        toggle.setAttribute(

            "aria-label",

            label + " · " + toggle.textContent

        );

    }

    select.classList.add("nm35native");

    select.after(toggle);

    sync();

    select.addEventListener("change", sync);

    const observer = new MutationObserver(sync);

    observer.observe(select, {

        childList: true,

        attributes: true,

        attributeFilter: ["disabled"]

    });

    return () => {

        observer.disconnect();

        select.removeEventListener("change", sync);

        toggle.remove();

        select.classList.remove("nm35native");

    };

}


/* =========================================
   08. SUBJECT AND UNIT HEADER
========================================= */

function getAcademicCaption(subject, unit) {

    const subjectName = subject.value

        ? subject.selectedOptions[0].text

            .split(" · ")[0]

            .replace(/ \([^()]+\)$/, "")

        : "";

    const unitName = unit.value

        ? unit.selectedOptions[0].text

        : "";

    return [

        subjectName,

        unitName

    ].filter(Boolean).join(" — ");

}


/* =========================================
   09. LIGHT AND DARK PAPER
========================================= */

function themeButton(root) {

    return btn("☀ / ☾ Paper", () => {

        const isDark =

            getComputedStyle(root)

                .getPropertyValue("--surface")

                .trim() === "#191d32";

        root.classList.toggle("night", !isDark);

        root.classList.toggle("day", isDark);

        root.querySelectorAll(".paperToggle")

            .forEach(button => {

                button.classList.toggle("on", !isDark);

            });

    }, "paperToggle");

}


/* =========================================
   10. CREATE DOCUMENT PAGE
========================================= */

function createPage(title, access, number) {

    const page = el("article", "sheet");

    const subjectLine = el("div", "subline");

    const header = el("div", "mast");

    header.append(

        el("span", "", "NOTESMATE"),

        el("span", "logo", "N."),

        el("span", "badge")

    );

    const content = el("div", "body");

    page.append(

        subjectLine,

        header,

        el("div", "title"),

        content,

        el("div", "foot", "NotesMate · " + number)

    );

    updateHeader(page, title, access);

    return page;

}

function updateHeader(page, title, access) {

    page.querySelector(".title").textContent =

        title || "Untitled";

    const badge = page.querySelector(".badge");

    const premium = access === "premium";

    badge.classList.toggle("paid", premium);

    badge.textContent = premium

        ? "✦ Premium Content"

        : "Free Content";

}


/* =========================================
   11. STICKER CREATION
========================================= */

function createSticker(index, size = 18) {

    const sticker = el(

        "span",

        "stamp",

        STICKERS[index]

    );

    const colors =

        STICKER_COLORS[index % STICKER_COLORS.length];

    sticker.dataset.stamp = String(index);

    sticker.contentEditable = "false";

    Object.assign(sticker.style, {

        background: colors[0],

        color: colors[1],

        fontSize: size + "px"

    });

    return sticker;

}


/* =========================================
   12. OBJECT POSITION AND CROP
========================================= */

function setPosition(object, x, y) {

    x = Math.max(0, Math.min(100, Number(x) || 0));

    y = Math.max(0, Math.min(100, Number(y) || 0));

    object.dataset.x = String(x);

    object.dataset.y = String(y);

    object.style.left = x + "%";

    object.style.top = y + "%";

    object.style.transform =

        `translate(-${x}%, -${y}%)`;

}

function applyCrop(object, values) {

    const edges = values.map(value =>

        Math.min(

            49,

            Math.max(0, parseInt(value) || 0)

        )

    );

    if (edges.length !== 4) return;

    object.dataset.edges = edges.join(",");

    object.style.clipPath =

        "inset(" +

        edges.map(value => value + "%").join(" ") +

        ")";

}

function restoreGeometry(source, target) {

    if (source.dataset.x !== undefined) {

        setPosition(

            target,

            source.dataset.x,

            source.dataset.y

        );

    }

    if (source.dataset.edges) {

        applyCrop(

            target,

            source.dataset.edges.split(",")

        );

    }

    return target;

}


/* =========================================
   13. SAFE CONTENT PROCESSING
========================================= */

function cleanContent(source) {

    const fragment = document.createDocumentFragment();

    function copyNode(node, parent, depth) {

        if (depth > 80) {

            throw new Error(

                "Too many nested styles. Paste as plain text."

            );

        }

        if (node.nodeType === 3) {

            parent.append(

                document.createTextNode(node.data)

            );

            return;

        }

        if (node.nodeType !== 1) return;

        const tag = node.localName;

        if (tag === "img") {

            const src = node.getAttribute("src") || "";

            const validImage =

                /^data:image\/(webp|png|jpeg);base64,[A-Za-z0-9+/]+=*$/;

            if (!validImage.test(src)) return;

            const image = el("img");

            image.alt = "Academic Diagram";

            image.src = src;

            image.style.width =

                Math.min(

                    100,

                    Math.max(

                        10,

                        parseInt(node.style.width) || 75

                    )

                ) + "%";

            parent.append(

                restoreGeometry(node, image)

            );

            return;

        }

        if (node.hasAttribute("data-stamp")) {

            const index = Number(node.dataset.stamp);

            if (

                Number.isInteger(index) &&

                STICKERS[index]

            ) {

                const sticker = createSticker(

                    index,

                    Math.max(

                        12,

                        Math.min(

                            96,

                            parseInt(node.style.fontSize) || 18

                        )

                    )

                );

                parent.append(

                    restoreGeometry(node, sticker)

                );

            }

            return;

        }

        const allowedTags = [

            "b", "i", "u", "s",

            "strong", "em",

            "h2", "p", "br",

            "div", "ol", "ul",

            "li", "span", "font"

        ];

        const safeTag = allowedTags.includes(tag)

            ? tag

            : "span";

        const element = el(safeTag);

        const fontName = (

            node.getAttribute("face") ||

            node.style.fontFamily ||

            ""

        ).replace(/["']/g, "");

        if (ALLOWED_FONTS.includes(fontName)) {

            element.style.fontFamily = fontName;

        }

        if (

            node.style.fontWeight === "bold" ||

            node.style.fontWeight === "700"

        ) {

            element.style.fontWeight = "bold";

        }

        if (node.style.fontStyle === "italic") {

            element.style.fontStyle = "italic";

        }

        if (

            node.style.textDecoration.includes("underline")

        ) {

            element.style.textDecoration = "underline";

        }

        if (

            /^rgb\(\d+, \d+, \d+\)$/.test(

                node.style.backgroundColor

            )

        ) {

            element.style.backgroundColor =

                node.style.backgroundColor;

        }

        for (const child of node.childNodes) {

            copyNode(child, element, depth + 1);

        }

        parent.append(element);

    }

    for (const node of source.childNodes) {

        copyNode(node, fragment, 0);

    }

    return fragment;

}


/* =========================================
   14. ENCODE AND DECODE PAGES
========================================= */

function encodePage(page) {

    const box = el("div");

    box.append(

        cleanContent(page.querySelector(".body"))

    );

    if (

        !box.textContent.trim() &&

        !box.querySelector("img")

    ) {

        throw new Error(

            "Please fill every page before publishing."

        );

    }

    return new TextEncoder().encode(box.innerHTML);

}

function decodePage(data) {

    const template = document.createElement("template");

    template.innerHTML =

        new TextDecoder().decode(data);

    return cleanContent(template.content);

}

function contentCollection(database, unitId, category) {

    return collection(

        database,

        "units",

        unitId,

        "nmBooks",

        category,

        "items"

    );

}


/* =========================================
   15. MAIN ADMIN SMART EDITOR
========================================= */

export async function mountSmartEditor(

    container,

    onBack,

    context

) {

    const root = el("div", "nmbook");

    const settings = el("div", "settings");

    const toolbar = el("div", "tools");

    const media = el("div", "tools edit-media");

    const floating = el("div", "tools nm35floating");

    const pageStack = el("div");

    const bottom = el("div", "tools");

    const message = el(

        "div",

        "notice",

        "Loading academic records…"

    );

    const pager = el("div", "tools nm35pages");

    media.hidden = true;

    floating.hidden = true;

    message.setAttribute("role", "status");

    const subject = el("select");

    const unit = el("select");

    const title = el("input");

    const access = el("select");

    title.placeholder = "Enter content title";

    title.maxLength = 160;

    options(subject, "Select subject", []);

    options(unit, "Select unit", []);

    access.add(

        new Option("Free Content", "free")

    );

    access.add(

        new Option("Premium Content", "premium")

    );

    settings.append(subject, unit, title, access);

    root.append(

        settings,

        toolbar,

        media,

        floating,

        message,

        pager,

        pageStack,

        bottom

    );

    container.append(root);

    let activeEditor = null;

    let savedRange = null;

    let picked = null;

    let preview = false;

    let busy = false;

    let processing = false;

    let published = false;

    let admin = null;

    let version = 0;

    let currentPage = 0;

    let selectedFont = FONTS[0];

    let selectedColor = "Clear";

    const getPages = () =>

        Array.from(pageStack.children);

    function showMessage(text) {

        message.textContent = text;

        if (busy) {

            message.scrollIntoView({

                block: "center"

            });

        }

    }


    /* =====================================
       16. PAGE HEADER LIVE UPDATE
    ===================================== */

    function refreshHeaders() {

        getPages().forEach((page, index) => {

            updateHeader(

                page,

                title.value,

                access.value

            );

            page.querySelector(".subline").textContent =

                getAcademicCaption(subject, unit);

            page.querySelector(".foot").textContent =

                "NotesMate · " +

                (index + 1) +

                " / " +

                getPages().length;

        });

    }

    title.addEventListener("input", refreshHeaders);

    access.addEventListener("change", refreshHeaders);


    /* =====================================
       17. CANCEL UPLOAD CONFIRMATION
    ===================================== */

    function confirmLeave(callback) {

        if (busy) {

            showMessage(

                "Please wait for publishing to finish."

            );

            return;

        }

        if (published) {

            callback();

            return;

        }

        const dialog = el("dialog", "nm35confirm");

        const row = el("div");

        function closeDialog() {

            dialog.close();

            dialog.remove();

        }

        dialog.append(

            el("h3", "", "Cancel this upload?"),

            el(

                "p",

                "",

                "Leaving this page will discard all unpublished notes, diagrams and pages."

            ),

            row

        );

        row.append(

            btn("Keep Editing", closeDialog),

            btn("Discard & Leave", () => {

                closeDialog();

                callback();

            })

        );

        dialog.addEventListener("cancel", closeDialog);

        root.append(dialog);

        dialog.showModal();

    }

    const lifecycle = new AbortController();

    let bypassNavigation = false;

    window.addEventListener("click", event => {

        const link = event.target.closest?.(

            "[data-admin-page], [data-admin-target]"

        );

        if (

            !root.isConnected ||

            !link ||

            published ||

            bypassNavigation

        ) return;

        event.preventDefault();

        event.stopImmediatePropagation();

        confirmLeave(() => {

            bypassNavigation = true;

            try {

                link.click();

            } finally {

                bypassNavigation = false;

            }

        });

    }, {

        capture: true,

        signal: lifecycle.signal

    });

    window.addEventListener("beforeunload", event => {

        if (!published && root.isConnected) {

            event.preventDefault();

            event.returnValue = "";

        }

    }, {

        signal: lifecycle.signal

    });


    /* =====================================
       18. CUSTOM SELECT CONNECTION
    ===================================== */

    const cleanupSelects = [

        enhanceSelect(subject, "Subject"),

        enhanceSelect(unit, "Unit"),

        enhanceSelect(access, "Access")

    ];

    const cleanupObserver = new MutationObserver(() => {

        if (!root.isConnected) {

            lifecycle.abort();

            cleanupObserver.disconnect();

            cleanupSelects.forEach(cleanup => cleanup());

            document.querySelectorAll(".nm35pop")

                .forEach(menu => menu.remove());

        }

    });

    cleanupObserver.observe(document.body, {

        childList: true,

        subtree: true

    });


    /* =====================================
       19. TEXT SELECTION MANAGEMENT
    ===================================== */

    function rememberSelection(editor) {

        const selection = window.getSelection();

        if (

            selection &&

            selection.rangeCount &&

            editor.contains(selection.anchorNode) &&

            editor.contains(selection.focusNode)

        ) {

            activeEditor = editor;

            savedRange =

                selection.getRangeAt(0).cloneRange();

        }

    }

    function restoreSelection() {

        if (!activeEditor) return;

        activeEditor.focus({

            preventScroll: true

        });

        if (

            !savedRange ||

            !activeEditor.contains(

                savedRange.commonAncestorContainer

            )

        ) {

            savedRange = document.createRange();

            savedRange.selectNodeContents(activeEditor);

            savedRange.collapse(false);

        }

        const selection = window.getSelection();

        selection.removeAllRanges();

        selection.addRange(savedRange);

    }

    function command(name, value = null) {

        if (

            preview ||

            busy ||

            published ||

            !activeEditor

        ) return;

        restoreSelection();

        document.execCommand(name, false, value);

        rememberSelection(activeEditor);

        syncFormatting();

        if (

            name === "fontName" ||

            name === "hiliteColor"

        ) {

            floating.hidden = true;

        }

    }


    /* =====================================
       20. SELECTED FORMATTING COLOURS
    ===================================== */

    const formatButtons = [];

    const fontButtons = [];

    const highlightButtons = [];

    function syncFormatting() {

        if (!activeEditor) return;

        const selection = window.getSelection();

        const inside =

            selection.rangeCount &&

            activeEditor.contains(selection.anchorNode);

        if (inside) {

            const fontName = String(

                document.queryCommandValue("fontName")

            )

                .split(",")[0]

                .replace(/["']/g, "")

                .trim();

            selectedFont = ALLOWED_FONTS.includes(fontName)

                ? fontName

                : FONTS[0];

            let node = selection.anchorNode;

            if (node.nodeType === 3) {

                node = node.parentElement;

            }

            let background = "";

            while (node && node !== activeEditor) {

                if (node.style?.backgroundColor) {

                    background = node.style.backgroundColor;

                    break;

                }

                node = node.parentElement;

            }

            const probe = el("span");

            selectedColor = Object.keys(COLORS)

                .find(name => {

                    probe.style.backgroundColor = COLORS[name];

                    return (

                        probe.style.backgroundColor === background

                    );

                }) || "Clear";

        }

        fontButtons.forEach(button => {

            button.textContent = selectedFont + " ▾";

            button.style.fontFamily =

                '"' + selectedFont + '", sans-serif';

            button.classList.toggle(

                "on",

                selectedFont !== FONTS[0]

            );

        });

        highlightButtons.forEach(button => {

            button.textContent =

                selectedColor === "Clear"

                    ? "Highlight ▾"

                    : selectedColor + " ▾";

            button.style.setProperty(

                "--swatch",

                COLORS[selectedColor]

            );

            button.classList.toggle(

                "on",

                selectedColor !== "Clear"

            );

        });

        formatButtons.forEach(([button, cmd, value]) => {

            const enabled = inside && (

                value

                    ? String(

                        document.queryCommandValue(cmd)

                    ).toLowerCase() === value

                    : document.queryCommandState(cmd)

            );

            button.classList.toggle(

                "on",

                Boolean(enabled)

            );

            button.setAttribute(

                "aria-pressed",

                String(Boolean(enabled))

            );

        });

    }


    /* =====================================
       21. FONT AND FORMATTING TOOLBAR
    ===================================== */

    function createFormattingButtons(row) {

        const fontButton = btn(

            "Inter ▾",

            () => {

                popup(

                    fontButton,

                    FONTS.map(font => [

                        font,

                        font,

                        font === selectedFont,

                        {

                            fontFamily:

                                '"' + font + '", sans-serif'

                        }

                    ]),

                    font => {

                        command("fontName", font);

                        selectedFont = font;

                        fontButtons.forEach(button => {

                            button.textContent = font + " ▾";

                            button.style.fontFamily = font;

                            button.classList.add("on");

                        });

                    }

                );

            },

            "fontChoice"

        );

        const highlightButton = btn(

            "Highlight ▾",

            () => {

                popup(

                    highlightButton,

                    Object.entries(COLORS)

                        .map(([name, color]) => [

                            name,

                            name,

                            selectedColor === name,

                            {

                                background:

                                    name === "Clear"

                                        ? "#ffffff"

                                        : color,

                                color: "#171728"

                            }

                        ]),

                    name => {

                        command(

                            "hiliteColor",

                            COLORS[name]

                        );

                        selectedColor = name;

                        highlightButtons.forEach(button => {

                            button.textContent =

                                name === "Clear"

                                    ? "Highlight ▾"

                                    : name + " ▾";

                            button.style.setProperty(

                                "--swatch",

                                COLORS[name]

                            );

                            button.classList.toggle(

                                "on",

                                name !== "Clear"

                            );

                        });

                    },

                    "swatches"

                );

            },

            "markChoice"

        );

        fontButtons.push(fontButton);

        highlightButtons.push(highlightButton);

        row.append(fontButton, highlightButton);

        const formatting = [

            ["B", "bold"],

            ["I", "italic"],

            ["U", "underline"],

            ["• List", "insertUnorderedList"],

            ["1. List", "insertOrderedList"],

            ["Heading", "formatBlock", "h2"],

            ["Normal", "formatBlock", "p"]

        ];

        formatting.forEach(([name, cmd, value]) => {

            const button = btn(name, () => {

                command(cmd, value);

            });

            if (cmd === "bold") {

                button.style.fontWeight = "900";

            }

            if (cmd === "italic") {

                button.style.fontStyle = "italic";

            }

            if (cmd === "underline") {

                button.style.textDecoration = "underline";

            }

            formatButtons.push([button, cmd, value]);

            row.append(button);

        });

        row.addEventListener("mousedown", event => {

            if (event.target.closest("button")) {

                event.preventDefault();

            }

        });

    }

    createFormattingButtons(toolbar);

    createFormattingButtons(floating);


    /* =====================================
       22. FLOATING TOOLBAR POSITION
    ===================================== */

    function floatAbove(panel, rect) {

        const base = root.getBoundingClientRect();

        panel.hidden = false;

        panel.style.left = Math.max(

            0,

            Math.min(

                base.width - panel.offsetWidth,

                rect.left - base.left +

                (rect.width - panel.offsetWidth) / 2

            )

        ) + "px";

        panel.style.top = Math.max(

            0,

            rect.top - base.top -

            panel.offsetHeight - 10

        ) + "px";

    }

    document.addEventListener("selectionchange", () => {

        if (

            !root.isConnected ||

            preview ||

            busy ||

            published ||

            !activeEditor ||

            document.querySelector(".nm35pop:popover-open")

        ) return;

        const selection = window.getSelection();

        if (

            !selection.rangeCount ||

            !activeEditor.contains(selection.anchorNode) ||

            !activeEditor.contains(selection.focusNode)

        ) {

            if (

                !document.activeElement?.closest(

                    ".nm35pop, .nm35floating"

                )

            ) {

                floating.hidden = true;

            }

            return;

        }

        rememberSelection(activeEditor);

        syncFormatting();

        if (selection.isCollapsed || picked) {

            floating.hidden = true;

        } else {

            floatAbove(

                floating,

                savedRange.getBoundingClientRect()

            );

        }

    }, {

        signal: lifecycle.signal

    });


    /* =====================================
       23. IMAGE AND STICKER INSERTION
    ===================================== */

    function insertObject(node) {

        if (

            preview ||

            busy ||

            published ||

            !activeEditor

        ) return;

        restoreSelection();

        savedRange.deleteContents();

        savedRange.insertNode(node);

        savedRange.setStartAfter(node);

        savedRange.collapse(true);

        const spacer = document.createTextNode(" ");

        savedRange.insertNode(spacer);

        savedRange.setStartAfter(spacer);

        savedRange.collapse(true);

        restoreSelection();

        selectObject(node);

    }

    function clearSelection() {

        picked?.classList.remove("picked");

        picked = null;

        media.hidden = true;

        media.replaceChildren();

    }

    function slider(label, min, max, value, onChange) {

        const wrapper = el("label", "", label);

        const range = el("input");

        const output = el("span", "", String(value));

        range.type = "range";

        range.min = min;

        range.max = max;

        range.value = value;

        range.addEventListener("input", () => {

            output.textContent = range.value;

            onChange(Number(range.value));

        });

        wrapper.append(range, output);

        media.append(wrapper);

    }


    /* =====================================
       24. OBJECT EDIT / CROP / TRIM
    ===================================== */

    function selectObject(target) {

        if (preview || published || busy) return;

        clearSelection();

        floating.hidden = true;

        picked = target;

        target.classList.add("picked");

        const isImage = target.tagName === "IMG";

        function reposition() {

            if (picked === target) {

                floatAbove(

                    media,

                    target.getBoundingClientRect()

                );

            }

        }

        function renderTools(mode) {

            media.replaceChildren();

            const edit = btn(

                "Edit",

                () => renderTools("edit")

            );

            const crop = btn(

                "Crop",

                () => renderTools("crop")

            );

            const trim = btn(

                "Trim",

                () => renderTools("trim")

            );

            const remove = btn(

                "Delete",

                () => {

                    target.remove();

                    savedRange = null;

                    clearSelection();

                },

                "danger"

            );

            media.append(

                edit,

                crop,

                trim,

                remove,

                btn("Done", clearSelection)

            );

            const selectedButton = {

                edit,

                crop,

                trim

            };

            selectedButton[mode]?.classList.add("on");

            if (mode === "edit") {

                slider(

                    isImage ? "Width %" : "Size px",

                    isImage ? 10 : 12,

                    isImage ? 100 : 96,

                    parseInt(

                        isImage

                            ? target.style.width

                            : target.style.fontSize

                    ) || 20,

                    value => {

                        if (isImage) {

                            target.style.width = value + "%";

                        } else {

                            target.style.fontSize = value + "px";

                        }

                        reposition();

                    }

                );

                media.append(

                    btn("Centre", () => {

                        setPosition(target, 50, 50);

                        reposition();

                    })

                );

                if (!isImage) {

                    media.append(

                        btn("Change Sticker", event => {

                            popup(

                                event.currentTarget,

                                STICKERS.map((text, index) => [

                                    index,

                                    text,

                                    index === Number(

                                        target.dataset.stamp

                                    )

                                ]),

                                index => {

                                    target.textContent =

                                        STICKERS[index];

                                    target.dataset.stamp =

                                        String(index);

                                    const colors =

                                        STICKER_COLORS[

                                        index %

                                        STICKER_COLORS.length

                                        ];

                                    target.style.background =

                                        colors[0];

                                    target.style.color =

                                        colors[1];

                                    reposition();

                                }

                            );

                        })

                    );

                }

            }

            if (mode === "crop" || mode === "trim") {

                const edges = (

                    target.dataset.edges ||

                    "0,0,0,0"

                ).split(",").map(Number);

                if (mode === "crop") {

                    [

                        "Top",

                        "Right",

                        "Bottom",

                        "Left"

                    ].forEach((name, index) => {

                        slider(

                            name + " %",

                            0,

                            49,

                            edges[index],

                            value => {

                                edges[index] = value;

                                applyCrop(target, edges);

                            }

                        );

                    });

                } else {

                    slider(

                        "All Edges %",

                        0,

                        45,

                        edges[0],

                        value => {

                            applyCrop(

                                target,

                                [value, value, value, value]

                            );

                        }

                    );

                }

                media.append(

                    btn("Reset", () => {

                        applyCrop(target, [0, 0, 0, 0]);

                        renderTools(mode);

                    })

                );

            }

            reposition();

        }

        renderTools("edit");

        if (isImage && !target.complete) {

            target.onload = reposition;

        }

    }


    /* =====================================
       25. DRAG AND MOVE OBJECTS
    ===================================== */

    function enableDragging(editor) {

        editor.addEventListener("pointerdown", event => {

            const target = event.target.closest(

                "img, .stamp"

            );

            if (

                !target ||

                event.button !== 0 ||

                preview ||

                busy ||

                published

            ) return;

            event.preventDefault();

            activeEditor = editor;

            const editorRect =

                editor.getBoundingClientRect();

            const objectRect =

                target.getBoundingClientRect();

            const offsetX =

                event.clientX - objectRect.left;

            const offsetY =

                event.clientY - objectRect.top;

            let moved = false;

            target.setPointerCapture(event.pointerId);

            target.onpointermove = moveEvent => {

                if (

                    !moved &&

                    Math.hypot(

                        moveEvent.clientX - event.clientX,

                        moveEvent.clientY - event.clientY

                    ) < 4

                ) return;

                if (!moved) {

                    clearSelection();

                    moved = true;

                    target.classList.add("picked");

                    if (target.parentElement !== editor) {

                        editor.append(target);

                        target.setPointerCapture(

                            event.pointerId

                        );

                    }

                }

                const x =

                    100 *

                    (

                        moveEvent.clientX -

                        editorRect.left -

                        offsetX

                    ) /

                    Math.max(

                        1,

                        editorRect.width - objectRect.width

                    );

                const y =

                    100 *

                    (

                        moveEvent.clientY -

                        editorRect.top -

                        offsetY

                    ) /

                    Math.max(

                        1,

                        editorRect.height - objectRect.height

                    );

                setPosition(target, x, y);

            };

            target.onlostpointercapture = () => {

                target.onpointermove = null;

                target.onlostpointercapture = null;

                selectObject(target);

            };

        });

    }

    document.addEventListener("pointerdown", event => {

        if (

            !media.contains(event.target) &&

            !event.target.closest(

                "img, .stamp, .nm35pop"

            ) &&

            picked

        ) {

            clearSelection();

        }

        if (

            !event.target.closest(

                ".nm35floating, .nm35pop, .body"

            )

        ) {

            floating.hidden = true;

        }

    }, {

        capture: true,

        signal: lifecycle.signal

    });


    /* =====================================
       26. PAGE NAVIGATION
    ===================================== */

    const counter = el("strong");

    const previous = btn(

        "← Previous",

        () => showPage(currentPage - 1)

    );

    const next = btn(

        "Next →",

        () => showPage(currentPage + 1)

    );

    const add = btn(

        "+ Add Page",

        () => {

            if (

                !processing &&

                getPages().length < 100

            ) {

                addPage();

            }

        },

        "primary"

    );

    const removePage = btn("Delete Page", () => {

        if (

            processing ||

            getPages().length < 2

        ) return;

        if (!confirm("Delete this page?")) return;

        getPages()[currentPage].remove();

        showPage(

            Math.min(

                currentPage,

                getPages().length - 1

            )

        );

    });

    pager.append(

        previous,

        counter,

        next,

        add,

        removePage,

        themeButton(root)

    );

    function showPage(index, scroll = true) {

        if (

            processing ||

            busy ||

            !getPages()[index]

        ) return;

        clearSelection();

        floating.hidden = true;

        currentPage = index;

        getPages().forEach((page, pageIndex) => {

            page.hidden = pageIndex !== index;

        });

        activeEditor =

            getPages()[index].querySelector(".body");

        savedRange = null;

        previous.disabled = index === 0;

        next.disabled = index === getPages().length - 1;

        removePage.disabled = getPages().length < 2;

        add.disabled = getPages().length >= 100;

        counter.textContent =

            "Page " +

            (index + 1) +

            " / " +

            getPages().length;

        refreshHeaders();

        if (scroll) {

            pager.scrollIntoView({

                block: "center"

            });

            if (!preview && !published) {

                activeEditor.focus({

                    preventScroll: true

                });

            }

        }

        syncFormatting();

    }


    /* =====================================
       27. ADD NEW PAGE
    ===================================== */

    function addPage(scroll = true) {

        clearSelection();

        const page = createPage(

            title.value,

            access.value,

            getPages().length + 1

        );

        const editor = page.querySelector(".body");

        editor.contentEditable = "true";

        editor.setAttribute("role", "textbox");

        editor.setAttribute(

            "aria-label",

            "Page " + (getPages().length + 1)

        );

        editor.addEventListener("focus", () => {

            if (activeEditor !== editor) {

                activeEditor = editor;

                savedRange = null;

            }

        });

        editor.addEventListener("paste", event => {

            event.preventDefault();

            rememberSelection(editor);

            command(

                "insertText",

                event.clipboardData.getData("text/plain")

            );

        });

        editor.addEventListener("drop", event => {

            event.preventDefault();

        });

        editor.addEventListener("dragstart", event => {

            event.preventDefault();

        });

        [

            "input",

            "keyup",

            "mouseup",

            "touchend",

            "blur"

        ].forEach(type => {

            editor.addEventListener(type, () => {

                rememberSelection(editor);

            });

        });

        enableDragging(editor);

        pageStack.append(page);

        showPage(getPages().length - 1, scroll);

    }


    /* =====================================
       28. STICKER BUTTON
    ===================================== */

    const stickerButton = btn("Stickers ▾", () => {

        popup(

            stickerButton,

            STICKERS.map((text, index) => [

                index,

                text,

                false,

                {

                    background:

                        STICKER_COLORS[

                        index % STICKER_COLORS.length

                        ][0],

                    color:

                        STICKER_COLORS[

                        index % STICKER_COLORS.length

                        ][1]

                }

            ]),

            index => {

                insertObject(

                    createSticker(index, 18)

                );

            }

        );

    });


    /* =====================================
       29. DIAGRAM IMAGE UPLOAD
    ===================================== */

    const imageInput = el("input");

    imageInput.type = "file";

    imageInput.accept =

        "image/png,image/jpeg,image/webp";

    imageInput.hidden = true;

    imageInput.addEventListener("change", async () => {

        const file = imageInput.files[0];

        imageInput.value = "";

        if (

            !file ||

            processing ||

            busy ||

            published

        ) return;

        processing = true;

        try {

            if (

                !imageInput.accept

                    .split(",")

                    .includes(file.type)

            ) {

                throw new Error(

                    "Only PNG, JPEG and WEBP images are allowed."

                );

            }

            if (file.size > 5000000) {

                throw new Error(

                    "Maximum diagram size is 5 MB."

                );

            }

            const bytes = new Uint8Array(

                await file.slice(0, 12).arrayBuffer()

            );

            const signature =

                String.fromCharCode(...bytes);

            const valid =

                signature.startsWith("\x89PNG\r\n\x1a\n") ||

                signature.startsWith("\xff\xd8\xff") ||

                (

                    signature.startsWith("RIFF") &&

                    signature.slice(8) === "WEBP"

                );

            if (!valid) {

                throw new Error("Invalid image format.");

            }

            const bitmap = await createImageBitmap(file);

            const scale = Math.min(

                1,

                1800 / Math.max(

                    bitmap.width,

                    bitmap.height

                )

            );

            const canvas = el("canvas");

            canvas.width = Math.max(

                1,

                Math.round(bitmap.width * scale)

            );

            canvas.height = Math.max(

                1,

                Math.round(bitmap.height * scale)

            );

            canvas.getContext("2d").drawImage(

                bitmap,

                0,

                0,

                canvas.width,

                canvas.height

            );

            bitmap.close();

            const image = el("img");

            image.src = canvas.toDataURL(

                "image/webp",

                0.9

            );

            image.alt = "Academic Diagram";

            image.style.width = "75%";

            if (root.isConnected) {

                insertObject(image);

                showMessage(

                    "Diagram added. Drag to move or select to edit."

                );

            }

        } catch (error) {

            showMessage(errorMessage(error));

        } finally {

            processing = false;

        }

    });

    toolbar.append(

        btn("↶ Undo", () => command("undo")),

        btn("↷ Redo", () => command("redo")),

        stickerButton,

        imageInput,

        btn("+ Diagram", () => imageInput.click())

    );


    /* =====================================
       30. STUDENT VIEW
    ===================================== */

    const review = btn("Student View", () => {

        if (processing || busy) return;

        clearSelection();

        floating.hidden = true;

        preview = !preview;

        settings.hidden = preview;

        toolbar.hidden = preview;

        add.hidden = preview;

        removePage.hidden = preview;

        getPages().forEach(page => {

            page.querySelector(".body").contentEditable =

                String(!preview);

        });

        review.textContent = preview

            ? "Back to Editing"

            : "Student View";

        review.classList.toggle("on", preview);

        pager.scrollIntoView({

            block: "center"

        });

    });


    /* =====================================
       31. FIREBASE PUBLISHING SYSTEM
    ===================================== */

    const publish = btn(

        "Publish to Portal",

        async () => {

            if (

                busy ||

                processing ||

                !admin ||

                published

            ) return;

            if (

                !subject.value ||

                !unit.value ||

                !title.value.trim()

            ) {

                showMessage(

                    "Select subject, unit and enter a title."

                );

                message.scrollIntoView({

                    block: "center"

                });

                return;

            }

            if (navigator.onLine === false) {

                showMessage(

                    "Please reconnect to the internet."

                );

                return;

            }

            const approved = confirm(

                "Publish this content to the student portal? " +

                "Both Free and Premium content are currently readable."

            );

            if (!approved) return;

            busy = true;

            clearSelection();

            floating.hidden = true;

            root.inert = true;

            try {

                showMessage("Checking your content…");

                const data = getPages().map(encodePage);

                const reference = doc(

                    contentCollection(

                        admin.db,

                        unit.value,

                        context.category

                    )

                );

                const batch = writeBatch(admin.db);

                const counts = [];

                let total = 0;

                let part = 0;

                for (const bytes of data) {

                    total += bytes.length;

                    if (

                        total > 6000000 ||

                        data.length > 100

                    ) {

                        throw new Error(

                            "Maximum 6 MB encoded content and 100 pages per publication. Split this content into smaller lessons."

                        );

                    }

                    counts.push(

                        Math.ceil(bytes.length / 600000)

                    );

                    for (

                        let i = 0;

                        i < bytes.length;

                        i += 600000

                    ) {

                        const partReference = doc(

                            reference,

                            "parts",

                            String(part++)

                        );

                        batch.set(partReference, {

                            body: Bytes.fromUint8Array(

                                bytes.slice(

                                    i,

                                    i + 600000

                                )

                            )

                        });

                    }

                }

                batch.set(reference, {

                    title: title.value.trim(),

                    access: access.value,

                    counts,

                    createdAt: serverTimestamp()

                });

                const owner = await verifyAdminAccess();

                if (

                    !root.isConnected ||

                    !owner.authorized ||

                    owner.role !== "owner"

                ) {

                    throw new Error(

                        "Administrator verification failed."

                    );

                }

                showMessage(

                    "Publishing " +

                    data.length +

                    " page(s)…"

                );

                await batch.commit();

                published = true;

                showMessage(

                    "✓ Successfully published — " +

                    title.value.trim() +

                    " · " +

                    data.length +

                    " page(s)"

                );

                publish.disabled = true;

                publish.textContent = "Published ✓";

                settings.hidden = true;

                toolbar.hidden = true;

                add.hidden = true;

                removePage.hidden = true;

                review.disabled = true;

                review.textContent = "Student View";

                getPages().forEach(page => {

                    page.querySelector(".body")

                        .contentEditable = "false";

                });

            } catch (error) {

                showMessage(errorMessage(error));

            } finally {

                root.inert = false;

                busy = false;

            }

        },

        "primary"

    );

    publish.disabled = true;

    bottom.append(

        btn("← Categories", () => {

            confirmLeave(onBack);

        }),

        review,

        publish

    );


    /* =====================================
       32. INITIAL PAGE
    ===================================== */

    addPage(false);
    /* =========================================
       PHASE 4.3
       EXISTING DOCUMENT EDITING
    ========================================= */

    if (context.editRecord) {

        const record = context.editRecord;

        showMessage("Loading existing content…");

        root.inert = true;

        try {

            admin = await initialiseAdminFirebase();

            const verification = await verifyAdminAccess();

            if (

                !verification.authorized ||

                verification.role !== "owner"

            ) {

                throw new Error(

                    "Administrator verification failed."

                );

            }


            /* LOAD SUBJECT */

            options(

                subject,

                "Select subject",

                [

                    [

                        record.subjectCode || "existing",

                        record.subjectName +

                        " · " +

                        record.subjectCode

                    ]

                ]

            );

            subject.selectedIndex = 1;

            subject.disabled = true;


            /* LOAD UNIT */

            options(

                unit,

                "Select unit",

                [

                    [

                        record.unitId,

                        "Unit " +

                        record.unitNumber +

                        " · " +

                        record.unitTitle

                    ]

                ]

            );

            unit.selectedIndex = 1;

            unit.disabled = true;


            /* LOAD TITLE AND ACCESS */

            title.value = record.title;

            access.value = record.access;

            access.dispatchEvent(

                new Event("change", {

                    bubbles: true

                })

            );


            /* RETRIEVE SAVED PAGES */

            const snapshot = await getDocsFromServer(

                collection(

                    record.publishedReference,

                    "parts"

                )

            );

            if (!root.isConnected) return;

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

            const restoredPages = [];

            record.counts.forEach(count => {

                if (

                    !Number.isInteger(count) ||

                    count < 1 ||

                    count > 100

                ) {

                    throw new Error(

                        "Invalid page information."

                    );

                }

                const pageParts = [];

                for (let i = 0; i < count; i++) {

                    const part = chunks.get(

                        String(partIndex++)

                    );

                    if (!part) {

                        throw new Error(

                            "Some document data is missing."

                        );

                    }

                    pageParts.push(part);

                }

                const bytes = new Uint8Array(

                    pageParts.reduce(

                        (sum, chunk) =>

                            sum + chunk.length,

                        0

                    )

                );

                let offset = 0;

                pageParts.forEach(part => {

                    bytes.set(part, offset);

                    offset += part.length;

                });

                restoredPages.push(

                    decodePage(bytes)

                );

            });


            /* REBUILD EDITABLE PAGES */

            pageStack.replaceChildren();

            restoredPages.forEach(fragment => {

                addPage(false);

                const page = pageStack.lastElementChild;

                const editor = page.querySelector(".body");

                editor.replaceChildren(fragment);

                editor.contentEditable = "true";

            });

            showPage(0, false);

            refreshHeaders();


            /* CHANGE PUBLISH BUTTON */

            publish.textContent = "✓ Save Changes";

            publish.disabled = false;

            const backButton =

                bottom.querySelector("button");

            if (backButton) {

                backButton.textContent =

                    "← Content Library";

            }

            showMessage(

                record.isUnpublished

                    ? "Editing unpublished content. Saving will keep it unpublished."

                    : "Editing published content. Save Changes will update the existing document."

            );


            /* =================================
               SAVE EXISTING DOCUMENT
            ================================= */

            publish.addEventListener(

                "click",

                async event => {

                    event.preventDefault();

                    event.stopImmediatePropagation();

                    if (

                        busy ||

                        processing ||

                        published

                    ) return;

                    if (!title.value.trim()) {

                        showMessage(

                            "Please enter a content title."

                        );

                        title.focus();

                        return;

                    }

                    if (navigator.onLine === false) {

                        showMessage(

                            "Please reconnect to the internet."

                        );

                        return;

                    }

                    const approved = confirm(

                        "Save changes to this existing document?"

                    );

                    if (!approved) return;

                    busy = true;

                    clearSelection();

                    floating.hidden = true;

                    root.inert = true;

                    try {

                        showMessage(

                            "Preparing updated document…"

                        );

                        const encodedPages =

                            getPages().map(encodePage);

                        const newParts = [];

                        const newCounts = [];

                        let totalSize = 0;

                        for (const bytes of encodedPages) {

                            totalSize += bytes.length;

                            if (

                                totalSize > 6000000 ||

                                encodedPages.length > 100

                            ) {

                                throw new Error(

                                    "Maximum 6 MB encoded content and 100 pages allowed."

                                );

                            }

                            newCounts.push(

                                Math.ceil(

                                    bytes.length / 600000

                                )

                            );

                            for (

                                let i = 0;

                                i < bytes.length;

                                i += 600000

                            ) {

                                newParts.push(

                                    Bytes.fromUint8Array(

                                        bytes.slice(

                                            i,

                                            i + 600000

                                        )

                                    )

                                );

                            }

                        }


                        /* VERIFY OWNER AGAIN */

                        const owner =

                            await verifyAdminAccess();

                        if (

                            !root.isConnected ||

                            !owner.authorized ||

                            owner.role !== "owner" ||

                            owner.uid !==

                            admin.auth.currentUser?.uid

                        ) {

                            throw new Error(

                                "Administrator session expired."

                            );

                        }

                        showMessage(

                            "Saving changes to Firebase…"

                        );


                        /* ATOMIC DOCUMENT UPDATE */

                        await runTransaction(

                            admin.db,

                            async transaction => {

                                const latest =

                                    await transaction.get(

                                        record.reference

                                    );

                                if (!latest.exists()) {

                                    throw new Error(

                                        "Content was removed or its publication status changed."

                                    );

                                }

                                const latestData =

                                    latest.data();


                                /* PREVENT OLD CONTENT OVERWRITE */

                                if (

                                    (latestData.revision || 0) !==

                                    (record.revision || 0)

                                ) {

                                    throw new Error(

                                        "This document was updated elsewhere. Reopen it before saving."

                                    );

                                }

                                const oldPartCount =

                                    latestData.counts.reduce(

                                        (sum, count) =>

                                            sum + count,

                                        0

                                    );


                                /* UPDATE DOCUMENT PARTS */

                                newParts.forEach(

                                    (part, index) => {

                                        const reference = doc(

                                            record.publishedReference,

                                            "parts",

                                            String(index)

                                        );

                                        transaction.set(

                                            reference,

                                            {

                                                body: part

                                            }

                                        );

                                    }

                                );


                                /* REMOVE UNUSED OLD PARTS */

                                for (

                                    let i = newParts.length;

                                    i < oldPartCount;

                                    i++

                                ) {

                                    transaction.delete(

                                        doc(

                                            record.publishedReference,

                                            "parts",

                                            String(i)

                                        )

                                    );

                                }


                                /* UPDATE EXISTING METADATA */

                                transaction.update(

                                    record.reference,

                                    {

                                        title: title.value.trim(),

                                        access: access.value,

                                        counts: newCounts,

                                        updatedAt: serverTimestamp(),

                                        revision:

                                            (latestData.revision || 0) + 1

                                    }

                                );

                            }

                        );


                        /* SUCCESS */

                        published = true;

                        publish.disabled = true;

                        publish.textContent =

                            "✓ Changes Saved";

                        showMessage(

                            "✓ Content updated successfully."

                        );

                        setTimeout(() => {

                            if (root.isConnected) {

                                onBack();

                            }

                        }, 1000);

                    } catch (error) {

                        console.error(

                            "[NotesMate Edit]",

                            error

                        );

                        showMessage(

                            errorMessage(error)

                        );

                    } finally {

                        busy = false;

                        root.inert = false;

                    }

                },

                {

                    capture: true

                }

            );

        } catch (error) {

            console.error(error);

            root.inert = false;

            showMessage(

                errorMessage(error)

            );

            publish.disabled = true;

        } finally {

            root.inert = false;

        }

        return;

    }

    /* =====================================
       33. FIREBASE SUBJECT AND UNIT DATA
    ===================================== */

    try {

        admin = await initialiseAdminFirebase();

        async function getAcademicRows(

            name,

            extra = []

        ) {

            const request = query(

                collection(admin.db, name),

                where(

                    "courseId",

                    "==",

                    context.courseId

                ),

                where(

                    "semester",

                    "==",

                    context.semester

                ),

                where("active", "==", true),

                ...extra

            );

            const snapshot =

                await getDocsFromServer(request);

            return snapshot.docs.map(item => ({

                ...item.data(),

                id: item.id

            }));

        }

        const subjects =

            await getAcademicRows("subjects");

        options(

            subject,

            "Select subject",

            subjects.map(item => [

                item.id,

                item.name + " · " + item.code

            ])

        );

        showMessage(

            subjects.length

                ? "Choose a subject and unit to start creating."

                : "Add an active subject under Subjects & Units."

        );

        subject.addEventListener("change", async () => {

            const token = ++version;

            publish.disabled = true;

            options(unit, "Select unit", []);

            refreshHeaders();

            if (!subject.value) return;

            try {

                const units = await getAcademicRows(

                    "units",

                    [

                        where(

                            "subjectId",

                            "==",

                            subject.value

                        )

                    ]

                );

                if (version !== token) return;

                options(

                    unit,

                    "Select unit",

                    units

                        .sort(

                            (a, b) =>

                                a.unitNumber - b.unitNumber

                        )

                        .map(item => [

                            item.id,

                            "Unit " +

                            item.unitNumber +

                            " · " +

                            item.title

                        ])

                );

                showMessage(

                    units.length

                        ? "Select text to format it or drag a diagram to move it."

                        : "Add active units under Subjects & Units."

                );

            } catch (error) {

                if (token === version) {

                    showMessage(errorMessage(error));

                }

            }

        });

        unit.addEventListener("change", () => {

            publish.disabled = !unit.value;

            refreshHeaders();

        });

    } catch (error) {

        showMessage(errorMessage(error));

    }

}


/* =========================================
   34. STUDENT SMART READER
========================================= */

/* =========================================
   34. NOTESMATE FULLSCREEN SMART READER
   VERSION 3.6
========================================= */

export function mountReader(section, view) {

    const root = el("section", "nmbook");

    const list = el("div");

    const message = el("div", "notice");

    const subject = view.querySelector(

        "#spAcademicSubject"

    );

    const unit = view.querySelector(

        "#spAcademicUnit"

    );

    root.append(message, list);

    const selectCleanup = [

        enhanceSelect(subject, "Subject"),

        enhanceSelect(unit, "Unit")

    ];

    let unsubscribe = () => { };

    let generation = 0;

    let selected = null;

    let reader = null;

    let openVersion = 0;

    let readerTrigger = null;


    /* =====================================
       35. CLOSE FULLSCREEN READER
    ===================================== */

    function closeReader(restoreFocus = true) {

        openVersion++;

        selected = null;

        const dialog = reader;

        reader = null;

        if (dialog) {

            if (dialog.open) {

                dialog.close();

            }

            dialog.remove();

        }

        if (

            restoreFocus &&

            readerTrigger?.isConnected

        ) {

            readerTrigger.focus({

                preventScroll: true

            });

        }

        readerTrigger = null;

    }


    /* =====================================
       36. RESET LIBRARY
    ===================================== */

    function reset(text) {

        generation++;

        unsubscribe();

        unsubscribe = () => { };

        closeReader(false);

        list.replaceChildren();

        message.textContent = text;

        message.hidden = !text;

    }


    /* =====================================
       37. SUBJECT AND UNIT CHANGE
    ===================================== */

    function change() {

        reset("");

        if (!subject.value || !unit.value) {

            return;

        }

        const token = generation;

        message.hidden = false;

        message.textContent =

            "Loading your study materials…";

        unsubscribe = onSnapshot(

            contentCollection(

                db,

                unit.value,

                section.id

            ),

            snapshot => {

                if (token !== generation) return;

                list.replaceChildren();

                const documents = snapshot.docs

                    .slice()

                    .sort((a, b) =>

                        (b.data().createdAt?.seconds || 0) -

                        (a.data().createdAt?.seconds || 0)

                    );

                if (

                    selected &&

                    !documents.some(

                        item => item.id === selected

                    )

                ) {

                    closeReader(false);

                }

                if (snapshot.empty) {

                    message.hidden = false;

                    message.textContent =

                        "No study materials available for this unit yet.";

                    return;

                }

                message.hidden = true;


                /* =============================
                   CONTENT CARDS
                ============================= */

                documents.forEach(item => {

                    const book = item.data();

                    const row = btn(

                        "",

                        () => openBook(

                            item,

                            book,

                            token,

                            row

                        ),

                        "libraryRow"

                    );

                    const copy = el(

                        "span",

                        "bookCopy"

                    );

                    const premium =

                        book.access === "premium";

                    const contentTitle = el(

                        "strong",

                        "",

                        book.title

                    );

                    const badge = el(

                        "small",

                        premium

                            ? "badge paid"

                            : "badge",

                        premium

                            ? "✦ Premium Content"

                            : "Free Content"

                    );

                    copy.append(

                        contentTitle,

                        badge

                    );

                    row.append(

                        el("span", "bookIcon", "N."),

                        copy,

                        el("span", "openBook", "Open →")

                    );

                    row.setAttribute(

                        "aria-label",

                        "Open " + book.title

                    );

                    list.append(row);

                });

            },

            error => {

                if (token === generation) {

                    reset(errorMessage(error));

                }

            }

        );

    }


    /* =====================================
       38. OPEN FULLSCREEN DOCUMENT
    ===================================== */

    async function openBook(

        item,

        book,

        token,

        trigger

    ) {

        closeReader(false);

        selected = item.id;

        readerTrigger = trigger;

        const version = ++openVersion;

        const dialog = el("dialog", "nmbook");

        dialog.id = "nmFullReader";

        reader = dialog;

        dialog.setAttribute(

            "aria-label",

            book.title

        );


        /* =================================
           AUTO DETECT STUDENT THEME
        ================================= */

        const workspace =

            document.getElementById("workspace");

        const lightMode =

            workspace?.dataset.spTheme === "light";

        dialog.classList.toggle(

            "day",

            lightMode

        );

        dialog.classList.toggle(

            "night",

            !lightMode

        );


        /* =================================
           READER HEADER
        ================================= */

        const header = el(

            "div",

            "nm-reader-header"

        );

        const brand = el(

            "div",

            "nm-reader-brand"

        );

        const logo = el(

            "div",

            "nm-reader-logo",

            "N."

        );

        const heading = el(

            "div",

            "nm-reader-heading"

        );

        const contentTitle = el(

            "strong",

            "",

            book.title

        );

        const academicTitle = el(

            "small",

            "",

            getAcademicCaption(subject, unit)

        );

        heading.append(

            contentTitle,

            academicTitle

        );

        brand.append(

            logo,

            heading

        );


        /* =================================
           RIGHT SIDE CLOSE BUTTON
        ================================= */

        const closeButton = btn(

            "✕",

            () => closeReader(),

            "nm-reader-close"

        );

        closeButton.title = "Close Reader";

        closeButton.setAttribute(

            "aria-label",

            "Close reader and return to library"

        );

        header.append(

            brand,

            closeButton

        );


        /* =================================
           READING PROGRESS BAR
        ================================= */

        const progress = el(

            "div",

            "nm-reader-progress"

        );

        const progressFill = el(

            "div",

            "nm-reader-progress-fill"

        );

        progress.append(progressFill);


        /* =================================
           READING AREA
        ================================= */

        const scrollArea = el(

            "div",

            "nm-reader-scroll"

        );

        scrollArea.tabIndex = 0;

        const loading = el(

            "div",

            "notice",

            "Opening your study material…"

        );

        loading.setAttribute("role", "status");

        scrollArea.append(loading);


        /* =================================
           BOTTOM READER NAVIGATION
        ================================= */

        const navigation = el(

            "div",

            "nm-reader-navigation"

        );

        navigation.hidden = true;

        const pageCounter = el(

            "strong",

            "nm-page-counter"

        );

        pageCounter.setAttribute(

            "aria-live",

            "polite"

        );

        let pages = [];

        let current = 0;

        const previous = btn(

            "← Previous",

            () => showPage(current - 1)

        );

        const next = btn(

            "Next →",

            () => showPage(current + 1)

        );

        const theme = btn(

            lightMode ? "☾" : "☀",

            () => {

                const dark =

                    dialog.classList.contains("night");

                dialog.classList.toggle(

                    "night",

                    !dark

                );

                dialog.classList.toggle(

                    "day",

                    dark

                );

                theme.textContent =

                    dark ? "☾" : "☀";

            }

        );

        theme.title = "Change reading theme";

        theme.setAttribute(

            "aria-label",

            "Switch reading theme"

        );

        navigation.append(

            previous,

            pageCounter,

            next,

            theme

        );

        dialog.append(

            header,

            progress,

            scrollArea,

            navigation

        );

        document.body.append(dialog);

        dialog.showModal();


        /* =================================
           ESCAPE KEY AND CLOSE EVENTS
        ================================= */

        dialog.addEventListener("cancel", event => {

            event.preventDefault();

            closeReader();

        });

        dialog.addEventListener("close", () => {

            if (reader === dialog) {

                closeReader();

            }

        });


        /* =================================
           KEYBOARD PAGE NAVIGATION
        ================================= */

        dialog.addEventListener("keydown", event => {

            if (!pages.length) return;

            if (event.key === "ArrowRight") {

                event.preventDefault();

                showPage(current + 1);

            }

            if (event.key === "ArrowLeft") {

                event.preventDefault();

                showPage(current - 1);

            }

        });
        /* =====================================================
           PHASE 4.4 — PROFESSIONAL DOCUMENT READER
        ===================================================== */

        const stack = el(
            "div",
            "nm44-stack"
        );

        let zoom = 1;

        let scale = 1;

        let scrollFrame = 0;


        /* =====================================================
           CURRENT PAGE AND READING PROGRESS
        ===================================================== */

        function syncReadingPosition() {

            if (
                !stack.isConnected ||
                !pages.length ||
                reader !== dialog
            ) return;

            const areaRect =
                scrollArea.getBoundingClientRect();

            const readingLine =
                areaRect.top +
                scrollArea.clientHeight * 0.35;

            let low = 0;

            let high = pages.length - 1;

            let visiblePage = 0;

            while (low <= high) {

                const middle =
                    Math.floor((low + high) / 2);

                const pageTop =
                    pages[middle]
                        .getBoundingClientRect().top;

                if (pageTop <= readingLine) {

                    visiblePage = middle;

                    low = middle + 1;

                } else {

                    high = middle - 1;

                }

            }

            const maximumScroll =

                scrollArea.scrollHeight -
                scrollArea.clientHeight;

            if (
                maximumScroll > 0 &&
                scrollArea.scrollTop >= maximumScroll - 2
            ) {

                visiblePage = pages.length - 1;

            }

            current = visiblePage;

            const counterText =

                (current + 1) +
                " / " +
                pages.length;

            if (pageCounter.textContent !== counterText) {

                pageCounter.textContent = counterText;

            }

            previous.disabled = current === 0;

            next.disabled =
                current === pages.length - 1;

            const progressValue =

                maximumScroll > 0

                    ? Math.max(
                        0,
                        Math.min(
                            100,
                            (
                                scrollArea.scrollTop /
                                maximumScroll
                            ) * 100
                        )
                    )

                    : 100;

            progressFill.style.width =
                progressValue + "%";

        }


        /* =====================================================
           AUTOMATIC PAGE SCALING
        ===================================================== */

        function fitDocument(

            value = zoom,

            focusX = scrollArea.clientWidth / 2,

            focusY = scrollArea.clientHeight / 2

        ) {

            if (
                !stack.isConnected ||
                !pages.length ||
                reader !== dialog
            ) return;

            const oldRect =
                stack.getBoundingClientRect();

            const areaRect =
                scrollArea.getBoundingClientRect();

            const originalX =

                (
                    focusX +
                    areaRect.left -
                    oldRect.left
                ) / scale;

            const originalY =

                (
                    focusY +
                    areaRect.top -
                    oldRect.top
                ) / scale;

            zoom = Math.max(
                1,
                Math.min(5, value)
            );

            const availableWidth = Math.max(
                1,
                scrollArea.clientWidth - 12
            );

            const fitScale = Math.min(
                1,
                availableWidth / 800
            );

            scale = fitScale * zoom;

            stack.style.zoom = String(scale);

            const newRect =
                stack.getBoundingClientRect();

            scrollArea.scrollLeft +=

                newRect.left -
                areaRect.left +
                originalX * scale -
                focusX;

            scrollArea.scrollTop +=

                newRect.top -
                areaRect.top +
                originalY * scale -
                focusY;

            if (zoom === 1) {

                scrollArea.scrollLeft = 0;

            }

            fitButton.textContent =

                zoom === 1

                    ? "Fit"

                    : Math.round(zoom * 100) + "%";

            zoomOut.disabled = zoom <= 1;

            zoomIn.disabled = zoom >= 5;

            syncReadingPosition();

        }


        /* =====================================================
           PAGE NAVIGATION
        ===================================================== */

        function showPage(index) {

            if (
                !pages[index] ||
                reader !== dialog ||
                !stack.isConnected
            ) return;

            const pageRect =
                pages[index].getBoundingClientRect();

            const areaRect =
                scrollArea.getBoundingClientRect();

            scrollArea.scrollTop +=

                pageRect.top -
                areaRect.top -
                8;

            scrollArea.scrollLeft = 0;

            syncReadingPosition();

        }


        /* =====================================================
           ZOOM BUTTONS
        ===================================================== */

        const zoomOut = btn(

            "−",

            () => {

                fitDocument(zoom / 1.3);

            }

        );

        const zoomIn = btn(

            "+",

            () => {

                fitDocument(zoom * 1.3);

            }

        );

        const fitButton = btn(

            "Fit",

            () => {

                fitDocument(1);

            },

            "nm44-fit"

        );

        previous.textContent = "‹";

        next.textContent = "›";

        previous.title = "Previous page";

        next.title = "Next page";

        zoomOut.title = "Zoom out";

        zoomIn.title = "Zoom in";

        fitButton.title = "Fit to screen";

        previous.setAttribute(
            "aria-label",
            "Previous page"
        );

        next.setAttribute(
            "aria-label",
            "Next page"
        );

        zoomOut.setAttribute(
            "aria-label",
            "Zoom out"
        );

        zoomIn.setAttribute(
            "aria-label",
            "Zoom in"
        );

        fitButton.setAttribute(
            "aria-label",
            "Fit document to screen"
        );

        navigation.replaceChildren(

            previous,

            pageCounter,

            next,

            zoomOut,

            fitButton,

            zoomIn,

            theme

        );


        /* =====================================================
           CONTINUOUS SCROLL TRACKING
        ===================================================== */

        scrollArea.addEventListener(

            "scroll",

            () => {

                if (scrollFrame) return;

                scrollFrame = requestAnimationFrame(() => {

                    scrollFrame = 0;

                    syncReadingPosition();

                });

            },

            { passive: true }

        );


        /* =====================================================
           AUTOMATIC DEVICE RESIZE
        ===================================================== */

        let lastReaderWidth = 0;

        const readerResizeObserver = new ResizeObserver(

            () => {

                if (
                    !stack.isConnected ||
                    reader !== dialog
                ) return;

                const width = scrollArea.clientWidth;

                if (width !== lastReaderWidth) {

                    lastReaderWidth = width;

                    fitDocument(zoom);

                } else {

                    syncReadingPosition();

                }

            }

        );

        dialog.addEventListener(

            "close",

            () => {

                readerResizeObserver.disconnect();

                if (scrollFrame) {

                    cancelAnimationFrame(scrollFrame);

                }

            },

            { once: true }

        );


        /* =====================================================
           MOBILE PINCH TO ZOOM
        ===================================================== */

        let pinchRatio = null;

        let firstTap = null;

        let tapStart = null;

        function fingerDistance(a, b) {

            return Math.hypot(

                a.clientX - b.clientX,

                a.clientY - b.clientY

            );

        }

        scrollArea.addEventListener(

            "touchstart",

            event => {

                const fingers = event.touches;

                if (fingers.length === 2) {

                    tapStart = null;

                    firstTap = null;

                    const distance =
                        fingerDistance(
                            fingers[0],
                            fingers[1]
                        );

                    pinchRatio =

                        zoom / Math.max(1, distance);

                } else if (fingers.length === 1) {

                    tapStart = fingers[0];

                }

            },

            { passive: true }

        );

        scrollArea.addEventListener(

            "touchmove",

            event => {

                const fingers = event.touches;

                if (
                    fingers.length !== 2 ||
                    pinchRatio === null
                ) return;

                if (event.cancelable) {

                    event.preventDefault();

                }

                const first = fingers[0];

                const second = fingers[1];

                const distance =
                    fingerDistance(first, second);

                const rect =
                    scrollArea.getBoundingClientRect();

                const centerX =

                    (first.clientX + second.clientX) / 2 -
                    rect.left;

                const centerY =

                    (first.clientY + second.clientY) / 2 -
                    rect.top;

                fitDocument(

                    pinchRatio * distance,

                    centerX,

                    centerY

                );

            },

            { passive: false }

        );


        /* =====================================================
           DOUBLE TAP TO ZOOM
        ===================================================== */

        scrollArea.addEventListener(

            "touchend",

            event => {

                pinchRatio = null;

                const finger =
                    event.changedTouches[0];

                if (!finger || !tapStart) return;

                if (
                    fingerDistance(
                        tapStart,
                        finger
                    ) > 10
                ) {

                    tapStart = null;

                    return;

                }

                tapStart = null;

                const now = performance.now();

                if (

                    firstTap &&

                    now - firstTap.time < 320 &&

                    fingerDistance(
                        firstTap.finger,
                        finger
                    ) < 30

                ) {

                    const rect =
                        scrollArea.getBoundingClientRect();

                    fitDocument(

                        zoom > 1 ? 1 : 2.5,

                        finger.clientX - rect.left,

                        finger.clientY - rect.top

                    );

                    firstTap = null;

                } else {

                    firstTap = {

                        time: now,

                        finger: finger

                    };

                }

            },

            { passive: true }

        );

        scrollArea.addEventListener(

            "touchcancel",

            () => {

                pinchRatio = null;

                tapStart = null;

                firstTap = null;

            },

            { passive: true }

        );


        /* =====================================================
           DESKTOP DOUBLE CLICK ZOOM
        ===================================================== */

        scrollArea.addEventListener(

            "dblclick",

            event => {

                if (
                    event.sourceCapabilities
                        ?.firesTouchEvents
                ) return;

                const rect =
                    scrollArea.getBoundingClientRect();

                fitDocument(

                    zoom > 1 ? 1 : 2,

                    event.clientX - rect.left,

                    event.clientY - rect.top

                );

            }

        );
    /* =================================
       FIREBASE CONTENT RETRIEVAL
    ================================= */

    function isCurrent() {

        return (

            reader === dialog &&

            selected === item.id &&

            token === generation &&

            version === openVersion

        );

    }

    try {

        const parts = await getDocsFromServer(

            collection(item.ref, "parts")

        );

        if (!isCurrent()) return;

        const dataMap = new Map(

            parts.docs.map(part => [

                part.id,

                part.data().body.toUint8Array()

            ])

        );

        let index = 0;

        if (

            !Array.isArray(book.counts) ||

            !book.counts.length ||

            book.counts.length > 100

        ) {

            throw new Error(

                "Invalid document structure."

            );

        }

        pages = book.counts.map(

            (count, pageIndex) => {

                if (

                    !Number.isInteger(count) ||

                    count < 1 ||

                    count > 100

                ) {

                    throw new Error(

                        "Invalid page information."

                    );

                }

                const chunks = [];

                for (

                    let n = 0;

                    n < count;

                    n++

                ) {

                    const chunk = dataMap.get(

                        String(index++)

                    );

                    if (!chunk) {

                        throw new Error(

                            "This document is incomplete."

                        );

                    }

                    chunks.push(chunk);

                }

                const bytes = new Uint8Array(

                    chunks.reduce(

                        (total, chunk) =>

                            total + chunk.length,

                        0

                    )

                );

                let position = 0;

                chunks.forEach(chunk => {

                    bytes.set(chunk, position);

                    position += chunk.length;

                });

                const page = createPage(

                    book.title,

                    book.access,

                    (pageIndex + 1) +

                    " / " +

                    book.counts.length

                );

                page.querySelector(".subline")

                    .textContent =

                    getAcademicCaption(

                        subject,

                        unit

                    );

                const body =

                    page.querySelector(".body");

                body.contentEditable = "false";

                body.append(

                    decodePage(bytes)

                );

                return page;

            }

        );

        if (!isCurrent()) return;

        /* =====================================================
PHASE 4.4 — RENDER COMPLETE DOCUMENT
===================================================== */

        stack.replaceChildren(...pages);

        scrollArea.replaceChildren(stack);

        navigation.hidden = false;

        scrollArea.scrollTop = 0;

        scrollArea.scrollLeft = 0;

        fitDocument(1, 0, 0);

        showPage(0);

        readerResizeObserver.observe(scrollArea);

        readerResizeObserver.observe(stack);


        /* Wait for document fonts */

        if (document.fonts) {

            document.fonts.ready.then(() => {

                if (
                    reader !== dialog ||
                    !stack.isConnected
                ) return;

                syncReadingPosition();

            });

        }


        /* Update reading progress after diagrams load */

        stack.querySelectorAll("img").forEach(image => {

            if (image.complete) return;

            image.addEventListener(

                "load",

                () => {

                    if (
                        reader !== dialog ||
                        !stack.isConnected
                    ) return;

                    syncReadingPosition();

                },

                { once: true }

            );

        });


        /* Final layout adjustment */

        requestAnimationFrame(() => {

            if (
                reader !== dialog ||
                !stack.isConnected
            ) return;

            fitDocument(zoom);

            syncReadingPosition();

        });

    } catch (error) {

        if (isCurrent()) {

            scrollArea.replaceChildren(

                el(

                    "div",

                    "notice",

                    errorMessage(error)

                )

            );

        }

    }

}


/* =====================================
   39. FILTER EVENTS
===================================== */

subject.addEventListener(

    "change",

    change

);

unit.addEventListener(

    "change",

    change

);

const observer = new MutationObserver(() => {

    if (!unit.value) {

        reset("");

    }

});

observer.observe(unit, {

    childList: true

});

change();


/* =====================================
   40. CLEANUP
===================================== */

return {

    root,

    stop() {

        closeReader(false);

        selectCleanup.forEach(cleanup => {

            cleanup();

        });

        observer.disconnect();

        subject.removeEventListener(

            "change",

            change

        );

        unit.removeEventListener(

            "change",

            change

        );

        reset("");

    }

};

}
/* =========================================
   PHASE 4.1
   ADMIN CONTENT PREVIEW SUPPORT
========================================= */

export {

    createPage,

    decodePage

};


/* =========================================
   END — NOTESMATE SMART READER V3.6
========================================= */