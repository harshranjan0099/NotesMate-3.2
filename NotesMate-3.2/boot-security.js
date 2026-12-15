/* ======================================================
   NOTESMATE — INDEPENDENT BOOT SECURITY
   PHASE 1.5

   - Independent loader watchdog
   - Firebase module failure recovery
   - Network interruption handling
   - Contact form protection
   - No external dependencies
====================================================== */

(() => {

    "use strict";


    /* ==============================================
       01. BOOT CONFIGURATION
    ============================================== */

    const BOOT_TIMEOUT = 25000;

    let bootTimer = null;

    let bootObserver = null;

    let bootFinished = false;


    /* ==============================================
       02. ELEMENT REFERENCES
    ============================================== */

    const loader =
        document.getElementById("appLoader");

    const recovery =
        document.getElementById("bootRecovery");

    const recoveryTitle =
        document.getElementById("bootRecoveryTitle");

    const recoveryMessage =
        document.getElementById("bootRecoveryMessage");

    const retryButton =
        document.getElementById("bootRetry");

    const contactForm =
        document.getElementById("contactForm");

    const contactStatus =
        document.getElementById("contactStatus");

    const mainScript =
        document.getElementById("mainAppScript");


    /* ==============================================
       03. CONTACT FORM PROTECTION

       Contact delivery is currently unavailable.
       Never submit personal information.
    ============================================== */

    if (contactForm) {

        contactForm.addEventListener(

            "submit",

            event => {

                event.preventDefault();

                event.stopImmediatePropagation();

                if (contactStatus) {

                    contactStatus.textContent =

                        "Message delivery is not available yet.";

                }

            },

            true

        );


        contactForm.querySelectorAll(

            "input, textarea, button, select"

        ).forEach(element => {

            element.disabled = true;

        });

    }


    /* ==============================================
       04. CLEANUP WATCHDOG
    ============================================== */

    function stopWatchdog() {

        bootFinished = true;

        clearTimeout(bootTimer);

        if (bootObserver) {

            bootObserver.disconnect();

            bootObserver = null;

        }

        window.removeEventListener(

            "online",

            updateConnectionMessage

        );

        window.removeEventListener(

            "offline",

            updateConnectionMessage

        );

    }


    /* ==============================================
       05. NORMAL APPLICATION STARTUP
    ============================================== */

    function hasAppCompletedBoot() {

        return (

            !loader ||

            !loader.isConnected ||

            loader.classList.contains("loader-exit")

        );

    }


    /* ==============================================
       06. CONNECTION MESSAGE
    ============================================== */

    function updateConnectionMessage() {

        if (

            bootFinished ||

            !recovery ||

            recovery.hidden

        ) {

            return;

        }


        if (!navigator.onLine) {

            recoveryTitle.textContent =

                "You appear to be offline";


            recoveryMessage.textContent =

                "Please reconnect to the internet and retry.";

        } else {

            recoveryTitle.textContent =

                "Connection interrupted";


            recoveryMessage.textContent =

                "NotesMate couldn't finish loading. Please retry.";

        }

    }


    /* ==============================================
       07. DISPLAY SAFE RECOVERY SCREEN
    ============================================== */

    function showBootRecovery() {

        if (bootFinished) return;


        if (hasAppCompletedBoot()) {

            stopWatchdog();

            return;

        }


        if (!recovery) return;


        recovery.hidden = false;


        updateConnectionMessage();


        const loadingTrack =

            loader?.querySelector(".loader-track");


        const loadingMessage =

            loader?.querySelector("p");


        if (loadingTrack) {

            loadingTrack.hidden = true;

        }


        if (loadingMessage) {

            loadingMessage.hidden = true;

        }


        loader?.setAttribute(

            "aria-busy",

            "false"

        );


        retryButton?.focus();

    }


    /* ==============================================
       08. RETRY CONNECTION
    ============================================== */

    if (retryButton) {

        retryButton.addEventListener(

            "click",

            () => {

                retryButton.disabled = true;

                retryButton.textContent =

                    "Reconnecting...";


                window.location.reload();

            }

        );

    }


    /* ==============================================
       09. NETWORK STATUS MONITORING
    ============================================== */

    window.addEventListener(

        "online",

        updateConnectionMessage

    );


    window.addEventListener(

        "offline",

        updateConnectionMessage

    );


    /* ==============================================
       10. FIREBASE / MODULE LOAD FAILURE
    ============================================== */

    if (mainScript) {

        mainScript.addEventListener(

            "error",

            showBootRecovery,

            { once: true }

        );

    }


    /* ==============================================
       11. DETECT NORMAL LOADER EXIT

       Compatible with existing script.js.
    ============================================== */

    if (hasAppCompletedBoot()) {

        stopWatchdog();

        return;

    }


    if (

        loader &&

        "MutationObserver" in window

    ) {

        bootObserver = new MutationObserver(() => {

            if (hasAppCompletedBoot()) {

                stopWatchdog();

            }

        });


        bootObserver.observe(loader, {

            attributes: true,

            attributeFilter: ["class"]

        });


        bootObserver.observe(loader.parentNode, {

            childList: true

        });

    }


    /* ==============================================
       12. INDEPENDENT BOOT TIMEOUT
    ============================================== */

    bootTimer = setTimeout(() => {

        if (hasAppCompletedBoot()) {

            stopWatchdog();

            return;

        }

        showBootRecovery();

    }, BOOT_TIMEOUT);


})();


/* ======================================================
   END — NOTESMATE BOOT SECURITY
====================================================== */