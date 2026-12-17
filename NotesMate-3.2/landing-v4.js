/* =====================================================
   NOTESMATE — LP4.1
   PREMIUM LANDING PAGE CONTROLLER
===================================================== */

(() => {

    "use strict";


    /* ELEMENT REFERENCES */

    const landing =
        document.getElementById("landing");

    const header =
        document.querySelector(".nm-header");

    const navigation =
        document.getElementById("lp4Navigation");

    const exploreButton =
        document.getElementById("lp4ExploreButton");

    const exploreMenu =
        document.getElementById("lp4ExploreMenu");

    const mobileButton =
        document.getElementById("lp4MenuToggle");

    const mobileMenu =
        document.getElementById("lp4MobileMenu");

    const progressCircle =
        document.getElementById("lp4ProgressValue");

    const topButton =
        document.getElementById("goToTop");


    if (

        !landing ||

        !header ||

        !navigation ||

        !exploreButton ||

        !exploreMenu ||

        !mobileButton ||

        !mobileMenu ||

        !progressCircle ||

        !topButton

    ) {

        console.warn(

            "NotesMate LP4 navigation elements missing."

        );

        return;

    }


    /* =============================================
       01. NAVIGATION STATE
    ============================================= */

    function landingActive() {

        return (

            !landing.hidden &&

            !navigation.hidden

        );

    }


    function closeExplore() {

        exploreMenu.hidden = true;

        exploreButton.setAttribute(

            "aria-expanded",

            "false"

        );

    }


    function closeMobile() {

        mobileMenu.hidden = true;

        mobileButton.setAttribute(

            "aria-expanded",

            "false"

        );

        mobileButton.setAttribute(

            "aria-label",

            "Open navigation"

        );

    }


    function closeAllMenus() {

        closeExplore();

        closeMobile();

    }


    /* =============================================
       02. DESKTOP EXPLORE MENU
    ============================================= */

    exploreButton.addEventListener(

        "click",

        () => {

            if (!landingActive()) return;

            const shouldOpen =
                exploreMenu.hidden;

            closeAllMenus();


            if (shouldOpen) {

                exploreMenu.hidden = false;

                exploreButton.setAttribute(

                    "aria-expanded",

                    "true"

                );

            }

        }

    );


    /* =============================================
       03. MOBILE NAVIGATION
    ============================================= */

    mobileButton.addEventListener(

        "click",

        () => {

            if (!landingActive()) return;


            const shouldOpen =
                mobileMenu.hidden;


            closeAllMenus();


            if (shouldOpen) {

                mobileMenu.hidden = false;

                mobileButton.setAttribute(

                    "aria-expanded",

                    "true"

                );

                mobileButton.setAttribute(

                    "aria-label",

                    "Close navigation"

                );

            }

        }

    );


    /* =============================================
       04. CLOSE AFTER LINK SELECTION
    ============================================= */

    navigation.addEventListener(

        "click",

        event => {

            const selected = event.target.closest(

                "a, [data-login], #goToTop"

            );

            if (selected) {

                closeAllMenus();

            }

        }

    );


    /* CLOSE WHEN CLICKING OUTSIDE */

    document.addEventListener(

        "click",

        event => {

            if (!navigation.contains(event.target)) {

                closeAllMenus();

            }

        }

    );


    /* CLOSE ON KEYBOARD ESCAPE */

    document.addEventListener(

        "keydown",

        event => {

            if (

                event.key !== "Escape" ||

                !landingActive()

            ) return;


            if (!exploreMenu.hidden) {

                closeExplore();

                exploreButton.focus();

            }


            if (!mobileMenu.hidden) {

                closeMobile();

                mobileButton.focus();

            }

        }

    );


    /* CLOSE ON KEYBOARD FOCUS EXIT */

    navigation.addEventListener(

        "focusout",

        event => {

            if (

                event.relatedTarget &&

                !navigation.contains(
                    event.relatedTarget
                )

            ) {

                closeAllMenus();

            }

        }

    );


    /* =============================================
      05. SCROLL AND READING PROGRESS
   
      Managed by script.js
      LP4.10.3 Unified Scroll Controller
   ============================================= */

    /* =============================================
       06. RESPONSIVE BREAKPOINT CONTROL
    ============================================= */

    const mobileQuery =

        window.matchMedia(

            "(max-width: 900px)"

        );


    function handleBreakpoint() {

        closeAllMenus();

    }


    if (mobileQuery.addEventListener) {

        mobileQuery.addEventListener(

            "change",

            handleBreakpoint

        );

    } else {

        mobileQuery.addListener(

            handleBreakpoint

        );

    }


    /* =============================================
       07. LOGIN / LOGOUT VISIBILITY
    ============================================= */

    const landingObserver =

        new MutationObserver(() => {

            closeAllMenus();

        });


    landingObserver.observe(

        landing,

        {

            attributes: true,

            attributeFilter: ["hidden"]

        }

    );


    landingObserver.observe(

        navigation,

        {

            attributes: true,

            attributeFilter: ["hidden"]

        }

    );


    /* =============================================
       08. ACTIVE SECTION HIGHLIGHT
    ============================================= */

    if ("IntersectionObserver" in window) {

        const desktopLinks =

            navigation.querySelectorAll(

                ".lp4-desktop-links > a"

            );


        const sections = [

            "home",

            "features",

            "feature-notes",

            "feature-pyq",

            "feature-mst",

            "feature-end",

            "feature-practical",
            "feature-viva",
            "study-planner",

            "supported-courses",

            "feature-services",

            "pricing",

            "faq",
            "founder",

            "contact"

        ];


        const sectionObserver =

            new IntersectionObserver(

                entries => {

                    if (!landingActive()) return;


                    entries.forEach(entry => {

                        if (!entry.isIntersecting) {

                            return;

                        }


                        const id = entry.target.id;


                        desktopLinks.forEach(link => {

                            const active =

                                link.getAttribute("href")

                                === "#" + id;


                            link.classList.toggle(

                                "is-active",

                                active

                            );

                        });


                        const academicSection =

                            id === "features" ||

                            id === "study-planner" ||

                            id === "supported-courses" ||

                            (

                                id.startsWith("feature-") &&

                                id !== "feature-services"

                            );


                        exploreButton.classList.toggle(

                            "is-active",

                            academicSection

                        );

                    });

                },

                {

                    rootMargin:

                        "-20% 0px -65% 0px",

                    threshold: 0

                }

            );


        sections.forEach(id => {

            const section =

                document.getElementById(id);


            if (section) {

                sectionObserver.observe(section);

            }

        });

    }


    /* =============================================
       09. HIDE MENUS DURING DIALOG OPENING
    ============================================= */

    const modal =
        document.getElementById("modal");


    if (modal) {

        const modalObserver =

            new MutationObserver(() => {

                if (modal.open) {

                    closeAllMenus();

                }

            });


        modalObserver.observe(

            modal,

            {

                attributes: true,

                attributeFilter: ["open"]

            }

        );

    }


})();
/* =====================================================
   NOTESMATE — LP4.2
   INTERACTIVE DASHBOARD PREVIEW

   Public demonstration only.
   No Firebase reads or writes.
   No persistent student data.
===================================================== */

(() => {

    "use strict";


    /* ELEMENT REFERENCES */

    const hero =
        document.querySelector(".lp4-hero");

    const landing =
        document.getElementById("landing");

    const preview =
        document.getElementById("lp4DashboardPreview");

    const progress =
        document.getElementById("lp4TaskProgress");

    const percentage =
        document.getElementById("lp4TaskPercentage");

    const counter =
        document.getElementById("lp4TaskCount");

    const track =
        document.getElementById("lp4TaskTrack");

    const reset =
        document.getElementById("lp4ResetDemo");


    if (

        !hero ||

        !landing ||

        !preview ||

        !progress ||

        !percentage ||

        !counter ||

        !track ||

        !reset

    ) {

        return;

    }


    /* DEMO TASKS */

    const tasks = Array.from(

        preview.querySelectorAll(

            '.lp4-demo-task input[type="checkbox"]'

        )

    );


    if (!tasks.length) return;


    const reducedMotion = window.matchMedia(

        "(prefers-reduced-motion: reduce)"

    );


    /* =============================================
       01. UPDATE TASK COMPLETION
    ============================================= */

    function updateTaskProgress(animate = true) {

        const completed = tasks.filter(

            task => task.checked

        ).length;


        const total = tasks.length;


        const value = Math.round(

            (completed / total) * 100

        );


        progress.style.transform =

            "scaleX(" + value / 100 + ")";


        percentage.textContent =

            value + "%";


        track.setAttribute(

            "aria-valuenow",

            String(value)

        );


        track.classList.toggle(

            "lp4-complete",

            completed === total

        );


        if (completed === total) {

            counter.textContent =

                "All tasks completed!";

            percentage.style.color =
                "#6ee7b7";

        } else {

            counter.textContent =

                completed +

                " of " +

                total +

                " completed";

            percentage.style.color = "";

        }


        /* PERCENTAGE ANIMATION */

        if (

            animate &&

            !reducedMotion.matches &&

            percentage.animate

        ) {

            percentage.animate(

                [

                    {

                        opacity: .4,

                        transform:
                            "translateY(5px)"

                    },

                    {

                        opacity: 1,

                        transform:
                            "translateY(0)"

                    }

                ],

                {

                    duration: 300,

                    easing: "ease-out"

                }

            );

        }

    }


    /* =============================================
       02. CHECKBOX INTERACTION
    ============================================= */

    tasks.forEach(task => {

        task.addEventListener(

            "change",

            () => {

                updateTaskProgress();


                if (

                    !task.checked ||

                    reducedMotion.matches ||

                    !task.animate

                ) {

                    return;

                }


                task.animate(

                    [

                        {
                            transform: "scale(.8)"
                        },

                        {
                            transform: "scale(1.2)"
                        },

                        {
                            transform: "scale(1)"
                        }

                    ],

                    {

                        duration: 320,

                        easing:
                            "cubic-bezier(.22,1,.36,1)"

                    }

                );

            }

        );

    });


    /* =============================================
       03. RESET DEMO
    ============================================= */

    function resetDemo(animate = true) {

        tasks.forEach(task => {

            task.checked = task.defaultChecked;

        });

        updateTaskProgress(animate);

    }


    reset.addEventListener(

        "click",

        () => resetDemo()

    );


    /* =============================================
       04. BATTERY OPTIMISATION
    ============================================= */

    let heroVisible = false;


    function updateAnimationState() {

        const shouldAnimate =

            heroVisible &&

            !landing.hidden &&

            !document.hidden &&

            !reducedMotion.matches;


        hero.classList.toggle(

            "lp42-active",

            shouldAnimate

        );

    }


    /* PAUSE WHEN HERO IS OFF SCREEN */

    if ("IntersectionObserver" in window) {

        const observer = new IntersectionObserver(

            entries => {

                heroVisible =
                    entries[0].isIntersecting;

                updateAnimationState();

            },

            {

                threshold: 0

            }

        );


        observer.observe(hero);

    } else {

        heroVisible = true;

    }


    /* PAUSE WHEN BROWSER TAB IS INACTIVE */

    document.addEventListener(

        "visibilitychange",

        updateAnimationState

    );


    /* RESPECT ACCESSIBILITY SETTINGS */

    if (reducedMotion.addEventListener) {

        reducedMotion.addEventListener(

            "change",

            updateAnimationState

        );

    }


    /* =============================================
       05. LOGIN AND LOGOUT CLEANUP
    ============================================= */

    const visibilityObserver =

        new MutationObserver(() => {

            updateAnimationState();


            if (landing.hidden) {

                resetDemo(false);

            }

        });


    visibilityObserver.observe(

        landing,

        {

            attributes: true,

            attributeFilter: ["hidden"]

        }

    );


    /* INITIAL RENDER */

    updateTaskProgress(false);

    updateAnimationState();

})();
/* =====================================================
   NOTESMATE — LP4.3
   INTERACTIVE ACADEMIC SHOWCASE

   Public preview only
   No Firebase requests
   No personal information stored
===================================================== */

