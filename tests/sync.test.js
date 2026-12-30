import { test } from "node:test";
import assert from "node:assert/strict";
import {
  append,
  upgrade,
  merge,
  snapshot,
  serialize,
  deserialize,
  frames,
  Receiver,
} from "../sync.js";
const date = "2026-02-15",
  time = Date.parse(date);
const answer = (ok = true) => ({
  topic: "speed",
  variant: 1,
  mode: "guided",
  ok,
  errors: ok ? [] : ["concept", "arithmetic"],
  conf: "Low",
  ms: 8500,
  date,
});
async function fresh(overrides = {}) {
  const db = {
    history: [],
    xp: 0,
    level: 0,
    run: 0,
    best: 0,
    sprint: null,
    days: [],
    ...overrides,
  };
  await upgrade(db);
  return db;
}
test("two writers, repeated backups, simultaneous answers, local preferences and best scores", async () => {
  let a = await fresh({ level: 4, focus: "math", sprint: 10, best: 4 }),
    b = await fresh({ level: 2, focus: "logic", sprint: 20, best: 6 });
  append(a, answer(), time);
  append(a, answer(false), time + 1);
  append(b, answer(), time);
  const stale = await serialize(a);
  const received = merge(b, await deserialize(stale));
  assert.equal(received.added, 2);
  b = received.db;
  assert.equal(b.xp, 20);
  assert.equal(b.history.length, 3);
  assert.equal(b.focus, "logic");
  assert.equal(b.best, 6);
  assert.equal(b.level, 4);
  assert.deepEqual(b.days, [date]);
  a = merge(a, snapshot(b)).db;
  assert.equal(a.focus, "math");
  assert.equal(a.sprint, 20);
  assert.deepEqual(snapshot(a), snapshot(b));
  append(a, answer(), time + 2);
  append(b, answer(), time + 3);
  b = merge(b, snapshot(a)).db;
  a = merge(a, snapshot(b)).db;
  assert.deepEqual(snapshot(a), snapshot(b));
  assert.equal(a.xp, 40);
  assert.equal(a.history.length, 5);
  assert.equal(merge(b, await deserialize(stale)).added, 0);
  assert.deepEqual(snapshot(merge(a, snapshot(b)).db), snapshot(b));
});
test("legacy migration keeps lifetime XP, repeated same-day answers and copied old histories", async () => {
  const old = {
    xp: 90000,
    history: [answer(), answer(), answer(false)],
    days: [date],
    run: 0,
    best: 90,
  };
  const a = await fresh(structuredClone(old)),
    b = await fresh(structuredClone(old));
  const joined = merge(a, snapshot(b)).db;
  assert.equal(joined.xp, old.xp);
  assert.equal(joined.history.length, 3);
  assert.notEqual(a.writer, b.writer);
  assert.deepEqual(snapshot(a), snapshot(joined));
});
test("old imports do not revive pruned answers or inflate lifetime XP", async () => {
  const a = await fresh(),
    b = await fresh();
  for (let i = 0; i < 1499; i++) append(a, answer(), time + i);
  const old = snapshot(a);
  for (let i = 1499; i < 5000; i++) append(a, answer(i % 2 === 1), time + i);
  for (let i = 0; i < 3000; i++) append(b, answer(), time + 2 * i);
  const ab = merge(a, snapshot(b)).db,
    ba = merge(b, snapshot(a)).db;
  assert.equal(ab.history.length, 3000);
  assert.equal(ab.xp, a.xp + b.xp);
  assert.deepEqual(snapshot(ab), snapshot(ba));
  assert.deepEqual(snapshot(merge(ab, old).db), snapshot(ab));
});
test("multi-part QR works out of order, tolerates repeats and rejects unrelated transfers", async () => {
  const a = await fresh(),
    r = new Receiver();
  const other = await frames(await serialize(a));
  for (let j = 0; j < 300; j++)
    append(a, { ...answer(j % 2 === 0), ms: j * 33 }, time + j);
  const codes = await frames(await serialize(a));
  assert.ok(codes.length > 1);
  assert.equal(await r.read(codes.at(-1)), null);
  await assert.rejects(r.read(other[0]));
  let data;
  for (const code of codes.reverse()) data = await r.read(code);
  assert.deepEqual(data, snapshot(a));
  const fileCopy = merge(await fresh(), data).db;
  assert.equal(merge(fileCopy, await deserialize(await serialize(a))).added, 0);
});
test("bad files, tampering, conflicting IDs and stale metadata do not change local data", async () => {
  const a = await fresh();
  append(a, answer(), time);
  const original = await serialize(a),
    bad = snapshot(a);
  bad.rows[0][8]++;
  assert.throws(() => merge(a, bad));
  bad.rows[0][4] = "<script>";
  assert.throws(() => merge(a, bad));
  await assert.rejects(deserialize("not a backup"));
  await assert.rejects(deserialize(original.replace('"best":0', '"best":9')));
  assert.equal(await serialize(a), original);
});
test("sprint record durations stay separate across new and legacy backups", async () => {
  const a = await fresh({ sprint: 8, sprintExtended: 15, extraTime: true });
  const b = await fresh({ sprint: 9, sprintExtended: 11, extraTime: false });
  const joined = merge(b, await deserialize(await serialize(a))).db;
  assert.equal(joined.sprint, 9);
  assert.equal(joined.sprintExtended, 15);
  assert.equal(joined.extraTime, false);
  const legacy = snapshot(a);
  delete legacy.sprintExtended;
  assert.equal(merge(joined, legacy).db.sprintExtended, 15);
  assert.throws(() => merge(joined, { ...legacy, sprintExtended: -1 }));
});
