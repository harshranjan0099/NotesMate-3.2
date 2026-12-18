/* ==========================================
   NOTESMATE 6.1
   MATHEMATICAL EQUATION ENGINE
========================================== */

/* ==========================================
   NOTESMATE V6.4
   MATHEMATICAL RENDERING ENGINE
========================================== */

export function equations(root) {

    if (!root || !window.katex) return;

    const walker = document.createTreeWalker(
        root,
        NodeFilter.SHOW_TEXT
    );

    const nodes = [];

    while (walker.nextNode()) {

        nodes.push(walker.currentNode);

    }

    for (const node of nodes) {

        const parent = node.parentElement;

        if (!parent) continue;

        if (
            parent.closest(
                "math, .eq, .katex, button, script, style, textarea, code, pre"
            )
        ) {
            continue;
        }

        const text = node.data;

        /*
           Supported equation formats:

           \(...\)
           \[...\]
           $$...$$
           $x^2$

           Currency beginning with a digit
           remains normal text.
        */

        const rx =
            /\\\[([\s\S]*?)\\\]|\\\(([\s\S]*?)\\\)|\$\$([\s\S]*?)\$\$|(?<!\\)\$(?![\s\d$])([^$\n]*?[^\s$\n])\$(?!\d)/g;

        const fragment =
            document.createDocumentFragment();

        let last = 0;

        let changed = false;

        for (const match of text.matchAll(rx)) {

            const tex = (

                match[1] ??
                match[2] ??
                match[3] ??
                match[4] ??
                ""

            ).trim();

            if (!tex) continue;

            const inTable = Boolean(

                parent.closest("td, th")

            );

            const displayEquation =

                match[1] != null ||

                match[3] != null;

            const complexEquation =

                tex.length > 35 ||

                /\\(frac|dfrac|begin|sum|int|lim|prod|sqrt)\b/.test(tex);

            const block =

                !inTable &&

                (
                    displayEquation ||
                    complexEquation
                );

            const element =
                document.createElement("span");

            element.className = block

                ? "eq wide nm64Equation"

                : "eq nm64InlineEquation";

            try {

                window.katex.render(

                    tex,

                    element,

                    {

                        output: "mathml",

                        displayMode: block,

                        trust: false,

                        strict: "ignore",

                        throwOnError: true,

                        maxExpand: 500,

                        maxSize: 12

                    }

                );

            } catch {

                element.className =
                    "nm64MathFallback";

                element.textContent = tex;

            }

            fragment.append(

                text.slice(last, match.index),

                element

            );

            last = match.index + match[0].length;

            changed = true;

        }

        if (changed) {

            fragment.append(

                text.slice(last)

            );

            node.replaceWith(fragment);

        }

    }

}


/* ==========================================
   PREMIUM NOTES GENERATION LOADER
========================================== */

export function loading(root) {

    const dialog = document.createElement("dialog");

    dialog.className = "n7load";

    dialog.innerHTML = `

        <div class="n7LoaderLogo">

            <div class="n7Orbit"></div>

            <strong>N.</strong>

        </div>

        <h2>NotesMate AI</h2>

        <div class="n7LoaderTrack">

            <div class="n7LoaderLight"></div>

        </div>

        <p role="status"></p>

        <div class="n7LoaderDots">

            <i></i>

            <i></i>

            <i></i>

        </div>

    `;
    /* ==========================================
       NOTESMATE 6.2
       GENERATION WAIT MESSAGE
    ========================================== */

    const waitMessage = document.createElement("div");

    waitMessage.className = "nm62WaitMessage";

    waitMessage.innerHTML = `

    <div class="nm62WaitDivider"></div>

    <div class="nm62WaitTime">

        <svg
            viewBox="0 0 24 24"
            width="17"
            height="17"
            fill="none"
            stroke="currentColor"
            stroke-width="1.8"
            stroke-linecap="round"
            stroke-linejoin="round"
            aria-hidden="true"
        >

            <circle
                cx="12"
                cy="12"
                r="9"
            />

            <path d="M12 7V12L15 14"/>

        </svg>

        Please wait upto 50 seconds.

    </div>

    <div class="nm62WaitWarning">

        Do not press the back button.

    </div>

`;

    dialog.appendChild(waitMessage);
    root.append(dialog);

    dialog.showModal();

    const steps = [

        "Understanding your topic...",

        "Organising important concepts...",

        "Preparing your notes...",

        "Creating exam questions...",

        "Finalising your study material..."

    ];

    const message = dialog.querySelector("p");

    let index = 0;

    function showStep() {

        message.textContent = steps[index];

        if (

            !window.matchMedia(
                "(prefers-reduced-motion: reduce)"
            ).matches

        ) {

            message.animate(

                [

                    {

                        opacity: 0,

                        transform: "translateY(8px)"

                    },

                    {

                        opacity: 1,

                        transform: "translateY(0)"

                    }

                ],

                {

                    duration: 350,

                    easing: "ease-out"

                }

            );

        }

        index++;

        if (index >= steps.length) {

            clearInterval(timer);

        }

    }

    const timer = setInterval(
        showStep,
        2300
    );

    showStep();

    dialog.oncancel = event => {

        event.preventDefault();

    };

    return () => {

        clearInterval(timer);

        if (dialog.open) {

            dialog.close();

        }

        dialog.remove();

    };

}