(() => {

    "use strict";


    const showcase =
        document.querySelector(".lp43-showcase");

    const landing =
        document.getElementById("landing");


    if (!showcase || !landing) return;


    const $ = id =>
        document.getElementById(id);


    const reducedMotion = window.matchMedia(

        "(prefers-reduced-motion: reduce)"

    );


    /* =============================================
       01. ANIMATION HELPER
    ============================================= */

    function animateElement(

        element,

        direction = 1

    ) {

        if (

            !element ||

            !element.animate ||

            reducedMotion.matches

        ) return;


        element.animate(

            [

                {

                    opacity: .25,

                    transform:

                        "translateX(" +

                        (direction * 19) +

                        "px)"

                },

                {

                    opacity: 1,

                    transform:

                        "translateX(0)"

                }

            ],

            {

                duration: 380,

                easing:

                    "cubic-bezier(.22,1,.36,1)"

            }

        );

    }


    /* =============================================
       02. DIGITAL NOTEBOOK
    ============================================= */

    const notes = [

        {

            unit: "UNIT 01 · CELL BIOLOGY",

            title: "The Cell",

            text:

                "The cell is the basic structural and functional unit of life.",

            highlight:

                "Key concept · Cell structure"

        },

        {

            unit: "UNIT 02 · BIOCHEMISTRY",

            title: "Proteins",

            text:

                "Proteins are biological molecules made up of amino acids linked by peptide bonds.",

            highlight:

                "Key concept · Amino acids"

        },

        {

            unit: "UNIT 03 · GENETICS",

            title: "DNA",

            text:

                "DNA stores genetic information and is composed of two complementary strands.",

            highlight:

                "Key concept · Genetic information"

        }

    ];


    let noteIndex = 0;


    function renderNote(direction) {

        const note = notes[noteIndex];


        $("lp43NoteUnit").textContent =
            note.unit;

        $("lp43NoteTitle").textContent =
            note.title;

        $("lp43NoteText").textContent =
            note.text;

        $("lp43NoteHighlight").textContent =
            note.highlight;


        $("lp43NotePage").textContent =

            String(noteIndex + 1).padStart(2, "0")

            + " / "

            + String(notes.length).padStart(2, "0");


        animateElement(

            $("lp43NoteContent"),

            direction

        );

    }


    $("lp43NextNote").addEventListener(

        "click",

        () => {

            noteIndex =

                (noteIndex + 1) % notes.length;

            renderNote(1);

        }

    );


    $("lp43PreviousNote").addEventListener(

        "click",

        () => {

            noteIndex =

                (noteIndex - 1 + notes.length)

                % notes.length;

            renderNote(-1);

        }

    );


    /* =============================================
       03. QUESTION PAPER DEMO
    ============================================= */

    const papers = [

        {

            subject: "Cell Biology",

            section: "SECTION A",

            marks: "05 Marks",

            question:

                "Explain the structure and functions of the cell membrane."

        },

        {

            subject: "Biochemistry",

            section: "SECTION B",

            marks: "10 Marks",

            question:

                "Describe the different levels of protein structure with suitable examples."

        },

        {

            subject: "Genetics",

            section: "SECTION A",

            marks: "05 Marks",

            question:

                "Differentiate between genotype and phenotype."

        },

        {

            subject: "Cell Biology",

            section: "SECTION C",

            marks: "10 Marks",

            question:

                "Describe the major stages of the cell cycle."

        }

    ];


    let paperIndex = 0;


    $("lp43NextPaper").addEventListener(

        "click",

        () => {

            paperIndex =

                (paperIndex + 1) % papers.length;


            const paper = papers[paperIndex];


            $("lp43PaperSubject").textContent =
                paper.subject;

            $("lp43PaperSection").textContent =
                paper.section;

            $("lp43PaperMarks").textContent =
                paper.marks;

            $("lp43PaperQuestion").textContent =
                paper.question;


            const element = $("lp43Paper");


            if (

                reducedMotion.matches ||

                !element.animate

            ) return;


            element.animate(

                [

                    {

                        opacity: .3,

                        transform:

                            "translateY(15px) rotate(-6deg)"

                    },

                    {

                        opacity: 1,

                        transform:

                            "translateY(0) rotate(0)"

                    }

                ],

                {

                    duration: 450,

                    easing:

                        "cubic-bezier(.22,1,.36,1)"

                }

            );

        }

    );


    /* =============================================
       04. MST REVISION CHECKLIST
    ============================================= */

    const mstTasks = Array.from(

        showcase.querySelectorAll(

            '.lp43-mst-list input[type="checkbox"]'

        )

    );


    function updateMstProgress() {

        const completed = mstTasks.filter(

            task => task.checked

        ).length;


        const total = mstTasks.length;

        if (!total) return;


        const percentage = Math.round(

            completed / total * 100

        );


        const ring = $("lp43MstRing");


        ring.style.background =

            "conic-gradient(" +

            (percentage === 100

                ? "#6ee7b7"

                : "#facc73")

            + " "

            + percentage

            + "%, #34394e 0)";


        $("lp43MstPercentage").textContent =

            percentage + "%";


        $("lp43MstPercentage").style.color =

            percentage === 100

                ? "#6ee7b7"

                : "#facc73";


        $("lp43MstCount").textContent =

            percentage === 100

                ? "All topics revised!"

                : completed +

                " of " +

                total +

                " topics revised";


        if (

            !reducedMotion.matches &&

            ring.animate

        ) {

            ring.animate(

                [

                    {
                        transform: "scale(.93)"
                    },

                    {
                        transform: "scale(1.06)"
                    },

                    {
                        transform: "scale(1)"
                    }

                ],

                {

                    duration: 350,

                    easing: "ease-out"

                }

            );

        }

    }


    mstTasks.forEach(task => {

        task.addEventListener(

            "change",

            updateMstProgress

        );

    });


    $("lp43MstReset").addEventListener(

        "click",

        () => {

            mstTasks.forEach(task => {

                task.checked =
                    task.defaultChecked;

            });

            updateMstProgress();

        }

    );


    /* =============================================
       05. END SEM FLASHCARDS
    ============================================= */

    const flashcards = [

        {

            question:

                "What is the function of mitochondria?",

            answer:

                "Mitochondria produce much of the cell's ATP through cellular respiration."

        },

        {

            question:

                "What is an enzyme?",

            answer:

                "An enzyme is a biological catalyst that increases the rate of a chemical reaction."

        },

        {

            question:

                "What is osmosis?",

            answer:

                "Osmosis is the net movement of water across a selectively permeable membrane from higher to lower water potential."

        },

        {

            question:

                "What is the role of ribosomes?",

            answer:

                "Ribosomes synthesise proteins by translating the genetic information carried by messenger RNA."

        }

    ];


    let flashIndex = 0;

    const flashcard = $("lp43Flashcard");

    const flashFront =

        flashcard.querySelector(

            ".lp43-flash-face"

        );

    const flashBack =

        flashcard.querySelector(

            ".lp43-flash-back"

        );


    function setFlashState(flipped) {

        flashcard.classList.toggle(

            "is-flipped",

            flipped

        );


        flashcard.setAttribute(

            "aria-pressed",

            String(flipped)

        );


        flashFront.setAttribute(

            "aria-hidden",

            String(flipped)

        );


        flashBack.setAttribute(

            "aria-hidden",

            String(!flipped)

        );

    }


    flashcard.addEventListener(

        "click",

        () => {

            setFlashState(

                !flashcard.classList.contains(

                    "is-flipped"

                )

            );

        }

    );


    $("lp43NextFlash").addEventListener(

        "click",

        () => {

            flashIndex =

                (flashIndex + 1) %

                flashcards.length;


            setFlashState(false);


            $("lp43FlashQuestion").textContent =

                flashcards[flashIndex].question;


            $("lp43FlashAnswer").textContent =

                flashcards[flashIndex].answer;


            animateElement(flashcard);

        }

    );


    /* =============================================
       06. INTERACTIVE VIVA
    ============================================= */

    const vivaQuestions = [

        {

            question:

                "What is the basic unit of life?",

            answer:

                "The cell is the basic structural and functional unit of life."

        },

        {

            question:

                "What is the full form of DNA?",

            answer:

                "DNA stands for Deoxyribonucleic Acid."

        },

        {

            question:

                "What is the function of haemoglobin?",

            answer:

                "Haemoglobin transports oxygen in the blood."

        }

    ];


    let vivaIndex = 0;

    const vivaButton = $("lp43VivaButton");

    const answerBox = $("lp43VivaAnswerBox");


    vivaButton.addEventListener(

        "click",

        () => {

            if (answerBox.hidden) {

                answerBox.hidden = false;

                vivaButton.textContent =

                    "Next Question →";

                return;

            }


            vivaIndex =

                (vivaIndex + 1) %

                vivaQuestions.length;


            const current =

                vivaQuestions[vivaIndex];


            answerBox.hidden = true;


            $("lp43VivaQuestion").textContent =

                current.question;


            $("lp43VivaAnswer").textContent =

                current.answer;


            $("lp43VivaCount").textContent =

                String(vivaIndex + 1)

                    .padStart(2, "0")

                + " / "

                + String(vivaQuestions.length)

                    .padStart(2, "0");


            vivaButton.textContent =

                "Reveal Answer";


            animateElement(

                $("lp43VivaQuestion")

            );

        }

    );


    /* =============================================
       07. SCROLL REVEAL SYSTEM
    ============================================= */

    const revealSections =

        showcase.querySelectorAll(

            ".lp43-reveal"

        );


    if (

        "IntersectionObserver" in window &&

        !reducedMotion.matches

    ) {

        const revealObserver =

            new IntersectionObserver(

                entries => {

                    entries.forEach(entry => {

                        if (!entry.isIntersecting) {

                            return;

                        }


                        entry.target.classList.remove(

                            "lp43-waiting"

                        );


                        entry.target.classList.add(

                            "lp43-entered"

                        );


                        revealObserver.unobserve(

                            entry.target

                        );

                    });

                },

                {

                    threshold: .05,

                    rootMargin:

                        "0px 0px -30px 0px"

                }

            );


        revealSections.forEach(section => {

            section.classList.add(

                "lp43-waiting"

            );

            revealObserver.observe(section);

        });

    }


    /* =============================================
       08. OFF-SCREEN BATTERY OPTIMISATION
    ============================================= */

    const practicalSection =

        $("feature-practical");


    let practicalVisible = false;


    function updatePracticalAnimation() {

        practicalSection.classList.toggle(

            "lp43-visible",

            practicalVisible &&

            !document.hidden &&

            !landing.hidden &&

            !reducedMotion.matches

        );

    }


    if ("IntersectionObserver" in window) {

        const practicalObserver =

            new IntersectionObserver(

                entries => {

                    practicalVisible =

                        entries[0].isIntersecting;

                    updatePracticalAnimation();

                },

                {
                    threshold: 0
                }

            );


        practicalObserver.observe(

            practicalSection

        );

    }


    document.addEventListener(

        "visibilitychange",

        updatePracticalAnimation

    );


    if (reducedMotion.addEventListener) {

        reducedMotion.addEventListener(

            "change",

            updatePracticalAnimation

        );

    }


    /* INITIALISE */

    updateMstProgress();

})();
/* =====================================================
   NOTESMATE — LP4.4
   INTERACTIVE STUDY PLANNER AND COURSES

   Public demonstration only.
   Independent from Firebase student data.
===================================================== */

