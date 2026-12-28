export function advanced(t, r) {
  const a = r(3, 7),
    b = r(2, 5),
    c = r(2, 6),
    k = r(2, 4),
    x = t === "speed" ? a * (b + c) : a * b,
    y = a * c;
  const step = (ask, expr, answer) => ({
    kind: "arithmetic",
    ask,
    expr,
    answer,
  });
  const build = (prompt, steps, tip) => ({
    prompt,
    steps,
    answer: steps.at(-1).answer,
    tip,
  });
  switch (t) {
    case "speed":
      return build(
        `A courier leaves at ${x} km/h. A van follows ${c} hours later, stops for one hour en route and catches up ${b + c + 1} hours after the van departed. The van carries ${y} boxes. Find its moving speed in km/h.`,
        [
          step("Courier’s travel time?", `${c} + ${b + c + 1}`, b + 2 * c + 1),
          step(
            "Distance at meeting?",
            `${x} × ${b + 2 * c + 1}`,
            x * (b + 2 * c + 1),
          ),
          step(
            "Van speed while moving?",
            `${x * (b + 2 * c + 1)} ÷ ${b + c}`,
            (x * (b + 2 * c + 1)) / (b + c),
          ),
        ],
        "At a catch-up both distances match. The stop affects only the van’s moving time. Ignore cargo.",
      );
    case "sets":
      return build(
        `At a fair ${x + y + a + b} visitors paid $5 each. ${b} visited neither booth. ${x + a} visited A and ${y + a} visited B. How many visited exactly one?`,
        [
          step("At least one?", `${x + y + a + b} − ${b}`, x + y + a),
          step("Both?", `${x + a} + ${y + a} − ${x + y + a}`, a),
          step("Exactly one?", `${x + y + a} − ${a}`, x + y),
        ],
        "Recover the union from neither. The excess of the two lists over that union gives the overlap. Remove it once from the union.",
      );
    case "work": {
      const total = (a + b) * k + a * c;
      return build(
        `Two printers together make ${a + b} labels per minute. They run together for ${k} minutes. The second then stops and the first finishes the ${total} labels in ${c} more minutes. How many labels per minute did the second printer make?`,
        [
          step("Output before the stop?", `${a + b} × ${k}`, (a + b) * k),
          step("Solo rate?", `(${total} − ${(a + b) * k}) ÷ ${c}`, a),
          step("Missing rate?", `${a + b} − ${a}`, b),
        ],
        "The solo stretch reveals one rate. Subtract its output from the total first, then use the difference between the two rates.".replace(
          "Subtract its output from the total first, then use the difference between the two rates.",
          "Remove the joint output first, divide by solo time, then subtract that rate from the joint rate.",
        ),
      );
    }
    case "workers":
      return build(
        `A job takes ${a} workers ${b + 2 * c} days. After ${b} days, the deadline moves forward by ${c} days. How many additional equally fast workers are needed?`,
        [
          step("Remaining worker-days?", `${a} × ${2 * c}`, 2 * y),
          step("Required team?", `${2 * y} ÷ ${c}`, 2 * a),
          step("Additional workers?", `${2 * a} − ${a}`, a),
        ],
        "Only the unfinished work matters. Halving the remaining time doubles the required crew. Subtract the existing crew.",
      );
    case "average":
      return build(
        `A bus must average ${10 * a} km/h over ${30 * a} km including a 30-minute break. It covers the first ${10 * a} km in 1.5 hours. What moving speed in km/h is needed after the break?`,
        [
          step("Time budget?", `${30 * a} ÷ ${10 * a}`, 3),
          step("Hours remaining?", "3 − 1.5 − 0.5", 1),
          step(
            "Remaining distance per hour?",
            `(${30 * a} − ${10 * a}) ÷ 1`,
            20 * a,
          ),
        ],
        "A required average gives a time budget. Deduct stopped time before dividing the distance left.",
      );
    case "math": {
      const total = 8 * (a + b) * c;
      return build(
        `A school uses 25% of its paper. It gives away one third of the remaining stock and has ${total / 2} sheets left. How many sheets did it start with?`,
        [
          step("Before the donation?", `${total / 2} × 3 ÷ 2`, (total * 3) / 4),
          step("Original quantity?", `${(total * 3) / 4} × 4 ÷ 3`, total),
        ],
        "When fractions refer to different starting amounts, multiply the retained shares. Three quarters times two thirds leaves exactly half.",
      );
    }
    case "changes":
      return build(
        `After a 25% increase followed by a 20% discount, a store adds a flat $${b} fee. The bill is $${x * 4 + b}. What was the original price?`,
        [
          step("Before the fee?", `${4 * x + b} − ${b}`, 4 * x),
          step("Before the discount?", `${4 * x} × 5 ÷ 4`, 5 * x),
          step("Original price?", `${5 * x} × 4 ÷ 5`, 4 * x),
        ],
        "Look for reciprocal multipliers. Five quarters times four fifths is one, so only the fee survives.",
      );
    case "prob": {
      const n = a + b;
      return build(
        `A bag holds ${a} red and ${b} blue disks worth ${c} points each. Draw two without replacement. Probability of different colors in either order? Give a fraction.`,
        [
          step("Unordered pairs?", `${n} × ${n - 1} ÷ 2`, (n * (n - 1)) / 2),
          step("Mixed pairs?", `${a} × ${b}`, x),
          step(
            "Probability?",
            `${x} ÷ ${(n * (n - 1)) / 2}`,
            x + "/" + (n * (n - 1)) / 2,
          ),
        ],
        "“Either order” suggests counting unordered pairs. Each red can pair with every blue. Ignore points.",
      );
    }
    case "logic": {
      const z = r(1, a - 1);
      return build(
        `A two-digit number has digit sum ${a + z}. Reversing it decreases its value by ${9 * (a - z)}. Find the original number.`,
        [
          step("Difference of digits?", `${9 * (a - z)} ÷ 9`, a - z),
          step("Tens digit?", `(${a + z} + ${a - z}) ÷ 2`, a),
          step("Number?", `${a} × 10 + ${z}`, 10 * a + z),
        ],
        "Reversing swaps tens and units. Each unit of digit difference is worth nine. Combine the sum and difference.",
      );
    }
    case "data": {
      const total = x * k + y;
      return {
        ...build(
          `Two lines produced ${total} items before inspection. Line A ran for ${k} hours. How many hours did B operate? Rates are constant.`,
          [
            step("Gross output of A?", `${x} × ${k}`, x * k),
            step("Gross output of B?", `${total} − ${x * k}`, y),
            step("Hours on B?", `${y} ÷ ${a}`, c),
          ],
          "“Before inspection” rules out reject rates. Find the known line’s contribution and divide the remainder by the other rate.",
        ),
        table: [
          ["Line", "Items/h", "Reject %"],
          ["A", x, b],
          ["B", a, k],
        ],
      };
    }
    case "weighted":
      return build(
        `Across two shifts the mean output was ${60 + b} units per person. The ${a} morning workers averaged 60. There were ${b} evening workers. Each box fits ${c} units. What was the evening mean?`,
        [
          step("Total units?", `${a + b} × ${60 + b}`, (a + b) * (60 + b)),
          step(
            "Evening units?",
            `${(a + b) * (60 + b)} − ${60 * a}`,
            b * (60 + a + b),
          ),
          step("Evening mean?", `${b * (60 + a + b)} ÷ ${b}`, 60 + a + b),
        ],
        "An unknown subgroup mean calls for totals. Each morning worker falls short by the evening headcount, so each evening worker must exceed the overall mean by the morning headcount.",
      );
  }
}
