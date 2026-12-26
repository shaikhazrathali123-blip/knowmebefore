"use client";
import { IconHeart, IconHeartFilled, IconMapPin, IconMessageCircle, IconMessageHeart } from "@tabler/icons-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import type { NightCard } from "@/lib/night";
import { ReplySheet } from "./reply-sheet";
import { Safety } from "./safety";
import { AnswerCard } from "./answer-card";
import { dropFirstAnswer, readFirstAnswer } from "./first-answer";
import { post } from "./send";
import { ErrorNote } from "./ui";

/** Today's red card: the question, and the place to answer it. */
export function NightForm({ night, question, start, max }: { night: string; question: string; start?: string; max: number }) {
  const router = useRouter();
  const [text, setText] = useState(start ?? "");
  const [open, setOpen] = useState(!start);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  useEffect(() => { if (!start) setText((t) => t || readFirstAnswer(night)); }, [night, start]); // written on the first page, before they joined
  async function save() {
    setBusy(true);
    setError("");
    try { await post("/api/tonight", { text, night }); dropFirstAnswer(); setOpen(false); router.refresh(); }
    catch (e) { setError((e as Error).message); }
    setBusy(false);
  }
  if (!open) return <div className="my-night"><AnswerCard question={question} text={start ?? text} /><button type="button" className="quiet" onClick={() => setOpen(true)}>Change my answer</button></div>;
  return (
    <form onSubmit={(e) => { e.preventDefault(); save(); }}>
      <div className="bubble answer ask"><h2 id="ask">{question}</h2><textarea rows={3} maxLength={max} aria-labelledby="ask" placeholder="Your answer" value={text} onChange={(e) => setText(e.target.value)} /><p>{max - text.length} letters left</p></div>
      <ErrorNote>{error}</ErrorNote>
      <button className="main" disabled={busy || text.trim().length < 2}>{start ? "Save" : "Save my answer"}</button>
    </form>
  );
}

export function NightList({ list, question }: { list: NightCard[]; question: string }) {
  const [reply, setReply] = useState<NightCard | null>(null);
  const [now, setNow] = useState<Record<string, Pick<NightCard, "state" | "chat"> | "gone">>({});
  const [error, setError] = useState("");
  async function like(id: string, note?: string) {
    setError("");
    setNow((n) => ({ ...n, [id]: { state: "liked" } }));
    try {
      const { match } = await post<{ match: { chat: string } | null }>("/api/swipe", { to: id, like: true, note });
      if (match) setNow((n) => ({ ...n, [id]: { state: "matched", chat: match.chat } }));
    } catch (e) {
      setNow((n) => ({ ...n, [id]: { state: "new" } }));
      setError((e as Error).message);
    }
  }
  return (
    <>
      <ErrorNote>{error}</ErrorNote>
      {reply && <ReplySheet key={reply.id} name={reply.name} question={question} text={reply.text} onSend={(note) => like(reply.id, note)} onClose={() => setReply(null)} />}
      <ul className="night-list">{list.map((p) => {
        const own = now[p.id];
        if (own === "gone") return null;
        const { state, chat } = own && !(own.state === "liked" && p.state === "matched") ? own : p;
        return (
          <li key={p.id}>
            <blockquote>{p.text}</blockquote>
            <div>
              <p><b>{p.name}, {p.age}</b><span><IconMapPin size={16} aria-hidden="true" />{p.city}</span></p>
              <Safety who={p.id} name={p.name} onGone={() => setNow((n) => ({ ...n, [p.id]: "gone" }))} />
              {state === "new" && <button type="button" className="dots reply" aria-label={`Like ${p.name} with a reply`} onClick={() => setReply(p)}><IconMessageHeart size={26} /></button>}
              {state === "matched" ? <Link className="like-it" href={`/chat/${chat}`}><IconMessageCircle size={20} aria-hidden="true" />Say hi</Link>
                : <button type="button" className="like-it" aria-pressed={state === "liked"} disabled={state === "liked"} aria-label={state === "liked" ? `You like ${p.name}` : `Like ${p.name}`} onClick={() => like(p.id)}>{state === "liked" ? <IconHeartFilled size={20} /> : <IconHeart size={20} />}{state === "liked" ? "Liked" : "Like"}</button>}
            </div>
          </li>
        );
      })}</ul>
    </>
  );
}
