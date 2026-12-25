"use client";
import { IconHeartFilled, IconX } from "@tabler/icons-react";
import { useRef, useState, type PointerEvent } from "react";
import { PersonCard, type CardPerson } from "./person-card";

/** Example cards on the first page, to feel how swiping works. Nothing is saved or sent. */
export function TryDeck({ people, children }: { people: CardPerson[]; children: React.ReactNode }) {
  const [at, setAt] = useState(0);
  const card = useRef<HTMLDivElement>(null);
  const drag = useRef<{ x: number; y: number; dx: number; on: boolean } | null>(null);
  const busy = useRef(false);

  const place = (dx: number, dy = 0) => {
    const el = card.current;
    if (!el) return;
    el.style.transform = `translate(${dx}px, ${dy}px) rotate(${dx / 18}deg)`;
    el.style.setProperty("--like", String(Math.max(0, Math.min(1, dx / 90))));
    el.style.setProperty("--nope", String(Math.max(0, Math.min(1, -dx / 90))));
  };
  async function go(like: boolean, from = 0) {
    const el = card.current;
    if (!el || busy.current) return;
    busy.current = true;
    place(like ? Math.max(from, 90) : Math.min(from, -90));
    const far = (like ? 1 : -1) * (innerWidth / 2 + el.offsetWidth);
    const calm = matchMedia("(prefers-reduced-motion: reduce)").matches;
    await el.animate([{ transform: `translate(${from}px, 0) rotate(${from / 18}deg)` }, { transform: `translate(${far}px, 40px) rotate(${like ? 28 : -28}deg)` }], { duration: calm ? 1 : 340, easing: "cubic-bezier(.3,.1,.6,1)", fill: "forwards" }).finished.catch(() => {});
    setAt((n) => n + 1);
    busy.current = false;
  }
  const down = (e: PointerEvent) => { if (!busy.current && e.isPrimary && e.button === 0) drag.current = { x: e.clientX, y: e.clientY, dx: 0, on: false }; };
  const move = (e: PointerEvent) => {
    const d = drag.current;
    if (!d) return;
    d.dx = e.clientX - d.x;
    if (!d.on && Math.abs(d.dx) > 8) { d.on = true; card.current!.setPointerCapture(e.pointerId); card.current!.style.transition = "none"; }
    if (d.on) place(d.dx, (e.clientY - d.y) * 0.3);
  };
  const up = (e: PointerEvent) => {
    const d = drag.current;
    drag.current = null;
    if (!d?.on) return;
    if (e.type === "pointerup" && Math.abs(d.dx) > 90) return void go(d.dx > 0, d.dx);
    card.current!.style.transition = "";
    place(0);
  };

  const left = people.slice(at);
  return (
    <section className="try" aria-label="Try swiping. These are example cards.">
      <div className="deck">
        {left.slice(0, 3).map((p, i) => i === 0
          ? <div key={p.name} ref={card} className={`slot top-card ${at === 0 ? "hello" : ""}`} onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerCancel={up}><PersonCard person={p} /><b className="stamp like" aria-hidden="true">Like</b><b className="stamp nope" aria-hidden="true">Nope</b></div>
          : <div key={p.name} className={`slot under-${i}`} inert><PersonCard person={p} /></div>).reverse()}
        {!left.length && <div className="empty"><h2>Now meet real people</h2><p>You just chose without seeing one photo. That is how it works here.</p>{children}<button type="button" className="quiet" onClick={() => setAt(0)}>Swipe these again</button></div>}
      </div>
      {left.length > 0 && <div className="swipe-buttons">
        <button type="button" className="round no" aria-label="Nope" onClick={() => go(false)}><IconX size={34} stroke={2.6} /></button>
        <span className="hint">Try it. These are examples.</span>
        <button type="button" className="round yes" aria-label="Like" onClick={() => go(true)}><IconHeartFilled size={34} /></button>
      </div>}
    </section>
  );
}
