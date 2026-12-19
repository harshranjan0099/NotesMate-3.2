import {
  auth,
  db,
  provider,
  signInWithPopup,
  onAuthStateChanged,
  signOut,
  doc,
  getDocFromServer,
  setDoc,
  updateDoc,
  serverTimestamp
} from './firebase-config.js';
/* =========================================
   PREMIUM STUDENT PORTAL INTEGRATION
========================================= */

import {

  initialiseStudentPortal,

  renderStudentPortal,

  clearStudentPortal

} from './student-portal.js?v=101';

const $ = s => document.querySelector(s);

const courses = [
  'B.Sc. Biotechnology',
  'B.Sc. Microbiology',
  'B.E. Biotechnology',
  'B.E. Computer Science and Engineering (CSE)',
  'B.E. Aerospace Engineering'
];


const sections = [

  [

    "notes",

    "▤",

    "Digital Notes",

    "Subject-wise digital learning material."

  ],

  [

    "pyq",

    "◈",

    "PYQs",

    "Available previous year question papers."

  ],

  [

    "mst",

    "✦",

    "MST Important Questions",

    "Focused mid-semester preparation."

  ],

  [

    "end",

    "◎",

    "End-Sem Important Questions",

    "Final examination revision."

  ],

  [

    "practical",

    "⚗",

    "Practical Experiments",

    "Experiment guidance and laboratory preparation."

  ],

  [

    "viva",

    "◇",

    "Viva Questions",

    "Subject-wise oral examination preparation."

  ],

  [

    "services",

    "↗",

    "Service Orders",

    "Personalised notes and document support."

  ]

];



/* =========================================
   NOTESMATE — SECURE SESSION STATE
========================================= */

let profile = null;
let current = 'all';
let firebaseUser = null;
let authReady = false;
let authGeneration = 0;
let previewRequests = [];
let profileSaving = false;
let loginPending = false;
let authTimer;
let authBlocked = false;
/* =====================================================
   NOTESMATE — SP9
   AUTHENTICATION ANIMATION CONTROLLER
===================================================== */

let sp9Intent = null;

let sp9AnimationVersion = 0;

let sp9LogoutPending = false;


const sp9Overlay =
  document.getElementById("spSessionOverlay");

const sp9Title =
  document.getElementById("spSessionTitle");

const sp9Message =
  document.getElementById("spSessionMessage");

const sp9Progress =
  document.getElementById("spSessionProgress");


/* REDUCED MOTION DETECTION */

function sp9ReducedMotion() {

  return window.matchMedia(

    "(prefers-reduced-motion: reduce)"

  ).matches;

}


/* ANIMATION DELAY */

function sp9Wait(milliseconds) {

  return new Promise(resolve => {

    setTimeout(

      resolve,

      sp9ReducedMotion()
        ? 0
        : milliseconds

    );

  });

}


/* RESET ANIMATION */

function sp9Reset() {

  sp9AnimationVersion++;

  sp9Intent = null;

  sp9LogoutPending = false;

  sp9Overlay.hidden = true;

  sp9Overlay.classList.remove(
    "sp9-exit"
  );

  sp9Overlay.removeAttribute("data-state");

  sp9Title.textContent = "";

  sp9Message.textContent = "";

  sp9Progress.classList.remove(

    "sp-progress-2s",

    "sp-progress-3s"

  );

}


/* DISPLAY AUTHENTICATION SCREEN */

function sp9Show(
  state,
  title,
  message,
  duration
) {

  sp9Overlay.classList.remove(
    "sp9-exit"
  );

  sp9Overlay.dataset.state = state;

  sp9Title.textContent = title;

  sp9Message.textContent = message;

  sp9Overlay.hidden = false;


  sp9Progress.classList.remove(

    "sp-progress-2s",

    "sp-progress-3s"

  );


  /* Restart progress animation */

  void sp9Progress.offsetWidth;


  sp9Progress.classList.add(

    duration === 2000
      ? "sp-progress-2s"
      : "sp-progress-3s"

  );

}


/* BEGIN LOGIN OR LOGOUT */

function sp9Begin(type) {

  const version = ++sp9AnimationVersion;

  const duration =
    type === "login" ? 3000 : 2000;

  sp9Intent = {

    type,

    version,

    duration,

    startedAt: performance.now()

  };

  if (type === "login") {

    sp9Show(

      "loading",

      "Signing you in...",

      "Verifying your account and preparing your learning space.",

      3000

    );

  } else {

    sp9Show(

      "loading",

      "Signing you out...",

      "Closing your session and clearing your workspace.",

      2000

    );

  }

  return sp9Intent;

}


/* COMPLETE VERIFIED AUTHENTICATION */

async function sp9Complete(
  user,
  data,
  generation,
  intent
) {

  if (!intent) return true;


  const isCurrent = () =>

    !authBlocked &&

    sameSession(user, generation) &&

    intent.version === sp9AnimationVersion &&

    sp9Intent === intent;


  if (!isCurrent()) return false;


  const elapsed =

    performance.now() - intent.startedAt;


  const remaining = Math.max(

    0,

    intent.duration - elapsed

  );


  await sp9Wait(remaining);


  if (!isCurrent()) return false;


  /* VERIFIED LOGIN SUCCESS */

  if (intent.type === "login" && user) {

    const firstName = String(

      data?.name ||

      user.displayName ||

      ""

    ).trim().split(/\s+/)[0].slice(0, 40);


    const welcome = firstName
      ? `Welcome, ${firstName}!`
      : "Welcome to NotesMate!";

    sp9Show(

      "success",

      welcome,

      validProfile(data)

        ? "Your personalised workspace is ready."

        : "Let's personalise your learning experience.",

      3000

    );

  }


  /* CONFIRMED LOGOUT SUCCESS */

  else if (
    intent.type === "logout" &&
    !user
  ) {

    sp9Show(

      "success",

      "Signed out successfully",

      "See you soon. Keep learning, keep growing.",

      3000

    );

  } else {

    sp9Reset();

    return true;

  }


  await sp9Wait(3000);


  if (!isCurrent()) return false;


  sp9Overlay.classList.add(
    "sp9-exit"
  );


  await sp9Wait(350);


  if (!isCurrent()) return false;


  sp9Reset();

  return true;

}


/* PAGE ENTRANCE */

function sp9PageEntrance(element) {

  if (!element || sp9ReducedMotion()) {
    return;
  }

  element.classList.remove(
    "sp9-page-enter"
  );

  void element.offsetWidth;

  element.classList.add(
    "sp9-page-enter"
  );

  setTimeout(() => {

    element.classList.remove(
      "sp9-page-enter"
    );

  }, 650);

}


/* END — SP9 CONTROLLER */

const modal = $('#modal');
const body = $('#modalBody');


/* =========================================
   HTML INPUT ESCAPING
========================================= */

const esc = s => String(s).replace(/[&<>"']/g, c => ({
  '&': '&amp;',
  '<': '&lt;',
  '>': '&gt;',
  '"': '&quot;',
  "'": '&#39;'
}[c]));


/* =========================================
   MODAL MANAGEMENT
========================================= */

function open(html) {

  body.innerHTML = html;

  if (!modal.open) {
    modal.showModal();
  }

}

$('.close').onclick = () => {

  if (authReady) {
    modal.close();
  }

};