(() => {

    "use strict";


    const $ = id =>
        document.getElementById(id);


    const landing = $("landing");

    const planner = $("study-planner");

    const courseSection = $("supported-courses");

    const form = $("lp44DemoForm");

    const taskInput = $("lp44TaskInput");

    const deadlineInput = $("lp44Deadline");

    const taskList = $("lp44TaskList");

    const status = $("lp44TaskStatus");


    if (

        !landing ||

        !planner ||

        !courseSection ||

        !form ||

        !taskInput ||

        !deadlineInput ||

        !taskList ||

        !status

    ) {

        return;

    }


    const reducedMotion = window.matchMedia(

        "(prefers-reduced-motion: reduce)"

    );


    /* =============================================
       01. DEMO CONFIGURATION
    ============================================= */

    const MAX_TASKS = 8;

    let tasks = [];

    let taskId = 0;

    let deadlineTimer = null;

    let plannerVisible = false;


    /* =============================================
       02. SAFE ELEMENT CREATION
    ============================================= */

    function create(tag, className, text) {

        const element =
            document.createElement(tag);


        if (className) {

            element.className = className;

        }


        if (text !== undefined) {

            element.textContent = text;

        }


        return element;

    }


    /* =============================================
       03. DATE AND TIME HELPERS
    ============================================= */

    function pad(number) {

        return String(number).padStart(2, "0");

    }


    function localInputValue(date) {

        return (

            date.getFullYear() +

            "-" +

            pad(date.getMonth() + 1) +

            "-" +

            pad(date.getDate()) +

            "T" +

            pad(date.getHours()) +

            ":" +

            pad(date.getMinutes())

        );

    }


    function setDefaultDeadline() {

        const nextHour =

            new Date(Date.now() + 3600000);


        deadlineInput.value =

            localInputValue(nextHour);


        deadlineInput.min =

            localInputValue(new Date());

    }


    function formatDeadline(timestamp) {

        return new Date(timestamp).toLocaleString(

            "en-IN",

            {

                day: "numeric",

                month: "short",

                hour: "numeric",

                minute: "2-digit",

                hour12: true

            }

        );

    }


    /* =============================================
       04. STATUS MESSAGES
    ============================================= */

    function setStatus(message, type = "normal") {

        status.textContent = message;

        status.dataset.state = type;

    }


    /* =============================================
       05. SAMPLE TASKS
    ============================================= */

    function makeTask(title, hours, completed) {

        return {

            id: ++taskId,

            title,

            deadline:

                Date.now() +

                hours * 60 * 60 * 1000,

            completed

        };

    }


    function resetPlanner() {

        tasks = [

            makeTask(

                "Revise Cell Biology",

                2,

                true

            ),

            makeTask(

                "Complete practical file",

                4,

                true

            ),

            makeTask(

                "Solve previous year questions",

                6,

                false

            ),

            makeTask(

                "Prepare for viva",

                24,

                false

            )

        ];


        form.reset();

        setDefaultDeadline();

        setStatus("");

        renderTasks();

    }


    /* =============================================
       06. PROGRESS CALCULATION
    ============================================= */

    function updateProgress() {

        const total = tasks.length;


        const completed = tasks.filter(

            task => task.completed

        ).length;


        const pending = total - completed;


        const percentage = total

            ? Math.round(completed / total * 100)

            : 0;


        const progressRing =
            $("lp44ProgressRing");


        progressRing.style.strokeDashoffset =

            String(100 - percentage);


        progressRing.classList.toggle(

            "lp44-finished",

            percentage === 100

        );


        $("lp44Percentage").textContent =

            percentage + "%";


        $("lp44Completed").textContent =

            String(completed);


        $("lp44Pending").textContent =

            String(pending);


        $("lp44ProgressSummary").textContent =

            completed +

            " of " +

            total +

            " tasks completed";


        let message = "Let's get started!";


        if (percentage === 100) {

            message = "Excellent work!";

        } else if (percentage >= 75) {

            message = "Almost there!";

        } else if (percentage >= 50) {

            message = "Keep going!";

        } else if (percentage > 0) {

            message = "Great start!";

        }


        $("lp44Motivation").textContent =

            message;

    }


    /* =============================================
       07. TASK DEADLINE APPEARANCE
    ============================================= */

    function updateTaskAppearance(

        row,

        task,

        deadline

    ) {

        const overdue =

            !task.completed &&

            task.deadline <= Date.now();


        row.classList.toggle(

            "is-completed",

            task.completed

        );


        row.classList.toggle(

            "is-overdue",

            overdue

        );


        if (task.completed) {

            deadline.textContent =

                "Completed ✓";

        } else if (overdue) {

            deadline.textContent =

                "Overdue · " +

                formatDeadline(task.deadline);

        } else {

            deadline.textContent =

                "Due · " +

                formatDeadline(task.deadline);

        }

    }


    /* =============================================
       08. LOW BATTERY DEADLINE UPDATES
    ============================================= */

    function scheduleDeadlineUpdate() {

        clearTimeout(deadlineTimer);

        deadlineTimer = null;


        if (

            landing.hidden ||

            document.hidden ||

            !plannerVisible

        ) return;


        const now = Date.now();


        const upcoming = tasks.filter(

            task =>

                !task.completed &&

                task.deadline > now

        );


        if (!upcoming.length) return;


        const nearest = Math.min(

            ...upcoming.map(task => task.deadline)

        );


        const delay = Math.min(

            nearest - now + 100,

            2147483647

        );


        deadlineTimer = setTimeout(

            refreshDeadlines,

            delay

        );

    }


    function refreshDeadlines() {

        taskList.querySelectorAll(

            "[data-demo-id]"

        ).forEach(row => {

            const task = tasks.find(

                item =>

                    item.id ===

                    Number(row.dataset.demoId)

            );


            const deadline =

                row.querySelector("small");


            if (task && deadline) {

                updateTaskAppearance(

                    row,

                    task,

                    deadline

                );

            }

        });


        scheduleDeadlineUpdate();

    }


    /* =============================================
       09. CREATE INDIVIDUAL TASK
    ============================================= */

    function createTaskRow(task) {

        const row = create(

            "div",

            "lp44-task-row"

        );


        row.dataset.demoId = String(task.id);


        const checkbox = create("input");

        checkbox.type = "checkbox";

        checkbox.checked = task.completed;


        checkbox.setAttribute(

            "aria-label",

            "Complete " + task.title

        );


        const details = create(

            "div",

            "lp44-task-details"

        );


        const title = create(

            "strong",

            "",

            task.title

        );


        const deadline = create("small");


        const deleteButton = create(

            "button",

            "lp44-delete-task",

            "×"

        );


        deleteButton.type = "button";


        deleteButton.setAttribute(

            "aria-label",

            "Delete " + task.title

        );


        details.append(title, deadline);

        row.append(

            checkbox,

            details,

            deleteButton

        );


        updateTaskAppearance(

            row,

            task,

            deadline

        );


        /* COMPLETE TASK */

        checkbox.addEventListener(

            "change",

            () => {

                task.completed = checkbox.checked;


                updateTaskAppearance(

                    row,

                    task,

                    deadline

                );


                updateProgress();

                scheduleDeadlineUpdate();


                if (

                    task.completed &&

                    !reducedMotion.matches &&

                    checkbox.animate

                ) {

                    checkbox.animate(

                        [

                            {
                                transform: "scale(.8)"
                            },

                            {
                                transform: "scale(1.25)"
                            },

                            {
                                transform: "scale(1)"
                            }

                        ],

                        {

                            duration: 350,

                            easing: "ease-out"

                        }

                    );

                }


                setStatus(

                    task.completed

                        ? "Demo task completed."

                        : "Demo task reopened.",

                    "success"

                );

            }

        );


        /* DELETE TASK */

        deleteButton.addEventListener(

            "click",

            () => {

                tasks = tasks.filter(

                    item => item.id !== task.id

                );


                row.remove();

                updateProgress();

                scheduleDeadlineUpdate();


                if (!tasks.length) {

                    renderTasks();

                }


                setStatus(

                    "Demo task removed.",

                    "success"

                );

            }

        );


        return row;

    }


    /* =============================================
       10. RENDER TASKS
    ============================================= */

    function renderTasks() {

        taskList.replaceChildren();


        if (!tasks.length) {

            taskList.append(

                create(

                    "div",

                    "lp44-empty",

                    "No tasks yet. Add your first study goal."

                )

            );

        } else {

            const fragment =

                document.createDocumentFragment();


            tasks.forEach(task => {

                fragment.append(

                    createTaskRow(task)

                );

            });


            taskList.append(fragment);

        }


        updateProgress();

        scheduleDeadlineUpdate();

    }


    /* =============================================
       11. ADD NEW DEMO TASK
    ============================================= */

    form.addEventListener(

        "submit",

        event => {

            event.preventDefault();


            const title = taskInput.value.trim();


            const deadline =

                new Date(deadlineInput.value);


            if (!title || title.length > 80) {

                setStatus(

                    "Please enter a valid task name.",

                    "error"

                );

                return;

            }


            if (

                !Number.isFinite(deadline.getTime()) ||

                deadline.getTime() <= Date.now()

            ) {

                setStatus(

                    "Please select a future deadline.",

                    "error"

                );

                return;

            }


            if (tasks.length >= MAX_TASKS) {

                setStatus(

                    "Demo limit reached. Remove a task or reset the demo.",

                    "error"

                );

                return;

            }


            const task = {

                id: ++taskId,

                title,

                deadline: deadline.getTime(),

                completed: false

            };


            tasks.unshift(task);


            if (tasks.length === 1) {

                taskList.replaceChildren();

            }


            taskList.prepend(

                createTaskRow(task)

            );


            taskList.scrollTop = 0;


            updateProgress();

            scheduleDeadlineUpdate();


            taskInput.value = "";

            setDefaultDeadline();


            setStatus(

                "Demo task added successfully.",

                "success"

            );

        }

    );


    $("lp44ResetPlanner").addEventListener(

        "click",

        resetPlanner

    );


    /* =============================================
       12. COURSE PREVIEW
    ============================================= */

    const courses = [

        "B.Sc. Biotechnology",

        "B.Sc. Microbiology",

        "B.E. Biotechnology",

        "B.E. Computer Science and Engineering (CSE)",

        "B.E. Aerospace Engineering"

    ];


    const courseCards = Array.from(

        courseSection.querySelectorAll(

            "[data-lp44-course]"

        )

    );


    const semesterButtons = Array.from(

        courseSection.querySelectorAll(

            "[data-lp44-sem]"

        )

    );


    let selectedCourse = 0;

    let selectedSemester = "1";


    function updateCoursePreview() {

        const courseName = $("lp44CourseName");


        courseName.textContent =

            courses[selectedCourse];


        $("lp44SelectionStatus").textContent =

            "Previewing Semester " +

            selectedSemester;


        courseCards.forEach(card => {

            card.setAttribute(

                "aria-pressed",

                String(

                    Number(card.dataset.lp44Course)

                    === selectedCourse

                )

            );

        });


        semesterButtons.forEach(button => {

            button.setAttribute(

                "aria-pressed",

                String(

                    button.dataset.lp44Sem

                    === selectedSemester

                )

            );

        });


        if (

            !reducedMotion.matches &&

            courseName.animate

        ) {

            courseName.animate(

                [

                    {

                        opacity: .2,

                        transform:
                            "translateY(12px)"

                    },

                    {

                        opacity: 1,

                        transform:
                            "translateY(0)"

                    }

                ],

                {

                    duration: 400,

                    easing:

                        "cubic-bezier(.22,1,.36,1)"

                }

            );

        }

    }


    /* COURSE CARD SELECTION */

    courseCards.forEach(card => {

        card.addEventListener(

            "click",

            () => {

                const index =

                    Number(card.dataset.lp44Course);


                if (

                    !Number.isInteger(index) ||

                    index < 0 ||

                    index >= courses.length

                ) return;


                selectedCourse = index;

                updateCoursePreview();


                $("lp44SemesterPreview")

                    .scrollIntoView({

                        behavior:

                            reducedMotion.matches

                                ? "instant"

                                : "smooth",

                        block: "nearest"

                    });

            }

        );

    });


    /* SEMESTER SELECTION */

    semesterButtons.forEach(button => {

        button.addEventListener(

            "click",

            () => {

                const semester =

                    button.dataset.lp44Sem;


                if (

                    !["1", "2", "3", "4"]

                        .includes(semester)

                ) return;


                selectedSemester = semester;

                updateCoursePreview();

            }

        );

    });


    /* =============================================
       13. SCROLL ENTRANCE ANIMATIONS
    ============================================= */

    const sections = document.querySelectorAll(

        ".lp44-reveal"

    );


    if (

        "IntersectionObserver" in window &&

        !reducedMotion.matches

    ) {

        const observer =

            new IntersectionObserver(

                entries => {

                    entries.forEach(entry => {

                        if (!entry.isIntersecting) {

                            return;

                        }


                        entry.target.classList.remove(

                            "lp44-waiting"

                        );


                        entry.target.classList.add(

                            "lp44-visible"

                        );


                        observer.unobserve(

                            entry.target

                        );

                    });

                },

                {

                    threshold: .03,

                    rootMargin:

                        "0px 0px -20px 0px"

                }

            );


        sections.forEach(section => {

            section.classList.add(

                "lp44-waiting"

            );

            observer.observe(section);

        });

    }


    /* =============================================
       14. VISIBILITY OPTIMISATION
    ============================================= */

    if ("IntersectionObserver" in window) {

        const plannerObserver =

            new IntersectionObserver(

                entries => {

                    plannerVisible =

                        entries[0].isIntersecting;


                    if (plannerVisible) {

                        refreshDeadlines();

                    } else {

                        clearTimeout(deadlineTimer);

                    }

                },

                {

                    threshold: 0

                }

            );


        plannerObserver.observe(planner);

    } else {

        plannerVisible = true;

    }


    document.addEventListener(

        "visibilitychange",

        () => {

            if (document.hidden) {

                clearTimeout(deadlineTimer);

            } else {

                refreshDeadlines();

            }

        }

    );


    /* CLEAR DEMO WHEN ENTERING STUDENT PORTAL */

    const landingObserver =

        new MutationObserver(() => {

            if (landing.hidden) {

                clearTimeout(deadlineTimer);

                resetPlanner();

                selectedCourse = 0;

                selectedSemester = "1";

                updateCoursePreview();

            } else {

                refreshDeadlines();

            }

        });


    landingObserver.observe(

        landing,

        {

            attributes: true,

            attributeFilter: ["hidden"]

        }

    );


    /* INITIALISE */

    resetPlanner();

})();
/* =====================================================
   NOTESMATE — LP4.5
   PREMIUM PRICING CONTROLLER

   No payment processing.
   No Firebase writes.
   No membership activation.
===================================================== */

