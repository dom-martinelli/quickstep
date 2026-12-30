import test from "node:test";
import assert from "node:assert/strict";
import { roundSeconds, pace, performanceFor, fmt } from "../pace.js";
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
  assert.equal(p.target, 12);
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
  assert.equal(p.avg, 20000);
  assert.equal(p.target, 12);
  assert.equal(fmt(73620), "1:13.6");
});
test("time and a half applies once to each round clock", () => {
  for (const [mode, seconds] of Object.entries({
    rapid: 120,
    sprint: 120,
    words: 300,
    assessment: 600,
    mixed: 0,
  })) {
    assert.equal(roundSeconds(mode, false), seconds);
    assert.equal(roundSeconds(mode, true), seconds * 1.5);
  }
});
test("accommodated practice starts at the upper goal and stops at the lower bound", () => {
  for (const [topic, [min, max]] of Object.entries({
    speed: [90, 120],
    sets: [90, 120],
    math: [18, 18],
    workers: [75, 105],
    work: [120, 150],
    prob: [90, 120],
    series: [40, 60],
    deduction: [60, 90],
    constraints: [150, 180],
    riddle: [120, 180],
  })) {
    const row = { ...q, topic, mode: "mixed" };
    assert.equal(pace([], row, "mixed", true).target, max);
    assert.equal(pace([row, row, row], row, "mixed", true).target, min);
    assert.equal(pace([], row, "mixed", false).target, Math.round(max / 1.5));
  }
  const speed = { ...q, topic: "speed", mode: "mixed", ms: 110000 };
  const recent = Array(5).fill(speed);
  assert.equal(pace(recent, speed, "mixed", true).target, 105);
  assert.equal(
    pace([...recent, { ...speed, ok: false }], speed, "mixed", true).target,
    110,
  );
  const advanced = { ...speed, difficulty: 2 };
  assert.equal(pace([], advanced, "mixed", true).target, 240);
  assert.equal(
    pace(Array(5).fill(advanced), advanced, "mixed", true).target,
    150,
  );
  assert.equal(pace([], advanced, "guided", true).target, 396);
});
