// Makes the launch film from video/film.html: public/film.mp4 (wide), public/film-tall.mp4 (phones, Reels) and their first pictures.
// Needs Chrome and ffmpeg on this computer. `node scripts/make-video.mjs still 3,8,15` only saves those seconds as one picture each, to look at.
// `node scripts/make-video.mjs sound` keeps the pictures and only puts new sound on both films. The voice comes from scripts/make-voice.py.
import { execFileSync, spawn } from "node:child_process";
import { copyFileSync, mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { pathToFileURL } from "node:url";
import { music } from "../video/music.mjs";

const root = resolve(import.meta.dirname, ".."), FPS = 30, LENGTH = 36, WORKERS = 4;
const chrome = process.env.CHROME_PATH || "C:/Program Files/Google/Chrome/Application/chrome.exe";
const work = mkdtempSync(join(tmpdir(), "kmf-film-"));
const ff = (...args) => execFileSync("ffmpeg", ["-y", "-loglevel", "error", ...args], { stdio: "inherit" });

/** The music, softer while somebody speaks, with the voice on top. */
function sound() {
  const tune = join(work, "music.wav"), mix = join(work, "mix.wav"); writeFileSync(tune, music(LENGTH));
  ff("-i", tune, "-i", join(root, "video/voice.flac"), "-filter_complex", [
    "[1:a]aresample=48000,highpass=f=75,equalizer=f=3500:t=q:w=1:g=2,acompressor=threshold=0.1:ratio=2.5:attack=8:release=120:makeup=1.6,pan=stereo|c0=c0|c1=c0,asplit[voice][key]",
    "[0:a]volume=-3dB[tune]", "[tune][key]sidechaincompress=threshold=0.04:ratio=2:attack=60:release=500[low]",
    "[low][voice]amix=inputs=2:normalize=0,volume=2.5dB,alimiter=limit=0.84:level=0[out]"].join(";"), "-map", "[out]", "-ar", "48000", "-t", String(LENGTH), mix);
  return mix;
}

/** One Chrome without a window, showing the film at one size. */
async function camera(n, tall) {
  const [w, h] = tall ? [1080, 1920] : [1920, 1080];
  const child = spawn(chrome, ["--headless=new", "--remote-debugging-port=0", `--user-data-dir=${join(work, `chrome-${tall}-${n}`)}`, "--hide-scrollbars", "--force-device-scale-factor=1", "--no-first-run", "--mute-audio", `--window-size=${w},${h}`, "about:blank"], { stdio: ["ignore", "ignore", "pipe"] });
  const address = await new Promise((go, no) => { let s = ""; child.stderr.on("data", (d) => { s += d; const m = /ws:\/\/\S+/.exec(s); if (m) go(m[0]); }); child.once("exit", () => no(new Error(`Chrome did not start: ${s}`))); });
  const ws = new WebSocket(address);
  await new Promise((go) => ws.addEventListener("open", go, { once: true }));
  let id = 0, session; const waiting = new Map();
  ws.addEventListener("message", (e) => { const m = JSON.parse(e.data); const w = waiting.get(m.id); if (w) { waiting.delete(m.id); m.error ? w.no(new Error(m.error.message)) : w.go(m.result); } });
  const send = (method, params = {}) => new Promise((go, no) => { waiting.set(++id, { go, no }); ws.send(JSON.stringify({ id, method, params, ...(session ? { sessionId: session } : {}) })); });
  const { targetId } = await send("Target.createTarget", { url: "about:blank" });
  session = (await send("Target.attachToTarget", { targetId, flatten: true })).sessionId;
  await send("Emulation.setDeviceMetricsOverride", { width: w, height: h, deviceScaleFactor: 1, mobile: false });
  await send("Page.navigate", { url: `${pathToFileURL(join(root, "video/film.html"))}?still${tall ? "&tall" : ""}` });
  const run = async (expression) => { const r = await send("Runtime.evaluate", { expression, awaitPromise: true, returnByValue: true }); if (r.exceptionDetails) throw new Error(r.exceptionDetails.exception?.description); return r.result.value; };
  for (let i = 0; i < 100 && !(await run("typeof seek === 'function' && document.readyState === 'complete'")); i++) await new Promise((g) => setTimeout(g, 50));
  await run("document.fonts.load('800 40px Urbanist').then((f) => { if (!f.length) throw new Error('The font is missing'); return document.fonts.ready.then(() => true); })");
  return {
    shoot: async (t, file) => { await run(`seek(${t})`); writeFileSync(file, Buffer.from((await send("Page.captureScreenshot", { format: "jpeg", quality: 95, optimizeForSpeed: true })).data, "base64")); },
    close: async () => { const gone = new Promise((g) => child.once("exit", g)); await send("Browser.close").catch(() => {}); await gone; },
  };
}

try {
  if (process.argv[2] === "still") {
    const to = process.argv[4] || work; mkdirSync(to, { recursive: true });
    await Promise.all([false, true].map(async (tall) => { const c = await camera(0, tall); for (const t of process.argv[3].split(",")) await c.shoot(Number(t), join(to, `${tall ? "tall" : "wide"}-${t.padStart(5, "0")}.jpg`)); await c.close(); }));
    console.log(to);
  } else if (process.argv[2] === "sound") {
    const wav = sound();
    for (const name of ["film", "film-tall"]) { const film = join(root, "public", `${name}.mp4`), made = join(work, `${name}.mp4`); ff("-i", film, "-i", wav, "-map", "0:v", "-map", "1:a", "-c:v", "copy", "-c:a", "aac", "-b:a", "192k", "-t", String(LENGTH), "-movflags", "+faststart", made); copyFileSync(made, film); console.log(`${name}.mp4 has new sound`); }
  } else {
    const wav = sound();
    for (const tall of [false, true]) {
      const dir = join(work, tall ? "tall" : "wide"), name = tall ? "film-tall" : "film"; mkdirSync(dir);
      const cams = await Promise.all(Array.from({ length: WORKERS }, (_, n) => camera(n, tall)));
      let next = 0; const all = LENGTH * FPS;
      await Promise.all(cams.map(async (c) => { while (next < all) { const f = next++; await c.shoot(f / FPS, join(dir, `${String(f).padStart(5, "0")}.jpg`)); } await c.close(); }));
      ff("-framerate", String(FPS), "-i", join(dir, "%05d.jpg"), "-i", wav, "-c:v", "libx264", "-preset", "slow", "-crf", "25", "-aq-mode", "3", "-pix_fmt", "yuv420p", "-vf", "scale=out_color_matrix=bt709:out_range=tv", "-colorspace", "bt709", "-color_primaries", "bt709", "-color_trc", "bt709", "-c:a", "aac", "-b:a", "192k", "-t", String(LENGTH), "-movflags", "+faststart", join(root, "public", `${name}.mp4`));
      ff("-i", join(dir, `${String(Math.round(10.9 * FPS)).padStart(5, "0")}.jpg`), "-q:v", "3", join(root, "public", `${name}.jpg`));
      console.log(`${name}.mp4 is ready`);
    }
  }
} finally { rmSync(work, { recursive: process.argv[2] !== "still" || Boolean(process.argv[4]), force: true, maxRetries: 5, retryDelay: 200 }); }