modal.addEventListener('cancel', e => {

  if (!authReady) {
    e.preventDefault();
  }

});


/* =========================================
   LEGACY BROWSER DATA CLEANUP
========================================= */

function clearLegacyStorage() {

  try {

    localStorage.removeItem('nm-profile');
    localStorage.removeItem('nm-requests');

  } catch {

    // Storage may be unavailable.

  }

}

clearLegacyStorage();


/* =========================================
   STUDENT PROFILE VALIDATION
========================================= */

function validProfile(data) {

  return data &&
    courses.includes(data.course) &&
    ['1', '2', '3', '4'].includes(data.sem);

}


/* =========================================
   ACCOUNT SESSION VALIDATION
========================================= */

function sameSession(user, generation) {

  return authGeneration === generation &&
    auth.currentUser === user;

}

function readySession() {

  return authReady &&
    firebaseUser &&
    auth.currentUser === firebaseUser &&
    validProfile(profile);

}


/* =========================================
   NETWORK REQUEST TIMEOUT
========================================= */

function withTimeout(promise, ms = 15000) {

  let timer;

  return Promise.race([

    promise,

    new Promise((_, reject) => {

      timer = setTimeout(() => {

        reject(
          Object.assign(
            new Error('Connection timeout'),
            { code: 'nm-timeout' }
          )
        );

      }, ms);

    })

  ]).finally(() => clearTimeout(timer));

}


/* =========================================
   GOOGLE AUTHENTICATION POPUP
========================================= */

/* =====================================================
   NOTESMATE — LP4.8
   PREMIUM GOOGLE LOGIN EXPERIENCE
===================================================== */

function login() {

  if (!authReady || loginPending) return;

  if (firebaseUser) {

    if (validProfile(profile)) {
      route();
    } else {
      onboard();
    }

    return;
  }

  open(`

    <section
      id="lp48Login"
      aria-labelledby="lp48Title"
    >

      <div class="lp48-glow lp48-glow-one"
        aria-hidden="true"></div>

      <div class="lp48-glow lp48-glow-two"
        aria-hidden="true"></div>

      <div class="lp48-grid"
        aria-hidden="true"></div>

      <div class="lp48-content">

        <div class="lp48-logo-wrap"
          aria-hidden="true">

          <div class="lp48-logo-ring"></div>

          <div class="lp48-logo">
            N.
          </div>

          <span class="lp48-star lp48-star-one">
            ✦
          </span>

          <span class="lp48-star lp48-star-two">
            ✦
          </span>

        </div>

        <div class="lp48-brand">
          Notes<span>Mate</span>
        </div>

        <div class="lp48-kicker">

          <span></span>

          YOUR STUDY SPACE

          <span></span>

        </div>

        <h2 id="lp48Title">

          Let's get
          <span>studying.</span>

        </h2>

        <p class="lp48-description">

          Sign in to access your semester resources,
          important questions and daily study planner.

        </p>

        <div class="lp48-benefits">

          <span>

            <svg viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              stroke-width="1.8"
              aria-hidden="true">

              <path d="M4 5a3 3 0 0 1 3-3h13v18H7a3 3 0 0 0-3 3z"/>

              <path d="M4 5v17M8 7h8M8 11h6"/>

            </svg>

            Study Notes

          </span>

          <span>

            <svg viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              stroke-width="1.8"
              aria-hidden="true">

              <rect x="3" y="4"
                width="18" height="17" rx="3"/>

              <path d="M8 2v4M16 2v4M3 10h18"/>

              <path d="m8 15 2 2 5-5"/>

            </svg>

            Daily Tasks

          </span>

          <span>

            <svg viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              stroke-width="1.8"
              aria-hidden="true">

              <path d="M12 3 2 8l10 5 10-5-10-5Z"/>

              <path d="M6 10v6a10 10 0 0 0 12 0v-6"/>

            </svg>

            Exam Prep

          </span>

        </div>

        <button
          type="button"
          id="google"
          class="lp48-google"
          aria-describedby="authNotice"
        >

          <svg
            class="lp48-google-icon"
            viewBox="0 0 24 24"
            aria-hidden="true"
          >

            <path fill="#4285F4"
              d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92a5.06 5.06 0 0 1-2.2 3.32v2.76h3.57c2.09-1.92 3.27-4.75 3.27-8.09z"/>

            <path fill="#34A853"
              d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.76c-.98.66-2.22 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84A11 11 0 0 0 12 23z"/>

            <path fill="#FBBC05"
              d="M5.84 14.11A6.6 6.6 0 0 1 5.5 12c0-.73.12-1.44.34-2.11V7.05H2.18A11 11 0 0 0 1 12c0 1.78.43 3.46 1.18 4.95l3.66-2.84z"/>

            <path fill="#EA4335"
              d="M12 5.36c1.62 0 3.06.56 4.2 1.64l3.15-3.15A10.56 10.56 0 0 0 12 1 11 11 0 0 0 2.18 7.05l3.66 2.84C6.71 7.29 9.14 5.36 12 5.36z"/>

          </svg>

          <span class="lp48-button-text">
            Continue with Google
          </span>

          <svg
            class="lp48-arrow"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            stroke-width="2"
            aria-hidden="true"
          >

            <path d="M5 12h14m-6-6 6 6-6 6"/>

          </svg>

        </button>

        <div
          id="authNotice"
          role="status"
          aria-live="polite"
          aria-atomic="true"
        >

          New here? Your profile setup starts after sign-in.

        </div>

        <div class="lp48-divider"></div>

        <div class="lp48-security">

          <svg
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            stroke-width="1.8"
            aria-hidden="true"
          >

            <path d="M12 2 3 6v6c0 5 4 8 9 10 5-2 9-5 9-10V6l-9-4Z"/>

            <path d="m8 12 3 3 5-6"/>

          </svg>

          <div>

            <strong>
              Sign in with Google
            </strong>

            <small>
              Your Google password stays with Google.
            </small>

          </div>

        </div>

      </div>

    </section>

  `);

  const btn = $('#google');

  const notice = $('#authNotice');

  const originalButton = btn.innerHTML;

  btn.focus({ preventScroll: true });

  btn.onclick = async () => {

    if (loginPending || !authReady) return;

    loginPending = true;

    btn.disabled = true;

    btn.setAttribute('aria-busy', 'true');

    notice.classList.remove('lp48-error');

    notice.textContent =
      'Choose your Google account to continue.';

    btn.innerHTML = `

      <span class="lp48-spinner"
        aria-hidden="true"></span>

      <span>Connecting to Google...</span>

    `;

    try {

      sp9Intent = {
        type: "login",
        pending: true
      };

      await signInWithPopup(
        auth,
        provider
      );

      if (btn.isConnected && modal.open) {

        notice.textContent =
          'Preparing your study workspace...';

      }

    } catch (error) {

      if (sp9Intent?.pending) {
        sp9Reset();
      }

      if (!btn.isConnected) return;

      let message;

      switch (error.code) {

        case 'auth/popup-closed-by-user':

          message =
            'Sign-in cancelled. You can try again.';

          break;

        case 'auth/cancelled-popup-request':

          message =
            'Sign-in was interrupted. Please try again.';

          break;

        case 'auth/popup-blocked':

          message =
            'Allow pop-ups in your browser and try again.';

          break;

        case 'auth/network-request-failed':

          message =
            'Check your internet connection and retry.';

          break;

        case 'auth/too-many-requests':

          message =
            'Too many attempts. Please try again later.';

          break;

        case 'auth/user-disabled':

          message =
            'This account is currently disabled.';

          break;

        default:

          console.error("NotesMate Login Error:", error.code);

          message =
            "Unable to sign in. Error: " +
            (error.code || "Unknown error");

      }

      notice.textContent = message;

      notice.classList.add('lp48-error');

      btn.disabled = false;

      btn.removeAttribute('aria-busy');

      btn.innerHTML = originalButton;

      if (modal.open) {
        btn.focus({ preventScroll: true });
      }

    } finally {

      loginPending = false;

    }

  };

}


