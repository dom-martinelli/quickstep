import test from "node:test";
import assert from "node:assert/strict";
import { pace, performanceFor, fmt } from "../pace.js";
const q = {
  topic: "math",
  difficulty: 1,
  mode: "arithmetic",
  ok: true,
  ms: 10000,
};
test("pace excludes incorrect, other methods, levels, topics and retries", () => {
  const h = [
    q,
    q,
    q,
    { ...q, ok: false, ms: 400 },
    { ...q, mode: "mistakes", ms: 600 },
    { ...q, mode: "guided", ms: 30000 },
    { ...q, topic: "average", ms: 12000 },
    { ...q, difficulty: 2, ms: 16000 },
    { ...q, mc: true, ms: 500 },
  ];
  const p = pace(h, q, "arithmetic");
  assert.equal(p.n, 3);
  assert.equal(p.avg, 10000);
  assert.equal(p.best, 10000);
  assert.equal(p.source, "Personal goal");
  assert.equal(pace(h, q, "arithmetic", 7.8).target, 7);
});
test("records require correct independent answers and a visible improvement", () => {
  const p = pace([q], q, "arithmetic");
  for (const [ms, ok, beat] of [
    [500, true, true],
    [9999, true, false],
    [200, false, false],
    [11000, true, false],
  ]) {
    assert.equal(performanceFor(p, { ms, ok }).beat, beat);
  }
  assert.equal(
    performanceFor(pace([q], q, "mistakes"), { ok: true, ms: 500 }).beat,
    false,
  );
  assert.equal(performanceFor(pace([], q, "arithmetic"), q).beat, false);
});
test("average uses last 10, record includes older correct answers", () => {
  const p = pace(
    [{ ...q, ms: 7000 }, ...Array(10).fill({ ...q, ms: 20000 })],
    q,
    "arithmetic",
  );
  assert.equal(p.avg, 20000);
  assert.equal(p.best, 7000);
  assert.equal(p.target, 19);
  assert.equal(fmt(73620), "1:13.6");
});
