
/* =========================================================
   NOTESMATE — INDEPENDENT ADMIN BOOT CONTROLLER
========================================================= */

(() => {

    "use strict";
    console.info("[NotesMate] Admin Boot Controller started");

    const loader = document.getElementById("adminBootLoader");

    const title = document.getElementById("adminBootTitle");

    const message = document.getElementById("adminBootMessage");

    const recovery = document.getElementById("adminBootRecovery");

    const root = document.documentElement;

    let finished = false;

    let failed = false;

    let watchdog = null;


    function updateStep(id, state) {

        if (finished || failed) return;

        const element = document.getElementById(id);

        if (!element) return;

        const labels = {

            pending: "WAITING",

            active: "CHECKING",

            done: "VERIFIED",

            skipped: "NOT REQUIRED",

            error: "FAILED"

        };

        element.dataset.state = state;

        element.querySelector("small").textContent =

            labels[state] || "WAITING";

    }


    function update(titleText, messageText) {

        if (finished || failed) return;

        title.textContent = titleText;

        message.textContent = messageText;

    }


    function fail(text) {

        if (finished || failed) return;

        failed = true;

        clearTimeout(watchdog);

        root.classList.add("admin-booting");

        document.getElementById("adminDashboard").hidden = true;

        document.getElementById("adminDashboard")

            .setAttribute("inert", "");

        document.getElementById("adminLoginBtn").disabled = true;

        loader.classList.add("boot-failed");

        loader.setAttribute("aria-busy", "false");

        title.textContent = "Connection interrupted";

        message.textContent = text;

        recovery.hidden = false;

    }


    function finish() {

        if (finished || failed) return;

        finished = true;

        clearTimeout(watchdog);

        loader.setAttribute("aria-busy", "false");

        loader.setAttribute("aria-hidden", "true");

        root.classList.remove("admin-booting");

        loader.classList.add("boot-exit");

        setTimeout(() => {

            loader.hidden = true;

        }, 320);

    }


    /* Public interface for admin-auth.js */

    window.nmAdminBoot = Object.freeze({

        update,

        step: updateStep,

        finish,

        fail,

        hasFailed: () => failed

    });


    /* Independent failure timeout */

    watchdog = setTimeout(() => {

        fail(

            "Startup is taking longer than expected. " +

            "Check your connection and retry."

        );

    }, 45000);


    /* Detect missing authentication module */

    const authScript = document.getElementById(

        "adminAuthScript"

    );

    authScript?.addEventListener("error", () => {

        fail(

            "The authentication module could not be loaded. " +

            "Please reload the administration portal."

        );

    });


    /* Hide restored private UI before leaving */

    window.addEventListener("pagehide", () => {

        root.classList.add("admin-booting");

        loader.hidden = false;

        loader.classList.remove("boot-exit");

        loader.removeAttribute("aria-hidden");

        title.textContent = "Restoring administration";

        message.textContent =

            "Rechecking your secure administrator session...";

    });

})();
