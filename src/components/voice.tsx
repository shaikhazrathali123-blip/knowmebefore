"use client";
import { IconArrowUp, IconMicrophone, IconPlayerPauseFilled, IconPlayerPlayFilled, IconTrash } from "@tabler/icons-react";
import { useEffect, useRef, useState } from "react";
import { VOICE_SECONDS } from "@/lib/content";

export const clock = (s: number) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, "0")}`;
let playing: HTMLAudioElement | null = null; // only one voice note plays at a time

export function VoiceNote({ src, seconds }: { src: string; seconds: number }) {
  const audio = useRef<HTMLAudioElement>(null);
  const [on, setOn] = useState(false);
  const [at, setAt] = useState(0);
  const [bad, setBad] = useState(false);
  const press = () => {
    const a = audio.current!;
    if (!a.paused) return a.pause();
    if (playing && playing !== a) playing.pause();
    playing = a;
    setBad(false);
    if (a.error) a.load();
    a.play().catch((e) => { if (e.name !== "AbortError") setBad(true); });
  };
  return (
    <div className="voice">
      <button type="button" aria-label={`${on ? "Pause" : "Play"} voice note, ${seconds} seconds`} onClick={press}>{on ? <IconPlayerPauseFilled size={20} /> : <IconPlayerPlayFilled size={20} />}</button>
      <span className="line"><i style={{ transform: `scaleX(${Math.min(1, at / seconds)})` }} /></span>
      <span>{bad ? "Cannot play" : clock(on || at ? at : seconds)}</span>
      <audio ref={audio} src={src} preload="none" onPlay={() => setOn(true)} onPause={() => setOn(false)} onTimeUpdate={(e) => setAt(e.currentTarget.currentTime)} onEnded={() => { setOn(false); setAt(0); }} />
    </div>
  );
}

// The first one plays on the most phones, old iPhones included.
const KINDS = ["audio/mp4;codecs=mp4a.40.2", "audio/webm;codecs=opus", "audio/mp4", "audio/webm"];

/** The microphone button. While it records, it takes the place of the message box. */
export function Recorder({ onNote, onError, onOpen }: { onNote: (note: Blob, seconds: number) => void; onError: (text: string) => void; onOpen: (open: boolean) => void }) {
  const [open, setOpen] = useState(false);
  const [time, setTime] = useState(0);
  const job = useRef<{ rec: MediaRecorder; mic: MediaStream; parts: Blob[]; from: number; length?: number; tick: number } | null>(null);
  const asking = useRef(false);
  const gone = useRef(false);

  const show = (v: boolean) => { setOpen(v); onOpen(v); };
  const halt = () => {
    const j = job.current;
    if (!j) return;
    clearInterval(j.tick);
    j.length ??= (performance.now() - j.from) / 1000;
    if (j.rec.state !== "inactive") j.rec.stop();
    j.mic.getTracks().forEach((t) => t.stop());
  };
  useEffect(() => { gone.current = false; return () => { gone.current = true; halt(); }; }, []);

  async function start() {
    if (asking.current || job.current) return;
    onError("");
    if (!navigator.mediaDevices || !window.MediaRecorder) return onError("This browser cannot record voice here.");
    asking.current = true;
    try {
      const mic = await navigator.mediaDevices.getUserMedia({ audio: true });
      if (gone.current) return mic.getTracks().forEach((t) => t.stop());
      playing?.pause();
      const rec = new MediaRecorder(mic, { mimeType: KINDS.find((k) => MediaRecorder.isTypeSupported(k)), audioBitsPerSecond: 48_000 });
      const j = { rec, mic, parts: [] as Blob[], from: performance.now(), tick: 0 };
      rec.ondataavailable = (e) => { if (e.data.size) j.parts.push(e.data); };
      rec.start();
      j.tick = window.setInterval(() => { const s = (performance.now() - j.from) / 1000; setTime(Math.min(s, VOICE_SECONDS)); if (s >= VOICE_SECONDS) halt(); }, 200);
      job.current = j;
      setTime(0);
      show(true);
    } catch (e) {
      const name = (e as Error).name;
      onError(name === "NotAllowedError" ? "The microphone is blocked. Allow it for this site in your browser, then try again." : name === "NotFoundError" ? "No microphone was found." : "The microphone did not start. Close other apps that use it and try again.");
    } finally { asking.current = false; }
  }
  const drop = () => { halt(); job.current = null; show(false); };
  async function send() {
    const j = job.current;
    if (!j) return;
    const done = j.rec.state === "inactive" ? Promise.resolve() : new Promise((go) => j.rec.addEventListener("stop", go, { once: true }));
    halt();
    await done;
    job.current = null;
    show(false);
    if (j.length! < 1 || !j.parts.length) return onError("That was too short. Speak for at least one second.");
    onNote(new Blob(j.parts, { type: j.rec.mimeType }), Math.min(VOICE_SECONDS, Math.round(j.length!)));
  }

  if (!open) return <button type="button" className="round yes" aria-label="Record a voice note" onClick={start}><IconMicrophone size={26} /></button>;
  return (
    <div className="recording">
      <button type="button" className="round small" aria-label="Delete this voice note" onClick={drop}><IconTrash size={24} /></button>
      <p role="timer"><i className={time >= VOICE_SECONDS ? "" : "live"} />{time >= VOICE_SECONDS ? "One minute is the most" : "Recording"} <b>{clock(time)}</b></p>
      <button type="button" className="round yes" aria-label="Send voice note" onClick={send}><IconArrowUp size={26} stroke={2.4} /></button>
    </div>
  );
}
