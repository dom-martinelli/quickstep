import { records, saveRapid, rapidKey } from "./rapid-records.js";
import { example, explain } from "./explain.js";
import {
  pace,
  roundSeconds,
  report,
  performanceFor,
  daily,
  week,
  roundReport,
  fmt,
} from "./pace.js";
import {
  all,
  levels,
  queue,
  draw,
  rapidDeck,
  similar,
  problemKey,
  clockModes,
} from "./round.js";
import { extra } from "./reasoning.js";
import { mount, padHTML } from "./pad.js";
import { upgrade, append } from "./sync.js";
import { transfers } from "./transfer.js";
import { topics, equal, parse } from "./engine.js";
import { lessons } from "./program.js";
import { stats, mastery, streak, day } from "./learning.js";
import { icon as i } from "./icons.js";

Object.assign(topics, extra);
const modes = {
  guided: ["Guided", "Solve problems step by step."],
  recognition: ["Recognition", "Pick the right first move."],
  mixed: ["Mixed", "Choose your own strategy."],
  arithmetic: ["Arithmetic", "Sharpen your mental math."],
  assessment: ["Assessment", "Test yourself with or without a timer."],
  code: ["Fictional programming", "Learn a new set of coding rules."],
  rapid: [
    "Rapid fire",
    "10 questions including word problems and odd one out.",
  ],
  words: ["Verbal & logic", "Focused verbal and logical reasoning."],
  puzzles: ["Challenge", "Untimed advanced reasoning puzzles."],
  numeric: ["Numeric only", "Solve without answer choices."],
  mistakes: ["Review mistakes", "Retry missed questions."],
  sprint: ["Sprint", ""],
};
const app = document.querySelector("#app"),
  modal = document.querySelector("dialog");
