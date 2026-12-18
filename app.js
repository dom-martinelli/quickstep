import { upgrade, append } from "./sync.js";
import { transfers } from "./transfer.js";
import { generate, topics, quant, equal, parse, shuffle } from "./engine.js";
import { lessons } from "./program.js";
import { stats, select, variantFor, mastery, streak, day } from "./learning.js";
import { icon as i } from "./icons.js";

const modes = {
  guided: ["Guided", "Solve problems step by step."],
  recognition: ["Recognition", "Pick the right first move."],
  mixed: ["Mixed", "Choose your own strategy."],
  arithmetic: ["Arithmetic", "Sharpen your mental math."],
  assessment: ["Assessment", "Test yourself with or without a timer."],
  code: ["Fictional programming", "Learn a new set of coding rules."],
  sprint: ["2-minute sprint", ""],
};
const app = document.querySelector("#app"),
  modal = document.querySelector("dialog");
const key = "quickstep-1";
let db = {
  history: [],
  days: [],
  xp: 0,
  run: 0,
  best: 0,
  sprint: null,
  focus: "auto",
  level: 0,
  s: null,
};
let volatile = false,
  stored = null;
try {
  stored = localStorage.getItem(key);
  Object.assign(db, JSON.parse(stored));
} catch {
  volatile = true;
}
const persist = (value) => {
  if (localStorage.getItem(key) !== stored)
    throw Error(
      "Progress changed in another window. Reopen Quickstep before merging.",
    );
  const next = JSON.stringify(value);
  localStorage.setItem(key, next);
  stored = next;
};
const store = () => {
  try {
    persist(db);
  } catch {
    volatile = true;
  }
};
if (!db.writer) {
  await upgrade(db);
  store();
}
let s = db.s,
  page = "practice",
  result = db.result || null;
const button = (a, content, cls = "", label = "") =>
  `<button type="button" data-a="${a}" class="${cls}" ${label ? 'aria-label="' + label + '"' : ""}>${content}</button>`;
const press = (a, txt) => button(a, txt, "primary");
const close = button("close", i("close"), "square", "Close");
const info = (title, body) => {
  modal.innerHTML = `<div class="row"><h2>${title}</h2>${close}</div>${body}`;
  modal.showModal();
};
const focusName = () => topics[db.focus] || "Adaptive";
const chip = (m) => `<span class="chip ${m}">${i(m)}</span>`;
const xp = () =>
  `<div class="score"><span title="Day streak">${i("flame")}${streak(db.days)}</span><span title="Experience points">${i("bolt")}${db.xp} XP</span></div>`;
