"use client";
import { useEffect, useRef, useState } from "react";
import { loadReader, read } from "@/lib/face-reader";
import { createScan, MOVES, type Move } from "@/lib/liveness";
import { useSend } from "./send";
import { ErrorNote } from "./ui";

const SAY: Record<Move, string> = { blink: "Close your eyes, then open them", left: "Turn your head to your left", right: "Turn your head to your right", smile: "Give a big smile" };
const TIME_LIMIT = 75_000;

const ROUND = 2 * Math.PI * 94;

/** A glowing ring that turns green as the moves are done. */
function Ring({ done }: { done: number }) {
  return (
    <svg viewBox="0 0 200 200" className="ring" aria-hidden="true">
      <defs>
        <linearGradient id="ring-red" x1="0" y1="0" x2="1" y2="1"><stop stopColor="#ff8a7a" /><stop offset=".5" stopColor="#d2042d" /><stop offset="1" stopColor="#8a0322" /></linearGradient>
        <linearGradient id="ring-green" x1="0" y1="0" x2="1" y2="1"><stop stopColor="#5cc487" /><stop offset="1" stopColor="#1f6b3e" /></linearGradient>
      </defs>
      <circle cx="100" cy="100" r="94" stroke="url(#ring-red)" />
      <circle cx="100" cy="100" r="94" stroke="url(#ring-green)" className="on" strokeDasharray={ROUND} strokeDashoffset={ROUND * (1 - done / MOVES)} transform="rotate(-90 100 100)" />
    </svg>
  );
}

function cameraProblem(e: unknown) {
  const name = e instanceof DOMException ? e.name : "";
  if (name === "NotAllowedError") return "The camera is blocked. Allow it for this site in your browser settings, then try again.";
  if (name === "NotFoundError" || name === "OverconstrainedError") return "We could not find a camera. Open this page on a phone or computer that has one.";
  if (name === "NotReadableError") return "Another app is using your camera. Close it, then try again.";
  return "";
}

export function FaceScan() {
  const { send, error: sendError, setError: setSendError } = useSend();
  const video = useRef<HTMLVideoElement>(null);
  const stop = useRef<(() => void) | null>(null);
  const [stage, setStage] = useState<"ask" | "opening" | "scan" | "saving">("ask");
  const [view, setView] = useState({ done: 0, say: "", move: null as Move | null });
  const [error, setError] = useState("");

  useEffect(() => () => stop.current?.(), []);

  async function start() {
    let over = false;
    let stream: MediaStream | undefined;
    let reader: Awaited<ReturnType<typeof loadReader>> | undefined;
    let timer = 0;
    const end = () => {
      if (over) return;
      over = true;
      clearTimeout(timer);
      stream?.getTracks().forEach((t) => t.stop());
      reader?.close();
      if (video.current) video.current.srcObject = null;
      stop.current = null;
    };
    const fail = (message: string) => { if (over) return; end(); setError(message); setStage("ask"); };
    stop.current = end;
    setError("");
    setSendError("");
    setView({ done: 0, say: "Opening your camera", move: null });
    setStage("opening");

    if (!navigator.mediaDevices?.getUserMedia) return fail("This browser cannot open the camera here. Use Chrome or Safari, on a secure (https) address.");
    try {
      stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: "user", width: { ideal: 640 }, height: { ideal: 480 } }, audio: false });
      if (over) return stream.getTracks().forEach((t) => t.stop());
      stream.getVideoTracks()[0].addEventListener("ended", () => fail("The camera stopped. Please try again."));
      const el = video.current!;
      el.srcObject = stream;
      await el.play();
      setView({ done: 0, say: "Getting ready", move: null });
      reader = await loadReader();
      if (over) return reader.close();
      const res = await fetch("/api/me/face/start", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ agree: true }) });
      const plan = (await res.json()) as { id: string; moves: Move[]; error?: string };
      if (!res.ok) return fail(plan.error ?? "Something went wrong. Please try again.");
      if (over) return;

      setStage("scan");
      const look = createScan(plan.moves);
      const began = performance.now();
      let last = -1;
      let note = "", noteUntil = 0;
      const tick = () => {
        if (over) return;
        const now = performance.now();
        if (now - began > TIME_LIMIT) return fail("That took too long. Find a bright place, hold your phone at eye level and try again.");
        try {
          if (el.currentTime !== last && el.videoWidth) {
            last = el.currentTime;
            const s = look(read(reader!, el, now), now);
            if (s.restarted) { note = "We lost sight of you, so let's start again"; noteUntil = now + 2500; }
            const say = now < noteUntil ? note : s.hint || (s.move ? SAY[s.move] : "Good. Look straight again");
            setView((v) => (v.done === s.done && v.say === say && v.move === s.move ? v : { done: s.done, say, move: s.move }));
            if (s.done === plan.moves.length) {
              end();
              setView({ done: s.done, say: "Done. You are real", move: null });
              setStage("saving");
              return void send("/api/me/face", { id: plan.id });
            }
          }
        } catch (e) {
          console.error(e);
          return fail("The scan stopped working. Please try again.");
        }
        timer = window.setTimeout(tick, 40); // about 20 looks a second: enough to catch a blink, easy on the battery
      };
      tick();
    } catch (e) {
      if (!cameraProblem(e)) console.error(e);
      fail(cameraProblem(e) || "The scan could not start. Check your internet and try again.");
    }
  }

  // Saving failed (no internet, for example): offer the scan again.
  if (stage === "saving" && sendError) { setError(sendError); setStage("ask"); }

  if (stage === "ask") {
    return (
      <div className="scan-ask">
        <p className="lead">This keeps fake accounts out. Your camera opens and you make three small moves, like closing your eyes or turning your head.</p>
        <ul className="rules">
          <li>The video stays on your device. It is never sent to us or saved.</li>
          <li>We save only that you agreed, that you passed, and when.</li>
          <li>Nobody on the app will see your face.</li>
        </ul>
        <p className="hint">The scan checks that a real person is here. It does not check your name or age.</p>
        <ErrorNote>{error}</ErrorNote>
        <button type="button" className="main" onClick={start}>{error ? "Try again" : "I agree, open my camera"}</button>
      </div>
    );
  }
  return (
    <div className="scan">
      <div className={`lens ${view.move ?? ""}`}>
        <Ring done={view.done} />
        <video ref={video} muted playsInline aria-label="Your camera" />
        {(view.move === "left" || view.move === "right") && <svg className="arrow" viewBox="0 0 40 40" aria-hidden="true"><path d="M26 6L10 20L26 34" fill="none" stroke="currentColor" strokeWidth="7" strokeLinecap="round" strokeLinejoin="round" /></svg>}
      </div>
      <p className="say" role="status">{view.say}</p>
      <p className="hint">{stage === "opening" ? "The first time can take a few seconds." : `${view.done} of ${MOVES} done`}</p>
      {stage !== "saving" && <button type="button" className="quiet" onClick={() => { stop.current?.(); setStage("ask"); }}>Stop</button>}
    </div>
  );
}