/* =========================================
   STUDENT PROFILE ONBOARDING
========================================= */

function onboard() {

  if (
    !authReady ||
    !firebaseUser ||
    auth.currentUser !== firebaseUser ||
    profileSaving
  ) return;

  open(`

    <div class="auth-popup">

      <div class="auth-symbol">✦</div>

      <div class="kicker">
        PERSONALISE YOUR SPACE
      </div>

      <h2>What are you studying?</h2>

      <p>
        Choose your course and semester
        to personalise your workspace.
      </p>

      <form id="onboard">

        <label id="courseLabel">
          Select Your Course
        </label>

        <div class="custom-course-picker"
             id="coursePicker">

          <input
            type="hidden"
            id="course"
            value="${esc(profile?.course || '')}"
          >

          <button
            type="button"
            class="course-trigger"
            id="courseTrigger"
            aria-labelledby="courseLabel courseValue"
            aria-expanded="false"
            aria-controls="courseOptions"
          >

            <span id="courseValue">

              ${esc(
    profile?.course ||
    'Choose your course'
  )}

            </span>

            <span class="course-arrow">⌄</span>

          </button>

          <div
            class="course-options"
            id="courseOptions"
            hidden
          >

            ${courses.map((c, i) => `

              <button
                type="button"
                class="course-option
                ${profile?.course === c ? 'selected' : ''}"
                data-course-index="${i}"
                aria-pressed="${profile?.course === c}"
                style="--course-index:${i}"
              >

                <span class="course-icon">✦</span>

                <span class="course-name">

                  ${esc(c)}

                </span>

                <span class="course-tick">✓</span>

              </button>

            `).join('')}

          </div>

        </div>


        <label class="semester-label">

          Select Your Semester

        </label>


        <div class="semester-grid">

          ${[1, 2, 3, 4].map(n => `

            <label class="semester-card">

              <input
                type="radio"
                name="semester"
                value="${n}"
                ${profile?.sem == n ? 'checked' : ''}
                required
              >

              <div class="semester-content">

                <span class="sem-icon">✦</span>

                <span class="sem-check">✓</span>

                <span class="sem-number">

                  0${n}

                </span>

                <span class="sem-title">

                  Semester ${n}

                </span>

              </div>

            </label>

          `).join('')}

        </div>


        <div class="notice" id="profileNotice">

          Your workspace will be personalised
          according to your course and semester.

        </div>


        <button class="primary" id="saveProfile">

          Open My Workspace ↗

        </button>

      </form>

    </div>

  `);


  /* =========================================
     CUSTOM ANIMATED COURSE DROPDOWN
  ========================================= */

  const coursePicker = $('#coursePicker');
  const courseTrigger = $('#courseTrigger');
  const courseOptions = $('#courseOptions');


  function setCourseDropdown(isOpen) {

    courseOptions.hidden = !isOpen;

    courseTrigger.classList.toggle(
      'dropdown-open',
      isOpen
    );

    courseTrigger.setAttribute(
      'aria-expanded',
      String(isOpen)
    );

  }


  courseTrigger.onclick = () => {

    setCourseDropdown(courseOptions.hidden);

  };


  courseOptions.querySelectorAll(
    '.course-option'
  ).forEach(option => {

    option.onclick = () => {

      const selectedCourse =
        courses[Number(option.dataset.courseIndex)];

      if (!courses.includes(selectedCourse)) return;

      $('#course').value = selectedCourse;

      $('#courseValue').textContent =
        selectedCourse;

      courseOptions.querySelectorAll(
        '.course-option'
      ).forEach(item => {

        item.classList.remove('selected');

        item.setAttribute(
          'aria-pressed',
          'false'
        );

      });

      option.classList.add('selected');

      option.setAttribute(
        'aria-pressed',
        'true'
      );

      courseTrigger.classList.add(
        'course-selected'
      );

      setCourseDropdown(false);

      courseTrigger.focus();

    };

  });


  if ($('#course').value) {

    courseTrigger.classList.add(
      'course-selected'
    );

  }


  coursePicker.addEventListener('keydown', e => {

    if (
      e.key === 'Escape' &&
      !courseOptions.hidden
    ) {

      e.preventDefault();
      e.stopPropagation();

      setCourseDropdown(false);

      courseTrigger.focus();

    }

  });


  $('#onboard').addEventListener('click', e => {

    if (!coursePicker.contains(e.target)) {

      setCourseDropdown(false);

    }

  });


  /* =========================================
     SECURE STUDENT PROFILE SAVE
  ========================================= */

  $('#onboard').onsubmit = async e => {

    e.preventDefault();

    if (profileSaving || !authReady) return;


    if (!courses.includes($('#course').value)) {

      $('#profileNotice').textContent =
        'Please select your course to continue.';

      setCourseDropdown(true);

      courseTrigger.focus();

      return;

    }


    const course = $('#course').value;

    const sem = document.querySelector(
      'input[name="semester"]:checked'
    )?.value || '';

    const user = firebaseUser;
    const generation = authGeneration;

    const btn = $('#saveProfile');
    const notice = $('#profileNotice');


    if (
      !user ||
      !sameSession(user, generation) ||
      !courses.includes(course) ||
      !['1', '2', '3', '4'].includes(sem)
    ) {

      return;

    }


    profileSaving = true;

    btn.disabled = true;

    btn.innerHTML = `

      <span class="auth-spinner"></span>
      Creating your workspace...

    `;


    try {

      const userRef = doc(
        db,
        'users',
        user.uid
      );


      const existing = await withTimeout(
        getDocFromServer(userRef)
      );


      if (!sameSession(user, generation)) return;


      if (existing.exists()) {

        await withTimeout(

          updateDoc(userRef, {
            course,
            sem
          })

        );

      } else {

        await withTimeout(

          setDoc(userRef, {

            name: (user.displayName || '').slice(0, 150),

            email: user.email || '',

            course,

            sem,

            plan: 'free',

            createdAt: serverTimestamp()

          })

        );

      }


      if (!sameSession(user, generation)) {

        return;

      }


      /* SP9.1 — DETECT COURSE OR SEMESTER CHANGE */

      const previousProfile =

        existing.exists()

          ? existing.data()

          : null;


      const courseChanged = Boolean(

        previousProfile &&

        (

          previousProfile.course !== course ||

          previousProfile.sem !== sem

        )

      );


      /* UPDATE CURRENT PROFILE */

      profile = {

        ...(previousProfile || {

          plan: "free",

          name: user.displayName || "",

          email: user.email || ""

        }),

        course,

        sem

      };


      modal.close();

      current = "all";


      /* EXISTING STUDENT COURSE CHANGE */

      if (courseChanged) {

        sp91CourseTransition(

          course,

          sem,

          user,

          generation

        );

        return;

      }


      /* NORMAL ONBOARDING */

      route();


    } catch (error) {

      if (!sameSession(user, generation)) return;

      console.error(error);

      notice.textContent =
        'Save could not be confirmed. Refresh to verify before trying again.';


      if (error.code === 'nm-timeout') {

        btn.disabled = true;

        btn.textContent =
          'Refresh to verify your save';


        const retry = document.createElement('button');

        retry.type = 'button';

        retry.className = 'outline';

        retry.textContent = 'Refresh and verify';

        retry.onclick = () => location.reload();

        btn.after(retry);


      } else {

        btn.disabled = false;

        btn.textContent =
          'Open My Workspace ↗';

      }


    } finally {

      if (sameSession(user, generation)) {

        profileSaving = false;

      }

    }

  };

}


