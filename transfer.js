import {
  serialize,
  deserialize,
  limit,
  merge,
  frames,
  Receiver,
  snapshot,
} from "./sync.js";
import { drawQR, readQR } from "./vendor/qr.js";

export function transfers({ modal, info, button, press, db, commit }) {
  let current = null;
  function stop() {
    if (!current) return;
    current.stop?.();
    current = null;
  }
  modal.addEventListener("close", () => {
    if (!modal.open) stop();
  });
  const status = () => '<p role="status" id="transfer-status"></p>';
  const say = (text) => {
    const el = modal.querySelector("#transfer-status");
    if (el) el.textContent = text;
  };
  const option = (action, name) => button("sync-" + action, name, "choice");
  const fileInput = '<input type="file" id="sync-file" hidden>';
  const backup = () =>
    option("share", "Share file or AirDrop") +
    option("save", "Save backup file");
  const back = () => button("sync-home", "Back to sync", "link");
  function view(title, body) {
    stop();
    current = {};
    info(title, body);
    modal.scrollTop = 0;
    return current;
  }
  function home(message = "") {
    const session = view(
      "Sync progress",
      `
      ${message ? '<div class="notice">' + message + "</div>" : ""}
      <p>Show a code on one device and scan it inside Quickstep on the other. Send the merged progress back to update both.</p>
      <div class="syncPair">${press("sync-show", "Show QR code")}${button("sync-scan", "Scan QR code", "outline")}</div>
      <h3>File backup</h3>${backup()}${option("load", "Import backup file")}${fileInput}${status()}
      <small>Only share with your own devices. Codes and files contain your practice history. Nothing is uploaded.</small>`,
    );
    // Prepare the file before a tap so the system share sheet retains user activation.
    serialize(db())
      .then((text) => {
        if (current === session)
          session.file = new File(
            [text],
            "Quickstep-" + new Date().toISOString().slice(0, 10) + ".json",
            { type: "application/json" },
          );
      })
      .catch(() => {
        if (current === session)
          say("Open the HTTPS version of Quickstep to sync.");
      });
  }
  function preview(data) {
    const before = db();
    const candidate = merge(before, data);
    const { added, db: after } = candidate;
    const changed =
      JSON.stringify(snapshot(before)) !== JSON.stringify(snapshot(after));
    const sendBack = JSON.stringify(snapshot(after)) !== JSON.stringify(data);
    if (!changed)
      return home(
        sendBack
          ? "No new answers here. Send this device’s progress back to update the other device."
          : "Already in sync. No changes needed.",
      );
    view(
      "Merge progress?",
      `
      <div class="metrics"><div><b>+${added}</b><small>New answers</small></div><div><b>+${after.xp - before.xp}</b><small>XP</small></div></div>
      <p>You’ll have ${after.xp} XP and ${after.days.length} practice day${after.days.length === 1 ? "" : "s"}. Shared answers count once. Your settings stay on this device.</p>
      ${press("sync-merge", "Merge progress")}${button("sync-home", "Cancel", "link")}${status()}`,
    );
    current.confirm = () => {
      commit(before, after);
      home(
        `Merged ${added} new answer${added === 1 ? "" : "s"}. ` +
          (sendBack
            ? "Now show the merged code or share a fresh file back to the first device."
            : "Both copies match."),
      );
    };
  }
  async function show() {
    const session = view(
      "Show QR code",
      `
      <p>On the other device, open Progress → Sync → Scan QR code.</p>
      <canvas id="sendCode" aria-label="Quickstep progress QR code"></canvas>${status()}
      <div id="transport"></div>${back()}`,
    );
    if (!window.CompressionStream)
      throw Error(
        "QR encoding is unavailable here. Use a backup file instead.",
      );
    const codes = await frames(await serialize(db()));
    if (session !== current) return;
    const canvas = modal.querySelector("canvas"),
      controls = modal.querySelector("#transport");
    let index = 0,
      timer;
    function paint() {
      drawQR(
        canvas,
        codes[index],
        { errorCorrectionLevel: "M", margin: 4, scale: 8 },
        (err) => {
          if (err) throw err;
          canvas.removeAttribute("style");
        },
      );
      say(
        codes.length === 1
          ? "Keep this code visible until scanned."
          : `Code ${index + 1} of ${codes.length} · Keep scanning as they cycle.`,
      );
    }
    function move(n) {
      index = (index + n + codes.length) % codes.length;
      paint();
    }
    function play() {
      clearInterval(timer);
      timer = setInterval(() => move(1), 1400);
    }
    session.stop = () => clearInterval(timer);
    paint();
    if (codes.length > 1) {
      controls.innerHTML =
        '<div class="row">' +
        button("sync-prev", "Previous", "link") +
        button("sync-pause", "Pause", "link") +
        button("sync-next", "Next", "link") +
        "</div><small>For long transfers, AirDrop is faster.</small>";
      const toggle = controls.querySelector("[data-a=sync-pause]");
      session.step = (n) => {
        if (!n && toggle.textContent === "Play") {
          play();
          toggle.textContent = "Pause";
          return;
        }
        clearInterval(timer);
        toggle.textContent = "Play";
        move(n);
      };
      play();
    }
  }
  async function scan() {
    const session = view(
      "Scan QR code",
      `
      <p>Center the entire code. For multiple codes, keep the camera steady until all are read.</p>
      <video playsinline muted autoplay></video>${status()}
      ${option("photo", "Read QR from image")}<input type="file" id="sync-photo" accept="image/*" hidden>${back()}`,
    );
    const video = modal.querySelector("video"),
      canvas = document.createElement("canvas");
    const ctx = canvas.getContext("2d", { willReadFrequently: true });
    if (!window.DecompressionStream)
      throw Error(
        "QR decoding is unavailable here. Use a backup file instead.",
      );
    const reader = new Receiver();
    let timer,
      stream,
      busy = false;
    session.stop = () => {
      clearTimeout(timer);
      stream?.getTracks().forEach((t) => t.stop());
      video.srcObject = null;
    };
    async function inspect(image, w, h, photo = false) {
      if (session !== current || busy || !w || !h) return;
      busy = true;
      try {
        const factor = Math.min(1, (photo ? 1600 : 960) / Math.max(w, h));
        canvas.width = Math.round(w * factor);
        canvas.height = Math.round(h * factor);
        ctx.drawImage(image, 0, 0, canvas.width, canvas.height);
        const pixels = ctx.getImageData(0, 0, canvas.width, canvas.height);
        const code = readQR(pixels.data, pixels.width, pixels.height, {
          inversionAttempts: "dontInvert",
        });
        if (!code) {
          if (photo) say("No QR code found. Try a closer, sharper image.");
          return;
        }
        const data = await reader.read(code.data);
        if (session !== current) return;
        if (data) preview(data);
        else
          say(`Read ${reader.parts.size} of ${reader.n} codes. Keep scanning.`);
      } catch (e) {
        if (session === current) say(e.message);
      } finally {
        busy = false;
      }
    }
    session.photo = async (file) => {
      const image = new Image();
      image.src = URL.createObjectURL(file);
      try {
        await image.decode();
        await inspect(image, image.naturalWidth, image.naturalHeight, true);
      } finally {
        URL.revokeObjectURL(image.src);
      }
    };
    async function loop() {
      if (session !== current) return;
      if (video.readyState >= 2)
        await inspect(video, video.videoWidth, video.videoHeight);
      if (session === current) timer = setTimeout(loop, 140);
    }
    try {
      say("Waiting for camera access…");
      stream = await navigator.mediaDevices.getUserMedia({
        audio: false,
        video: {
          facingMode: { ideal: "environment" },
          width: { ideal: 1280 },
          height: { ideal: 960 },
        },
      });
      if (session !== current) {
        session.stop();
        return;
      }
      video.muted = true;
      video.srcObject = stream;
      await video.play();
      if (session !== current) return;
      say("Looking for a Quickstep code…");
      loop();
    } catch {
      session.stop();
      if (session === current) {
        video.hidden = true;
        say(
          "Camera unavailable. Allow camera access, pick a QR image or import a backup file.",
        );
      }
    }
  }
  async function exportFile(share) {
    const session = current;
    const file = session.file;
    if (!file) {
      say("Preparing your backup. Try again in a moment.");
      return;
    }
    if (session !== current) return;
    if (share && navigator.canShare?.({ files: [file] })) {
      try {
        await navigator.share({ files: [file] });
        if (session === current)
          say(
            "On the receiving device, save the file, then choose Import backup file in Quickstep.",
          );
        return;
      } catch (e) {
        if (e.name === "AbortError" || session !== current) return;
      }
    }
    const a = document.createElement("a");
    a.href = URL.createObjectURL(file);
    a.download = file.name;
    document.body.append(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(a.href), 30000);
    say(
      "Use Share → AirDrop on the saved file. On the other device, choose Import backup file.",
    );
  }
  modal.addEventListener("change", async (e) => {
    const input = e.target;
    if (!["sync-photo", "sync-file"].includes(input.id)) return;
    const file = input.files?.[0],
      session = current;
    if (!file || !session) return;
    input.value = "";
    try {
      if (input.id === "sync-photo") return await session.photo(file);
      if (file.size > limit)
        throw Error("File too large. Choose a Quickstep backup.");
      const data = await deserialize(await file.text());
      if (session === current) preview(data);
    } catch (e) {
      if (session === current) say(e.message);
    }
  });
  async function action(a) {
    if (a === "sync-home") home();
    if (a === "sync-show") await show();
    if (a === "sync-scan") await scan();
    if (a === "sync-load") modal.querySelector("#sync-file").click();
    if (a === "sync-photo") modal.querySelector("#sync-photo").click();
    if (a === "sync-share" || a === "sync-save")
      await exportFile(a === "sync-share");
    if (a === "sync-merge") current.confirm();
    if (a === "sync-prev") current.step(-1);
    if (a === "sync-next") current.step(1);
    if (a === "sync-pause") current.step(0);
  }
  return (a) => action(a).catch((e) => say(e.message));
}
