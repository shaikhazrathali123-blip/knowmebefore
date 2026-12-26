"use client";
import { IconArrowLeft, IconArrowUp, IconX } from "@tabler/icons-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Fragment, useEffect, useRef, useState } from "react";
import { asksForMoney } from "@/lib/content";
import type { Message } from "@/lib/live";
import type { Person } from "@/lib/people";
import { dayOf, timeOf } from "@/lib/time";
import type { State } from "@/lib/unlock";
import { useLive } from "./live";
import { DatePlan } from "./plan";
import { Unlocks } from "./reveal";
import { Safety } from "./safety";
import { post } from "./send";
import { ErrorNote } from "./ui";
import { Recorder, VoiceNote } from "./voice";
import { AtChange } from "./week";

type Shown = Message & { state?: "sending" | "failed"; question?: string; blob?: Blob };
type Page = { messages: Message[]; more: boolean; state: State };

/** Puts server messages into the list: each one once, in the order they were saved, unsent ones last. */
function mix(old: Shown[], fresh: Message[]) {
  const ids = new Set(fresh.map((m) => m.id));
  const keys = new Set(fresh.flatMap((m) => (m.mine && m.key ? [m.key] : [])));
  const kept = old.filter((m) => !ids.has(m.id) && !(m.key && keys.has(m.key)));
  return [...[...kept.filter((m) => !m.state), ...fresh].sort((a, b) => (a.id < b.id ? -1 : 1)), ...kept.filter((m) => m.state)];
}