/* =========================================
   WORKSPACE FEATURE CARDS
========================================= */

function card(s) {

  return `

    <button
      class="feature reveal"
      data-section="${s[0]}"
    >

      <span class="symbol">${s[1]}</span>

      <span class="arrow">↗</span>

      <h3>${s[2]}</h3>

      <p>${s[3]}</p>

    </button>

  `;

}


/* =========================================
   WORKSPACE SIDEBAR
========================================= */


/* =========================================
   PREMIUM STUDENT PORTAL INITIALISATION
========================================= */

initialiseStudentPortal({

  isSessionReady: () => Boolean(

    readySession()

  )

});



/* =========================================
   PREMIUM MEMBERSHIP PREVIEW
========================================= */

function premium() {

  open(`

    <div class="kicker">

      NOTESMATE PLUS

    </div>

    <h2>₹119 / month</h2>

    <p>

      Premium library access is planned.
      Payments and subscription verification
      are not connected.
      No money will be collected.

    </p>

    <button class="primary" id="done">

      Got it

    </button>

  `);

  $('#done').onclick = () => modal.close();

}


/* =========================================
   PRIVATE RESOURCE REQUEST PREVIEW

   No permanent localStorage.
   No cross-account request sharing.
========================================= */




/* =========================================
   SECURE STUDENT WORKSPACE RENDERING
========================================= */

function render() {

  if (!readySession()) {

    clearStudentPortal();

    return;

  }

  if (

    current !== 'all' &&

    (

      current === 'services' ||

      !sections.some(

        section => section[0] === current

      )

    )

  ) {

    current = 'all';

  }

  renderStudentPortal({

    profile: profile,

    user: firebaseUser,

    section: current

  });

}


/* =========================================
   PROTECTED WORKSPACE ROUTING
========================================= */
/* =====================================================
   LP4.11.1 — RESET LANDING PAGE ON REFRESH
===================================================== */
// =====================================================
// PHASE 5.0
// NOTESMATE SMART NAVIGATION SYSTEM
// =====================================================


// =====================================================
// 01. LANDING PAGE REFRESH DETECTION
// =====================================================
/* ==========================================
   NOTESMATE 4.2
   FRESH SESSION HOME
========================================== */

let nm42FreshSession = false;

try {

  const sessionKey = "nm42_portal_session";

  nm42FreshSession =

    !sessionStorage.getItem(sessionKey);

  sessionStorage.setItem(

    sessionKey,

    "active"

  );

} catch {

  nm42FreshSession =

    performance.getEntriesByType(

      "navigation"

    )[0]?.type !== "reload";

}
let resetLandingOnRefresh =

  performance.getEntriesByType(

    "navigation"

  )[0]?.type === "reload";


// =====================================================
// 02. SUPPORTED QUESTION BANK PAGES
// =====================================================

const NM_BANK_PAGES = [

  "predictor",

  "paper",

  "bookmarks",

  "ai-predictor",

  "ai-mcq",

  "ai-notes"

];


// =====================================================
// 03. VALIDATE WORKSPACE PAGE
// =====================================================

function nmValidPage(page) {

  if (page === "all") {

    return true;

  }

  if (NM_BANK_PAGES.includes(page)) {

    return true;

  }

  return sections.some(

    ([id]) =>

      id === page &&

      id !== "services"

  );

}


// =====================================================
// 04. CREATE WORKSPACE URL
// =====================================================

function nmPageHash(page) {

  if (page === "all") {

    return "#dashboard";

  }

  return "#dashboard/" + page;

}


// =====================================================
// 05. READ CURRENT PAGE FROM URL
// =====================================================

function nmReadPage() {

  const matched = location.hash.match(

    /^#dashboard(?:\/([a-z0-9-]+))?$/

  );

  const page = matched?.[1] || "all";

  return nmValidPage(page)

    ? page

    : "all";

}


// =====================================================
// 06. OPEN NEW PAGE WITH HISTORY
// =====================================================

// Keep one Home entry and replace the current study section on switches.
const nm81Home = { nmPage: "all", nm81: true };
let nm81Returning = false;
let nm81DirtyForm = null;
let nm81Prompt = null;

function nm81HasDraft() {
  return nm81DirtyForm?.isConnected &&
    ["subject", "topic"].some(name => nm81DirtyForm.elements.namedItem(name)?.value.trim());
}
window.addEventListener("input", event => {
  const field = event.target;
  if (field.matches?.('#workspace input:is([name="subject"],[name="topic"])') &&
      field.closest(".nm41Predictor, .n6form, .nm76Setup")) nm81DirtyForm = field.form;
}, true);

function nm81Confirm(next) {
  if (nm81Prompt?.open) return;
  const d = document.createElement("dialog");
  nm81Prompt = d;
  d.className = "nm81Prompt";
  d.setAttribute("aria-labelledby","nm81Title");
  d.innerHTML = `<h2 id="nm81Title">Leave this section?</h2>
    <p>Your subject or topic may be lost.</p>
    <div><button type="button" autofocus>Stay</button><button type="button">Leave</button></div>`;
  document.body.append(d);
  const [stay, leave] = d.querySelectorAll("button");
  stay.onclick = () => d.close();
  leave.onclick = () => d.close("leave");
  d.onclose = () => {
    d.remove();
    nm81Prompt = null;
    if (d.returnValue === "leave") {
      nm81DirtyForm = null;
      next();
    }
  };
  d.showModal();
}

window.addEventListener("click", event => {
  if (!nm81HasDraft()) return;
  const target = event.target.closest?.("header.nm-header a.logo,#nm73Refresh,#spHeaderSettings,#spNotificationBtn,#nmMember,[data-nm-route],[data-section]");
  if (!target || target.closest("dialog")) return;
  event.preventDefault();
  event.stopImmediatePropagation();
  if ((target.dataset.nmRoute || target.dataset.section) === nmReadPage()) return;
  nm81Confirm(() => { if (target.isConnected) target.click(); });
}, true);

