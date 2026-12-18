/* =====================================================
   NOTESMATE AI — WORKSPACE V1.0
===================================================== */

"use strict";

/* ================================
   CUSTOM SVG ICONS
================================ */

const AI_ICONS = {
    notes: '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3" y="3" width="15" height="18" rx="3"/><path d="M7 8h5M7 12h3M11 18l1-4 8-8 2 2-8 8z"/></svg>',

    predictor: `
        <svg viewBox="0 0 24 24" aria-hidden="true">
            <path d="M12 3L14.4 9.6L21 12L14.4 14.4L12 21L9.6 14.4L3 12L9.6 9.6Z"/>
            <path d="M19 2V6"/>
            <path d="M17 4H21"/>
            <path d="M5 17V21"/>
            <path d="M3 19H7"/>
        </svg>
    `,

    practice: `
        <svg viewBox="0 0 24 24" aria-hidden="true">
            <rect x="4" y="4" width="16" height="18" rx="3"/>
            <rect x="8" y="2" width="8" height="4" rx="1"/>
            <path d="M8 11L10 13L14 9"/>
            <path d="M8 17H16"/>
        </svg>
    `,

    emergency: `
        <svg viewBox="0 0 24 24" aria-hidden="true">
            <path d="M13 2L4 14H11L10 22L20 9H13L13 2Z"/>
        </svg>
    `,

    pdf: `
        <svg viewBox="0 0 24 24" aria-hidden="true">
            <path d="M14 2H6A2 2 0 0 0 4 4V20A2 2 0 0 0 6 22H12"/>
            <path d="M14 2L20 8V11"/>
            <path d="M14 2V8H20"/>
            <path d="M8 12H12"/>
            <path d="M8 16H10"/>
            <path d="M15 14H20A2 2 0 0 1 22 16V19A2 2 0 0 1 20 21H17L14 23V16A2 2 0 0 1 15 14Z"/>
        </svg>
    `,

    arrow: `
        <svg viewBox="0 0 24 24" aria-hidden="true">
            <path d="M5 12H19"/>
            <path d="M12 5L19 12L12 19"/>
        </svg>
    `,

    clock: `
        <svg viewBox="0 0 24 24" aria-hidden="true">
            <circle cx="12" cy="12" r="9"/>
            <path d="M12 7V12L15 14"/>
        </svg>
    `

};

/* ================================
   AI FEATURES
================================ */

const AI_FEATURES = [
    { id: "notes", title: "AI Notes Generator", description: "Build a two-page study guide with key concepts and three exam questions.", tags: ["2 pages", "Quick revision", "Exam practice"], available: true },

    {
        id: "predictor",

        title: "AI Questions Predictor",

        description:
            "Explore possible exam questions with clear, structured answers tailored to your selected topic.",

        tags: [
            "2 Marks",
            "5 Marks",
            "10 Marks"
        ],

        available: true
    },

    {
        id: "practice",

        title: "AI MCQ Practice",

        description:
            "Challenge yourself with exam-oriented MCQs, instant results and daily study streaks.",

        tags: [

            "4 Difficulty Modes",

            "Instant Result",

            "Daily Streak"

        ],

        available: true
    },

    {
        id: "emergency",

        title: "Emergency Mode",

        description:
            "Make the most of your remaining study time with focused revision and essential concepts.",

        tags: [
            "Quick Revision",
            "Key Topics",
            "Exam Prep"
        ],

        available: false
    },

    {
        id: "pdf",

        title: "Chat with PDF",

        description:
            "Upload your study material, ask questions and understand complex topics in simple language.",

        tags: [
            "Upload PDF",
            "Ask Questions",
            "Summaries"
        ],

        available: false
    }

];

/* ================================
   GENERATE CARDS
================================ */

