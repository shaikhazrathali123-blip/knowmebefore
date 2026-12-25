"use client";
import { IconCalendarHeart, IconClock, IconMapPin } from "@tabler/icons-react";
import { useRef, useState } from "react";
import type { Plan } from "@/lib/plan";
import { planDay, planTime } from "@/lib/time";
import type { State } from "@/lib/unlock";
import { DATE_TIMES, dateDays, momentOf } from "@/lib/week";
import { post } from "./send";
import { ErrorNote } from "./ui";

const PLACE_MAX = 80;

export function PlanFacts({ plan }: { plan: Plan }) {
  return <p className="plan-facts"><b>{planDay(plan.day)}</b><span><IconClock size={18} aria-hidden="true" />{planTime(plan.time)}</span><span><IconMapPin size={18} aria-hidden="true" />{plan.place}</span></p>;
}

/** Yes and no, or cancel, for the person looking at it. */
export function PlanAnswer({ chat, name, plan, onState }: { chat: string; name: string; plan: Plan; onState: (s: State) => void }) {
  const [busy, setBusy] = useState(false);
  const [sure, setSure] = useState(false);
  const [error, setError] = useState("");
  async function say(yes: boolean) {
    setBusy(true);
    setError("");
    try { onState((await post<{ state: State }>("/api/date/answer", { chat, id: plan.id, yes })).state); setSure(false); }
    catch (e) { setError((e as Error).message); }
    setBusy(false);
  }
  const wait = plan.mine && !plan.agreed;
  return (
    <>
      <ErrorNote>{error}</ErrorNote>
      {sure ? <><p>Cancel this date? {name} is told right away.</p><div className="row"><button type="button" className="second" onClick={() => setSure(false)}>Keep it</button><button type="button" className="main" disabled={busy} onClick={() => say(false)}>Cancel the date</button></div></>
        : plan.agreed ? <button type="button" className="second" onClick={() => setSure(true)}>Cancel the date</button>
        : wait ? <><p className="hint">Waiting for {name} to say yes.</p><button type="button" className="second" disabled={busy} onClick={() => say(false)}>Take it back</button></>
        : <div className="row"><button type="button" className="second" disabled={busy} onClick={() => say(false)}>No, thanks</button><button type="button" className="main" disabled={busy} onClick={() => say(true)}>Yes, let&apos;s go</button></div>}
    </>
  );
}

/** The date row in a chat, and the sheet it opens. */
export function DatePlan({ chat, name, state, onState }: { chat: string; name: string; state: State; onState: (s: State) => void }) {
  const box = useRef<HTMLDialogElement>(null);
  const [days, setDays] = useState<string[]>([]);
  const [day, setDay] = useState("");
  const [time, setTime] = useState("17:00");
  const [place, setPlace] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const plan = state.date;
  function open() {
    const free = dateDays().filter((d) => momentOf(d, DATE_TIMES.at(-1)!) > Date.now());
    setDays(free);
    if (!free.includes(day)) setDay(free[0]);
    setError("");
    box.current?.showModal();
  }
  async function save() {
    setBusy(true);
    setError("");
    try { onState((await post<{ state: State }>("/api/date", { chat, day, time, place })).state); setPlace(""); }
    catch (e) { setError((e as Error).message); }
    setBusy(false);
  }
  return (
    <>
      <button type="button" className={`unlocks ${plan ? "open" : ""}`} onClick={open}>
        <span><IconCalendarHeart size={20} aria-hidden="true" />{!plan ? "Plan a date" : plan.agreed ? `Date: ${planDay(plan.day)}, ${planTime(plan.time)}` : plan.mine ? "Your date plan is waiting for a yes" : `${name} suggests a date. See it`}</span>
      </button>
      <dialog ref={box} className="sheet" aria-labelledby="date" onClick={(e) => { if (e.target === box.current) box.current.close(); }}>
        <div>
          {plan ? (
            <>
              <h2 id="date">{plan.agreed ? "It's a date" : plan.mine ? "Your plan" : `${name} wants to meet you`}</h2>
              <PlanFacts plan={plan} />
              <PlanAnswer chat={chat} name={name} plan={plan} onState={onState} />
            </>
          ) : (
            <form onSubmit={(e) => { e.preventDefault(); save(); }}>
              <h2 id="date">Meet {name}</h2>
              <fieldset><legend>Day</legend><div className="chips">{days.map((d) => <label key={d} className="chip"><input type="radio" name="day" checked={day === d} onChange={() => setDay(d)} />{planDay(d)}</label>)}</div></fieldset>
              <label className="field">Time<select value={time} onChange={(e) => setTime(e.target.value)}>{DATE_TIMES.map((t) => <option key={t} value={t}>{planTime(t)}</option>)}</select></label>
              <label className="field">Place<input value={place} maxLength={PLACE_MAX} placeholder="For example: a busy cafe" onChange={(e) => setPlace(e.target.value)} /></label>
              <ErrorNote>{error}</ErrorNote>
              <button className="main" disabled={busy || place.trim().length < 3}>Suggest this date</button>
            </form>
          )}
          <p className="warn">Meet in a busy public place. Tell a friend where you are going, and get there and back on your own.</p>
          <button type="button" className="quiet" onClick={() => box.current?.close()}>Close</button>
        </div>
      </dialog>
    </>
  );
}
