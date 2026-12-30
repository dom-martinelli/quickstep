import { combineRounds } from "./rapid-records.js";
// Each writer owns one append-only sequence. Keep its counters even when
// individual rows age out of the rolling window. Never import a writer identity.
const categories = [
  "speed",
  "sets",
  "math",
  "workers",
  "average",
  "work",
  "changes",
  "prob",
  "logic",
  "data",
  "weighted",
  "code",
  "series",
  "deduction",
  "constraints",
  "riddle",
  "visual",
  "verbal",
  "interpret",
  "perception",
  "algorithm",
  "quick",
  "odd",
];
const modes = [
  "guided",
  "recognition",
  "mixed",
  "arithmetic",
  "assessment",
  "code",
  "sprint",
  "review",
  "rapid",
  "words",
  "puzzles",
  "numeric",
  "mistakes",
];
const confidence = ["", "Low", "Medium", "High"];
const kinds = [
  "comprehension",
  "concept",
  "arithmetic",
  "unknown",
  "constraint",
];
const MAX = 3000;
const encoder = new TextEncoder();
const hex = (bytes) =>
  Array.from(bytes, (x) => x.toString(16).padStart(2, "0")).join("");
const deviceId = () => hex(crypto.getRandomValues(new Uint8Array(12)));
async function digest(str) {
  return hex(
    new Uint8Array(await crypto.subtle.digest("SHA-256", encoder.encode(str))),
  );
}
const check = (
  ok,
  msg = "Invalid Quickstep backup. Choose an original export.",
) => {
  if (!ok) throw Error(msg);
};
const int = (value, max) =>
  Number.isSafeInteger(value) && value >= 0 && value <= max;
const order = (a, b) =>
  a.at - b.at ||
  (a.source < b.source ? -1 : a.source > b.source ? 1 : a.seq - b.seq);
function midnight(date) {
  const ms = Date.parse(date + "T00:00:00Z");
  check(
    typeof date === "string" &&
      /^\d{4}-\d\d-\d\d$/.test(date) &&
      Number.isFinite(ms) &&
      new Date(ms).toISOString().slice(0, 10) === date,
  );
  return ms;
}
export async function upgrade(db) {
  if (db.writer) return;
  db.writer = deviceId();
  db.totals = {};
  if (!db.history.length && !db.xp) return;
  // Identical copies of the old database share a read-only legacy prefix.
  const signature = JSON.stringify([db.xp, db.history]);
  const source = crypto.subtle
    ? (await digest(signature)).slice(0, 24)
    : deviceId();
  const correct = db.history.filter((x) => x.ok).length;
  const vanished = Math.max(0, db.xp / 10 - correct);
  db.totals[source] = [db.history.length + vanished, correct + vanished];
  db.history.forEach((r, i) =>
    Object.assign(r, {
      source,
      seq: i + 1 + vanished,
      at: midnight(r.date) + i,
    }),
  );
}
export function append(db, row, now = Date.now()) {
  const source = db.writer;
  const pair = (db.totals[source] ??= [0, 0]);
  if (row.ok) {
    pair[1]++;
    db.xp += 10;
  }
  Object.assign(row, {
    source,
    seq: ++pair[0],
    at: Math.max(now, db.history.at(-1)?.at + 1 || 0),
  });
  db.history.push(row);
  if (db.history.length > MAX) db.history.shift();
  if (!db.days.includes(row.date)) db.days.push(row.date);
}
const mask = (r) =>
  kinds.reduce((n, k, j) => n + (r.errors.includes(k) ? 1 << j : 0), 0);
