import Link from "next/link";
import { Unblock } from "@/components/ui";
import { pageUser } from "@/lib/auth";
import { blocks, users } from "@/lib/db";

export default async function Page() {
  const u = await pageUser("/discover");
  const list = await (await blocks()).find({ by: u._id }).sort({ at: -1 }).toArray();
  const names = new Map((await (await users()).find({ _id: { $in: list.map((b) => b.who) } }).toArray()).map((p) => [String(p._id), p.name!]));
  const people = list.flatMap((b) => { const name = names.get(String(b.who)); return name ? [{ id: String(b.who), name }] : []; });
  return (
    <main className="page">
      <header className="top"><span className="brand">Know Me First</span><Link className="quiet" href="/card">Back</Link></header>
      <h1>Blocked people</h1>
      <p className="lead">{people.length ? "If you unblock someone you matched with, your old chat opens again." : "You have not blocked anyone."}</p>
      <ul className="blocked">{people.map((p) => <li key={p.id}><b>{p.name}</b><Unblock who={p.id} name={p.name} /></li>)}</ul>
    </main>
  );
}