(() => {

    "use strict";


    /* ELEMENT REFERENCES */

    const pricing =
        document.getElementById("pricing");

    const landing =
        document.getElementById("landing");

    const premiumCard =
        document.querySelector(".lp45-premium");
    if (

        !pricing ||

        !landing ||

        !premiumCard

    ) {

        return;

    }
    /* ACCESSIBILITY AND DEVICE SETTINGS */

    const reducedMotion = window.matchMedia(

        "(prefers-reduced-motion: reduce)"

    );


    const mobileQuery = window.matchMedia(

        "(max-width: 740px)"

    );


    /* =============================================
       01. STAGGERED BENEFIT ANIMATIONS
    ============================================= */

    pricing.querySelectorAll(

        ".lp45-benefits"

    ).forEach(list => {

        list.querySelectorAll("li").forEach(

            (item, index) => {

                item.style.setProperty(

                    "--benefit-index",

                    String(index)

                );

            }

        );

    });
    /* =============================================
       03. BENEFIT EXPLANATION ACCORDION
    ============================================= */

    const explanations = Array.from(

        pricing.querySelectorAll(

            ".lp45-explanations details"

        )

    );


    explanations.forEach(item => {

        item.addEventListener(

            "toggle",

            () => {

                if (!item.open) return;


                explanations.forEach(other => {

                    if (other !== item) {

                        other.open = false;

                    }

                });

            }

        );

    });


    /* =============================================
       04. SCROLL ENTRANCE ANIMATIONS
    ============================================= */

    const revealElements = pricing.querySelectorAll(

        ".lp45-reveal"

    );


    if (

        "IntersectionObserver" in window &&

        !reducedMotion.matches

    ) {

        const revealObserver =

            new IntersectionObserver(

                entries => {

                    entries.forEach(entry => {

                        if (!entry.isIntersecting) {

                            return;

                        }


                        entry.target.classList.remove(

                            "lp45-waiting"

                        );


                        entry.target.classList.add(

                            "lp45-entered"

                        );


                        revealObserver.unobserve(

                            entry.target

                        );

                    });

                },

                {

                    threshold: .035,

                    rootMargin:

                        "0px 0px -25px 0px"

                }

            );


        revealElements.forEach(element => {

            element.classList.add(

                "lp45-waiting"

            );


            revealObserver.observe(element);

        });

    }


    /* =============================================
       05. PREMIUM ANIMATION PERFORMANCE
    ============================================= */

    let premiumVisible = false;


    function updatePremiumAnimation() {

        const shouldAnimate =

            premiumVisible &&

            !document.hidden &&

            !landing.hidden &&

            !reducedMotion.matches;


        premiumCard.classList.toggle(

            "lp45-in-view",

            shouldAnimate

        );

    }


    /* ONLY ANIMATE WHEN CARD IS VISIBLE */

    if ("IntersectionObserver" in window) {

        const premiumObserver =

            new IntersectionObserver(

                entries => {

                    premiumVisible =

                        entries[0].isIntersecting;


                    updatePremiumAnimation();

                },

                {

                    threshold: 0

                }

            );


        premiumObserver.observe(premiumCard);

    }


    /* PAUSE WHEN BROWSER TAB IS INACTIVE */

    document.addEventListener(

        "visibilitychange",

        updatePremiumAnimation

    );


    /* REDUCED MOTION CHANGES */

    if (reducedMotion.addEventListener) {

        reducedMotion.addEventListener(

            "change",

            updatePremiumAnimation

        );

    }


    /* STOP AFTER LOGIN */

    const landingObserver =

        new MutationObserver(() => {

            updatePremiumAnimation();


            if (landing.hidden) {

                explanations.forEach(item => {

                    item.open = false;

                });

            }

        });


    landingObserver.observe(

        landing,

        {

            attributes: true,

            attributeFilter: ["hidden"]

        }

    );


    /* INITIALISE */

    updatePremiumAnimation();

})();
/* =====================================================
   NOTESMATE — LP4.6
   SERVICE ESTIMATOR AND FAQ CONTROLLER

   No payments
   No Firebase writes
   No order submission
===================================================== */

