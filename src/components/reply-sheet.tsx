"use client";
import { useEffect, useRef, useState } from "react";
import { hasContact, NOTE_MAX } from "@/lib/content";
import { AnswerCard } from "./answer-card";
import { ErrorNote } from "./ui";

/** Likes someone with one line about what they said. Show it with a `key` for the person, so it starts empty. */
export function ReplySheet({ name, question, text, onSend, onClose }: { name: string; question: string; text: string; onSend: (note: string) => void; onClose: () => void }) {
  const box = useRef<HTMLDialogElement>(null);
  const [note, setNote] = useState("");
  const [error, setError] = useState("");
  useEffect(() => { box.current?.showModal(); }, []);
  function send() {
    if (hasContact(note)) return setError("Please leave out phone numbers, emails and links.");
    onSend(note.trim());
    box.current?.close();
  }
  return (
    <dialog ref={box} className="sheet" aria-labelledby="reply" onClose={onClose} onClick={(e) => { if (e.target === box.current) box.current.close(); }}>
      <form onSubmit={(e) => { e.preventDefault(); send(); }}>
        <h2 id="reply">Reply to {name}</h2>
        <AnswerCard question={question} text={text} />
        <label className="field">Your line<textarea rows={2} maxLength={NOTE_MAX} autoFocus placeholder="Ask about it, or say what you think" value={note} onChange={(e) => setNote(e.target.value)} /></label>
        <p className="hint">{name} sees it only if you match. Then it opens your chat.</p>
        <ErrorNote>{error}</ErrorNote>
        <button className="main" disabled={note.trim().length < 2}>Like and send</button>
        <button type="button" className="quiet" onClick={() => box.current?.close()}>Cancel</button>
      </form>
    </dialog>
  );
}
