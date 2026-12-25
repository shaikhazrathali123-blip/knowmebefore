"use client";
import { IconDots } from "@tabler/icons-react";
import { useRef, useState } from "react";
import { REASONS } from "@/lib/content";
import { post } from "./send";
import { ErrorNote } from "./ui";

/** The three dots on every person: block them, or report and block them. */
export function Safety({ who, name, onGone }: { who: string; name: string; onGone: () => void }) {
  const box = useRef<HTMLDialogElement>(null);
  const [report, setReport] = useState(false);
  const [reason, setReason] = useState("");
  const [note, setNote] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  async function go(path: string, body: object) {
    setBusy(true);
    setError("");
    try { await post(path, { who, ...body }); box.current?.close(); onGone(); }
    catch (e) { setError((e as Error).message); }
    setBusy(false);
  }
  return (
    <>
      <button type="button" className="dots" aria-label={`Block or report ${name}`} onClick={() => { setReport(false); setReason(""); setNote(""); setError(""); box.current?.showModal(); }}><IconDots size={26} /></button>
      <dialog ref={box} className="sheet" aria-labelledby={`safe-${who}`} onKeyDown={(e) => e.stopPropagation()} onClick={(e) => { if (e.target === box.current) box.current.close(); }}>
        <div>
          {!report ? (
            <>
              <h2 id={`safe-${who}`}>Block {name}?</h2>
              <p>You will not see each other again, and your chat closes. {name} is not told.</p>
              <ErrorNote>{error}</ErrorNote>
              <button type="button" className="main" disabled={busy} onClick={() => go("/api/block", {})}>Block</button>
              <button type="button" className="second" onClick={() => setReport(true)}>Report and block</button>
            </>
          ) : (
            <form onSubmit={(e) => { e.preventDefault(); go("/api/report", { reason, note }); }}>
              <h2 id={`safe-${who}`}>What is wrong?</h2>
              <fieldset><legend className="sr-only">Reason</legend>{REASONS.map((r) => <label key={r.id} className="check"><input type="radio" name="reason" required checked={reason === r.id} onChange={() => setReason(r.id)} />{r.label}</label>)}</fieldset>
              <label className="field">Anything to add?<textarea rows={2} maxLength={500} value={note} onChange={(e) => setNote(e.target.value)} /></label>
              <p className="hint">Your last messages and voice notes with {name}, and their photo if it was open, are saved with the report. {name} is not told.</p>
              <ErrorNote>{error}</ErrorNote>
              <button className="main" disabled={busy}>Send report and block</button>
            </form>
          )}
          <button type="button" className="quiet" onClick={() => box.current?.close()}>Cancel</button>
        </div>
      </dialog>
    </>
  );
}
