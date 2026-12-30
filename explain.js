import { advanced } from "./advanced.js";
import { parse } from "./engine.js";

const nums = (s) => (s.match(/\d+(?:\.\d+)?/g) || []).map(Number);
const seq = (n) => Array.from({ length: n }, (_, i) => i);
const note = (title, art, text) => ({ title, art, text });
const chip = (x, style = "") => `<span class="vchip ${style}">${x}</span>`;
const flow = (values, active = values.length - 1, sep = "→") =>
  '<div class="vflow">' +
  values
    .map((x, i) => chip(x, i === active ? "hot" : ""))
    .join(" " + sep + " ") +
  "</div>";
const strip = (values, active) =>
  '<div class="vflow">' +
  values.map((x, i) => chip(x, active(i) ? "hot" : "")).join("") +
  "</div>";
const bar = (label, n, max, unit = "", color = "") =>
  `<div class="vlabel"><span>${label}</span><b>${n}${unit}</b></div><div class="vtrack"><i class="${color}" style="width:${(100 * n) / (max || 1)}%"></i></div>`;
const bars = (labels, values, unit = "") =>
  values
    .map((n, i) =>
      bar(labels[i], n, Math.max(...values), unit, i % 2 ? "blue" : ""),
    )
    .join("");
const result = (q) => `${q.answer} ${q.unit || ""}`.trim();

