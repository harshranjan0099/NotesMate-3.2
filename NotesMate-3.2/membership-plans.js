/* =========================================
   NOTESMATE MEMBERSHIP COMPARISON
   VERSION 1.0
========================================= */

(() => {

    "use strict";

    if (document.getElementById("nmPlans")) {
        return;
    }

    /* =====================================
       MEMBERSHIP DATA
    ===================================== */

    /* =========================================
   NOTESMATE PREMIUM MEMBERSHIP ICONS
========================================= */

    const plans = [

        {
            name: "Free",

            price: 0,

            className: "nmp-free",

            icon: ""
        },

        /* =====================================
           LITE — EMERALD CRYSTAL
        ===================================== */

        {
            name: "Lite",

            price: 19,

            className: "nmp-lite",

            icon: `

            <span class="nmp-icon">

                <svg
                    viewBox="0 0 64 64"
                    fill="none"
                    xmlns="http://www.w3.org/2000/svg"
                    aria-hidden="true"
                >

                    <defs>

                        <linearGradient
                            id="nmpEmerald"
                            x1="0"
                            y1="0"
                            x2="1"
                            y2="1"
                        >

                            <stop
                                offset="0%"
                                stop-color="#d1fae5"
                            />

                            <stop
                                offset="45%"
                                stop-color="#34d399"
                            />

                            <stop
                                offset="100%"
                                stop-color="#047857"
                            />

                        </linearGradient>

                    </defs>

                    <path
                        d="M15 10H49L60 25L32 56L4 25Z"
                        fill="url(#nmpEmerald)"
                        stroke="#a7f3d0"
                        stroke-width="1.5"
                        stroke-linejoin="round"
                    />

                    <path
                        d="M15 10L22 25L32 10Z"
                        fill="#d1fae5"
                    />

                    <path
                        d="M32 10L42 25L49 10Z"
                        fill="#6ee7b7"
                    />

                    <path
                        d="M22 25L32 10L42 25Z"
                        fill="#ecfdf5"
                    />

                    <path
                        d="M4 25H22L32 56Z"
                        fill="#10b981"
                    />

                    <path
                        d="M42 25H60L32 56Z"
                        fill="#047857"
                    />

                    <path
                        d="M22 25H42L32 56Z"
                        fill="#6ee7b7"
                    />

                    <path
                        d="M4 25H60M15 10L22 25L32 56L42 25L49 10"
                        stroke="#d1fae5"
                        stroke-width="1.2"
                        stroke-linejoin="round"
                    />

                    <path
                        d="M49 2L51 8L57 10L51 12L49 18L47 12L41 10L47 8Z"
                        fill="#ffffff"
                    />

                </svg>

            </span>

        `
        },

        /* =====================================
           PRO — GOLDEN STAR
        ===================================== */

        {
            name: "Pro",

            price: 149,

            className: "nmp-pro",

            icon: `

            <span class="nmp-icon">

                <svg
                    viewBox="0 0 64 64"
                    fill="none"
                    xmlns="http://www.w3.org/2000/svg"
                    aria-hidden="true"
                >

                    <defs>

                        <linearGradient
                            id="nmpProGold"
                            x1="0"
                            y1="0"
                            x2="1"
                            y2="1"
                        >

                            <stop
                                offset="0%"
                                stop-color="#fff7c2"
                            />

                            <stop
                                offset="45%"
                                stop-color="#fcd34d"
                            />

                            <stop
                                offset="100%"
                                stop-color="#d97706"
                            />

                        </linearGradient>

                    </defs>

                    <path
                        d="
                            M32 4
                            L40 22
                            L60 24
                            L45 38
                            L49 58
                            L32 48
                            L15 58
                            L19 38
                            L4 24
                            L24 22
                            Z
                        "
                        fill="url(#nmpProGold)"
                        stroke="#fde68a"
                        stroke-width="1.6"
                        stroke-linejoin="round"
                    />

                    <path
                        d="M32 4L32 33L24 22Z"
                        fill="#fff8d6"
                    />

                    <path
                        d="M32 33L40 22L60 24Z"
                        fill="#fef3c7"
                    />

                    <path
                        d="M32 33L45 38L49 58Z"
                        fill="#b45309"
                    />

                    <path
                        d="M32 33L32 48L15 58Z"
                        fill="#f59e0b"
                    />

                    <path
                        d="M32 33L19 38L4 24Z"
                        fill="#fbbf24"
                    />

                    <path
                        d="
                            M32 20
                            L35 29
                            L44 32
                            L35 35
                            L32 44
                            L29 35
                            L20 32
                            L29 29Z
                        "
                        fill="#fff7ce"
                    />

                    <path
                        d="M51 3L53 9L59 11L53 13L51 19L49 13L43 11L49 9Z"
                        fill="#fff7dc"
                    />

                </svg>

            </span>

        `
        },

        /* =====================================
           ULTRA — ROYAL CRYSTAL CROWN
        ===================================== */

        {
            name: "Ultra",

            price: 299,

            className: "nmp-ultra",

            icon: `

            <span class="nmp-icon">

                <svg
                    viewBox="0 0 80 70"
                    fill="none"
                    xmlns="http://www.w3.org/2000/svg"
                    aria-hidden="true"
                >

                    <defs>

                        <linearGradient
                            id="nmpRoyalPurple"
                            x1="0"
                            y1="0"
                            x2="1"
                            y2="1"
                        >

                            <stop
                                offset="0%"
                                stop-color="#f3e8ff"
                            />

                            <stop
                                offset="35%"
                                stop-color="#c084fc"
                            />

                            <stop
                                offset="70%"
                                stop-color="#9333ea"
                            />

                            <stop
                                offset="100%"
                                stop-color="#581c87"
                            />

                        </linearGradient>

                        <linearGradient
                            id="nmpRoyalGold"
                            x1="0"
                            y1="0"
                            x2="1"
                            y2="1"
                        >

                            <stop
                                offset="0%"
                                stop-color="#fff7c2"
                            />

                            <stop
                                offset="50%"
                                stop-color="#fcd34d"
                            />

                            <stop
                                offset="100%"
                                stop-color="#d97706"
                            />

                        </linearGradient>

                    </defs>

                    <!-- Crown body -->

                    <path
                        d="
                            M6 18
                            L24 32
                            L40 6
                            L56 32
                            L74 18
                            L65 52
                            Q40 59 15 52
                            Z
                        "
                        fill="url(#nmpRoyalPurple)"
                        stroke="url(#nmpRoyalGold)"
                        stroke-width="2.5"
                        stroke-linejoin="round"
                    />

                    <!-- Crystal reflections -->

                    <path
                        d="M6 18L24 32L15 52Z"
                        fill="#e9d5ff"
                    />

                    <path
                        d="M24 32L40 6L40 52Z"
                        fill="#d8b4fe"
                    />

                    <path
                        d="M40 6L56 32L40 52Z"
                        fill="#9333ea"
                    />

                    <path
                        d="M56 32L74 18L65 52Z"
                        fill="#c084fc"
                    />

                    <path
                        d="M15 52L24 32L40 52L56 32L65 52"
                        stroke="#f3e8ff"
                        stroke-width="1.2"
                        opacity=".8"
                    />

                    <!-- Central gemstone -->

                    <path
                        d="
                            M40 22
                            L48 33
                            L40 44
                            L32 33
                            Z
                        "
                        fill="#f5d0fe"
                        stroke="#fff1b0"
                        stroke-width="1.8"
                    />

                    <path
                        d="M40 22V44L32 33Z"
                        fill="#a855f7"
                    />

                    <!-- Golden crown tips -->

                    <circle
                        cx="6"
                        cy="18"
                        r="3"
                        fill="#fde68a"
                    />

                    <circle
                        cx="40"
                        cy="6"
                        r="3.5"
                        fill="#fff7c2"
                    />

                    <circle
                        cx="74"
                        cy="18"
                        r="3"
                        fill="#fde68a"
                    />

                    <!-- Crown base -->

                    <path
                        d="M15 51Q40 58 65 51L64 59Q40 66 16 59Z"
                        fill="url(#nmpRoyalGold)"
                        stroke="#fff1b0"
                        stroke-width="1.3"
                    />

                    <path
                        d="M19 55Q40 61 61 55"
                        stroke="#ffffff"
                        stroke-width="1.4"
                        opacity=".8"
                    />

                    <!-- Royal sparkle -->

                    <path
                        d="M58 4L60 10L66 12L60 14L58 20L56 14L50 12L56 10Z"
                        fill="#ffffff"
                    />

                </svg>

            </span>

        `
        }

    ];

    /* =====================================
       FEATURE COMPARISON

       Order:
       Free, Lite, Pro, Ultra
    ===================================== */

    const features = [

        {
            section: "AI Question Predictor"
        },

        {
            name: "Daily Questions",

            values: [
                false,
                "5 / day",
                "25 / day",
                "50 / day"
            ]
        },

        {
            name: "Monthly Questions",

            values: [
                false,
                "100",
                "750",
                "1,500"
            ]
        },

        {
            name: "2 Marks Questions",

            values: [
                false,
                true,
                true,
                true
            ]
        },

        {
            name: "5 Marks Questions",

            values: [
                false,
                false,
                true,
                true
            ]
        },

        {
            name: "10 Marks Questions",

            values: [
                false,
                false,
                false,
                true
            ]
        },

        {
            section: "AI MCQ Generator"
        },

        {
            name: "Daily MCQs",

            values: [
                false,
                "10 / day",
                "30 / day",
                "60 / day"
            ]
        },

        {
            name: "Monthly MCQs",

            values: [
                false,
                "300",
                "900",
                "1,800"
            ]
        },

        {
            name: "Bonus MCQs",

            values: [
                false,
                false,
                false,
                "+200"
            ],

            bonus: true
        },

        {
            name: "🔥 Daily Streak",

            values: [
                false,
                true,
                true,
                true
            ]
        },

        {
            section: "AI Flashcards"
        },

        {
            name: "Daily Flashcards",

            values: [
                false,
                "10 / day",
                "40 / day",
                "100 / day"
            ]
        },

        {
            name: "Monthly Flashcards",

            values: [
                false,
                "300",
                "1,200",
                "3,000"
            ]
        },

        {
            section: "Study Tools"
        },

        {
            name: "Daily Tasks",

            values: [
                true,
                true,
                true,
                true
            ]
        },

        {
            name: "AI Reminder",

            values: [
                false,
                true,
                true,
                true
            ]
        },

        {
            name: "AI Timetable Maker",

            values: [
                false,
                true,
                true,
                true
            ]
        },

        {
            name: "Exam Countdown",

            values: [
                true,
                true,
                true,
                true
            ]
        },

        {
            name: "Smart Study Timer",

            values: [
                true,
                true,
                true,
                true
            ]
        },

        {
            name: "Hostel Budget Tracker",

            values: [
                false,
                true,
                true,
                true
            ]
        },

        {
            name: "Revision Section",

            values: [
                false,
                true,
                true,
                true
            ]
        },

        {
            section: "Support"
        },

        {
            name: "Personal Support",

            values: [
                false,
                false,
                false,
                true
            ]
        }

    ];

    /* =====================================
       CREATE PLAN HEADERS
    ===================================== */

    function createPlanHeaders() {

        return plans.map((plan) => {

            return `

                <th
                    scope="col"
                    class="${plan.className}"
                >

                    <span class="nmp-plan-name">

                        <span aria-hidden="true">
                            ${plan.icon}
                        </span>

                        ${plan.name}

                    </span>

                    <span class="nmp-price">

                        ₹${plan.price}

                        ${plan.price > 0
                    ? "<small>/ month</small>"
                    : ""
                }

                    </span>

                </th>

            `;

        }).join("");

    }

    /* =====================================
       CREATE TICK, CROSS AND LIMITS
    ===================================== */

    function createValue(value, bonus = false) {

        if (value === true) {

            return `

                <span
                    class="nmp-status nmp-yes"
                    role="img"
                    aria-label="Included"
                >
                    ✓
                </span>

            `;

        }

        if (value === false) {

            return `

                <span
                    class="nmp-status nmp-no"
                    role="img"
                    aria-label="Not included"
                >
                    ×
                </span>

            `;

        }

        if (bonus) {

            return `

                <span class="nmp-bonus">
                    ${value}
                </span>

            `;

        }

        return `

            <span class="nmp-limit">
                ${value}
            </span>

        `;

    }

    /* =====================================
       CREATE TABLE ROWS
    ===================================== */

    function createRows() {

        return features.map((feature) => {

            if (feature.section) {

                return `

                    <tr class="nmp-section">

                        <th scope="row">
                            ${feature.section}
                        </th>

                        <td aria-hidden="true"></td>

<td aria-hidden="true"></td>

<td aria-hidden="true"></td>

<td aria-hidden="true"></td>

                    </tr>

                `;

            }

            return `

                <tr>

                    <th scope="row">

                        ${feature.name}

                    </th>

                    ${feature.values.map((value) => {

                return `

                            <td>

                                ${createValue(
                    value,
                    feature.bonus
                )}

                            </td>

                        `;

            }).join("")}

                </tr>

            `;

        }).join("");

    }

    /* =====================================
       CREATE MEMBERSHIP POPUP
    ===================================== */

    const dialog = document.createElement("dialog");

    dialog.id = "nmPlans";

    dialog.setAttribute(
        "aria-labelledby",
        "nmPlansTitle"
    );

    dialog.innerHTML = `

        <div class="nmp-header">

            <div>

                <span class="nmp-brand">
                    ✦ NOTESMATE
                </span>

                <h2
                    class="nmp-heading"
                    id="nmPlansTitle"
                >
                    Compare Memberships
                </h2>

                <p class="nmp-subtitle">
                    Choose the plan that fits your study goals.
                </p>

            </div>

            <button
                type="button"
                class="nmp-close"
                id="nmPlansClose"
                aria-label="Close membership comparison"
                autofocus
            >
                ×
            </button>

        </div>

        <div
            class="nmp-scroll"
            id="nmPlansScroll"
            tabindex="0"
            role="region"
            aria-label="Membership comparison table"
        >

            <table
                class="nmp-table"
                aria-label="NotesMate monthly membership plans"
            >

                <thead>

                    <tr>

                        <th scope="col">
                            Features
                        </th>

                        ${createPlanHeaders()}

                    </tr>

                </thead>

                <tbody>

                    ${createRows()}

                </tbody>

            </table>

        </div>

        <div class="nmp-footer">

    <span class="nmp-scroll-title">

        ↓ Scroll down to compare all plans

    </span>

    <p>

        Ultra subscription includes

        <strong>extra 200 MCQs</strong>

        per month.

    </p>

</div>

    `;

    document.body.appendChild(dialog);

    /* =====================================
       ELEMENT REFERENCES
    ===================================== */

    const closeButton = document.getElementById(
        "nmPlansClose"
    );

    const scrollArea = document.getElementById(
        "nmPlansScroll"
    );

    let previousFocus = null;

    /* =====================================
       OPEN MEMBERSHIP POPUP
    ===================================== */

    function openMembershipPlans(trigger = null) {

        if (dialog.open) {
            return;
        }

        previousFocus =
            trigger || document.activeElement;

        const mobileMenuButton =
            document.getElementById(
                "lp4MenuToggle"
            );

        if (
            mobileMenuButton &&
            mobileMenuButton.getAttribute(
                "aria-expanded"
            ) === "true"
        ) {

            mobileMenuButton.click();

        }

        dialog.showModal();

        scrollArea.scrollTop = 0;

        scrollArea.scrollLeft = 0;

    }

    /* =====================================
       CLOSE MEMBERSHIP POPUP
    ===================================== */

    function closeMembershipPlans() {

        if (!dialog.open) {
            return;
        }

        dialog.close();

    }

    closeButton.addEventListener(
        "click",
        closeMembershipPlans
    );

    /* Outside click */

    dialog.addEventListener("click", (event) => {

        if (event.target === dialog) {

            closeMembershipPlans();

        }

    });

    /* Restore focus */

    dialog.addEventListener("close", () => {

        if (
            previousFocus &&
            previousFocus.isConnected
        ) {

            previousFocus.focus({
                preventScroll: true
            });

        }

        previousFocus = null;

    });

    /* =====================================
       CONNECT EXISTING NOTESMATE BUTTONS
    ===================================== */

    window.addEventListener("click", (event) => {

        if (!(event.target instanceof Element)) {
            return;
        }

        const trigger = event.target.closest(

            'a[href="#pricing"],' +
            '#nmMember,' +
            '#premiumBtn,' +
            '[data-nm-plans]'

        );

        if (!trigger) {
            return;
        }

        event.preventDefault();

        event.stopImmediatePropagation();

        openMembershipPlans(trigger);

    }, true);

    /* =====================================
       KEYBOARD SUPPORT FOR MEMBERSHIP BADGE
    ===================================== */

    window.addEventListener("keydown", (event) => {

        if (
            event.key !== "Enter" &&
            event.key !== " "
        ) {
            return;
        }

        if (event.target?.id !== "nmMember") {
            return;
        }

        event.preventDefault();

        openMembershipPlans(event.target);

    }, true);

    /* =====================================
       PUBLIC FUNCTIONS
    ===================================== */

    window.openMembershipPlans =
        openMembershipPlans;

    window.closeMembershipPlans =
        closeMembershipPlans;

})();