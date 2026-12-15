// NotesMate AI — OpenAI + Render Backend

const $ = (id) => document.getElementById(id);

const local = [
  "localhost",
  "127.0.0.1",
  "[::1]"
].includes(location.hostname);

const css = document.createElement("link");
css.rel = "stylesheet";
css.href = new URL("./predictor.css", import.meta.url);
document.head.append(css);

let closeActive = () => { };

document.addEventListener(
  "click",
  (e) => {
    const opener = e.target.closest("#openAIPredictor");

    if (!opener) return;

    e.preventDefault();
    e.stopImmediatePropagation();

    openPredictor(opener);
  },
  true
);

// Local Firebase Emulator Login

async function demoLogin(password) {
  const response = await fetch(
    "http://127.0.0.1:9099/identitytoolkit.googleapis.com/v1/accounts:signInWithPassword?key=demo",
    {
      method: "POST",
      headers: {
        "Content-Type": "application/json"
      },
      body: JSON.stringify({
        email: "student@example.com",
        password,
        returnSecureToken: true
      }),
      redirect: "error"
    }
  );

  const login = await response.json();

  if (!login.idToken) {
    throw Error("Check your local test account.");
  }

  return async (data) => {
    const res = await fetch(
      "http://127.0.0.1:5001/demo-notesmate/asia-south1/importantQuestions",
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: "Bearer " + login.idToken
        },
        body: JSON.stringify({ data }),
        signal: AbortSignal.timeout(65000),
        redirect: "error"
      }
    );

    const json = await res.json();

    if (json.error) throw json.error;

    return json.result;
  };
}

// Open AI Predictor

