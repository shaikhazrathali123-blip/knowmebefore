"use client";
import { useState } from "react";
import { ageOn, MIN_AGE, toDob } from "@/lib/age";
import { ANSWER_MAX, ANSWERS, CITIES, GENDERS, INTERESTS, PICKS, QUESTIONS, type InterestId } from "@/lib/content";
import type { Person } from "@/lib/people";
import { InterestIcon } from "./interest-icon";
import { PersonCard } from "./person-card";
import { useSend } from "./send";
import { ErrorNote } from "./ui";

const MONTHS = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];

export function AgeForm() {
  const { send, busy, error } = useSend();
  const [day, setDay] = useState("");
  const [month, setMonth] = useState("");
  const [year, setYear] = useState("");
  const [rules, setRules] = useState(false);
  const dob = year.length === 4 ? toDob(Number(day), Number(month), Number(year)) : null;
  const age = dob ? ageOn(dob) : null;
  return (
    <form onSubmit={(e) => { e.preventDefault(); send("/api/me/age", { day: Number(day), month: Number(month), year: Number(year), rules }); }}>
      <fieldset>
        <legend>Date of birth</legend>
        <div className="dob">
          <label>Day<input inputMode="numeric" autoComplete="bday-day" maxLength={2} value={day} onChange={(e) => setDay(e.target.value.replace(/\D/g, ""))} required /></label>
          <label>Month<select autoComplete="bday-month" value={month} onChange={(e) => setMonth(e.target.value)} required><option value="" disabled>Choose</option>{MONTHS.map((m, i) => <option key={m} value={i + 1}>{m}</option>)}</select></label>
          <label>Year<input inputMode="numeric" autoComplete="bday-year" maxLength={4} value={year} onChange={(e) => setYear(e.target.value.replace(/\D/g, ""))} required /></label>
        </div>
        <p className="hint" aria-live="polite">{age === null ? "People see your age, never your date of birth." : age >= MIN_AGE ? `You are ${age}. This cannot be changed later, so check it is right.` : `This date makes you ${age}. Check it is right before you continue.`}</p>
      </fieldset>
      <fieldset>
        <legend>The rules here</legend>
        <ul className="rules"><li>Be yourself. No fake names, ages or stories.</li><li>Be kind. No abuse, threats or pressure.</li><li>Never ask anyone for money, codes or bank details.</li></ul>
        <label className="check"><input type="checkbox" checked={rules} onChange={(e) => setRules(e.target.checked)} required />I am 18 or older and I agree to these rules</label>
      </fieldset>
      <ErrorNote>{error}</ErrorNote>
      <button className="main" disabled={busy}>Continue</button>
    </form>
  );
}

type About = { name?: string; city?: string; gender?: string; meet?: string[]; ageFrom?: number; ageTo?: number };

export function AboutForm({ start, edit }: { start: About; edit: boolean }) {
  const { send, busy, error } = useSend();
  const [f, setF] = useState({ name: start.name ?? "", city: start.city ?? "", gender: start.gender ?? "", meet: start.meet ?? [], ageFrom: String(start.ageFrom ?? 21), ageTo: String(start.ageTo ?? 35) });
  const set = (part: Partial<typeof f>) => setF((old) => ({ ...old, ...part }));
  const digits = (v: string) => v.replace(/\D/g, "");
  return (
    <form onSubmit={(e) => { e.preventDefault(); send("/api/me/about", { ...f, ageFrom: Number(f.ageFrom), ageTo: Number(f.ageTo) }); }}>
      <label className="field">First name or nickname<input value={f.name} onChange={(e) => set({ name: e.target.value })} maxLength={20} autoComplete="given-name" required /></label>
      <label className="field">City<input value={f.city} onChange={(e) => set({ city: e.target.value })} maxLength={30} list="cities" autoComplete="address-level2" required /></label>
      <datalist id="cities">{CITIES.map((c) => <option key={c} value={c} />)}</datalist>
      <fieldset><legend>I am a</legend><div className="chips">{GENDERS.map((g) => <label key={g.id} className="chip"><input type="radio" name="gender" checked={f.gender === g.id} onChange={() => set({ gender: g.id })} required />{g.label}</label>)}</div></fieldset>
      <fieldset><legend>I want to meet</legend><div className="chips">{GENDERS.map((g) => <label key={g.id} className="chip"><input type="checkbox" checked={f.meet.includes(g.id)} onChange={(e) => set({ meet: e.target.checked ? [...f.meet, g.id] : f.meet.filter((m) => m !== g.id) })} />{g.many}</label>)}</div>
        <div className="ages"><label>From age<input inputMode="numeric" maxLength={2} value={f.ageFrom} onChange={(e) => set({ ageFrom: digits(e.target.value) })} required /></label><label>To age<input inputMode="numeric" maxLength={2} value={f.ageTo} onChange={(e) => set({ ageTo: digits(e.target.value) })} required /></label></div>
        <p className="hint">Only used to find your matches. It is not shown on your card.</p></fieldset>
      <ErrorNote>{error}</ErrorNote>
      <button className="main" disabled={busy}>{edit ? "Save" : "Continue"}</button>
    </form>
  );
}

