// =====================================================
// NOTESMATE AI — OPENAI + RENDER BACKEND
// =====================================================

const id = (x) => document.getElementById(x);

const local = [
  "localhost",
  "127.0.0.1",
  "[::1]"
].includes(location.hostname);

const url =
  "https://notesmate-ai-backend.onrender.com/importantQuestions";

// Load existing CSS

const css = document.createElement("link");

css.rel = "stylesheet";

css.href = new URL(
  "./predictor.css",
  import.meta.url
);

document.head.append(css);

let closeActive = () => { };

// =====================================================
// OPEN PREDICTOR BUTTON
// =====================================================

document.addEventListener(
  "click",
  (e) => {

    const button = e.target.closest("#openAIPredictor");

    if (!button) return;

    e.preventDefault();

    e.stopImmediatePropagation();

    closeActive();

    openPredictor(button);

  },
  true
);

// =====================================================
// BACKEND REQUEST
// =====================================================

async function post(endpoint, body, headers = {}) {

  const response = await fetch(endpoint, {

    method: "POST",

    redirect: "error",

    headers: {
      "Content-Type": "application/json",
      ...headers
    },

    body: JSON.stringify(body),

    signal: AbortSignal.timeout(120000)

  });

  const json = await response.json().catch(() => null);

  if (!response.ok || json?.error || !json) {

    throw Object.assign(
      new Error("Request failed"),
      {
        code: "HTTP " + response.status,
        details: json?.error?.details,
        reason: json?.error?.message
      }
    );

  }

  return json;

}

// =====================================================
// PREDICTOR WORKSPACE
// =====================================================

