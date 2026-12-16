/* =========================================================
   NOTESMATE — FIREBASE SECURITY CONFIGURATION
   PHASE 1.7 — APP CHECK INTEGRATION
========================================================= */


/* Firebase Application */

import {

    initializeApp,
    getApps

} from "https://www.gstatic.com/firebasejs/11.10.0/firebase-app.js";


/* Firebase Authentication */

import {

    getAuth,
    initializeAuth,
    GoogleAuthProvider,
    signInWithPopup,
    onAuthStateChanged,
    signOut,
    setPersistence,
    browserLocalPersistence,
    browserSessionPersistence,
    inMemoryPersistence,
    browserPopupRedirectResolver,
    reauthenticateWithPopup,
    getIdTokenResult

} from "https://www.gstatic.com/firebasejs/11.10.0/firebase-auth.js";


/* Firebase Firestore */

/* Firebase Firestore */

import {

    getFirestore,
    doc,
    getDoc,
    getDocFromServer,
    setDoc,
    updateDoc,
    serverTimestamp,

    // Phase 3.3 — Dashboard database functions

    collection,
    getCountFromServer,
    onSnapshot,
    query,
    where,
    orderBy,
    limit,
    getDocsFromServer

} from "https://www.gstatic.com/firebasejs/11.10.0/firebase-firestore.js";

/* Firebase App Check */

import {

    initializeAppCheck,
    ReCaptchaEnterpriseProvider

} from "https://www.gstatic.com/firebasejs/11.10.0/firebase-app-check.js";


/* =========================================================
   01. FIREBASE PROJECT CONFIGURATION
========================================================= */

const firebaseConfig = {

    apiKey: "AIzaSyD3s6BDN2J-qSUtkKQunqzMQSCtUFXIsj4",

    authDomain: "notesmate-fd7cf.firebaseapp.com",

    projectId: "notesmate-fd7cf",

    storageBucket: "notesmate-fd7cf.firebasestorage.app",

    messagingSenderId: "632379433283",

    appId: "1:632379433283:web:185eeb773e85ffecf44ff6",

    measurementId: "G-GRNRK6R22J"

};


/* =========================================================
   02. RECAPTCHA ENTERPRISE SITE KEY

   Paste your generated public site key below.
   Never paste a private secret or debug token here.
========================================================= */

const RECAPTCHA_SITE_KEY = "6Legr0UuAAAAAAD98an_n8AiXt6v7_Hx7KI7m8qW";


/* =========================================================
   03. LOCAL DEVELOPMENT CONFIGURATION
========================================================= */

const isLocalDevelopment = [

    "localhost",

    "127.0.0.1",

    "[::1]"

].includes(window.location.hostname);


/* Enable debug provider on local development only */

if (isLocalDevelopment) {

    self.FIREBASE_APPCHECK_DEBUG_TOKEN = true;

}


/* =========================================================
   04. APP CHECK INITIALISATION
========================================================= */

const appCheckInstances = new Map();


function initialiseAppProtection(firebaseApp) {

    if (appCheckInstances.has(firebaseApp.name)) {

        return appCheckInstances.get(firebaseApp.name);

    }


    if (

        !RECAPTCHA_SITE_KEY ||

        RECAPTCHA_SITE_KEY === "PASTE_YOUR_SITE_KEY_HERE"

    ) {

        throw new Error(

            "NotesMate App Check site key is not configured."

        );

    }


    const instance = initializeAppCheck(

        firebaseApp,

        {

            provider: new ReCaptchaEnterpriseProvider(

                RECAPTCHA_SITE_KEY

            ),

            isTokenAutoRefreshEnabled: true

        }

    );


    appCheckInstances.set(

        firebaseApp.name,

        instance

    );


    return instance;

}


/* =========================================================
   05. STUDENT APPLICATION
========================================================= */

const existingApp = getApps().find(

    item => item.name === "[DEFAULT]"

);


const app = existingApp ||

    initializeApp(firebaseConfig);


/* Initialise App Check before Firebase services */

const appCheck = initialiseAppProtection(app);


/* Student authentication */

/* =========================================================
   STUDENT AUTHENTICATION — TAB-INDEPENDENT SESSION

   - Independent Google accounts in different tabs
   - Same-tab navigation retains authentication
   - Refresh retains current tab authentication
   - No shared local authentication persistence
========================================================= */

// =====================================================
// NOTESMATE 3.3
// STUDENT PERSISTENT LOGIN
// =====================================================

const auth = initializeAuth(app, {

    persistence: browserLocalPersistence,

    popupRedirectResolver: browserPopupRedirectResolver

});


/* Student database */

const db = getFirestore(app);


/* Google authentication provider */

const provider = new GoogleAuthProvider();


provider.setCustomParameters({

    prompt: "select_account"

});


/* =========================================================
   06. PROTECTED ADMIN APPLICATION

   Separate Firebase application instance.
   Administrator session uses tab-scoped session persistence.
========================================================= */

const ADMIN_APP_NAME = "notesmate-admin";


let adminApp = null;

let adminAuth = null;

let adminDb = null;

let adminProvider = null;

