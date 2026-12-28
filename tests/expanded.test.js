import { test } from "node:test";
import assert from "node:assert/strict";
import { make, queue, draw } from "../round.js";
import { quant, parse, validate } from "../engine.js";
import { counts } from "../reasoning.js";
import {
  upgrade,
  append,
  snapshot,
  merge,
  serialize,
  deserialize,
} from "../sync.js";
function verify(q) {
  assert.ok(q.tip && q.answer !== undefined);
  validate(q);
  if (q.options)
    assert.equal(q.options.filter((o) => o === q.answer).length, 1);
  if (q.figures) assert.equal(new Set(q.figures).size, 4);
}
for (const [topic, count] of Object.entries(counts)) {
  test("verified choices and deterministic replay for " + topic, () => {
    for (let v = 0; v < count; v++)
      for (let j = 0; j < 60; j++) {
        const seed = j * 356821;
        const q = make(topic, seed, j % 3, v);
        verify(q);
        assert.deepEqual(make(topic, seed, j % 3, v), q);
        if (topic === "series") {
          const x = q.prompt
            .split("\n")[1]
            .split(" · ")
            .map((a) => (a === "?" ? q.answer : +a));
          for (let i = 3; i < x.length; i++) {
            if (v === 0)
              assert.equal(
                i % 2 ? x[i] - x[i - 1] : x[i] / x[i - 1],
                i % 2 ? x[1] - x[0] : x[2] / x[1],
              );
            if (v === 1)
              assert.equal(
                x[i] - 2 * x[i - 1] + x[i - 2],
                x[2] - 2 * x[1] + x[0],
              );
            if (v === 2)
              assert.equal(x[i] - x[i - 1] - x[i - 2], x[2] - x[1] - x[0]);
            if (v === 3 && i >= 4)
              assert.equal(x[i] - x[i - 2], x[i - 2] - x[i - 4]);
          }
        }
        if (topic === "perception" && v < 3)
          assert.equal(q.answer, q.prompt.split("\n")[1]);
        if (topic === "riddle" && v === 5) {
          const [n, a, x, b, y] = q.prompt.match(/\d+/g).map(Number);
          let best = 0;
          for (let i = 0; i * a <= n; i++)
            for (let k = 0; i * a + k * b <= n; k++)
              best = Math.max(best, i * x + k * y);
          assert.equal(best, q.answer);
        }
      }
  });
}
test("advanced answers reconstructed from printed facts", () => {
  for (const topic of quant)
    for (let j = 0; j < 200; j++) {
      const q = make(topic, j * 338917, 2, 0, true);
      verify(q);
      const [a, b, c, d, e] = q.prompt.match(/\d+(?:\.\d+)?/g).map(Number);
      const ans = parse(q.answer);
      const expected = {
        speed: (a * (b + c)) / (c - 1),
        average: (b - d) / (b / a - c / 60 - e),
        workers: (a * (b - c)) / (b - c - d) - a,
        work: a - (c - a * b) / d,
        sets: 2 * (a - c) - d - e,
        math: b * 2,
        changes: (d - c) / ((1 + a / 100) * (1 - b / 100)),
        prob: (2 * a * b) / ((a + b) * (a + b - 1)),
        weighted: ((b + d) * a - b * c) / d,
        logic: Array.from({ length: 90 }, (_, i) => i + 10).find(
          (x) =>
            Math.floor(x / 10) + (x % 10) === a &&
            x - ((x % 10) * 10 + Math.floor(x / 10)) === b,
        ),
        data: q.table ? (a - b * q.table[1][1]) / q.table[2][1] : null,
      }[topic];
      assert.ok(Math.abs(ans - expected) < 1e-8, JSON.stringify([q, expected]));
    }
});
test("advanced fictional rules agree with independent traces", () => {
  for (let j = 0; j < 200; j++)
    for (let level = 5; level < 9; level++) {
      const q = make("code", j * 17491, 2, level);
      verify(q);
      const [a, b, c] = q.code.match(/\d+/g).map(Number);
      let x = a,
        y = b;
      if (level === 5) {
        for (let i = 0; i < c; i++) [x, y] = [y, x + y];
        assert.equal(y, q.answer);
      }
      if (level === 6) {
        for (let i = 0; i < b; i++) x += x % 2 ? c : x > c ? -1 : 3;
        assert.equal(x, q.answer);
      }
      if (level === 7) assert.equal(q.answer, 2 * a + b * c + 1);
      if (level === 8)
        assert.equal(q.answer, q.code.split("]")[0].split(",").length);
    }
});
test("sync preserves exact review and pad flag, excludes notes and resolves a successful retry", async () => {
  const base = () => ({
    history: [],
    days: [],
    best: 0,
    level: 0,
    sprint: null,
    xp: 0,
  });
  const a = base(),
    b = base();
  await upgrade(a);
  await upgrade(b);
  const q = draw({ ...a, focus: "visual" }, { mode: "mixed", rows: [] });
  append(a, {
    topic: q.topic,
    seed: q.seed,
    variant: q.variant,
    difficulty: q.difficulty,
    mc: q.mc,
    pad: true,
    mode: "mixed",
    ok: false,
    errors: ["unknown"],
    ms: 300,
    conf: "",
    date: "2026-12-19",
  });
  a.s = { pad: { text: "never share" } };
  const text = await serialize(a);
  assert.ok(!text.includes("never share"));
  const db = merge(b, await deserialize(text)).db;
  assert.equal(db.history[0].pad, true);
  const retry = draw(db, { mode: "mistakes", rows: [], retry: queue(db) });
  assert.deepEqual(retry, q);
  append(db, {
    ...db.history[0],
    ok: true,
    errors: [],
    pad: false,
    mode: "mistakes",
  });
  assert.deepEqual(queue(merge(a, snapshot(db)).db), []);
});