function nmVisit(page) {
  if (!authReady || !readySession() || !nmValidPage(page) || nm81Returning) return;
  const current = nmReadPage();
  // The MCQ handler has already confirmed leaving this result.
  if (current === "ai-mcq" && page !== current &&
      document.querySelector("#nm34BlankPage .mResult")) {
    history.pushState({nm81:true,nmPage:page,fromResult:true}, "", nmPageHash(page));
    route();
    return;
  }
  if (page === current && nm81HasDraft()) return;
  if (nm81HasDraft()) return nm81Confirm(() => nmVisit(page));
  if (page === "all" && current !== "all" && history.state?.nm81 && !history.state?.fromResult) {
    nm81Returning = true;
    history.back();
    return;
  }
  if (page !== current) {
    const method = current === "all" ? "pushState" : "replaceState";
    history[method]({nmPage: page, nm81: true}, "", nmPageHash(page));
  }
  route();
}

window.addEventListener("hashchange", event => {
  nm81Returning = false;
  if (!authReady || !readySession() || !nm81HasDraft() ||
      !new URL(event.newURL).hash.startsWith("#dashboard")) return;
  event.stopImmediatePropagation();
  const old = new URL(event.oldURL);
  history.pushState({nmPage:old.hash.split("/")[1],nm81:true,
    fromResult:new URL(event.newURL).hash === "#dashboard/ai-mcq"}, "", old.href);
  nm81Confirm(() => history.back());
}, true);

// Android fullscreen: let the visual viewport follow the keyboard and
// remove the fixed navigation while editing. Do not resize the page twice.
let nm81Height = innerHeight;
let nm81Width = innerWidth;
function nm81Keyboard() {
  const input = document.activeElement;
  const editing = input?.matches('#workspace input:not([type="radio"]):not([type="checkbox"]), #workspace textarea');
  const viewport = window.visualViewport;
  if (!editing || Math.abs(innerWidth - nm81Width) > 80) {
    nm81Width = innerWidth;
    nm81Height = innerHeight;
  }
  const shrunk = (viewport?.height || innerHeight) < Math.max(innerHeight, nm81Height) - 100 &&
    (viewport?.scale || 1) <= 1.05;
  const touch = matchMedia("(pointer: coarse)").matches || navigator.maxTouchPoints > 0;
  const hide = editing && touch && (shrunk || (!!document.fullscreenElement && !viewport));
  document.documentElement.classList.toggle("nm81Typing", !!hide);
  if (hide) {
    const r = input.getBoundingClientRect();
    const y = viewport?.offsetTop || 0;
    if (r.bottom > y + (viewport?.height || innerHeight) - 10 || r.top < y + 70)
      input.scrollIntoView({block:"center",behavior:"instant"});
  }
}
let nm81Frame;
function nm81Queue() {
  cancelAnimationFrame(nm81Frame);
  nm81Frame = requestAnimationFrame(nm81Keyboard);
}
for (const type of ["focusin","focusout","fullscreenchange","resize","pageshow"])
  window.addEventListener(type,nm81Queue,true);
window.visualViewport?.addEventListener("resize",nm81Queue);

// =====================================================
// 07. QUESTION BANK NAVIGATION LISTENER
// =====================================================

window.addEventListener(

  "nm:visit",

  event => {

    const page = event.detail;


    if (

      [

        "all",

        "predictor",

        "paper",

        "bookmarks",

        "ai-predictor",

        "ai-mcq",

        "ai-notes"

      ].includes(page)

    ) {

      nmVisit(page);

    }

  }

);


// =====================================================
// 08. SCROLL TO TOP
// =====================================================

function nmScrollToTop() {

  window.scrollTo({

    top: 0,

    left: 0,

    behavior: "instant"

  });


  const workspace = $("#workspace");


  if (workspace) {

    workspace.scrollTop = 0;

  }


  const content = $("#dashContent");


  if (content) {

    content.scrollTop = 0;

  }

}


// =====================================================
// 09. MAIN ROUTING CONTROLLER
// =====================================================

function route() {

  // Wait until Firebase authentication is ready

  if (!authReady) return;


  const isLoggedIn = Boolean(

    readySession()

  );


  // =====================================================
  // 10. LANDING PAGE REFRESH RESET
  // =====================================================

  if (resetLandingOnRefresh) {

    resetLandingOnRefresh = false;


    if (!isLoggedIn) {

      history.replaceState(

        history.state,

        "",

        location.pathname +

        location.search

      );


      if ("scrollRestoration" in history) {

        history.scrollRestoration = "manual";

      }


      requestAnimationFrame(() => {

        window.scrollTo({

          top: 0,

          left: 0,

          behavior: "instant"

        });

      });

    }

  }


  // =====================================================
  // 11. CONTROL LANDING AND WORKSPACE VISIBILITY
  // =====================================================

  $("#landing").hidden = isLoggedIn;


  $("#workspace").hidden = !isLoggedIn;


  $(".nm-header nav").hidden = isLoggedIn;


  $("#workspaceHeader").hidden = !isLoggedIn;


  // =====================================================
  // 12. CLEAR PRIVATE CONTENT AFTER LOGOUT
  // =====================================================

  if (!isLoggedIn) {

    clearStudentPortal();


    window.dispatchEvent(

      new CustomEvent(

        "nm:route",

        {

          detail: "logout"

        }

      )

    );

  }


  // =====================================================
  // 13. LOGGED-IN STUDENT ROUTING
  // =====================================================

  if (isLoggedIn) {

    /* OPEN HOME ON A FRESH SESSION */

    const page = nm42FreshSession

      ? "all"

      : nmReadPage();

    nm42FreshSession = false;


    // Predictor and bookmarks use overview container

    current = NM_BANK_PAGES.includes(page)

      ? "all"

      : page;


    const hash = nmPageHash(page);


    // Preserve valid workspace URL

    if (page !== "all" && !history.state?.nm81) {
      history.replaceState(nm81Home, "", "#dashboard");
      history.pushState({nmPage:page,nm81:true}, "", hash);
    } else if (location.hash !== hash || !history.state?.nm81) {
      history.replaceState({nmPage:page,nm81:true}, "", hash);
    }

    // Render existing student portal

    render();


    // Reset page position

    nmScrollToTop();


    // Notify predictor and bookmarks system

    window.dispatchEvent(

      new CustomEvent(

        "nm:route",

        {

          detail: page

        }

      )

    );


    return;

  }


  // =====================================================
  // 14. PROTECT PRIVATE WORKSPACE ROUTES
  // =====================================================

  if (

    /^#dashboard(?:\/|$)/.test(

      location.hash

    )

  ) {

    history.replaceState(

      null,

      "",

      "#home"

    );

  }


  // =====================================================
  // 15. INCOMPLETE STUDENT PROFILE
  // =====================================================

  if (

    firebaseUser &&

    !validProfile(profile)

  ) {

    if (!modal.open) {

      onboard();

    }

    return;

  }


  // =====================================================
  // 16. LANDING PAGE SECTION NAVIGATION
  // =====================================================

  requestAnimationFrame(() => {

    const target = document.getElementById(

      location.hash.slice(1)

    );


    if (target) {

      /* NOTESMATE 3.9 FOUNDER CENTER */

      if (target.id === "founder") {

        const founderCard = target.querySelector(

          ".lp47-profile-card"

        );

        if (founderCard) {

          const header = document.querySelector(

            "header.nm-header"

          );

          const headerHeight =

            header?.getBoundingClientRect().height || 0;

          const rect =

            founderCard.getBoundingClientRect();

          const availableHeight =

            window.innerHeight - headerHeight;

          const top =

            rect.top +

            window.scrollY -

            headerHeight -

            Math.max(

              16,

              (availableHeight - rect.height) / 2

            );

          const reduced = window.matchMedia(

            "(prefers-reduced-motion: reduce)"

          ).matches;

          window.scrollTo({

            top: Math.max(0, top),

            behavior: reduced

              ? "instant"

              : "smooth"

          });

        }

      } else {

        target.scrollIntoView({

          block: "start"

        });

      }

    }

  });

}


