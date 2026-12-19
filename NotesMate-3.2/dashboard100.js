import { auth, appCheck, onAuthStateChanged } from "./firebase-config.js";
import { api } from "./bank-ui.js?v=43-recovery1";
const $ = (id) => document.getElementById(id),
  hero = $("spOverviewHero"),
  tasks = $("spDailyTasks");
const escape = (x) =>
  String(x ?? "").replace(
    /[&<>"']/g,
    (c) =>
      ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[
        c
      ],
  );
const date = (t = Date.now()) =>
  new Date(t + 19800000).toISOString().slice(0, 10);
const dayMS = 86400000,
  pad = (n) => String(n).padStart(2, "0"),
  clock = (m) => pad(Math.floor(m / 60)) + ":" + pad(m % 60);
const duration = (s) =>
  Math.floor(s / 3600) + "h " + Math.floor((s % 3600) / 60) + "m";
const cash = (v) =>
  "₹" + (v / 100).toLocaleString("en-IN", { maximumFractionDigits: 2 });
const pct = (a, b) => (b ? Math.min(100, Math.round((100 * a) / b)) : 0);
const btn = (a, t, c = "") =>
  `<button type="button" class="${c}" data-do="${a}">${t}</button>`;
const icons = {
  time: "M12 7v5l4 2 M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0",
  tasks: "M4 6l2 2 4-5M13 6h8M4 16l2 2 4-5M13 16h8",
  mcq: "M4 3h16v18H4zM8 8h8M8 12h4M8 16h6",
  fire: "M12 2Q13 8 7 10L6 7Q-2 21 12 22Q29 20 12 2ZM12 13Q6 21 13 21Q18 20 12 13Z",
  exam: "M3 5h18v16H3zM3 10h18M8 3v4M16 3v4M8 15h3",
  ai: "M10 3Q11 12 19 12Q11 13 10 21Q9 13 2 12Q9 11 10 3ZM19 2v6M16 5h6",
  graph: "M4 4v16h17M8 15v-4M13 15V6M18 15V9",
  wallet: "M3 7h18v13H3V6l14-4v5M21 11h-6v5h6",
  award:
    "M6 3h12v6a6 6 0 0 1-12 0ZM6 5H2q0 6 5 6M18 5h4q0 6-5 6M12 15v6M8 21h8",
};
const svg = (k) =>
  `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${icons[k]}"/></svg>`;
const blocks = [
  "guide",
  "stats",
  "exam",
  "plan",
  "focus",
  "analytics",
  "wallet",
  "badges",
];
for (const k of blocks) {
  const el = document.createElement("article");
  el.className = "n10";
  el.id = "v" + k;
  hero.append(el);
}
const dlg = document.createElement("dialog");
dlg.className = "n10";
dlg.id = "vDialog";
$("workspace").append(dlg);
const toast = document.createElement("div");
toast.id = "vToast";
toast.setAttribute("role", "status");
document.body.append(toast);
let toastID,
  session,
  info = {},
  data = {},
  expanded = false,
  hideMoney = true,
  chosen = "",
  selectedDay = null,
  graph = "focus",
  loaded = false,
  error = "",
  generation = false;
const notify = (s) => {
  toast.textContent = s;
  clearTimeout(toastID);
  toastID = setTimeout(() => (toast.textContent = ""), 4500);
};
const head = (k, t, right = "") =>
  `<header><h3>${svg(k)}${t}</h3>${right}</header>`;
function modal(title, content, save, label = "Save") {
  dlg.innerHTML = `<form><header><h3 id="vTitle">${escape(title)}</h3>${btn("close", "×", "x")}</header>${content}<p role="alert"></p>${save ? `<button class="prime">${label}</button>` : ""}</form>`;
  dlg.setAttribute("aria-labelledby", "vTitle");
  const f = dlg.querySelector("form");
  f.onsubmit = async (e) => {
    e.preventDefault();
    if (!save || f.dataset.busy) return;
    f.dataset.busy = "1";
    const b = f.querySelector("[type=submit],button:not([type])");
    b.disabled = true;
    b.textContent = "Saving…";
    try {
      await save(Object.fromEntries(new FormData(f)));
      if (f.isConnected) dlg.close();
    } catch (err) {
      if (f.isConnected)
        f.querySelector("[role=alert]").textContent = err.message;
    } finally {
      delete f.dataset.busy;
      b.disabled = false;
      b.textContent = label;
    }
  };
  if (!dlg.open) dlg.showModal();
}
const field = (name, title, type = "text", value = "", attrs = "") =>
  `<label>${title}<input required type="${type}" name="${name}" value="${escape(value)}" ${attrs}></label>`;
const bar = (n) => `<div class="vbar"><i style="width:${n}%"></i></div>`;
function apply(res) {
  if ((res.data.rev || 0) < (data.rev || 0)) return;
  info = res;
  data = res.data;
  loaded = true;
  error = "";
  paint();
}
async function request(action, body = {}) {
  const s = session;
  if (!s || s.user !== auth.currentUser) throw Error("Sign in again.");
  const res = await s.send(action, body);
  if (session !== s || auth.currentUser !== s.user)
    throw Error("Account changed.");
  apply(res);
}
const save = (kind, b = {}) => request("dashSave", { kind, ...b });
async function read() {
  const s = session;
  if (!s || s.busy) return;
  s.busy = true;
  try {
    await request("dashRead");
    await flush();
  } catch (e) {
    if (s === session) {
      error = e.message;
      paint();
    }
  } finally {
    s.busy = false;
  }
}
const rows = () => [...$("spTaskList").querySelectorAll(".sp-task-item")];
const viewMore = document.createElement("button");
viewMore.type = "button";
viewMore.id = "vMore";
viewMore.dataset.do = "more";
tasks.append(viewMore);
function taskUI() {
  const items = rows();
  items.forEach((row, i) => {
    row.classList.toggle("vExtra", i >= 4 && !expanded);
    const id = row.dataset.taskId;
    if (!id) return;
    let select = row.querySelector(".vPriority");
    if (!select) {
      select = document.createElement("select");
      select.className = "vPriority";
      select.setAttribute("aria-label", "Task priority");
      select.innerHTML =
        "<option>High</option><option>Medium</option><option>Low</option>";
      select.onchange = async () => {
        select.disabled = true;
        try {
          await save("priority", { id, value: select.value });
        } catch (e) {
          notify(e.message);
          taskUI();
        } finally {
          select.disabled = false;
        }
      };
      (row.querySelector(".sp-task-copy") || row).append(select);
    }
    select.value = data.priorities?.[id] || "Medium";
    select.dataset.level = select.value;
  });
  viewMore.hidden = items.length <= 4;
  viewMore.textContent = expanded
    ? "Show less"
    : "View all (" + items.length + ")";
}
new MutationObserver(() => {
  taskUI();
  overview();
  if (session) analytics();
}).observe($("spTaskList"), {
  childList: true,
  subtree: true,
  attributes: true,
  attributeFilter: ["class"],
});
let counted = false;
function overview() {
  const items = rows(),
    done = items.filter((x) => x.classList.contains("is-completed")).length;
  const day = date(),
    minutes = data.focus?.[day] || 0,
    attempts = info.days?.[day]?.attempts || 0;
  const steps = [
    ["task", "Add a task", items.length],
    ["exam", "Set an exam", data.hasExam],
    ["start", "Try focus", data.total || timer.end],
  ];
  if (info.allowed)
    steps.push(["generate", "Plan your week", data.plans?.length]);
  const count = steps.filter((x) => x[2]).length;
  const g = $("vguide");
  g.hidden = false;
  if (error) g.innerHTML = `<p>${escape(error)} ${btn("retry", "Retry")}</p>`;
  else if (!loaded) g.innerHTML = "<p>Syncing your dashboard…</p>";
  else if (!data.dismissed && count < steps.length)
    g.innerHTML =
      head("ai", "Make this space yours", btn("dismiss", "Skip")) +
      bar(pct(count, steps.length)) +
      `<div class="vrow"><small>${count}/${steps.length} complete</small>${steps.map(([a, t, y]) => (y ? "<small>✓ " + t + "</small>" : btn(a, t))).join("")}</div>`;
  else g.hidden = true;
  $("vstats").innerHTML = [
    ["time", "Study time", duration(minutes), pct(minutes, 7200), "2h target"],
    [
      "tasks",
      "Tasks",
      done + "/" + items.length,
      pct(done, items.length),
      "Planner",
    ],
    ["mcq", "MCQs today", attempts, pct(attempts, 25), "25 to unlock"],
    [
      "fire",
      "Day streak",
      info.streak || 0,
      pct(info.streak || 0, 100),
      "Best " + (info.best || 0),
    ],
  ]
    .map(
      ([k, t, v, n, h]) =>
        `<div title="${h}">${svg(k)} ${t}<strong>${loaded || k === "tasks" ? v : "—"}</strong>${bar(n)}</div>`,
    )
    .join("");
  if (
    loaded &&
    !counted &&
    !matchMedia("(prefers-reduced-motion: reduce)").matches
  ) {
    counted = true;
    const start = performance.now();
    for (const el of $("vstats").querySelectorAll("strong")) {
      const target = el.textContent;
      const frame = (t) => {
        if (!el.isConnected) return;
        const n = Math.max(0, Math.min(1, (t - start) / 450));
        el.textContent =
          n === 1
            ? target
            : target.replace(/[0-9]+/g, (v) =>
                Math.round(v * (1 - (1 - n) ** 3)),
              );
        if (n < 1) requestAnimationFrame(frame);
      };
      requestAnimationFrame(frame);
    }
  }
}
function exams() {
  const all = [...(data.exams || [])].sort((a, b) => a.at - b.at);
  const e = all.find((x) => x.at > Date.now());
  $("vexam").innerHTML =
    head("exam", "Exam countdown", btn("exam", "+ Exam")) +
    (e
      ? `<div class="vring" id="vCount"><div><strong></strong><small>days left</small></div></div><h4>${escape(e.name)}</h4><p>${new Date(e.at).toLocaleString("en-IN", { dateStyle: "medium", timeStyle: "short" })}</p><b id="vSeconds"></b>`
      : "<h4>Your next milestone</h4><p>Add your exam date to start a live countdown.</p>") +
    (all.length ? btn("exams", "All exams · " + all.length) : "");
  if (e) countdown(e);
}
function countdown(
  e = (data.exams || [])
    .filter((x) => x.at > Date.now())
    .sort((a, b) => a.at - b.at)[0],
) {
  const ring = $("vCount");
  if (!ring) return;
  if (!e || (ring.dataset.id && ring.dataset.id !== e.id)) return exams();
  ring.dataset.id = e.id;
  const left = Math.max(0, Math.ceil((e.at - Date.now()) / 1000));
  ring.style.setProperty("--fill", pct(1000 * left, e.at - e.created) + "%");
  ring.style.setProperty(
    "--tone",
    left < 86400 ? "#ff707c" : left < 604800 ? "#ffad57" : "#ffd070",
  );
  ring.querySelector("strong").textContent = Math.floor(left / 86400);
  $("vSeconds").textContent = [
    Math.floor((left % 86400) / 3600),
    Math.floor((left % 3600) / 60),
    left % 60,
  ]
    .map(pad)
    .join(" : ");
}
function listExams() {
  modal(
    "Your exams",
    (data.exams || [])
      .map(
        (x) =>
          `<div class="vrow"><span>${escape(x.name)} · ${new Date(x.at).toLocaleString()}</span>${btn("delExam:" + x.id, "Remove")}</div>`,
      )
      .join("") || "No exams saved.",
  );
}
const plans = () => data.plans || [];
const current = () => plans().find((p) => p.id === chosen) || plans()[0];
function schedule() {
  const p = current(),
    today = date();
  let content =
    head(
      "ai",
      "AI timetable",
      btn(
        "generate",
        generation ? "Planning…" : info.allowed ? "+ Generate" : "Pro · Ultra",
        "prime",
      ),
    ) +
    `<p>${info.allowed ? info.left + " of 4 generations left this month · IST" : "Generate a personalised week with Pro or Ultra."}</p>`;
  if (p) {
    const offset = Math.floor(
        (Date.parse(today) - Date.parse(p.first)) / dayMS,
      ),
      d = selectedDay ?? (offset >= 0 && offset < 7 ? offset : 0);
    const now = new Date(Date.now() + 19800000),
      mins = now.getUTCHours() * 60 + now.getUTCMinutes();
    content += `<div class="vrow"><h4>${escape(p.goal)}</h4>${btn("library", "Saved · " + plans().length)}</div><div class="vweek">`;
    for (let i = 0; i < 7; i++) {
      const dt = new Date(Date.parse(p.first) + i * dayMS);
      content += btn(
        "day:" + i,
        (i === offset
          ? "Today"
          : dt.toLocaleString("en", { weekday: "short", timeZone: "UTC" })) +
          "<br>" +
          dt.getUTCDate(),
        i === d ? "prime" : "",
      );
    }
    content += "</div>";
    p.slots.forEach((x, i) => {
      if (x.day !== d) return;
      const live = d === offset && mins >= x.start && mins < x.end;
      content += `<div class="vslot ${live ? "live" : ""}"><small>${clock(x.start)}<br>${clock(x.end)}</small><div><b>${escape(x.subject)}</b><p>${live ? "Now · " : ""}${escape(x.activity)}</p></div>${btn("edit:" + i, "Edit")}</div>`;
    });
  } else
    content +=
      "<h4>Design your study week</h4><p>Choose your subjects, daily study window and the goal you want to work towards.</p>";
  $("vplan").innerHTML = content;
}
const minute = (t) => Number(t.slice(0, 2)) * 60 + Number(t.slice(3));
const times = (a, b) =>
  `<div class="vpair">${field("from", "Start · IST", "time", a)}${field("to", "End · IST", "time", b)}</div>`;
function makePlan() {
  if (!loaded) return read();
  if (!info.allowed)
    return modal(
      "AI timetable",
      "<p>Available with an active Pro or Ultra plan. Four saved schedules per calendar month.</p>" +
        btn("upgrade", "Compare plans", "prime"),
    );
  if (generation || !info.left)
    return notify(
      generation
        ? "Your week is being prepared."
        : "All four generations used. Resets on the 1st, IST.",
    );
  const id = crypto.randomUUID();
  modal(
    "Plan the next 7 days",
    field(
      "subjects",
      "Subjects, separated by commas",
      "text",
      "",
      'maxlength="400" placeholder="Biochemistry, Genetics"',
    ) +
      field(
        "goal",
        "Study goal",
        "text",
        "",
        'maxlength="160" placeholder="Prepare for mid-semester exams"',
      ) +
      times("17:00", "19:00") +
      "<p>Only subjects, your goal and study window go to OpenAI. Save up to 4 new plans each month. Older weeks move to your read-only archive after 24 plans.</p>",
    async (b) => {
      const subjects = b.subjects
        .split(",")
        .map((x) => x.trim())
        .filter(Boolean);
      if (
        !subjects.length ||
        subjects.length > 8 ||
        subjects.some((x) => x.length > 50)
      )
        throw Error("Enter 1–8 subjects, up to 50 characters each.");
      const s = session;
      generation = true;
      schedule();
      try {
        await request("dashPlan", {
          id,
          subjects,
          goal: b.goal,
          start: minute(b.from),
          end: minute(b.to),
        });
        chosen = id;
        selectedDay = null;
        notify("Your week is saved.");
      } finally {
        if (s === session) {
          generation = false;
          schedule();
        }
      }
    },
    "Generate & save",
  );
}
let timer = {},
  audio,
  flushing = false,
  lastDay = date(),
  lastMinute = 0;
const defaults = () => ({
  mode: "Focus",
  seconds: 1500,
  left: 1500,
  sound: "Off",
  queue: [],
});
const store = () => {
  try {
    localStorage.setItem("nm10:" + session.user.uid, JSON.stringify(timer));
  } catch {
    notify("Browser storage unavailable. Keep this tab open.");
  }
};
async function flush() {
  if (flushing || !session) return;
  const s = session;
  flushing = true;
  try {
    while (timer.queue.length && s === session) {
      const item = timer.queue[0];
      if (item.finished > Date.now() - 7 * dayMS) await save("focus", item);
      if (s !== session) return;
      timer.queue.shift();
      store();
    }
  } finally {
    if (s === session) flushing = false;
  }
}
function sound() {
  audio?.close();
  audio = null;
  if (timer.sound === "Off" || !timer.end) return;
  try {
    const a = (audio = new AudioContext()),
      src = a.createBufferSource(),
      filter = a.createBiquadFilter(),
      vol = a.createGain();
    const buffer = a.createBuffer(1, a.sampleRate * 4, a.sampleRate),
      arr = buffer.getChannelData(0);
    for (let i = 0; i < arr.length; i++) arr[i] = Math.random() * 2 - 1;
    src.buffer = buffer;
    src.loop = true;
    filter.type = "lowpass";
    filter.frequency.value = { Rain: 5200, Forest: 950, Ambient: 350 }[
      timer.sound
    ];
    vol.gain.value = 0.055;
    src.connect(filter).connect(vol).connect(a.destination);
    src.start();
    if (timer.sound === "Forest" || timer.sound === "Ambient") {
      const wave = a.createOscillator(),
        depth = a.createGain();
      wave.frequency.value = 0.17;
      depth.gain.value = 0.024;
      wave.connect(depth).connect(vol.gain);
      wave.start();
    }
  } catch {
    notify("Sound unavailable on this device.");
  }
}
function timerCard() {
  $("vfocus").innerHTML =
    head(
      "time",
      "Study timer",
      btn(
        "full",
        document.fullscreenElement || $("vfocus").classList.contains("vBig")
          ? "Exit"
          : "Expand",
      ),
    ) +
    `<div class="vrow">${["Focus", "Short break", "Long break"].map((m, i) => btn("mode:" + i, m, timer.mode === m ? "prime" : "")).join("")}</div><div class="vring" id="vClock"><div><strong></strong><small>${timer.mode}</small></div></div>
 <div class="vrow">${btn("start", timer.end ? "Pause" : timer.left === timer.seconds ? "Start" : "Resume", "prime")}${btn("reset", "Reset")}${btn("custom", "Custom")}</div>
 <div class="vrow"><small>${duration(data.focus?.[date()] || 0)} today</small><label>Sound <select id="vSound">${["Off", "Rain", "Forest", "Ambient"].map((x) => `<option ${x === timer.sound ? "selected" : ""}>${x}</option>`).join("")}</select></label></div>`;
  $("vSound").onchange = (e) => {
    timer.sound = e.target.value;
    store();
    sound();
  };
  tickTimer();
}
function tickTimer() {
  const ring = $("vClock");
  if (!ring || !session) return;
  if (timer.end)
    timer.left = Math.max(0, Math.ceil((timer.end - Date.now()) / 1000));
  if (timer.end && !timer.left) {
    if (timer.mode === "Focus")
      timer.queue.push({
        id: timer.id,
        seconds: timer.seconds,
        finished: timer.end,
      });
    notify(
      timer.mode === "Focus"
        ? "Focus complete. Take a break."
        : "Break over. Ready for another session?",
    );
    timer.end = 0;
    timer.left = timer.seconds;
    store();
    sound();
    timerCard();
    flush().catch(() =>
      notify("Focus time pending sync. Reconnect and retry."),
    );
    return;
  }
  ring.querySelector("strong").textContent =
    pad(Math.floor(timer.left / 60)) + ":" + pad(timer.left % 60);
  ring.style.setProperty("--fill", pct(timer.left, timer.seconds) + "%");
}
function mode(name, mins) {
  if (
    (timer.end || timer.left !== timer.seconds) &&
    !confirm("Reset the current session? Only finished focus sessions count.")
  )
    return;
  Object.assign(timer, {
    mode: name,
    seconds: mins * 60,
    left: mins * 60,
    end: 0,
  });
  sound();
  store();
  timerCard();
}
function wallet() {
  const entries = (data.entries || []).filter(
    (e) => e.month === date().slice(0, 7),
  );
  const income = entries
    .filter((e) => e.category === "Income")
    .reduce((a, b) => a + b.amount, 0);
  const spent = entries.reduce((a, b) => a + b.amount, 0) - income;
  const budget = (data.budget || 0) + income,
    left = budget - spent,
    goal = data.goal || 0;
  const day = new Date(date()),
    remain =
      new Date(
        Date.UTC(day.getUTCFullYear(), day.getUTCMonth() + 1, 0),
      ).getUTCDate() -
      day.getUTCDate() +
      1;
  const val = (n) => (hideMoney ? "••••" : cash(n));
  $("vwallet").innerHTML =
    head("wallet", "Student Wallet", btn("hide", hideMoney ? "Show" : "Hide")) +
    `<section class="vcredit"><small>AVAILABLE · ${date().slice(0, 7)}</small><strong>${val(left)}</strong><span>Safe per day · ${val(Math.max(0, Math.floor((left - goal) / remain)))}</span>${bar(hideMoney ? 0 : pct(spent, budget))}<small>Spent ${val(spent)} of ${val(budget)} · Save ${val(goal)}</small></section>
 ${!hideMoney && budget && left - goal < budget * 0.1 ? "<p>Low balance after your savings goal.</p>" : ""}
 <div class="vrow">${btn("entry", "+ Transaction", "prime")}${btn("budget", "Budget")}${btn("history", "History")}</div>`;
}
function history() {
  const entries = data.entries || [],
    sum = {};
  for (const e of entries)
    if (e.month === date().slice(0, 7) && e.category !== "Income")
      sum[e.category] = (sum[e.category] || 0) + e.amount;
  const total = Object.values(sum).reduce((a, b) => a + b, 0);
  modal(
    "Wallet history",
    "<h4>Expenses this month</h4>" +
      Object.entries(sum)
        .map(([k, v]) => `<p>${k} · ${cash(v)}</p>${bar(pct(v, total))}`)
        .join("") +
      "<h4>All transactions</h4>" +
      (entries
        .map(
          (e) =>
            `<div class="vrow"><div>${escape(e.label)}<p>${date(e.at)} · ${e.category}</p></div><b>${e.category === "Income" ? "+" : "−"}${cash(e.amount)}</b>${btn("delEntry:" + e.id, "Delete")}</div>`,
        )
        .join("") || "<p>No entries yet.</p>"),
  );
}
function analytics() {
  const start =
    Date.parse(date()) - ((new Date(date()).getUTCDay() + 6) % 7) * dayMS;
  function week(offset) {
    return Array.from({ length: 7 }, (_, i) => {
      const key = new Date(start + (i + offset) * dayMS)
        .toISOString()
        .slice(0, 10);
      return {
        key,
        focus: data.focus?.[key] || 0,
        mcq: info.days?.[key]?.attempts || 0,
        correct: info.days?.[key]?.correct,
      };
    });
  }
  const now = week(0),
    prev = week(-7),
    sum = (w, k) => w.reduce((s, x) => s + (x[k] || 0), 0);
  const total = sum(now, graph),
    old = sum(prev, graph),
    peak = Math.max(1, ...now.map((x) => x[graph]));
  const display = (n) => (graph === "focus" ? duration(n) : n + " MCQs");
  const names = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];
  const known = now.filter((x) => Number.isInteger(x.correct));
  const best = now.findIndex((x) => x[graph] === peak);
  const items = rows(),
    completed = items.filter((x) =>
      x.classList.contains("is-completed"),
    ).length;
  $("vanalytics").innerHTML =
    head(
      "graph",
      "Weekly insights",
      btn("graph", graph === "focus" ? "MCQs" : "Focus"),
    ) +
    `<strong>${display(total)}</strong><p>${old ? Math.round(((total - old) * 100) / old) + "% vs last week" : "Last week · " + display(old)} · Best day ${names[best] || "—"}</p>
 <div class="vchart">${now.map((x, i) => `<button type="button" data-do="bar:${x.key}" aria-label="${x.key} ${display(x[graph])}" title="${display(x[graph])}"><i style="height:${x[graph] ? pct(x[graph], peak) : 0}%"></i>${names[i]}</button>`).join("")}</div>
 <p id="vDetail">${sum(known, "mcq") ? pct(sum(known, "correct"), sum(known, "mcq")) + "% MCQ accuracy" : "No scored MCQs yet"} · ${pct(completed, items.length)}% planner complete</p>`;
  const achievements = [
    ["time", "New Learner", "1 focus session", data.total > 0],
    ["fire", "Rising Star", "7-day streak", info.best >= 7],
    ["tasks", "Focus Master", "25 focus hours", data.total >= 90000],
    ["mcq", "Knowledge Hunter", "25 attempts in one IST day", info.hunter],
    ["award", "NotesMate Legend", "100-day streak", info.best >= 100],
  ];
  $("vbadges").innerHTML =
    head(
      "award",
      "Achievements",
      "<small>" +
        achievements.filter((a) => a[3]).length +
        "/5 unlocked</small>",
    ) +
    "<div>" +
    achievements
      .map(
        ([k, t, h, on]) =>
          `<section class="${on ? "earned" : ""}">${svg(k)}<b>${t}</b><small>${on ? "Unlocked · " : "Locked · "}${h}</small></section>`,
      )
      .join("") +
    "</div>";
}
function paint() {
  taskUI();
  overview();
  exams();
  schedule();
  wallet();
  analytics();
  timerCard();
}
function editSlot(i) {
  const p = current(),
    x = p.slots[i];
  modal(
    "Edit session",
    field("subject", "Subject", "text", x.subject, 'maxlength="50"') +
      field("activity", "Activity", "text", x.activity, 'maxlength="90"') +
      times(clock(x.start), clock(x.end)),
    (b) =>
      save("edit", {
        id: p.id,
        index: i,
        subject: b.subject,
        activity: b.activity,
        start: minute(b.from),
        end: minute(b.to),
      }),
  );
}
async function act(key) {
  const [a, id] = key.split(":");
  switch (a) {
    case "close":
      dlg.close();
      break;
    case "more":
      expanded = !expanded;
      taskUI();
      break;
    case "retry":
      await read();
      break;
    case "task":
      $("spAddTaskBtn").click();
      break;
    case "dismiss":
      await save("dismiss");
      break;
    case "upgrade":
      dlg.close();
      $("nmMember")?.click();
      break;
    case "exam":
      modal(
        "Add exam",
        field("name", "Exam name", "text", "", 'maxlength="80"') +
          field("at", "Date and time · device local", "datetime-local"),
        (b) => save("exam", { name: b.name, at: new Date(b.at).getTime() }),
      );
      break;
    case "exams":
      listExams();
      break;
    case "delExam":
      if (confirm("Remove exam?")) {
        await save("removeExam", { id });
        listExams();
      }
      break;
    case "generate":
      return makePlan();
    case "library":
      modal(
        "Saved timetables",
        plans()
          .map((x) => btn("open:" + x.id, escape(x.first + " · " + x.goal)))
          .join("") +
          (plans().length >= 24 ? btn("archive", "Earlier weeks") : ""),
      );
      break;
    case "archive": {
      const s = session;
      const r = await s.send("dashArchive", id ? { before: Number(id) } : {});
      if (s !== session || !dlg.open) return;
      modal(
        "Earlier weeks",
        r.items
          .map(
            (x) =>
              "<details><summary>" +
              escape(x.first + " · " + x.goal) +
              "</summary>" +
              x.slots
                .map(
                  (slot) =>
                    "<p>Day " +
                    (slot.day + 1) +
                    " · " +
                    clock(slot.start) +
                    "–" +
                    clock(slot.end) +
                    " · " +
                    escape(slot.subject + " · " + slot.activity) +
                    "</p>",
                )
                .join("") +
              "</details>",
          )
          .join("") +
          (r.items.length === 10
            ? btn("archive:" + r.items[9].archivedAt, "Earlier weeks")
            : "<p>End of archive</p>"),
      );
      break;
    }
    case "open":
      chosen = id;
      selectedDay = null;
      dlg.close();
      schedule();
      break;
    case "day":
      selectedDay = +id;
      schedule();
      break;
    case "edit":
      editSlot(+id);
      break;
    case "graph":
      graph = graph === "focus" ? "mcq" : "focus";
      analytics();
      break;
    case "bar":
      $("vDetail").textContent =
        id +
        " · " +
        duration(data.focus?.[id] || 0) +
        " · " +
        (info.days?.[id]?.attempts || 0) +
        " attempts";
      break;
    case "start":
      if (timer.end) {
        tickTimer();
        timer.end = 0;
      } else {
        if (timer.left === timer.seconds) timer.id = crypto.randomUUID();
        timer.end = Date.now() + timer.left * 1000;
      }
      sound();
      store();
      timerCard();
      overview();
      break;
    case "mode":
      mode(["Focus", "Short break", "Long break"][+id], [25, 5, 15][+id]);
      break;
    case "custom":
      if (document.fullscreenElement) await document.exitFullscreen();
      modal(
        "Custom focus",
        field("mins", "Minutes · 1 to 180", "number", 25, 'min="1" max="180"'),
        (b) => mode("Focus", +b.mins),
        "Set timer",
      );
      break;
    case "reset":
      mode(timer.mode, timer.seconds / 60);
      break;
    case "full":
      if (document.fullscreenElement) await document.exitFullscreen();
      else if (document.fullscreenEnabled && $("vfocus").requestFullscreen)
        await $("vfocus").requestFullscreen();
      else $("vfocus").classList.toggle("vBig");
      timerCard();
      break;
    case "hide":
      hideMoney = !hideMoney;
      wallet();
      break;
    case "budget":
      modal(
        "Monthly budget",
        "<p>Opening allowance plus income, minus expenses. The savings goal is reserved before calculating your daily limit. Settings repeat monthly.</p>" +
          field(
            "budget",
            "Monthly allowance ₹",
            "number",
            (data.budget || 0) / 100,
            'min="0" step=".01"',
          ) +
          field(
            "goal",
            "Savings target ₹",
            "number",
            (data.goal || 0) / 100,
            'min="0" step=".01"',
          ),
        (b) =>
          save("budget", {
            budget: Math.round(b.budget * 100),
            goal: Math.round(b.goal * 100),
          }),
      );
      break;
    case "entry": {
      const uid = crypto.randomUUID();
      modal(
        "New transaction",
        '<label>Type<select name="category">' +
          ["Food", "Travel", "Study", "Rent", "Other", "Income"]
            .map((k) => "<option>" + k + "</option>")
            .join("") +
          "</select></label>" +
          field("label", "Description", "text", "", 'maxlength="48"') +
          field("amount", "Amount ₹", "number", "", 'min=".01" step=".01"'),
        (b) =>
          save("entry", { ...b, id: uid, amount: Math.round(b.amount * 100) }),
      );
      break;
    }
    case "history":
      history();
      break;
    case "delEntry":
      if (confirm("Delete transaction?")) {
        await save("removeEntry", { id });
        history();
      }
      break;
  }
}
for (const host of [hero, dlg])
  host.addEventListener("click", (e) => {
    const key = e.target.closest("[data-do]")?.dataset.do;
    if (key && session) act(key).catch((e) => notify(e.message));
  });