const key = "quickstep-1";
let db = {
  history: [],
  rapidRuns: [],
  days: [],
  xp: 0,
  run: 0,
  best: 0,
  sprint: null,
  extraTime: true,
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
if (saveRapid(db, db.result)) store();
let s = db.s,
  page = "practice",
  result = db.result || null;
const button = (a, content, cls = "", label = "") =>
  `<button type="button" data-a="${a}" class="${cls}" ${label ? 'aria-label="' + label + '"' : ""}>${content}</button>`;
const actions = (id = "current") =>
  button("explain:" + id, i("recognition") + "Show me visually", "vopen") +
  button("similar:" + id, i("mixed") + "Give me another like this", "similar");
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
const duration = (mode) => roundSeconds(mode, db.extraTime);
const sprintKey = (limit) => (limit === 180 ? "sprintExtended" : "sprint");
const sprintBest = () => db[sprintKey(duration("sprint"))];
const bestText = (r) =>
  r.score + "/10" + (r.ms === null ? " · timed out" : " in " + fmt(r.ms));
function rapidBadge() {
  const { best } = records(db.rapidRuns, duration("rapid"));
  return best
    ? `<small class="quickBest">Best · ${bestText(best)}</small>`
    : "";
}
function rapidRecap(r) {
  if (!r) return "";
  const { list, best, fastest } = records(db.rapidRuns, r.limit);
  const top = rapidKey(best) === rapidKey(r),
    fast = fastest && rapidKey(fastest) === rapidKey(r);
  const headline =
    top && r.score > 0
      ? "New personal best"
      : fast
        ? "Fastest finish"
        : "Personal best";
  return `<section class="rapidRecap">
 <strong>${r.ms === null ? "Time up · " + r.answered + " of 10 answered" : "Finished all 10 in " + fmt(r.ms)}</strong>
 <div>${i("trophy")}${headline} · ${bestText(fast && !top ? fastest : best)}</div>
 ${button("rapid-history", "View Rapid fire history (" + list.length + ")", "link")}</section>`;
}
let historyLimit,
  shown = 6;
const dateLabel = new Intl.DateTimeFormat(undefined, {
  month: "short",
  day: "numeric",
  year: "2-digit",
});
const hourLabel = new Intl.DateTimeFormat(undefined, {
  hour: "numeric",
  minute: "2-digit",
});
function rapidHistory() {
  const limit = historyLimit ?? duration("rapid");
  const { list, best, fastest } = records(db.rapidRuns, limit);
  const entries = list.slice(-shown).reverse();
  const cell = (value, ratio) =>
    `<td>${value}<span class="meter"><i style="width:${100 * ratio}%"></i></span></td>`;
  return `<section id="rapidHistory" class="panel">
 <div class="row"><h2>Rapid fire</h2><select id="historyLimit" aria-label="Rapid fire history duration">${[180, 120].map((t) => `<option value="${t}" ${limit === t ? "selected" : ""}>${t / 60} min</option>`).join("")}</select></div>
 ${
   !best
     ? `<p>Finish a ${limit / 60}-minute round to see your scores and times here.</p>`
     : `
 <div class="rapidStats"><div><small>Personal best</small><b>${best.score}/10</b><small>${best.ms === null ? "Time up" : fmt(best.ms)}</small></div>
 <div><small>Fastest finish</small><b>${fmt(fastest?.ms)}</b><small>${fastest ? fastest.score + "/10 correct" : "No finishes yet"}</small></div></div>
 <small>${list.length} round${list.length === 1 ? "" : "s"} · Newest first</small>
 <table aria-label="Rapid fire results"><thead><tr><th>Date</th><th>Score</th><th>All 10 in</th></tr></thead><tbody>
 ${entries
   .map(
     (
       r,
     ) => `<tr><td>${dateLabel.format(r.start)}<small>${hourLabel.format(r.start)}</small></td>
 ${cell(r.score + "/10", r.score / 10)}
 ${r.ms === null ? `<td>Time up<small>${r.answered} answered</small></td>` : cell(fmt(r.ms), r.ms / (1000 * limit))}</tr>`,
   )
   .join("")}</tbody></table>
 ${list.length > shown ? button("rapid-more", "Show older rounds", "link") : ""}
 <small>Highest score wins. A faster finish breaks ties. Finish times include skips and count only when you answer all 10.</small>`
 }
 </section>`;
}
function home() {
  return `${header()}<main>
    <section class="hero">
    <div class="landscape"></div>
    <div class="heroCopy"><div class="eyebrow">${i("bolt")} Quick challenge</div>
    <h1>${duration("sprint") / 60}-minute sprint</h1><p>How many calculations can you solve?</p>
    <div class="actions">${press("start:sprint", i("play") + "Start sprint")}<span class="record">${i("trophy")}Best · ${sprintBest() ?? "—"}</span></div></div></section>
    ${daily(db)}<div class="sectionTitle row"><h2>Practice modes</h2>${button("focus", i("tune") + focusName() + i("down"), "filter")}</div>
    <div class="difficulty">${levels.map((l, j) => button("difficulty:" + j, l, (db.difficulty ?? 1) === j ? "chosen" : "")).join("")}</div>
    <div class="cards">${Object.keys(modes)
      .slice(0, -1)
      .map((m) =>
        button(
          "start:" + m,
          `
    ${chip({ rapid: "arithmetic", words: "guided", puzzles: "recognition", numeric: "mixed", mistakes: "assessment" }[m] || m)}<span class="cardtext"><strong>${modes[m][0]}</strong><small>${clockModes.includes(m) ? duration(m) / 60 + " min · " : ""}${modes[m][1]}</small>${m === "rapid" ? rapidBadge() : ""}</span>${i("right")}`,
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
  comprehension: "Misreading a given",
  constraint: "Missed constraint",
  concept: "Conceptual",
  arithmetic: "Arithmetic",
  unknown: "Unknown",
};
function progress() {
  let h = db.history;
  return (
    header() +
    `<main class="progress"><div class="row syncTitle"><h1>Your progress</h1>${button("sync-home", "Sync", "filter")}</div>
   ${daily(db)}${week(db)}<div class="panel">${scoreStats(h)}
   <div class="metrics">${data("Best in a row", db.best)}${data(duration("sprint") / 60 + "-min best", sprintBest() ?? "—")}${data("Day streak", streak(db.days))}</div></div>
   ${rapidHistory()}<div class="sectionTitle row"><h2>Topic mastery</h2>${button("levels", "How it works", "link")}</div>
   <div class="panel">${Object.entries(topics)
     .map(([k, name]) => {
       let rows = h.filter((x) => x.topic === k),
         st = stats(rows),
         level = mastery(rows),
         wins = rows.filter((x) => x.ok && x.mode !== "mistakes" && x.ms > 0),
         best = wins.length ? Math.min(...wins.map((x) => x.ms)) : null;
       return button(
         "topic:" + k,
         `<span>${name}<small>${st.count ? `${st.correct} of ${st.count} correct · ${st.seconds}s average` : "No attempts yet"}</small>${best === null ? "" : `<small class="quickBest">Fastest correct · ${fmt(best)}</small>`}</span><em class="${level}">${level}</em>${i("right")}`,
         "topic",
       );
     })
     .join("")}</div>
   <h2>Scratchpad</h2><div class="panel">${[true, false].map((v) => "<h3>" + (v ? "Used" : "Not used") + "</h3>" + scoreStats(h.filter((x) => x.pad === v))).join("")}<small>Only answers recorded since scratchpad tracking began.</small></div>
   <h2>Errors</h2><div class="panel">${Object.entries(errors)
     .map(
       ([k, n]) =>
         `<div class="row line"><span>${n}</span><b>${h.filter((x) => x.errors.includes(k)).length}</b></div>`,
     )
     .join("")}
   <p>These labels describe missed guided steps or a directly contradicted clue. Other misses stay unknown. Each question counts once per type.</p></div>
   <h2>Confidence</h2><div class="panel">${["Low", "Medium", "High", "Unrated"]
     .map((n) => {
       let st = stats(h.filter((x) => (x.conf || "Unrated") === n));
       return `<div class="row line"><span>${n}</span><b>${st.count ? st.correct + " / " + st.count + " correct" : "—"}</b></div>`;
     })
     .join("")}</div>
   <p>Based on up to 3,000 recent questions. Fastest topic times include all levels and formats. Streak records, sprint records and XP are lifetime totals.</p></main>`
  );
}
function settings() {
  info(
    "Settings",
    `<p>Original general aptitude simulations for TSE practice. These are not verified Epic assessment questions.</p>
   <label class="row line">1.5× extra time<input type="checkbox" id="extraTime" ${db.extraTime ? "checked" : ""}></label>
   <p>Applies to new timed rounds and practice goals on this device. Sprint records are separate for each duration.</p>
   <label class="row line">Daily correct goal<select id="dailyGoal">${[5, 10, 15, 20, 30, 50].map((n) => `<option ${n === (db.dailyGoal || 10) ? "selected" : ""}>${n}</option>`).join("")}</select></label>
   <label class="row line">Ask for confidence<input type="checkbox" id="ratings" ${db.ratings ? "checked" : ""}></label>
   <p>Optionally rate each answer before submitting.</p>
   <label class="row line">Questions per round<select id="length">${[5, 10, 20].map((n) => `<option ${n === (db.length || 10) ? "selected" : ""}>${n}</option>`).join("")}</select></label>
   <p>Assessment and Rapid fire use 10 questions. Timed drills have fixed lengths. Recognition and arithmetic drills use the original math bank.</p>
   ${button("sync-home", "Sync progress " + i("right"), "choice")}<h3>On this device</h3><p>Progress saves in this browser. Clearing website data removes it. For offline practice, open the HTTPS site in Safari, choose Share, then Add to Home Screen. Open it once online before going offline.</p>
   ${button("reset", "Reset progress", "link danger")}`,
  );
}
function chooseFocus() {
  info(
    "Practice focus",
    `<p>Mixed uses any selected topic. Guided, Recognition and Numeric use math topics. Challenge uses reasoning topics. Incompatible selections use adaptive practice. Adaptive practice favors weaker topics and brings mastered skills back for review.</p>` +
      ["auto", ...all]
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
  const retry = m === "mistakes" ? queue(db).slice(0, db.length || 10) : null;
  if (retry && !retry.length)
    return info(
      "Review mistakes",
      "<p>No outstanding mistakes in recent practice.</p>",
    );
  const deck = m === "rapid" ? rapidDeck(db.difficulty) : null;
  s = db.s = {
    deck,
    retry,
    extraTime: db.extraTime,
    mode: m,
    n:
      deck?.length ||
      retry?.length ||
      (m === "assessment" ? 10 : db.length || 10),
    level,
    deadline: limit ? Date.now() + limit * 1000 : null,
    limit,
    rows: [],
    review: [],
    record: false,
  };
  next();
}
function practiceSimilar(source, id) {
  const drill = s?.drill ?? {
    origin: s,
    started: Date.now(),
    id,
    recent: [],
    count: 0,
    correct: 0,
  };
  const q = similar(source, drill.recent);
  if (!q)
    return info(
      "Try again",
      "<p>Couldn't find a fresh example. Tap again to retry.</p>",
    );
  drill.recent = [...drill.recent.slice(-4), problemKey(source)];
  const mode =
    !modes[q.retryMode] ||
    clockModes.includes(q.retryMode) ||
    q.retryMode === "assessment"
      ? "mixed"
      : q.retryMode;
  s = db.s = {
    drill,
    mode,
    rows: [],
    review: [],
    n: 1,
    extraTime: db.extraTime,
  };
  next(q);
}
function resumeRound() {
  const { origin, started, id } = s.drill;
  s = db.s = origin;
  if (s && !s.feedback) s.at += Date.now() - started;
  store();
  render();
  if (!s && result) {
    const item = document.querySelectorAll("details.panel")[+id];
    if (item) {
      item.open = true;
      item.scrollIntoView();
    }
  }
}
function next(q) {
  const m = s.mode,
    focus = ["guided", "recognition", "mixed"].includes(m) ? db.focus : "auto";
  const history = db.history;
  const card = s.deck?.[0];
  if (card) q = card.q;
  if (!q) {
    for (let j = 0; j < 8; j++) {
      q = draw(db, s);
      if (m === "mistakes" || q.prompt !== s.q?.prompt || q.code || q.art)
        break;
    }
  }
  const topic = q.topic;
  s.pad = null;
  s.plan = pace(history, q, m, s.extraTime);
  const due =
    !s.drill &&
    focus === "auto" &&
    mastery(history.filter((x) => x.topic === topic)) === "Mastered" &&
    m === "mixed";
  const style = m === "mistakes" ? q.retryMode : m;
  const parts =
    style === "guided"
      ? [q.reading, q.method, ...q.steps].filter(Boolean)
      : style === "recognition"
        ? [q.method]
        : [
            {
              answer: q.answer,
              unit: q.unit,
              options: q.options,
              kind: "unknown",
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
    ...card?.saved,
  });
  if (card) delete card.saved;
  store();
  render(true);
}
function skipRapid() {
  if (!s?.deck || s.deck.length < 2 || expired()) return;
  const card = s.deck.shift();
  card.saved = {
    draft: s.draft,
    conf: s.conf,
    pad: s.pad,
    elapsed: s.elapsed + Math.max(0, Date.now() - s.at),
  };
  s.deck.push(card);
  next();
}
function table(q) {
  return !q.table
    ? ""
    : `<table>${q.table.map((row) => `<tr>${row.map((v) => `<td>${v}</td>`).join("")}</tr>`).join("")}</table>`;
}
function prompt(q) {
  return `${q.code ? `<div class="rules">${q.rules.map((r) => "<p>" + r + "</p>").join("")}</div><pre>${q.code}</pre>` : ""}
   <h2 class="prompt ${q.topic === "math" && q.prompt.length < 35 ? "number" : ""}">${q.prompt}</h2>${q.art || ""}${table(q)}`;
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
    : (q.steps || []).map((x) => x.expr + " = " + answerText(x)).join(" · ");
function practice() {
  const { q, parts, mode: m, step, feedback: f, rows, conf } = s,
    part = parts[step],
    sprint = clockModes.includes(m),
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
  const best = db[sprintKey(s.limit)];
  const back = s.drill?.origin ? "Back to round" : "Back to results";
  return `<main class="session">
   ${
     s.drill
       ? `<div class="row top">${button("resume", i("back") + back, "link")}<b>Extra practice</b></div>
   <div class="row"><small>${s.drill.correct} of ${s.drill.count} correct · Separate from round score</small>${s.drill.origin?.deadline ? '<b class="timer">Round <span id="time"></span></b>' : ""}</div>`
       : `<div class="row top">${button("end", i("close"), "square", "End round")}<b>${modes[m][0]}</b>
    ${s.limit ? `<b class="timer">${i("clock")}<span id="time"></span></b>` : `<b>${num} / ${s.n}</b>`}</div>
   <div class="track"><div style="width:${sprint ? 100 : (100 * done) / s.n}%"></div></div>`
   }
   ${m === "sprint" && best != null ? `<div class="race">${stats(rows).correct > best ? "Ahead of your best!" : best + 1 - stats(rows).correct + " more correct to beat " + best}</div>` : ""}
   ${s.previous ? `<div class="previous">${s.previous}${s.review.length ? actions("previous") : ""}</div>` : ""}
   <section class="panel question"><div class="eyebrow">${s.deck ? "Question " + s.deck[0].number + " of 10 · " + rows.length + " answered" : sprint ? stats(rows).correct + " correct" : m === "assessment" ? "Question " + num + " of " + s.n : label}</div>
   ${prompt(q)}
   ${!f ? padHTML : ""}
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
       ? `<div class="opts ${q.figures ? "figures" : q.mono ? "mono" : ""}">${part.options.map((o, j) => button("option:" + j, `<span>${"ABCD"[j]}</span>${q.figures?.["ABCD".indexOf(o)] || o}`, f ? (o === part.answer ? "yes" : o === f.value ? "no" : "") : "")).join("")}</div>`
       : f
         ? ""
         : `
    <form><div class="input"><input aria-label="Answer" type="text" autocomplete="off" inputmode="decimal" placeholder="Your answer" id="answer" maxlength="26"><b>${part.unit || ""}</b>${["prob", "work"].includes(q.topic) ? button("slash", "/", "square", "Fraction bar") : ""}</div>
    <small id="err" role="alert"></small><button class="primary" type="submit">${m === "assessment" || m === "sprint" || s.deck ? "Submit" : "Check answer"} ${i("go")}</button></form>`
   }
    ${
      f
        ? `<div role="status" class="feedback ${f.ok ? "good" : "bad"}"><b>${f.ok ? i("check") + "Correct" + (final && !s.errors.length ? " · +10 XP" : "") : "Correct answer · " + answerText(part)}</b>
      ${!f.ok ? `<p>Your answer was ${f.value}. ${f.missed ? "Check this clue — " + f.missed : ""} ${part.kind !== "unknown" ? "Checked step · " + errors[part.kind] : ""}</p>` : ""}
      ${part.kind === "arithmetic" && part.expr ? "<p>" + part.expr + " = " + answerText(part) + "</p>" : ""}
      ${final ? actions() + report(rows.at(-1)?.timing) : ""}
      ${final ? `<h4>${q.code ? "Execution" : "Strategy"}</h4><p>${q.tip}</p>${m === "recognition" ? "" : `<div class="solution">${solution(q)}</div>${venn(q)}`}` : ""}</div>
      ${press("next", (!final ? "Next step" : s.drill ? back : rows.length >= s.n && !sprint ? "See results" : "Next question") + i("go"))}`
        : ""
    }
    ${s.deck?.length > 1 ? button("skip-rapid", "Skip and return later", "link") : ""}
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
  const ok = part.options ? value === part.answer : equal(value, part.answer);
  const missed = q.violations?.[value]?.[0];
  const category = missed ? "constraint" : part.kind;
  if (!ok && !s.errors.includes(category)) s.errors.push(category);
  s.elapsed += Math.max(0, Date.now() - s.at);
  s.feedback = { value, ok, missed };
  if (final) {
    let row = {
      topic: q.topic,
      seed: q.seed,
      difficulty: q.difficulty,
      mc: q.mc,
      pad: !!s.pad?.used,
      retryMode: q.retryMode,
      variant: q.variant,
      mode: s.due ? "review" : mode,
      ok: !s.errors.length,
      errors: s.errors,
      ms: s.elapsed,
      conf: s.conf,
      date: day(),
    };
    const timing = performanceFor(
      s.plan ?? pace(db.history, q, mode, s.extraTime),
      row,
    );
    s.rows.push({ ...row, timing });
    if (s.drill) {
      s.drill.count++;
      if (row.ok) s.drill.correct++;
    } else if (mode === "assessment" || clockModes.includes(mode))
      s.review.push({ q, value, ok, timing, number: s.deck?.[0].number });
    append(db, row);
    db.run = row.ok ? db.run + 1 : 0;
    if (db.run > db.best) {
      db.best = db.run;
      s.record = true;
    }

    if (mode === "code" && row.ok && q.level === db.level)
      db.level = Math.min(lessons.length - 1, db.level + 1);
    if (s.deck) {
      s.deck.shift();
      return s.deck.length ? next() : finish();
    }
    if (clockModes.includes(mode)) {
      s.previous =
        report(timing, true) +
        (ok ? "" : "Answer · " + answerText(part) + ". ") +
        q.tip;
      return next();
    }
  }
  store();
  render();
}
function finish(round = s) {
  if (round === s) {
    modal.close();
    db.s = s = null;
  } else {
    // An active timer can expire during extra practice. Keep the drill open.
    s.drill.origin = null;
    s.drill.id = round.review.length - 1;
  }
  if (round.deck) {
    saveRapid(db, round, Date.now());
    for (const { q, number } of round.deck)
      round.review.push({ q, number, unanswered: true });
    round.review.sort((a, b) => a.number - b.number);
    round.deck = [];
  }
  result = round;
  const key = sprintKey(round.limit);
  if (round.mode === "sprint" && stats(round.rows).correct > (db[key] ?? 0)) {
    db[key] = stats(round.rows).correct;
    round.sprintRecord = true;
  }
  db.result = result;
  store();
  render();
}
function summary() {
  const { rows, mode, review, record, sprintRecord } = result;
  const { correct } = stats(rows);
  const fixed = mode === "assessment" || !!result.deck;
  return `<main class="session"><div class="panel summary">${i("trophy")}<h1>${fixed ? correct + " / 10 correct" : clockModes.includes(mode) ? correct + " correct" : "Round complete"}</h1>
    <p>${sprintRecord ? "New sprint record! " : record ? "New answer streak! " : ""}+${correct * 10} XP</p>
    ${rapidRecap(result.rapidResult)}${scoreStats(rows)}${roundReport(rows)}${daily(db)}
    ${fixed && rows.length < 10 ? "<p>Unanswered · " + (10 - rows.length) + " unanswered. Accuracy is for submitted answers.</p>" : ""}
    ${press("start:" + mode, "Practice again " + i("go"))}${button("practice", "Back to practice", "link")}
    </div>
    ${review.length ? `<h2>Review answers</h2>${review.map(({ q, value, ok, timing, unanswered }, j) => `<details class="panel"><summary>${j + 1}. ${unanswered ? "Unanswered" : ok ? "Correct" : "Missed"} · ${topics[q.topic]}</summary>${actions(j)}${report(timing)}${prompt(q)}${q.topic === "odd" ? `<p>${q.options.join(" · ")}</p>` : ""}<p>${unanswered ? "" : "You answered " + value + ". "}Correct answer · ${answerText(q)}</p><p>${solution(q)}</p>${venn(q)}<b>${q.tip}</b></details>`).join("")}` : ""}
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
  const round = s?.drill?.origin ?? s;
  if (!round?.deadline) return;
  if (Date.now() >= round.deadline) return finish(round);
  const ms = round.deadline - Date.now(),
    t = Math.ceil(ms / 1000);
  document.querySelector("#time").textContent =
    Math.floor(t / 60) + ":" + String(t % 60).padStart(2, "0");
  if (clockModes.includes(s.mode))
    document.querySelector(".track div").style.width =
      (100 * ms) / (1000 * s.limit) + "%";
}
let applyUpdate = () => {};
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
  if (s) mount(s, store);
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
  applyUpdate();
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
  if (e.target.id === "historyLimit") {
    historyLimit = Number(e.target.value);
    shown = 6;
    document.getElementById("rapidHistory").outerHTML = rapidHistory();
    return;
  }
  if (!["ratings", "length", "dailyGoal", "extraTime"].includes(e.target.id))
    return;
  if (e.target.id === "extraTime") {
    db.extraTime = e.target.checked;
    render();
  }
  if (e.target.id === "dailyGoal") {
    db.dailyGoal = +e.target.value;
    render();
  }
  if (e.target.id === "ratings") db.ratings = e.target.checked;
  if (e.target.id === "length") db.length = +e.target.value;
  store();
});
document.addEventListener("keydown", (e) => {
  if (
    e.key === "Enter" &&
    s?.feedback &&
    !modal.open &&
    !e.target.closest("button")
  ) {
    e.preventDefault();
    document.querySelector("[data-a=next]").click();
  }
});
document.addEventListener("click", (e) => {
  const btn = e.target.closest("[data-a]");
  if (!btn) return;
  const [a, v] = btn.dataset.a.split(":");
  if (a === "rapid-more") {
    shown += 20;
    document.getElementById("rapidHistory").outerHTML = rapidHistory();
    return;
  }
  if (a === "rapid-history") {
    historyLimit = result.limit;
    shown = 6;
    info("Round history", rapidHistory());
    modal.addEventListener("close", () => modal.replaceChildren(), {
      once: true,
    });
    return;
  }
  if (a === "resume") return resumeRound();
  if (a === "explain" || a === "similar") {
    const q =
      v === "previous"
        ? s?.review.at(-1)?.q
        : v === "current"
          ? s?.q
          : result?.review[+v]?.q;
    if (q && a === "similar") return practiceSimilar(q, v);
    if (q) explain(q, info);
    return;
  }
  if (a.startsWith("sync-")) return sync(a);
  if (a === "close") modal.close();
  if (a === "practice" || a === "progress") {
    historyLimit = undefined;
    shown = 6;
    page = a;
    db.result = result = null;
    store();
    render();
  }
  if (a === "settings") settings();
  if (a === "levels")
    info(
      "Mastery levels",
      "<p>Untimed practice pauses the question clock when you switch apps. Timing goals are practice estimates, not Epic standards. Your average uses up to 10 previous correct answers on this topic at this level and in the same format. Retries are excluded. After three correct answers, the goal adapts within a range for that type of question. A clean recent run nudges it 5% below your average until you reach the lower end. The round timer never shortens that goal.</p><p>Start at New. Your first attempt moves you to Learning. Get three right in your last eight to reach Building.</p><p>Mastered takes at least six attempts, at most one miss in the last eight and three correct without guidance in that window. After 15 other questions, Adaptive Mixed practice brings the topic back without hints.</p><p>Each fully correct question earns 10 XP. Answer every day to extend your day streak.</p>",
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
  if (a === "difficulty") {
    db.difficulty = +v;
    store();
    render();
  }
  if (a === "start") {
    if (v === "assessment")
      return info(
        "Assessment",
        "<p>10 unlabeled math and reasoning questions. Check each strategy as you go. The timer includes reading feedback.</p>" +
          press(
            "begin:timed",
            i("clock") + "Timed · " + duration("assessment") / 60 + " min",
          ) +
          button("begin:assessment", "Untimed", "choice"),
      );
    if (v === "code") return codeMenu();
    begin(v, duration(v));
  }
  if (a === "begin")
    v === "timed" ? begin("assessment", duration("assessment")) : begin(v);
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
  if (a === "skip-rapid") return skipRapid();
  if (a === "option" && s && !s.feedback) submit(s.parts[s.step].options[+v]);
  if (a === "next" && s?.feedback) {
    if (s.drill && s.step === s.parts.length - 1) return resumeRound();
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
function handleVisibility() {
  if (s && !s.deadline && !s.feedback) {
    if (document.hidden && !s.pausedAt) {
      s.pausedAt = Date.now();
      store();
    } else if (!document.hidden && s.pausedAt) {
      s.at += Math.max(0, Date.now() - s.pausedAt);
      delete s.pausedAt;
      store();
    }
  }
  tick();
}
document.addEventListener("visibilitychange", handleVisibility);
window.addEventListener("pageshow", handleVisibility);
render();
function openSharedExample() {
  if (location.hash === "#courier") {
    history.replaceState(null, "", location.pathname + location.search);
    explain(example(), info);
  }
}
window.addEventListener("hashchange", openSharedExample);
openSharedExample();
if ("serviceWorker" in navigator) {
  const workers = navigator.serviceWorker;
  let controller = workers.controller;
  let pending = false;
  applyUpdate = () => {
    if (
      !pending ||
      volatile ||
      document.hidden ||
      s ||
      modal.open ||
      result ||
      page !== "practice"
    )
      return;
    pending = false;
    location.reload();
  };
  function checkController() {
    if (workers.controller && workers.controller !== controller) {
      // The first installation claims an already current page.
      pending = !!controller;
      controller = workers.controller;
    }
    applyUpdate();
  }
  workers.addEventListener("controllerchange", checkController);
  modal.addEventListener("close", applyUpdate);
  workers
    .register("./sw.js", { updateViaCache: "none" })
    .then((registration) => {
      function checkForUpdate() {
        if (document.hidden) return;
        checkController();
        if (navigator.onLine && !registration.installing)
          registration.update().catch(() => {});
      }
      window.addEventListener("online", checkForUpdate);
      window.addEventListener("pageshow", checkForUpdate);
      document.addEventListener("visibilitychange", checkForUpdate);
      setInterval(checkForUpdate, 15 * 60 * 1000);
      checkForUpdate();
    })
    .catch(() => {});
}