// =====================================================
// 17. MOBILE BACK AND BROWSER FORWARD
// =====================================================

window.addEventListener(

  "hashchange",

  event => {
    const check = new Event("nm:beforeHistory", {cancelable:true});
    if (window.dispatchEvent(check)) route();
  }

);


// =====================================================
// 18. LOGIN AND SIDEBAR NAVIGATION
// =====================================================

document.addEventListener(

  "click",

  event => {


    // LOGIN BUTTON

    const loginButton = event.target.closest(

      "[data-login]"

    );


    if (loginButton) {

      login();

    }


    // SIDEBAR SECTION BUTTON

    const sectionButton = event.target.closest(

      "[data-section]"

    );


    if (!sectionButton) return;


    const key = sectionButton.dataset.section;


    // Validate existing academic sections

    if (

      key !== "all" &&

      !sections.some(

        section => section[0] === key

      )

    ) {

      return;

    }


    // Require authenticated student session

    if (!readySession()) {

      login();

      return;

    }


    // =====================================================
    // 19. SERVICES PAGE
    // =====================================================

    if (key === "services") {

      location.href = "services.html";

      return;

    }


    // =====================================================
    // 20. OPEN SELECTED STUDENT SECTION
    // =====================================================

    event.preventDefault();


    nmVisit(key);

  }

);


// =====================================================
// END OF NOTESMATE SMART NAVIGATION
// =====================================================
$('#profileBtn').onclick = onboard;


$('#premiumBtn').onclick = () => {

  if (readySession()) {

    premium();

  }

};


/* =========================================
   PREMIUM SIGN OUT CONFIRMATION
========================================= */

$('#logout').onclick = () => {

  if (!readySession()) return;


  open(`

    <div class="logout-popup">

      <div class="logout-icon">

        <svg
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          stroke-width="1.7"
          stroke-linecap="round"
          stroke-linejoin="round"
        >

          <path d="M10 17l5-5-5-5"/>

          <path d="M15 12H3"/>

          <path d="M15 3h4a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2h-4"/>

        </svg>

      </div>


      <div class="logout-tag">

        SEE YOU SOON?

      </div>


      <h2>Ready to sign out?</h2>


      <p>

        Are you sure you want to sign out
        of NotesMate? You can always sign
        back in to continue your
        learning journey.

      </p>


      <div class="logout-actions">

        <button
          class="continue-learning"
          id="cancelLogout"
        >

          No, Continue Learning

          <span>→</span>

        </button>


        <button
          class="confirm-logout"
          id="confirmLogout"
        >

          Yes, Sign Out

        </button>

      </div>

    </div>

  `);


  $('#cancelLogout').onclick = () => {

    modal.close();

  };


  $('#confirmLogout').onclick = async () => {

    if (sp9LogoutPending) return;

    sp9LogoutPending = true;

    const btn = $('#confirmLogout');

    btn.disabled = true;

    btn.innerHTML = `

        <span class="auth-spinner"></span>

        Signing out...

    `;


    try {

      modal.close();

      sp9Begin("logout");

      await signOut(auth);

      clearLegacyStorage();

    } catch (error) {

      console.error(error);

      sp9Reset();

      if (auth.currentUser && readySession()) {

        route();

        open(`

                <div class="auth-popup sp9-auth-error">

                    <h2>Unable to sign out</h2>

                    <p>

                        Please try signing out again.

                    </p>

                    <button
                        class="primary"
                        id="sp9DismissError"
                    >

                        Close

                    </button>

                </div>

            `);

        $('#sp9DismissError').onclick = () => {

          modal.close();

        };

      } else {

        authFailure(authGeneration);

      }

    }

  };


  $('#cancelLogout').focus();

};


/* =====================================================
   NOTESMATE — LP4.9
   ADVANCED LANDING ANIMATION AND SCROLL SYSTEM
===================================================== */