function createAICard(feature) {

    return `

        <article
            class="nmai-card nmai-${feature.id}"
            id="nmai-${feature.id}-card"
        >
${feature.id === "practice"

            ? `
        <div class="nmai-trending-badge">

            <svg
                viewBox="0 0 24 24"
                fill="currentColor"
                aria-hidden="true"
            >
                <path d="M12 2C13 7 18 8 18 14C18 18 15.3 21 12 21C8.1 21 5 18.1 5 14C5 11 6.5 8.5 9 6C9 9 10 10 11 10C13 8 13 5 12 2Z"/>

                <path
                    d="M12 13C13 15 15 16 15 18C15 20 13.7 21 12 21C10.3 21 9 19.8 9 18C9 16.5 10 15 12 13Z"
                    fill="#ffb300"
                />
            </svg>

            TRENDING

        </div>
    `

            : ""
        }
            <div class="nmai-card-top">

                <div class="nmai-icon">
                    ${AI_ICONS[feature.id]}
                </div>

                ${feature.available

            ? `
                        <span class="nmai-badge nmai-preview">
                            PREVIEW
                        </span>
                    `

            : `
                        <span class="nmai-badge nmai-coming">
                            COMING SOON
                        </span>
                    `
        }

            </div>

            <h3>${feature.title}</h3>

            <p>${feature.description}</p>

            <div class="nmai-tags">

                ${feature.tags.map(tag => `

                    <span>${tag}</span>

                `).join("")}

            </div>

            <div class="nmai-footer">

                ${feature.available

            ? `
                        <button
                            type="button"
                            class="nmai-action"
                            id="${feature.id === "notes"

                ? "openN6Notes"

                : feature.id === "practice"

                    ? "openN72MCQ"

                    : "openAIPredictor"

            }"
                            aria-expanded="false"
                            aria-controls="nmPredictorPanel"
                        >

                            ${feature.id === "notes"

                ? "Generate Notes"

                : feature.id === "practice"

                    ? "Start Practice"

                    : "Open Predictor"

            }

                            ${AI_ICONS.arrow}

                        </button>

                        <span class="nmai-powered">
                            ✦ NotesMate AI
                        </span>
                    `

            : `
                        <span class="nmai-disabled">

                            ${AI_ICONS.clock}

                            Coming Soon

                        </span>
                    `
        }

            </div>

        </article>

    `;

}

/* ================================
   INITIALISE AI WORKSPACE
================================ */

function initialiseAIWorkspace() {

    const dailyTasks = document.getElementById(
        "spDailyTasks"
    );

    if (!dailyTasks) {

        console.warn(
            "NotesMate AI: Daily Tasks section not found."
        );

        return;

    }

    /* Prevent duplicate workspace */

    if (document.getElementById("nm-ai-workspace")) {
        return;
    }

    const workspace = document.createElement("section");

    workspace.id = "nm-ai-workspace";

    workspace.setAttribute(
        "aria-labelledby",
        "nmAIHeading"
    );

    workspace.innerHTML = `

        <div class="nmai-heading">

            <div class="nmai-eyebrow">

                ✦ INTELLIGENT LEARNING

            </div>

            <h2 id="nmAIHeading">

                NotesMate <span>AI</span>

            </h2>

            <p>

                Your personal AI study companion for smarter
                learning, practice and exam preparation.

            </p>

        </div>

        <div class="nmai-grid">

            ${AI_FEATURES.map(createAICard).join("")}

        </div>

        <div
            class="nmai-preview-panel"
            id="nmPredictorPanel"
            hidden
        >

            <h3>
                ✦ AI Questions Predictor
            </h3>

            <p>
                Generate topic-based practice questions
                with detailed solutions.
                The prediction form is being prepared.
            </p>

        </div>

    `;

    /* Insert immediately after Daily Tasks */

    dailyTasks.insertAdjacentElement(
        "afterend",
        workspace
    );

    initialisePredictorPreview();
    const notesButton = workspace.querySelector("#openN6Notes");
    notesButton.removeAttribute("aria-controls");
    notesButton.removeAttribute("aria-expanded");
    notesButton.onclick = () => window.dispatchEvent(new CustomEvent("nm:visit", { detail: "ai-notes" }));
    /* ==========================================
       NOTESMATE V7.2
       OPEN AI MCQ PRACTICE
    ========================================== */

    const mcqButton = workspace.querySelector(

        "#openN72MCQ"

    );

    if (mcqButton) {

        mcqButton.removeAttribute(

            "aria-controls"

        );

        mcqButton.removeAttribute(

            "aria-expanded"

        );

        mcqButton.onclick = () => {

            window.dispatchEvent(

                new CustomEvent(

                    "nm:visit",

                    {

                        detail: "ai-mcq"

                    }

                )

            );

        };

    }
}

/* ================================
   PREDICTOR PREVIEW
================================ */

function initialisePredictorPreview() {

    const button = document.getElementById(
        "openAIPredictor"
    );

    const panel = document.getElementById(
        "nmPredictorPanel"
    );

    if (!button || !panel) {
        return;
    }

    button.addEventListener("click", () => {

        const opening = panel.hidden;

        panel.hidden = !opening;

        button.setAttribute(
            "aria-expanded",
            String(opening)
        );

        button.innerHTML = opening

            ? `Close Predictor ${AI_ICONS.arrow}`

            : `Open Predictor ${AI_ICONS.arrow}`;

        if (opening) {

            const reducedMotion = window.matchMedia(
                "(prefers-reduced-motion: reduce)"
            ).matches;

            panel.scrollIntoView({

                behavior: reducedMotion
                    ? "instant"
                    : "smooth",

                block: "nearest"

            });

        }

    });

}

/* ================================
   START
================================ */

if (document.readyState === "loading") {

    document.addEventListener(
        "DOMContentLoaded",
        initialiseAIWorkspace,
        { once: true }
    );

} else {

    initialiseAIWorkspace();

}