function header() {
  return `<header><div class="bar"><button class="logo" data-a="practice"><img src="icon.svg" alt="">Quickstep</button>
    <nav>${["practice", "progress"].map((x) => button(x, i(x) + x, page === x ? "active" : "")).join("")}</nav>
    <aside>${xp()}${button("settings", i("settings"), "square", "Settings")}</aside></div></header>`;
}
function home() {
  return `${header()}<main>
    <section class="hero">
    <div class="landscape"></div>
    <div class="heroCopy"><div class="eyebrow">${i("bolt")} Quick challenge</div>
    <h1>2-minute sprint</h1><p>How many calculations can you solve?</p>
    <div class="actions">${press("start:sprint", i("play") + "Start sprint")}<span class="record">${i("trophy")}Best · ${db.sprint ?? "—"}</span></div></div></section>
    <div class="sectionTitle row"><h2>Practice modes</h2>${button("focus", i("tune") + focusName() + i("down"), "filter")}</div>
    <div class="cards">${Object.keys(modes)
      .slice(0, 6)
      .map((m) =>
        button(
          "start:" + m,
          `
    ${chip(m)}<span class="cardtext"><strong>${modes[m][0]}</strong><small>${modes[m][1]}</small></span>${i("right")}`,
          "card",
        ),
      )
      .join("")}</div>
  </main>`;
}
const data = (label, val) => `<div><b>${val}</b><small>${label}</small></div>`;
const scoreStats = (rows) => {
  const { accuracy, seconds, count, correct } = stats(rows);
  return `<div class="metrics">${data("Correct", correct + " / " + count)}${data("Accuracy", count ? accuracy + "%" : "—")}${data("Avg. time", count ? seconds + "s" : "—")}</div>`;
};
const errors = {
  comprehension: "Comprehension",
  concept: "Conceptual",
  arithmetic: "Arithmetic",
  unknown: "Unknown",
};
function progress() {
  let h = db.history;
  return (
    header() +
    `<main class="progress"><div class="row syncTitle"><h1>Your progress</h1>${button("sync-home", "Sync", "filter")}</div>
   <div class="panel">${scoreStats(h)}
   <div class="metrics">${data("Best in a row", db.best)}${data("Sprint best", db.sprint ?? "—")}${data("Day streak", streak(db.days))}</div></div>
   <div class="sectionTitle row"><h2>Topic mastery</h2>${button("levels", "How it works", "link")}</div>
   <div class="panel">${Object.entries(topics)
     .map(([k, name]) => {
       let rows = h.filter((x) => x.topic === k),
         st = stats(rows),
         level = mastery(rows);
       return button(
         "topic:" + k,
         `<span>${name}<small>${st.count ? `${st.correct} of ${st.count} correct · ${st.seconds}s average` : "No attempts yet"}</small></span><em class="${level}">${level}</em>${i("right")}`,
         "topic",
       );
     })
     .join("")}</div>
   <h2>Errors</h2><div class="panel">${Object.entries(errors)
     .map(
       ([k, n]) =>
         `<div class="row line"><span>${n}</span><b>${h.filter((x) => x.errors.includes(k)).length}</b></div>`,
     )
     .join("")}
   <p>Each question counts once per error type. Unclear causes stay unknown.</p></div>
   <h2>Confidence</h2><div class="panel">${["Low", "Medium", "High", "Unrated"]
     .map((n) => {
       let st = stats(h.filter((x) => (x.conf || "Unrated") === n));
       return `<div class="row line"><span>${n}</span><b>${st.count ? st.correct + " / " + st.count + " correct" : "—"}</b></div>`;
     })
     .join("")}</div>
   <p>Based on up to 3,000 recent questions. Personal bests, days and XP are lifetime totals.</p></main>`
  );
}
function settings() {
  info(
    "Settings",
    `<p>Independent practice for the Epic Sphinx skills assessment. Questions and timing are original practice material.</p>
   <label class="row line">Ask for confidence<input type="checkbox" id="ratings" ${db.ratings ? "checked" : ""}></label>
   <p>Optionally rate each answer before submitting.</p>
   <label class="row line">Questions per round<select id="length">${[5, 10, 20].map((n) => `<option ${n === (db.length || 10) ? "selected" : ""}>${n}</option>`).join("")}</select></label>
   <p>Assessment always uses 10 questions. The sprint lasts two minutes.</p>
   ${button("sync-home", "Sync progress " + i("right"), "choice")}<h3>On this device</h3><p>Progress saves in this browser. Clearing website data removes it. For offline practice, open the HTTPS site in Safari, choose Share, then Add to Home Screen. Open it once online before going offline.</p>
   ${button("reset", "Reset progress", "link danger")}`,
  );
}
function chooseFocus() {
  info(
    "Practice focus",
    `<p>Applies to Guided, Recognition and Mixed. Adaptive practice favors weaker topics and brings mastered skills back for review.</p>` +
      ["auto", ...quant]
        .map((k) =>
          button(
            "set:" + k,
            (topics[k] || "Adaptive") + (k === db.focus ? i("check") : ""),
            "choice",
          ),
        )
        .join(""),
  );
}
function codeMenu() {
  info(
    "Fictional programming",
    "<p>Learn a made-up language. A correct answer at your newest level unlocks the next one.</p>" +
      press("begin:code", "Continue · " + lessons[db.level]) +
      lessons
        .map((name, l) =>
          l <= db.level
            ? button("lesson:" + l, l + 1 + ". " + name + i("go"), "choice")
            : `<p>${l + 1}. ${name} · Locked</p>`,
        )
        .join(""),
  );
}
function begin(m, limit = 0, level = null) {
  modal.close();
  db.result = null;
  s = db.s = {
    mode: m,
    n: m === "assessment" ? 10 : db.length || 10,
    level,
    deadline: limit ? Date.now() + limit * 1000 : null,
    limit,
    rows: [],
    review: [],
    record: false,
  };
  next();
}
function next() {
  const m = s.mode,
    focus = ["guided", "recognition", "mixed"].includes(m) ? db.focus : "auto";
  const history = db.history;
  let topic =
    m === "code"
      ? "code"
      : ["sprint", "arithmetic"].includes(m)
        ? "math"
        : select(history, focus, quant, m === "mixed");
  if (m === "assessment" && s.rows.length === 0)
    s.testOrder = shuffle(quant)
      .filter((k) => k !== "weighted" || Math.random() < 0.35)
      .slice(0, 10);
  if (m === "assessment") topic = s.testOrder[s.rows.length];
  let q;
  for (let j = 0; j < 12; j++) {
    q = generate(
      topic,
      m === "assessment" ? undefined : variantFor(history, topic),
      m === "assessment" && s.rows.length % 2 === 1,
      s.level ?? db.level,
    );
    if (q.prompt !== s.q?.prompt || q.code) break;
  }
  const due =
    focus === "auto" &&
    mastery(history.filter((x) => x.topic === topic)) === "Mastered" &&
    m === "mixed";
  const parts =
    m === "guided"
      ? [q.reading, q.method, ...q.steps].filter(Boolean)
      : m === "recognition"
        ? [q.method]
        : [
            {
              answer: q.answer,
              unit: q.unit,
              options: q.options,
              kind: topic === "math" ? "arithmetic" : "unknown",
            },
          ];
  Object.assign(s, {
    q,
    parts,
    due,
    step: 0,
    errors: [],
    conf: "",
    at: Date.now(),
    elapsed: 0,
    feedback: null,
    draft: "",
  });
  store();
  render(true);
}
function table(q) {
  return !q.table
    ? ""
    : `<table>${q.table.map((row) => `<tr>${row.map((v) => `<td>${v}</td>`).join("")}</tr>`).join("")}</table>`;
}
function prompt(q) {
  return `${q.code ? `<div class="rules">${q.rules.map((r) => "<p>" + r + "</p>").join("")}</div><pre>${q.code}</pre>` : ""}
   <h2 class="prompt ${q.topic === "math" ? "number" : ""}">${q.prompt}</h2>${table(q)}`;
}
const answerText = (o) => o.answer + " " + (o.unit || "");
const venn = (q) =>
  q.venn
    ? `<svg class="venn" viewBox="0 0 240 112" role="img" aria-label="First only, both and second only">
<circle cx="88" cy="56" r="52" fill="#38b684" fill-opacity=".22" stroke="#299975"/>
<circle cx="152" cy="56" r="52" fill="#6598ee" fill-opacity=".22" stroke="#4277ba"/>
${q.venn.map((n, j) => `<text x="${67 + j * 53}" y="62" text-anchor="middle" fill="currentColor">${n}</text>`).join("")}</svg>`
    : "";
