/* ==========================================
   NOTESMATE V7.2
   AI MCQ PRACTICE
========================================== */

import {
    equations
} from "./study.js?v=64";


// Use the shared parser for delimiters and safe MathML fallback.
function formatMCQ(root) {
    equations(root);
    for (const box of root.querySelectorAll(".eq")) {
        const tex = box.querySelector('annotation[encoding="application/x-tex"]')?.textContent;
        if (tex && document.getElementById("nm86MathStyle")?.sheet && window.katex) {
            const temp = document.createElement("span");
            try {
                window.katex.render(tex, temp, {
                    output:"htmlAndMathml", displayMode:box.classList.contains("wide"),
                    strict:"ignore", throwOnError:true, trust:false, maxSize:12, maxExpand:500
                });
                box.replaceChildren(...temp.childNodes);
            } catch { /* Keep the original MathML. */ }
        }
        // Keep sentence punctuation with the equation, even at a line break.
        const next = box.nextSibling;
        const suffix = next?.nodeType === 3 && next.data.match(/^[ \t]*([,.;:?!]+)/);
        if (suffix) {
            const mark = document.createElement("span");
            mark.className = "nm86Mark";
            mark.textContent = suffix[1];
            box.append(mark);
            next.deleteData(0,suffix[0].length);
        }
    }
}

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