function openPredictor(opener) {

  const hero = id("spOverviewHero");

  const workspace = id("workspace");

  if (!hero || !workspace) return;

  const view = document.createElement("section");

  view.id = "nmPredict";

  view.setAttribute(
    "aria-label",
    "AI Questions Predictor"
  );

  // Generate radio buttons

  const choices = (name, title, values, selected) =>

    `<div role="radiogroup" aria-label="${title}">

      <b>${title}</b>

      <div class="npChoices">

        ${values.map((n) => `

          <label>

            <input
              type="radio"
              name="${name}"
              value="${n}"
              ${n === selected ? "checked" : ""}
            >

            <span>${n}</span>

          </label>

        `).join("")}

      </div>

    </div>`;

  // =====================================================
  // PREDICTOR HTML
  // =====================================================

  view.innerHTML = `

    <button type="button" class="npBack">

      ← Back to NotesMate AI

    </button>

    <div class="npSheet">

      <header>

        <div>

          <small>✦ &nbsp; NOTESMATE AI</small>

          <h2>AI Questions Predictor</h2>

          <p class="npCourse"></p>

        </div>

        <span class="npQuota">

          Checking usage…

        </span>

      </header>

      <form class="npDemo" hidden>

        <label>

          Local test · student@example.com

          <input
            type="password"
            required
            autocomplete="off"
            placeholder="Emulator password only"
          >

        </label>

        <button>Connect emulator</button>

      </form>

      <p class="npStatus" role="status"></p>

      <button
        type="button"
        class="npSwitch retry"
        hidden
      >

        Retry connection

      </button>

      <form class="npForm">

        <fieldset>

          <div class="npLine">

            <b>Study material</b>

            <button
              type="button"
              class="npSwitch catalogToggle"
              hidden
            >

              Use course list

            </button>

          </div>

          <div class="npFields npManual">

            <label>

              Subject

              <input
                name="subject"
                maxlength="180"
                placeholder="e.g. Cell Biology"
                required
              >

            </label>

            <label>

              Unit (optional)

              <input
                name="unit"
                maxlength="200"
                placeholder="e.g. Unit 2 · Organelles"
              >

            </label>

          </div>

          <div class="npFields npCatalog" hidden>

            <label>

              Subject

              <select disabled>

                <option value="">
                  Loading subjects…
                </option>

              </select>

            </label>

            <label>

              Unit (optional)

              <select disabled>

                <option value="">
                  Choose a subject first
                </option>

              </select>

            </label>

          </div>

          <label>

            Topic

            <input
              name="topic"
              maxlength="120"
              placeholder="e.g. Mitochondria"
              required
            >

          </label>

          <div class="npFields">

            ${choices(
    "marks",
    "Marks per question",
    [2, 5, 10],
    5
  )}

            ${choices(
    "count",
    "Number of questions",
    [1, 2, 3],
    3
  )}

          </div>

          <div class="npFoot">

            <p>

              One request per set, including failed AI
              attempts. Resets at 05:30 IST.

            </p>

            <button class="npGo" disabled>

              Connecting…

            </button>

          </div>

        </fieldset>

      </form>

    </div>

    <section
      class="npResults"
      aria-live="polite"
    ></section>

    <p class="npNote">

      AI answers may contain errors.
      Exam questions are not guaranteed.
      Avoid entering personal information.

    </p>

  `;

  // =====================================================
  // SELECT ELEMENTS
  // =====================================================

  const q = (selector) =>
    view.querySelector(selector);

  const form = q(".npForm");

  const field = q("fieldset");

  const go = q(".npGo");

  const status = q(".npStatus");

  const badge = q(".npQuota");

  const retry = q(".retry");

  const demo = q(".npDemo");

  const results = q(".npResults");

  const toggle = q(".catalogToggle");

  const manual = q(".npManual");

  const catalog = q(".npCatalog");

  const [subject, unit] =
    catalog.querySelectorAll("select");

  // =====================================================
  // COURSE AND SEMESTER
  // =====================================================

  const context = () => [

    id("courseTitle"),

    id("semesterTitle")

  ]

    .map((element) =>
      element?.textContent.trim()
    )

    .filter(Boolean)

    .join(" · ");

  const label = context();

  q(".npCourse").textContent = label;

  // =====================================================
  // APPLICATION STATE
  // =====================================================

  let alive = true;

  let busy = false;

  let connecting = false;

  let call;

  let timer;

  let stop;

  let off;

  let until = 0;

  let quota;

  let uid;

  hero.append(view);

  workspace.classList.add("npOpen");

  // =====================================================
  // WORKSPACE OBSERVER
  // =====================================================

  const observer = new MutationObserver(() => {

    if (

      !view.isConnected ||

      hero.hidden ||

      workspace.hidden ||

      workspace.inert ||

      context() !== label

    ) {

      close();

    }

  });

  for (const element of [

    hero,

    workspace,

    id("courseTitle"),

    id("semesterTitle")

  ]) {

    if (!element) continue;

    observer.observe(element, {

      attributeFilter: ["hidden", "inert"],

      childList: true,

      subtree: true,

      characterData: true

    });

  }

  // =====================================================
  // CLOSE PREDICTOR
  // =====================================================

  function escape(e) {

    if (

      e.key === "Escape" &&

      !document.querySelector("dialog[open]")

    ) {

      close(true);

    }

  }

  function close(focus = false) {

    if (!alive) return;

    alive = false;

    observer.disconnect();

    clearInterval(timer);

    off?.();

    if (typeof stop === "function") {

      stop();

    }

    document.removeEventListener(
      "keydown",
      escape
    );

    workspace.classList.remove("npOpen");

    view.remove();

    closeActive = () => { };

    if (focus && opener.isConnected) {

      opener.focus();

    }

  }

  closeActive = () => close();

  document.addEventListener(
    "keydown",
    escape
  );

  q(".npBack").onclick = () => close(true);

  q(".npBack").focus({
    preventScroll: true
  });

  view.scrollIntoView({
    block: "start"
  });

  // =====================================================
  // BUTTON STATE AND COOLDOWN
  // =====================================================

  function update() {

    const wait = Math.max(

      0,

      Math.ceil(
        (until - Date.now()) / 1000
      )

    );

    if (!wait) {

      clearInterval(timer);

    }

    go.disabled =

      busy ||

      !call ||

      wait > 0 ||

      quota?.remaining === 0;

    go.textContent = busy

      ? "Preparing questions…"

      : connecting

        ? "Connecting…"

        : !call

          ? "Connect first"

          : !quota.remaining

            ? "Daily limit reached"

            : wait

              ? "Try again in " + wait + "s"

              : results.childElementCount

                ? "✦ Regenerate"

                : "✦ Predict Questions";

  }

  // =====================================================
  // DAILY USAGE LIMIT
  // =====================================================

  function setQuota(u) {

    if (

      !Number.isInteger(u?.remaining) ||

      !Number.isInteger(u.limit)

    ) {

      throw Error("Invalid usage");

    }

    quota = u;

    badge.textContent =

      u.remaining +

      " / " +

      u.limit +

      " requests left today";

    until =

      Date.now() +

      1000 * (Number(u.wait) || 0);

    clearInterval(timer);

    if (until > Date.now()) {

      timer = setInterval(update, 500);

    }

    retry.hidden = !!u.remaining || local;

    retry.textContent = "Refresh usage";

  }

  // =====================================================
  // ERROR HANDLING
  // =====================================================

  function fail(error) {

    const code =

      error.code ||

      error.name ||

      "network";

    const messages = {

      "HTTP 401":

        "Login or App Check failed. Sign in again.",

      "HTTP 403":

        error.reason === "Profile required"

          ? "Student profile missing."

          : "Access denied. Check portal origin.",

      "HTTP 429":

        "Wait for the cooldown or daily reset.",

      "HTTP 500":

        "Backend error. Check Firestore access.",

      "HTTP 503":

        "Generation unavailable. Check Render logs.",

      "TimeoutError":

        "Request timed out. Check usage before retrying.",

      "SIGN_IN":

        "Sign in and reopen Predictor.",

      "APP_CHECK":

        "Check reCAPTCHA and Firebase App Check.",

      "TypeError":

        "Network request failed. Check your connection."

    };

    status.textContent =

      (messages[code] ||

        "Request failed. Check the connection.") +

      " (" + code + ")";

    console.error(
      "NotesMate AI error:",
      code
    );

    if (error.details?.limit) {

      setQuota(error.details);

    }

    if (

      !call ||

      [

        "HTTP 401",

        "HTTP 403",

        "SIGN_IN",

        "APP_CHECK"

      ].includes(code) ||

      String(code).startsWith("appCheck/")

    ) {

      call = null;

      badge.textContent = "Check connection";

      retry.hidden = local;

      retry.textContent = "Retry connection";

      demo.hidden = !local;

    }

  }

  // =====================================================
  // LIVE FIREBASE AUTHENTICATION
  // =====================================================

  async function liveClient() {

    const [

      {
        auth,
        appCheck,
        onAuthStateChanged
      },

      {
        getToken
      }

    ] = await Promise.all([

      import("./firebase-config.js"),

      import(
        "https://www.gstatic.com/firebasejs/11.10.0/firebase-app-check.js"
      )

    ]);

    await auth.authStateReady();

    if (!alive) return;

    const user = auth.currentUser;

    if (!user) {

      throw {
        code: "SIGN_IN"
      };

    }

    if (!appCheck) {

      throw {
        code: "APP_CHECK"
      };

    }

    uid = user.uid;

    off?.();

    off = onAuthStateChanged(
      auth,
      (currentUser) => {

        if (currentUser?.uid !== uid) {

          close();

        }

      }
    );

    // Direct connection to Render backend

    return async (data) => {

      if (auth.currentUser?.uid !== user.uid) {

        throw {
          code: "SIGN_IN"
        };

      }

      const [token, check] = await Promise.all([

        user.getIdToken(),

        getToken(appCheck)

      ]);

      if (!check?.token) {

        throw {
          code: "APP_CHECK"
        };

      }

      if (

        !alive ||

        auth.currentUser?.uid !== user.uid

      ) {

        throw {
          code: "SIGN_IN"
        };

      }

      const json = await post(

        url,

        {
          data
        },

        {

          Authorization: "Bearer " + token,

          "X-Firebase-AppCheck": check.token

        }

      );

      return json.result;

    };

  }

  // =====================================================
  // LOCAL FIREBASE EMULATOR
  // =====================================================

  async function emulator(password) {

    const login = await post(

      "http://127.0.0.1:9099/identitytoolkit.googleapis.com/v1/accounts:signInWithPassword?key=demo",

      {

        email: "student@example.com",

        password,

        returnSecureToken: true

      }

    );

    return async (data) => {

      const response = await post(

        "http://127.0.0.1:5001/demo-notesmate/asia-south1/importantQuestions",

        {
          data
        },

        {

          Authorization: "Bearer " + login.idToken

        }

      );

      return response.result;

    };

  }

  // =====================================================
  // CONNECT TO NOTESMATE AI
  // =====================================================

  async function connect(password) {

    if (connecting || busy || !alive) return;

    connecting = true;

    call = null;

    retry.hidden = true;

    demo.querySelector("button").disabled = true;

    badge.textContent = "Checking usage…";

    status.textContent =

      "Connecting… You can fill in the form now.";

    update();

    try {

      const client = local

        ? await emulator(password)

        : await liveClient();

      if (!alive) return;

      const result = await client({

        action: "usage"

      });

      if (!alive) return;

      setQuota(result?.usage);

      call = client;

      demo.hidden = true;

      status.textContent = local

        ? "Local emulator connected."

        : "";

    } catch (error) {

      if (alive) {

        fail(error);

      }

    } finally {

      connecting = false;

      demo.querySelector("button").disabled = false;

      update();

    }

  }

  // Retry connection

  retry.onclick = () => connect();

  // Automatically connect on live website

  if (local) {

    demo.hidden = false;

    badge.textContent = "Local test";

    update();

    demo.onsubmit = (e) => {

      e.preventDefault();

      const input = demo.querySelector("input");

      connect(input.value);

      input.value = "";

    };

  } else {

    connect();

  }

  // =====================================================
  // AUTOMATIC SUBJECT AND UNIT LOADING
  // =====================================================

  async function loadCourses() {

    try {

      const [

        {
          getCourseByName
        },

        {
          connectAcademicFilters
        }

      ] = await Promise.all([

        import("./academic-config.js"),

        import("./student-academic.js")

      ]);

      if (!alive) return;

      const course = getCourseByName(

        id("courseTitle")?.textContent.trim()

      );

      const semester =

        id("semesterTitle")

          ?.textContent.match(/\d+/)?.[0];

      if (!course || !semester) return;

      stop = connectAcademicFilters(

        subject,

        unit,

        {

          courseId: course.id,

          semester

        }

      );

      toggle.hidden = false;

    } catch {

      // Manual subject entry remains available.

    }

  }

  loadCourses();

  // =====================================================
  // CLEAR OLD RESULTS
  // =====================================================

  function clear() {

    results.replaceChildren();

    if (call && !busy) {

      status.textContent = "";

    }

    update();

  }

  form.oninput = clear;

  // =====================================================
  // MANUAL AND COURSE LIST SWITCH
  // =====================================================

  toggle.onclick = () => {

    const list = catalog.hidden;

    manual.hidden = list;

    catalog.hidden = !list;

    for (

      const input of manual.querySelectorAll("input")

    ) {

      input.disabled = list;

    }

    toggle.textContent = list

      ? "Enter manually"

      : "Use course list";

    clear();

  };

  // =====================================================
  // SAFE HTML ELEMENT CREATION
  // =====================================================

  function add(parent, tag, text = "") {

    const element = document.createElement(tag);

    element.textContent = text;

    parent.append(element);

    return element;

  }

  // =====================================================
  // DISPLAY QUESTIONS AND ANSWERS
  // =====================================================

  function show(items, data) {

    results.replaceChildren();

    add(

      results,

      "h3",

      "Practice Questions"

    );

    add(

      results,

      "p",

      data.topic +

      " · " +

      data.marks +

      " marks each"

    );

    items.forEach(

      ({ question, answer }, i) => {

        const card = add(

          results,

          "article"

        );

        add(

          card,

          "small",

          "QUESTION " +

          String(i + 1).padStart(2, "0")

        );

        add(

          card,

          "h4",

          question

        );

        const details = add(

          card,

          "details"

        );

        const summary = add(

          details,

          "summary",

          "Show answer"

        );

        details.ontoggle = () => {

          summary.textContent = details.open

            ? "Hide answer"

            : "Show answer";

        };

        const copy = add(

          details,

          "button",

          "Copy answer"

        );

        const text = answer.replace(

          /([.!?]) +(?=\d{1,2}\.\s)/g,

          "$1\n"

        );

        const answerElement = add(

          details,

          "p",

          text

        );

        answerElement.style.whiteSpace = "pre-wrap";

        copy.onclick = async () => {

          try {

            await navigator.clipboard.writeText(text);

            copy.textContent = "Copied ✓";

          } catch {

            copy.textContent =

              "Select the text to copy";

          }

        };

      }

    );

    results.scrollIntoView({

      block: "nearest"

    });

  }

  // =====================================================
  // GENERATE AI QUESTIONS
  // =====================================================

  form.onsubmit = async (e) => {

    e.preventDefault();

    if (!call || busy || go.disabled) return;

    const data = Object.fromEntries(

      new FormData(form)

    );

    // Course list selection

    if (!catalog.hidden) {

      data.subject = subject.value

        ? subject.selectedOptions[0].textContent

        : "";

      data.unit = unit.value

        ? unit.selectedOptions[0].textContent

        : "";

    }

    // Clean input fields

    for (const key of [

      "subject",

      "unit",

      "topic"

    ]) {

      data[key] = (data[key] || "").trim();

    }

    data.count = Number(data.count);

    // Validation

    if (!data.subject || !data.topic) {

      status.textContent =

        "Choose a subject and enter a topic.";

      return;

    }

    // Prevent duplicate requests

    busy = true;

    field.disabled = true;

    update();

    status.textContent =

      "Preparing your practice set…";

    try {

      const response = await call(data);

      if (!alive) return;

      setQuota(response?.usage);

      if (

        !Array.isArray(response.items) ||

        response.items.length !== data.count

      ) {

        throw Error("Invalid question response");

      }

      show(response.items, data);

      status.textContent =

        "Your questions are ready.";

    } catch (error) {

      if (alive) {

        fail(error);

      }

    } finally {

      busy = false;

      field.disabled = false;

      update();

    }

  };

}