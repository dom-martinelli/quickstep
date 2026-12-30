import { generate, quant, seeded, shuffle } from "./engine.js";
import { reasoning, extra, counts } from "./reasoning.js";
import { select, variantFor } from "./learning.js";
export const all = [...quant, ...Object.keys(extra)];
export const clockModes = ["sprint", "rapid", "words"];
export const levels = ["Foundation", "Standard", "Advanced"];
export function make(t, seed, d, v, mc = false) {
  return seeded(seed, () =>
    extra[t] ? reasoning(t, d, v) : generate(t, v, mc, t === "code" ? v : 0, d),
  );
}
// Generate once so skipping, reloading and revisiting preserve the same ten problems.
export function rapidDeck(difficulty = 1) {
  const d = Math.min(difficulty, 1);
  const sample = (topic, n, variants) =>
    shuffle(variants)
      .slice(0, n)
      .map((v) => [topic, v]);
  return shuffle([
    ...sample("quick", 3, [0, 1, 2, 3, 4, 5]),
    ...sample("odd", 2, [0, 1, 2, 3]),
    ...sample("math", 3, [0, 1, 2, 3]),
    ...sample("series", 1, [0, 1, 2, 3]),
    ...sample("perception", 1, [0, 1, 2]),
  ]).map(([topic, variant], index) => {
    const seed = Math.floor(Math.random() * 2 ** 32);
    const q = make(topic, seed, d, variant);
    return {
      number: index + 1,
      q: { ...q, seed, difficulty: d, mc: !!q.options, retryMode: "rapid" },
    };
  });
}
export function queue(db) {
  const seen = new Set(),
    list = [],
    cleared = new Set();
  for (const row of [...db.history].reverse()) {
    const id = [row.topic, row.variant, row.difficulty, row.seed ?? "old"].join(
      "/",
    );
    if (row.mode === "mistakes" && row.ok)
      cleared.add(row.topic + "/" + row.variant);
    if (
      !seen.has(id) &&
      !row.ok &&
      (row.seed !== undefined || !cleared.has(row.topic + "/" + row.variant))
    )
      list.push(row);
    seen.add(id);
  }
  return list;
}
export function draw(db, s) {
  const m = s.mode,
    h = db.history,
    seed = Math.floor(Math.random() * 4294967296);
  const old = m === "mistakes" ? s.retry[s.rows.length] : null;
  let d = old?.difficulty ?? (m === "puzzles" ? 2 : (db.difficulty ?? 1));
  const reasoningTopics = Object.keys(extra).filter(
    (t) => !["quick", "odd"].includes(t),
  );
  const pool =
    m === "words"
      ? ["verbal", "deduction", "constraints"]
      : m === "rapid"
        ? ["math", "perception", "series"]
        : m === "puzzles"
          ? reasoningTopics.filter((t) => t !== "perception")
          : m === "mixed" || m === "assessment"
            ? all
            : quant;
  const focus = [
    "mixed",
    "guided",
    "recognition",
    "numeric",
    "puzzles",
  ].includes(m)
    ? db.focus
    : "auto";
  if (m === "mixed" && ["quick", "odd"].includes(focus)) pool.push(focus);
  let t =
    old?.topic ??
    (m === "code"
      ? "code"
      : ["arithmetic", "sprint"].includes(m)
        ? "math"
        : select(h, focus, pool, m === "mixed"));
  if (m === "assessment") {
    if (!s.testOrder)
      s.testOrder = shuffle([
        ...shuffle(quant).slice(0, 5),
        ...shuffle(reasoningTopics).slice(0, 5),
      ]);
    t = s.testOrder[s.rows.length];
  }
  if (m === "recognition") d = Math.min(1, d);
  if (m === "arithmetic" || m === "sprint" || m === "rapid") d = Math.min(d, 1);
  let v = old
    ? old.variant
    : t === "code"
      ? (s.level ?? db.level)
      : d === 1 && m !== "assessment"
        ? variantFor(h, t)
        : undefined;
  if (t === "code") v = old?.variant ?? s.level ?? db.level;
  if (v === undefined)
    v = Math.floor(
      Math.random() *
        (counts[t] ??
          (d === 0
            ? t === "math"
              ? 2
              : 1
            : ["math", "work"].includes(t)
              ? 4
              : 3)),
    );
  const mc =
    old?.mc ??
    (m === "assessment" &&
      quant.includes(t) &&
      s.testOrder.filter((x) => quant.includes(x)).indexOf(t) % 2 === 1);
  const id = old?.seed ?? seed;
  const q = make(t, id, d, v, mc);
  return {
    ...q,
    retryMode: old?.retryMode ?? old?.mode ?? m,
    seed: id,
    difficulty: d,
    mc,
    variant: t === "code" ? v : q.variant,
  };
}

// Ignore shuffled answer choices when deciding whether the problem is new.
export function problemKey(q) {
  if (q.topic === "odd")
    return JSON.stringify([q.prompt, [...q.options].sort()]);
  // Changing only the names or sufficiency statements can leave the numbers unchanged.
  if (
    (q.topic === "interpret" && q.variant === 1) ||
    (q.topic === "verbal" && q.variant >= 2)
  )
    return q.prompt.match(/\d+/g).join("/");
  return JSON.stringify([q.prompt, q.code, q.table, q.art]);
}
export function similar(
  source,
  recent = [],
  start = Math.floor(Math.random() * 2 ** 32),
) {
  const { topic, difficulty, variant, mc, retryMode } = source;
  const current = problemKey(source);
  const symbols = (code) => code?.match(/[◇⊙△]/g)?.join("");
  let fallback,
    best = -1;
  for (let j = 0; j < 128; j++) {
    const seed = (start + Math.imul(j, 0x9e3779b9)) >>> 0;
    const q = make(topic, seed, difficulty, variant, mc);
    const key = problemKey(q);
    if (
      key === current ||
      seed === source.seed ||
      symbols(q.code) !== symbols(source.code)
    )
      continue;
    // Some conceptual questions always have the same correct strategy.
    const score =
      2 * Number(!recent.includes(key)) + Number(q.answer !== source.answer);
    if (score > best) {
      fallback = { ...q, seed, difficulty, variant, mc, retryMode };
      best = score;
    }
    if (score === 3 || (j >= 8 && best >= 2)) break;
  }
  return fallback;
}