function compact(r, source, day) {
  return [
    source,
    r.seq,
    r.at,
    day,
    categories.indexOf(r.topic),
    r.variant ?? -1,
    modes.indexOf(r.mode),
    mask(r),
    r.ms,
    confidence.indexOf(r.conf),
    ...(r.seed === undefined
      ? []
      : [
          r.seed,
          r.difficulty,
          +r.pad,
          +r.mc,
          modes.indexOf(r.retryMode ?? r.mode),
        ]),
  ];
}
export function snapshot(db) {
  const sources = Object.keys(db.totals).sort();
  const days = [...new Set(db.days)].sort();
  const byDay = new Map(days.map((d, i) => [d, i]));
  return {
    version: 1,
    rapidRuns: (db.rapidRuns ?? []).map((r) => [
      r.writer,
      r.start,
      r.limit,
      r.answered,
      r.score,
      r.ms,
    ]),
    days,
    totals: sources.map((k) => [k, ...db.totals[k]]),
    rows: db.history.map((r) =>
      compact(r, sources.indexOf(r.source), byDay.get(r.date)),
    ),
    best: db.best,
    sprint: db.sprint,
    sprintExtended: db.sprintExtended ?? null,
    level: db.level,
  };
}
function unpack(data) {
  check(data?.version === 1);
  const entries = data.rapidRuns ?? [];
  check(Array.isArray(entries) && entries.length <= 3004);
  const rapidRuns = entries.map((item) => {
    check(Array.isArray(item) && item.length === 6);
    const [writer, start, limit, answered, score, ms] = item;
    check(
      typeof writer === "string" &&
        /^[0-9a-f]{24}$/.test(writer) &&
        int(start, 8640000000000000) &&
        [120, 180].includes(limit) &&
        int(answered, 10) &&
        int(score, answered) &&
        (answered === 10 ? int(ms, limit * 1000) : ms === null),
    );
    return { writer, start, limit, answered, score, ms };
  });
  check(combineRounds(rapidRuns).length === rapidRuns.length);
  const sprintExtended = data.sprintExtended ?? null;
  check(sprintExtended === null || int(sprintExtended, 1e6));
  const { totals, rows, days, best, sprint, level } = data;
  check(
    Array.isArray(totals) &&
      totals.length <= 256 &&
      Array.isArray(rows) &&
      rows.length <= MAX,
  );
  check(
    Array.isArray(days) &&
      days.length <= 50000 &&
      new Set(days).size === days.length,
  );
  days.forEach(midnight);
  check(
    int(best, 1e9) && (sprint === null || int(sprint, 1e6)) && int(level, 8),
  );
  const counts = {},
    seen = new Set(),
    stats = {};
  for (const item of totals) {
    check(Array.isArray(item) && item.length === 3);
    const [k, n, c] = item;
    check(
      typeof k === "string" &&
        /^[0-9a-f]{24}$/.test(k) &&
        !counts[k] &&
        int(n, 1e9) &&
        int(c, n),
    );
    counts[k] = [n, c];
    stats[k] = [0, 0];
  }
  const history = rows.map((item) => {
    check(Array.isArray(item) && [10, 15].includes(item.length));
    const [src, seq, at, d, t, v, m, e, ms, f] = item;
    check(
      int(src, totals.length - 1) &&
        int(d, days.length - 1) &&
        int(t, categories.length - 1) &&
        int(m, modes.length - 1),
    );
    const source = totals[src][0],
      key = source + ":" + seq;
    check(int(seq, counts[source][0]) && seq > 0 && !seen.has(key));
    seen.add(key);
    check(
      int(at, 8640000000000000) &&
        int(ms, Number.MAX_SAFE_INTEGER) &&
        int(e, 31) &&
        int(f, 3) &&
        (v === -1 || int(v, 8)),
    );
    if (item.length === 15) {
      const maxVariant = [
        2, 2, 3, 2, 2, 3, 2, 2, 2, 2, 2, 8, 3, 3, 3, 5, 3, 3, 2, 3, 2, 5, 3,
      ][t];
      check(int(v, maxVariant));
    }
    if (item.length === 15)
      check(
        int(item[10], 4294967295) &&
          int(item[11], 2) &&
          int(item[12], 1) &&
          int(item[13], 1) &&
          int(item[14], modes.length - 1),
      );
    const ok = e === 0;
    stats[source][+ok]++;
    return {
      source,
      seq,
      at,
      date: days[d],
      topic: categories[t],
      variant: v === -1 ? undefined : v,
      mode: modes[m],
      ok,
      errors: kinds.filter((_, j) => e & (1 << j)),
      ms,
      conf: confidence[f],
      ...(item.length === 15
        ? {
            seed: item[10],
            difficulty: item[11],
            pad: !!item[12],
            mc: !!item[13],
            retryMode: modes[item[14]],
          }
        : {}),
    };
  });
  for (const [k, n, c] of totals)
    check(stats[k][1] <= c && stats[k][0] <= n - c);
  return {
    history,
    rapidRuns,
    totals: counts,
    days,
    best,
    sprint,
    sprintExtended,
    level,
  };
}
export function merge(local, data) {
  const remote = unpack(data);
  const totals = { ...local.totals };
  const conflict = "Conflicting answer history. Nothing was changed.";
  let added = 0;
  for (const [k, [n, c]] of Object.entries(remote.totals)) {
    const [old, right] = totals[k] || [0, 0];
    check(
      n === old
        ? c === right
        : n > old
          ? c >= right && c - right <= n - old
          : c <= right && right - c <= old - n,
      conflict,
    );
    if (n > old) {
      totals[k] = [n, c];
      added += n - old;
    }
  }
  check(Object.keys(totals).length <= 256);
  const map = new Map();
  for (const r of [...local.history, ...remote.history]) {
    const key = r.source + ":" + r.seq,
      prev = map.get(key);
    if (prev)
      check(
        JSON.stringify(compact(prev, 0, prev.date)) ===
          JSON.stringify(compact(r, 0, r.date)),
        conflict,
      );
    else map.set(key, r);
  }
  const history = [...map.values()].sort(order).slice(-MAX);
  let run = 0;
  for (let j = history.length - 1; j >= 0 && history[j].ok; j--) run++;
  const db = {
    ...local,
    rapidRuns: combineRounds(local.rapidRuns, remote.rapidRuns),
    history,
    totals,
    days: [...new Set([...local.days, ...remote.days])].sort(),
    xp: Object.values(totals).reduce((sum, pair) => sum + 10 * pair[1], 0),
    run: run === MAX ? Math.max(run, local.run) : run,
    best: Math.max(local.best, remote.best, run),
    sprint: Math.max(local.sprint || 0, remote.sprint || 0) || null,
    sprintExtended:
      Math.max(local.sprintExtended || 0, remote.sprintExtended || 0) || null,
    level: Math.max(local.level, remote.level),
  };
  return { db, added };
}
export const limit = 1200000;
export async function serialize(db) {
  const data = snapshot(db);
  unpack(data);
  return JSON.stringify({
    quickstep: 1,
    data,
    checksum: await digest(JSON.stringify(data)),
  });
}
export async function deserialize(text) {
  check(text.length <= limit);
  let payload;
  try {
    payload = JSON.parse(text);
  } catch {
    check(false);
  }
  check(
    payload?.quickstep === 1 &&
      payload.data &&
      typeof payload.checksum === "string",
  );
  check(
    (await digest(JSON.stringify(payload.data))) === payload.checksum,
    "Incomplete or altered backup. Export a fresh copy.",
  );
  unpack(payload.data);
  return payload.data;
}
async function transform(bytes, stream) {
  const reader = new Blob([bytes]).stream().pipeThrough(stream).getReader();
  let size = 0;
  const chunks = [];
  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    size += value.length;
    if (size > limit) {
      await reader.cancel();
      check(false);
    }
    chunks.push(value);
  }
  return new Uint8Array(await new Blob(chunks).arrayBuffer());
}
export async function frames(text) {
  const bytes = await transform(
    encoder.encode(text),
    new CompressionStream("gzip"),
  );
  let s = "";
  for (const x of bytes) s += String.fromCharCode(x);
  const parts = btoa(s).match(/.{1,360}/g);
  check(parts.length <= 512, "Use the file option for this large backup.");
  const batch = (await digest(text)).slice(0, 16);
  return parts.map(
    (part, j) => `QS1:${batch}:${j + 1}/${parts.length}:${part}`,
  );
}
export class Receiver {
  parts = new Map();
  async read(raw) {
    const match =
      /^QS1:([0-9a-f]{16}):([1-9]\d{0,2})\/([1-9]\d{0,2}):([A-Za-z0-9+/=]{1,360})$/.exec(
        raw,
      );
    check(match, "Scan a Quickstep progress code from the other device.");
    const [, id, j, n, part] = match;
    check(+n <= 512 && +j <= +n);
    if (!this.id) {
      this.id = id;
      this.n = +n;
    }
    check(
      this.id === id && this.n === +n,
      "Different transfer. Restart the scanner to switch backups.",
    );
    this.parts.set(+j, part);
    if (this.parts.size !== this.n) return null;
    const joined = Array.from({ length: this.n }, (_, i) =>
      this.parts.get(i + 1),
    ).join("");
    const bytes = Uint8Array.from(atob(joined), (c) => c.charCodeAt(0));
    const text = new TextDecoder().decode(
      await transform(bytes, new DecompressionStream("gzip")),
    );
    check((await digest(text)).startsWith(id));
    return deserialize(text);
  }
}
