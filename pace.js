import { day } from "./learning.js";
import { icon } from "./icons.js";

import { quant } from "./engine.js";

// [minimum, initial] in seconds, already inclusive of time and a half.
const ranges = {
  math: [18, 18],
  quick: [18, 25],
  odd: [12, 18],
  speed: [90, 120],
  workers: [75, 105],
  work: [120, 150],
  sets: [90, 120],
  prob: [90, 120],
  series: [40, 60],
  deduction: [60, 90],
  constraints: [150, 180],
  riddle: [120, 180],
};
const standard = {
  average: 45,
  changes: 35,
  weighted: 40,
  data: 45,
  logic: 35,
  visual: 30,
  verbal: 35,
  interpret: 50,
  perception: 8,
  algorithm: 40,
  code: 40,
};
export function roundSeconds(mode, extraTime) {
  const base =
    { sprint: 120, rapid: 120, words: 300, assessment: 600 }[mode] ?? 0;
  return base * (extraTime ? 1.5 : 1);
}
function goalRange(q, format, extraTime) {
  const level = q.difficulty ?? 1;
  const advanced =
    level === 2 && quant.includes(q.topic) && format !== "recognition";
  const scale =
    (extraTime ? 1 : 1 / 1.5) *
    (advanced ? 1 : [0.8, 1, 1.5][level]) *
    (format === "guided" ? 1.65 : 1);
  const base =
    format === "recognition"
      ? 15
      : q.topic === "code"
        ? 15 + 6 * q.variant
        : (standard[q.topic] ?? 40);
  const range = advanced
    ? [150, 240]
    : (format !== "recognition" && ranges[q.topic]) || [base * 1.2, base * 1.5];
  return range.map((value) => Math.round(value * scale));
}
export function fmt(ms) {
  if (ms == null) return "—";
  const tenths = Math.round(ms / 100);
  return tenths < 600
    ? (tenths / 10).toFixed(1) + "s"
    : Math.floor(tenths / 600) +
        ":" +
        String(Math.floor(tenths / 10) % 60).padStart(2, "0") +
        "." +
        (tenths % 10);
}
function formatKey(row) {
  const style = row.mode === "mistakes" ? row.retryMode : row.mode;
  if (style === "code") return "code-" + row.variant;
  if (["guided", "recognition"].includes(style)) return style;
  return row.mc ? "choice" : "solve";
}
export function pace(history, q, mode, extraTime = false) {
  const level = q.difficulty ?? 1;
  const format = formatKey({ ...q, mode });
  const matches = history.filter(
    (x) =>
      x.topic === q.topic &&
      (x.difficulty ?? 1) === level &&
      formatKey(x) === format &&
      x.mode !== "mistakes",
  );
  const correct = matches.filter((x) => x.ok && x.ms > 0);
  const recent = correct.slice(-10);
  const avg = recent.length
    ? recent.reduce((sum, x) => sum + x.ms, 0) / recent.length
    : null;
  const best = correct.length ? Math.min(...correct.map((x) => x.ms)) : null;
  const [minimum, initial] = goalRange(q, format, extraTime);
  const ready = recent.length >= 3;
  const clean = matches.slice(-5).every((x) => x.ok);
  const target = ready
    ? Math.max(
        minimum,
        Math.min(initial, Math.round((avg / 1000) * (clean ? 0.95 : 1))),
      )
    : initial;
  return {
    best,
    avg,
    n: recent.length,
    target,
    minimum,
    source: ready ? "Personal goal" : "Suggested",
    retry: mode === "mistakes",
  };
}
export function performanceFor(plan, row) {
  const beat =
    row.ok &&
    row.ms > 0 &&
    !plan.retry &&
    plan.best !== null &&
    Math.round(row.ms / 100) < Math.round(plan.best / 100);
  const onPace = row.ok && row.ms <= plan.target * 1000;
  const delta =
    plan.avg == null
      ? null
      : Math.round(row.ms / 100) - Math.round(plan.avg / 100);
  const comparison =
    delta === null
      ? ""
      : delta === 0
        ? "Matched your average"
        : fmt(Math.abs(delta) * 100) +
          (delta < 0 ? " faster" : " slower") +
          " than your average";
  const title = !row.ok
    ? "Focus on accuracy"
    : beat
      ? "New personal best!"
      : plan.retry
        ? "Solved on review"
        : plan.best == null
          ? "First correct time"
          : onPace
            ? "Goal met"
            : "Correct";
  return { ...plan, ms: row.ms, ok: row.ok, beat, onPace, title, comparison };
}
export function report(p, compact = false) {
  if (!p) return "";
  if (compact)
    return `<b>${p.title} · ${fmt(p.ms)}</b> ${p.ok && p.comparison ? p.comparison : "Goal " + p.target + "s"}<br>`;
  const bar = (label, value, cls) =>
    `<div class="pBar"><span>${label}</span><div class="pRail"><div class="${cls}" style="width:${(100 * value) / Math.max(1, p.ms, p.avg ?? 0, p.target * 1000)}%"></div></div><b>${fmt(value)}</b></div>`;
  return `<div class="split"><strong>${p.beat ? icon("trophy") : ""} ${p.title}</strong>${bar("Your time", p.ms, "")}${p.avg != null ? bar("Your avg", p.avg, "average") : ""}${bar("Goal", p.target * 1000, "goal")}<small>${p.ok && p.comparison ? p.comparison + " · " : ""}${p.best != null ? "Prior best " + fmt(p.best) : "Correct answers set your baseline."}</small></div>`;
}
export function daily(db) {
  const count = db.history.filter((x) => x.date === day() && x.ok).length;
  const goal = db.dailyGoal || 10;
  const run = db.run || 0;
  return `<section class="daily"><div class="ring" style="--done:${Math.min(100, (count / goal) * 100)}%">${count >= goal ? icon("check") : icon("practice")}</div><div><b>${count} / ${goal} correct</b><small>${count >= goal ? "Daily goal met!" : "Today’s goal"}</small></div><div class="streakGoal"><b>${icon("flame")} ${run} in a row</b><small>${db.best ? db.best + 1 - run + " to beat " + db.best : "Set a streak record"}</small></div></section>`;
}
export function week(db) {
  const days = Array.from({ length: 7 }, (_, j) => {
    const d = new Date();
    d.setDate(d.getDate() + j - 6);
    const rows = db.history.filter((x) => x.date === day(d));
    return {
      label: d.toLocaleDateString("en", { weekday: "short" }),
      n: rows.filter((x) => x.ok).length,
    };
  });
  const high = Math.max(1, ...days.map((x) => x.n));
  return `<section class="panel"><div class="row"><h3>Last 7 days</h3><b>${days.reduce((n, d) => n + d.n, 0)} correct</b></div><div class="week">${days.map((d) => `<div><b>${d.n}</b><div style="height:${Math.max(3, (72 * d.n) / high)}px"></div><small>${d.label}</small></div>`).join("")}</div></section>`;
}
export function roundReport(rows) {
  const times = rows.map((r) => r.timing).filter(Boolean);
  if (!times.length) return "";
  const records = times.filter((t) => t.beat).length,
    met = times.filter((t) => t.onPace).length;
  return `<div class="recap"><b>${records ? icon("trophy") + " " + records + " new time record" + (records === 1 ? "" : "s") : "Pace check"}</b><div class="pRail"><div style="width:${(met / times.length) * 100}%"></div></div><small>${met} of ${times.length} correct within goal</small></div>`;
}
