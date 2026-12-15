
/* =========================================================
   NOTESMATE — ADMIN DRAFT ENGINE
   PHASE 2.3.1

   - Debounced automatic draft saving
   - Same-tab draft recovery
   - Owner-specific draft isolation
   - Unsaved changes warning
   - Storage failure handling
   - No permanent localStorage drafts
========================================================= */

"use strict";

const PREFIX = "nm-admin-draft-v1:";

const SAVE_DELAY = 800;

const MAX_LENGTH = 50000;


/* =========================================================
   REUSABLE DRAFT CONTROLLER
========================================================= */

export function createDraftController({

    uid,

    editorId,

    fields,

    statusElement,

    onChange = () => { }

}) {

    if (!uid || !editorId) {

        throw new Error("Verified owner and editor required.");

    }

    const storageKey = PREFIX + uid + ":" + editorId;

    let timer = null;

    let dirty = false;

    let destroyed = false;

    let storageAvailable = true;

    let bypassWarning = false;

    let warningRegistered = false;


    /* Read registered form fields only */

    function collect() {

        const values = {};

        for (const [name, element] of Object.entries(fields)) {

            values[name] = element.value;

        }

        return values;

    }


    function setStatus(message, state = "idle") {

        if (!statusElement) return;

        statusElement.textContent = message;

        statusElement.dataset.state = state;

    }


    /* Native browser warning */

    function beforeUnload(event) {

        if (destroyed || bypassWarning || !dirty) return;

        flush();

        event.preventDefault();

        event.returnValue = "";

    }


    function updateWarning() {

        const required = dirty && !destroyed;

        if (required && !warningRegistered) {

            window.addEventListener(

                "beforeunload",

                beforeUnload

            );

            warningRegistered = true;

        } else if (!required && warningRegistered) {

            window.removeEventListener(

                "beforeunload",

                beforeUnload

            );

            warningRegistered = false;

        }

    }


    function notify() {

        updateWarning();

        onChange({

            dirty,

            storageAvailable

        });

    }


    /* Save current draft immediately */

    function flush() {

        clearTimeout(timer);

        if (destroyed) return false;

        if (!dirty) return true;

        try {

            const data = {

                version: 1,

                uid,

                editorId,

                savedAt: Date.now(),

                values: collect()

            };

            const serialized = JSON.stringify(data);

            if (serialized.length > MAX_LENGTH) {

                throw new Error("Draft storage limit exceeded.");

            }

            sessionStorage.setItem(

                storageKey,

                serialized

            );

            storageAvailable = true;

            setStatus(

                "Draft saved · Not published",

                "saved"

            );

            return true;

        } catch {

            storageAvailable = false;

            setStatus(

                "Draft not saved. Keep this page open.",

                "error"

            );

            return false;

        } finally {

            notify();

        }

    }


    /* Restore only after owner verification */

    function restore() {

        try {

            const raw = sessionStorage.getItem(storageKey);

            if (!raw) return false;

            const data = JSON.parse(raw);

            if (

                data.version !== 1 ||

                data.uid !== uid ||

                data.editorId !== editorId ||

                !data.values ||

                typeof data.values !== "object"

            ) {

                return false;

            }

            for (const [name, element] of Object.entries(fields)) {

                const value = data.values[name];

                if (typeof value === "string") {

                    const limit = element.maxLength > 0

                        ? element.maxLength

                        : MAX_LENGTH;

                    element.value = value.slice(0, limit);

                }

            }

            dirty = true;

            setStatus(

                "Previous draft recovered",

                "saved"

            );

            notify();

            return true;

        } catch {

            storageAvailable = false;

            setStatus(

                "Draft recovery unavailable",

                "error"

            );

            notify();

            return false;

        }

    }


    /* Debounced editing listener */

    function handleInput() {

        if (destroyed) return;

        dirty = true;

        clearTimeout(timer);

        setStatus(

            "Saving draft...",

            "saving"

        );

        notify();

        timer = setTimeout(

            flush,

            SAVE_DELAY

        );

    }


    /* Flush when the page goes into background */

    function handleVisibility() {

        if (document.visibilityState === "hidden") {

            flush();

        }

    }


    function markCommitted() {

        clearTimeout(timer);

        try {

            sessionStorage.removeItem(storageKey);

            dirty = false;

            setStatus("No unpublished changes", "idle");

            notify();

            return true;

        } catch {

            setStatus(

                "Unable to remove saved draft",

                "error"

            );

            return false;

        }

    }


    function discard() {

        if (!markCommitted()) return false;

        for (const element of Object.values(fields)) {

            element.value = "";

        }

        setStatus("Draft cleared", "idle");

        return true;

    }


    function allowNavigationOnce() {

        bypassWarning = true;

    }


    function destroy({

        preserve = true

    } = {}) {

        if (destroyed) return;

        if (preserve) flush();

        else {

            try {

                sessionStorage.removeItem(storageKey);

            } catch { }

        }

        destroyed = true;

        clearTimeout(timer);

        window.removeEventListener(

            "beforeunload",

            beforeUnload

        );

        document.removeEventListener(

            "visibilitychange",

            handleVisibility

        );

        for (const element of Object.values(fields)) {

            element.removeEventListener(

                "input",

                handleInput

            );

            element.value = "";

        }

        dirty = false;

        warningRegistered = false;

    }


    for (const element of Object.values(fields)) {

        element.addEventListener(

            "input",

            handleInput

        );

    }


    document.addEventListener(

        "visibilitychange",

        handleVisibility

    );


    return Object.freeze({

        restore,

        flush,

        discard,

        destroy,

        markCommitted,

        allowNavigationOnce,

        hasChanges: () => dirty,

        canSave: () => storageAvailable

    });

}
