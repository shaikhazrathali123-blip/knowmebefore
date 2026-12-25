import type { FaceLandmarker } from "@mediapipe/tasks-vision";
import type { Look } from "./liveness";

const FILES = "/mediapipe/1.5.0"; // copied there by scripts/face-files.mjs

/** MediaPipe prints plain information as an error, which opens the red error box while developing. */
function quietInfo() {
  const real = console.error;
  if (process.env.NODE_ENV !== "development" || "quiet" in real) return;
  console.error = Object.assign((...a: unknown[]) => (String(a[0]).startsWith("INFO:") ? console.info(...a) : real(...a)), { quiet: true });
}

/** Loads the face reader. Everything runs on this device. */
export async function loadReader(): Promise<FaceLandmarker> {
  quietInfo();
  const { FaceLandmarker } = await import("@mediapipe/tasks-vision");
  const files = { wasmLoaderPath: `${FILES}/vision_wasm_internal.js`, wasmBinaryPath: `${FILES}/vision_wasm_internal.wasm` };
  const make = (delegate: "GPU" | "CPU") => FaceLandmarker.createFromOptions(files, {
    baseOptions: { modelAssetPath: `${FILES}/face_landmarker.task`, delegate },
    runningMode: "VIDEO", numFaces: 2, outputFaceBlendshapes: true,
  });
  return make("GPU").catch(() => make("CPU"));
}

/** Turns one camera picture into the few numbers the scan needs. The picture itself is not kept. */
export function read(reader: FaceLandmarker, video: HTMLVideoElement, now: number): Look {
  const r = reader.detectForVideo(video, now);
  const p = r.faceLandmarks[0];
  if (!p) return { faces: 0, turn: 0.5, closed: 0, smile: 0, height: 0, x: 0.5, y: 0.5 };
  const shape = (name: string) => r.faceBlendshapes[0]?.categories.find((c) => c.categoryName === name)?.score ?? 0;
  // 1 is the nose tip, 234 and 454 the two edges of the face, 10 the forehead and 152 the chin.
  const [a, b] = [p[234], p[454]];
  return {
    faces: r.faceLandmarks.length,
    turn: (p[1].x - a.x) / (b.x - a.x || 1),
    closed: Math.min(shape("eyeBlinkLeft"), shape("eyeBlinkRight")),
    smile: Math.min(shape("mouthSmileLeft"), shape("mouthSmileRight")),
    height: p[152].y - p[10].y,
    x: (a.x + b.x) / 2,
    y: (p[10].y + p[152].y) / 2,
  };
}
