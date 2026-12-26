import { IconMessageCircleQuestion } from "@tabler/icons-react";
import { Nav } from "@/components/nav";
import { NightForm, NightList } from "@/components/night";
import { pageUser, siteOpen } from "@/lib/auth";
import { myNight, NIGHT_MAX, othersTonight, questionNow } from "@/lib/night";
import { nightOf } from "@/lib/night-time";

/** The daily question. Answering works every day; other people's answers are shown on the open days, when they can be liked. */
export default async function Page() {
  const u = await pageUser("/discover");
  const [mine, open] = await Promise.all([myNight(u._id), siteOpen()]);
  const others = mine && open ? await othersTonight(u) : [];
  return (
    <main className="page tabbed">
      <p className="night-top"><IconMessageCircleQuestion size={20} aria-hidden="true" />One question every day</p>
      <h1>{mine ? "Your card for today" : "Today's question"}</h1>
      {!mine && <p className="lead">Your answer goes on the red part of your card, where people you may like can see it.{open && " Then you see what they said."}</p>}
      <NightForm key={nightOf()} night={nightOf()} question={questionNow()} start={mine?.text} max={NIGHT_MAX} />
      {mine && <p className="hint">It is now on your card, and kept in Me. The next question comes at 9 pm.</p>}
      {mine && (!open ? <p className="lead">See what others said when we open on Thursday.</p>
        : others.length ? <><h2 className="part">What others said</h2><NightList list={others} /></> : <p className="lead">Nobody else has answered yet. Look again later.</p>)}
      {!mine && <p className="hint">You can answer this one until 9 pm. Then the next question comes.</p>}
      <Nav user={u} />
    </main>
  );
}
