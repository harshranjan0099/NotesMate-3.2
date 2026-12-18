/* ==========================================
   NOTESMATE V7.2
   AI MCQ PRACTICE
========================================== */

import {
    equations
} from "./study.js?v=64";


const fire = `
    <span class="mFire" aria-hidden="true">
        🔥
    </span>
`;


const go = () => {

    window.dispatchEvent(

        new CustomEvent("nm:visit", {

            detail: "ai-mcq"

        })

    );

};


let cleanup = () => { };


/* ==========================================
   01. INITIALISE MCQ PRACTICE
========================================== */

export function mountMCQ(

    page,

    session,

    live

) {

    cleanup();

    cleanup = () => { };

    if (

        !session ||

        !["all", "ai-mcq"].includes(page)

    ) return;


    const home = page === "all";

    const host = document.querySelector(

        home

            ? "#workspace .desk-top"

            : "#nm34BlankPage .nm34FutureContent"

    );

    if (!host) return;


    const root = document.createElement("div");

    root.className = home

        ? "m7 mHome"

        : "m7";

    host.append(root);


    const dialog = document.createElement("dialog");

    dialog.className = "m7 mPopup";

    document.querySelector("#workspace")
        .append(dialog);


    let state;

    let index = 0;

    let busy = false;

    let review = false;

    let timer;


    const find = selector =>

        root.querySelector(selector);


    const alive = () =>

        root.isConnected && live();


    cleanup = () => {

        clearTimeout(timer);

        document.removeEventListener(
            "visibilitychange",
            refresh
        );

        dialog.close();

        dialog.remove();

        root.remove();

    };


    /* ======================================
       02. AUTOMATIC REFRESH
    ====================================== */

    function refresh() {

        if (

            document.hidden ||

            !alive() ||

            busy

        ) return;

        if (

            home ||

            !find("form") ||

            !state ||

            Date.now() >=

            Date.parse(

                state.streak.day +

                "T00:00:00+05:30"

            ) + 86400000

        ) {

            load();

        }

    }


    document.addEventListener(

        "visibilitychange",

        refresh

    );


    /* ======================================
       03. ANIMATED STREAK CARD
    ====================================== */

    function streak() {

        const s = state.streak;

        return `

            <button
                type="button"
                class="mStreak"
                aria-label="View daily streak"
            >

                ${fire}

                <span>

                    <b>

                        ${s.current}
                        Day${s.current === 1 ? "" : "s"}
                        Streak

                    </b>

                    <small>

                        Today · ${s.progress}/10 MCQs

                    </small>

                    <progress
                        max="10"
                        value="${s.progress}"
                    ></progress>

                </span>

            </button>

        `;

    }


    /* ======================================
       04. STREAK DETAILS POPUP
    ====================================== */

    function popup() {

        const s = state.streak;

        let week = "";

        for (let n = 6; n >= 0; n--) {

            const date = new Date(

                Date.parse(

                    s.day + "T00:00:00Z"

                ) - n * 86400000

            );

            const dateKey = date

                .toISOString()

                .slice(0, 10);

            const done = s.completedDays.includes(

                dateKey

            );

            const dayName = date.toLocaleDateString(

                "en-IN",

                {

                    weekday: "short",

                    timeZone: "UTC"

                }

            );

            week += `

                <span class="${done ? "done" : ""}">

                    ${dayName}

                    <br>

                    ${done ? "✓" : date.getUTCDate()}

                </span>

            `;

        }


        dialog.innerHTML = `

            <button
                type="button"
                class="mClose"
                aria-label="Close"
            >

                ×

            </button>

            ${fire}

            <h2>

                ${s.current} Day Streak

            </h2>

            <p>

                Highest Streak · ${s.best} Days

            </p>

            <strong>

                ${state.badge.icon}
                ${state.badge.name}

            </strong>

            <div class="mWeek">

                ${week}

            </div>

            <p>

                ${s.progress}/10 MCQs completed today

            </p>

            <progress
                max="10"
                value="${s.progress}"
            ></progress>

            <p>

                Complete 10 different MCQs every day
                to maintain your streak.

            </p>

            <small>

                Daily reset at 12:00 AM IST

            </small>

            <div class="mMilestones">

                <b>Streak Milestones</b>

                <p>
                    🔥 3 Days · Getting Started
                </p>

                <p>
                    ⚡ 7 Days · Consistent Learner
                </p>

                <p>
                    💎 15 Days · Dedicated Scholar
                </p>

                <p>
                    👑 30 Days · Study Champion
                </p>

                <p>
                    🏆 60 Days · Elite Achiever
                </p>

                <p>
                    🌟 100 Days · NotesMate Legend
                </p>

            </div>

            <button
                type="button"
                class="mPrimary"
            >

                ${home ? "Start Practice →" : "Continue"}

            </button>

        `;


        dialog.querySelector(".mClose")

            .onclick = () => dialog.close();


        dialog.querySelector(".mPrimary")

            .onclick = () => {

                dialog.close();

                if (home) go();

            };


        if (!dialog.open) {

            dialog.showModal();

        }

    }


    /* ======================================
       05. API CONNECTION
    ====================================== */

    async function load(

        action = "mcqStatus",

        body = {}

    ) {

        if (busy || !alive()) return;

        busy = true;

        const before =

            state?.streak.completedToday;

        root.setAttribute(

            "aria-busy",

            "true"

        );


        const draft = find("form")

            ? new FormData(find("form"))

            : null;


        const controls = [

            ...root.querySelectorAll(

                "button:enabled,input:enabled"

            )

        ];

        controls.forEach(

            control => control.disabled = true

        );


        const msg = find(".mMsg");


        if (msg) {

            msg.textContent =

                action === "mcqStart"

                    ? "Preparing your practice..."

                    : action === "mcqAnswer"

                        ? "Checking answer..."

                        : "Updating...";

        }


        let loader;

        if (action === "mcqStart") {

            loader = document.createElement("dialog");

            loader.className = "m7 mPopup mLoader";

            loader.innerHTML = `

                <div class="mLoaderLogo">

                    N.

                </div>

                <h2>NotesMate AI</h2>

                <div class="mLoadingTrack">

                    <i></i>

                </div>

                <p role="status">

                    Preparing your MCQs...

                </p>

                <small>

                    Please keep this page open.

                </small>

            `;

            root.append(loader);

            loader.showModal();

            const messages = [

                "Understanding your topic...",

                "Selecting important concepts...",

                "Preparing exam-oriented MCQs...",

                "Organising answer options...",

                "Finalising your practice..."

            ];

            let step = 0;

            loader.querySelector("p").textContent =

                messages[0];

            loader.stepTimer = setInterval(() => {

                step++;

                if (step >= messages.length) {

                    clearInterval(loader.stepTimer);

                    return;

                }

                loader.querySelector("p").textContent =

                    messages[step];

            }, 3000);

        }


        try {

            const data = await session.request(

                action,

                body

            );

            if (!alive()) return;

            state = data;

            if (action === "mcqStart") {

                review = false;

                index = 0;

            }


            const s = state.session;

            if (

                action !== "mcqAnswer" &&

                s &&

                !review

            ) {

                index = s.questions.findIndex(

                    q => !s.answers.some(

                        a => a.questionId === q.id

                    )

                );

                if (index < 0) {

                    index = s.questions.length;

                }

            }


            render(

                Boolean(draft) &&

                action === "mcqStatus" &&

                (

                    !s ||

                    s.answers.length === s.questions.length

                )

            );


            if (draft && find("form")) {

                for (const key of [

                    "subject",

                    "topic",

                    "difficulty",

                    "count"

                ]) {

                    const field = find("form")

                        .elements.namedItem(key);

                    if (

                        field &&

                        (

                            key !== "count" ||

                            data.usage.availableCounts.includes(

                                Number(draft.get(key))

                            )

                        )

                    ) {

                        field.value = draft.get(key);

                    }

                }

            }


            if (dialog.open) popup();


            /* DAILY GOAL CELEBRATION */

            if (

                before === false &&

                state.streak.completedToday &&

                action === "mcqAnswer"

            ) {

                find(".mStreak")

                    ?.classList.add("mWin");

                find(".mMsg").textContent =

                    "🔥 Daily goal complete! Your streak is saved.";

            }


            clearTimeout(timer);

            timer = setTimeout(

                refresh,

                Math.max(

                    1000,

                    Date.parse(

                        state.streak.day +

                        "T00:00:00+05:30"

                    ) +

                    86401000 -

                    Date.now()

                )

            );

        } catch (error) {

            if (!alive()) return;

            controls.forEach(

                control => control.disabled = false

            );

            if (msg && state) {

                msg.textContent =

                    error.message ||

                    "Please retry.";

            } else {

                root.innerHTML = `

                    <button type="button">

                        Retry

                    </button>

                    <div
                        class="mMsg"
                        role="status"
                    ></div>

                `;

                if (!home) {

                    find(".mMsg").textContent =

                        error.message;

                }

                find("button").onclick = () => load();

            }

        } finally {

            if (loader) {

                clearInterval(loader.stepTimer);

                if (loader.open) loader.close();

                loader.remove();

            }

            busy = false;

            root.removeAttribute("aria-busy");

        }

    }


    /* ======================================
       06. MAIN INTERFACE
    ====================================== */

    function render(setup = false) {

        const {

            usage: u,

            session: s

        } = state;


        root.innerHTML = home

            ? streak()

            : `

                <div class="mHead">

                    ${streak()}

                    <span class="mUsage">

                        <b>

                            ${u.plan.toUpperCase()}

                            · ${u.dailyLeft}/${u.dailyLimit}

                            left today

                        </b>

                        <small>

                            ${u.monthlyLeft}/${u.monthlyLimit}

                            left this month

                        </small>

                    </span>

                </div>

                <section class="mBody"></section>

                <div
                    class="mMsg"
                    role="status"
                ></div>

            `;


        find(".mStreak").onclick = popup;

        if (home) return;


        const box = find(".mBody");


        if (!u.streakEnabled) {

            box.textContent =

                "Choose an active Lite, Pro or Ultra plan to start practising.";

            return;

        }


        /* ==================================
           07. PRACTICE FORM
        ================================== */

        if (setup || !s) {

            if (!u.availableCounts.length) {

                box.textContent =

                    "Your available MCQ limit has been reached.";

                return;

            }


            const options = (name, values) =>

                values.map((value, i) => `

                    <label>

                        <input
                            type="radio"
                            name="${name}"
                            value="${value}"
                            ${i === 0 ? "checked" : ""}
                        >

                        <span>

                            ${value}

                        </span>

                    </label>

                `).join("");


            box.innerHTML = `

                <form>

                    <div class="mEyebrow">

                        ✦ NOTESMATE AI

                    </div>

                    <h2>AI MCQ Practice</h2>

                    <p>

                        Test your knowledge and strengthen
                        your concepts with exam-oriented MCQs.

                    </p>

                    <div class="mFields">

                        <label>

                            Subject

                            <input
                                name="subject"
                                type="text"
                                required
                                maxlength="80"
                                placeholder="Enter your subject"
                                autocomplete="off"
                            >

                        </label>

                        <label>

                            Topic

                            <input
                                name="topic"
                                type="text"
                                required
                                maxlength="140"
                                placeholder="Enter the topic"
                                autocomplete="off"
                            >

                        </label>

                    </div>

                    <fieldset>

                        <legend>Difficulty</legend>

                        ${options(

                "difficulty",

                [

                    "mixed",

                    "easy",

                    "moderate",

                    "hard"

                ]

            )}

                    </fieldset>

                    <fieldset>

                        <legend>Number of Questions</legend>

                        ${options(

                "count",

                u.availableCounts

            )}

                    </fieldset>

                    <div class="nm63Instructions">

                        <div class="nm63InstructionTitle">

                            * INSTRUCTIONS

                        </div>

                        <div class="nm63InstructionText">

                            Enter your subject and a specific
                            topic clearly for accurate,
                            exam-oriented MCQs.

                        </div>

                    </div>

                    <small>

                        Each question uses one credit when
                        your practice set is ready.

                    </small>

                    <button
                        class="mPrimary"
                        type="submit"
                    >

                        ✦ Start Practice

                    </button>

                </form>

            `;


            find("form").onsubmit = event => {

                event.preventDefault();

                const body = Object.fromEntries(

                    new FormData(event.currentTarget)

                );

                body.count = Number(body.count);

                load("mcqStart", body);

            };

            return;

        }


        /* ==================================
           08. WRONG QUESTION REVIEW
        ================================== */

        const wrong = s.questions.filter(

            q => s.answers.some(

                a =>

                    a.questionId === q.id &&

                    !a.correct

            )

        );


        const list = review

            ? wrong

            : s.questions;


        const question = list[index];


        /* ==================================
           09. RESULT DASHBOARD
        ================================== */

        if (!question) {

            const result = s.result;

            box.innerHTML = `

                <div class="mResult">

                    <div class="mEyebrow">

                        PRACTICE COMPLETE

                    </div>

                    <div class="mAccuracy">

                        ${result.accuracy}%

                    </div>

                    <h2>Accuracy</h2>

                    <div class="mResultGrid">

                        <div>

                            <strong>

                                ${result.attempted}

                            </strong>

                            <small>Attempted</small>

                        </div>

                        <div>

                            <strong>

                                ${result.correct}

                            </strong>

                            <small>Correct</small>

                        </div>

                        <div>

                            <strong>

                                ${result.wrong}

                            </strong>

                            <small>Wrong</small>

                        </div>

                    </div>

                </div>

                ${wrong.length

                    ? `

                        <button
                            type="button"
                            class="mReview"
                        >

                            Review Mistakes · Free

                        </button>

                    `

                    : ""

                }

                <button
                    class="mPrimary"
                    type="button"
                >

                    Start New Practice

                </button>

            `;


            if (wrong.length) {

                find(".mReview").onclick = () => {

                    review = true;

                    index = 0;

                    render();

                };

            }


            find(".mPrimary").onclick = () => {

                review = false;

                render(true);

            };

            return;

        }


        /* ==================================
           10. QUESTION SCREEN
        ================================== */

        const answer = s.answers.find(

            a => a.questionId === question.id

        );


        box.innerHTML = `

            <div class="mQuestionTop">

                <b>

                    ${review ? "Review" : "Question"}

                    ${index + 1} / ${list.length}

                </b>

                <span>

                    ${s.result.correct} Correct

                </span>

            </div>

            <progress
                max="${list.length}"
                value="${review

                ? index + 1

                : s.answers.length

            }"
            ></progress>

            <h3></h3>

            <div class="mOptions"></div>

            <div class="mFeedback"></div>

            <div class="mNav">

                <button
                    class="mPrev"
                    type="button"
                >

                    ← Previous

                </button>

                <button
                    class="mNext mPrimary"
                    type="button"
                >

                    ${index === list.length - 1

                ? "Results"

                : "Next →"

            }

                </button>

            </div>

        `;


        find("h3").textContent = question.question;


        /* FOUR OPTIONS */

        question.options.forEach(

            (value, i) => {

                const button =

                    document.createElement("button");

                button.type = "button";

                const label =

                    document.createElement("span");

                label.textContent = value;

                equations(label);

                button.append(

                    "ABCD"[i] + ". ",

                    label

                );

                button.disabled = Boolean(answer);


                /* CORRECT OPTION */

                if (

                    answer &&

                    i === answer.correctIndex

                ) {

                    button.className = "mGood";

                    button.append(" ✓");

                }


                /* WRONG OPTION */

                if (

                    answer &&

                    i === answer.selectedIndex &&

                    !answer.correct

                ) {

                    button.className = "mBad";

                    button.append(" ✕");

                }


                button.onclick = () => {

                    if (answer) return;

                    load(

                        "mcqAnswer",

                        {

                            sessionId: s.id,

                            questionId: question.id,

                            selectedIndex: i

                        }

                    );

                };


                find(".mOptions").append(button);

            }

        );


        /* ==================================
           11. SHORT EXPLANATIONS
        ================================== */

        if (answer && !answer.correct) {

            const feedback = find(".mFeedback");

            feedback.innerHTML = `

                <b>Why your answer is wrong</b>

                <p></p>

                <b>Why the correct answer is right</b>

                <p></p>

            `;

            feedback.children[1].textContent =

                answer.wrongReason;

            feedback.children[3].textContent =

                answer.correctReason;

        }


        equations(find("h3"));

        equations(find(".mFeedback"));


        /* ==================================
           12. QUESTION NAVIGATION
        ================================== */

        find(".mPrev").disabled = index === 0;

        find(".mNext").disabled = !answer;


        function move(amount) {

            index += amount;

            render();

            root.scrollIntoView({

                block: "start"

            });

        }


        find(".mPrev").onclick = () => {

            if (index > 0) move(-1);

        };


        find(".mNext").onclick = () => {

            if (answer) move(1);

        };

    }


    /* ======================================
       13. START
    ====================================== */

    root.textContent = home

        ? "🔥 ..."

        : "Opening practice...";

    load();

}