(() => {

  "use strict";

  const landing = document.getElementById("landing");

  const topButton = document.getElementById("goToTop");

  if (!landing) return;

  const reducedMotion = window.matchMedia(
    "(prefers-reduced-motion: reduce)"
  );

  const mobileView = window.matchMedia(
    "(max-width: 768px)"
  );

  let framePending = false;

  let revealObserver = null;

  let previousVisibility = null;

  let previousProgress = -1;

  const scrollThreshold = 300;


  /* =========================================
     01. READING PROGRESS BAR
  ========================================= */

  const progress = document.createElement("div");

  progress.className = "scroll-progress lp49-progress";

  progress.setAttribute("aria-hidden", "true");

  progress.hidden = true;

  document.body.appendChild(progress);


  /* =========================================
     02. LANDING PAGE VISIBILITY
  ========================================= */

  function isLandingVisible() {

    return (

      !landing.hidden &&

      landing.getClientRects().length > 0

    );

  }


  /* =========================================
     03. SCROLL PROGRESS
  ========================================= */

  /* =========================================
   LP4.10.3 — UNIFIED SCROLL CONTROLLER
========================================= */

  const lpHeader =
    document.querySelector(".nm-header");

  const lpRing =
    document.getElementById("lp4ProgressValue");


  function updateScrollUI() {

    framePending = false;

    const visible = isLandingVisible();


    /* Landing visibility */

    if (progress.hidden !== !visible) {

      progress.hidden = !visible;

    }


    if (

      topButton &&

      topButton.hidden !== !visible

    ) {

      topButton.hidden = !visible;

    }


    /* Stop landing calculations inside portal */

    if (!visible) {

      lpHeader?.classList.remove(
        "lp4-scrolled"
      );

      return;

    }


    /* Read scroll position */

    const y = Math.max(

      0,

      window.scrollY

    );


    /* Calculate maximum scroll */

    const max =

      document.documentElement.scrollHeight -

      window.innerHeight;


    /* Calculate progress ratio */

    const ratio = max > 0

      ? Math.min(1, y / max)

      : 0;


    /* Premium compact header */

    lpHeader?.classList.toggle(

      "lp4-scrolled",

      y > 35

    );


    /* Reading progress and circular indicator */

    if (ratio !== previousProgress) {

      progress.style.transform =
        `scaleX(${ratio})`;


      if (lpRing) {

        lpRing.style.strokeDashoffset =

          String(100 - ratio * 100);

      }


      previousProgress = ratio;

    }


    /* Go To Top visibility */

    const show = y > scrollThreshold;


    if (

      topButton &&

      show !== previousVisibility

    ) {

      topButton.classList.toggle(

        "is-visible",

        show

      );


      topButton.disabled = !show;


      topButton.setAttribute(

        "aria-hidden",

        String(!show)

      );


      previousVisibility = show;

    }

  }

  /* =========================================
     04. OPTIMISED SCROLL SCHEDULER
  ========================================= */

  function scheduleScrollUpdate() {

    if (framePending) return;

    framePending = true;

    requestAnimationFrame(
      updateScrollUI
    );

  }


  window.addEventListener(
    "scroll",
    scheduleScrollUpdate,
    { passive: true }
  );

  window.addEventListener(
    "resize",
    scheduleScrollUpdate,
    { passive: true }
  );

  window.addEventListener(
    "pageshow",
    scheduleScrollUpdate
  );

  window.addEventListener(
    "load",
    scheduleScrollUpdate
  );


  /* =========================================
     05. GO TO TOP ACTION
  ========================================= */

  if (topButton) {

    topButton.setAttribute(
      "aria-label",
      "Back to top"
    );

    topButton.addEventListener("click", () => {

      if (!isLandingVisible()) return;

      window.scrollTo({

        top: 0,

        left: 0,

        behavior: reducedMotion.matches
          ? "instant"
          : "smooth"

      });

    });

  }


  /* =========================================
     06. DETECT LANDING AND WORKSPACE CHANGES
  ========================================= */

  const landingObserver = new MutationObserver(
    scheduleScrollUpdate
  );

  landingObserver.observe(landing, {

    attributes: true,

    attributeFilter: [
      "hidden",
      "class",
      "style"
    ]

  });


  /* =========================================
     07. AUTOMATIC CONTENT HEIGHT DETECTION
  ========================================= */

  if ("ResizeObserver" in window) {

    const sizeObserver = new ResizeObserver(
      scheduleScrollUpdate
    );

    sizeObserver.observe(landing);

  }


  /* =========================================
     08. REVEAL ANIMATION TARGETS
  ========================================= */

  const revealSelector = [

    ".reveal",

    ".nm-reveal",

    "[data-lp49-reveal]",

    "#features h2",

    "#study-planner h2",

    "#supported-courses h2",

    "#feature-services h2",

    "#pricing h2",

    "#faq h2",

    "#founder h2",

    "#contact h2",

    "#features article",

    "#study-planner article",

    "#supported-courses article",

    "#feature-services article",

    "#pricing article",

    "#faq details",

    "#founder article"

  ].join(",");


  function getRevealTargets() {

    return Array.from(

      landing.querySelectorAll(revealSelector)

    ).filter(element => {

      /* Existing section animations */

      if (

        element.closest(

          "#home, " +

          ".lp43-reveal, " +

          ".lp44-reveal, " +

          ".lp45-reveal, " +

          ".lp46-reveal, " +

          ".lp47-reveal"

        )

      ) {

        return false;

      }

      /* Prevent nested reveal animations */

      if (

        element.parentElement?.closest(
          revealSelector
        )

      ) {

        return false;

      }

      return true;

    });

  }


  /* =========================================
     09. RESTORE VISIBLE CONTENT
  ========================================= */

  function showElement(element) {

    element.classList.remove(

      "pending",

      "nm-pending",

      "lp49-pending"

    );

    element.classList.add(

      "visible",

      "lp49-visible"

    );

  }


  /* =========================================
     10. INTERSECTION OBSERVER
  ========================================= */

  function initialiseReveals() {

    if (revealObserver) {

      revealObserver.disconnect();

      revealObserver = null;

    }

    const targets = getRevealTargets();

    if (

      reducedMotion.matches ||

      !("IntersectionObserver" in window)

    ) {

      targets.forEach(showElement);

      return;

    }

    revealObserver = new IntersectionObserver(

      entries => {

        entries.forEach(entry => {

          if (!entry.isIntersecting) return;

          showElement(entry.target);

          revealObserver.unobserve(entry.target);

        });

      },

      {

        threshold: 0,

        rootMargin: "0px 0px -4% 0px"

      }

    );


    const groups = new Map();

    targets.forEach(element => {

      if (
        element.classList.contains("lp49-visible")
      ) {
        return;
      }

      const parent = element.parentElement;

      const index = groups.get(parent) || 0;

      groups.set(parent, index + 1);

      const delay = mobileView.matches

        ? Math.min(index, 2) * 45

        : Math.min(index, 4) * 75;

      element.style.setProperty(

        "--lp49-delay",

        `${delay}ms`

      );

      element.classList.add("lp49-reveal");

      element.classList.remove(

        "pending",

        "nm-pending"

      );

      element.classList.add("lp49-pending");

      revealObserver.observe(element);

    });

  }


  /* =========================================
     11. KEYBOARD ACCESSIBILITY
  ========================================= */

  landing.addEventListener("focusin", event => {

    const element = event.target.closest(
      ".lp49-pending"
    );

    if (!element) return;

    showElement(element);

    revealObserver?.unobserve(element);

  });


  /* =========================================
     12. MOTION PREFERENCE CHANGES
  ========================================= */

  reducedMotion.addEventListener?.(
    "change",
    initialiseReveals
  );


  /* =========================================
     13. INITIALISATION
  ========================================= */

  initialiseReveals();

  scheduleScrollUpdate();

})();

/* =====================================================
   END — LP4.9 SCROLL SYSTEM
===================================================== */

/* =========================================
   CONTACT FORM SECURITY

   Disabled until secure backend integration.
   No personal data transmission or storage.
========================================= */

document.querySelectorAll(

  '#contactForm input, ' +

  '#contactForm textarea, ' +

  '#contactForm button'

).forEach(el => {

  el.disabled = true;

});


$('#contactStatus').textContent =

  'Contact form disabled until secure message delivery is connected.';


document.getElementById(
  'contactForm'
).addEventListener('submit', event => {

  event.preventDefault();


  document.getElementById(
    'contactStatus'
  ).textContent =

    'Message not sent. Contact delivery will be enabled when the backend is connected.';

});


/* =========================================
   AUTHENTICATION LOADING SCREEN
========================================= */

function hideLoader() {

  const loader = document.getElementById(
    'appLoader'
  );

  if (!loader) return;


  loader.classList.add('loader-exit');


  setTimeout(() => {

    loader.remove();

  }, 450);

}


/* =========================================
   PRIVATE WORKSPACE CLEANUP
========================================= */

function clearPrivateUI() {
  document.getElementById(
    "sp91CourseScreen"
  )?.remove();

  document.getElementById(
    "workspace"
  )?.removeAttribute("inert");

  document.getElementById(
    "workspaceHeader"
  )?.removeAttribute("inert");

  authReady = false;
  clearStudentPortal();

  profile = null;

  firebaseUser = null;

  current = 'all';

  previewRequests = [];

  profileSaving = false;


  $('#landing').hidden = true;

  $('#workspace').hidden = true;

  $('.nm-header nav').hidden = true;

  $('#workspaceHeader').hidden = true;


  $('#dashContent').replaceChildren();

  $('#courseTitle').textContent = '';

  $('#semesterTitle').textContent = '';


  modal.close();

  body.replaceChildren();

}


/* =========================================
   AUTHENTICATION FAILURE RECOVERY
========================================= */