const GROUPS = [...new Set(INTERESTS.map((i) => i.group))];

export function InterestsForm({ start, edit, me }: { start: InterestId[]; edit: boolean; me: Person }) {
  const { send, busy, error } = useSend();
  const [picks, setPicks] = useState(start);
  const full = picks.length === PICKS;
  const toggle = (id: InterestId) => setPicks((old) => (old.includes(id) ? old.filter((p) => p !== id) : old.length < PICKS ? [...old, id] : old));
  return (
    <form className="with-card" onSubmit={(e) => { e.preventDefault(); send("/api/me/interests", { interests: picks }); }}>
      <div className="live-card"><div className="show"><PersonCard person={{ ...me, interests: picks }} /></div></div>
      <div>
        {GROUPS.map((group) => (
          <fieldset key={group}><legend>{group}</legend>
            <div className="tiles">{INTERESTS.filter((i) => i.group === group).map((i) => {
              const on = picks.includes(i.id);
              return <button key={i.id} type="button" className="tile" aria-pressed={on} disabled={full && !on} onClick={() => toggle(i.id)}><InterestIcon id={i.id} />{i.label}</button>;
            })}</div>
          </fieldset>
        ))}
        <div className="dock"><ErrorNote>{error}</ErrorNote><button className="main" disabled={busy || !full}>{full ? (edit ? "Save" : "Continue") : `${picks.length} of ${PICKS} chosen`}</button></div>
      </div>
    </form>
  );
}

export function QuestionsForm({ start, edit }: { start: { questionId: string; text: string }[]; edit: boolean }) {
  const { send, busy, error } = useSend();
  const [list, setList] = useState(start);
  const full = list.length === ANSWERS;
  const ready = full && list.every((a) => a.text.trim().length > 1);
  return (
    <form onSubmit={(e) => { e.preventDefault(); send("/api/me/answers", { answers: list }); }}>
      <ul className="questions">{QUESTIONS.map((q) => {
        const mine = list.find((a) => a.questionId === q.id);
        if (!mine) return <li key={q.id}><button type="button" disabled={full} onClick={() => setList([...list, { questionId: q.id, text: "" }])}>{q.text}</button></li>;
        return (
          <li key={q.id} className="open">
            <label htmlFor={q.id}>{q.text}</label>
            <textarea id={q.id} rows={2} maxLength={ANSWER_MAX} autoFocus={!mine.text} value={mine.text} onChange={(e) => setList(list.map((a) => (a.questionId === q.id ? { ...a, text: e.target.value } : a)))} />
            <div className="row between"><span className="hint">{ANSWER_MAX - mine.text.length} letters left</span><button type="button" className="quiet" onClick={() => setList(list.filter((a) => a.questionId !== q.id))}>Choose another</button></div>
          </li>
        );
      })}</ul>
      <div className="dock"><ErrorNote>{error}</ErrorNote><button className="main" disabled={busy || !ready}>{ready ? (edit ? "Save" : "Start swiping") : `${list.filter((a) => a.text.trim().length > 1).length} of ${ANSWERS} answered`}</button></div>
    </form>
  );
}