function openPredictor(opener) {

  closeActive();

  const hero = $("spOverviewHero");
  const workspace = $("workspace");

  if (!hero || !workspace) return;

  const view = document.createElement("section");

  view.id = "nmPredict";
  view.setAttribute("aria-label", "AI Questions Predictor");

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

      <form class="npForm">

        <fieldset disabled>

          <div class="npLine">

            <b>Study material</b>

            <button
              type="button"
              class="npSwitch"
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

            ${[
      ["marks", "Marks per question", [2, 5, 10], 5],
      ["count", "Number of questions", [1, 2, 3], 3],
    ]
      .map(
        ([name, title, options, checked]) => `

                <div
                  role="radiogroup"
                  aria-label="${title}"
                >

                  <b>${title}</b>

                  <div class="npChoices">

                    ${options.map((n) => `

                      <label>

                        <input
                          type="radio"
                          name="${name}"
                          value="${n}"
                          ${n === checked ? "checked" : ""}
                        >

                        <span>${n}</span>

                      </label>

                    `).join("")}

                  </div>

                </div>

              `
      )
      .join("")}

          </div>

          <div class="npFoot">

            <p>
              One request per set, including failed AI attempts.
              Resets at 05:30 IST.
            </p>

            <button class="npGo">
              ✦ &nbsp; Predict Questions
            </button>

          </div>

        </fieldset>

      </form>

      <p role="status" class="npStatus"></p>

    </div>

    <section
      class="npResults"
      aria-live="polite"
    ></section>

    <p class="npNote">
      AI practice questions may contain errors.
      Exam questions are not guaranteed.
      Only your subject, unit, topic, marks and count
      go to the AI provider. Avoid personal details.
    </p>

  `;

  const q = (sel) => view.querySelector(sel);

  const form = q(".npForm");
  const field = q("fieldset");
  const status = q(".npStatus");
  const go = q(".npGo");
  const remaining = q(".npQuota");
  const results = q(".npResults");

  const demo = q(".npDemo");
  const toggle = q(".npSwitch");
  const manual = q(".npManual");
  const catalog = q(".npCatalog");

  const [subject, unit] = catalog.querySelectorAll("select");

  const context = () =>
    [
      $("courseTitle")?.textContent.trim(),
      $("semesterTitle")?.textContent.trim()
    ]
      .filter(Boolean)
      .join("  ·  ");

  const label = context();

  q(".npCourse").textContent = label;

  let alive = true;
  let call;
  let clock;
  let stop = () => { };
  let unsubscribe = () => { };
  let usage;
  let busy = false;
  let until = 0;

  hero.append(view);

  workspace.classList.add("npOpen");

  const watcher = new MutationObserver(() => {

    if (
      hero.hidden ||
      workspace.hidden ||
      workspace.hasAttribute("inert") ||
      label !== context() ||
      !view.isConnected
    ) {
      close(false);
    }

  });

  for (const el of [
    workspace,
    hero,
    $("courseTitle"),
    $("semesterTitle")
  ]) {

    if (el) {

      watcher.observe(el, {
        attributes: true,
        attributeFilter: ["hidden", "inert"],
        childList: true,
        subtree: el !== workspace && el !== hero,
        characterData: true
      });

    }

  }

  const escape = (e) => {

    if (
      e.key === "Escape" &&
      !document.querySelector("dialog[open]")
    ) {
      close(true);
    }

  };

  function close(focus) {

    if (!alive) return;

    alive = false;

    watcher.disconnect();

    stop();
    unsubscribe();

    clearInterval(clock);

    document.removeEventListener("keydown", escape);

    workspace.classList.remove("npOpen");

    view.remove();

    call = null;

    closeActive = () => { };

    if (focus) {

      opener.focus({
        preventScroll: true
      });

      opener.scrollIntoView({
        block: "center"
      });

    }

  }

  closeActive = () => close(false);

  document.addEventListener("keydown", escape);

  q(".npBack").onclick = () => close(true);

  q(".npBack").focus({
    preventScroll: true
  });

  view.scrollIntoView({
    block: "start"
  });

  // Subject selection

  function mode(useList) {

    manual.hidden = useList;

    catalog.hidden = !useList;

    for (const el of manual.querySelectorAll("input")) {
      el.disabled = useList;
    }

    toggle.textContent = useList
      ? "Enter manually"
      : "Use course list";

  }

  toggle.onclick = () => mode(catalog.hidden);

  // Daily usage and cooldown

  function update() {

    const seconds = Math.max(
      0,
      Math.ceil((until - Date.now()) / 1000)
    );

    go.disabled =
      busy ||
      !call ||
      seconds > 0 ||
      usage?.remaining === 0;

    go.textContent = busy
      ? "Preparing questions…"
      : usage?.remaining === 0
        ? "Daily limit reached"
        : seconds
          ? "Try again in " + seconds + "s"
          : results.childElementCount
            ? "✦ Regenerate"
            : "✦ Predict Questions";

    if (!seconds) {
      clearInterval(clock);
    }

  }

  function quota(u) {

    if (!u || !Number.isInteger(u.remaining)) {
      throw Error("Missing usage");
    }

    usage = u;

    remaining.textContent =
      u.remaining +
      " / " +
      u.limit +
      " requests left today";

    until = Date.now() + u.wait * 1000;

    clearInterval(clock);

    if (u.wait) {
      clock = setInterval(update, 500);
    }

    update();

  }

  // Connect to backend

  async function connect(fn) {

    const result = await fn({
      action: "usage"
    });

    if (!alive) return;

    call = fn;

    quota(result.usage);

    demo.hidden = true;

    field.disabled = false;

    status.textContent = local
      ? "Demo account connected · May use paid AI credits."
      : "";

  }

  // Local testing

  if (local) {

    remaining.textContent = "Local test";

    demo.hidden = false;

    demo.onsubmit = async (e) => {

      e.preventDefault();

      const button = demo.querySelector("button");
      const input = demo.querySelector("input");

      button.disabled = true;

      status.textContent = "Connecting…";

      try {

        await connect(await demoLogin(input.value));

      } catch (error) {

        console.error("Predictor connection error:", error);

        alert(
          "Connection Failed: " +
          (error.message || error.status || "Unknown error")
        );

      } finally {

        input.value = "";

        button.disabled = false;

      }

    };

  }

  // ============================================
  // FIREBASE LOGIN + RENDER OPENAI CONNECTION
  // ============================================

  (async () => {

    try {

      const {
        app,
        auth,
        onAuthStateChanged
      } = await import("./firebase-config.js");

      if (!alive) return;

      await auth.authStateReady();

      if (!alive) return;

      const uid = auth.currentUser?.uid;

      unsubscribe = onAuthStateChanged(auth, (u) => {

        if (u?.uid !== uid) {
          close(false);
        }

      });

      if (!local) {

        if (!uid) {
          throw Error("Sign in first");
        }

        status.textContent =
          "Connecting to NotesMate AI… The first connection can take a minute.";

        const {
          getFunctions,
          httpsCallableFromURL
        } = await import(
          "https://www.gstatic.com/firebasejs/11.10.0/firebase-functions.js"
        );

        const predict = httpsCallableFromURL(

          getFunctions(app, "asia-south1"),

          "https://notesmate-ai-backend.onrender.com/importantQuestions",

          {
            timeout: 120000
          }

        );

        await connect(
          async (data) => (await predict(data)).data
        );

      }

    } catch (err) {

      if (!alive) return;

      if (!local) {

        remaining.textContent = "Offline";

        status.textContent =
          err.message === "Sign in first"
            ? "Sign in and reopen Predictor."
            : "Connection failed (" +
            (err.code || "network") +
            "). Reopen Predictor to retry.";

      }

      return;

    }

    // Academic course and semester filters

    try {

      const [
        { getCourseByName },
        { connectAcademicFilters }
      ] = await Promise.all([

        import("./academic-config.js"),

        import("./student-academic.js")

      ]);

      if (!alive) return;

      const course = getCourseByName(
        $("courseTitle").textContent.trim()
      );

      const semester =
        $("semesterTitle").textContent.match(/\d+/)?.[0];

      if (!course || !semester) return;

      stop = connectAcademicFilters(subject, unit, {
        courseId: course.id,
        semester
      });

      toggle.hidden = false;

    } catch {

      // Manual subject entry remains available.

    }

  })();

  // Clear previous results

  function clearResults() {

    results.replaceChildren();

    update();

  }

  form.oninput = clearResults;

  toggle.addEventListener("click", clearResults);

  // Create elements safely

  function add(parent, tag, text) {

    const el = document.createElement(tag);

    el.textContent = text;

    parent.append(el);

    return el;

  }

  // Display AI Questions and Answers

  function show(items, data) {

    results.replaceChildren();

    add(results, "h3", "Predicted Questions");

    add(
      results,
      "p",
      data.topic + " · " + data.marks + " marks each"
    );

    items.forEach(({ question, answer }, i) => {

      const card = add(results, "article", "");

      add(
        card,
        "small",
        "QUESTION " + String(i + 1).padStart(2, "0")
      );

      add(card, "h4", question);

      const reveal = add(card, "details", "");

      add(reveal, "summary", "Show answer");

      reveal.ontoggle = () => {

        reveal.firstChild.textContent = reveal.open
          ? "Hide answer"
          : "Show answer";

      };

      const copy = add(
        reveal,
        "button",
        "Copy answer"
      );

      const text = answer.replace(
        /([.!?]) +(?=\d{1,2}\.\s)/g,
        "$1\n"
      );

      add(reveal, "p", text);

      copy.onclick = async () => {

        try {

          await navigator.clipboard.writeText(text);

          copy.textContent = "Copied ✓";

        } catch {

          copy.textContent = "Select the text to copy";

        }

      };

    });

    results.scrollIntoView({
      block: "nearest"
    });

  }

  // ============================================
  // GENERATE QUESTIONS
  // ============================================

  form.onsubmit = async (e) => {

    e.preventDefault();

    if (busy || !call || go.disabled) return;

    const data = Object.fromEntries(
      new FormData(form)
    );

    if (!catalog.hidden) {

      data.subject = subject.value
        ? subject.selectedOptions[0].textContent
        : "";

      data.unit = unit.value
        ? unit.selectedOptions[0].textContent
        : "";

    }

    data.subject = data.subject.trim();

    data.topic = data.topic.trim();

    data.unit = data.unit.trim();

    data.count = Number(data.count);

    if (!data.subject || !data.topic) {

      status.textContent =
        "Choose a subject or enter one manually, then add your topic.";

      return;

    }

    busy = true;

    field.disabled = true;

    update();

    status.textContent = "Preparing your practice set…";

    try {

      const res = await call(data);

      if (!alive) return;

      quota(res.usage);

      if (res.items?.length !== data.count) {
        throw Error("Invalid question count");
      }

      status.textContent = "Your questions are ready.";

      show(res.items, data);

    } catch (err) {

      if (!alive) return;

      if (err.details?.limit) {
        quota(err.details);
      }

      status.textContent =
        usage?.remaining === 0
          ? "Daily limit reached. Reopen after 05:30 IST."
          : String(err.status || err.code)
            .toLowerCase()
            .includes("resource")
            ? "Wait for the countdown before trying again."
            : "Could not generate this set. Check your connection and try again.";

    } finally {

      busy = false;

      field.disabled = false;

      update();

    }

  };

}