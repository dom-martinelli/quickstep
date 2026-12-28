import test from "node:test";
import assert from "node:assert/strict";
import { make, similar, problemKey, all } from "../round.js";
import { counts } from "../reasoning.js";
import { example } from "../explain.js";
test("same template and answer format with fresh inputs, reproducible from stored seed", () => {
  for (const topic of [...all, "code"]) {
    const variants =
      counts[topic] ??
      (topic === "code" ? 9 : ["work", "math"].includes(topic) ? 4 : 3);
    for (let v = 0; v < variants; v++)
      for (let d = 0; d <= 2; d++) {
        const mc = !counts[topic] && topic !== "code" && v % 2 === 0;
        let q = {
          ...make(topic, 7575, d, v, mc),
          difficulty: d,
          mc,
          seed: 7575,
          retryMode: "mixed",
        };
        if (topic === "code") q.variant = v;
        for (let i = 0; i < 4; i++) {
          const next = similar(q, [], i * 345124);
          assert.ok(next, topic + " " + v + " " + d);
          assert.notEqual(problemKey(q), problemKey(next));
          for (const key of [
            "topic",
            "variant",
            "difficulty",
            "mc",
            "retryMode",
            "level",
          ])
            assert.equal(next[key], q[key]);
          assert.equal(!!next.options, !!q.options);
          assert.equal(
            next.answer,
            make(topic, next.seed, d, next.variant, mc).answer,
          );
          if (topic === "code")
            assert.deepEqual(next.code.match(/[◇⊙△]/g), q.code.match(/[◇⊙△]/g));
          q = next;
        }
      }
  }
});
test("repeat the stopped van problem without recycling recent examples", () => {
  const recent = [];
  let q = { ...example(), variant: 0, retryMode: "guided", mc: false };
  for (let j = 0; j < 12; j++) {
    const next = similar(q, recent, j * 9876);
    assert.match(next.prompt, /stops for one hour/);
    assert.notEqual(next.answer, q.answer);
    assert.equal(next.retryMode, "guided");
    assert.ok(!recent.includes(problemKey(next)));
    recent.push(problemKey(q));
    q = next;
  }
});
