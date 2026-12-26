"use client";
import { IconArrowBackUp, IconHeartFilled, IconMessageHeart, IconX } from "@tabler/icons-react";
import Link from "next/link";
import { useEffect, useRef, useState, type PointerEvent } from "react";
import type { Person } from "@/lib/people";
import { interestById } from "@/lib/content";
import { InterestIcon } from "./interest-icon";
import { PersonCard } from "./person-card";
import { ReplySheet } from "./reply-sheet";
import { Safety } from "./safety";
import { post } from "./send";
import { ErrorNote } from "./ui";

type Matched = Person & { chat: string; note?: string };

const calm = () => matchMedia("(prefers-reduced-motion: reduce)").matches;

export function Deck({ start, testing }: { start: Person[]; testing: boolean }) {
  const [people, setPeople] = useState(start);
  const [last, setLast] = useState<Person | null>(null);
  const [match, setMatch] = useState<Matched | null>(null);
  const [reply, setReply] = useState(false);
  const [error, setError] = useState("");
  const card = useRef<HTMLDivElement>(null);
  const dialog = useRef<HTMLDialogElement>(null);
  const drag = useRef<{ x: number; y: number; dx: number; t: number; on: boolean } | null>(null);
  const busy = useRef(false); // a card is flying away
  const work = useRef<Promise<unknown>>(Promise.resolve()); // swipes are saved one after another, in order
  const ended = useRef(start.length === 0);
  const top = people[0];
  const said = top?.daily ?? top?.quotes[0];

  const place = (dx: number, dy = 0) => {
    const el = card.current;
    if (!el) return;
    el.style.transform = `translate(${dx}px, ${dy}px) rotate(${dx / 18}deg)`;
    el.style.setProperty("--like", String(Math.max(0, Math.min(1, dx / 90))));
    el.style.setProperty("--nope", String(Math.max(0, Math.min(1, -dx / 90))));
  };

  async function go(like: boolean, from = 0, note?: string) {
    if (!top || busy.current) return;
    busy.current = true;
    setError("");
    const el = card.current;
    if (el) {
      place(like ? Math.max(from, 90) : Math.min(from, -90));
      const far = (like ? 1 : -1) * (innerWidth / 2 + el.offsetWidth);
      await el.animate([{ transform: `translate(${from}px, 0) rotate(${from / 18}deg)` }, { transform: `translate(${far}px, 40px) rotate(${like ? 28 : -28}deg)` }], { duration: calm() ? 1 : 320, easing: "cubic-bezier(.3,.1,.6,1)", fill: "forwards" }).finished.catch(() => {});
    }
    const rest = people.slice(1);
    setPeople(rest);
    setLast(top);
    busy.current = false;

    work.current = work.current.then(async () => {
      try {
        const { match } = await post<{ match: Matched | null }>("/api/swipe", { to: top.id, like, note });
        if (match) { setLast(null); setMatch(match); }
      } catch (e) {
        setPeople((p) => (p.some((x) => x.id === top.id) ? p : [top, ...p])); // not saved, so the person comes back
        setLast(null);
        setError((e as Error).message);
        return;
      }
      if (rest.length < 5 && !ended.current) {
        try {
          const { people: more } = await post<{ people: Person[] }>("/api/discover", { have: rest.map((p) => p.id) });
          if (!more.length) ended.current = true;
          setPeople((p) => [...p, ...more.filter((m) => !p.some((x) => x.id === m.id))]);
        } catch { /* the next swipe asks again */ }
      }
    });
  }

  async function undo() {
    if (!last || busy.current) return;
    const back = last;
    setLast(null);
    setError("");
    await work.current;
    try {
      await post("/api/swipe/undo", { to: back.id });
      setPeople((p) => [back, ...p.filter((x) => x.id !== back.id)]);
    } catch (e) { setError((e as Error).message); }
  }

  async function again() {
    setError("");
    try {
      await post("/api/test-again", {});
      ended.current = false;
      setLast(null);
      setPeople((await post<{ people: Person[] }>("/api/discover", {})).people);
    } catch (e) { setError((e as Error).message); }
  }

  const keys = useRef<(e: KeyboardEvent) => void>(() => {});
  useEffect(() => { keys.current = (e) => { if (match || e.repeat || document.querySelector("dialog[open]")) return; if (e.key === "ArrowRight") go(true); if (e.key === "ArrowLeft") go(false); }; });
  useEffect(() => { const on = (e: KeyboardEvent) => keys.current(e); addEventListener("keydown", on); return () => removeEventListener("keydown", on); }, []);
  useEffect(() => { if (match) dialog.current?.showModal(); }, [match]);

  const down = (e: PointerEvent) => { if (!busy.current && e.isPrimary && e.button === 0) drag.current = { x: e.clientX, y: e.clientY, dx: 0, t: e.timeStamp, on: false }; };
  const move = (e: PointerEvent) => {
    const d = drag.current;
    if (!d) return;
    d.dx = e.clientX - d.x;
    if (!d.on && Math.hypot(d.dx, e.clientY - d.y) > 8) { d.on = true; card.current!.setPointerCapture(e.pointerId); card.current!.style.transition = "none"; }
    if (d.on) place(d.dx, (e.clientY - d.y) * 0.3);
  };
  const up = (e: PointerEvent) => {
    const d = drag.current;
    drag.current = null;
    if (d && !d.on && e.type === "pointerup" && (e.target as Element).closest(".bubble")) return setReply(true); // a tap on the red part
    if (!d?.on) return;
    const fast = Math.abs(d.dx) / Math.max(1, e.timeStamp - d.t) > 0.55 && Math.abs(d.dx) > 40;
    if (e.type === "pointerup" && (Math.abs(d.dx) > 110 || fast)) return void go(d.dx > 0, d.dx);
    card.current!.style.transition = "transform .35s cubic-bezier(.2,1.4,.4,1)";
    place(0);
  };

  return (
    <>
      {top && <Safety key={top.id} who={top.id} name={top.name} onGone={() => { setPeople((p) => p.filter((x) => x.id !== top.id)); setLast(null); }} />}
      <div className="deck">
        {people.slice(0, 3).reverse().map((p) => {
          const depth = people.indexOf(p);
          return depth === 0
            ? <div key={p.id} ref={card} className="slot top-card" onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerCancel={up}><PersonCard person={p} /><b className="stamp like" aria-hidden="true">Like</b><b className="stamp nope" aria-hidden="true">Nope</b></div>
            : <div key={p.id} className={`slot under-${depth}`} inert><PersonCard person={p} /></div>;
        })}
        {!top && <div className="empty"><h1>That is everyone for now</h1><p>New people join all the time. You can also widen the ages you want to meet.</p><Link className="second" href="/start/about">Change who I meet</Link>{testing && <button type="button" className="main" onClick={again}>Bring the test people back</button>}</div>}
      </div>
      <ErrorNote>{error}</ErrorNote>
      <div className="swipe-buttons">
        <button type="button" className="round small" aria-label="Take back my last swipe" disabled={!last} onClick={undo}><IconArrowBackUp size={26} /></button>
        <button type="button" className="round no" aria-label="Nope" disabled={!top} onClick={() => go(false)}><IconX size={36} stroke={2.6} /></button>
        <button type="button" className="round yes" aria-label="Like" disabled={!top} onClick={() => go(true)}><IconHeartFilled size={36} /></button>
        <button type="button" className="round small reply" aria-label="Like with a reply" disabled={!said} onClick={() => setReply(true)}><IconMessageHeart size={26} /></button>
      </div>
      {reply && said && <ReplySheet key={`reply-${top.id}`} name={top.name} question={said.question} text={said.text} onSend={(note) => go(true, 0, note)} onClose={() => setReply(false)} />}
      {match && (
        <dialog ref={dialog} className="match" aria-labelledby="match" onClose={() => setMatch(null)}>
          <h2 id="match">It's a match!</h2>
          <p>You and {match.name} like each other.</p>
          {match.note ? <><p>{match.name} wrote to you:</p><blockquote>{match.note}</blockquote></> : (match.daily ?? match.quotes[0]) && <blockquote>{(match.daily ?? match.quotes[0]).text}</blockquote>}
          {match.shared.length > 0 && <><p>You both love</p><ul>{match.shared.map((i) => <li key={i}><InterestIcon id={i} plain />{interestById.get(i)!.label}</li>)}</ul></>}
          <Link className="main" href={`/chat/${match.chat}`}>Say hi</Link>
          <button type="button" className="light" onClick={() => dialog.current?.close()}>Keep swiping</button>
        </dialog>
      )}
    </>
  );
}
