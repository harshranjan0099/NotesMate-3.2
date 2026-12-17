/* =========================================
   NOTESMATE — PORTAL NAVIGATION V5.1
========================================= */

(() => {

    "use strict";

    const $ = id => document.getElementById(id);

    const workspace = $("workspace");
    const headerBox = $("workspaceHeader");
    const header = headerBox?.closest("header");

    if (!workspace || !header || $("nmPremiumDock")) {
        return;
    }

    /* =========================================
       01. PREMIUM CSS
    ========================================= */

    const style = document.createElement("style");

    style.id = "nmPremiumNavStyle";

    style.textContent = `

    /* ===============================
       REMOVE SIDEBAR
    =============================== */

    body #workspace:not([hidden]) {
        display: grid !important;
        grid-template-columns: minmax(0, 1fr) !important;
        --sp-sidebar-width: 0px;
        padding-bottom: calc(
            100px + env(safe-area-inset-bottom)
        ) !important;
    }

    body #workspace #spSidebar,
    body #workspace #spSidebarBackdrop,
    body #workspaceHeader #spMenuBtn,
    body [data-nm-old-dock] {
        display: none !important;
    }

    body #workspace .sp-desk {
        grid-column: 1 / -1 !important;
        width: 100% !important;
        min-width: 0 !important;
        margin-inline: auto !important;
        box-sizing: border-box !important;
    }

    /* ===============================
       PREMIUM HEADER
    =============================== */

    body:has(#workspace:not([hidden]))
    header.nm-header.nmNewHeader {

        display: grid !important;

        grid-template-columns:
            minmax(0, 1fr)
            auto
            minmax(0, 1fr) !important;

        align-items: center !important;
        position: sticky !important;
        top: 0 !important;
        gap: 0 !important;

        padding-inline: clamp(
            8px,
            2vw,
            32px
        ) !important;

        box-sizing: border-box !important;
    }

    body header.nmNewHeader
    #workspaceHeader:not([hidden]),

    body header.nmNewHeader
    #workspaceHeader .sp-header-actions {

        display: contents !important;
    }

    body header.nmNewHeader
    #workspaceHeader .sp-header-identity,

    body header.nmNewHeader
    #workspaceHeader #premiumBtn,

    body header.nmNewHeader
    #workspaceHeader #spMenuBtn {

        display: none !important;
    }

    /* ===============================
       SETTINGS BUTTON
    =============================== */

    body header.nm-header.nmNewHeader
    #workspaceHeader #spHeaderSettings {

        display: grid !important;
        place-items: center !important;

        grid-column: 1 !important;
        grid-row: 1 !important;

        justify-self: start !important;

        position: relative !important;
        inset: auto !important;

        width: 46px !important;
        height: 46px !important;

        min-width: 0 !important;

        padding: 0 !important;
        margin: 0 !important;

        border-radius: 15px !important;

        border: 1px solid transparent !important;

        background:
            linear-gradient(
                145deg,
                #202748,
                #10152c
            ) padding-box,

            linear-gradient(
                130deg,
                #a78bfa,
                #477bff,
                #7447df
            ) border-box !important;

        color: #c4b5fd !important;

        box-shadow:
            0 4px 18px #5539da26,
            inset 0 0 12px #8276ff10 !important;

        cursor: pointer !important;

        transform: none !important;

        transition:
            transform .22s ease,
            box-shadow .22s ease !important;

        -webkit-tap-highlight-color: transparent;
    }

    body header.nmNewHeader
    #spHeaderSettings svg {

        width: 23px !important;
        height: 23px !important;

        transition: transform .45s ease;
    }

    body header.nmNewHeader
    #spHeaderSettings:hover svg {

        transform: rotate(75deg);
    }

    body header.nmNewHeader
    #spHeaderSettings:active {

        transform: scale(.92) !important;
    }

    /* ===============================
       CENTER NOTESMATE LOGO
    =============================== */

    body:has(#workspace:not([hidden]))
    header.nm-header.nmNewHeader > a.logo {

        grid-column: 2 !important;
        grid-row: 1 !important;

        display: flex !important;

        align-items: center !important;
        justify-content: center !important;
        justify-self: center !important;

        position: relative !important;
        inset: auto !important;

        width: auto !important;
        max-width: 100% !important;

        gap: 9px !important;

        padding: 0 !important;
        margin: 0 !important;

        text-decoration: none !important;
        white-space: nowrap !important;

        transform: none !important;

        cursor: pointer !important;

        -webkit-tap-highlight-color: transparent;
    }

    body:has(#workspace:not([hidden]))
    header.nm-header.nmNewHeader > a.logo b {

        display: grid !important;
        place-items: center !important;

        width: 42px !important;
        height: 42px !important;

        flex-shrink: 0 !important;

        padding: 0 !important;
        margin: 0 !important;

        border-radius: 14px !important;

        background: linear-gradient(
            140deg,
            #a855f7,
            #7046ee,
            #2865ed
        ) !important;

        color: white !important;

        font-family: inherit !important;
        font-size: 24px !important;
        font-weight: 900 !important;
        line-height: 1 !important;
        letter-spacing: -1.5px !important;

        box-shadow:
            0 5px 20px #7046ee40,
            inset 0 1px 2px #ffffff50 !important;
    }

    body:has(#workspace:not([hidden]))
    header.nm-header.nmNewHeader
    > a.logo .nmPremiumWord {

        display: inline-block !important;

        font-size: 25px !important;
        font-weight: 900 !important;

        letter-spacing: -1.1px !important;
        line-height: 1.2 !important;

        background: linear-gradient(
            110deg,
            #a99aff,
            #a78bfa,
            #718bff,
            #c084fc
        ) !important;

        background-clip: text !important;
        -webkit-background-clip: text !important;

        color: transparent !important;
        -webkit-text-fill-color: transparent !important;
    }

    /* ===============================
       NOTIFICATION ICON
    =============================== */

    body header.nm-header.nmNewHeader
    #workspaceHeader #spNotificationBtn {

        display: grid !important;
        place-items: center !important;

        grid-column: 3 !important;
        grid-row: 1 !important;

        justify-self: end !important;

        position: relative !important;
        inset: auto !important;

        width: 42px !important;
        height: 44px !important;
        min-width: 0 !important;

        margin: 0 103px 0 0 !important;
        padding: 0 !important;

        background: transparent !important;
        border: none !important;

        color: var(--sp-text, #bdb4ff) !important;

        transform: none !important;

        cursor: pointer !important;

        -webkit-tap-highlight-color: transparent;
    }

    body header.nmNewHeader
    #spNotificationBtn svg {

        width: 23px !important;
        height: 23px !important;
    }

    /* ===============================
       MEMBERSHIP BADGE
    =============================== */

    body header.nm-header.nmNewHeader
    #workspaceHeader #nmMember {

        display: flex !important;

        align-items: center !important;
        justify-content: center !important;

        grid-column: 3 !important;
        grid-row: 1 !important;

        justify-self: end !important;

        position: relative !important;
        inset: auto !important;

        width: 94px !important;
        height: 43px !important;

        min-width: 0 !important;

        gap: 7px !important;

        margin: 0 !important;
        padding: 0 !important;

        border-radius: 15px !important;

        overflow: hidden !important;

        box-sizing: border-box !important;

        transform: none !important;

        isolation: isolate;

        border: 1px solid var(--nmGem) !important;

        background: linear-gradient(
            135deg,
            var(--nmShade),
            #080d20
        ) !important;

        box-shadow:
            inset 0 0 16px var(--nmGlow),
            0 3px 15px var(--nmGlow) !important;

        color: white !important;

        font-size: 14px !important;
        font-weight: 800 !important;

        animation: none !important;
    }

    /* LITE */

    #nmMember[data-nm-plan="Lite"] {

        --nmGem: #53ffd0;
        --nmShade: #06483b;
        --nmGlow: #13e8a426;
    }

    /* PRO */

    #nmMember[data-nm-plan="Pro"] {

        --nmGem: #69cfff;
        --nmShade: #103a9c;
        --nmGlow: #147aff40;
    }

    /* ULTRA */

    #nmMember[data-nm-plan="Ultra"] {

        --nmGem: #ffdc94;
        --nmShade: #57218a;
        --nmGlow: #a855f745;
    }

    body header.nmNewHeader
    #workspaceHeader #nmMember::before {

        content: "" !important;

        position: absolute !important;

        width: 28px !important;
        height: 150% !important;

        top: -25% !important;
        left: -50% !important;

        background: linear-gradient(
            90deg,
            transparent,
            #ffffff25,
            transparent
        ) !important;

        pointer-events: none !important;

        animation: nmPlanShine 4s ease-in-out infinite !important;
    }

    body header.nmNewHeader
    #workspaceHeader #nmMember::after {

        display: none !important;
    }

    @keyframes nmPlanShine {

        0%, 45% {
            transform: translateX(0) skewX(-20deg);
        }

        100% {
            transform: translateX(190px) skewX(-20deg);
        }
    }

    #nmMember .nmGemIcon {

        display: block !important;

        width: 27px !important;
        height: 27px !important;

        flex-shrink: 0;

        color: var(--nmGem);

        filter: drop-shadow(
            0 0 4px var(--nmGem)
        );

        transform-origin: center;

        animation: nmGemFloat 3s ease-in-out infinite;
    }

    #nmMember[data-nm-plan="Ultra"]
    .nmGemIcon {

        animation: nmCrownRotate 5s linear infinite;
    }

    @keyframes nmCrownRotate {

        0% {
            transform: perspective(120px)
                       rotateY(0deg);
        }

        100% {
            transform: perspective(120px)
                       rotateY(360deg);
        }
    }

    @keyframes nmGemFloat {

        0%, 100% {
            transform: translateY(0) scale(1);
        }

        50% {
            transform: translateY(-2px) scale(1.08);
        }
    }

    body header.nmNewHeader
    #nmMember .nmPlanText {

        display: block !important;

        color: white !important;

        font-size: inherit !important;
        font-weight: 800 !important;

        line-height: 1 !important;

        letter-spacing: -.3px !important;
    }

    /* ===============================
       BOTTOM NAVIGATION
    =============================== */

    #nmPremiumDock {

        position: fixed;

        left: 50%;

        bottom: calc(
            12px + env(safe-area-inset-bottom)
        );

        transform: translateX(-50%);

        width: min(550px, calc(100% - 20px));

        display: grid;

        grid-template-columns:
            repeat(5, minmax(0, 1fr));

        gap: 4px;

        padding: 6px;

        box-sizing: border-box;

        z-index: 90;

        border-radius: 25px;

        border: 1.5px solid transparent;

        background:

            linear-gradient(
                145deg,
                #111a37,
                #0b1127
            ) padding-box,

            linear-gradient(
                110deg,
                #254ce7,
                #75ddff,
                #714cff,
                #2864fa
            ) border-box;

        box-shadow:
            0 8px 32px #02071965,
            0 0 18px #2456ee35,
            inset 0 0 14px #4268ed12;

        font-family: inherit;

        isolation: isolate;
    }

    #nmPremiumDock[hidden] {

        display: none !important;
    }

    #nmPremiumDock button {

        position: relative;

        display: flex;

        align-items: center;
        justify-content: center;

        flex-direction: column;

        gap: 5px;

        width: 100%;
        min-width: 0;

        height: 56px;

        padding: 0;

        border: 1px solid transparent;
        border-radius: 19px;

        background: transparent;

        color: #b6c0df;

        font-family: inherit;

        font-size: 12px;
        font-weight: 700;

        letter-spacing: -.2px;

        cursor: pointer;

        appearance: none;

        touch-action: manipulation;

        -webkit-tap-highlight-color: transparent;

        transition:
            background-color .2s ease,
            transform .2s ease,
            color .2s ease;
    }

    #nmPremiumDock button[aria-current="page"] {

        color: white;

        background: linear-gradient(
            140deg,
            #263879,
            #132654
        );

        border-color: #508bff65;

        box-shadow:
            inset 0 0 16px #447aff23,
            0 0 14px #2769ff20;
    }

    #nmPremiumDock
    button[aria-current="page"]::before {

        content: "";

        position: absolute;

        top: 0;
        left: 50%;

        transform: translateX(-50%);

        width: 28px;
        height: 3px;

        border-radius: 20px;

        background: #72d8ff;

        box-shadow:
            0 0 8px #54caff,
            0 0 15px #388bff;
    }

    #nmPremiumDock button:active {

        transform: scale(.91);
    }

    #nmPremiumDock button:focus-visible {

        outline: 2px solid #82cfff;
        outline-offset: 2px;
    }

    #nmPremiumDock svg {

        width: 22px;
        height: 22px;

        color: var(--icon-color);

        flex-shrink: 0;

        transform-origin: center;

        animation:
            nmNavFloat 3.2s ease-in-out infinite;

        animation-delay: var(--icon-delay);
    }

    /* HOME ANIMATION */

    @keyframes nmNavFloat {

        0%, 100% {
            transform: translateY(0);
        }

        50% {
            transform: translateY(-3px);
        }
    }

    /* PREDICTOR ANIMATION */

    #nmPremiumDock button:nth-child(2) svg {

        animation-name: nmPredictorSpark;
    }

    @keyframes nmPredictorSpark {

        0%, 100% {
            transform: scale(1) rotate(0);
        }

        50% {
            transform: scale(1.14) rotate(12deg);
        }
    }

    /* MCQ ANIMATION */

    #nmPremiumDock button:nth-child(3) svg {

        animation-name: nmMcqPulse;
    }

    @keyframes nmMcqPulse {

        0%, 100% {
            transform: scale(1);
        }

        50% {
            transform: scale(1.12);
        }
    }

    /* FLASHCARD ANIMATION */

    #nmPremiumDock button:nth-child(4) svg {

        animation-name: nmFlashTilt;
    }

    @keyframes nmFlashTilt {

        0%, 100% {
            transform: rotate(-5deg);
        }

        50% {
            transform: rotate(7deg) translateY(-2px);
        }
    }

    /* REVISION ANIMATION */

    #nmPremiumDock button:nth-child(5) svg {

        animation-name: nmRevisionMove;
    }

    @keyframes nmRevisionMove {

        0%, 100% {
            transform: translateY(0) scale(1);
        }

        50% {
            transform: translateY(-3px) scale(1.08);
        }
    }

    /* ===============================
       MOBILE RESPONSIVE
    =============================== */

    @media (max-width: 600px) {

        body:has(#workspace:not([hidden]))
        header.nm-header.nmNewHeader {

            padding-inline: 9px !important;
        }

        body header.nm-header.nmNewHeader
        #workspaceHeader #spHeaderSettings {

            width: 40px !important;
            height: 40px !important;

            border-radius: 13px !important;
        }

        body header.nmNewHeader
        #spHeaderSettings svg {

            width: 21px !important;
            height: 21px !important;
        }

        body:has(#workspace:not([hidden]))
        header.nm-header.nmNewHeader > a.logo {

            gap: 5px !important;
        }

        body:has(#workspace:not([hidden]))
        header.nm-header.nmNewHeader > a.logo b {

            width: 31px !important;
            height: 31px !important;

            border-radius: 10px !important;

            font-size: 18px !important;
        }

        body:has(#workspace:not([hidden]))
        header.nm-header.nmNewHeader
        > a.logo .nmPremiumWord {

            font-size: 17px !important;
            letter-spacing: -.8px !important;
        }

        body header.nm-header.nmNewHeader
        #workspaceHeader #nmMember {

            width: 58px !important;
            height: 44px !important;

            border-radius: 13px !important;

            flex-direction: column !important;

            gap: 2px !important;

            font-size: 11px !important;
        }

        #nmMember .nmGemIcon {

            width: 21px !important;
            height: 21px !important;
        }

        body header.nm-header.nmNewHeader
        #workspaceHeader #spNotificationBtn {

            width: 35px !important;

            margin-right: 60px !important;
        }

        body header.nmNewHeader
        #spNotificationBtn svg {

            width: 20px !important;
            height: 20px !important;
        }

        #nmPremiumDock {

            width: calc(100% - 16px);

            gap: 2px;

            padding: 5px;

            border-radius: 22px;

            bottom: calc(
                9px + env(safe-area-inset-bottom)
            );
        }

        #nmPremiumDock button {

            height: 53px;

            border-radius: 16px;

            font-size: 10.5px;

            gap: 5px;
        }

        #nmPremiumDock svg {

            width: 21px;
            height: 21px;
        }
    }

    /* EXTRA SMALL MOBILE */

    @media (max-width: 360px) {

        body:has(#workspace:not([hidden]))
        header.nm-header.nmNewHeader
        > a.logo .nmPremiumWord {

            font-size: 14px !important;
        }

        body:has(#workspace:not([hidden]))
        header.nm-header.nmNewHeader > a.logo b {

            width: 26px !important;
            height: 26px !important;

            font-size: 15px !important;
        }

        body header.nm-header.nmNewHeader
        #workspaceHeader #nmMember {

            width: 49px !important;
        }

        body header.nm-header.nmNewHeader
        #workspaceHeader #spNotificationBtn {

            margin-right: 50px !important;
            width: 31px !important;
        }

        #nmPremiumDock button {

            font-size: 9px;
        }
    }

    /* PERFORMANCE AND ACCESSIBILITY */

    @media (prefers-reduced-motion: reduce) {

        #nmPremiumDock svg,
        #nmMember .nmGemIcon,
        body header.nmNewHeader
        #workspaceHeader #nmMember::before {

            animation: none !important;
        }
    }

    `;

    document.head.appendChild(style);

    /* =========================================
       02. MEMBERSHIP DESIGN
    ========================================= */

    function updateMembership() {

        const badge = $("nmMember");
        const notification = $("spNotificationBtn");

        if (!badge || !notification) return;

        if (notification.nextElementSibling !== badge) {

            notification.after(badge);
        }

        const currentPlan = String(
            badge.dataset.tier ||
            badge.textContent ||
            "basic"
        ).trim().toLowerCase();

        let plan = "Lite";

        if (currentPlan.includes("ultra")) {

            plan = "Ultra";

        } else if (
            currentPlan.includes("premium") ||
            currentPlan === "pro"
        ) {

            plan = "Pro";
        }

        if (
            badge.dataset.nmPlan === plan &&
            badge.querySelector(".nmGemIcon")
        ) {

            return;
        }

        badge.dataset.nmPlan = plan;

        badge.setAttribute(
            "aria-label",
            plan + " membership"
        );

        const designs = {

            Lite: `
                <path
                    d="M12 1
                    Q14 10 23 12
                    Q14 14 12 23
                    Q10 14 1 12
                    Q10 10 12 1Z"
                />

                <path
                    d="M12 3V21M3 12H21"
                    stroke="#ffffff90"
                    stroke-width=".7"
                />
            `,

            Pro: `
                <path
                    d="M2 9L7 3H17L22 9L12 22Z"
                />

                <path
                    d="M2 9H22
                    M7 3L12 9L17 3
                    M7 9L12 22L17 9"
                    fill="none"
                    stroke="#b7ebff"
                    stroke-width="1"
                />
            `,

            Ultra: `
                <path
                    d="M2 6
                    L8 11
                    L12 2
                    L16 11
                    L22 6
                    L19 19
                    H5Z"
                />

                <path
                    d="M5 19
                    Q12 16 19 19
                    M8 11L12 16L16 11"
                    fill="none"
                    stroke="#ffdd91"
                />

                <path
                    d="M5 21H19"
                    stroke="#ffe5a9"
                    stroke-width="1.5"
                />

                <circle
                    cx="12"
                    cy="11"
                    r="1.4"
                    fill="#ffffff"
                    stroke="none"
                />
            `
        };

        const gradientColors = {

            Lite: [
                "#edfff8",
                "#19efac",
                "#006b55"
            ],

            Pro: [
                "#e8faff",
                "#279dff",
                "#1427a8"
            ],

            Ultra: [
                "#fff3c4",
                "#bd75ff",
                "#531292"
            ]
        };

        const colors = gradientColors[plan];

        badge.innerHTML = `

            <svg
                class="nmGemIcon"
                viewBox="0 0 24 24"
                aria-hidden="true"
                fill="url(#nmMembershipGradient)"
                stroke="currentColor"
                stroke-width="1.25"
                stroke-linejoin="round"
            >

                <defs>

                    <linearGradient
                        id="nmMembershipGradient"
                        x1="0%"
                        y1="0%"
                        x2="100%"
                        y2="100%"
                    >

                        <stop
                            offset="0%"
                            stop-color="${colors[0]}"
                        />

                        <stop
                            offset="45%"
                            stop-color="${colors[1]}"
                        />

                        <stop
                            offset="78%"
                            stop-color="${colors[2]}"
                        />

                        <stop
                            offset="100%"
                            stop-color="${colors[0]}"
                        />

                    </linearGradient>

                </defs>

                ${designs[plan]}

            </svg>

            <span class="nmPlanText">
                ${plan}
            </span>

        `;
    }

    /* =========================================
       03. NOTESMATE CENTER LOGO
    ========================================= */

    let originalLogo = null;

    function updateLogo() {

        const logo = header.querySelector("a.logo");

        if (
            !logo ||
            logo.querySelector(".nmPremiumWord")
        ) {

            return;
        }

        originalLogo = [...logo.childNodes];

        const icon = document.createElement("b");

        icon.textContent = "N.";

        const name = document.createElement("span");

        name.className = "nmPremiumWord";

        name.textContent = "NotesMate";

        logo.replaceChildren(icon, name);
    }

    function restoreLogo() {

        const logo = header.querySelector("a.logo");

        if (logo && originalLogo) {

            logo.replaceChildren(...originalLogo);

            originalLogo = null;
        }
    }

    /* =========================================
       04. NAVIGATION ICONS
    ========================================= */

    const navigationItems = [

        {
            name: "Home",
            color: "#b69aff",
            match: /^home$/i,

            icon: `
                M3 11L12 3L21 11
                M5 10V21H10V14H14V21H19V10
            `
        },

        {
            name: "Predictor",
            color: "#8fa6ff",
            match: /predictor/i,

            icon: `
                M10 3L12.5 9.5L19 12
                L12.5 14.5L10 21
                L7.5 14.5L1 12
                L7.5 9.5Z
                M19 2V8
                M16 5H22
            `
        },

        {
            name: "MCQs",
            color: "#47e6b2",
            match: /mcq/i,

            icon: `
                M5 2H19Q21 2 21 4
                V20Q21 22 19 22
                H5Q3 22 3 20
                V4Q3 2 5 2Z
                M6 8L8 10L11 6
                M14 8H18
                M6 15L8 17L11 13
                M14 15H18
            `
        },

        {
            name: "Flashcards",
            color: "#ffcb48",
            match: /flashcard/i,

            icon: `
                M3 7H18V21H3Z
                M7 3H21V17
                M7 12H14
                M7 16H11
            `
        },

        {
            name: "Revision",
            color: "#ff83ba",
            match: /revision|bookmark/i,

            icon: `
                M5 3H19V21L12 17L5 21Z
                M9 10L11 12L15 7
            `
        }
    ];

    /* =========================================
       05. CREATE BOTTOM NAVIGATION
    ========================================= */

    const dock = document.createElement("nav");

    dock.id = "nmPremiumDock";

    dock.hidden = true;

    dock.setAttribute(
        "aria-label",
        "Student navigation"
    );

    document.body.appendChild(dock);

    let originalActions = [];

    function setActive(index) {

        [...dock.children].forEach((button, i) => {

            if (i === index) {

                button.setAttribute(
                    "aria-current",
                    "page"
                );

            } else {

                button.removeAttribute(
                    "aria-current"
                );
            }
        });
    }

    /* =========================================
       06. CONNECT EXISTING FUNCTIONS
    ========================================= */

    function discoverActions() {

        const sidebarButtons = [

            ...document.querySelectorAll(
                "#spSidebar button, #spSidebar a"
            )
        ];

        const oldHomeButton = [

            ...document.querySelectorAll("button, a")

        ].find(button => {

            if (
                dock.contains(button) ||
                button.closest(
                    "#spSidebar, dialog, header"
                )
            ) {

                return false;
            }

            if (
                button.textContent.trim() !== "Home"
            ) {

                return false;
            }

            const parent = button.parentElement;

            if (!parent) return false;

            const text = parent.textContent;

            return (
                parent.children.length <= 6 &&
                /predictor/i.test(text) &&
                /mcq/i.test(text) &&
                /flashcard/i.test(text) &&
                text.length < 250
            );
        });

        const oldDock = oldHomeButton?.parentElement;

        if (oldDock) {

            oldDock.dataset.nmOldDock = "true";
        }

        const oldButtons = oldDock

            ? [...oldDock.querySelectorAll("button, a")]

            : [];

        originalActions = navigationItems.map(
            (item, index) => {

                if (index === 4 && $("npLibrary")) {

                    return $("npLibrary");
                }

                return [

                    ...oldButtons,
                    ...sidebarButtons

                ].find(button => {

                    const text =
                        button.textContent.trim();

                    const aria =
                        button.getAttribute("aria-label") || "";

                    return (
                        item.match.test(text) ||
                        item.match.test(aria)
                    );
                });
            }
        );
    }

    navigationItems.forEach((item, index) => {

        const button = document.createElement("button");

        button.type = "button";

        button.setAttribute(
            "aria-label",
            item.name
        );

        button.style.setProperty(
            "--icon-color",
            item.color
        );

        button.style.setProperty(
            "--icon-delay",
            `${index * -0.5}s`
        );

        button.innerHTML = `

            <svg
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                stroke-width="1.9"
                stroke-linecap="round"
                stroke-linejoin="round"
                aria-hidden="true"
            >

                <path d="${item.icon}"/>

            </svg>

            <span>${item.name}</span>

        `;

        button.addEventListener("click", () => {

            discoverActions();

            const action = originalActions[index];

            if (!action) {

                console.warn(
                    "NotesMate navigation action missing",
                    item.name
                );

                return;
            }

            action.click();

            setActive(index);
        });

        dock.appendChild(button);
    });

    /* =========================================
       07. ACTIVE NAVIGATION SYNC
    ========================================= */

    document.addEventListener("click", event => {

        const target = event.target.closest(
            "button, a"
        );

        if (
            !target ||
            dock.contains(target) ||
            dock.hidden
        ) {

            return;
        }

        const index = originalActions.indexOf(target);

        if (index >= 0) {

            setActive(index);

            return;
        }

        const text = target.textContent.trim();

        if (
            target.matches("header .logo") ||
            /^back( to home)?$/i.test(text)
        ) {

            setActive(0);

        } else if (/open predictor/i.test(text)) {

            setActive(1);

        } else if (/open mcq/i.test(text)) {

            setActive(2);

        } else if (/open flashcard/i.test(text)) {

            setActive(3);

        } else if (/^revision$/i.test(text)) {

            setActive(4);
        }

    }, true);

    /* =========================================
       08. PORTAL VISIBILITY
    ========================================= */

    function syncPortal() {

        const isOpen = (
            !workspace.hidden &&
            !headerBox.hidden
        );

        header.classList.toggle(
            "nmNewHeader",
            isOpen
        );

        dock.hidden = !isOpen;

        if (!isOpen) {

            restoreLogo();

            setActive(0);

            return;
        }

        updateLogo();

        updateMembership();

        discoverActions();
    }

    /* =========================================
       09. PERFORMANCE OPTIMIZATION
    ========================================= */

    let scheduled = false;

    function scheduleSync() {

        if (scheduled) return;

        scheduled = true;

        requestAnimationFrame(() => {

            scheduled = false;

            syncPortal();
        });
    }

    const observer = new MutationObserver(
        scheduleSync
    );

    observer.observe(document.body, {

        childList: true,

        subtree: true,

        attributes: true,

        attributeFilter: [
            "hidden",
            "data-tier"
        ]
    });

    /* INITIAL LOAD */

    setActive(0);

    syncPortal();

})();