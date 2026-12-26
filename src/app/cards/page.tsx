import Link from "next/link";
import { AnswerCard } from "@/components/answer-card";
import { Nav } from "@/components/nav";
import { pageUser } from "@/lib/auth";
import { myCards } from "@/lib/night";

/** Every daily question this person has answered. Only they can see this page. */
export default async function Page() {
  const u = await pageUser("/discover");
  const cards = await myCards(u._id);
  return (
    <main className="page wide tabbed">
      <header className="top"><span className="brand">Know Me First</span><Link className="quiet" href="/card">Back to Me</Link></header>
      <section className="cards">
        <h1>My answered cards</h1>
        {cards.length ? <ul>{cards.map((c) => <li key={c.id}><AnswerCard {...c} /></li>)}</ul> : <p className="lead">Every daily question you answer is kept here.</p>}
      </section>
      <Nav user={u} />
    </main>
  );
}