(() => {

    "use strict";


    const $ = id =>
        document.getElementById(id);


    const reducedMotion = window.matchMedia(

        "(prefers-reduced-motion: reduce)"

    );

    /* =============================================
       05. FAQ DATABASE
    ============================================= */

    const questions = [

        {

            category: "general",

            question: "What is NotesMate?",

            answer:

                "NotesMate is an independent student-built academic platform that brings digital notes, previous year questions, exam preparation, practical resources and study planning into one personalised workspace."

        },

        {

            category: "general",

            question: "Who created NotesMate?",

            answer:

                "NotesMate was created and independently developed by Harsh Ranjan, a Biotechnology student at Chandigarh University."

        },

        {

            category: "general",

            question: "Is NotesMate an official university platform?",

            answer:

                "No. NotesMate is an independent student initiative and is not an official platform of Chandigarh University."

        },

        {

            category: "general",

            question: "Can I use NotesMate on my mobile phone?",

            answer:

                "NotesMate is designed for modern browsers on Android phones, iPhones, tablets, Windows laptops and MacBooks."

        },

        {

            category: "account",

            question: "How do I create a NotesMate account?",

            answer:

                "Select Sign In, continue with Google and choose your course and semester to personalise your student workspace."

        },

        {

            category: "account",

            question: "Can I change my display name and profile photo?",

            answer:

                "Open Personal Settings from your student workspace to manage your display name and profile photo."

        },

        {

            category: "account",

            question: "Can I change my registered email address?",

            answer:

                "Your account email is linked to the Google account used for authentication and cannot be edited through Personal Settings."

        },

        {

            category: "account",

            question: "Can I change my course or semester?",

            answer:

                "Yes. Open Change Course from your student sidebar and select your updated course and semester."

        },

        {

            category: "account",

            question: "Are my daily tasks private?",

            answer:

                "Daily Tasks are stored under your individual signed-in student account. The landing page task demonstration is temporary and separate from your account."

        },

        {

            category: "academic",

            question: "Which courses are supported?",

            answer:

                "NotesMate currently supports B.Sc. Biotechnology, B.Sc. Microbiology, B.E. Biotechnology, B.E. Computer Science and Engineering and B.E. Aerospace Engineering."

        },

        {

            category: "academic",

            question: "Which semesters are available?",

            answer:

                "The current course selection supports semesters 1, 2, 3 and 4."

        },

        {

            category: "academic",

            question: "What study materials are available?",

            answer:

                "NotesMate has sections for digital notes, previous year questions, MST preparation, end-semester questions, practical experiments and viva questions."

        },

        {

            category: "academic",

            question: "Is every subject and unit available?",

            answer:

                "Academic content is being added progressively. Availability depends on your course, semester, subject and unit."

        },

        {

            category: "academic",

            question: "Can I manage my study deadlines?",

            answer:

                "Yes. The Daily Task Manager lets you create study tasks, select deadlines, mark tasks complete and monitor your progress."

        },

        {

            category: "academic",

            question: "Can I request missing study material?",

            answer:

                "A resource request interface is planned for collecting missing material requests. Submission remains unavailable until the request system is connected."

        },

        {

            category: "premium",

            question: "Is NotesMate free to use?",

            answer:

                "You can join NotesMate for free. The Free plan is designed to include selected academic resources and personal productivity tools."

        },

        {

            category: "premium",

            question: "How much does NotesMate Premium cost?",

            answer:

                "The planned Premium subscription is ₹119 per month. Payments and membership activation are not currently enabled."

        },

        {

            category: "premium",

            question: "What will Premium include?",

            answer:

                "Premium is planned to include complete available digital notes, PYQs, MST questions, end-semester questions and important viva resources."

        },

        {

            category: "premium",

            question: "Can I purchase Premium right now?",

            answer:

                "No. Premium membership is currently under development. The pricing section displays the planned subscription benefits."

        },

        {

            category: "services",

            question: "What are Service Orders?",

            answer:

                "Service Orders provide formatting, transcription and writing support based on your supplied academic material."

        },

        {

            category: "services",

            question: "Are Service Orders included in Premium?",

            answer:

                "No. Service Orders are charged separately from Free and Premium membership plans."

        },

        {

            category: "services",

            question: "How much does assignment writing support cost?",

            answer:

                "Assignment writing support starts at ₹249 per assignment. Diagrams cost ₹5 each, and urgent assignment requests carry an additional ₹99 charge, subject to availability."

        },

        {

            category: "services",

            question: "How much do class notes and custom notes cost?",

            answer:

                "Class notes start at ₹149 per unit. Custom notes are priced at ₹7 per page, with a minimum of 5 and maximum of 50 pages per request."

        },

        {

            category: "services",

            question: "How much does lab file writing support cost?",

            answer:

                "Lab file writing support starts at ₹19 per experiment, based on your own supplied observations and experiment material."

        },

        {

            category: "services",

            question: "Do you provide online and offline services?",

            answer:

                "Depending on the selected service and availability, digital PDF or Word delivery and handwritten physical handover can be arranged."

        },

        {

            category: "services",

            question: "Does opening WhatsApp confirm my order?",

            answer:

                "No. Opening WhatsApp prepares your request. Send the message and wait for confirmation of availability and the final quote."

        },

        {

            category: "services",

            question: "Can I request urgent delivery?",

            answer:

                "Urgent delivery depends on availability. Assignment requests have an additional ₹99 urgency charge. Other urgent requirements can be discussed before confirmation."

        },

        {

            category: "services",

            question: "Is professional PPT making available?",

            answer:

                "Professional PPT Making is currently listed as a coming-soon service."

        },

        {

            category: "services",

            question: "Will NotesMate complete graded work on my behalf?",

            answer:

                "No. NotesMate provides formatting, transcription and academic support based on your own work. It does not complete graded submissions on someone else's behalf."

        }

    ];


    /* =============================================
       06. FAQ CONTROLS
    ============================================= */

    const search = $("lp46FaqSearch");

    const clearSearch = $("lp46ClearSearch");

    const faqList = $("lp46FaqList");

    const count = $("lp46FaqCount");

    const empty = $("lp46EmptySearch");

    const resetSearch = $("lp46ResetSearch");

    const showMore = $("lp46ShowMore");

    const moreLabel = $("lp46MoreLabel");


    const filters = Array.from(

        document.querySelectorAll(

            "[data-lp46-filter]"

        )

    );


    let activeCategory = "all";

    let expanded = false;

    const visibleLimit = 7;


    /* SAFE ELEMENT CREATION */

    function create(tag, className, text) {

        const element =

            document.createElement(tag);


        if (className) {

            element.className = className;

        }


        if (text !== undefined) {

            element.textContent = text;

        }


        return element;

    }


    /* =============================================
       07. FAQ ACCORDION
    ============================================= */

    function setQuestionState(item, open) {

        const button = item.querySelector(

            ".lp46-faq-question"

        );


        const answer = item.querySelector(

            ".lp46-faq-answer"

        );


        item.classList.toggle(

            "is-open",

            open

        );


        button.setAttribute(

            "aria-expanded",

            String(open)

        );


        answer.setAttribute(

            "aria-hidden",

            String(!open)

        );

    }


    function createQuestion(item, index) {

        const article = create(

            "article",

            "lp46-faq-item"

        );


        const button = create(

            "button",

            "lp46-faq-question"

        );


        button.type = "button";


        const answerId =

            "lp46Answer" + index;


        button.setAttribute(

            "aria-expanded",

            "false"

        );


        button.setAttribute(

            "aria-controls",

            answerId

        );


        const title = create(

            "span",

            "",

            item.question

        );


        const icon = create(

            "span",

            "lp46-question-icon",

            "+"

        );


        icon.setAttribute(

            "aria-hidden",

            "true"

        );


        button.append(title, icon);


        const answer = create(

            "div",

            "lp46-faq-answer"

        );


        answer.id = answerId;


        answer.setAttribute(

            "aria-hidden",

            "true"

        );


        const inner = create(

            "div",

            "lp46-answer-inner"

        );


        inner.append(

            create("p", "", item.answer)

        );


        answer.append(inner);

        article.append(button, answer);


        button.addEventListener(

            "click",

            () => {

                const shouldOpen =

                    !article.classList.contains(

                        "is-open"

                    );


                faqList.querySelectorAll(

                    ".lp46-faq-item.is-open"

                ).forEach(other => {

                    setQuestionState(

                        other,

                        false

                    );

                });


                setQuestionState(

                    article,

                    shouldOpen

                );

            }

        );


        return article;

    }


    /* =============================================
       08. SEARCH AND FILTER
    ============================================= */

    function renderFaq() {

        const keyword =

            search.value.trim().toLowerCase();


        const words = keyword

            .split(/\s+/)

            .filter(Boolean);


        const results = questions.filter(item => {

            const categoryMatches =

                activeCategory === "all" ||

                item.category === activeCategory;


            const searchableText =

                (

                    item.question +

                    " " +

                    item.answer +

                    " " +

                    item.category

                ).toLowerCase();


            const keywordMatches = words.every(

                word => searchableText.includes(word)

            );


            return categoryMatches && keywordMatches;

        });


        const displayed =

            expanded || keyword

                ? results

                : results.slice(0, visibleLimit);


        faqList.replaceChildren();


        const fragment =

            document.createDocumentFragment();


        displayed.forEach((item, index) => {

            fragment.append(

                createQuestion(item, index)

            );

        });


        faqList.append(fragment);


        count.textContent =

            "Showing " +

            displayed.length +

            " of " +

            results.length +

            " questions";


        empty.hidden = results.length !== 0;


        clearSearch.hidden = !search.value;


        showMore.hidden =

            results.length <= visibleLimit ||

            Boolean(keyword);


        showMore.setAttribute(

            "aria-expanded",

            String(expanded)

        );


        moreLabel.textContent = expanded

            ? "Show fewer questions"

            : "View all questions (" +

            results.length +

            ")";


        filters.forEach(button => {

            button.setAttribute(

                "aria-pressed",

                String(

                    button.dataset.lp46Filter

                    === activeCategory

                )

            );

        });

    }


    /* =============================================
       09. FAQ EVENT LISTENERS
    ============================================= */

    if (

        search && clearSearch && faqList &&

        count && empty && resetSearch &&

        showMore && moreLabel

    ) {

        search.addEventListener(

            "input",

            () => {

                expanded = false;

                renderFaq();

            }

        );


        clearSearch.addEventListener(

            "click",

            () => {

                search.value = "";

                expanded = false;

                renderFaq();

                search.focus();

            }

        );


        resetSearch.addEventListener(

            "click",

            () => {

                activeCategory = "all";

                search.value = "";

                expanded = false;

                renderFaq();

                search.focus();

            }

        );


        filters.forEach(button => {

            button.addEventListener(

                "click",

                () => {

                    activeCategory =

                        button.dataset.lp46Filter;


                    expanded = false;

                    renderFaq();

                }

            );

        });


        showMore.addEventListener(

            "click",

            () => {

                expanded = !expanded;

                renderFaq();


                if (!expanded) {

                    showMore.scrollIntoView({

                        behavior:

                            reducedMotion.matches

                                ? "instant"

                                : "smooth",

                        block: "nearest"

                    });

                }

            }

        );


        renderFaq();

    }


    /* =============================================
       10. SCROLL REVEAL ANIMATIONS
    ============================================= */

    const revealElements =

        document.querySelectorAll(

            ".lp46-reveal"

        );


    if (

        "IntersectionObserver" in window &&

        !reducedMotion.matches

    ) {

        const observer =

            new IntersectionObserver(

                entries => {

                    entries.forEach(entry => {

                        if (!entry.isIntersecting) {

                            return;

                        }


                        entry.target.classList.remove(

                            "lp46-waiting"

                        );


                        entry.target.classList.add(

                            "lp46-entered"

                        );


                        observer.unobserve(

                            entry.target

                        );

                    });

                },

                {

                    threshold: .025,

                    rootMargin:

                        "0px 0px -20px 0px"

                }

            );


        revealElements.forEach(element => {

            element.classList.add(

                "lp46-waiting"

            );


            observer.observe(element);

        });

    }


    /* =============================================
       11. CLEAR PUBLIC PREVIEW AFTER LOGIN
    ============================================= */

    const landing = $("landing");


    if (landing) {

        const landingObserver =

            new MutationObserver(() => {

                if (!landing.hidden) return;


                if (search && faqList) {

                    search.value = "";

                    expanded = false;

                    activeCategory = "all";

                    renderFaq();

                }

            });


        landingObserver.observe(

            landing,

            {

                attributes: true,

                attributeFilter: ["hidden"]

            }

        );

    }

})();
/* =====================================================
   NOTESMATE — LP4.7
   FOUNDER AND FOOTER CONTROLLER
===================================================== */