const solution = (q) =>
  q.trace
    ? q.trace.join(" → ")
    : q.steps.map((x) => x.expr + " = " + answerText(x)).join(" · ");
function practice() {
  const { q, parts, mode: m, step, feedback: f, rows, conf } = s,
    part = parts[step],
    sprint = m === "sprint",
    final = step === parts.length - 1;
  const num = rows.length + (f && final ? 0 : 1),
    done =
      rows.length + (!final || !f ? (step + Number(!!f)) / parts.length : 0);
  let label = q.code
    ? "Level " + (q.level + 1) + " · " + lessons[q.level]
    : m === "guided"
      ? topics[q.topic]
      : m === "assessment"
        ? "Assessment"
        : modes[m][0];
  return `<main class="session">
   <div class="row top">${button("end", i("close"), "square", "End round")}<b>${modes[m][0]}</b>
    ${s.limit ? `<b class="timer">${i("clock")}<span id="time"></span></b>` : `<b>${num} / ${s.n}</b>`}</div>
   <div class="track"><div style="width:${sprint ? 100 : (100 * done) / s.n}%"></div></div>
   <section class="panel question"><div class="eyebrow">${sprint ? stats(rows).correct + " correct" : m === "assessment" ? "Question " + num + " of " + s.n : label}</div>
   ${prompt(q)}
   ${parts.length > 1 ? `<div class="steps">Step ${step + 1} of ${parts.length}</div>` : ""}
   ${part.ask ? `<h3>${part.ask}</h3>` : ""}
   ${!f && part.expr && part.kind === "arithmetic" ? `<div class="calculation">${part.expr} = ?</div>` : ""}
   ${
     step > 0
       ? `<div class="prior">${parts
           .slice(0, step)
           .filter((x) => x.kind === "arithmetic")
           .map((x) => x.expr + " = " + answerText(x))
           .join(" · ")}</div>`
       : ""
   }
   ${db.ratings && !f && final ? `<div class="ratings"><small>Confidence</small>${["Low", "Medium", "High"].map((x) => button("conf:" + x, x, conf === x ? "selected" : "")).join("")}</div>` : ""}
   ${
     part.options
       ? `<div class="opts">${part.options.map((o, j) => button("option:" + j, `<span>${"ABCD"[j]}</span>${o}`, f ? (o === part.answer ? "yes" : o === f.value ? "no" : "") : "")).join("")}</div>`
       : f
         ? ""
         : `
    <form><div class="input"><input aria-label="Answer" type="text" autocomplete="off" inputmode="decimal" placeholder="Your answer" id="answer" maxlength="26"><b>${part.unit || ""}</b>${["prob", "work"].includes(q.topic) ? button("slash", "/", "square", "Fraction bar") : ""}</div>
    <small id="err" role="alert"></small><button class="primary" type="submit">${m === "assessment" || m === "sprint" ? "Submit" : "Check answer"} ${i("go")}</button></form>`
   }
    ${
      f
        ? `<div role="status" class="feedback ${f.ok ? "good" : "bad"}"><b>${f.ok ? i("check") + "Correct" + (final && !s.errors.length ? " · +10 XP" : "") : "Correct answer · " + answerText(part)}</b>
      ${!f.ok ? `<p>Your answer was ${f.value}. ${part.kind !== "unknown" ? errors[part.kind] + " error." : ""}</p>` : ""}
      ${part.kind === "arithmetic" && part.expr ? "<p>" + part.expr + " = " + answerText(part) + "</p>" : ""}
      ${final ? `<h4>${q.code ? "Execution" : "Mental shortcut"}</h4><p>${q.tip}</p>${m === "recognition" ? "" : `<div class="solution">${solution(q)}</div>${venn(q)}`}` : ""}</div>
      ${press("next", (!final ? "Next step" : rows.length >= s.n && !sprint ? "See results" : "Next question") + i("go"))}`
        : ""
    }
    </section></main>`;
}
function submit(value) {
  if (!s || s.feedback || expired()) return;
  const { parts, step, mode, q } = s,
    part = parts[step],
    final = step === parts.length - 1;
  if (!part.options && !Number.isFinite(parse(value))) {
    document.querySelector("#err").textContent =
      "Enter a number or fraction, such as 3/4.";
    return;
  }
  const ok =
    part.kind === "concept" ? value === part.answer : equal(value, part.answer);
  if (!ok && !s.errors.includes(part.kind)) s.errors.push(part.kind);
  s.elapsed += Math.max(0, Date.now() - s.at);
  s.feedback = { value, ok };
  if (final) {
    let row = {
      topic: q.topic,
      variant: q.variant,
      mode: s.due ? "review" : mode,
      ok: !s.errors.length,
      errors: s.errors,
      ms: s.elapsed,
      conf: s.conf,
      date: day(),
    };
    s.rows.push(row);
    if (mode === "assessment" || mode === "sprint")
      s.review.push({ q, value, ok });
    append(db, row);
    db.run = row.ok ? db.run + 1 : 0;
    if (db.run > db.best) {
      db.best = db.run;
      s.record = true;
    }

    if (mode === "code" && row.ok && q.level === db.level)
      db.level = Math.min(lessons.length - 1, db.level + 1);
    if (mode === "assessment" || mode === "sprint") {
      if (mode === "assessment" && s.rows.length >= s.n) return finish();
      return next();
    }
  }
  store();
  render();
}
function finish() {
  modal.close();
  result = s;
  if (s.mode === "sprint" && stats(s.rows).correct > (db.sprint ?? 0)) {
    db.sprint = stats(s.rows).correct;
    s.sprintRecord = true;
  }
  db.result = result;
  db.s = s = null;
  store();
  render();
}
function summary() {
  const { rows, mode, review, record, sprintRecord } = result;
  const { correct } = stats(rows);
  return `<main class="session"><div class="panel summary">${i("trophy")}<h1>${mode === "sprint" ? correct + " correct" : mode === "assessment" ? correct + " / 10 correct" : "Round complete"}</h1>
    <p>${sprintRecord ? "New sprint record! " : record ? "New answer streak! " : ""}+${correct * 10} XP</p>
    ${scoreStats(rows)}
    ${mode === "assessment" && rows.length < 10 ? "<p>Time up · " + (10 - rows.length) + " unanswered. Accuracy is for submitted answers.</p>" : ""}
    ${press("start:" + mode, "Practice again " + i("go"))}${button("practice", "Back to practice", "link")}
    </div>
    ${review.length ? `<h2>Review answers</h2>${review.map(({ q, value, ok }, j) => `<details class="panel"><summary>${j + 1}. ${ok ? "Correct" : "Missed"} · ${topics[q.topic]}</summary>${prompt(q)}<p>You answered ${value}. Correct answer · ${answerText(q)}</p><p>${solution(q)}</p>${venn(q)}<b>${q.tip}</b></details>`).join("")}` : ""}
   </main>`;
}
function expired() {
  if (s?.deadline && Date.now() >= s.deadline) {
    finish();
    return true;
  }
  return false;
}
function tick() {
  if (!s?.deadline || expired()) return;
  const ms = s.deadline - Date.now(),
    t = Math.ceil(ms / 1000);
  document.querySelector("#time").textContent =
    Math.floor(t / 60) + ":" + String(t % 60).padStart(2, "0");
  if (s.mode === "sprint")
    document.querySelector(".track div").style.width =
      (100 * ms) / (1000 * s.limit) + "%";
}
function render(focus = false) {
  app.innerHTML =
    (volatile
      ? '<p role="alert">Storage unavailable. Progress lasts only while this page stays open.</p>'
      : "") +
    (s
      ? practice()
      : result
        ? summary()
        : page === "practice"
          ? home()
          : progress());
  window.scrollTo(0, 0);
  const input = document.querySelector("#answer");
  if (input) {
    input.value = s.draft || "";
    if (focus) input.focus({ preventScroll: true });
    input.oninput = () => {
      s.draft = input.value;
      store();
    };
    input.form.onsubmit = (e) => {
      e.preventDefault();
      submit(input.value.trim());
    };
  }
  if (s?.feedback)
    document
      .querySelector("[data-a=next]")
      ?.scrollIntoView({ block: "nearest" });
  tick();
}
const sync = transfers({
  modal,
  info,
  button,
  press,
  db: () => db,
  commit: (before, after) => {
    if (db !== before || s)
      throw Error("Progress changed. Reopen Sync and try again.");
    persist(after);
    db = after;
    page = "progress";
    render();
  },
});
window.addEventListener("storage", (e) => {
  if ((e.key === key || e.key === null) && localStorage.getItem(key) !== stored)
    location.reload();
});
document.addEventListener("change", (e) => {
  if (!["ratings", "length"].includes(e.target.id)) return;
  if (e.target.id === "ratings") db.ratings = e.target.checked;
  if (e.target.id === "length") db.length = +e.target.value;
  store();
});
document.addEventListener("keydown", (e) => {
  if (e.key === "Enter" && s?.feedback && !modal.open) {
    e.preventDefault();
    document.querySelector("[data-a=next]").click();
  }
});
document.addEventListener("click", (e) => {
  const btn = e.target.closest("[data-a]");
  if (!btn) return;
  const [a, v] = btn.dataset.a.split(":");
  if (a.startsWith("sync-")) return sync(a);
  if (a === "close") modal.close();
  if (a === "practice" || a === "progress") {
    page = a;
    db.result = result = null;
    store();
    render();
  }
  if (a === "settings") settings();
  if (a === "levels")
    info(
      "Mastery levels",
      "<p>Start at New. Your first attempt moves you to Learning. Get three right in your last eight to reach Building.</p><p>Mastered takes at least six attempts, at most one miss in the last eight and three correct without guidance in that window. After 15 other questions, Adaptive Mixed practice brings the topic back without hints.</p><p>Each fully correct question earns 10 XP. Answer every day to extend your day streak.</p>",
    );
  if (a === "focus") chooseFocus();
  if (a === "set") {
    db.focus = v;
    store();
    modal.close();
    render();
  }
  if (a === "topic") {
    if (v === "code") return codeMenu();
    info(
      topics[v],
      scoreStats(db.history.filter((x) => x.topic === v)) +
        press("target:" + v, "Practice this topic " + i("go")),
    );
  }
  if (a === "target") {
    db.focus = v;
    page = "practice";
    store();
    begin("mixed");
  }
  if (a === "reset")
    info(
      "Erase all progress?",
      "<p>This removes all saved results, settings and personal records in this browser.</p>" +
        button("erase", "Erase everything", "primary red"),
    );
  if (a === "erase") {
    try {
      localStorage.removeItem(key);
    } catch {}
    location.reload();
  }
  if (a === "start") {
    if (v === "assessment")
      return info(
        "Assessment",
        "<p>10 unlabeled questions, alternating numeric answers and multiple choice. Review your answers at the end.</p>" +
          press("begin:timed", i("clock") + "Timed · 10 min") +
          button("begin:assessment", "Untimed", "choice"),
      );
    if (v === "code") return codeMenu();
    begin(v, v === "sprint" ? 120 : 0);
  }
  if (a === "begin") v === "timed" ? begin("assessment", 600) : begin(v);
  if (a === "lesson") begin("code", 0, +v);
  if (a === "conf") {
    s.conf = s.conf === v ? "" : v;
    document
      .querySelectorAll(".ratings button")
      .forEach((b) => b.classList.toggle("selected", b.textContent === s.conf));
    store();
  }
  if (a === "slash") {
    const input = document.querySelector("#answer");
    input.setRangeText("/", input.selectionStart, input.selectionEnd, "end");
    input.focus();
    input.oninput();
  }
  if (a === "option" && s && !s.feedback) submit(s.parts[s.step].options[+v]);
  if (a === "next" && s?.feedback) {
    if (++s.step >= s.parts.length)
      return s.rows.length >= s.n ? finish() : next();
    Object.assign(s, { at: Date.now(), feedback: null, draft: "" });
    store();
    render(true);
  }
  if (a === "end")
    info(
      "End this round?",
      "<p>Completed answers are already saved. The current round will end.</p>" +
        press("close", "Keep going") +
        button("exit", "End round", "choice"),
    );
  if (a === "exit") {
    modal.close();
    s = db.s = null;
    page = "practice";
    store();
    render();
  }
});
setInterval(tick, 250);
document.addEventListener("visibilitychange", tick);
render();
if ("serviceWorker" in navigator)
  navigator.serviceWorker.register("./sw.js").catch(() => {});
