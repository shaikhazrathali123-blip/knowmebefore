"use client";
import { useEffect, useRef, useState } from "react";

const KEY = "kmf_first_answer";
/** What a visitor wrote on the first page, if the question is still the same. */
export function readFirstAnswer(night: string) {
  try { const a = JSON.parse(localStorage.getItem(KEY) ?? ""); return a.night === night && typeof a.text === "string" ? (a.text as string) : ""; } catch { return ""; }
}
export const dropFirstAnswer = () => { try { localStorage.removeItem(KEY); } catch { /* no storage in this browser */ } };

/** The red card on the first page: visitors write on it before they join. It stays on their own device until they save it after signing in. */
export function FirstAnswer({ question, night, max, children }: { question: string; night: string; max: number; children: React.ReactNode }) {
  const [text, setText] = useState("");
  const box = useRef<HTMLTextAreaElement>(null);
  useEffect(() => { const old = readFirstAnswer(night); if (old) setText(old); }, [night]);
  function write(v: string) {
    setText(v);
    try { localStorage.setItem(KEY, JSON.stringify({ night, text: v })); } catch { /* the card still works */ }
  }
  const done = text.trim().length > 1;
  return (
    <div className="first-answer">
      <article className="person" onClick={() => box.current?.focus()}>
        <div className="bubble"><label htmlFor="first">{question}</label><textarea id="first" ref={box} rows={3} maxLength={max} placeholder="Write your answer here" value={text} onChange={(e) => write(e.target.value)} /></div>
        <header><h2>{done ? "That's you" : "This could be you"}</h2><p className="facts">{done ? "No photo needed. People meet these words first." : "Tap the red part and answer."}</p></header>
      </article>
      {done && <div className="keep">{children}<p className="hint">Your answer is kept on this device until you join.</p></div>}
    </div>
  );
}
