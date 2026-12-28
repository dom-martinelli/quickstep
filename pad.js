export const padHTML = `<details id="pad"><summary>Scratchpad</summary><textarea maxlength="2500" placeholder="Notes" aria-label="Notes"></textarea><div id="cells"></div><canvas width="800" height="340" aria-label="Drawing area"></canvas><div class="row"><small>Draw with touch or mouse</small><button type="button" id="clearInk">Clear drawing</button></div></details>`;
export function mount(s, save) {
  const el = document.querySelector("#pad");
  if (!el) return;
  const pad = (s.pad ??= { cells: [], lines: [] });
  el.open = !!pad.open;
  el.ontoggle = () => {
    pad.open = el.open;
    save();
  };
  function mark() {
    pad.used = true;
    save();
  }
  const note = el.querySelector("textarea");
  note.value = pad.text || "";
  note.oninput = () => {
    pad.text = note.value;
    mark();
  };
  for (let i = 0; i < 12; i++) {
    const input = document.createElement("input");
    input.setAttribute("aria-label", "Table cell " + (i + 1));
    input.maxLength = 40;
    input.value = pad.cells[i] || "";
    input.oninput = () => {
      pad.cells[i] = input.value;
      mark();
    };
    el.querySelector("#cells").append(input);
  }
  const c = el.querySelector("canvas"),
    ctx = c.getContext("2d");
  ctx.lineWidth = 4;
  ctx.strokeStyle = "#145b45";
  ctx.lineCap = "round";
  function line(a, b) {
    ctx.beginPath();
    ctx.moveTo(...a);
    ctx.lineTo(...b);
    ctx.stroke();
  }
  for (const points of pad.lines)
    points.forEach((p, i) => line(points[i - 1] || p, p));
  let points = null;
  function move(e) {
    if (!points) return;
    const box = c.getBoundingClientRect(),
      p = [
        Math.round(((e.clientX - box.left) * 800) / box.width),
        Math.round(((e.clientY - box.top) * 340) / box.height),
      ];
    line(points.at(-1) || p, p);
    points.push(p);
  }
  c.onpointerdown = (e) => {
    c.setPointerCapture(e.pointerId);
    points = [];
    pad.lines.push(points);
    pad.used = true;
    move(e);
  };
  c.onpointermove = move;
  c.onlostpointercapture = () => {
    points = null;
    save();
  };
  el.querySelector("#clearInk").onclick = () => {
    ctx.clearRect(0, 0, 800, 340);
    pad.lines = [];
    save();
  };
}