function authFailure(generation) {

  if (generation !== authGeneration) return;
  sp9Reset();


  ++authGeneration;

  authBlocked = true;


  clearTimeout(authTimer);

  clearPrivateUI();

  hideLoader();


  open(`

    <h2>Unable to verify your workspace</h2>

    <p>

      Check your internet connection
      and retry.

      Private workspace access remains locked.

    </p>


    <button class="primary" id="retryAuth">

      Try Again

    </button>


    <button class="outline" id="exitAuth">

      Sign Out

    </button>


    <p
      role="status"
      id="authRecoveryStatus"
    ></p>

  `);


  $('#retryAuth').onclick = () => {

    location.reload();

  };


  $('#exitAuth').onclick = async () => {

    try {

      await signOut(auth);

      location.reload();

    } catch {

      const status = $('#authRecoveryStatus');


      if (status) {

        status.textContent =
          'Sign out failed. Please retry.';

      }

    }

  };

}


/* =========================================
   AUTHENTICATION TIMEOUT PROTECTION
========================================= */

function armAuthTimeout(generation) {

  clearTimeout(authTimer);


  authTimer = setTimeout(() => {

    authFailure(generation);

  }, 15000);

}


/* =========================================
   SECURE FIREBASE SESSION INITIALISATION
========================================= */

async function initialiseAuth() {

  const initial = ++authGeneration;

  armAuthTimeout(initial);


  try {

    // await setPersistence(

    //   auth,

    //   browserLocalPersistence

    // );


    if (initial !== authGeneration) return;


    onAuthStateChanged(

      auth,

      async user => {

        if (authBlocked) return;


        const generation = ++authGeneration;


        /* Capture explicit login/logout action */

        const requested =
          sp9Intent;


        /* Existing private data cleanup */

        clearPrivateUI();


        let intent = null;


        /* Start login animation only after
           Firebase detects signed-in user */

        if (

          user &&

          requested?.type === "login" &&

          requested.pending

        ) {

          intent = sp9Begin("login");

        }


        /* Restore logout animation after
           immediate private UI cleanup */

        else if (

          !user &&

          requested?.type === "logout"

        ) {

          intent = requested;

          sp9Show(

            "loading",

            "Signing you out...",

            "Closing your session and clearing your workspace.",

            2000

          );

        }


        /* Normal initial load or unrelated
           authentication state change */

        else {

          sp9Reset();

        }


        /* Existing authentication timeout */

        armAuthTimeout(generation);


        try {

          let data = null;


          /* Existing server-side profile fetch */

          if (user) {

            const snapshot =

              await getDocFromServer(

                doc(

                  db,

                  "users",

                  user.uid

                )

              );


            if (snapshot.exists()) {

              data = snapshot.data();

            }

          }


          /* Reject stale authentication results */

          if (

            !sameSession(
              user,
              generation
            )

          ) {
            return;
          }


          clearTimeout(authTimer);


          /* Complete animation only after
             authentication state confirmation */

          if (intent) {

            const completed =

              await sp9Complete(

                user,

                data,

                generation,

                intent

              );


            if (!completed) return;

          }


          /* Recheck session after animation */

          if (

            authBlocked ||

            !sameSession(
              user,
              generation
            )

          ) {
            return;
          }


          /* Restore existing application state */

          firebaseUser = user;

          profile = data;

          authReady = true;


          route();

          hideLoader();
          sp91FreshOverview();


          /* Animate destination page */

          if (intent) {

            if (

              user &&

              validProfile(data)

            ) {

              sp9PageEntrance(

                document.getElementById(
                  "workspace"
                )

              );

            } else if (!user) {

              sp9PageEntrance(

                document.getElementById(
                  "landing"
                )

              );

            }

          }

        } catch (error) {

          console.error(

            "Workspace verification failed",

            error

          );

          authFailure(generation);

        }

      },


      () => authFailure(authGeneration)

    );


  } catch (error) {

    console.error(

      'Authentication initialization failed',

      error

    );

    authFailure(initial);

  }

}


/* =========================================
   START FIREBASE AUTHENTICATION
========================================= */

initialiseAuth();


/* =========================================
   BROWSER BACK CACHE PROTECTION
========================================= */

/* =========================================
   BROWSER HISTORY & PRIVATE SESSION CLEANUP
========================================= */

window.addEventListener('pagehide', () => {
  sp9Reset();

  /* Invalidate pending authentication responses */

  ++authGeneration;

  authBlocked = true;

  clearTimeout(authTimer);

  /* Remove private workspace information
     before the browser preserves this page */

  clearPrivateUI();

});


window.addEventListener('pageshow', event => {

  if (event.persisted) {

    /* Keep cached private content hidden */

    clearPrivateUI();

    /* Restore through fresh authentication
       and server-side profile verification */

    window.location.reload();

  }

});
/* =====================================================
   NOTESMATE — SP9.1
   COURSE CHANGE TRANSITION
===================================================== */

function sp91CourseTransition(

  course,

  sem,

  user,

  generation

) {

  const screen = document.createElement("div");

  screen.className = "sp91-course-screen";

  screen.id = "sp91CourseScreen";

  screen.setAttribute("role", "status");

  screen.setAttribute("aria-live", "polite");


  screen.innerHTML = `

        <div class="sp91-course-card">

            <div class="sp91-course-logo">

                N.

            </div>

            <h2>Changing your course...</h2>

            <p>

                Preparing your new personalised
                academic workspace.

            </p>

            <div class="sp91-course-details"></div>

            <div class="sp91-course-track"></div>

        </div>

    `;


  screen.querySelector(

    ".sp91-course-details"

  ).textContent =

    course + " · Semester " + sem;


  document.body.append(screen);


  const workspace =
    document.getElementById("workspace");

  const header =
    document.getElementById("workspaceHeader");


  workspace.inert = true;

  header.inert = true;


  const reducedMotion =

    window.matchMedia(

      "(prefers-reduced-motion: reduce)"

    ).matches;


  setTimeout(() => {

    if (

      !sameSession(user, generation) ||

      authBlocked

    ) {

      screen.remove();

      workspace.inert = false;

      header.inert = false;

      return;

    }


    try {

      sessionStorage.setItem(

        "nmCourseChanged",

        "true"

      );

    } catch {

      /* Refresh still works without storage */

    }


    history.replaceState(

      null,

      "",

      "#dashboard"

    );


    window.location.reload();


  }, reducedMotion ? 100 : 2500);

}


/* FRESH OVERVIEW AFTER COURSE CHANGE */

function sp91FreshOverview() {

  let changed = false;


  try {

    changed =

      sessionStorage.getItem(

        "nmCourseChanged"

      ) === "true";


    sessionStorage.removeItem(

      "nmCourseChanged"

    );

  } catch {

    return;

  }


  if (!changed || !readySession()) return;


  const workspace =
    document.getElementById("workspace");


  if (!workspace || workspace.hidden) return;


  setTimeout(() => {

    if (

      !readySession() ||

      workspace.hidden

    ) return;


    workspace.classList.remove(

      "sp91-fresh-overview"

    );


    void workspace.offsetWidth;


    workspace.classList.add(

      "sp91-fresh-overview"

    );


    window.scrollTo(0, 0);


    setTimeout(() => {

      workspace.classList.remove(

        "sp91-fresh-overview"

      );

    }, 1000);


  }, 460);

}


/* END — COURSE TRANSITION */


/* =========================================

   NOTESMATE — END OF SCRIPT.JS

   PHASE 1.4 SECURITY FOUNDATION

========================================= */