// Puts the face scan's files in public/mediapipe, so phones load them from our server and not from Google.
import { createHash } from "node:crypto";
import { copyFileSync, existsSync, mkdirSync, readFileSync, statSync, writeFileSync } from "node:fs";
import { join, resolve } from "node:path";

const here = resolve(import.meta.dirname, "..");
const pkg = join(here, "node_modules/@mediapipe/tasks-vision");
const { version } = JSON.parse(readFileSync(join(pkg, "package.json"), "utf8"));
const out = join(here, "public/mediapipe", version);
mkdirSync(out, { recursive: true });

for (const name of ["vision_wasm_internal.js", "vision_wasm_internal.wasm"]) {
  const [from, to] = [join(pkg, "wasm", name), join(out, name)];
  if (!existsSync(to) || statSync(to).size !== statSync(from).size) copyFileSync(from, to);
}

const MODEL = "https://storage.googleapis.com/mediapipe-models/face_landmarker/face_landmarker/float16/1/face_landmarker.task";
const SHA256 = "64184e229b263107bc2b804c6625db1341ff2bb731874b0bcc2fe6544e0bc9ff";
const model = join(out, "face_landmarker.task");
const good = (data) => createHash("sha256").update(data).digest("hex") === SHA256;
if (!existsSync(model) || !good(readFileSync(model))) {
  console.log("Getting the face model from Google (3.6 MB)...");
  const res = await fetch(MODEL, { signal: AbortSignal.timeout(60_000) });
  const data = Buffer.from(await res.arrayBuffer());
  if (!res.ok || !good(data)) {
    console.error("The face model did not arrive correctly. Check the internet and try again.");
    process.exit(1);
  }
  writeFileSync(model, data);
}
console.log("Face scan files are ready.");
