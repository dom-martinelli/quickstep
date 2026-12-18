import { quant } from "./engine.js";
export const weights = {
  speed: 4,
  sets: 4,
  math: 4,
  workers: 4,
  weighted: 0.55,
  code: 0.5,
};
export function stats(rows) {
  const count = rows.length,
    correct = rows.filter((x) => x.ok).length;
  return {
    count,
    correct,
    accuracy: count ? Math.round((correct * 100) / count) : null,
    seconds: count
      ? Math.round(rows.reduce((a, x) => a + x.ms, 0) / count / 100) / 10
      : null,
  };
}
export function mastery(rows) {
  const recent = rows.slice(-8);
  if (
    recent.length >= 6 &&
    recent.filter((x) => x.ok).length >= recent.length - 1 &&
    recent.filter((x) => x.ok && !["guided", "recognition"].includes(x.mode))
      .length >= 3
  )
    return "Mastered";
  if (recent.filter((x) => x.ok).length >= 3) return "Building";
  return rows.length ? "Learning" : "New";
}
export function select(history, focus, allowed = quant, review = true) {
  if (allowed.includes(focus)) return focus;
  const pool = allowed.map((k) => {
    const rows = history.filter((x) => x.topic === k),
      recent = rows.slice(-6);
    const since =
      history.length - 1 - history.findLastIndex((x) => x.topic === k);
    const needs = recent.reduce(
      (s, x) =>
        s +
        (!x.ok ? 2 : 0) +
        (x.conf === "Low" ? 0.6 : 0) +
        (x.ms > 45000 ? 0.35 : 0),
      0,
    );
    const mastered = mastery(rows) === "Mastered";
    const weight =
      (weights[k] || 2) *
      (1 + needs / (recent.length || 1)) *
      (mastered ? 0.15 : 1) *
      (since === 0 ? 0.05 : since < 3 ? 0.55 : 1);
    return { k, weight, due: mastered && since >= 15, since };
  });
  const due = pool.filter((x) => x.due).sort((a, b) => b.since - a.since)[0];
  if (due && review) return due.k;
  let t = Math.random() * pool.reduce((s, x) => s + x.weight, 0);
  return pool.find((x) => (t -= x.weight) <= 0)?.k || pool[0].k;
}
export function streak(days) {
  const date = new Date();
  let n = 0;
  if (!days.includes(day(date))) date.setDate(date.getDate() - 1);
  while (days.includes(day(date))) {
    n++;
    date.setDate(date.getDate() - 1);
  }
  return n;
}
export const day = (d = new Date()) =>
  [d.getFullYear(), d.getMonth() + 1, d.getDate()].join("-");

// Pick a recently missed template for extra reps, while keeping some questions random.
export function variantFor(history, topic) {
  const last = history.filter((x) => x.topic === topic).slice(-10);
  const misses = last.filter((x) => !x.ok && x.variant !== undefined);
  if (misses.length && Math.random() < 0.42)
    return misses[Math.floor(Math.random() * misses.length)].variant;
}
