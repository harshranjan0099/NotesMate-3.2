import { mountSmartEditor } from "./smart-editor.js?v=34";
import {
    registerAdminModule,
    createIcon
} from "./admin.js";

import {
    ACADEMIC_COURSES,
    ACADEMIC_SEMESTERS
} from "./academic-config.js";


const CATEGORIES = [
    { id: "viva", name: "Viva Questions", icon: "drafts" },

    {
        id: "notes",
        name: "Digital Notes",
        icon: "drafts"
    },

    {
        id: "pyq",
        name: "PYQs",
        icon: "library"
    },

    {
        id: "mst",
        name: "MST Important Questions",
        icon: "subjects"
    },

    {
        id: "end",
        name: "End-Sem Important Questions",
        icon: "drafts"
    },

    {
        id: "practical",
        name: "Experiments of Practical File",
        icon: "courses"
    }

];

function mountContentStudio({
    container,
    signal,
    isCurrent
}) {

    let disposed = false;
    let step = 1;



    let fileCheck = 0;
    let pageGeneration = 0;
    let toastTimer = null;
    let sequence = 0;

    function freshDraft() {

        return {

            courseId: ACADEMIC_COURSES[0].id,
            semester: "1",
            category: "",
            subject: "",
            unit: "",
            title: "",
            fileName: "",
            fileSize: 0

        };

    }

    let draft = freshDraft();

    function alive() {

        return !disposed &&
            !signal.aborted &&
            isCurrent();

    }

    function make(tag, className = "", text = "") {

        const node = document.createElement(tag);

        node.className = className;

        if (text !== "") {

            node.textContent = text;

        }

        return node;

    }

    function icon(name, size = 22) {

        const node = make("span", "cu-icon");

        node.innerHTML = createIcon(name, size);

        node.setAttribute("aria-hidden", "true");

        return node;

    }

    function button(text, callback, primary = false) {

        const node = make(
            "button",
            primary ? "cu-btn cu-primary" : "cu-btn",
            text
        );

        node.type = "button";

        node.addEventListener("click", callback);

        return node;

    }

    function field(label, control) {

        const wrapper = make("label", "cu-field");

        wrapper.append(
            make("span", "cu-label", label),
            control
        );

        return wrapper;

    }

    function input(value = "", placeholder = "", max = 150) {

        const node = make("input", "cu-input");

        node.value = value;
        node.placeholder = placeholder;
        node.maxLength = max;
        node.autocomplete = "off";

        return node;

    }

    function select(options, value) {

        const node = make("select", "cu-input");

        options.forEach(([id, name]) => {

            const option = make("option", "", name);

            option.value = id;

            node.append(option);

        });

        node.value = value;

        return node;

    }

    function courseName(id) {

        return ACADEMIC_COURSES.find(
            item => item.id === id
        )?.name || id;

    }

    function categoryName(id) {

        return CATEGORIES.find(
            item => item.id === id
        )?.name || id;

    }

    function fileSize(bytes) {

        return bytes >= 1024 * 1024
            ? (bytes / 1024 / 1024).toFixed(2) + " MB"
            : (bytes / 1024).toFixed(1) + " KB";

    }

    /* WORKSPACE STRUCTURE */

    const root = make("div", "cu-root");

    const hero = make("section", "cu-hero");

    const heroCopy = make("div");

    heroCopy.append(

        make("small", "cu-label",
            "ACADEMIC PUBLISHING CENTER"),

        make("h3", "", "Content Upload Studio"),

        make("p", "",
            "One workspace. Every academic resource.")

    );

    hero.append(icon("upload", 34), heroCopy);

    const previewNotice = make(
        "div",
        "cu-preview-notice",
        "Both Free and Premium are visible to students in this course and semester."
    );

    const progress = make("div", "cu-progress");
    progress.style.gridTemplateColumns = "repeat(3,minmax(0,1fr))";

    const stage = make("section", "cu-stage");

    const toast = make("div", "cu-toast");

    toast.hidden = true;

    toast.setAttribute("role", "status");

    root.append(
        hero,
        previewNotice,
        progress,
        stage,
        toast
    );

    container.replaceChildren(root);


    /* AUTO DISMISS MESSAGE */

    function notify(message) {

        clearTimeout(toastTimer);

        toast.textContent = message;
        toast.hidden = false;

        toastTimer = setTimeout(() => {

            if (alive()) {

                toast.hidden = true;
                toast.textContent = "";

            }

        }, 3000);

    }


    /* STEP INDICATOR */

    function renderProgress() {

        progress.replaceChildren();

        [
            "Academic",
            "Category",
            "Editor & Publish"
        ].forEach((name, index) => {

            const item = make("div", "cu-step");

            if (index + 1 <= step) {

                item.classList.add("is-active");

            }

            if (index + 1 === step) {

                item.setAttribute("aria-current", "step");

            }

            item.append(

                make(
                    "span",
                    "cu-step-number",
                    index + 1 < step
                        ? "✓"
                        : String(index + 1)
                ),

                make("small", "", name)

            );

            progress.append(item);

        });

    }


    function goTo(next) {

        if (!alive()) return;

        step = next;

        pageGeneration++;
        fileCheck++;

        render();

    }


    function heading(title, description) {

        stage.append(

            make("h3", "cu-stage-title", title),

            make("p", "cu-muted", description)

        );

    }


    function actions(back, next, label = "Continue") {

        const row = make("div", "cu-actions");

        if (back) {

            row.append(button("← Back", back));

        }

        if (next) {

            row.append(button(label, next, true));

        }

        stage.append(row);

        return row;

    }


    /* STEP 1 — COURSE & SEMESTER */

    function renderAcademic() {

        heading(
            "Select Academic Workspace",
            "Choose the course and semester for your content."
        );

        const course = select(

            ACADEMIC_COURSES.map(
                item => [item.id, item.name]
            ),

            draft.courseId

        );

        const semester = select(

            ACADEMIC_SEMESTERS.map(
                item => [item, "Semester " + item]
            ),

            draft.semester

        );

        const grid = make("div", "cu-fields-grid");

        grid.append(

            field("SELECT COURSE", course),

            field("SELECT SEMESTER", semester)

        );

        stage.append(grid);

        actions(null, () => {

            if (
                draft.courseId !== course.value ||
                draft.semester !== semester.value
            ) {

                draft.subject = "";
                draft.unit = "";

            }

            draft.courseId = course.value;

            draft.semester = semester.value;

            goTo(2);

        }, "Submit & Continue →");

    }


    /* Content categories */

    function renderCategories() {

        heading(
            "Choose Content Category",
            courseName(draft.courseId) +
            " · Semester " + draft.semester
        );

        const grid = make("div", "cu-category-grid");

        CATEGORIES.forEach(category => {

            const card = make("button", "cu-category");

            card.type = "button";

            card.append(

                icon(category.icon, 30),

                make("strong", "",
                    "Create " + category.name),

                make("small", "",
                    "Subject · Unit · Smart Reader"),

                make("span", "cu-arrow", "↗")

            );

            card.addEventListener("click", () => {

                draft.category = category.id;

                goTo(3);

            });

            grid.append(card);

        });

        stage.append(grid);

        actions(() => goTo(1));

    }



    function render() {
        if (!alive()) return;
        renderProgress();
        stage.replaceChildren();
        if (step === 1) return renderAcademic();
        if (step === 2) return renderCategories();
        heading(categoryName(draft.category), courseName(draft.courseId) + " · Semester " + draft.semester);
        mountSmartEditor(stage, () => goTo(2), { ...draft });
    }
    function dispose() {
        if (disposed) return;
        disposed = true;
        clearTimeout(toastTimer);
        root.remove();
    }
    signal.addEventListener("abort", dispose, { once: true });
    render();
    return dispose;
}
registerAdminModule("upload", mountContentStudio);