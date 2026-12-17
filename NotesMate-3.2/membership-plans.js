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

    const plans = [

        {
            name: "Free",
            price: 0,
            className: "nmp-free",
            icon: ""
        },

        {
            name: "Lite",
            price: 19,
            className: "nmp-lite",
            icon: "❖"
        },

        {
            name: "Pro",
            price: 149,
            className: "nmp-pro",
            icon: "♛"
        },

        {
            name: "Ultra",
            price: 299,
            className: "nmp-ultra",
            icon: "✦"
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
            name: "🔥 MCQ Streak",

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

                        <td colspan="4"></td>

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

            <span class="nmp-swipe">

                ← Swipe to compare all plans →

            </span>

            <p>

                Daily and monthly AI usage limits apply.

                Ultra includes 200 bonus MCQs per month.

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

        previousFocus = trigger || document.activeElement;

        /* Close mobile navigation */

        const mobileMenuButton =
            document.getElementById("lp4MenuToggle");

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

        /* Show clicked membership on small screens */

        if (
            trigger &&
            trigger.id === "nmMember"
        ) {

            const tier = trigger.dataset.tier;

            const selector = {

                basic: ".nmp-lite",
                lite: ".nmp-lite",
                premium: ".nmp-pro",
                pro: ".nmp-pro",
                ultra: ".nmp-ultra"

            }[tier];

            if (selector) {

                const column =
                    dialog.querySelector(selector);

                const firstColumn =
                    dialog.querySelector(
                        "thead th:first-child"
                    );

                if (
                    column &&
                    firstColumn &&
                    scrollArea.scrollWidth >
                    scrollArea.clientWidth
                ) {

                    scrollArea.scrollLeft =
                        Math.max(
                            0,
                            column.offsetLeft -
                            firstColumn.offsetWidth
                        );

                }

            }

        }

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