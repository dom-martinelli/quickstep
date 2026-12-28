import { advanced } from "./advanced.js";
import { program } from "./program.js";
export const topics = {
  speed: "Relative speed",
  sets: "Overlapping groups",
  math: "Mental arithmetic",
  workers: "Worker productivity",
  average: "Average speed",
  work: "Combined work",
  changes: "Successive percentages",
  prob: "Probability",
  logic: "Patterns & algebra",
  data: "Data interpretation",
  weighted: "Weighted averages",
  code: "Fictional programming",
};
export const quant = Object.keys(topics).slice(0, -1);
const r = (a, b) => a + Math.floor(random() * (b - a + 1)),
  p = (xs) => xs[r(0, xs.length - 1)];
export function shuffle(xs) {
  const a = xs.slice();
  for (let i = a.length - 1; i > 0; i--) {
    const j = r(0, i);
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}
const gcd = (a, b) => (b ? gcd(b, a % b) : Math.abs(a));
function frac(a, b) {
  const d = gcd(a, b);
  return b === d ? String(a / d) : a / d + "/" + b / d;
}
export function parse(value) {
  const s = String(value).trim().replace(/,/g, ".").replace(/−/g, "-");
  if (!/^-?(?:\d+\.?\d*|\.\d+)(?:\s*\/\s*\d+)?$/.test(s)) return NaN;
  const [a, b = 1] = s.split("/");
  return +a / +b;
}
export const equal = (a, b) => Math.abs(parse(a) - parse(b)) < 1e-8;
export function validate(q) {
  if (q.kind !== "concept" && !Number.isFinite(parse(q.answer)))
    throw Error("Invalid answer");
  if (q.options) {
    const same = (a, b) => (q.kind === "concept" ? a === b : equal(a, b));
    if (
      q.options.length !== 4 ||
      q.options.filter((o) => same(o, q.answer)).length !== 1 ||
      q.options.some((o, i) => q.options.slice(i + 1).some((x) => same(o, x)))
    )
      throw Error("Ambiguous choices");
  }
  return q;
}
function options(answer, prob = false) {
  let n = parse(answer),
    pool = [answer];
  const add = (x) => {
    if (!pool.some((v) => equal(v, x))) pool.push(x);
  };
  if (prob) {
    let [a, b] = answer.split("/").map(Number);
    for (const x of shuffle([
      frac(b - a, b),
      frac(a, b + 1),
      frac(a + 1, b + 2),
      frac(a, b * 2),
      "1/2",
      "1/3",
      "2/3",
      "1/4",
    ]))
      add(x);
  } else {
    const step = Math.max(1, Math.round(Math.abs(n) / 10));
    for (let i of shuffle([
      1,
      -1,
      2,
      -2,
      step,
      -step,
      step * 2,
      -step * 2,
      3,
      4,
    ]))
      if (n + i >= 0) add(n + i);
  }
  return shuffle(pool.slice(0, 4));
}
const calc = (ask, expr, answer, unit = "") => ({
  ask,
  expr,
  answer,
  unit,
  kind: "arithmetic",
});
const read = (ask, answer, unit = "") => ({
  ask,
  answer,
  unit,
  kind: "comprehension",
});
function question(prompt, reading, methods, steps, tip, table) {
  let last = steps.at(-1);
  const method = validate({
    ask: "Which calculation should you do first?",
    kind: "concept",
    options: shuffle(methods),
    answer: methods[0],
    expr: steps[0].expr,
  });
  return {
    prompt,
    table,
    reading,
    method,
    steps,
    tip,
    answer: last.answer,
    unit: last.unit,
  };
}
const builders = {
  speed(v) {
    const meet = v === 0,
      gap = r(2, 9),
      slow = r(3, 12),
      fast = slow + gap,
      h = r(2, 6),
      dist = h * (meet ? slow + fast : gap);
    if (v === 2) {
      const head = r(2, 4),
        s = gap * r(2, 5),
        f = s + gap,
        lead = s * head;
      return question(
        `A van leaves at ${s} mph. A car leaves ${head} h later on the same route at ${f} mph. How many hours after the car starts will it catch the van?`,
        read("How long is the van driving alone?", head, "h"),
        [
          `${s} × ${head} for the lead`,
          `${f} × ${head} for the lead`,
          `${s} + ${f} for closing speed`,
          `${s} ÷ ${head} for the lead`,
        ],
        [
          calc("How far ahead is the van?", `${s} × ${head}`, lead, "mi"),
          calc("How fast does the gap shrink?", `${f} − ${s}`, gap, "mph"),
          calc("Time to catch up?", `${lead} ÷ ${gap}`, lead / gap, "h"),
        ],
        "Count how many hours of gains fit into the head start. Only the difference in speeds eats into the lead.",
      );
    }
    return question(
      meet
        ? `Two cyclists start ${dist} km apart and ride toward each other at ${fast} and ${slow} km/h. In how many hours will they meet?`
        : `A cyclist moving at ${fast} km/h is ${dist} km behind a rider going ${slow} km/h in the same direction. How many hours until the cyclist catches up?`,
      read("What is the starting gap?", dist, "km"),
      [
        meet ? "Add the speeds" : "Subtract the speeds",
        meet ? "Subtract the speeds" : "Add the speeds",
        "Multiply the speeds",
        "Divide the faster speed by the slower",
      ],
      [
        calc(
          "How much does the gap shrink per hour?",
          `${fast} ${meet ? "+" : "−"} ${slow}`,
          dist / h,
          "km/h",
        ),
        calc("Hours until the gap closes?", `${dist} ÷ ${dist / h}`, h, "h"),
      ],
      meet
        ? "Picture one hour. Both riders take a bite out of the same gap, so add the distances."
        : "Imagine riding alongside the slower cyclist. Only the extra speed counts.",
    );
  },
  sets(v) {
    const both = r(4, 18),
      a = r(12, 36),
      b = r(9, 32),
      neither = r(3, 14),
      u = a + b + both,
      A = a + both,
      B = b + both;
    if (v === 1)
      return question(
        `Of ${u + neither} students, ${neither} play neither sport. ${A} play tennis and ${B} play soccer. How many play both?`,
        read("How many play neither?", neither),
        [
          "Subtract neither from the total",
          "Add neither to the total",
          "Subtract soccer from tennis for both",
          "Multiply the two sport counts",
        ],
        [
          calc(
            "How many play at least one sport?",
            `${u + neither} − ${neither}`,
            u,
          ),
          calc(
            "How many entries are on the two rosters together, counting duplicates?",
            `${A} + ${B}`,
            A + B,
          ),
          calc(
            "How many extra entries are duplicates?",
            `${A + B} − ${u}`,
            both,
          ),
        ],
        "Put everyone who plays on one roster. Each extra name on the original two lists represents a player on both.",
      );
    if (v === 2)
      return question(
        `${A} readers like fiction, ${B} like poetry and ${both} like both. How many like exactly one of the two?`,
        read("How many like both?", both),
        [
          "Subtract both from fiction for fiction only",
          "Add both to fiction for fiction only",
          "Multiply the two group sizes",
          "Subtract poetry from fiction for fiction only",
        ],
        [
          calc("How many like only fiction?", `${A} − ${both}`, a),
          calc("How many like only poetry?", `${B} − ${both}`, b),
          calc("How many like exactly one?", `${a} + ${b}`, a + b),
        ],
        "Add the lists and take out the overlap twice. People in both must contribute zero.",
      );
    return question(
      `${A} guests ordered tea, ${B} ordered coffee and ${both} ordered both. How many ordered at least one of these drinks?`,
      read("How many ordered both?", both),
      [
        "Add the two drink counts before correcting duplicates",
        "Multiply the drink counts",
        "Add both to tea for tea only",
        "Divide coffee by tea",
      ],
      [
        calc("Total orders across the two lists?", `${A} + ${B}`, A + B),
        calc("How many distinct guests?", `${A + B} − ${both}`, u),
      ],
      "The word “both” marks the double count. For “at least one,” subtract it once.",
    );
  },
  workers(v) {
    const k = r(2, 6),
      m = r(2, 5),
      n = m + r(1, 4),
      a = k * (v === 0 ? m : n),
      b = k * (v === 0 ? n : m),
      t = r(2, 5),
      d = (b * t) / k,
      ans = (a * t) / k;
    return question(
      `${a} equally productive workers pack an order in ${d} hours. How long would ${b} workers take at the same pace?`,
      read("How many workers are on the new team?", b),
      [
        `${a} × ${d} for total worker-hours`,
        `${b} × ${d} for the original workload`,
        `${a} + ${d} for total worker-hours`,
        `${d} ÷ ${a} for total worker-hours`,
      ],
      [
        calc(
          "How many worker-hours does the order need?",
          `${a} × ${d}`,
          a * d,
        ),
        calc("Hours for the new team?", `${a * d} ÷ ${b}`, ans, "h"),
      ],
      `Scale time by the old team divided by the new team. Cancel first to get ${frac(a, b)} × ${d}. A bigger team takes less time.`,
    );
  },
  average(v) {
    if (v === 2) {
      const k = r(2, 9),
        a = 10 * k,
        b = 15 * k,
        d = 30 * k * r(1, 4),
        t = d / a,
        u = d / b;
      return question(
        `A driver covers ${d} km at ${a} km/h and returns the same distance at ${b} km/h. Find the average speed for the entire trip.`,
        read("Distance in one direction?", d, "km"),
        [
          `${d} ÷ ${a} for outbound time`,
          `${d} × ${a} for outbound time`,
          "Average the two speeds equally",
          "Add the speeds for the trip average",
        ],
        [
          calc("Outbound time?", `${d} ÷ ${a}`, t, "h"),
          calc("Return time?", `${d} ÷ ${b}`, u, "h"),
          calc(
            "Round-trip distance divided by total time?",
            `${2 * d} ÷ ${t + u}`,
            (2 * d) / (t + u),
            "km/h",
          ),
        ],
        "Equal distances give the slower speed more time. Count three time blocks at the slower speed for every two at the faster speed.",
      );
    }
    const a = r(3, 8) * 5,
      b = a + 5 * r(1, 5),
      x = r(2, 3),
      y = x + 1;
    const A = v === 0 ? 3 * a : a * (x + y),
      B = v === 0 ? a * 6 : b * (x + y),
      t = v === 0 ? 2 : x,
      s = v === 0 ? 1 : y,
      D = A * t + B * s;
    return question(
      `A driver travels at ${A} km/h for ${t} h, then at ${B} km/h for ${s} h. What is the average speed over the trip?`,
      read("How long is the second part?", s, "h"),
      [
        `${A} × ${t} for first distance`,
        `${A} ÷ ${t} for first distance`,
        "Average the speeds equally",
        "Multiply the two speeds",
      ],
      [
        calc("Distance on the first part?", `${A} × ${t}`, A * t, "km"),
        calc("Distance on the second part?", `${B} × ${s}`, B * s, "km"),
        calc(
          "Total distance divided by total hours?",
          `${D} ÷ ${t + s}`,
          D / (t + s),
          "km/h",
        ),
      ],
      "Count one speed entry per hour. The longer leg in time gets more votes.",
    );
  },
  work(v) {
    if (v === 3) {
      const k = r(2, 8),
        a = 3 * k,
        b = 6 * k;
      return question(
        `One pump fills a tank in ${a} hours and another fills it in ${b} hours. Starting empty, how many hours would both pumps together take at constant rates?`,
        read("How long does the slower pump take alone?", b, "h"),
        [
          "Find the fraction each fills in one hour",
          "Add their solo times",
          "Average their solo times",
          "Subtract the faster time from the slower time",
        ],
        [
          calc(
            "Fraction filled by the first pump in one hour?",
            `1 ÷ ${a}`,
            frac(1, a),
          ),
          calc("Combined fraction per hour?", `1/${a} + 1/${b}`, frac(3, b)),
          calc("Time for one full tank?", `1 ÷ (3/${b})`, b / 3, "h"),
        ],
        `Imagine a tank of ${b} buckets. One pump adds two buckets per hour and the other adds one. Divide the bucket count by three.`,
      );
    }
    const a = r(4, 10),
      b = p([2, 3, 4, 5, 6, 7, 8].filter((x) => x !== a)),
      t = r(2, 5),
      h = r(2, 6),
      before = v === 0 ? 0 : v === 1 ? a : a + b,
      after = v === 2 ? a : a + b,
      total = t * before + h * after;
    return question(
      `Ana packs ${a} boxes per hour and Bo packs ${b}. They need ${total} boxes. ` +
        (v === 0
          ? "How many hours will they take working together?"
          : v === 1
            ? `Ana starts alone and Bo joins after ${t} h. How many more hours will they need together?`
            : `They start together. Bo leaves after ${t} h. How many more hours will Ana need alone?`),
      read("What is Ana’s hourly rate?", a),
      v === 1
        ? [
            `${a} × ${t} for Ana’s early work`,
            `${b} × ${t} for early work`,
            "Add rates for the solo period",
            "Divide total boxes by Bo’s rate",
          ]
        : [
            "Add their hourly rates",
            "Subtract their hourly rates",
            "Multiply their hourly rates",
            "Average their hourly rates",
          ],
      [
        ...(v !== 1
          ? [calc("Combined boxes per hour?", `${a} + ${b}`, a + b)]
          : []),
        ...(v !== 0
          ? [
              calc(
                "Boxes packed before the change?",
                `${before} × ${t}`,
                before * t,
              ),
              calc("Boxes left?", `${total} − ${before * t}`, after * h),
            ]
          : []),
        ...(v === 1
          ? [calc("Combined boxes per hour?", `${a} + ${b}`, a + b)]
          : []),
        calc(
          "Hours needed at the final rate?",
          `${after * h} ÷ ${after}`,
          h,
          "h",
        ),
      ],
      "Split the timeline when the team changes. Cross off completed boxes before using the next rate.",
    );
  },
  changes(v) {
    const a = p([10, 20, 30, 40]),
      b = v === 0 ? a : p([10, 20, 25, 50]),
      n = r(2, 12) * 100,
      s = v === 2 ? -1 : 1,
      m = n + (s * n * a) / 100;
    return question(
      `A store has ${n} items. Stock ${s > 0 ? "increases" : "drops"} by ${a}%, then ${s > 0 ? "drops" : "increases"} by ${b}%. How many items remain?`,
      read("What is the starting inventory?", n),
      [
        `Find ${a}% of ${n} for the first change`,
        "Subtract the rates for the net change",
        "Add the rates for the net change",
        "Multiply the starting count by both raw percentages",
      ],
      [
        calc("Size of the first change?", `${n} × ${a} ÷ 100`, (n * a) / 100),
        calc("New inventory?", `${n} ${s > 0 ? "+" : "−"} ${(n * a) / 100}`, m),
        calc("Size of the second change?", `${m} × ${b} ÷ 100`, (m * b) / 100),
        calc(
          "Final inventory?",
          `${m} ${s > 0 ? "−" : "+"} ${(m * b) / 100}`,
          m - (s * m * b) / 100,
        ),
      ],
      a === b
        ? `Equal up and down rates lose the square of the rate. Here that’s ${(a * a) / 100}% of the starting stock.`
        : "Move the decimal one place for 10%, then scale. Use the updated count the second time.",
    );
  },
  prob(v) {
    const a = r(2, 9),
      b = r(3, 10),
      n = a + b,
      replace = v === 0,
      d = n - Number(!replace),
      k = v === 2 ? b : a - Number(!replace);
    return question(
      `A bag has ${a} red and ${b} blue beads. You draw twice at random ${replace ? "with" : "without"} replacement. What is the probability of red first and ${v === 2 ? "blue" : "red"} second? Give a fraction or exact decimal.`,
      read("How many red beads are in the bag initially?", a),
      [
        "Add red and blue to count all beads",
        "Multiply the two bead counts",
        "Divide red by blue for the first probability",
        "Subtract one from the initial total before drawing",
      ],
      [
        calc("Total beads before drawing?", `${a} + ${b}`, n),
        calc("Chance of red first?", `${a} ÷ ${n}`, frac(a, n)),
        calc(
          "Chance of the desired second color after a red?",
          `${k} ÷ ${d}`,
          frac(k, d),
        ),
        calc(
          "Chance of both events in order?",
          `(${a}/${n}) × (${k}/${d})`,
          frac(a * k, n * d),
        ),
      ],
      replace
        ? "Putting it back resets the bag. Square the first fraction."
        : "Imagine crossing out one red bead. Update the total and the target count, then cancel across the fractions before multiplying.",
    );
  },
  weighted() {
    const a = r(2, 6),
      b = a + r(1, 4),
      lo = r(55, 72),
      hi = lo + 2 * (a + b);
    return question(
      `A group of ${a} students averaged ${lo} points. Another ${b} averaged ${hi}. What was the mean across both groups?`,
      read("How many students are in the second group?", b),
      [
        `${a} × ${lo} for first group points`,
        "Average the two scores equally",
        "Multiply the two means",
        "Divide the first mean by its group size for total points",
      ],
      [
        calc("First group total?", `${a} × ${lo}`, a * lo),
        calc("Second group total?", `${b} × ${hi}`, b * hi),
        calc(
          "Total points divided by head count?",
          `${a * lo + b * hi} ÷ ${a + b}`,
          lo + 2 * b,
        ),
      ],
      `Start at ${lo}. Move ${frac(b, a + b)} of the ${hi - lo}-point gap toward ${hi}, since that’s the share in the higher group.`,
    );
  },
  logic(v) {
    const a = r(3, 9),
      b = r(10, 17),
      x = r(5, 22),
      y = x * a + b;
    if (v === 0)
      return question(
        `The gaps grow by a constant amount. What comes next?\n${x},  ${x + a},  ${x + 2 * a + b},  ${x + 3 * a + 3 * b},  ?`,
        read("What is the first term?", x),
        [
          "Subtract adjacent terms to find the gaps",
          "Add adjacent terms to find the gaps",
          "Divide adjacent terms to find the gaps",
          "Average all terms",
        ],
        [
          calc("First gap?", `${x + a} − ${x}`, a),
          calc("Second gap?", `${x + 2 * a + b} − ${x + a}`, a + b),
          calc("Gap after the third gap?", `${a + 2 * b} + ${b}`, a + 3 * b),
          calc(
            "Next term?",
            `${x + 3 * a + 3 * b} + ${a + 3 * b}`,
            x + 4 * a + 6 * b,
          ),
        ],
        "Write a row of differences underneath the numbers. Extend that shorter pattern first.",
      );
    return question(
      v === 1
        ? `I multiply my number by ${a}, then add ${b} to get ${y}. What was my number?`
        : `Solve for x.\n${a}x + ${b} = ${y}`,
      read("What is the added constant?", b),
      [
        `Subtract ${b} from ${y} to isolate the product`,
        `Add ${b} to ${y}`,
        `Multiply ${y} by ${a}`,
        `Subtract ${a} from ${y}`,
      ],
      [
        calc("Value before adding the constant?", `${y} − ${b}`, x * a),
        calc("Original value?", `${x * a} ÷ ${a}`, x),
      ],
      "Work backwards like rewinding a recording. Undo the last operation first.",
    );
  },
  data(v) {
    const a = r(3, 8),
      b = r(9, 14),
      h = r(2, 5),
      t = r(2, 6),
      m = r(2, 5),
      n = r(2, 5),
      A = a * h * m,
      B = b * t * n;
    return question(
      `Each machine runs for the hours shown. How many units do ${v === 1 ? "both lines make in total" : v === 2 ? "the machines on line B make" : "the machines on line A make"}?`,
      read(
        "How many machines are on line " + (v === 2 ? "B" : "A") + "?",
        v === 2 ? n : m,
      ),
      [
        "Multiply hours by hourly output for one machine",
        "Add hours and hourly output",
        "Divide machines by hours",
        "Average both hourly outputs",
      ],
      [
        ...(v !== 2
          ? [
              calc("Output of one A machine?", `${h} × ${a}`, a * h),
              calc("Output of line A?", `${a * h} × ${m}`, A),
            ]
          : []),
        ...(v !== 0
          ? [
              calc("Output of one B machine?", `${t} × ${b}`, b * t),
              calc("Output of line B?", `${b * t} × ${n}`, B),
            ]
          : []),
        ...(v === 1 ? [calc("Total output?", `${A} + ${B}`, A + B)] : []),
      ],
      "Read across one row at a time. Hours cancel units per hour, leaving units per machine.",
      [
        ["Line", "Machines", "Hours", "Units/h each"],
        ["A", m, h, a],
        ["B", n, t, b],
      ],
    );
  },
  math(v) {
    const a = p([1, 2, 3, 4, 5, 6, 7, 8]) * 10 + r(2, 9),
      b = r(3, 12),
      c = a * b,
      d = p([4, 5, 8, 10, 20]),
      n = r(1, d - 1),
      base = d * r(3, 28),
      pct = p([5, 15, 20, 25, 30, 40, 50, 60, 75]),
      total = 20 * r(2, 36);
    const pack = (prompt, choices, steps, tip) =>
      question(prompt, null, choices, steps, tip);
    if (v === 0)
      return pack(
        `${c} ÷ ${b}`,
        [
          "Split the dividend into multiples of the divisor",
          "Multiply both numbers together",
          "Reverse the division",
          "Subtract the divisor once for the answer",
        ],
        [
          calc(
            "Largest multiple of ten in the quotient?",
            `10 × whole groups of ${10 * b} in ${c}`,
            a - (a % 10),
          ),
          calc("Full quotient?", `${c} ÷ ${b}`, a),
        ],
        `Take out ${(a - (a % 10)) * b} first. That gives ${a - (a % 10)}, with ${(a % 10) * b} left to divide by ${b}.`,
      );
    if (v === 1)
      return pack(
        `${a} × ${b}`,
        [
          "Multiply the tens and ones separately, then add",
          "Add the factors together",
          "Divide by the second factor",
          "Multiply the tens only and add the ones unchanged",
        ],
        [
          calc(
            "Product using just the tens of the first factor?",
            `${a - (a % 10)} × ${b}`,
            (a - (a % 10)) * b,
          ),
          calc("Full product?", `${a} × ${b}`, c),
        ],
        `Round to ${Math.round(a / 10) * 10} × ${b} = ${Math.round(a / 10) * 10 * b}, then ${Math.round(a / 10) * 10 > a ? "subtract" : "add"} ${Math.abs(c - Math.round(a / 10) * 10 * b)}.`,
      );
    if (v === 2)
      return pack(
        `${frac(n, d)} of ${base}`,
        [
          "Divide by the denominator to get one part",
          "Multiply by the denominator to get one part",
          "Add the fraction to the number",
          "Subtract the numerator from the number",
        ],
        [
          calc(
            "Value of one part in the reduced fraction?",
            `${base} ÷ ${d / gcd(n, d)}`,
            base / (d / gcd(n, d)),
          ),
          calc(
            "Value of all requested parts?",
            `${base / (d / gcd(n, d))} × ${n / gcd(n, d)}`,
            (base * n) / d,
          ),
        ],
        "Divide first. It keeps the numbers small while you multiply by the numerator.",
      );
    return pack(
      `${pct}% of ${total}`,
      [
        "Divide by 10 for a 10% building block",
        "Multiply by 10 to get 10%",
        "Subtract the percent number from the total",
        "Divide by the percent number for 10%",
      ],
      [
        calc("What is 10%?", `${total} ÷ 10`, total / 10),
        calc(
          "Requested percentage?",
          `${total / 10} × ${pct / 10}`,
          (total * pct) / 100,
        ),
      ],
      `10% is ${total / 10}. ${pct % 10 ? "Half that is " + total / 20 + " for each 5% chunk." : "Use " + pct / 10 + " of those chunks."}`,
    );
  },
};
export function generate(
  topic,
  variant,
  mc = false,
  level = 0,
  difficulty = 1,
) {
  if (topic === "code") return validate({ ...program(level, r, p), topic });
  if (difficulty === 2) {
    const q = { ...advanced(topic, r), topic, variant: 0 };
    q.steps.forEach(validate);
    if (mc) q.options = options(q.answer, topic === "prob");
    return validate(q);
  }
  const v =
    variant ??
    r(
      0,
      difficulty === 0
        ? topic === "math"
          ? 1
          : 0
        : ["math", "work"].includes(topic)
          ? 3
          : 2,
    );
  const q = { ...builders[topic](v), topic, variant: v };
  if (topic === "sets") {
    const [a, b, c, d] = q.prompt.match(/\d+/g).map(Number);
    q.venn =
      v === 1 ? [c - q.answer, q.answer, d - q.answer] : [a - c, c, b - c];
  }
  for (const s of q.steps) validate(s);
  if (mc) q.options = options(q.answer, topic === "prob");
  return validate(q);
}
export let random = Math.random;
export function seeded(seed, fn) {
  const old = random;
  random = () =>
    (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296;
  try {
    return fn();
  } finally {
    random = old;
  }
}