export function Chat({ id, person, start, madeUp, testing, closes }: { id: string; person: Person; start: Page; madeUp: boolean; testing: boolean; closes?: number }) {
  const router = useRouter();
  const [list, setList] = useState<Shown[]>(start.messages);
  const [more, setMore] = useState(start.more);
  const [text, setText] = useState("");
  const [about, setAbout] = useState<Person["quotes"][number] | null>(null);
  const [state, setState] = useState(start.state);
  const [recording, setRecording] = useState(false);
  const [closed, setClosed] = useState(false);
  const [error, setError] = useState("");
  const scroll = useRef<HTMLDivElement>(null);
  const input = useRef<HTMLTextAreaElement>(null);
  const work = useRef<Promise<unknown>>(Promise.resolve()); // messages go out one after another, in order

  const seen = () => { if (!document.hidden) post("/api/chat/seen", { chat: id }).catch(() => {}); };
  const catchUp = () => post<Page>("/api/chat/messages", { chat: id }).then((p) => { setList((l) => mix(l, p.messages)); setState(p.state); seen(); }, (e) => { if ((e as { status?: number }).status === 404) setClosed(true); });

  useLive((e) => {
    if (e.type === "open") return void catchUp();
    if (e.chat !== id) return;
    if (e.type === "gone") return setClosed(true);
    if (e.type === "reveal" || e.type === "date") return void catchUp();
    if (e.type === "message") { setList((l) => mix(l, [e.message])); if (!state.voice.open || !state.reveal.can) catchUp(); else if (!e.message.mine) seen(); }
  });
  useEffect(() => {
    document.addEventListener("visibilitychange", seen);
    return () => { document.removeEventListener("visibilitychange", seen); router.refresh(); }; // so the list of chats shows this one as read
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  function deliver(m: Shown) {
    setList((l) => l.map((x) => (x.id === m.id ? { ...x, state: "sending" } : x)));
    setError("");
    work.current = work.current.then(async () => {
      try {
        const { message } = m.blob
          ? await post<{ message: Message }>(`/api/chat/voice?${new URLSearchParams({ chat: id, key: m.key!, seconds: String(m.voice!.seconds) })}`, m.blob)
          : await post<{ message: Message }>("/api/chat/send", { chat: id, text: m.text, key: m.key, about: m.question });
        if (m.voice) URL.revokeObjectURL(m.voice.file);
        setList((l) => mix(l, [message]));
      } catch (e) {
        setList((l) => l.map((x) => (x.id === m.id ? { ...x, state: "failed" } : x)));
        setError((e as Error).message);
      }
    });
  }
  function send() {
    const say = text.trim();
    if (!say || closed) return;
    add({ text: say, about: about?.text, question: about?.id });
    setText("");
    setAbout(null);
    input.current?.focus();
  }
  function add(part: Pick<Shown, "text" | "about" | "question" | "voice" | "blob">) {
    const key = Array.from(crypto.getRandomValues(new Uint8Array(12)), (n) => n.toString(16).padStart(2, "0")).join("");
    const m: Shown = { id: key, key, mine: true, at: new Date().toISOString(), state: "sending", ...part };
    setList((l) => [...l, m]);
    scroll.current?.scrollTo({ top: 0 });
    deliver(m);
  }
  async function earlier() {
    setError("");
    try {
      const p = await post<Page>("/api/chat/messages", { chat: id, before: list.find((m) => !m.state)?.id });
      setList((l) => mix(l, p.messages));
      setMore(p.more);
    } catch (e) { setError((e as Error).message); }
  }

  const warn = list.findLast((m) => !m.mine && asksForMoney(m.text))?.id;
  return (
    <main className="chat">
      <header>
        <Link href="/matches" className="dots" aria-label="Back to matches"><IconArrowLeft size={26} /></Link>
        <div><h1>{person.name}, {person.age}</h1><p>{person.city}</p></div>
        <Safety who={person.id} name={person.name} onGone={() => router.replace("/matches")} />
      </header>
      {closed ? <span /> : <div className="bars"><DatePlan chat={id} name={person.name} state={state} onState={setState} /><Unlocks chat={id} name={person.name} state={state} onState={setState} testing={testing} /></div>}
      <AtChange at={closes} />
      <div className="talk" ref={scroll} tabIndex={0} role="region" aria-label={`Chat with ${person.name}`}>
        <div>
          {more ? <button type="button" className="quiet" onClick={earlier}>Show earlier messages</button> : (
            <section className="openers">
              <h2>What {person.name} said</h2>
              <p className="hint">Tap one to reply to it.</p>
              {[...(person.daily ? [person.daily] : []), ...person.quotes].map((q) => <button key={q.id} type="button" disabled={closed} aria-pressed={about?.id === q.id} onClick={() => { setAbout(q); input.current?.focus(); }}><small>{q.question}</small>{q.text}</button>)}
              {madeUp && <p className="hint">{person.name} is made up for testing and answers by itself.</p>}
            </section>
          )}
          <ol aria-live="polite">{list.map((m, i) => (
            <Fragment key={m.key ?? m.id}>
              {dayOf(m.at) !== (i ? dayOf(list[i - 1].at) : "") && <li className="day">{dayOf(m.at)}</li>}
              <li className={m.mine ? "me" : "them"}>
                <div className="say-bubble"><span className="sr-only">{m.mine ? "You: " : `${person.name}: `}</span>{m.about && <q>{m.about}</q>}{m.voice ? <VoiceNote src={m.blob ? m.voice.file : `/api/file/${m.voice.file}`} seconds={m.voice.seconds} /> : m.text}</div>
                {m.state === "failed" ? <button type="button" className="quiet" onClick={() => deliver(m)}>Not sent. Try again</button> : <time dateTime={m.at}>{m.state ? "Sending" : timeOf(m.at)}</time>}
                {m.id === warn && <p className="warn">Never send money, codes or bank details to someone you met here. You can report {person.name} from the three dots above.</p>}
              </li>
            </Fragment>
          ))}</ol>
        </div>
      </div>
      <footer>
        <ErrorNote>{error}</ErrorNote>
        {closed ? <div className="closed"><p>This chat is closed.</p><Link className="second" href="/matches">Back to matches</Link></div> : (
          <form className={recording ? "busy" : ""} onSubmit={(e) => { e.preventDefault(); send(); }}>
            {!recording && about && <div className="about"><span>{about.text}</span><button type="button" className="dots" aria-label="Do not reply to this answer" onClick={() => setAbout(null)}><IconX size={20} /></button></div>}
            {!recording && <textarea ref={input} rows={1} maxLength={1000} aria-label={`Message to ${person.name}`} placeholder="Write a message" value={text} onChange={(e) => setText(e.target.value)}
              onKeyDown={(e) => { if (e.key === "Enter" && !e.shiftKey && !e.nativeEvent.isComposing && matchMedia("(pointer: fine)").matches) { e.preventDefault(); send(); } }} />}
            {recording || (state.voice.open && !text.trim() && !about) ? <Recorder onError={setError} onOpen={setRecording} onNote={(blob, seconds) => add({ text: "", blob, voice: { file: URL.createObjectURL(blob), seconds } })} /> : <button className="round yes" aria-label="Send" disabled={!text.trim()} onPointerDown={(e) => e.preventDefault()}><IconArrowUp size={26} stroke={2.4} /></button>}
          </form>
        )}
      </footer>
    </main>
  );
}