onAuthStateChanged(auth, (user) => {
  dlg.close();
  dlg.replaceChildren();
  counted = false;
  audio?.close();
  audio = null;
  $("vfocus").classList.remove("vBig");
  if (document.fullscreenElement === $("vfocus"))
    document.exitFullscreen().catch(() => {});
  toast.textContent = "";
  session = null;
  data = {};
  info = {};
  timer = defaults();
  chosen = "";
  selectedDay = null;
  hideMoney = true;
  expanded = loaded = flushing = generation = false;
  error = "";
  for (const k of blocks) $("v" + k).replaceChildren();
  if (!user) return;
  session = { user, send: api({ auth, appCheck }) };
  try {
    Object.assign(
      timer,
      JSON.parse(localStorage.getItem("nm10:" + user.uid) || "{}"),
    );
  } catch {}
  if (
    !["Focus", "Short break", "Long break"].includes(timer.mode) ||
    !Array.isArray(timer.queue)
  )
    timer = defaults();
  paint();
  read();
});
setInterval(() => {
  if (!session) return;
  tickTimer();
  countdown();
  const minuteNow = Math.floor(Date.now() / 60000);
  if (minuteNow !== lastMinute) {
    lastMinute = minuteNow;
    schedule();
  }
  if (date() !== lastDay) {
    lastDay = date();
    paint();
    read();
  }
}, 1000);
window.addEventListener("online", read);
document.addEventListener("visibilitychange", () => {
  if (!document.hidden) read();
});
window.addEventListener("nm:route", (e) => {
  if (e.detail === "all") read();
});
document.addEventListener("fullscreenchange", () => {
  if (session) timerCard();
});