(() => {

    "use strict";


    const $ = id =>
        document.getElementById(id);


    const landing = $("landing");

    const founder = $("founder");


    if (!landing || !founder) return;


    const reducedMotion = window.matchMedia(

        "(prefers-reduced-motion: reduce)"

    );


    /* =============================================
       01. FOUNDER PHOTO FALLBACK
    ============================================= */

    /* =============================================
       03. AUTOMATIC COPYRIGHT YEAR
    ============================================= */

    const year = $("lp47Year");


    if (year) {

        year.textContent =

            String(new Date().getFullYear());

    }


    /* =============================================
       04. SCROLL REVEAL ANIMATIONS
    ============================================= */

    const revealElements =

        document.querySelectorAll(

            ".lp47-reveal"

        );


    if (

        "IntersectionObserver" in window &&

        !reducedMotion.matches

    ) {

        const revealObserver =

            new IntersectionObserver(

                entries => {

                    entries.forEach(entry => {

                        if (!entry.isIntersecting) {

                            return;

                        }


                        entry.target.classList.remove(

                            "lp47-waiting"

                        );


                        entry.target.classList.add(

                            "lp47-entered"

                        );


                        revealObserver.unobserve(

                            entry.target

                        );

                    });

                },

                {

                    threshold: .04,

                    rootMargin:

                        "0px 0px -20px 0px"

                }

            );


        revealElements.forEach(element => {

            element.classList.add(

                "lp47-waiting"

            );


            revealObserver.observe(element);

        });

    } else {

        revealElements.forEach(element => {

            element.classList.add(

                "lp47-entered"

            );

        });

    }


    /* =============================================
       05. ANIMATION BATTERY OPTIMISATION
    ============================================= */

    const animatedElements =

        document.querySelectorAll(

            ".lp47-profile-stage, " +

            ".lp47-contact-shell"

        );


    const visibleElements = new Set();


    function updateAnimationState() {

        animatedElements.forEach(element => {

            const shouldAnimate =

                visibleElements.has(element) &&

                !document.hidden &&

                !landing.hidden &&

                !reducedMotion.matches;


            element.classList.toggle(

                "lp47-active",

                shouldAnimate

            );

        });

    }


    if ("IntersectionObserver" in window) {

        const animationObserver =

            new IntersectionObserver(

                entries => {

                    entries.forEach(entry => {

                        if (entry.isIntersecting) {

                            visibleElements.add(

                                entry.target

                            );

                        } else {

                            visibleElements.delete(

                                entry.target

                            );

                        }

                    });


                    updateAnimationState();

                },

                {

                    threshold: 0

                }

            );


        animatedElements.forEach(element => {

            animationObserver.observe(element);

        });

    }


    /* PAUSE WHEN TAB IS INACTIVE */

    document.addEventListener(

        "visibilitychange",

        updateAnimationState

    );


    /* REDUCED MOTION CHANGES */

    if (reducedMotion.addEventListener) {

        reducedMotion.addEventListener(

            "change",

            updateAnimationState

        );

    }


    /* PAUSE AFTER LOGIN */

    const landingObserver =

        new MutationObserver(

            updateAnimationState

        );


    landingObserver.observe(

        landing,

        {

            attributes: true,

            attributeFilter: ["hidden"]

        }

    );


    updateAnimationState();

})();
/* =====================================================
   NOTESMATE — LP4.11
   PERFORMANCE AND HEARTBEAT CONTROLLER
===================================================== */