export function example() {
  const values = [3, 5, 5, 2];
  return {
    ...advanced("speed", () => values.shift()),
    topic: "speed",
    difficulty: 2,
  };
}
export function journey(q) {
  const [speed, delay, elapsed] = nums(q.prompt);
  const total = delay + elapsed,
    drive = elapsed - 1,
    distance = total * speed,
    stop = delay + Math.floor(drive / 2);
  const speedVan = distance / drive;
  return seq(total + 1).map((hour) => {
    const driven = Math.max(0, hour - delay - Number(hour > stop));
    const van = driven * speedVan,
      courier = hour * speed;
    const track = (name, h, type) =>
      `<div class="vlabel"><b>${name}</b><span>${h} h moving</span></div><div class="vclock">${seq(
        total,
      )
        .map(
          (i) =>
            `<i class="${i >= hour ? "future" : type && i < delay ? "wait" : type && i === stop ? "pause" : type ? "blue" : ""}"></i>`,
        )
        .join("")}</div>`;
    const title =
      hour === total
        ? "Same distance, different times"
        : hour === delay
          ? "The van sets out"
          : hour === stop + 1
            ? "The one-hour stop ends"
            : hour < delay
              ? "The courier gets a head start"
              : "The van closes the gap";
    const art =
      track("Courier", hour, false) +
      track("Van", driven, true) +
      `<small>1 block = 1 h · Gray = wait · Gold = example stop</small><div class="vdist">${bar("Courier", courier, distance, " km")}${bar("Van", van, distance, " km", "blue")}</div>`;
    const text =
      hour === total
        ? `The courier travels for ${delay} + ${elapsed} = ${total} hours at ${speed} km/h. That’s ${distance} km. The van drives for ${elapsed} − 1 = ${drive} hours. Both reach the same place, so the van drives at <b>${distance} ÷ ${drive} = ${speedVan} km/h</b>. The boxes don’t affect the calculation.`
        : hour <= delay
          ? `After ${hour} hours, the courier has gone ${hour} × ${speed} = ${courier} km. The van starts at hour ${delay}.`
          : hour === stop + 1
            ? `The courier adds another ${speed} km while the van stays at ${van} km. The van's clock runs, but its driving time stays at ${driven} hours.`
            : `At the calculated speed of ${speedVan} km/h the van gains ${speedVan - speed} km per driving hour. The gap is now ${courier - van} km.`;
    return {
      ...note(title, art, text),
      hour,
      stop,
      delay,
      courier,
      van,
      driven,
    };
  });
}
function binary(n) {
  const steps = [];
  for (let end = n; end >= 1; end = Math.floor(end / 2)) {
    const mid = Math.ceil(end / 2);
    const track = `<div class="vlabel">Search positions 1–${end}</div><div class="vtrack"><i style="width:${(100 * (mid - 1)) / end}%"></i><i class="pause" style="width:max(4px,${100 / end}%)"></i></div>`;
    steps.push(
      note(
        "Check position " + mid,
        track +
          flow(
            mid === 1 ? ["1 · Found"] : [end + " choices", mid - 1 + " left"],
          ),
        mid === 1
          ? `That took ${Math.log2(n + 1)} checks. Scanning backward to reach the first item would take ${n}.`
          : `Imagine the target is the smallest entry. It’s below the gold midpoint, so only the green positions 1 through ${mid - 1} remain. Zoom in on those next.`,
      ),
    );
  }
  return steps;
}
function cycle(q) {
  const [a, b, c] = nums(q.prompt),
    meet = q.variant === 0,
    head = q.variant === 2;
  const lead = head ? a * b : meet ? a : b,
    rate = head ? c - a : meet ? b + c : a - c;
  return seq(q.answer + 1).map((t) =>
    note(
      "After " + t + " h",
      bar("Gap remaining", lead - rate * t, lead, head ? " mi" : " km") +
        flow([lead, "− " + rate + " × " + t, lead - rate * t]),
      (head ? `The head start is ${a} × ${b} = ${lead} miles. ` : "") +
        (meet
          ? "Both riders shrink the gap, so add their speeds."
          : "They move in the same direction, so subtract their speeds.") +
        ` Each hour removes ${rate} from the gap.`,
    ),
  );
}
function numbers(q) {
  const [a, b, c, d, e] = nums(q.prompt),
    adv = q.difficulty === 2 || !q.method,
    v = q.variant;
  const vals = q.steps.map((x) => parse(x.answer)),
    last = vals.at(-1);
  let art = "";
  switch (q.topic) {
    case "sets": {
      const [l, m, r] = q.venn || [d - vals[1], vals[1], e - vals[1]];
      const only = adv || v === 2,
        both = !adv && v === 1;
      art =
        `<svg viewBox="0 0 300 150" class="vsvg"><circle cx="106" cy="76" r="70" fill="#65d9aa" opacity=".6"/><circle cx="194" cy="76" r="70" fill="#8eaaef" opacity=".6"/>${[l, m, r].map((x, i) => `<g transform="translate(${76 + i * 74} 78)"><text y="-15">${["A only", "Both", "B only"][i]}</text><text y="12" font-size="22" font-weight="800" fill="${(only ? i !== 1 : both ? i === 1 : true) ? "#07543b" : "#63716e"}">${x}</text></g>`).join("")}</svg>` +
        flow(both ? [m] : only ? [l, r] : [l, m, r], -1, "+");
      break;
    }
    case "math": {
      if (adv)
        art = bars(["Left", "Before donation", "Original"], [b, vals[0], last]);
      else if (v < 2) {
        const tens = vals[0];
        art =
          bar("Tens contribution", tens, last) +
          bar("Remaining part", last - tens, last, "", "blue") +
          flow([tens, last - tens], -1, "+");
      } else {
        const n = v === 2 ? a : a / 5,
          den = v === 2 ? b : 20;
        art =
          strip(
            seq(den).map(() => (v === 2 ? c / b : b / 20)),
            (i) => i < n,
          ) + `<small>Take ${n} of ${den} equal parts.</small>`;
      }
      break;
    }
    case "workers": {
      const team = adv ? a : c,
        days = adv ? d : last,
        original = adv ? b - c : b;
      art =
        bars(
          ["Original team", "New team"],
          [a, adv ? team + last : team],
          " people",
        ) +
        bars(
          ["Original time left", "New time left"],
          [original, days],
          adv ? " days" : " h",
        );
      break;
    }
    case "changes":
      art = adv
        ? bars(
            ["Bill", "Before fee", "Before discount", "Original"],
            [d, ...vals],
            " dollars",
          )
        : bars(
            ["Start", "After first change", "After second"],
            [a, vals[1], last],
          );
      break;
    case "average":
      art = adv
        ? bars(["First leg", "Break", "Time left"], [e, c / 60, vals[1]], " h")
        : bars(
            ["First leg", "Second leg"],
            v === 2 ? vals.slice(0, 2) : [b, d],
            " h",
          );
      break;
    case "prob": {
      if (adv)
        art =
          bar("All pairs", vals[0], vals[0]) +
          bar("Mixed pairs", vals[1], vals[0], "", "blue");
      else
        art = ["First draw", "Second draw"]
          .map((label, i) => {
            const [n, m = 1] = String(q.steps[i + 1].answer)
              .split("/")
              .map(Number);
            return (
              `<b>${label} · ${n}/${m}</b>` +
              bar(
                "Favorable share",
                +((100 * n) / m).toFixed(1),
                100,
                "%",
                i ? "blue" : "",
              )
            );
          })
          .join("");
      break;
    }
    case "weighted":
      art = bars(
        ["Group 1", "Combined", "Group 2"],
        adv ? [c, a, last] : [b, last, d],
        adv ? " units" : " points",
      );
      break;
    case "work":
      art = adv
        ? bars(
            ["First printer", "Second printer", "Together"],
            [vals[1], last, a],
            "/min",
          )
        : v === 3
          ? bars(["One pump", "Other pump", "Together"], [a, b, last], " h")
          : bars(["Ana", "Bo", "Together"], [a, b, a + b], "/h");
      break;
    case "logic":
      art = adv
        ? flow([last, "reverse", (last % 10) * 10 + Math.floor(last / 10)])
        : v === 0
          ? flow([a, b, c, d, last])
          : flow([c, c - b, last]);
      break;
    case "data":
      art = adv
        ? bars(["Combined", "A", "B"], [a, vals[0], vals[1]])
        : bars(
            ["Line A", "Line B"],
            q.table.slice(1).map(([, m, h, u]) => m * h * u),
            " units",
          );
      break;
  }
  return q.steps.map((step, i) =>
    note(
      step.ask,
      art +
        `<div class="veq">${step.expr} = <b>${step.answer} ${step.unit || ""}</b></div>`,
      i === 0
        ? q.tip
        : i === q.steps.length - 1
          ? "This is the requested quantity. Check its units against the question."
          : q.steps[i - 1].ask + " → " + q.steps[i - 1].answer,
    ),
  );
}
function riddles(q) {
  const [a, b, c, d, e] = nums(q.prompt);
  switch (q.variant) {
    case 0:
      return [0, 1].map((i) =>
        note(
          i ? "One more forces a match" : "Build the largest failure",
          strip(
            seq(a).map((_, j) => "●".repeat(c - 1 + (j === 0 ? i : 0))),
            (j) => i && j === 0,
          ),
          i
            ? `Any color now reaches ${c}. That takes ${q.answer} draws.`
            : `Each group represents a color. ${a} × ${c - 1} = ${q.answer - 1} socks can still miss the goal.`,
        ),
      );
    case 1: {
      const pages = seq(c).map((i) => String(i + 1));
      const counts = [1, 2, 3].map(
        (j) => pages.filter((s) => s.at(-j) === String(a)).length,
      );
      return counts.map((n, i) =>
        note(
          ["Units", "Tens", "Hundreds"][i] + " column",
          bars(
            ["Units", "Tens", "Hundreds"].slice(0, i + 1),
            counts.slice(0, i + 1),
          ),
          `${n} occurrences in this column. Running count = ${counts.slice(0, i + 1).reduce((x, y) => x + y)}. Count a repeated digit once in each column.`,
        ),
      );
    }
    case 2: {
      const start = (Math.floor(a / b) + 1) * b,
        xs = seq((q.answer - start) / b + 1).map((i) => start + i * b);
      return xs.map((x, i) =>
        note(
          "Try the next multiple of " + b,
          strip(xs.slice(0, i + 1), (j) => i === j),
          `${x} divided by ${d} leaves ${x % d}. ${x % d === c ? "This matches the required remainder." : "We need " + c + ", so add " + b + "."}`,
        ),
      );
    }
    case 3: {
      let first = a;
      while (first % b) first += a;
      return seq(q.answer / first).map((i) =>
        note(
          "Coincidence " + (i + 1),
          flow(seq(i + 2).map((j) => j * first + " min")),
          `Every ${first} minutes both clocks align. That is ${first / a} cycles of ${a} and ${first / b} cycles of ${b}.`,
        ),
      );
    }
    case 4:
      return [
        note(
          "Choose an unordered pair",
          flow([a + " choices", a - 1 + " remaining", "÷ 2"]),
          `Swapping the representatives leaves the same team. There are ${(a * (a - 1)) / 2} pairs.`,
        ),
        note(
          "Add one observer",
          flow([(a * (a - 1)) / 2 + " pairs", "× " + b, q.answer]),
          q.tip,
        ),
      ];
    default: {
      const cases = seq(Math.floor(a / b) + 1).map((i) => {
        const j = Math.floor((a - b * i) / d);
        return [i, j, i * c + j * e];
      });
      const best = cases.find((x) => x[2] === q.answer);
      return [
        note(
          "Compare all possible A counts",
          `<div class="vplot">${cases.map(([i, j, n]) => `<i class="${n === q.answer ? "winner" : ""}" style="height:${(n * 100) / q.answer}%"></i>`).join("")}</div>`,
          "Each column adds one A task, starting at zero. Fill the spare time with B. The tallest columns score the most points.",
        ),
        note(
          "One winning mix",
          flow([best[0] + " × " + c, best[1] + " × " + e], -1, "+"),
          `${best[0]} A and ${best[1]} B use ${best[0] * b + best[1] * d} of ${a} minutes and earn ${q.answer} points.`,
        ),
      ];
    }
  }
}
export function frames(q) {
  const { topic: t, variant: v, prompt, tip, answer } = q;
  const [a, b, c, d] = nums(prompt);
  if (t === "quick")
    return [note("Work through the quantities", flow(q.path), tip)];
  if (t === "odd")
    return [
      note(
        "Test the rule",
        q.options
          .map((n) =>
            flow(
              [n, q.checks.find(([value]) => value === n)[1]],
              n === answer ? 1 : -1,
            ),
          )
          .join(""),
        tip,
      ),
    ];
  if (t === "speed")
    return prompt.startsWith("A courier") ? journey(q) : cycle(q);
  if (q.steps) return numbers(q);
  if (t === "code")
    return q.trace.map((state, i) =>
      note(
        "Execution step " + (i + 1),
        `<pre>${q.code}</pre>` + flow([i ? q.trace[i - 1] : "Start", state]),
        tip,
      ),
    );
  if (t === "riddle") return riddles(q);
  if (t === "series") {
    const x = prompt.split("\n")[1].split(" · "),
      j = x.indexOf("?");
    const filled = x.map((n) => (n === "?" ? answer : +n));
    const clues = [
      flow([
        "+" + (filled[1] - filled[0]),
        "×" + filled[2] / filled[1],
        "repeat",
      ]),
      flow(
        filled.slice(1).map((n, k) => "+" + (n - filled[k])),
        j - 1,
      ),
      flow(
        [filled[j - 2], filled[j - 1], answer - filled[j - 2] - filled[j - 1]],
        -1,
        "+",
      ),
      flow(
        filled.filter((_, k) => k % 2 === j % 2),
        Math.floor(j / 2),
      ),
    ][v];
    return [
      note(
        "Locate the gap",
        strip(x, (i) => i === j),
        tip.split(" Full row")[0],
      ),
      note(
        [
          "Alternate operations",
          "Compare neighboring gaps",
          "Add the previous pair and offset",
          "Follow the same positions",
        ][v],
        clues + strip(filled, (i) => i === j),
        "The highlighted term belongs in position " + (j + 1) + ".",
      ),
    ];
  }
  if (t === "visual") {
    const tile = q.figures["ABCD".indexOf(answer)];
    return [
      note("Track one feature at a time", q.art, tip),
      note(
        "Complete the row",
        q.art.replace(
          "<div>?</div>",
          '<div class="inserted">' + tile + "</div>",
        ),
        "Check the arrow, tab and dots across the completed row.",
      ),
    ];
  }
  if (t === "deduction") {
    const rules = [...prompt.matchAll(/Every (\w+) record is (\w+)/g)];
    const chain = [rules[0][1], ...rules.map((x) => x[2])];
    return [
      note(
        "Follow the implications",
        flow(chain),
        "Each arrow means the left property guarantees the next one.",
      ),
      note(
        "Reverse and negate",
        flow([...chain].reverse().map((x) => "not " + x)),
        tip,
      ),
    ];
  }
  if (t === "constraints") {
    const people = tip.split("order is ")[1].slice(0, -1).split(", ");
    const slots = people.map((_, i) =>
      v === 2
        ? i < Math.ceil(people.length / 2)
          ? "Red"
          : "Blue"
        : v === 1
          ? ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat"][i]
          : i + 1,
    );
    const clues = prompt.split("\n").filter((x) => x.startsWith("•"));
    return clues.map((clue, i) =>
      note(
        "Check clue " + (i + 1),
        '<div class="vflow">' +
          people
            .map((p, k) =>
              chip(slots[k] + "<br>" + p, clue.includes(p) ? "hot" : ""),
            )
            .join("") +
          "</div>",
        clue.slice(2) +
          " This is one valid arrangement." +
          (i === clues.length - 1
            ? " Every valid arrangement gives the same answer."
            : ""),
      ),
    );
  }
  if (t === "perception") {
    const ref = prompt.split("\n")[1];
    if (v === 3)
      return [
        note(
          "Test each end",
          strip(ref.split(/\s+/), (i) => {
            const x = ref.split(/\s+/)[i];
            return +x[0] % 2 && !(+x[3] % 2);
          }),
          "Only the green blocks start odd and end even.",
        ),
      ];
    return q.options.map((x, i) =>
      note(
        "Compare option " + "ABCD"[i],
        '<div class="vchars">' +
          [ref, x]
            .map(
              (str) =>
                "<div>" +
                [...str]
                  .map((s, j) => chip(s, s === ref[j] ? "hot" : "wrong"))
                  .join("") +
                "</div>",
            )
            .join("") +
          "</div>",
        x === ref
          ? "Every character lines up."
          : "The orange characters differ from the top row.",
      ),
    );
  }
  if (t === "verbal") {
    if (v === 0)
      return [
        note(
          "Instrument → measurement",
          flow(prompt.split(".")[0].split(" → ")) +
            flow([prompt.split("relationship. ")[1].split(" →")[0], answer]),
          tip,
        ),
      ];
    if (v === 1)
      return [
        note(
          "Two possible explanations",
          flow(["New checklist", "Higher output"]) +
            flow(["Easier work", "Higher output"]),
          tip,
        ),
      ];
    return [
      note(
        "Counts at noon",
        bars(["First branch", "Second branch"], [a, b]),
        "We know how many items were finished by noon.",
      ),
      note(
        "What is missing?",
        flow(["Items", "÷ staff hours?", "Efficiency?"]),
        tip,
      ),
    ];
  }
  if (t === "interpret") {
    if (v === 1) {
      const domain = seq(b).map((i) => i + 1);
      const sets = prompt
        .split("\n")
        .slice(1)
        .map((line) =>
          domain.filter((x) =>
            line.includes("multiple")
              ? x % c === 0
              : line.includes("least")
                ? x >= c
                : line.includes("most")
                  ? x <= c
                  : line.includes("below")
                    ? x < c
                    : x === c,
          ),
        );
      sets.push(sets[0].filter((x) => sets[1].includes(x)));
      return sets.map((xs, j) =>
        note(
          ["Statement A", "Statement B", "Both statements"][j],
          strip(domain, (k) => xs.includes(k + 1)),
          xs.length +
            " possible value" +
            (xs.length === 1 ? " remains." : "s remain.") +
            " A single green value determines X.",
        ),
      );
    }
    const [u, m, w, n, loss] = nums(tip);
    return [
      note(
        "Multiply each rate by time",
        bars(["Line A", "Line B"], [u * m, w * n]),
        "Each bar represents total units before any discards.",
      ),
      note("Combine outputs", flow([u * m + w * n, "− " + loss, answer]), tip),
    ];
  }
  if (v === 0) return binary(a);
  if (v === 1)
    return [a - 1, a + 1, a + 2].map((x, i) =>
      note(
        "Example input " + x,
        flow([
          "count " + Math.max(i - 1, 0),
          x + (x > a ? " > " : " ≤ ") + a,
          "count " + i,
        ]),
        tip,
      ),
    );
  const lines = prompt.split("\n").slice(1);
  return [...String(answer)].map((n, i) =>
    note(
      "Instruction " + (i + 1),
      '<div class="vsteps">' +
        [...String(answer)]
          .map((x, j) => chip(lines[x - 1], i === j ? "hot" : ""))
          .join("") +
        "</div>",
      tip,
    ),
  );
}
export function explain(q, info) {
  const pages = frames(q),
    last = pages.length - 1,
    clock = pages[0].hour != null;
  let pos = clock ? last : 0;
  info(
    clock ? "Catch-up timeline" : "Visual walkthrough",
    `<div class="walk">
 <details><summary>Question</summary><p>${q.prompt}</p></details>
 <div id="vframe"></div>
 ${last ? `<div class="vnav"><button id="vprev">Back</button><span id="vcount"></span><button id="vnext">Next</button></div><input id="vslider" aria-label="${clock ? "Elapsed hours" : "Explanation step"}" type="range" min="0" max="${last}" value="${pos}">` : ""}
 ${
   clock
     ? `<div class="vjumps">${[
         [0, "Start"],
         [pages[0].delay, "Van leaves"],
         [pages[0].stop + 1, "Stop ends"],
         [last, "Meet"],
       ]
         .map(([n, label]) => `<button data-jump="${n}">${label}</button>`)
         .join(
           "",
         )}</div><small>The stop’s timing is illustrative. Only its duration matters.</small>`
     : ""
 }
 <div class="vanswer">Answer · ${result(q)}${clock ? " km/h" : ""}</div></div>`,
  );
  const walk = document.querySelector(".walk");
  const find = (id) => walk.querySelector("#v" + id);
  function show(i) {
    pos = i;
    const p = pages[i];
    find("frame").innerHTML = `<h3>${p.title}</h3>${p.art}<p>${p.text}</p>`;
    if (!last) return;
    find("slider").value = i;
    find("count").textContent = clock
      ? "Hour " + i + " of " + last
      : "Step " + (i + 1) + " of " + pages.length;
    find("prev").disabled = !pos;
    find("next").textContent = pos === last ? "Replay" : "Next";
  }
  if (last) {
    find("slider").oninput = (e) => show(+e.target.value);
    find("prev").onclick = () => show(Math.max(0, pos - 1));
    find("next").onclick = () => show(pos === last ? 0 : pos + 1);
    walk
      .querySelectorAll("[data-jump]")
      .forEach((el) => (el.onclick = () => show(+el.dataset.jump)));
  }
  show(pos);
  walk.closest("dialog").scrollTop = 0;
}
