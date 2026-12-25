"use client";
import { IconHeart, IconHeartFilled, IconMapPin, IconMessageCircle } from "@tabler/icons-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import type { NightCard } from "@/lib/night";
import { Safety } from "./safety";
import { post } from "./send";
import { ErrorNote } from "./ui";

export function NightForm({ night, start, max }: { night: string; start?: string; max: number }) {
  const router = useRouter();
  const [text, setText] = useState(start ?? "");
  const [open, setOpen] = useState(!start);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  async function save() {
    setBusy(true);
    setError("");
    try { await post("/api/tonight", { text, night }); setOpen(false); router.refresh(); }
    catch (e) { setError((e as Error).message); }
    setBusy(false);
  }
  if (!open) return <div className="my-night"><blockquote>{start ?? text}</blockquote><button type="button" className="quiet" onClick={() => setOpen(true)}>Change my answer</button></div>;
  return (
    <form onSubmit={(e) => { e.preventDefault(); save(); }}>
      <div><textarea rows={3} maxLength={max} aria-label="Your answer" placeholder="Your answer" value={text} onChange={(e) => setText(e.target.value)} /><p className="hint">{max - text.length} letters left</p></div>
      <ErrorNote>{error}</ErrorNote>
      <button className="main" disabled={busy || text.trim().length < 2}>{start ? "Save" : "Answer and see others"}</button>
    </form>
  );
}

export function NightList({ list }: { list: NightCard[] }) {
  const [now, setNow] = useState<Record<string, Pick<NightCard, "state" | "chat"> | "gone">>({});
  const [error, setError] = useState("");
  async function like(id: string) {
    setError("");
    setNow((n) => ({ ...n, [id]: { state: "liked" } }));
    try {
      const { match } = await post<{ match: { chat: string } | null }>("/api/swipe", { to: id, like: true });
      if (match) setNow((n) => ({ ...n, [id]: { state: "matched", chat: match.chat } }));
    } catch (e) {
      setNow((n) => ({ ...n, [id]: { state: "new" } }));
      setError((e as Error).message);
    }
  }
  return (
    <>
      <ErrorNote>{error}</ErrorNote>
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
              {state === "matched" ? <Link className="like-it" href={`/chat/${chat}`}><IconMessageCircle size={20} aria-hidden="true" />Say hi</Link>
                : <button type="button" className="like-it" aria-pressed={state === "liked"} disabled={state === "liked"} aria-label={state === "liked" ? `You like ${p.name}` : `Like ${p.name}`} onClick={() => like(p.id)}>{state === "liked" ? <IconHeartFilled size={20} /> : <IconHeart size={20} />}{state === "liked" ? "Liked" : "Like"}</button>}
            </div>
          </li>
        );
      })}</ul>
    </>
  );
}
