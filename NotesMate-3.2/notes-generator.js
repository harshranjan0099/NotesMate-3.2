import {
  equations,
  loading
} from "./study.js?v=64";
// Measure only runs containing math. Normal paragraphs use the CSS line grid.
function ruleNotes(content) {
  const blocks = [];
  for (const el of content.querySelectorAll("p,li,h3")) {
    if (!el.querySelector(".eq")) continue;
    el.classList.add("n78Measured");
    blocks.push(el);
  }
  function redraw() {
    const range = document.createRange();
    for (const el of blocks) {
      const origin = el.getBoundingClientRect();
      if (!origin.width) continue;
      const rects = [];
      function collect(node) {
        if (node.nodeType === 3) {
          if (!node.data.trim()) return;
          range.selectNodeContents(node);
          for (const r of range.getClientRects()) {
            if (r.width > 0) rects.push(r);
          }
        } else if (node.nodeType === 1) {
          if (node.matches(".nm64Equation")) return;
          if (node.matches(".nm64InlineEquation")) rects.push(node.getBoundingClientRect());
          else node.childNodes.forEach(collect);
        }
      }
      collect(el);
      const rows = [];
      for (const r of rects.sort((a,b) => a.top - b.top)) {
        const last = rows.at(-1);
        if (last && r.top < last.bottom - Math.min(r.height,last.height) * .45) {
          last.bottom = Math.max(last.bottom,r.bottom);
          last.height = last.bottom - last.top;
        } else rows.push({top:r.top, bottom:r.bottom, height:r.height});
      }
      const stops = [];
      rows.forEach((r,i) => {
        const next = rows[i+1]?.top ?? origin.bottom;
        const y = Math.round(Math.min(r.bottom + 2, (r.bottom + next)/2, origin.bottom-1) - origin.top);
        if (y < r.bottom - origin.top - 1) return;
        stops.push(`transparent ${y}px, #b6c6dd ${y}px ${y+1}px, transparent ${y+1}px`);
      });
      el.style.backgroundImage = stops.length ? 'linear-gradient(to bottom,' + stops.join(',') + ')' : 'none';
    }
  }
  const observer = new ResizeObserver(redraw);
  blocks.forEach(el => observer.observe(el));
  document.fonts.ready.then(() => { if (content.isConnected) redraw(); });
  return () => {
    observer.disconnect();

  };
}

