import { test } from "node:test";
import assert from "node:assert/strict";
import { generate, validate, quant, parse, equal } from "../engine.js";
import { execute } from "../program.js";
import { mastery, select, stats, weights } from "../learning.js";

// Reconstruct each solution from the displayed quantities, without using the answer key or step values.
function independent(q) {
  const v = q.variant;
  const [a, b, c, d] = q.prompt.match(/\d+/g)?.map(Number) || [];
  switch (q.topic) {
    case "speed":
      return v === 2 ? (a * b) / (c - a) : v === 1 ? b / (a - c) : a / (b + c);
    case "average":
      return v === 2 ? 2 / (1 / b + 1 / c) : (a * b + c * d) / (b + d);
    case "sets":
      return v === 0 ? a + b - c : v === 1 ? c + d + b - a : a + b - 2 * c;
    case "workers":
      return (a * b) / c;
    case "work":
      return [
        c / (a + b),
        (c - a * d) / (a + b),
        (c - (a + b) * d) / a,
        1 / (1 / a + 1 / b),
      ][v];
    case "math":
      return [a / b, a * b, (a * c) / b, (a * b) / 100][v];
    case "changes":
      return (
        a * (1 + (v === 2 ? -b : b) / 100) * (1 + (v === 2 ? c : -c) / 100)
      );
    case "weighted":
      return (a * b + c * d) / (a + c);
    case "prob":
      return (
        (a / (a + b)) * [a / (a + b), (a - 1) / (a + b - 1), b / (a + b - 1)][v]
      );
    case "logic":
      return v === 0 ? 3 * d - 3 * c + b : (c - b) / a;
    case "data": {
      const [A, B] = q.table.slice(1).map(([, m, h, n]) => m * h * n);
      return [A, A + B, B][v];
    }
    default:
      throw Error(q.topic);
  }
}
for (const topic of quant)
  test(topic + " templates, steps and multiple choice", () => {
    for (let j = 0; j < 1000; j++) {
      const q = generate(
        topic,
        j % (["math", "work"].includes(topic) ? 4 : 3),
        true,
      );
      const expected = independent(q);
      assert.ok(Math.abs(parse(q.answer) - expected) < 1e-8, JSON.stringify(q));
      assert.equal(q.options.length, 4);
      assert.equal(q.options.filter((x) => equal(x, expected)).length, 1);
      assert.equal(new Set(q.options.map(parse)).size, 4);
      assert.equal(new Set(q.method.options).size, 4);
      assert.equal(
        q.method.options.filter((x) => x === q.method.answer).length,
        1,
      );
      assert.ok(q.steps.every((s) => Number.isFinite(parse(s.answer))));
      assert.ok(q.tip);
      if (q.venn) assert.ok(q.venn.every((x) => x > 0));
    }
  });
test("equivalent fractions, comma decimal and rejected malformed entries", () => {
  assert.ok(equal("3/4", "0,75"));
  assert.ok(equal("2 / 3", "4/6"));
  for (const x of ["", "3/0", "1/2/3", "1e0", "1+0", "<b>1</b>"])
    assert.ok(!Number.isFinite(parse(x)));
  assert.throws(() =>
    validate({ answer: "1/2", options: ["1/2", "0.5", "1/3", "1/4"] }),
  );
  assert.throws(() => validate({ answer: 1, options: [2, 3, 4, 5] }));
});
test("operator semantics and branch reevaluation", () => {
  const run = (lines) => execute({ start: 2, list: [], lines }).x;
  assert.equal(run([["◇", 3]]), 7);
  assert.equal(run([["⊙", 3]]), 10);
  assert.equal(run([["△", 3]]), 7);
  assert.equal(run([["repeat", 3, [["if even", [["◇", 1]], [["⊙", 2]]]]]]), 29);
  assert.throws(() => run([["take first"]]));
  assert.throws(() => run([["undefined", 2]]));
});
test("list execution, mutation and original input", () => {
  const list = [2, 5, 8];
  const result = execute({
    start: 7,
    list,
    lines: [
      ["repeat", 2, [["take first"], ["◇", 1], ["append x"]]],
      ["reverse"],
      ["add first"],
    ],
  });
  assert.deepEqual(list, [2, 5, 8]);
  assert.deepEqual(result.list, [11, 5, 8]);
  assert.equal(result.x, 22);
});
test("generated code matches the visible program", () => {
  for (let j = 0; j < 1000; j++) {
    const q = generate("code", 0, false, j % 5);
    const lines = q.code.split("\n");
    let x = +lines.shift().split(" = ")[1];
    let list = lines[0].startsWith("list")
      ? JSON.parse(lines.shift().slice(7))
      : [];
    const op = (l) => {
      let [, symbol, n] = l.match(/← x (.) (\d+)/);
      return symbol === "△"
        ? 1 + x * Number(n)
        : symbol === "◇"
          ? x + x + Number(n)
          : 2 * (x + Number(n));
    };
    if (q.level < 2) for (const l of lines) x = op(l);
    else {
      const times = q.level === 2 ? 1 : Number(lines.shift().split(" ")[1]);
      for (let k = 0; k < times; k++) {
        if (q.level === 4) {
          x = list.shift();
          x = op(lines[1]);
          list.push(x);
        } else x = op(lines[x % 2 === 0 ? 1 : 3]);
      }
      if (q.level === 4) x += list.at(-1);
    }
    assert.equal(q.answer, x);
  }
});
test("mastery requires independent success and triggers a spaced review", () => {
  const row = { topic: "speed", mode: "mixed", ok: true, ms: 3000 };
  const six = Array(6).fill(row);
  assert.notEqual(
    mastery(six.map((x) => ({ ...x, mode: "guided" }))),
    "Mastered",
  );
  assert.equal(mastery(six), "Mastered");
  assert.equal(
    select([...six, ...Array(15).fill({ ...row, topic: "math" })], "auto"),
    "speed",
  );
  assert.equal(select(six, "workers"), "workers");
  assert.ok(weights.speed > weights.weighted);
  assert.equal(stats(six).seconds, 3);
});
