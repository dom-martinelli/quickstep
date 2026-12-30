import test from "node:test";
import assert from "node:assert/strict";
import { records, saveRapid, combineRounds } from "../rapid-records.js";
import { serialize, deserialize, merge, upgrade, snapshot } from "../sync.js";
async function fresh() {
  const db = { history: [], days: [], best: 0, level: 0, sprint: null, xp: 0 };
  await upgrade(db);
  return db;
}
const round = (start, score, n = 10, limit = 180) => ({
  mode: "rapid",
  deck: [],
  limit,
  deadline: start + limit * 1000,
  rows: Array.from({ length: n }, (_, i) => ({ seed: i, ok: i < score })),
});
test("score first, finish time breaks ties, timeouts aren't finishes", async () => {
  const db = await fresh();
  const timeout = round(100, 8, 8);
  saveRapid(db, timeout, 220000);
  assert.equal(records(db.rapidRuns, 180).fastest, null);
  assert.equal(saveRapid(db, timeout, 220001), false);
  saveRapid(db, round(300000, 8), 450000);
  saveRapid(db, round(600000, 8), 730000);
  saveRapid(db, round(900000, 7), 980000);
  saveRapid(db, round(1200000, 10, 10, 120), 1260000);
  const { best, fastest, list } = records(db.rapidRuns, 180);
  assert.equal(list.length, 4);
  assert.equal(best.ms, 130000);
  assert.equal(fastest.ms, 80000);
  assert.equal(records(db.rapidRuns, 120).best.score, 10);
});
test("a prior saved result requires verifiable timing", async () => {
  const db = await fresh(),
    r = round(100000, 9);
  assert.equal(saveRapid(db, r), false);
  db.history.push({ mode: "rapid", source: db.writer, seed: 9, at: 224000 });
  assert.equal(saveRapid(db, r), true);
  assert.equal(r.rapidResult.ms, 124000);
  assert.equal(
    saveRapid(db, { ...r, deck: undefined, rapidResult: null }),
    false,
  );
});
test("merges are symmetric and idempotent across devices, old backups and repeated transfers", async () => {
  const a = await fresh(),
    b = await fresh();
  saveRapid(a, round(100, 7), 100100);
  saveRapid(b, round(100, 9), 90100);
  const old = snapshot(a);
  delete old.rapidRuns;
  const ab = merge(a, await deserialize(await serialize(b))).db;
  const ba = merge(b, snapshot(a)).db;
  assert.deepEqual(ab.rapidRuns, ba.rapidRuns);
  assert.equal(merge(ab, snapshot(a)).db.rapidRuns.length, 2);
  assert.equal(merge(ab, old).db.rapidRuns.length, 2);
  for (const index of [1, 2, 3, 4, 5]) {
    const bad = snapshot(a);
    bad.rapidRuns[0][index] = -1;
    assert.throws(() => merge(b, bad));
  }
  const conflict = snapshot(a);
  conflict.rapidRuns[0][4] = 1;
  assert.throws(() => merge(a, conflict));
});
test("older high scores and fastest finishes survive rolling history", () => {
  const rows = Array.from({ length: 3010 }, (_, start) => ({
    writer: "a",
    start,
    limit: 180,
    score: start === 0 ? 10 : 6,
    ms: start === 1 ? 3000 : 9000,
  }));
  const kept = combineRounds(rows);
  assert.equal(kept.length, 3002);
  assert.deepEqual(combineRounds(kept, rows), kept);
});