export function mountNotes(root, session, live) {
  if (!session) return;
  root.classList.add("n6");
  root.innerHTML = `
  <form class="n6form">

    <div class="nm76Top">

        <span class="nm76Label">

            ✦ NOTESMATE AI

        </span>

        <span
            class="n6quota nm76Quota"
            aria-live="polite"
        >

            Checking usage...

        </span>

    </div>

    <h2 class="nm76Title">

        AI Notes Generator

    </h2>

    <p class="nm63NotesDescription">

        Generate two pages of structured study notes
        with three important exam questions.

    </p>

    <div class="n6fields">

        <label>

            Subject

            <input
                name="subject"
                required
                maxlength="80"
                placeholder="Enter your subject"
                autocomplete="off"
            >

        </label>

        <label>

            Topic

            <input
                name="topic"
                required
                maxlength="140"
                placeholder="Enter the topic"
                autocomplete="off"
            >

        </label>

    </div>

   <div class="nm63Instructions">

    <div class="nm63InstructionTitle">

        * INSTRUCTIONS

    </div>

    <div class="nm63InstructionText">

        Enter your subject and a specific topic clearly
        for accurate, well-structured digital premium notes.

    </div>

    <div class="nm63InstructionText">Enter only one topic at a time.</div>

</div>

    <button
        class="n6primary"
        type="submit"
        disabled
    >

        ✦ Generate Notes

    </button>

    <div role="status"></div>

</form>
  <div class="n6row"><h3>My Notes</h3><small>Auto-saved · Free to reopen</small></div>
  <div class="n6list"></div><button class="n6more" hidden>Load more</button>`;
  const find = s => root.querySelector(s), form = find("form"), submit = find(".n6primary"),
    status = find("[role=status]"), quota = find(".n6quota"), list = find(".n6list"), more = find(".n6more");
  const alive = () => root.isConnected && live();
  const make = (parent, tag, text = "", cls = "") => {
    const e = document.createElement(tag);
    e.className = cls;
    String(text).split("**").forEach((part, i) => {
      if (i % 2) { const b = document.createElement("strong"); b.textContent = part; e.append(b) }
      else e.append(document.createTextNode(part));
    });
    parent.append(e); return e;
  };
  /* ==========================================
   NOTESMATE 6.1
   PREMIUM HANDWRITTEN NOTEBOOK
========================================== */

  function read(note, at) {

    if (!alive()) return;

    const dialog = make(
      root,
      "dialog",
      "",
      "n6reader"
    );

    dialog.setAttribute(
      "aria-label",
      "NotesMate Study Notes"
    );

    /* CLOSE BUTTON */

    const close = make(
      dialog,
      "button",
      "×",
      "n7close"
    );

    close.type = "button";

    close.setAttribute(
      "aria-label",
      "Close notes"
    );

    close.onclick = () => dialog.close();

    let stopRules = () => {};
    dialog.onclose = () => { stopRules(); dialog.remove(); };

    /* NOTEBOOK PAPER */

    const sheet = make(
      dialog,
      "article"
    );

    const n = note.content;

    function page(i) {

      stopRules();
      sheet.replaceChildren();

      /* PREMIUM BRANDING */

      const brand = make(
        sheet,
        "div",
        "",
        "n7brand"
      );

      /* ==========================================
   NOTESMATE 6.2
   ORIGINAL PREMIUM BRANDING
========================================== */

      brand.innerHTML = `

    <div class="nm62Brand">

        <div class="nm62BrandRow">

            <div class="nm62Logo">

                N.

            </div>

            <div class="nm62BrandName">

                Notes<span>Mate</span>

            </div>

        </div>

        <div class="nm62Subtitle">

            DIGITAL PREMIUM NOTES

        </div>

    </div>

`;

      /* GOLDEN DIVIDER */

      make(
        sheet,
        "div",
        "◆",
        "n7Divider"
      );

      /* TOPIC AND DATE */

      const meta = make(
        sheet,
        "div",
        "",
        "n7meta"
      );

      const topicBox = make(
        meta,
        "div",
        "",
        "n7TopicBox"
      );

      make(
        topicBox,
        "b",
        "TOPIC"
      );

      make(
        topicBox,
        "span",
        note.topic
      );

      const dateBox = make(
        meta,
        "div",
        "",
        "n7DateBox"
      );

      make(
        dateBox,
        "b",
        "DATE"
      );

      make(

        dateBox,

        "span",

        at

          ? new Date(at).toLocaleDateString(
            "en-GB"
          )

          : "—"

      );

      /* NOTES CONTENT */

      const content = make(
        sheet,
        "div",
        "",
        "n7Content"
      );

      function section(title, body, cls = "") {

        const box = make(
          content,
          "section",
          "",
          cls
        );

        make(
          box,
          "h3",
          title
        );

        if (Array.isArray(body)) {

          const ul = make(
            box,
            "ul"
          );

          body.forEach(value => {

            make(
              ul,
              "li",
              value
            );

          });

        } else {

          make(
            box,
            "p",
            body
          );

        }

      }

      /* ==================================
         PAGE ONE
      ================================== */

      if (i === 1) {

        section(
          "Definition",
          n.definition,
          "purple"
        );

        section(
          "Introduction",
          n.introduction
        );

        section(
          "Core Concepts",
          n.concepts
        );

        section(
          "Detailed Explanation",
          n.explanation
        );

        /* TABLE */

        if (

          Array.isArray(n.table) &&

          n.table.length

        ) {

          const wrap = make(

            content,

            "div",

            "",

            "n6table"

          );

          const table = make(
            wrap,
            "table"
          );

          n.table.forEach((row, j) => {

            const tr = make(
              table,
              "tr"
            );

            row.forEach(value => {

              make(

                tr,

                j ? "td" : "th",

                value

              );

            });

          });

        }

        section(
          "Remember This",
          n.remember,
          "gold"
        );

      }

      /* ==================================
         PAGE TWO
      ================================== */

      else {

        section(
          "A Closer Look",
          n.deeper
        );

        section(
          "Importance & Applications",
          n.applications
        );

        section(
          "Examples",
          n.examples,
          "mint"
        );

        section(
          "Visual Guide",
          n.visual
        );

        section(
          "Common Mistake",
          n.mistake,
          "gold"
        );

        section(
          "Quick Revision",
          n.revision,
          "purple"
        );

        /* IMPORTANT EXAM QUESTIONS */

        const exam = make(

          content,

          "section",

          "",

          "exam"

        );

        make(

          exam,

          "h3",

          "3 Important Exam Questions"

        );

        n.questions.forEach((question, j) => {

          make(

            exam,

            "b",

            "Question " +

            (j + 1) +

            " · " +

            [2, 5, 10][j] +

            " Marks"

          );

          make(

            exam,

            "p",

            question

          );

        });

      }

      /* MATHEMATICAL FORMATTING */

      equations(content);
      stopRules = ruleNotes(content);

      /* BOTTOM RIGHT NAVIGATION */

      const nav = make(

        sheet,

        "nav",

        "",

        "n7nav"

      );

      const changePage = make(

        nav,

        "button",

        i === 1

          ? "Page 2 →"

          : "← Page 1"

      );

      changePage.type = "button";

      changePage.onclick = () => {

        page(3 - i);

      };

      dialog.scrollTop = 0;

      /* SMOOTH PAGE ENTRY */

      if (

        !window.matchMedia(

          "(prefers-reduced-motion: reduce)"

        ).matches

      ) {

        content.animate(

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

            duration: 270,

            easing: "ease-out"

          }

        );

      }

    }

    page(1);

    dialog.showModal();

  }
  let busy = false, usage, before;
  function state() {

    submit.disabled = busy || !usage;

    submit.textContent = busy
      ? "Preparing…"
      : "✦ Generate Notes";

    form.classList.toggle("waiting", busy);

    if (!usage) {

      quota.textContent = status.textContent ? "Usage unavailable" : "Checking usage...";

      return;

    }

    const planNames = {

      free: "Free",
      lite: "Lite",
      basic: "Lite",
      premium: "Pro",
      pro: "Pro",
      ultra: "Ultra"

    };

    const plan = planNames[
      String(usage.plan || "").toLowerCase()
    ] || "Notes";

    if (!usage.daily) {

      quota.textContent = "Plan required";

      return;

    }

    const dailyLeft = Math.max(
      0,
      usage.daily - usage.d
    );

    quota.textContent =
      `${plan} • ${dailyLeft} / ${usage.daily} left today`;



  }
  async function open(id, at) {
    status.textContent = "Opening…";
    try {
      const r = await session.request("notesOpen", { id });
      if (alive()) {

        status.textContent = "";

        read(r.note, at);

      }
    } catch (e) { if (alive()) status.textContent = e.message }
  }
  async function load(append = false) {
    more.disabled = true;
    if (!append && !usage) { status.textContent = ""; state(); }
    try {
      const r = await session.request("notesList", append ? { before } : {});
      if (!alive()) return;
      usage = r.usage;
      if (!append) list.replaceChildren();
      for (const info of r.items) {
        const b = make(list, "button");
        make(b, "small", info.subject); make(b, "strong", info.topic); make(b, "span", "Read notes →");
        b.onclick = () => open(
          info.id,
          info.at
        );
        before = info.at;
      }
      if (!list.children.length) make(list, "p", "Your first set of notes will appear here.");
      more.hidden = !r.more; more.textContent = "Load more";
    } catch (e) {
      status.textContent = e.message; more.hidden = false; more.textContent = "Retry";
    } finally { more.disabled = false; state() }
  }
  more.onclick = () => load(!!list.querySelector("button"));
  form.onsubmit = async e => {
    e.preventDefault();
    if (busy || !usage) return;
    const fields = Object.fromEntries(new FormData(form));
    if (!fields.subject.trim() || !fields.topic.trim()) { status.textContent = "Enter a subject and topic."; return }
    busy = true;

    state();

    status.textContent = "";

    const stop = loading(root);
    try {
      const r = await session.request("notesGenerate", fields);
      if (!alive()) return;
      usage = r.usage; status.textContent = "Saved to My Notes.";
      stop();

      read(r.note, r.info?.at);

      await load();
    } catch (e) { if (alive()) status.textContent = e.message }
    finally {

      stop();

      busy = false;

      state();

    }
  };
  return load();
}