(() => {

    "use strict";

    const landing =
        document.getElementById("landing");

    const hero =
        document.getElementById("home");

    const heart =
        document.querySelector(".lp411-heart");

    const root =
        document.documentElement;

    if (!landing) return;


    const reducedMotion = window.matchMedia(
        "(prefers-reduced-motion: reduce)"
    );


    let heroVisible = false;

    let heartVisible = false;

    let scrollTimer = null;


    /* =========================================
       01. FOOTER HEART CONTROLLER
    ========================================= */

    function updateHeart() {

        if (!heart) return;

        const active =

            heartVisible &&

            !document.hidden &&

            !landing.hidden &&

            !reducedMotion.matches;

        heart.classList.toggle(
            "lp411-active",
            active
        );

    }


    /* =========================================
       02. SCROLL PERFORMANCE
    ========================================= */

    function stopScrollingState() {

        clearTimeout(scrollTimer);

        root.classList.remove(
            "lp411-scrolling"
        );

    }


    function handleHeroScroll() {

        if (

            !heroVisible ||

            landing.hidden ||

            reducedMotion.matches

        ) {

            return;

        }

        if (!root.classList.contains("lp411-scrolling")) {

            root.classList.add(
                "lp411-scrolling"
            );

        }

        clearTimeout(scrollTimer);

        scrollTimer = setTimeout(

            stopScrollingState,

            160

        );

    }


    /* =========================================
       03. VISIBILITY OBSERVER
    ========================================= */

    if ("IntersectionObserver" in window) {

        const observer = new IntersectionObserver(

            entries => {

                entries.forEach(entry => {

                    if (entry.target === hero) {

                        heroVisible =
                            entry.isIntersecting;

                        if (heroVisible) {

                            window.addEventListener(

                                "scroll",

                                handleHeroScroll,

                                { passive: true }

                            );

                        } else {

                            window.removeEventListener(

                                "scroll",

                                handleHeroScroll

                            );

                            stopScrollingState();

                        }

                    }

                    if (entry.target === heart) {

                        heartVisible =
                            entry.isIntersecting;

                        updateHeart();

                    }

                });

            },

            {

                threshold: 0

            }

        );

        if (hero) {

            observer.observe(hero);

        }

        if (heart) {

            observer.observe(heart);

        }

    } else {

        heartVisible = true;

        updateHeart();

    }


    /* =========================================
       04. BACKGROUND TAB PROTECTION
    ========================================= */

    document.addEventListener(

        "visibilitychange",

        () => {

            if (document.hidden) {

                stopScrollingState();

            }

            updateHeart();

        }

    );


    /* =========================================
       05. ACCESSIBILITY
    ========================================= */

    reducedMotion.addEventListener?.(

        "change",

        () => {

            stopScrollingState();

            updateHeart();

        }

    );


    const landingObserver = new MutationObserver(

        () => {

            if (landing.hidden) {

                stopScrollingState();

            }

            updateHeart();

        }

    );

    landingObserver.observe(landing, {

        attributes: true,

        attributeFilter: ["hidden"]

    });

})();
/* ==========================================
   NOTESMATE 3.9
   FOUNDER PREMIUM POPUP
========================================== */

(function nm39FounderExperience() {

    function initialise() {

        const founder = document.getElementById(

            "founder"

        );

        if (!founder) return;

        const card = founder.querySelector(

            ".lp47-profile-card"

        );

        const story = founder.querySelector(

            ".lp47-founder-story"

        );

        const instagram = founder.querySelector(

            ".lp411-follow"

        );

        if (!card || !story || !instagram) return;

        if (document.getElementById("nm39ReadAbout")) {

            return;

        }

        /* CREATE BUTTON */

        const button = document.createElement(

            "button"

        );

        button.id = "nm39ReadAbout";

        button.type = "button";

        button.setAttribute(

            "aria-haspopup",

            "dialog"

        );

        button.setAttribute(

            "aria-controls",

            "nm39AboutDialog"

        );

        button.innerHTML = `

            <span>Read About Me</span>

            <svg

                viewBox="0 0 24 24"

                fill="none"

                stroke="currentColor"

                stroke-width="2"

                stroke-linecap="round"

                stroke-linejoin="round"

                aria-hidden="true"

            >

                <path d="M5 12h14"/>

                <path d="m12 5 7 7-7 7"/>

            </svg>

        `;

        /* BUTTON ABOVE INSTAGRAM */

        instagram.before(button);

        /* CREATE POPUP */

        const dialog = document.createElement(

            "dialog"

        );

        dialog.id = "nm39AboutDialog";

        dialog.setAttribute(

            "aria-labelledby",

            "nm39DialogTitle"

        );

        dialog.innerHTML = `

            <div class="nm39DialogHeader">

                <strong id="nm39DialogTitle">

                    About Me

                </strong>

                <button

                    type="button"

                    id="nm39CloseAbout"

                    aria-label="Close About Me"

                    autofocus

                >

                    ×

                </button>

            </div>

            <div id="nm39AboutContent"></div>

        `;

        founder.append(dialog);

        const content = dialog.querySelector(

            "#nm39AboutContent"

        );

        /* PRESERVE ORIGINAL PARAGRAPH */

        story.classList.remove(

            "lp47-reveal",

            "lp47-waiting",

            "lp47-active"

        );

        content.append(story);

        /* OPEN POPUP */

        button.addEventListener("click", () => {

            if (dialog.open) return;

            dialog.classList.remove("nm39Closing");

            dialog.showModal();

            content.scrollTop = 0;

        });

        /* CLOSE POPUP */

        function closeAbout() {

            if (!dialog.open) return;

            if (

                dialog.classList.contains(

                    "nm39Closing"

                )

            ) return;

            const reduced = window.matchMedia(

                "(prefers-reduced-motion: reduce)"

            ).matches;

            dialog.classList.add("nm39Closing");

            setTimeout(() => {

                if (dialog.open) {

                    dialog.close();

                }

                dialog.classList.remove(

                    "nm39Closing"

                );

            }, reduced ? 0 : 200);

        }

        dialog.querySelector(

            "#nm39CloseAbout"

        ).addEventListener(

            "click",

            closeAbout

        );

        /* ESCAPE KEY */

        dialog.addEventListener("cancel", event => {

            event.preventDefault();

            closeAbout();

        });

        /* CLICK OUTSIDE DIALOG */

        dialog.addEventListener("click", event => {

            if (event.target !== dialog) return;

            const rect = dialog.getBoundingClientRect();

            if (

                event.clientX < rect.left ||

                event.clientX > rect.right ||

                event.clientY < rect.top ||

                event.clientY > rect.bottom

            ) {

                closeAbout();

            }

        });

        dialog.addEventListener("close", () => {

            if (!document.getElementById("landing")?.hidden) {

                button.focus({

                    preventScroll: true

                });

            }

        });

    }

    if (document.readyState === "loading") {

        document.addEventListener(

            "DOMContentLoaded",

            initialise,

            { once: true }

        );

    } else {

        initialise();

    }

})();
/* ==========================================
   NOTESMATE 3.9
   ORANGE FLAME BORDER ENGINE
========================================== */

