import { IconCalendarHeart, IconChevronRight } from "@tabler/icons-react";
import Link from "next/link";
import { Nav } from "@/components/nav";
import { pageUser } from "@/lib/auth";
import { chatsOf } from "@/lib/chat";
import { dayOf, planDay, planTime, timeOf } from "@/lib/time";

export default async function Page() {
  const u = await pageUser("/discover");
  const list = await chatsOf(u);
  return (
    <main className="page tabbed">
      <h1>Your matches</h1>
      {list.length === 0
        ? <div className="empty"><p>When you and someone else like each other, you can chat here.</p><Link className="main" href="/discover">Start swiping</Link></div>
        : <ul className="match-list">{list.map(({ id, person: p, last, unread, plan }) => (
          <li key={id} className={unread ? "new" : ""}><Link href={`/chat/${id}`} prefetch={false}>
            <div><b>{p.name}, {p.age}</b>{last ? <time dateTime={last.at}>{dayOf(last.at) === "Today" ? timeOf(last.at) : dayOf(last.at)}</time> : <IconChevronRight size={20} aria-hidden="true" />}</div>
            <p>{last ? `${last.mine ? "You: " : ""}${last.text}` : `Say hi. ${p.name} said: ${(p.daily ?? p.quotes[0])?.text ?? ""}`}</p>
            {plan && <p className="plan-line"><IconCalendarHeart size={18} aria-hidden="true" />{plan.agreed ? "It's a date" : plan.mine ? "You suggested" : "Suggests"}: {planDay(plan.day)}, {planTime(plan.time)}</p>}
            {unread && <i><span className="sr-only">New</span></i>}
          </Link></li>
        ))}</ul>}
      <Nav user={u} />
    </main>
  );
}
