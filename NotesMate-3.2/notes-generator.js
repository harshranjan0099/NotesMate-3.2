import {
  equations,
  loading
} from "./study.js?v=61";
export function mountNotes(root, session, live) {
  if (!session) return;
  root.classList.add("n6");
  root.innerHTML = `
  <form class="n6form">
    <div class="n6eyebrow">STUDY NOTES &nbsp; / &nbsp; 02 PAGES</div>
    <p>Understand the topic, revise key points and practise three exam questions.</p>
    <div class="n6fields">
      <label>Subject<input name="subject" required maxlength="80" placeholder="e.g. Cell Biology"></label>
      <label>Topic<input name="topic" required maxlength="140" placeholder="e.g. Mitosis"></label>
    </div>
    <small>Use academic topics only. Notes are shared across students. Leave out personal details.</small>
    <div class="n6row"><span class="n6quota"></span><button class="n6primary" type="submit" disabled>✦ Generate Notes</button></div>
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

    dialog.onclose = () => dialog.remove();

    /* NOTEBOOK PAPER */

    const sheet = make(
      dialog,
      "article"
    );

    const n = note.content;

    function page(i) {

      sheet.replaceChildren();

      /* PREMIUM BRANDING */

      const brand = make(
        sheet,
        "div",
        "",
        "n7brand"
      );

      brand.innerHTML = `

            <div class="n7BrandGroup">

                <svg
                    viewBox="0 0 64 54"
                    width="48"
                    height="43"
                    fill="none"
                    aria-hidden="true"
                >

                    <path
                        d="M5 11Q18 5 32 14
                           Q46 5 59 11
                           V43
                           Q45 37 32 47
                           Q19 37 5 43Z"
                        stroke="#4030bd"
                        stroke-width="3"
                        stroke-linejoin="round"
                    />

                    <path
                        d="M10 6Q21 4 32 12
                           Q43 4 54 6
                           V37
                           Q43 34 32 42
                           Q21 34 10 37Z"
                        fill="#eeebff"
                        stroke="#5543d8"
                        stroke-width="2"
                    />

                    <text
                        x="32"
                        y="33"
                        text-anchor="middle"
                        font-size="24"
                        font-weight="900"
                        font-family="Arial"
                        fill="#29189d"
                    >N</text>

                    <path
                        d="M53 0L55 5L61 7
                           L55 9L53 15
                           L51 9L45 7L51 5Z"
                        fill="#c49a31"
                    />

                </svg>

                <span>NotesMate</span>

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
    submit.textContent = busy ? "Preparing…" : "✦ Generate Notes";
    form.classList.toggle("waiting", busy);
    if (usage) quota.textContent = usage.daily ?
      (usage.daily - usage.d) + " / " + usage.daily + " today · " + (usage.monthly - usage.m) + " / " + usage.monthly + " this month left" :
      "Notes generation requires a plan";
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
  load();
}
