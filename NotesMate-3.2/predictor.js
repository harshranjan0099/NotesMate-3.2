// NotesMate Predictor • production portal • same Firebase app and App Check
import { auth, appCheck, onAuthStateChanged } from "./firebase-config.js";
import { getToken } from "https://www.gstatic.com/firebasejs/11.10.0/firebase-app-check.js";

const endpoint = "https://notesmate-ai-backend.onrender.com/importantQuestions";
const byId = (name) => document.getElementById(name);
const link = document.createElement("link");
link.rel = "stylesheet";
link.href = new URL("./predictor.css?v=4", import.meta.url);
document.head.append(link);
const ribbon =
  '<svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round" aria-hidden="true"><path d="M6 4a1 1 0 0 1 1-1h10a1 1 0 0 1 1 1v17l-6-4-6 4Z"/></svg>';
const nav = byId("sideLinks");
function install() {
  if (!nav || byId("npLibrary")) return;
  const first = nav.querySelector('[data-section="all"]');
  if (!first) return;
  const btn = document.createElement("button");
  btn.type = "button";
  btn.id = "npLibrary";
  btn.className = "sp-nav-button";
  btn.innerHTML =
    '<span class="sp-nav-icon">' + ribbon + "</span><span>Bookmarks</span>";
  first.after(btn);
}
if (nav) new MutationObserver(install).observe(nav, { childList: true });
install();
let session,
  view,
  sequence = 0;