// Display-only snapshot. Never cache questions, answers or permissions.
const istDay = () => new Date(Date.now()+19800000).toISOString().slice(0,10);
function snapshot(data) {
    const s = data?.streak;
    if (!s || s.day !== istDay() || ![s.current,s.progress,s.best].every(
        n => Number.isSafeInteger(n) && n >= 0) || s.progress > 10) return null;
    const days = Array.isArray(s.completedDays) ? s.completedDays.filter(
        d => typeof d === "string" && /^\d{4}-\d{2}-\d{2}$/.test(d)).slice(-7) : [];
    const clean = value => String(value ?? "").replace(/[<>&]/g,"").slice(0,60);
    return {streak:{day:s.day,current:s.current,best:s.best,progress:s.progress,completedDays:days},
        badge:{icon:clean(data.badge?.icon),name:clean(data.badge?.name)}};
}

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

    if (!session) return;
    const home = page !== "ai-mcq";
    const bell = document.getElementById("spNotificationBtn");
    const host = home ? bell?.parentElement : document.querySelector("#nm34BlankPage .nm34FutureContent");
    if (!host) return;
    const root = document.createElement(home ? "button" : "div");
    if (!home) {
        root.className = "m7";
        host.append(root);
    }
    const hot = home ? root : document.createElement("button");
    hot.id = "nmHot";
    hot.type = "button";
    hot.setAttribute("aria-haspopup","dialog");
    hot.onclick = () => { if (state?.streak) popup(); else if (!busy) load(); };
    bell?.before(hot);

    const dialog = document.createElement("dialog");

    dialog.className = "m7 mPopup";

    document.querySelector("#workspace")
        .append(dialog);


    const cacheKey = session.user?.uid ? "nm82:streak:" + session.user.uid : null;
    let state;

    let index = 0;

    let busy = false;

    let review = false;
    let approved = false;
    const onResult = () => !home && Boolean(find(".mResult"));
    function confirmResult(next) {
        if (leaving) return;
        leaving = true;
        const d = modal(`
            <h2 id="nm83Title">Leave your results?</h2>
            <p>You can return to these results until you start a new practice.</p>
            <div class="m73ExitActions">
                <button type="button" autofocus>Stay</button>
                <button type="button" class="mPrimary">Leave</button>
            </div>`);
        d.setAttribute("aria-labelledby", "nm83Title");
        const [stay, leaveButton] = d.querySelectorAll("button");
        stay.onclick = () => { d.remove(); leaving = false; };
        d.oncancel = e => { e.preventDefault(); stay.click(); };
        leaveButton.onclick = () => {
            stay.click();
            approved = true;
            try { next(); } finally { approved = false; }
        };
    }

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

        hot.remove();
        if (!home) root.remove();

    };


    /* ======================================
       02. AUTOMATIC REFRESH
    ====================================== */

    function refresh() {
        if (onResult() || review) return;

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

    function paintFire() {
        const n = state?.streak?.current;
        const days = Number.isSafeInteger(n) && n >= 0 ? String(n) : "…";
        hot.setAttribute("aria-label", days === "…" ? "Load streak" : days + " day streak. View details");
        const size = [0,18,16,13,11][days.length] || 10;
        hot.innerHTML = `<svg viewBox="0 0 48 48" aria-hidden="true">
          <defs>
            <linearGradient id="nmEmber" x2="0" y2="1">
              <stop stop-color="#ff4e35"/><stop offset="1" stop-color="#ffab32"/>
            </linearGradient>
            <radialGradient id="nmHoney" cy=".72" r=".73">
              <stop stop-color="#fff7ac"/><stop offset=".71" stop-color="#ffda52"/><stop offset="1" stop-color="#ff9a28"/>
            </radialGradient>
          </defs>
          <path class="nmTip" fill="#ff5633" d="M8 27Q8 18 15 10L18 16Q25 9 21 1Q36 7 40 27Z"/>
          <path fill="url(#nmEmber)" d="M12 18Q14 23 20 19L30 14Q35 14 38 20C49 39 33 46 24 46S-1 39 12 18"/>
          <path fill="url(#nmHoney)" d="M24 44C5 44 10 25 20 21Q27 18 27 12C43 26 40 44 24 44"/>
          <text x="24" y="36" fill="#54210c" text-anchor="middle" font-family="Arial,sans-serif" font-weight="900" font-size="${size}" ${days.length>3?'textLength="25" lengthAdjust="spacingAndGlyphs"':''}>${days}</text>
        </svg>`;
    }
    paintFire();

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

    /* ==========================================
   NOTESMATE V7.3
   TIMED PRACTICE ENGINE
========================================== */

    let tick;

    let offset = 0;

    let leaving = false;

    let playing = false;

    const events = new AbortController();

    const opts = {

        capture: true,

        signal: events.signal

    };

    window.addEventListener("online", () => {
        if (home || !state) refresh();
    }, { signal: events.signal });

    const oldCleanup = cleanup;

    cleanup = () => {

        events.abort();

        clearInterval(tick);

        oldCleanup();

    };


    /* ==========================================
       01. FIX SCROLL POSITION
    ========================================== */

    function top() {

        requestAnimationFrame(() => {

            if (!alive() || home) return;

            window.scrollTo({

                top: 0,

                behavior: "instant"

            });

            document.querySelector(

                "#workspace"

            ).scrollTop = 0;

            root.closest(".sp-desk")?.scrollTo({ top: 0, behavior: "instant" });

        });

    }


    /* ==========================================
       02. PREMIUM POPUP
    ========================================== */

    function modal(html) {

        const d = document.createElement("dialog");

        d.className = "m7 mPopup m73";

        d.innerHTML = html;

        d.oncancel = event => {

            event.preventDefault();

        };

        root.append(d);

        d.showModal();

        return d;

    }


    /* ==========================================
       03. EXIT CONFIRMATION
    ========================================== */

    async function leave(next) {

        if (busy || leaving) return;

        leaving = true;

        const d = modal(`

        <div class="m73ExitIcon">!</div>

        <h2>End this practice?</h2>

        <p>

            Are you sure you want to end
            this practice?

        </p>

        <small>

            Your streak progress stays saved.
            Used credits will not be refunded.

        </small>

        <div class="m73ExitActions">

            <button type="button">

                Keep Practising

            </button>

            <button
                type="button"
                class="mPrimary"
            >

                Yes, End Practice

            </button>

        </div>

    `);

        const [no, yes] = d.querySelectorAll(

            "button"

        );


        no.onclick = () => {

            d.remove();

            leaving = false;

            clock();

        };


        yes.onclick = async () => {

            yes.disabled = true;

            no.disabled = true;

            try {

                await session.request(

                    "mcqEnd",

                    {

                        sessionId: state.session.id

                    }

                );

                if (!alive()) return;

                clearInterval(tick);

                playing = false;

                leaving = false;

                state.session = null;

                d.remove();

                next();

            } catch (error) {

                d.querySelector("p").textContent =

                    error.message;

                yes.disabled = false;

                no.disabled = false;

            }

        };

    }


    /* ==========================================
       04. NAVIGATION PROTECTION
    ========================================== */

    if (!home) {

        window.addEventListener(

            "click",

            event => {

                const target = event.target.closest(

                    "[data-nm-route],[data-section]," +
                    "#nm34BottomBar button," +

                    "header.nm-header a.logo," +

                    "#spHeaderSettings," +

                    "#spNotificationBtn," +

                    "#nmMember," +

                    "#nm73Refresh"

                );

                if (onResult() && target && !approved && !target.closest("dialog")) {
                    event.preventDefault();
                    event.stopImmediatePropagation();
                    if (target.dataset.nmRoute !== "ai-mcq")
                        confirmResult(() => target.click());
                    return;
                }
                if (

                    !target ||

                    (!playing && !busy)

                ) return;


                event.preventDefault();

                event.stopImmediatePropagation();


                if (

                    target.dataset.nmRoute === "ai-mcq" ||

                    busy

                ) return;


                leave(() => {

                    render(true);

                    target.click();

                });

            },

            opts

        );


        window.addEventListener(

            "nm:visit",

            event => {

                if (onResult() && !approved) {
                    event.stopImmediatePropagation();
                    if (event.detail !== "ai-mcq")
                        confirmResult(() => window.dispatchEvent(new CustomEvent("nm:visit", {detail:event.detail})));
                    return;
                }
                if (!playing && !busy) return;

                event.stopImmediatePropagation();

                const page = event.detail;

                if (page !== "ai-mcq" && !busy) {

                    leave(() => {

                        window.dispatchEvent(

                            new CustomEvent(

                                "nm:visit",

                                {

                                    detail: page

                                }

                            )

                        );

                    });

                }

            },

            opts

        );


        const here = location.href;
        let allowBack = false;

        window.addEventListener(

            "nm:beforeHistory",

            event => {

                if (

                    (!playing && (!busy || !state && !find("form")) && !onResult()) ||
                    allowBack ||

                    location.href === here

                ) return;

                event.stopImmediatePropagation();

                event.preventDefault();
                // Back has already reached Home. Restore the quiz while
                // confirming, then consume this entry on acceptance.
                history.pushState({nm81:true, nmPage:"ai-mcq"}, "", here);
                if (onResult()) {
                    confirmResult(() => { allowBack = true; history.back(); });
                } else if (!busy) leave(() => history.back());

            },

            opts

        );

    }


    /* ==========================================
       05. QUESTION COUNTDOWN TIMER
    ========================================== */

    function clock() {

        const label = find(".mClock");

        const s = state?.session;

        if (

            !label ||

            !s?.deadline ||

            !alive()

        ) return;

        const left = Math.max(

            0,

            Math.ceil(

                (

                    s.deadline -

                    Date.now() -

                    offset

                ) / 1000

            )

        );

        label.textContent = "◷ " + left + "s";

        label.classList.toggle(

            "urgent",

            left <= 5

        );


        if (

            !left &&

            !busy &&

            !leaving

        ) {

            clearInterval(tick);

            load(

                "mcqAnswer",

                {

                    sessionId: s.id,

                    questionId:

                        s.questions[index].id,

                    timeout: true

                }

            );

        }

    }


    /* ==========================================
       06. API AND LOADING POPUPS
    ========================================== */

    async function load(

        action = "mcqStatus",

        body = {}

    ) {

        if (

            !alive() ||

            busy ||

            leaving

        ) return;


        busy = true;

        clearInterval(tick);


        const messages = {

            mcqStatus: "NotesMate AI",

            mcqStart: 'Please wait 40–50 seconds.<span class="nm82Generating">Generating exam-oriented MCQs…</span>',

            mcqAnswer: "Checking...",

            mcqNext: "Next question..."

        };


        const d = home

            ? null

            : modal(`

            <div class="mSpin"></div>

            <strong role="status">

                ${messages[action]}

            </strong>

        `);


        try {

            const data = await session.request(

                action,

                body

            );

            if (!alive()) return;


            offset =

                (data.serverNow || Date.now()) -

                Date.now();


            if (action === "mcqStart") {

                review = false;

            }


            root.style.removeProperty("display");
            state = data;
            hot.removeAttribute("title");
            if (!home) paintFire();
            try {
                const saved = snapshot(data);
                if (cacheKey && saved) localStorage.setItem(cacheKey,JSON.stringify(saved));
            } catch { /* Private mode can block local storage. */ }

            const s = state.session;


            if (s && !review) {

                index = s.answers.length;


                if (action === "mcqAnswer") {

                    index = s.questions.findIndex(

                        q => q.id === body.questionId

                    );

                } else if (

                    s.input.seconds &&

                    !s.deadline &&

                    index > 0 &&

                    index < s.questions.length

                ) {

                    index--;

                }

            }


            d?.remove();

            // Keep completed practice available until an explicit restart.
            const finished = s && s.questions.length > 0 &&
                s.answers.length >= s.questions.length;
            if (action === "mcqStart" || (session.lastResult && session.lastResult.session.id !== s?.id)) {
                delete session.lastResult;
                delete session.newPracticeFor;
            }
            render(!home && action === "mcqStatus" && finished &&
                session.newPracticeFor === s.id && !review);

            if (
                !home &&

                action !== "mcqAnswer"

            ) {

                top();

            }


            /* DAILY STREAK CELEBRATION */

            if (

                action === "mcqAnswer" &&

                data.justCompleted

            ) {

                const day = Number(data.streak.current);
                const win = modal(`
                    <div class="nm81Flame" aria-hidden="true">🔥</div>
                    <strong class="nm82Day" aria-hidden="true">Day
                        <span class="nm82Roll">
                            <span>${Math.max(day-1,0)}</span><span>${day}</span>
                        </span>
                    </strong>
                `);
                win.classList.add("nm81Win");
                win.setAttribute("aria-label", "Streak day " + data.streak.current);
                await new Promise(resolve => setTimeout(resolve, 4000));
                win.remove();

            }


            if (home) {

                clearTimeout(timer);

                timer = setTimeout(

                    refresh,

                    Math.max(

                        1000,

                        Date.parse(

                            data.streak.day +

                            "T00:00:00+05:30"

                        ) +

                        86401000 -

                        Date.now() -

                        offset

                    )

                );

            }

        } catch (error) {

            if (!alive()) return;

            d?.remove();


            if (home) {
                console.warn("Streak status unavailable", error);
                if (!state || state.streak.day !== istDay()) { state = null; paintFire(); hot.title = "Retry streak"; }
                clearTimeout(timer);
                return;
            }

            if (action === "mcqStatus" && !state && error.transient) {
                root.textContent = "MCQ Practice is temporarily unavailable. ";
                const retry = document.createElement("button");
                retry.type = "button";
                retry.textContent = "Try again";
                retry.onclick = () => load();
                root.append(retry);
                return;
            }

            const err = modal(`

            <p></p>

            <button type="button">

                Retry

            </button>

            <button type="button">

                Close

            </button>

        `);

            err.querySelector("p").textContent =

                error.message;


            const [retry, close] =

                err.querySelectorAll("button");


            retry.onclick = () => {

                err.remove();

                load(action, body);

            };


            close.onclick = () => {

                err.remove();

                if (!state) {

                    root.innerHTML = `

                    <button type="button">

                        Retry

                    </button>

                `;

                    find("button").onclick = () => load();

                } else if (find(".mClock")) {

                    find(".mClock").textContent =

                        "Reconnect";

                    find(".mClock").onclick = () => load();

                }

            };

        } finally {

            d?.remove();

            busy = false;

            if (

                alive() &&

                find(".mClock") &&

                !find("dialog[open]")

            ) {

                tick = setInterval(clock, 250);

                clock();

            }

        }

    }


    /* ==========================================
       07. MAIN UI
    ========================================== */

    function render(setup = false) {

        clearInterval(tick);

        const {

            session: s,

            usage: u

        } = state;


        playing =

            !home &&

            !setup &&

            Boolean(s) &&

            !review &&

            index < s.questions.length;


        root.classList.toggle(

            "mPlaying",

            playing || review

        );


        if (home) {
            paintFire();
            return;
        }
        root.innerHTML = '<section class="mBody"></section>';

        const box = find(".mBody");


        if (setup || !s) {
            const plan = {basic:"Lite",lite:"Lite",premium:"Pro",pro:"Pro",ultra:"Ultra",free:"Free"}
                [String(u.plan).toLowerCase()] || "MCQ";
            box.innerHTML = `
                <div class="nm76Top">
                    <span>✦ NOTESMATE AI</span>
                    <span class="nm76Quota" aria-live="polite"></span>
                </div>
                <h2 class="nm76Title">AI MCQ Practice</h2>
                <div class="nm76Setup"></div>`;
            find(".nm76Quota").textContent = u.streakEnabled
                ? `${plan} • ${u.dailyLeft} / ${u.dailyLimit} left today`
                : "Plan required";
            const setupHost = find(".nm76Setup");
            if (!u.streakEnabled || !u.availableCounts.length) {
                setupHost.textContent = !u.streakEnabled
                    ? "Active membership required." : "Your MCQ usage limit has been reached.";
                return;
            }

            const choices = (

                name,

                values,

                defaultValue = values[0]

            ) => values.map(value => `

            <label>

                <input
                    type="radio"
                    name="${name}"
                    value="${value}"
                    ${value === defaultValue

                    ? "checked"

                    : ""

                }
                >

                <span>

                    ${value}${name === "seconds"

                    ? "s"

                    : ""

                }

                </span>

            </label>

        `).join("");


            setupHost.innerHTML = `

            <form>

                <div class="mFields">

                    <label>

                        Subject

                        <input
                            type="text"
                            required
                            maxlength="80"
                            name="subject"
                            placeholder="Enter your subject"
                        >

                    </label>

                    <label>

                        Topic

                        <input
                            type="text"
                            required
                            maxlength="140"
                            name="topic"
                            placeholder="Enter the topic"
                        >

                    </label>

                </div>


                <fieldset>

                    <legend>Difficulty</legend>

                    ${choices(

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

                    <legend>

                        Number of Questions

                    </legend>

                    ${choices(

                "count",

                u.availableCounts

            )}

                </fieldset>


                <fieldset class="m73TimerOptions">

                    <legend>

                        Time Per Question

                    </legend>

                    ${choices(

                "seconds",

                [15, 30, 45, 60, 90, 120],

                30

            )}

                </fieldset>


                <div class="nm63Instructions">

                    <b>* INSTRUCTIONS</b>

                    Enter your subject and a specific
                    topic clearly for accurate,
                    exam-oriented MCQs.

    <div class="nm63InstructionText">Enter only one topic at a time.</div>

                </div>


                <small>

                    1 credit per question. Timeouts
                    count as wrong and do not
                    advance your streak.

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

                body.seconds = Number(body.seconds);

                load("mcqStart", body);

            };

            return;

        }


        /* ======================================
           09. RECORD WRONG QUESTIONS
        ====================================== */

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


        const q = list[index];


        /* ======================================
           10. RESULT DASHBOARD
        ====================================== */

        if (!q) {

            review = false;

            root.classList.remove("mPlaying");

            const r = s.result;
            session.lastResult = state;

            box.innerHTML = `

            <div class="mResult">

                <div class="mEyebrow">

                    PRACTICE COMPLETE

                </div>

                <div class="mAccuracy">

                    ${r.accuracy}%

                </div>

                <h2>Accuracy</h2>

                <div class="mResultGrid">

                    ${[

                    "Attempted",

                    "Correct",

                    "Wrong"

                ].map(key => `

                        <div>

                            <strong>

                                ${r[key.toLowerCase()]}

                            </strong>

                            <small>

                                ${key}

                            </small>

                        </div>

                    `).join("")}

                </div>

            </div>


            ${wrong.length

                    ? `

                    <button
                        class="mReview"
                        type="button"
                    >

                        Review Mistakes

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

                    top();

                };

            }


            find(".mPrimary").onclick = () => {
                session.newPracticeFor = s.id;
                delete session.lastResult;
                render(true);

                top();

            };

            return;

        }


        /* ======================================
           11. QUESTION AND OPTIONS
        ====================================== */

        const a = s.answers.find(

            answer => answer.questionId === q.id

        );


        box.innerHTML = `

        <div class="mQuestionTop">

            <b>

                ${review ? "Review" : "Question"}

                ${index + 1} / ${list.length}

            </b>


            ${!a && s.deadline

                ? '<span class="mClock"></span>'

                : ""

            }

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
                class="mPrimary mNext"
                type="button"
            >

                ${index === list.length - 1

                ? "Results"

                : "Next →"

            }

            </button>

        </div>

    `;


        find("h3").textContent = q.question;

        formatMCQ(find("h3"));


        q.options.forEach((text, i) => {

            const button =

                document.createElement("button");

            const span =

                document.createElement("span");

            button.type = "button";

            span.textContent = text;

            formatMCQ(span);


            button.append(

                "ABCD"[i] + ". ",

                span

            );

            button.disabled = Boolean(a);


            if (a && i === a.correctIndex) {

                button.className = "mGood";

                button.append(" ✓");

            }


            if (

                a &&

                !a.correct &&

                i === a.selectedIndex

            ) {

                button.className = "mBad";

                button.append(" ✕");

            }


            button.onclick = () => {

                if (a || busy) return;

                load(

                    "mcqAnswer",

                    {

                        sessionId: s.id,

                        questionId: q.id,

                        selectedIndex: i

                    }

                );

            };


            find(".mOptions").append(button);

        });


        /* ======================================
           12. WRONG ANSWER / TIMEOUT
        ====================================== */

        if (a && !a.correct) {

            const feedback = find(".mFeedback");

            feedback.innerHTML = `

            <b>

                ${a.timeout

                    ? "Time's up!"

                    : "Why your answer is wrong"

                }

            </b>

            <p></p>

            <b>

                Why the correct answer is right

            </b>

            <p></p>

        `;

            feedback.children[1].textContent =

                a.wrongReason;

            feedback.children[3].textContent =

                a.correctReason;

            formatMCQ(feedback);

        }


        /* ======================================
           13. QUESTION NAVIGATION
        ====================================== */

        find(".mPrev").disabled =

            index === 0 ||

            (!a && Boolean(s.deadline));


        find(".mNext").disabled = !a;


        find(".mPrev").onclick = () => {

            index--;

            render();

            top();

        };


        find(".mNext").onclick = () => {

            if (

                !review &&

                s.input.seconds &&

                index + 1 === s.answers.length &&

                index + 1 < list.length

            ) {

                load(

                    "mcqNext",

                    {

                        sessionId: s.id,

                        questionId:

                            list[index + 1].id

                    }

                );

            } else {

                index++;

                render();

                top();

            }

        };


        clock();

    }


    /* ==========================================
       14. INITIAL LOADER
    ========================================== */

    if (!home && session.lastResult && !session.newPracticeFor) {
        state = session.lastResult;
        paintFire();
        index = state.session.questions.length;
        render();
        top();
        return;
    }
    if (home) {
        try {
            if (cacheKey) state = snapshot(JSON.parse(localStorage.getItem(cacheKey)));
        } catch { state = null; }
        if (state) render();
        if (state && page !== "all") {
            timer = setTimeout(refresh, Math.max(1000, Date.parse(state.streak.day+"T00:00:00+05:30")+86401000-Date.now()));
            return;
        }
    } else root.innerHTML = '<div class="mSpin"></div>';
    load();
}
