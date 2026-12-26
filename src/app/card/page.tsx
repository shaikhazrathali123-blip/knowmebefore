import Link from "next/link";
import { AnswerCard } from "@/components/answer-card";
import { PersonCard } from "@/components/person-card";
import { Nav } from "@/components/nav";
import { Notify } from "@/components/notify";
import { DeleteAccount, SignOut } from "@/components/ui";
import { DaySwitch } from "@/components/week";
import { pageUser, siteOpen, testLoginOn } from "@/lib/auth";
import { isAdmin } from "@/lib/admin";
import { countCards, myCards, myNight, questionNow } from "@/lib/night";
import { toPeople } from "@/lib/people";
import { publicKey } from "@/lib/push";

const FEW = 4;

export default async function Page() {
  const u = await pageUser("/discover");
  const [[me], cards, count, today] = await Promise.all([toPeople([u]), myCards(u._id, FEW), countCards(u._id), myNight(u._id)]);
  return (
    <main className="page wide tabbed">
      <div className="with-card mine">
        <div className="show"><PersonCard person={me} /></div>
        <div>
          <h1>This is how people see you</h1>
          <section className="cards" aria-labelledby="cards">
            <h2 id="cards">My answered cards{count > 0 && ` (${count})`}</h2>
            {!today && <><p>Today&apos;s question: <b>{questionNow()}</b></p><Link className="main" href="/tonight">Answer today&apos;s question</Link></>}
            {cards.length > 0 && <><ul>{cards.map((c) => <li key={c.id}><AnswerCard {...c} /></li>)}</ul><p className="hint">People see your newest card. Older cards are only for you.</p></>}
            {count > FEW && <Link className="second" href="/cards">See all {count} cards</Link>}
          </section>
          <nav className="links" aria-label="Edit"><Link href="/start/about">Name, city and who I want to meet</Link><Link href="/start/interests">My five interests</Link><Link href="/start/questions">My three answers</Link><Link href="/blocked">Blocked people</Link>{isAdmin(u) && <Link href="/admin">Reports (admin)</Link>}</nav>
          <Notify publicKey={await publicKey()} testing={testLoginOn()} />
          <div className="end">{testLoginOn() && <DaySwitch open={await siteOpen()} />}<SignOut /><DeleteAccount /></div>
        </div>
      </div>
      <Nav user={u} />
    </main>
  );
}