function valid(s) {
  return s && session === s && auth.currentUser?.uid === s.user.uid;
}
function active(v) {
  return view === v && v.root.isConnected && valid(v.s);
}
function element(tag, parent, text, cls) {
  const n = document.createElement(tag);
  if (text != null) n.textContent = text;
  if (cls) n.className = cls;
  parent.append(n);
  return n;
}
function button(parent, label, handler, cls = "secondary") {
  const b = element("button", parent, label, cls);
  b.type = "button";
  b.onclick = handler;
  return b;
}
async function request(s, data) {
  if (!valid(s)) throw Error("Sign in again.");
  let token, proof;
  try {
    [token, proof] = await Promise.all([
      s.user.getIdToken(),
      getToken(appCheck),
    ]);
  } catch {
    throw Error(
      "Session verification failed. Refresh NotesMate and sign in again.",
    );
  }
  if (!proof?.token || !valid(s))
    throw Error("Session changed. Reopen Predictor.");
  let res;
  try {
    res = await fetch(endpoint, {
      method: "POST",
      redirect: "error",
      cache: "no-store",
      signal: AbortSignal.timeout(115000),
      headers: {
        "Content-Type": "application/json",
        Authorization: "Bearer " + token,
        "X-Firebase-AppCheck": proof.token,
      },
      body: JSON.stringify({ data }),
    });
  } catch {
    throw Error(
      "No response from the server. Check your connection and refresh the daily balance.",
    );
  }
  const json = await res.json().catch(() => null);
  if (!valid(s)) throw Error("Session changed.");
  if (!res.ok || !json?.result) {
    if (json?.error?.details?.limit) apply(s, json.error.details);
    throw Error(
      json?.error?.message ||
      "Please retry. Server returned " + res.status + ".",
    );
  }
  return json.result;
}
function apply(s, u) {
  if (!valid(s) || !u?.limit) return;
  s.usage = u;
  s.checkedAt = Date.now();
  s.until = Date.now() + 1000 * (u.wait || 0);
  if (view?.s === s) paint(view);
}
async function refresh(s) {
  if (!valid(s) || s.busy) return;
  const key = ++s.version;
  try {
    const res = await request(s, { action: "usage" });
    if (valid(s) && key === s.version) {
      s.warning = "";
      apply(s, res.usage);
    }
  } catch (e) {
    if (!valid(s) || key !== s.version) return;
    s.warning = e.message;
    if (view?.s === s) paint(view);
  }
}
onAuthStateChanged(auth, (user) => {
  if (user && session?.user.uid === user.uid) return;
  close();
  session = user
    ? { user, version: 0, busy: false, warning: "", saved: new Set(), until: 0 }
    : null;
  if (session) refresh(session);
});
function close() {
  sequence++;
  if (!view) return;
  clearInterval(view.clock);
  view.watch?.disconnect();
  view.root.remove();
  byId("workspace")?.classList.remove("npOpen", "npLibraryOpen");
  byId("npLibrary")?.removeAttribute("aria-current");
  view = null;
}
function paint(v) {
  if (!active(v) || v.library) return;
  const { s, q } = v,
    u = s.usage;
  const seconds = Math.max(0, Math.ceil((s.until - Date.now()) / 1000));
  const locked = u?.answersAllowed === false;
  const ans = q('[value="answer"]');
  ans.disabled = locked;
  if (locked) q('[value="question"]').checked = true;
  q(".answerLabel").textContent = locked
    ? "🔒 Answer · Premium"
    : "Question with answer";
  q(".quota").hidden = !u;
  if (u)
    q(".quota").textContent =
      u.plan[0].toUpperCase() +
      u.plan.slice(1) +
      " · " +
      u.remaining +
      "/" +
      u.limit +
      " left today";
  q(".error").textContent = s.warning;
  q(".refresh").hidden = !s.warning && u?.remaining !== 0;
  const go = q(".generate");
  go.disabled = s.busy || seconds > 0 || u?.remaining === 0;
  go.textContent = s.busy
    ? "Preparing your question…"
    : u?.remaining === 0
      ? "Daily limit reached"
      : seconds
        ? "Next question in " + seconds + "s"
        : "Generate question";
  q("fieldset").disabled = s.busy;
}
function card(v, parent, item, saved) {
  const s = v.s;
  const article = element("article", parent, null, "sheet result");
  const row = element("div", article, null, "row");
  element("span", row, item.marks + " MARKS", "eyebrow");
  const action = button(
    row,
    "",
    async () => {
      if (action.disabled || !active(v)) return;
      action.disabled = true;
      msg.textContent = "";
      try {
        await request(
          s,
          saved
            ? { action: "remove", id: item.id }
            : { action: "save", id: item.id, item },
        );
        saved = !saved;
        if (saved) s.saved.add(item.id);
        else s.saved.delete(item.id);
        if (!active(v)) return;
        if (v.library && !saved) {
          article.remove();
          if (!parent.childElementCount)
            v.q(".libraryStatus").textContent = "No bookmarks on this page.";
        } else {
          label();
          msg.textContent = saved ? "Saved to Bookmarks." : "Bookmark removed.";
        }
      } catch (e) {
        msg.textContent = e.message;
      } finally {
        action.disabled = false;
      }
    },
    "secondary save",
  );
  function label() {
    action.innerHTML =
      ribbon + (saved ? (v.library ? "Remove" : "Saved") : "Bookmark");
    action.setAttribute("aria-pressed", String(saved));
  }
  label();
  const msg = element("p", article, "", "hint");
  msg.role = "status";
  element(
    "p",
    article,
    [item.subject, item.unit, item.topic].join(" · "),
    "hint",
  );
  element("h3", article, item.question);
  if (!item.points) return;
  const details = element("details", article);
  details.open = !v.library;
  element("summary", details, "Model answer");
  const list = element("ol", details);
  for (const lines of item.points) {
    const li = element("li", list);
    for (const line of lines) element("span", li, line);
  }
  if (item.marks !== "2") {
    const block = element("div", details, null, "diagram");
    element("strong", block, "Diagram guide");
    if (!item.diagrams?.length)
      element("p", block, "No essential diagram for this question.");
    for (const d of item.diagrams || []) {
      element("h4", block, d.priority + " · " + d.name);
      element("p", block, "Label: " + d.labels);
    }
  }
  const copy = button(details, "Copy answer", async () => {
    try {
      const lines = item.points
        .map((p, i) => i + 1 + ". " + p.join("\n"))
        .join("\n\n");
      const diagrams = (item.diagrams || [])
        .map((d) => d.priority + ": " + d.name + " — " + d.labels)
        .join("\n");
      await navigator.clipboard.writeText(
        [item.question, lines, diagrams].filter(Boolean).join("\n\n"),
      );
      copy.textContent = "Copied ✓";
    } catch {
      copy.textContent = "Select the text to copy";
    }
  });
}
function showResult(v, scroll = false) {
  const out = v.q(".output");
  out.replaceChildren();
  const item = v.s.last;
  if (!item) return;
  card(v, out, item, v.s.saved.has(item.id));
  if (scroll) out.scrollIntoView({ block: "start" });
}
function predictor(v) {
  const { s, q, root } = v;
  root.insertAdjacentHTML(
    "beforeend",
    `
    <div class="sheet">
      <div class="row"><span class="eyebrow">✦ NOTESMATE AI</span><span class="quota" hidden></span></div>
      <h2>AI Questions Predictor</h2>
      <p class="hint">One exam practice question per generation. All three fields are required.</p>
      <form><fieldset>
        <div class="inputs">
          <label>Subject<input name="subject" maxlength="180" placeholder="Cell Biology" required></label>
          <label>Unit<input name="unit" maxlength="200" placeholder="Unit 2" required></label>
        </div>
        <label>Topic<input name="topic" maxlength="120" placeholder="Mitochondria" required></label>
        <div role="radiogroup" aria-label="Marks"><b>Marks</b>
          <div class="choices marks">
            ${[2, 5, 10].map((n) => '<label><input type="radio" name="marks" value="' + n + '" ' + (n === 5 ? "checked" : "") + "><span>" + n + "</span></label>").join("")}
          </div>
        </div>
        <div role="radiogroup" aria-label="Format"><b>Generate</b>
          <div class="choices">
            <label><input type="radio" name="mode" value="question" checked><span>Question only</span></label>
            <label><input type="radio" name="mode" value="answer"><span class="answerLabel">Question with answer</span></label>
          </div>
        </div>
        <button class="generate" type="submit">Generate question</button>
      </fieldset></form>
      <p class="error" role="alert"></p>
      <button class="secondary refresh" type="button" hidden>Refresh daily balance</button>
      <p class="hint">Resets at 5:30 AM IST · AI suggestions may contain errors. Check your syllabus.</p>
    </div>
    <section class="output" aria-live="polite"></section>`,
  );
  const form = q("form");
  if (s.draft)
    for (const [k, val] of Object.entries(s.draft))
      form.elements.namedItem(k).value = val;
  form.oninput = () => {
    if (!s.busy) s.draft = Object.fromEntries(new FormData(form));
  };
  q(".refresh").onclick = () => refresh(s);
  form.onsubmit = async (e) => {
    e.preventDefault();
    if (!active(v) || s.busy || q(".generate").disabled) return;
    const data = Object.fromEntries(new FormData(form));
    for (const k of ["subject", "unit", "topic"]) {
      data[k] = data[k].trim();
      if (!data[k]) {
        s.warning = "Please enter " + k + ".";
        paint(v);
        form.elements.namedItem(k).focus();
        return;
      }
    }
    s.draft = data;
    s.version++;
    s.busy = true;
    s.warning = "";
    paint(v);
    try {
      const result = await request(s, { action: "generate", ...data });
      if (!result.item?.question)
        throw Error("Update the Render backend and retry.");
      s.last = result.item;
      apply(s, result.usage);
      if (view?.s === s && !view.library) showResult(view, true);
    } catch (e) {
      s.warning = e.message;
    } finally {
      s.busy = false;
      if (view?.s === s) paint(view);
    }
  };
  paint(v);
  showResult(v);
  if (s.warning || (s.usage && Date.now() - s.checkedAt > 60000)) refresh(s);
  let previous = -1;
  v.clock = setInterval(() => {
    const left = Math.max(0, Math.ceil((s.until - Date.now()) / 1000));
    if (previous !== left) {
      previous = left;
      paint(v);
    }
    if (s.usage && Date.now() >= s.usage.resetAt && !s.busy) {
      s.usage = null;
      paint(v);
      refresh(s);
    }
  }, 1000);
}
async function library(v) {
  const { s, root } = v;
  element("div", root, "NOTESMATE AI", "eyebrow");
  element("h2", root, "Bookmarks");
  const note = element("p", root, "", "hint libraryStatus");
  note.role = "status";
  const list = element("section", root, null, "output");
  let after = "";
  const more = button(root, "Load more", load);
  async function load() {
    more.disabled = true;
    more.textContent = "Opening bookmarks…";
    try {
      const res = await request(s, { action: "list", after });
      if (!active(v)) return;
      for (const item of res.items) {
        after = item.id;
        s.saved.add(item.id);
        card(v, list, item, true);
      }
      note.textContent = list.childElementCount
        ? ""
        : "Tap Bookmark on a generated question to save it here.";
      more.hidden = !res.more;
      more.textContent = "Load more";
    } catch (e) {
      note.textContent = e.message;
      more.textContent = "Retry";
    } finally {
      more.disabled = false;
    }
  }
  await load();
}
async function open(libraryMode) {
  close();
  const key = sequence;
  if (libraryMode) {
    if (byId("workspace")?.classList.contains("sp-sidebar-open"))
      byId("spCloseMenu")?.click();
    nav?.querySelector('[data-section="all"]')?.click();
  }
  await auth.authStateReady();
  if (key !== sequence) return;
  if (!valid(session)) {
    window.alert("Please sign in again.");
    return;
  }
  const hero = byId("spOverviewHero"),
    ws = byId("workspace");
  if (!hero || hero.hidden || ws?.hidden || !ws) return;
  const root = document.createElement("section");
  root.id = "nmPredict";
  root.setAttribute(
    "aria-label",
    libraryMode ? "Bookmarks" : "Question predictor",
  );
  hero.append(root);
  ws.classList.add("npOpen");
  if (libraryMode) {
    ws.classList.add("npLibraryOpen");
    byId("npLibrary")?.setAttribute("aria-current", "page");
  }
  const v = (view = {
    root,
    s: session,
    library: libraryMode,
    q: (sel) => root.querySelector(sel),
  });
  const top = element("div", root, null, "row tools");
  const back = button(top, "← NotesMate AI", () => {
    close();
    nav?.querySelector('[data-section="all"]')?.focus();
  });
  button(top, libraryMode ? "Predictor" : "Bookmarks", () =>
    open(!libraryMode),
  );
  v.watch = new MutationObserver(() => {
    if (hero.hidden || ws.hidden || !root.isConnected) close();
  });
  for (const el of [ws, hero])
    v.watch.observe(el, { childList: true, attributeFilter: ["hidden"] });
  if (libraryMode) library(v);
  else predictor(v);
  back.focus({ preventScroll: true });
  root.scrollIntoView({ block: "start" });
}
document.addEventListener(
  "click",
  (e) => {
    if (e.target.closest("#openAIPredictor,#npLibrary")) {
      e.preventDefault();
      e.stopImmediatePropagation();
      open(!!e.target.closest("#npLibrary"));
    } else if (view && e.target.closest("[data-section]")) close();
  },
  true,
);
document.addEventListener("keydown", (e) => {
  if (
    e.key === "Escape" &&
    view &&
    !document.querySelector("dialog[open]") &&
    !byId("workspace").classList.contains("sp-sidebar-open")
  )
    close();
});
