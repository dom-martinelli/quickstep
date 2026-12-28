// A tiny interpreter. The displayed code and the execution use the same instructions.
const operators = {
  "◇": ["double the left number, then add the right", (a, b) => 2 * a + b],
  "⊙": ["add the numbers, then double the sum", (a, b) => 2 * (a + b)],
  "△": ["multiply the numbers, then add one", (a, b) => a * b + 1],
};
export function execute(program) {
  let x = program.start,
    list = [...program.list],
    trace = [];
  const run = (lines) => {
    for (const [op, n, body] of lines) {
      if (op === "repeat") {
        for (let i = 0; i < n; i++) run(body);
        continue;
      }
      if (op === "if even") {
        run(x % 2 === 0 ? n : body);
        continue;
      }
      if (op === "take first") x = list.shift();
      else if (op === "append x") list.push(x);
      else if (op === "reverse") list.reverse();
      else if (op === "add first") x += list[0];
      else if (Object.hasOwn(operators, op)) x = operators[op][1](x, n);
      else throw Error("Unknown instruction");
      if (!Number.isFinite(x)) throw Error("Invalid operand");
      trace.push(
        "x = " + x + (list.length ? "    [" + list.join(", ") + "]" : ""),
      );
    }
  };
  run(program.lines);
  return { x, list, trace };
}
function show(lines, indent = "") {
  return lines
    .map(([op, n, body]) => {
      if (op === "repeat")
        return indent + "repeat " + n + " times\n" + show(body, indent + "  ");
      if (op === "if even")
        return (
          indent +
          "if x is even\n" +
          show(n, indent + "  ") +
          "\n" +
          indent +
          "else\n" +
          show(body, indent + "  ")
        );
      return indent + (operators[op] ? "x ← x " + op + " " + n : op);
    })
    .join("\n");
}
export const lessons = [
  "New operators",
  "Chaining",
  "Conditions",
  "Loops",
  "Lists",
  "Parallel updates",
  "Nested branches",
  "Precedence",
  "Debugging",
];
export function program(level, rand, pick) {
  if (level > 4) return challenge(level, rand);
  const [a, b] = pick([
    ["◇", "⊙"],
    ["⊙", "△"],
    ["△", "◇"],
    ["△", "⊙"],
    ["◇", "△"],
    ["⊙", "◇"],
  ]);
  const start = rand(1, 9),
    list = level === 4 ? [rand(1, 6), rand(7, 12), rand(13, 18)] : [];
  const first = [a, rand(1, 5)],
    second = [b, rand(2, 4)];
  const branch = ["if even", [first], [second]];
  const lines = [
    [first],
    [first, second],
    [branch],
    [["repeat", rand(2, 3), [branch]]],
    [
      ["repeat", rand(2, 3), [["take first"], first, ["append x"]]],
      ["reverse"],
      ["add first"],
    ],
  ][level];
  const code =
    "x = " +
    start +
    "\n" +
    (list.length ? "list = [" + list.join(", ") + "]\n" : "") +
    show(lines);
  const rules = Object.keys(operators)
    .filter((k) => code.includes(k))
    .map((k) => k + " means " + operators[k][0] + ".");
  rules.push("← replaces x with the result.");
  if (level >= 2 && level <= 3)
    rules.push("Run just the matching branch each time.");
  if (level === 4)
    rules.push(
      "Take first removes the first item into x. Append x copies x to the end. Reverse flips the list. Add first adds its first item to x.",
    );
  const { x, trace } = execute({ start, list, lines });
  return {
    level,
    code,
    rules,
    prompt: "What is the final value of x?",
    answer: x,
    trace,
    unit: "",
    tip: [
      "Apply the symbol’s rule in the order given.",
      "Write down the new x before using the second symbol.",
      "Check the last digit for evenness and cross out the unused branch.",
      "Track only x at the end of each pass. Recheck parity on every pass.",
      "The last appended value becomes the first after reversal. Adding it to x doubles the last result.",
    ][level],
  };
}
export function challenge(level, r) {
  const x = r(2, 9),
    y = r(2, 6),
    n = r(2, 4);
  let a = x,
    b = y,
    trace = [];
  if (level === 5) {
    for (let i = 0; i < n; i++) {
      [a, b] = [b, a + b];
      trace.push("(" + a + ", " + b + ")");
    }
    return {
      level,
      code: `x = ${x}, y = ${y}\nrepeat ${n} times\n  x, y ← y, x + y`,
      rules: ["Both assignments use the values from the start of the line."],
      prompt: "Final value of y?",
      answer: b,
      trace,
      tip: "A simultaneous update needs two columns. Copy old y into x before recording the sum of the old pair.",
    };
  }
  if (level === 6) {
    for (let j = 0; j < n; j++) {
      if (a % 2 === 0) {
        if (a > y) a -= 1;
        else a += 3;
      } else a += y;
      trace.push("x = " + a);
    }
    return {
      level,
      code: `x = ${x}\nrepeat ${n} times\n  if x is even\n    if x > ${y}\n      subtract 1 from x\n    else add 3 to x\n  else add ${y} to x`,
      rules: ["Each else belongs to the if at the same indentation."],
      prompt: "Final value of x?",
      answer: a,
      trace,
      tip: "When conditions nest, decide the outer branch first. Ignore the inner test on odd passes.",
    };
  }
  if (level === 7)
    return {
      level,
      code: `${x} ◇ ${y} △ ${n}`,
      rules: [
        "△ multiplies and adds one. ◇ doubles its left input and adds its right input. △ runs first.",
      ],
      prompt: "Evaluate the expression.",
      answer: operators["◇"][1](x, operators["△"][1](y, n)),
      trace: [
        "Right side = " + (y * n + 1),
        "Double the left and add the right",
      ],
      tip: "Mark the higher priority operator with parentheses before substituting numbers.",
    };
  const list = Array.from({ length: x + 2 }, () => r(1, 9));
  return {
    level,
    code: `list = [${list.join(", ")}]\nsum = 0\nfor i = 1 through ${list.length - 1}\n  sum ← sum + list[i]`,
    rules: ["Positions begin at 1. The upper bound is inclusive."],
    prompt:
      "The code should sum the full list. What upper bound fixes the bug?",
    answer: list.length,
    trace: [
      "Stopped at " + (list.length - 1),
      "Missing position " + list.length,
    ],
    tip: "For an indexing bug, compare the first and last positions visited with the legal bounds.",
  };
}
