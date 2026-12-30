import test from "node:test";
import assert from "node:assert/strict";
import { rapidDeck, make, draw, queue } from "../round.js";
import { append, upgrade, snapshot, merge } from "../sync.js";

test("rapid fire has ten distinct templates and a guaranteed mix", () => {
  for (let j = 0; j < 100; j++) {
    const deck = rapidDeck(j % 3);
    assert.equal(deck.length, 10);
    assert.equal(new Set(deck.map(({ q }) => q.topic + q.variant)).size, 10);
    for (const [topic, n] of Object.entries({
      quick: 3,
      odd: 2,
      math: 3,
      series: 1,
      perception: 1,
    }))
      assert.equal(deck.filter(({ q }) => q.topic === topic).length, n);
  }
});
test("short answers and odd-one-out choices follow the printed rule", () => {
  for (let j = 0; j < 150; j++) {
    for (let v = 0; v < 6; v++) {
      const q = make("quick", j * 93731, j % 2, v);
      const [a, b, c, d] = q.prompt.match(/\d+/g).map(Number);
      assert.equal(
        q.answer,
        [
          (b * c) / a,
          a - b * c,
          Math.ceil(b / a),
          (c - a) * 60 + d - b,
          a + b - c,
          (a * b) / c,
        ][v],
      );
    }
    for (let v = 0; v < 4; v++) {
      const q = make("odd", j * 53191, j % 2, v);
      const k = Number(q.prompt.match(/\d+/)?.[0]);
      const out = q.options.filter(
        (n) =>
          [
            Math.sqrt(n) % 1 !== 0,
            n % k !== 0,
            String(n)[0] !== String(n).at(-1),
            [...String(n)].reduce((s, x) => s + Number(x), 0) !== k,
          ][v],
      );
      assert.deepEqual(out, [q.answer]);
    }
  }
});
test("rapid misses survive backup merge and replay exactly", async () => {
  const db = () => ({
    history: [],
    days: [],
    best: 0,
    level: 0,
    sprint: null,
    xp: 0,
  });
  const a = db(),
    b = db();
  await upgrade(a);
  await upgrade(b);
  const deck = rapidDeck();
  for (const { q } of deck)
    append(a, {
      topic: q.topic,
      variant: q.variant,
      difficulty: q.difficulty,
      seed: q.seed,
      mc: q.mc,
      retryMode: "rapid",
      mode: "rapid",
      ok: false,
      errors: ["unknown"],
      pad: false,
      ms: 5000,
      conf: "",
      date: "2026-12-01",
    });
  const merged = merge(b, snapshot(a)).db;
  const retry = queue(merged);
  assert.equal(retry.length, 10);
  for (const row of retry)
    assert.deepEqual(
      draw(merged, { mode: "mistakes", rows: [], retry: [row] }),
      deck.find(({ q }) => q.topic === row.topic && q.variant === row.variant)
        .q,
    );
});
