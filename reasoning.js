import { shuffle, random, validate } from "./engine.js";
export const extra = {
  series: "Numerical sequences",
  deduction: "Deductive logic",
  constraints: "Constraint puzzles",
  riddle: "Mathematical riddles",
  visual: "Abstract patterns",
  verbal: "Verbal reasoning",
  interpret: "Charts & sufficiency",
  perception: "Perceptual speed",
  algorithm: "Algorithms",
  quick: "Short word problems",
  odd: "Odd one out",
};
const range = (n) => Array.from({ length: n }, (_, i) => i),
  r = (n) => Math.floor(random() * n),
  pick = (a) => a[r(a.length)];
const names = ["Ari", "Bea", "Cal", "Dee", "Eli", "Fay", "Gus", "Hui"];
function choice(prompt, options, test, tip, more = {}) {
  const valid = options.filter(test);
  if (valid.length !== 1) throw Error("Ambiguous " + prompt);
  return validate({
    prompt,
    options: shuffle(options),
    kind: "concept",
    answer: valid[0],
    tip,
    ...more,
  });
}
const number = (prompt, answer, tip, more = {}) =>
  validate({ prompt, answer, tip, ...more });
function perm(a) {
  return a.length
    ? a.flatMap((x) => perm(a.filter((y) => y !== x)).map((p) => [x, ...p]))
    : [[]];
}
function series(v, d) {
  const a = r(6) + 2,
    b = r(5) + 2,
    k = r(3) + 2,
    x = [a];
  const rules = [
    "Alternately add a fixed amount and multiply by a fixed factor, starting with addition.",
    "The second differences are constant.",
    "Each term after the second is the sum of the previous two" +
      (d === 2 ? " plus the same constant." : "."),
    "Odd and even positions each form an arithmetic progression.",
  ];
  for (let i = 1; i < 8; i++)
    x.push(
      [
        i % 2 ? x[i - 1] + b : x[i - 1] * k,
        x[i - 1] + b + (i - 1) * k,
        i === 1 ? b : x[i - 1] + x[i - 2] + (d === 2 ? k : 0),
        i === 1 ? a + 10 : i % 2 ? x[i - 2] + b + 1 : x[i - 2] + k,
      ][v],
    );
  const j = d === 0 ? 7 : d === 1 ? 5 : 3 + r(2);
  return number(
    rules[v] +
      " Find the missing term.\n" +
      x.map((n, i) => (i === j ? "?" : n)).join(" · "),
    x[j],
    [
      `Alternating jumps suggest two operations. Label the arrows +${b}, ×${k}, then repeat.`,
      `Subtract neighbors. The gaps start at ${b} and rise by ${k} each time.`,
      `Subtract both preceding terms from a known term to isolate the extra amount (${d === 2 ? k : 0}). Then run the rule forward.`,
      `Split by position. Odd slots rise by ${k}, even slots by ${b + 1}.`,
    ][v] +
      " Full row — " +
      x.join(", "),
  );
}
function deduction(v, d) {
  const [a, b, c, e] = shuffle([
    "audited",
    "signed",
    "filed",
    "approved",
    "indexed",
    "sealed",
  ]);
  const attrs = [a, b, c, e],
    rules = [
      [0, 1],
      [1, 2],
    ];
  if (d === 2) rules.push([2, 3]);
  const last = d === 2 ? 3 : 2;
  const worlds = range(16)
    .map((i) => attrs.map((_, j) => !!(i & (1 << j))))
    .filter((w) => rules.every(([i, j]) => !w[i] || w[j]));
  const intro = rules
    .map(([i, j]) => `Every ${attrs[i]} record is ${attrs[j]}.`)
    .join(" ");
  const tip =
    "Turn “every” into arrows. Follow them forward for sufficient conditions or backward with negation for necessary ones. The reverse implication is not guaranteed.";
  if (v === 0) {
    const possibilities = worlds.filter((w) => w[0]);
    const opts = [
      `Some archived records are ${attrs[last]}.`,
      `Every archived record is ${a}.`,
      `No archived record is ${b}.`,
      `Some archived records are not ${b}.`,
    ];
    // One witness satisfies the existential premise. Additional archived records are unrestricted.
    const models = possibilities.flatMap((w) => worlds.map((z) => [w, z]));
    return choice(
      intro + ` Some archived records are ${a}. What must follow?`,
      opts,
      (o) =>
        models.every(
          (pair) =>
            [
              pair.some((w) => w[last]),
              pair.every((w) => w[0]),
              pair.every((w) => !w[1]),
              pair.some((w) => !w[1]),
            ][opts.indexOf(o)],
        ),
      tip + " Follow the archived witness through the chain.",
    );
  }
  if (v === 1) {
    const opts = [
      `${a} is sufficient for ${attrs[last]}`,
      `${a} is necessary for ${b}`,
      `${attrs[last]} is sufficient for ${a}`,
      `${b} is necessary for ${attrs[last]}`,
    ];
    return choice(
      intro + " Which condition is guaranteed?",
      opts,
      (o) =>
        worlds.every(
          (w) =>
            [
              !w[0] || w[last],
              !w[1] || w[0],
              !w[last] || w[0],
              !w[last] || w[1],
            ][opts.indexOf(o)],
        ),
      tip,
    );
  }
  const opts = [0, 1, 2, 3].map(
    (i) => `The record is ${i === 0 ? "not " : ""}${attrs[i]}.`,
  );
  const allowed = worlds.filter((w) => !w[last]);
  if (v === 3)
    opts.splice(
      0,
      4,
      ...[a, b, attrs[last], a].map(
        (x, i) => `The record is ${i ? "not " : ""}${x}.`,
      ),
    );
  return choice(
    intro +
      ` One record is not ${attrs[last]}. Which statement ${v === 3 ? "cannot" : "must"} be true?`,
    opts,
    (o) => {
      const i = opts.indexOf(o);
      return v === 3
        ? allowed.every((w) => ![w[0], !w[1], !w[last], !w[0]][i])
        : allowed.every((w) => (i === 0 ? !w[0] : w[i]));
    },
    tip,
  );
}
function constraints(v, d) {
  const people = shuffle(names).slice(0, 4 + d),
    n = people.length,
    all = perm(people);
  const slots = [
    range(n).map((i) => "position " + (i + 1)),
    ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat"],
    range(n).map((i) => "team " + (i < Math.ceil(n / 2) ? "Red" : "Blue")),
    range(n).map((i) => "desk " + (i + 1)),
  ][v].slice(0, n);
  const group = v === 2;
  const slot = (p, x) => slots[p.indexOf(x)];
  const [a, b, c] = people;
  const target = group ? "team Red" : slots[1 + r(n - 2)];
  let models = all;
  const clues = [];
  function add(text, test) {
    const keep = models.filter(test);
    if (keep.length && keep.length < models.length) {
      models = keep;
      clues.push([text, test]);
    }
  }
  const index = slots.indexOf(target);
  if (group) {
    add(`${a} and ${b} are together.`, (p) => slot(p, a) === slot(p, b));
    add(`${b} and ${c} are apart.`, (p) => slot(p, b) !== slot(p, c));

    // Anchor one team. Ask for the other member among a chosen set below.
    add(`${c} is on team Blue.`, (p) => slot(p, c) !== target);
  } else if (v === 3) {
    // Nested allowed sets form a chain of forced choices, even after clue shuffling.
    const rank = shuffle(range(n));
    const last = rank.indexOf(index);
    if (last === 0) [rank[0], rank[n - 1]] = [rank[n - 1], rank[0]];
    for (const j of shuffle(range(n - 1))) {
      const x = people[rank[j]],
        allowed = shuffle(rank.slice(0, j + 1).map((k) => slots[k]));
      add(`${x} can use only ${allowed.join(" or ")}.`, (p) =>
        allowed.includes(slot(p, x)),
      );
    }
  } else {
    const order = shuffle(range(n - 1));
    for (const j of order) {
      const x = people[j],
        y = people[j + 1];
      const adjacent = j % 2 === 0 && d > 0;
      add(`${x} is ${adjacent ? "immediately " : ""}before ${y}.`, (p) =>
        adjacent
          ? p.indexOf(y) === p.indexOf(x) + 1
          : p.indexOf(x) < p.indexOf(y),
      );
      if (new Set(models.map((p) => p[index])).size === 1) break;
    }
  }
  const intro = group
    ? `Split the people into teams of ${Math.ceil(n / 2)} Red and ${Math.floor(n / 2)} Blue.`
    : `Assign one person per slot, in order — ${slots.join(", ")}.`;
  const ask = group
    ? `Which pair must be on team Red?`
    : `Who occupies ${target}?`;
  const candidates = group
    ? [a + " & " + b, a + " & " + c, b + " & " + c, c + " & " + people[3]]
    : [
        people[index],
        ...shuffle(people.filter((x) => x !== people[index])).slice(0, 3),
      ];
  const fits = (p, o) => o.split(" & ").every((x) => slot(p, x) === target);
  const result = choice(
    intro +
      " People — " +
      shuffle(people).join(", ") +
      ".\n" +
      clues.map(([t]) => "• " + t).join("\n") +
      "\n" +
      ask,
    candidates,
    (o) => models.every((p) => fits(p, o)),
    (v === 3
      ? "Place the person with one possible desk. Cross that desk off every other list and repeat."
      : group
        ? "Link same-team pairs, then place their opposites."
        : "Join consecutive pairs into blocks, then connect the before arrows.") +
      " One valid placement in slot order is " +
      models[0].join(", ") +
      ".",
  );
  result.violations = Object.fromEntries(
    candidates.map((o) => [
      o,
      clues
        .filter(([_, test]) => !all.some((p) => fits(p, o) && test(p)))
        .map(([t]) => t),
    ]),
  );
  return result;
}
const gcd = (a, b) => (b ? gcd(b, a % b) : a);
function riddle(v, d) {
  const a = 3 + r(4) + d,
    b = 2 + r(4),
    n = 30 + r(80) + 50 * d,
    k = 1 + r(8);
  switch (v) {
    case 0:
      return number(
        `Socks come in ${a} colors with ${b + 5} of each. Drawing blind, how many guarantee ${b} of one color?`,
        a * (b - 1) + 1,
        `For a guarantee, build the largest failure. Take ${b - 1} of each color, then one more.`,
      );
    case 1:
      return number(
        `How many times is the digit ${k} printed when numbering pages 1 through ${n}?`,
        range(n)
          .map((i) => i + 1)
          .join("")
          .split(String(k)).length - 1,
        "Count occurrences by column. Each full block of ten contributes one in the units column. A repeated digit counts twice.",
      );
    case 2: {
      const t = a * b + k,
        rem = t % a;
      return number(
        `What is the smallest integer greater than ${n} divisible by ${a + 1} that leaves remainder ${rem} on division by ${a}?`,
        range(a * (a + 1))
          .map((i) => n + i + 1)
          .find((x) => x % (a + 1) === 0 && x % a === rem),
        "Start at the next divisible number. Each step of divisor plus one increases the remainder by one, wrapping to zero.",
      );
    }
    case 3:
      return number(
        `Two signals coincide now and repeat every ${a * 2} and ${b * 3} minutes. How many minutes until their ${d + 1}th subsequent coincidence?`
          .replace("1th", "first")
          .replace("2th", "second")
          .replace("3th", "third"),
        ((d + 1) * a * 2 * b * 3) / gcd(a * 2, b * 3),
        "For recurring cycles, find the first common multiple. Exclude the starting event and multiply by the requested count.",
      );
    case 4:
      return number(
        `Choose two distinct representatives from ${a} people and one observer from a separate group of ${b}. Representatives have identical roles. How many teams?`,
        (a * (a - 1) * b) / 2,
        "Identical roles mean swapping the representatives makes the same team. Halve the ordered count before multiplying by observer choices.",
      );
    default: {
      const p = b + 2,
        q = a + 4;
      const scores = range(n + 1).map((i) =>
        i * p > n ? -1 : i * (p + 2) + Math.floor((n - i * p) / q) * (q + 3),
      );
      return number(
        `You have ${n} minutes. Task A costs ${p} minutes for ${p + 2} points. B costs ${q} minutes for ${q + 3} points. Repeat either freely. Maximum points?`,
        Math.max(...scores),
        `When whole tasks leave unused time, compare feasible counts instead of trusting the best rate. Use ${scores.indexOf(Math.max(...scores))} A tasks and fill the remaining time with B.`,
      );
    }
  }
}
function visual(v, d) {
  const start = r(4),
    dir = pick([1, 3]),
    matrix = v === 3 || d === 2;
  function tile(i, j) {
    const rot = (start + (v === 1 ? (j % 2) * 2 : j * dir) + i) % 4;
    const count = 1 + ((start + (v === 2 || matrix ? j + i : 0)) % 4);
    const pos = (start + (v === 2 || matrix ? j + 2 * i : 0)) % 4;
    const mirror = v === 1 && j % 2 === 1;
    const [x, y] = [
      [10, 10],
      [70, 10],
      [70, 70],
      [10, 70],
    ][pos];
    return `<svg viewBox="0 0 80 80"><g transform="rotate(${(start + i) * 90} 40 40) ${mirror ? "translate(80 0) scale(-1 1)" : ""}"><path transform="rotate(${v === 1 ? 0 : (rot - start - i) * 90} 40 40)" fill="#087551" d="M40 15L54 32H45V54H35V32H26Z M47 37H56V44H47Z"/></g><circle cx="${x}" cy="${y}" r="6" fill="#8052be"/>${range(
      count,
    )
      .map((z) => `<circle cx="${28 + 8 * z}" cy="67" r="3" fill="#cc610b"/>`)
      .join("")}</svg>`;
  }
  const n = matrix ? 3 : 5,
    last = matrix ? 2 : 0;
  const grid = range(last + 1).flatMap((i) =>
    range(n).map((j) => (i === last && j === n - 1 ? "?" : tile(i, j))),
  );
  const right = tile(last, n - 1);
  const figures = shuffle(range(4).map((k) => tile(last, n - 1 + k)));
  // Reflections repeat every second tile. Use the opposite orientations as distractors.
  if (v === 1 && !matrix)
    figures.splice(
      0,
      4,
      ...shuffle([right, tile(0, 1), tile(1, 0), tile(1, 1)]),
    );
  return choice(
    "Which tile completes the " +
      (matrix
        ? "bottom row? Apply the same transformation across each row."
        : "row? Repeat the same transformation."),
    ["A", "B", "C", "D"],
    (o) => figures["ABCD".indexOf(o)] === right,
    (v === 1
      ? "Track the small side tab. Reflect the arrow across its shaft each step."
      : "Follow the arrowhead. It turns a quarter turn " +
        (dir === 1 ? "clockwise" : "counterclockwise") +
        " each step.") +
      (v === 2 || matrix
        ? " Move the purple dot clockwise one corner and add one orange dot, wrapping four to one."
        : ""),
    {
      art: `<div class="tiles" style="grid-template-columns:repeat(${n},1fr)">${grid.map((t) => "<div>" + t + "</div>").join("")}</div>`,
      figures,
    },
  );
}
function verbal(v, d) {
  const [a, b] = shuffle(["North", "West", "Central", "Lake", "Hill"]),
    n = 12 + r(35);
  const [items, action] = pick([
    ["tickets", "resolved"],
    ["orders", "delivered"],
    ["files", "reviewed"],
    ["requests", "approved"],
  ]);
  if (v === 0) {
    const pairs = shuffle([
      ["thermometer", "temperature"],
      ["clock", "time"],
      ["scale", "mass"],
      ["ruler", "length"],
      ["compass", "direction"],
      ["odometer", "distance"],
    ]);
    return choice(
      `${pairs[0].join(" → ")}. Complete the same relationship. ${pairs[1][0]} → ?`,
      pairs.slice(1, 5).map((x) => x[1]),
      (o) => o === pairs[1][1],
      "Name the relationship before looking at choices. An instrument measures a particular quantity. Keep the direction fixed.",
    );
  }
  if (v === 1) {
    const outcomes = [
      "The two teams handled comparably difficult work.",
      "Both offices opened in the same year.",
      "Every employee preferred the checklist.",
      "Both sites used the same wall color.",
    ];
    return choice(
      `${a} tried a checklist and ${b} kept its old process. With equal staff hours, ${a} ${action} more ${items}. A manager credits the checklist alone. Which assumption addresses a potential difference in the work itself?`,
      outcomes,
      (o) => o === outcomes[0],
      "Challenge a causal claim by removing one premise. If one team received easier work, the result no longer isolates the checklist.",
    );
  }
  const opts = [
    `At least ${n} ${items} were ${action} at ${a}.`,
    `${a} was more efficient than ${b}.`,
    `Every item at ${b} was ${action}.`,
    `No item at ${a} was ${action} after noon.`,
  ];
  const passage = `By noon ${a} had ${action} ${n} ${items}. ${b} reported ${n - 3} by noon. ${d === 2 ? "The two branches began work at different times. " : ""}Neither released end-of-day totals.`;
  if (v === 3) {
    const wrong = opts[1];
    return choice(
      passage + " Which claim lacks support?",
      [
        wrong,
        opts[0],
        `${b} reported fewer by noon.`,
        "Final totals were withheld.",
      ],
      (o) => o === wrong,
      "A count without staff hours cannot establish efficiency. Check for a missing denominator.",
    );
  }
  return choice(
    passage + " Which conclusion follows?",
    opts,
    (o) => o === opts[0],
    "Keep the time boundary. A partial total gives a lower bound, without establishing a rate or a final total.",
  );
}
function interpret(v, d) {
  const a = 4 + r(6),
    b = a + 1 + r(4),
    m = 2 + r(4),
    n = 3 + r(4);
  if (v === 1) {
    const cases = shuffle([
      [(x) => x % a === 0, (x) => x >= a],
      [(x) => x >= a, (x) => x === a],
      [(x) => x >= a, (x) => x <= a],
      [(x) => x < a, (x) => x <= a],
    ]);
    const [u, w] = pick(cases);
    const labels = [
      "A alone only",
      "B alone only",
      "Both together only",
      "Still insufficient",
    ];
    const text = (f) =>
      f(0) && !f(a)
        ? "below " + a
        : f(0) && f(a) && f(1)
          ? "at most " + a
          : f(0)
            ? "a multiple of " + a
            : f(a) && !f(a + 1)
              ? "equal to " + a
              : f(a)
                ? "at least " + a
                : "above " + a;
    const domain = range(2 * a - 1).map((i) => i + 1);
    const single = (f) => domain.filter(f).length === 1;
    return choice(
      `An integer X is between 1 and ${2 * a - 1} inclusive. What is sufficient to determine X?\nA. X is ${text(u)}.\nB. X is ${text(w)}.`,
      labels,
      (o) =>
        o ===
        labels[
          single(u) ? 0 : single(w) ? 1 : single((x) => u(x) && w(x)) ? 2 : 3
        ],
      "List possible values for each statement separately before intersecting. A unique remaining value is enough.",
    );
  }
  const total = a * m + b * n,
    loss = d === 2 ? m + n : 0;
  const chart = `<svg class="chart" viewBox="0 0 280 100" role="img" aria-label="A ${a}, B ${b} units per hour">${[a, b].map((x, i) => `<g transform="translate(0 ${40 * i})"><text x="5" y="28">${"AB"[i]}</text><rect x="30" y="10" width="${14 * x}" height="24" fill="#198763"/><text x="${40 + 14 * x}" y="28">${x}</text></g>`).join("")}</svg>`;
  return number(
    `Hourly output is shown below. A ran for ${m} hours and B for ${n} hours. ${loss ? "Each line discarded one unit per operating hour. " : ""}How many usable units in total?`,
    total - loss,
    `Convert rates to counts before combining lines. ${a} × ${m} + ${b} × ${n} − ${loss} = ${total - loss}.`,
    v === 0
      ? { art: chart }
      : {
          table: [
            ["Line", "Units per hour"],
            ["A", a],
            ["B", b],
          ],
        },
  );
}
function perception(v, d) {
  const alphabet = v === 1 ? "◆▲■●★" : "123456789";
  const s = range(6 + 2 * d).map(() => pick(alphabet.split("")));
  if (v === 3) {
    const groups = range(5 + d).map(() =>
      shuffle(alphabet.split("")).slice(0, 4).join(""),
    );
    return number(
      "How many blocks start odd and end even?\n" + groups.join("   "),
      groups.filter((x) => +x[0] % 2 && !(+x[3] % 2)).length,
      "For two boundary tests, ignore the center digits. Reject even starts before checking the final digit.",
    );
  }
  const str = s.join(""),
    pool = new Set([str]);
  for (const j of shuffle(range(s.length))) {
    const copy = s.slice(),
      k = (j + 1) % s.length;
    if (v === 2) [copy[j], copy[k]] = [copy[k], copy[j]];
    else copy[j] = alphabet[(alphabet.indexOf(copy[j]) + 1) % alphabet.length];
    pool.add(copy.join(""));
  }
  if (pool.size < 4) {
    for (let j = 0; j < s.length - 1 && pool.size < 4; j++) {
      const z = s.slice();
      z[j] = z[j] === alphabet[0] ? alphabet[1] : alphabet[0];
      pool.add(z.join(""));
    }
  }
  return choice(
    "Find the exact match.\n" + str,
    [...pool].slice(0, 4),
    (o) => o === str,
    "Scan in pairs from the right. For transpositions check order within each pair, then the boundaries.",
    { mono: true },
  );
}
function algorithm(v, d) {
  const a = range(5 + d).map(() => r(15) + 1),
    k = 4 + r(6);
  if (v === 0) {
    const n = 2 ** (5 + d + r(4)) - 1,
      opts = [
        "Halve the remaining sorted range each time",
        "Read every entry once",
        "Scan from the start until a match",
        "Scan backward until a match",
      ];
    const costs = [Math.log2(n + 1), n, n, n];
    return choice(
      `A sorted list contains ${n} distinct numbers. The target might be absent. Which search minimizes worst-case inspected entries?`,
      opts,
      (o) => costs[opts.indexOf(o)] === Math.min(...costs),
      `Sorted data lets you discard half per comparison. At most ${costs[0]} probes here, versus ${n} for a full scan.`,
    );
  }
  if (v === 1) {
    const ops = [
      "count ← count + 1",
      "count ← 1",
      "count ← count + x",
      "count ← count × 2",
    ];
    const f = [(c) => c + 1, () => 1, (c, x) => c + x, (c) => c * 2];
    return choice(
      `Count entries above ${k} in any list. Fill the blank.\ncount ← 0\nfor each x\n  if x > ${k}\n    ___\nreturn count`,
      ops,
      (o) => range(4).every((c) => f[ops.indexOf(o)](c, k + 1) === c + 1),
      "The accumulator counts qualifying items. Check its change for one match, especially after a prior match.",
    );
  }
  const blocks = shuffle([
    "total ← 0",
    "for each x in the list",
    "    if x > " + k,
    "        total ← total + x",
    "return total",
  ]);
  const order = [0, 1, 2, 3, 4].sort(
    (i, j) =>
      ["total ← 0", "for each", "    if", "        total", "return"].findIndex(
        (s) => blocks[i].startsWith(s),
      ) -
      ["total ← 0", "for each", "    if", "        total", "return"].findIndex(
        (s) => blocks[j].startsWith(s),
      ),
  );
  return number(
    `Build a procedure to sum entries above ${k}, for example in [${a.join(", ")}]. Enter the five line numbers in execution order as one number. Nest the test inside the loop and the update inside the test.\n` +
      blocks.map((x, i) => i + 1 + ". " + x.trim()).join("\n"),
    Number(order.map((x) => x + 1).join("")),
    "Follow data dependencies. Initialize once, visit each item, test it, accumulate matches and return after the loop.",
  );
}
function quick(v, d) {
  const a = 2 + r(5 + d),
    b = 3 + r(4 + 2 * d),
    c = 1 + r(a - 1);
  const solve = (prompt, answer, tip, path) =>
    number(prompt, answer, tip, { path });
  switch (v) {
    case 0: {
      const n = a + 1 + r(4);
      return solve(
        `${a} pens cost $${a * b}. At the same price per pen, what do ${n} pens cost in dollars?`,
        n * b,
        "Find the cost of one pen first, then scale up.",
        [`$${a * b} ÷ ${a}`, `$${b} each`, `${n} × $${b}`, `$${n * b}`],
      );
    }
    case 1: {
      const paid = 10 * Math.ceil((a * b + c) / 10);
      return solve(
        `You pay $${paid} for ${a} tickets at $${b} each. How many dollars do you get back?`,
        paid - a * b,
        "Multiply to find the cost, then count up to the amount paid.",
        [
          `${a} × $${b}`,
          `$${a * b}`,
          `$${paid} − $${a * b}`,
          `$${paid - a * b}`,
        ],
      );
    }
    case 2: {
      const n = a * b + c;
      return solve(
        `Each box holds ${a} mugs. How many boxes are needed to pack ${n} mugs?`,
        b + 1,
        "Even one leftover mug needs another box.",
        [`${n} mugs`, `${b} full boxes`, `${c} left`, `${b + 1} boxes`],
      );
    }
    case 3: {
      const start = 60 - 5 * a,
        end = 5 * b;
      return solve(
        `A meeting starts at 9:${start} and ends at 10:${end}. How many minutes does it last?`,
        5 * a + end,
        "Count up to the next hour, then add the minutes past it.",
        [`${5 * a} min to 10`, `+ ${end} min`, `${5 * a + end} min`],
      );
    }
    case 4:
      return solve(
        `${a + b} people swim, ${b + c} cycle and ${c} do both. How many do at least one?`,
        a + 2 * b,
        "Add the groups and subtract the overlap once.",
        [
          `${a + b} + ${b + c}`,
          `${a + 2 * b + c} entries`,
          `− ${c} duplicates`,
          a + 2 * b,
        ],
      );
    default:
      return solve(
        `${a} identical printers finish a batch in ${2 * b} minutes. How many minutes would ${2 * a} printers need at the same rate?`,
        b,
        "For fixed work, doubling the number of printers halves the time.",
        [`${a} → ${2 * a} printers`, `${2 * b} ÷ 2`, `${b} min`],
      );
  }
}
function odd(v, d) {
  const k = 3 + r(4 + d);
  const [rule, passes, show] = [
    [
      "perfect squares",
      (n) => Number.isInteger(Math.sqrt(n)),
      (n) =>
        Number.isInteger(Math.sqrt(n)) ? Math.sqrt(n) + "²" : "not square",
    ],
    [`multiples of ${k}`, (n) => n % k === 0, (n) => `remainder ${n % k}`],
    [
      "numbers with identical first and last digits",
      (n) => String(n)[0] === String(n).at(-1),
      (n) => String(n)[0] + " … " + String(n).at(-1),
    ],
    [
      `numbers whose digits add to ${k + 4}`,
      (n) => Math.floor(n / 10) + (n % 10) === k + 4,
      (n) =>
        `${Math.floor(n / 10)} + ${n % 10} = ${Math.floor(n / 10) + (n % 10)}`,
    ],
  ][v];
  const pool =
    v === 2 ? range(90).map((i) => 101 + i) : range(90).map((i) => 10 + i);
  const options = [
    ...shuffle(pool.filter(passes)).slice(0, 3),
    pick(pool.filter((n) => !passes(n))),
  ];
  return choice(
    `Odd one out · Three are ${rule}. Which one is different?`,
    options,
    (n) => !passes(n),
    `Check each number against the same rule. Only ${options[3]} falls outside the group.`,
    { checks: options.map((n) => [n, show(n)]) },
  );
}
export const counts = {
  quick: 6,
  odd: 4,
  series: 4,
  deduction: 4,
  constraints: 4,
  riddle: 6,
  visual: 4,
  verbal: 4,
  interpret: 3,
  perception: 4,
  algorithm: 3,
};
export function reasoning(topic, d, v = r(counts[topic])) {
  const q = {
    series,
    deduction,
    constraints,
    riddle,
    visual,
    verbal,
    interpret,
    perception,
    algorithm,
    quick,
    odd,
  }[topic](v, d);
  return { ...q, topic, variant: v };
}
