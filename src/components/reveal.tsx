"use client";
import { IconEyeHeart, IconLock, IconMicrophone, IconPhoto } from "@tabler/icons-react";
import { useEffect, useRef, useState } from "react";
import type { State } from "@/lib/unlock";
import { post } from "./send";
import { ErrorNote } from "./ui";

const VOICE = 20, DAYS = 2;

/** Makes a smaller copy. Drawing it again also removes the place and date hidden inside phone photos. */
async function shrink(file: File) {
  const pic = await createImageBitmap(file).catch(() => { throw new Error("This photo cannot be opened. Try a JPG or PNG."); });
  const scale = Math.min(1, 1280 / Math.max(pic.width, pic.height));
  const page = document.createElement("canvas");
  page.width = Math.round(pic.width * scale);
  page.height = Math.round(pic.height * scale);
  const pen = page.getContext("2d")!;
  pen.fillStyle = "#fff";
  pen.fillRect(0, 0, page.width, page.height);
  pen.drawImage(pic, 0, 0, page.width, page.height);
  pic.close();
  const out = await new Promise<Blob | null>((go) => page.toBlob(go, "image/jpeg", 0.85));
  if (!out) throw new Error("This photo cannot be used. Try another one.");
  return out;
}

/** The row under the name: what is still locked, then the way into Reveal. */
export function Unlocks({ chat, name, state, onState, testing }: { chat: string; name: string; state: State; onState: (s: State) => void; testing: boolean }) {
  const box = useRef<HTMLDialogElement>(null);
  const [photo, setPhoto] = useState<{ blob: Blob; url: string } | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const { voice, reveal } = state;
  const open = Boolean(reveal.theirs);
  useEffect(() => () => { if (photo) URL.revokeObjectURL(photo.url); }, [photo]);

  async function doing(fn: () => Promise<{ state?: State } | unknown>) {
    setBusy(true);
    setError("");
    try { const r = (await fn()) as { state?: State }; if (r?.state) onState(r.state); setPhoto(null); }
    catch (e) { setError((e as Error).message); }
    setBusy(false);
  }
  async function choose(file?: File) {
    if (!file) return;
    setError("");
    try { const blob = await shrink(file); setPhoto({ blob, url: URL.createObjectURL(blob) }); }
    catch (e) { setError((e as Error).message); }
  }

  const count = (n: number, of: number) => <span className="bar" aria-hidden="true"><i style={{ transform: `scaleX(${Math.min(1, n / of)})` }} /></span>;
  return (
    <>
      <button type="button" className={`unlocks ${open ? "open" : ""}`} onClick={() => { setError(""); setPhoto(null); box.current?.showModal(); }}>
        {!voice.open && <span><IconMicrophone size={18} aria-hidden="true" />Voice notes{count(Math.min(voice.mine, VOICE) + Math.min(voice.theirs, VOICE), VOICE * 2)}</span>}
        {reveal.can ? <span><IconEyeHeart size={20} aria-hidden="true" />{open ? "Photos are open. See them" : reveal.ready ? "Reveal: your photo is waiting" : "Reveal is ready"}</span>
          : <span><IconPhoto size={18} aria-hidden="true" />Reveal{count(reveal.days, DAYS)}</span>}
      </button>
      <dialog ref={box} className="sheet" aria-labelledby="reveal" onClick={(e) => { if (e.target === box.current) box.current.close(); }}>
        <div>
          {!reveal.can ? (
            <>
              <h2 id="reveal">Talk first, then unlock</h2>
              <p><b>Voice notes</b> {voice.open ? "are open." : `open when you have both sent ${VOICE} messages. You: ${Math.min(voice.mine, VOICE)}. ${name}: ${Math.min(voice.theirs, VOICE)}.`}</p>
              <p><b>Reveal</b> opens when you have both written on {DAYS} different days, such as Thursday and Friday. So far: {reveal.days}. Then you can show each other a photo, but only if you both want to.</p>
            </>
          ) : open ? (
            <>
              <h2 id="reveal">You and {name}</h2>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img className="face" src={`/api/file/${reveal.theirs}`} alt={`${name}'s photo`} />
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <div className="own"><img src={`/api/file/${reveal.mine}`} alt="Your photo" /><p className="hint">{name} sees this photo of you. We do not check that photos match the face scan.</p></div>
              <ErrorNote>{error}</ErrorNote>
              <button type="button" className="second" disabled={busy} onClick={() => doing(() => post("/api/reveal/undo", { chat }))}>Remove my photo</button>
              <p className="hint">This closes both photos. {name} may have saved yours already.</p>
            </>
          ) : reveal.ready ? (
            <>
              <h2 id="reveal">Your photo is waiting</h2>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <div className="own"><img src={`/api/file/${reveal.mine}`} alt="Your photo" /><p><IconLock size={18} aria-hidden="true" /> Only you can see it. If {name} adds a photo too, both open together.</p></div>
              <p className="hint">{name} is not told that you did this.</p>
              <ErrorNote>{error}</ErrorNote>
              <button type="button" className="second" disabled={busy} onClick={() => doing(() => post("/api/reveal/undo", { chat }))}>Take it back</button>
            </>
          ) : (
            <>
              <h2 id="reveal">Show your faces?</h2>
              <p>Add one photo. It stays hidden until {name} adds one too. Then both open at the same time.</p>
              <p>{name} is not told that you did this, and you can take it back until then.</p>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              {photo && <img className="face" src={photo.url} alt="The photo you chose" />}
              <p className="warn">Once it is open, {name} can save your photo or take a screenshot of it.</p>
              <ErrorNote>{error}</ErrorNote>
              {photo && <button type="button" className="main" disabled={busy} onClick={() => doing(() => post(`/api/reveal?chat=${chat}`, photo.blob))}>Show it when {name} does too</button>}
              <label className={photo ? "second" : "main"}>{photo ? "Choose another photo" : "Choose a photo"}<input type="file" accept="image/*" className="sr-only" onChange={(e) => { choose(e.target.files?.[0]); e.target.value = ""; }} /></label>
            </>
          )}
          {testing && !(voice.open && reveal.can) && <button type="button" className="second" disabled={busy} onClick={() => doing(() => post("/api/chat/open-now", { chat }))}>Open both now (testing only)</button>}
          <button type="button" className="quiet" onClick={() => box.current?.close()}>Close</button>
        </div>
      </dialog>
    </>
  );
}
