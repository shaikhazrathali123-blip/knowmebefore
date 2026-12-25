import type { Metadata } from "next";
import { Decide, Unban } from "@/components/admin";
import { SignOut } from "@/components/ui";
import { adminPage, openReports } from "@/lib/admin";
import { users } from "@/lib/db";
import { dayOf, timeOf } from "@/lib/time";

export const metadata: Metadata = { title: "Reports", robots: { index: false } };

export default async function Page() {
  await adminPage();
  const { rows, total } = await openReports();
  const banned = await (await users()).find({ banned: { $exists: true } }).sort({ "banned.at": -1 }).limit(100).toArray();
  return (
    <main className="page admin">
      <header className="top"><span className="brand">Know Me First</span><SignOut /></header>
      <h1>{total === 0 ? "No open reports" : total === 1 ? "1 open report" : `${total} open reports`}</h1>
      {total > rows.length && <p className="hint">The first {rows.length} are here. Reports about people who may be under 18 come first.</p>}
      {rows.map((r) => (
        <article key={r.id} className="report">
          <header><h2>{r.reason}</h2><p className="hint">{dayOf(r.at)}, {timeOf(r.at)}. Reported by {r.by}.</p></header>
          {r.note && <blockquote>{r.note}</blockquote>}
          <p><b>{r.who.name}{r.who.age ? `, ${r.who.age}` : ""}</b>{r.who.city && ` from ${r.who.city}`}. {r.who.state === "banned" ? "Already banned. " : r.who.state === "gone" ? "Deleted their account. " : ""}{r.who.others > 0 ? `${r.who.others} other ${r.who.others === 1 ? "report" : "reports"} about them.` : "No other reports about them."}</p>
          {r.said.length > 0 && <details><summary>Their profile when they were reported</summary><dl>{r.said.map((s) => <div key={s.question}><dt>{s.question}</dt><dd>{s.text}</dd></div>)}</dl></details>}
          {r.photo && <details><summary>Their photo</summary>{/* eslint-disable-next-line @next/next/no-img-element */}<img className="face" loading="lazy" src={`/api/file/${r.photo}`} alt={`Photo ${r.who.name} added`} /></details>}
          {r.chat.length > 0 ? <details><summary>Last {r.chat.length} messages</summary><ol>{r.chat.map((m, i) => <li key={i} className={m.them ? "them" : ""}><b>{m.them ? r.who.name : r.by}</b> <time dateTime={m.at}>{dayOf(m.at)}, {timeOf(m.at)}</time>{m.voice ? <audio controls preload="none" src={`/api/file/${m.voice}`} /> : <p>{m.text}</p>}</li>)}</ol></details> : <p className="hint">They have no chat together.</p>}
          <Decide id={r.id} name={r.who.name} state={r.who.state} />
        </article>
      ))}
      {banned.length > 0 && <section><h2>Banned people</h2><ul className="blocked">{banned.map((p) => <li key={String(p._id)}><span><b>{p.name ?? "No name"}</b> <span className="hint">{dayOf(p.banned!.at.toISOString())}</span></span><Unban who={String(p._id)} name={p.name ?? "this person"} /></li>)}</ul></section>}
    </main>
  );
}