let adminAppCheck = null;

let adminInitPromise = null;


/* =========================================================
   07. ADMIN FIREBASE INITIALISATION
========================================================= */

async function initialiseAdminFirebase() {

    if (adminInitPromise) {

        return adminInitPromise;

    }


    adminInitPromise = Promise.resolve()

        .then(async () => {

            adminApp = getApps().find(

                item => item.name === ADMIN_APP_NAME

            ) || initializeApp(

                firebaseConfig,

                ADMIN_APP_NAME

            );


            /* Protect Admin Firebase requests */

            adminAppCheck = initialiseAppProtection(

                adminApp

            );


            /* Admin tab-independent, refresh-persistent authentication */

            adminAuth = initializeAuth(adminApp, {

                persistence: browserSessionPersistence,

                popupRedirectResolver: browserPopupRedirectResolver

            });


            await setPersistence(
                adminAuth,
                browserSessionPersistence
            );


            adminDb = getFirestore(adminApp);


            adminProvider = new GoogleAuthProvider();


            adminProvider.setCustomParameters({

                prompt: "select_account"

            });


            return {

                app: adminApp,

                auth: adminAuth,

                db: adminDb,

                provider: adminProvider,

                appCheck: adminAppCheck

            };

        })

        .catch(error => {

            adminInitPromise = null;

            throw error;

        });


    return adminInitPromise;

}


/* =========================================================
   08. SERVER-VERIFIED ADMIN ACCESS

   Actual permissions are enforced by Firestore Rules.
========================================================= */

async function verifyAdminAccess() {

    try {

        const admin = await initialiseAdminFirebase();


        const user = admin.auth.currentUser;


        if (!user) {

            return {

                authorized: false,

                reason: "not-authenticated"

            };

        }


        /* Force refresh authentication token */

        const token = await getIdTokenResult(

            user,

            true

        );


        /* Reject outdated account responses */

        if (admin.auth.currentUser !== user) {

            return {

                authorized: false,

                reason: "account-changed"

            };

        }


        /* Require verified Google identity */

        if (

            token.claims.email_verified !== true ||

            token.signInProvider !== "google.com"

        ) {

            return {

                authorized: false,

                reason: "invalid-identity"

            };

        }


        /* Verify administrator permissions from server */

        const snapshot = await getDocFromServer(

            doc(

                admin.db,

                "admins",

                user.uid

            )

        );


        if (admin.auth.currentUser !== user) {

            return {

                authorized: false,

                reason: "account-changed"

            };

        }


        if (!snapshot.exists()) {

            return {

                authorized: false,

                reason: "admin-not-found"

            };

        }


        const data = snapshot.data();


        if (

            data.active !== true ||

            data.role !== "owner"

        ) {

            return {

                authorized: false,

                reason: "access-denied"

            };

        }


        return {

            authorized: true,

            uid: user.uid,

            role: data.role

        };


    } catch (error) {

        if (error.code === "permission-denied") {

            return {

                authorized: false,

                reason: "access-denied"

            };

        }


        return {

            authorized: false,

            reason: "verification-failed"

        };

    }

}


/* =========================================================
   09. ADMIN SIGN OUT
========================================================= */

async function signOutAdmin() {

    if (!adminAuth) return;


    await signOut(adminAuth);

}


/* =========================================================
   10. ADMIN REAUTHENTICATION
========================================================= */

async function reauthenticateAdmin() {

    const admin = await initialiseAdminFirebase();


    const user = admin.auth.currentUser;


    if (!user) {

        throw new Error(

            "Administrator authentication required."

        );

    }


    await reauthenticateWithPopup(

        user,

        admin.provider

    );


    if (admin.auth.currentUser !== user) {

        throw new Error(

            "Administrator account changed."

        );

    }


    const result = await verifyAdminAccess();


    if (!result.authorized) {

        throw new Error(

            "Administrator access denied."

        );

    }


    return result;

}


/* =========================================================
   11. STUDENT APPLICATION EXPORTS

   Preserve compatibility with script.js and services.html.
========================================================= */

export {

    app,

    auth,

    db,

    provider,

    appCheck,

    signInWithPopup,

    onAuthStateChanged,

    signOut,

    setPersistence,

    browserLocalPersistence,

    browserSessionPersistence,

    doc,

    getDoc,

    getDocFromServer,

    setDoc,

    updateDoc,

    serverTimestamp,

    getIdTokenResult

};


/* =========================================================
   12. PROTECTED ADMIN EXPORTS
========================================================= */

export {

    initialiseAdminFirebase,

    verifyAdminAccess,

    signOutAdmin,

    reauthenticateAdmin

};
/* =========================================================
   13. ADMIN DASHBOARD DATABASE EXPORTS

   PHASE 3.3 — LIVE COMMAND CENTER

   Access remains controlled by Firestore Security Rules.
========================================================= */

export {

    collection,

    getCountFromServer,

    onSnapshot,

    query,

    where,

    orderBy,

    limit,

    getDocsFromServer

};


/* =========================================================
   END — NOTESMATE FIREBASE SECURITY CONFIGURATION
   PHASE 1.7
========================================================= */