/* ==========================================
   NOTESMATE V7.5
   LUXURY MEMBERSHIP BADGES
========================================== */

"use strict";

(() => {

    const plans = {

        basic: {

            name: "Lite",

            image: "./badges/lite.png",

            theme: "lite",

            width: 2048,

            height: 682,

            textX: 960,

            jewels: []

        },

        premium: {

            name: "Pro",

            image: "./badges/pro.png",

            theme: "pro",

            width: 2048,

            height: 684,

            textX: 950,

            jewels: [

                [311, 209],

                [577, 115],

                [841, 209]

            ]

        },

        ultra: {

            name: "Ultra",

            image: "./badges/ultra.png",

            theme: "ultra",

            width: 2048,

            height: 661,

            textX: 835,

            jewels: [

                [240, 205],

                [497, 117],

                [753, 205]

            ]

        }

    };


    /* ======================================
       CROWN JEWEL SPARKLES
    ====================================== */

    function createJewels(plan) {

        return plan.jewels.map(

            ([x, y], index) => `

                <g transform="translate(${x} ${y})">

                    <g
                        class="nm75Spark"
                        style="--delay:${index * 0.85}s"
                    >

                        <circle
                            cx="0"
                            cy="0"
                            r="48"
                            fill="url(#nm75Halo)"
                        />

                        <path
                            d="
                                M0 -58
                                Q4 -6 44 0
                                Q4 5 0 58
                                Q-4 5 -44 0
                                Q-4 -6 0 -58
                            "
                            fill="#fffce0"
                        />

                        <circle
                            cx="0"
                            cy="0"
                            r="9"
                            fill="#ffffff"
                        />

                    </g>

                </g>

            `

        ).join("");

    }


    /* ======================================
       ULTRA CROWN BASE
    ====================================== */

    function createUltraBase() {

        return `

            <g class="nm75UltraBase">

                <ellipse

                    cx="497"
                    cy="481"

                    rx="191"
                    ry="43"

                    fill="none"

                    stroke="#ffe6a0"

                    stroke-opacity=".35"

                    stroke-width="9"

                />

                <ellipse

                    class="nm75BaseRotation"

                    cx="497"
                    cy="481"

                    rx="191"
                    ry="43"

                    fill="none"

                    stroke="url(#nm75Gold)"

                    stroke-width="14"

                    stroke-linecap="round"

                    pathLength="1000"

                    stroke-dasharray="115 885"

                />

                <ellipse

                    class="nm75BaseRotation nm75BaseSecond"

                    cx="497"
                    cy="481"

                    rx="191"
                    ry="43"

                    fill="none"

                    stroke="#fffce9"

                    stroke-width="8"

                    stroke-linecap="round"

                    pathLength="1000"

                    stroke-dasharray="48 952"

                />

            </g>

        `;

    }


    /* ======================================
       LITE EMERALD WING
    ====================================== */

    // Isolate the existing emblems in the original artwork coordinates.
    const icons = {
        lite: {view:"195 65 722 530", path:"M211 573 Q265 486 310 370 Q397 226 695 187 Q847 158 900 81 Q894 260 650 330 Q794 326 825 277 Q780 421 590 432 Q640 448 680 429 Q561 548 419 496 Q295 466 211 573Z"},
        pro: {view:"260 60 634 540", path:"M305 228 A28 28 0 1 1 337 199 L450 269 L563 138 A29 29 0 1 1 589 138 L706 269 L817 199 A28 28 0 1 1 846 230 L793 502 C778 583 373 583 357 502Z"},
        ultra: {view:"198 74 600 502", path:"M233 228 A27 27 0 1 1 264 210 L386 280 L485 138 A26 26 0 1 1 510 138 L610 280 L729 210 A27 27 0 1 1 760 228 L695 488 C682 557 320 557 298 488Z"}
    };

    function renderBadge(badge) {

        const tier = badge.dataset.tier;

        const plan = plans[tier] || ({lite:plans.basic,pro:plans.premium})[tier];

        if (!plan) return;


        if (

            badge.dataset.nm75 === tier &&

            (badge.querySelector(".nm75Art") || badge.textContent === "🪽" || badge.textContent === "👑")

        ) return;


        badge.dataset.nm75 = tier;

        badge.dataset.luxury = plan.theme;

        badge.setAttribute(

            "aria-label",

            plan.name + " membership — Compare plans"

        );

        badge.title = plan.name + " Membership";


        const icon = icons[plan.theme];
        badge.textContent = plan.theme === "lite" ? "🪽" : "👑";


        const image = new Image();

        image.decoding = "async";


        image.onload = () => {

            if (

                !badge.isConnected ||

                badge.dataset.tier !== tier

            ) return;


            badge.innerHTML = `

                <svg

                    class="nm75Art"

                    viewBox="${icon.view}"

                    width="${plan.width}"

                    height="${plan.height}"

                    preserveAspectRatio="xMidYMid meet"

                    aria-hidden="true"

                    xmlns="http://www.w3.org/2000/svg"

                >

                    <defs>

                        <!-- GOLD METALLIC LIGHT -->

                        <linearGradient
                            id="nm75Gold"
                            x1="0%"
                            y1="0%"
                            x2="100%"
                            y2="100%"
                        >

                            <stop
                                offset="0%"
                                stop-color="#b76b13"
                            />

                            <stop
                                offset="28%"
                                stop-color="#ffd986"
                            />

                            <stop
                                offset="50%"
                                stop-color="#fffef4"
                            />

                            <stop
                                offset="72%"
                                stop-color="#ffd878"
                            />

                            <stop
                                offset="100%"
                                stop-color="#c7801d"
                            />

                        </linearGradient>


                        <!-- SILVER LIGHT -->

                        <linearGradient id="nm75Silver">

                            <stop
                                offset="0%"
                                stop-color="#a9b7c1"
                            />

                            <stop
                                offset="50%"
                                stop-color="#ffffff"
                            />

                            <stop
                                offset="100%"
                                stop-color="#bcffed"
                            />

                        </linearGradient>


                        <!-- JEWEL HALO -->

                        <radialGradient id="nm75Halo">

                            <stop
                                offset="0%"
                                stop-color="#ffffff"
                                stop-opacity="1"
                            />

                            <stop
                                offset="45%"
                                stop-color="#fff3ac"
                                stop-opacity=".8"
                            />

                            <stop
                                offset="100%"
                                stop-color="#ffbf35"
                                stop-opacity="0"
                            />

                        </radialGradient>


                        <!-- TEXT SHIMMER -->

                        <linearGradient id="nm75Shine">

                            <stop
                                offset="0%"
                                stop-color="#ffffff"
                                stop-opacity="0"
                            />

                            <stop
                                offset="38%"
                                stop-color="#ffffff"
                                stop-opacity=".15"
                            />

                            <stop
                                offset="50%"
                                stop-color="#ffffff"
                                stop-opacity=".8"
                            />

                            <stop
                                offset="62%"
                                stop-color="#ffffff"
                                stop-opacity=".15"
                            />

                            <stop
                                offset="100%"
                                stop-color="#ffffff"
                                stop-opacity="0"
                            />

                        </linearGradient>


                        <!-- EMERALD WING LIGHT -->

                        <linearGradient id="nm75Emerald">

                            <stop
                                offset="0%"
                                stop-color="#7fffd4"
                                stop-opacity="0"
                            />

                            <stop
                                offset="50%"
                                stop-color="#caffed"
                                stop-opacity=".75"
                            />

                            <stop
                                offset="100%"
                                stop-color="#48ffb6"
                                stop-opacity="0"
                            />

                        </linearGradient>


                        <clipPath id="nm82Icon"><path d="${icon.path}"/></clipPath>
                    </defs>
                    <g clip-path="url(#nm82Icon)">
                        <image href="${plan.image}" width="${plan.width}" height="${plan.height}" preserveAspectRatio="none"/>
                        ${plan.theme === "ultra" ? createUltraBase() : ""}
                    </g>
                    ${createJewels(plan)}
                </svg>

            `;

        };


        image.onerror = () => {

            if (badge.dataset.tier !== tier) return;

            console.warn(

                "NotesMate badge image not found:",

                plan.image

            );

        };


        image.src = plan.image;

    }


    /* ======================================
       AUTOMATIC MEMBERSHIP SYNC
    ====================================== */

    const header = document.getElementById(

        "workspaceHeader"

    );

    if (!header) return;


    function syncBadge() {

        const badge = document.getElementById(

            "nmMember"

        );

        if (!badge) return;

        renderBadge(badge);

    }


    const observer = new MutationObserver(

        syncBadge

    );


    observer.observe(header, {

        childList: true,

        subtree: true,

        attributes: true,

        attributeFilter: [

            "data-tier"

        ]

    });


    syncBadge();

})();