(function nm39FounderFire() {

    function initialiseFire() {

        const stage = document.querySelector(

            "#founder .lp47-profile-stage"

        );

        const card = document.querySelector(

            "#founder .lp47-profile-card"

        );

        if (!stage || !card) return;

        if (document.getElementById("nm39FireCanvas")) {

            return;

        }

        const canvas = document.createElement(

            "canvas"

        );

        canvas.id = "nm39FireCanvas";

        canvas.setAttribute(

            "aria-hidden",

            "true"

        );

        stage.prepend(canvas);

        const ctx = canvas.getContext("2d");

        if (!ctx) return;

        const motion = window.matchMedia(

            "(prefers-reduced-motion: reduce)"

        );

        let width = 0;

        let height = 0;

        let radius = 30;

        let padding = 45;

        let pixelRatio = 1;

        let particles = [];

        let running = false;

        let visible = false;

        let frameId = 0;

        let previousTime = 0;

        let lastSpawn = 0;

        let mobile = false;

        let perimeter = 0;

        /* ======================================
           CANVAS SIZE
        ====================================== */

        function resize() {

            mobile = window.innerWidth <= 600;

            padding = mobile ? 32 : 48;

            width = card.offsetWidth;

            height = card.offsetHeight;

            if (!width || !height) return;

            radius = parseFloat(

                getComputedStyle(card)

                    .borderTopLeftRadius

            ) || 28;

            radius = Math.min(

                radius,

                width / 2,

                height / 2

            );

            perimeter =

                2 * (width + height - 4 * radius) +

                2 * Math.PI * radius;

            pixelRatio = Math.min(

                window.devicePixelRatio || 1,

                mobile ? 1.25 : 1.5

            );

            const canvasWidth = width + padding * 2;

            const canvasHeight = height + padding * 2;

            canvas.width = Math.round(

                canvasWidth * pixelRatio

            );

            canvas.height = Math.round(

                canvasHeight * pixelRatio

            );

            canvas.style.width = canvasWidth + "px";

            canvas.style.height = canvasHeight + "px";

            canvas.style.left =

                card.offsetLeft - padding + "px";

            canvas.style.top =

                card.offsetTop - padding + "px";

            ctx.setTransform(

                pixelRatio,

                0,

                0,

                pixelRatio,

                0,

                0

            );

            particles = [];

        }

        /* ======================================
           ROUND RECTANGLE BORDER POINTS
        ====================================== */

        function borderPoint(distance) {

            const w = width;

            const h = height;

            const r = radius;

            const horizontal = w - 2 * r;

            const vertical = h - 2 * r;

            const arc = Math.PI * r / 2;

            let d = distance % perimeter;

            function corner(cx, cy, angle) {

                return {

                    x: cx + Math.cos(angle) * r,

                    y: cy + Math.sin(angle) * r,

                    nx: Math.cos(angle),

                    ny: Math.sin(angle)

                };

            }

            /* TOP */

            if (d < horizontal) {

                return {

                    x: r + d,

                    y: 0,

                    nx: 0,

                    ny: -1

                };

            }

            d -= horizontal;

            /* TOP RIGHT */

            if (d < arc) {

                return corner(

                    w - r,

                    r,

                    -Math.PI / 2 + d / r

                );

            }

            d -= arc;

            /* RIGHT */

            if (d < vertical) {

                return {

                    x: w,

                    y: r + d,

                    nx: 1,

                    ny: 0

                };

            }

            d -= vertical;

            /* BOTTOM RIGHT */

            if (d < arc) {

                return corner(

                    w - r,

                    h - r,

                    d / r

                );

            }

            d -= arc;

            /* BOTTOM */

            if (d < horizontal) {

                return {

                    x: w - r - d,

                    y: h,

                    nx: 0,

                    ny: 1

                };

            }

            d -= horizontal;

            /* BOTTOM LEFT */

            if (d < arc) {

                return corner(

                    r,

                    h - r,

                    Math.PI / 2 + d / r

                );

            }

            d -= arc;

            /* LEFT */

            if (d < vertical) {

                return {

                    x: 0,

                    y: h - r - d,

                    nx: -1,

                    ny: 0

                };

            }

            d -= vertical;

            /* TOP LEFT */

            return corner(

                r,

                r,

                Math.PI + d / r

            );

        }

        /* ======================================
           CREATE FIRE PARTICLES
        ====================================== */

        function createParticle() {

            const point = borderPoint(

                Math.random() * perimeter

            );

            const spark = Math.random() < 0.16;

            const size = mobile

                ? 3 + Math.random() * 5

                : 4 + Math.random() * 7;

            return {

                x: point.x + padding,

                y: point.y + padding,

                nx: point.nx,

                ny: point.ny,

                life: 0,

                duration: spark

                    ? 500 + Math.random() * 400

                    : 250 + Math.random() * 350,

                size,

                spark,

                speed: mobile

                    ? 11 + Math.random() * 10

                    : 15 + Math.random() * 17,

                drift: Math.random() * 10 - 5,

                phase: Math.random() * Math.PI * 2

            };

        }

        /* ======================================
           DRAW INDIVIDUAL FLAME
        ====================================== */

        function drawParticle(particle, time) {

            const progress =

                particle.life / particle.duration;

            const fade = 1 - progress;

            const wave = Math.sin(

                time * 0.008 +

                particle.phase

            );

            const travel =

                particle.speed * progress;

            const sideways =

                wave * 3 * progress +

                particle.drift * progress;

            const x =

                particle.x +

                particle.nx * travel -

                particle.ny * sideways;

            const y =

                particle.y +

                particle.ny * travel +

                particle.nx * sideways -

                progress * progress * 7;

            /* SPARKS */

            if (particle.spark) {

                ctx.globalAlpha = fade * 0.9;

                ctx.fillStyle = "#ffcf72";

                ctx.beginPath();

                ctx.arc(

                    x,

                    y,

                    0.5 + fade * 1.1,

                    0,

                    Math.PI * 2

                );

                ctx.fill();

                return;

            }

            /* FLAME BODY */

            const size = particle.size * fade;

            if (size < 0.2) return;

            ctx.save();

            ctx.translate(x, y);

            ctx.rotate(

                Math.atan2(

                    particle.ny,

                    particle.nx

                ) + Math.PI / 2

            );

            const flameHeight =

                size * (1.7 + wave * 0.3);

            const gradient = ctx.createLinearGradient(

                0,

                size,

                0,

                -flameHeight

            );

            gradient.addColorStop(

                0,

                "#ffdc88"

            );

            gradient.addColorStop(

                0.25,

                "#ffab32"

            );

            gradient.addColorStop(

                0.6,

                "#ff6000"

            );

            gradient.addColorStop(

                1,

                "rgba(255,55,0,0)"

            );

            ctx.globalAlpha = fade * 0.72;

            ctx.fillStyle = gradient;

            ctx.beginPath();

            ctx.moveTo(

                -size * 0.65,

                size * 0.3

            );

            ctx.quadraticCurveTo(

                -size,

                -size * 0.7,

                wave * size * 0.5,

                -flameHeight

            );

            ctx.quadraticCurveTo(

                size * 0.9,

                -size * 0.5,

                size * 0.65,

                size * 0.3

            );

            ctx.closePath();

            ctx.fill();

            ctx.restore();

        }

        /* ======================================
           FIRE ANIMATION LOOP
        ====================================== */

        function animate(time) {

            if (!running) return;

            frameId = requestAnimationFrame(

                animate

            );

            const frameInterval = mobile

                ? 1000 / 24

                : 1000 / 30;

            if (time - previousTime < frameInterval) {

                return;

            }

            const delta = Math.min(

                time - previousTime,

                65

            );

            previousTime = time;

            if (!width || !height) return;

            ctx.clearRect(

                0,

                0,

                width + padding * 2,

                height + padding * 2

            );

            ctx.globalCompositeOperation =

                "lighter";

            /* PARTICLE LIMIT */

            const limit = mobile ? 110 : 175;

            lastSpawn += delta;

            const count = Math.min(

                Math.floor(lastSpawn / 3),

                mobile ? 12 : 18

            );

            if (count > 0) {

                lastSpawn = 0;

                for (let i = 0; i < count; i++) {

                    if (particles.length >= limit) {

                        break;

                    }

                    particles.push(

                        createParticle()

                    );

                }

            }

            /* UPDATE PARTICLES */

            for (

                let i = particles.length - 1;

                i >= 0;

                i--

            ) {

                const particle = particles[i];

                particle.life += delta;

                if (

                    particle.life >= particle.duration

                ) {

                    particles.splice(i, 1);

                    continue;

                }

                drawParticle(particle, time);

            }

            ctx.globalAlpha = 1;

            ctx.globalCompositeOperation =

                "source-over";

        }

        /* ======================================
           START AND STOP ENGINE
        ====================================== */

        function updateAnimation() {

            const shouldRun =

                visible &&

                !document.hidden &&

                !motion.matches &&

                !document.getElementById(

                    "nm39AboutDialog"

                )?.open;

            if (shouldRun && !running) {

                running = true;

                resize();

                previousTime = performance.now();

                frameId = requestAnimationFrame(

                    animate

                );

            } else if (!shouldRun && running) {

                running = false;

                cancelAnimationFrame(frameId);

            }

        }

        /* RUN ONLY WHEN VISIBLE */

        const observer = new IntersectionObserver(

            entries => {

                visible = entries[0].isIntersecting;

                updateAnimation();

            },

            {

                threshold: 0.01

            }

        );

        observer.observe(card);

        /* RESPONSIVE SIZE */

        const sizeObserver = new ResizeObserver(

            () => {

                resize();

            }

        );

        sizeObserver.observe(card);

        sizeObserver.observe(stage);

        /* PAUSE WHEN TAB IS HIDDEN */

        document.addEventListener(

            "visibilitychange",

            updateAnimation

        );

        motion.addEventListener(

            "change",

            updateAnimation

        );

        /* PAUSE WHILE POPUP IS OPEN */

        const dialog = document.getElementById(

            "nm39AboutDialog"

        );

        if (dialog) {

            const dialogObserver = new MutationObserver(

                updateAnimation

            );

            dialogObserver.observe(

                dialog,

                {

                    attributes: true,

                    attributeFilter: ["open"]

                }

            );

        }

        resize();

    }

    if (document.readyState === "loading") {

        document.addEventListener(

            "DOMContentLoaded",

            initialiseFire,

            { once: true }

        );

    } else {

        initialiseFire();

    }

})();
/* ==========================================
   NOTESMATE 3.9
   REPEATED ABOUT ME NAVIGATION
========================================== */

document.addEventListener("click", event => {

    const link = event.target.closest(

        'a[href="#founder"]'

    );

    if (!link) return;

    if (

        event.ctrlKey ||

        event.metaKey ||

        event.shiftKey ||

        event.altKey

    ) return;

    if (location.hash !== "#founder") return;

    const landing = document.getElementById(

        "landing"

    );

    if (!landing || landing.hidden) return;

    const card = document.querySelector(

        "#founder .lp47-profile-card"

    );

    if (!card) return;

    event.preventDefault();

    requestAnimationFrame(() => {

        const header = document.querySelector(

            "header.nm-header"

        );

        const headerHeight =

            header?.getBoundingClientRect().height || 0;

        const rect = card.getBoundingClientRect();

        const availableHeight =

            window.innerHeight - headerHeight;

        const destination =

            window.scrollY +

            rect.top -

            headerHeight -

            Math.max(

                16,

                (availableHeight - rect.height) / 2

            );

        window.scrollTo({

            top: Math.max(0, destination),

            behavior: window.matchMedia(

                "(prefers-reduced-motion: reduce)"

            ).matches

                ? "instant"

                : "smooth"

        });

    });

});
/* =====================================================
   END — LP4.11
===================================================== */