import test from "node:test";
import assert from "node:assert/strict";
import { make } from "../round.js";
import { counts } from "../reasoning.js";
import { quant } from "../engine.js";
import { frames, journey, example } from "../explain.js";
test("courier has 5 hours head start, van stops for one hour and meets at km 480", () => {
  const q = example(),
    xs = journey(q);
  assert.equal(q.answer, 48);
  assert.equal(xs.length, 17);
  assert.equal(xs[5].courier, 150);
  assert.equal(xs[5].van, 0);
  assert.equal(xs[10].van, xs[11].van);
  assert.equal(xs[16].van, 480);
  assert.equal(xs[16].courier, 480);
  assert.equal(xs[16].driven, 10);
});
test("walkthroughs use generated questions across every family and difficulty", () => {
  for (const t of [...quant, ...Object.keys(counts), "code"]) {
    for (
      let v = 0;
      v <
      (counts[t] ?? (t === "code" ? 9 : ["math", "work"].includes(t) ? 4 : 3));
      v++
    ) {
      for (let i = 0; i < 24; i++) {
        const q = make(t, i * 975431, i % 3, v);
        const xs = frames(q);
        assert.ok(xs.length);
        for (const p of xs) {
          assert.ok(p.art && p.title && p.text);
          assert.doesNotMatch(
            JSON.stringify(p),
            /NaN|undefined|Infinity/,
            JSON.stringify(q),
          );
        }
        if (t === "speed" && i % 3 === 2) {
          const end = xs.at(-1);
          assert.equal(end.courier, end.van);
          assert.equal(end.van / end.driven, q.answer);
        }
        if (t === "algorithm" && v === 0)
          assert.equal(xs.length, Math.log2(+q.prompt.match(/\d+/)[0] + 1));
      }
    }
  }
});
