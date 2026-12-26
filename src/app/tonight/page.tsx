import { IconMessageCircleQuestion } from "@tabler/icons-react";
import { Nav } from "@/components/nav";
import { NightForm, NightList } from "@/components/night";
import { pageUser } from "@/lib/auth";
import { myNight, NIGHT_MAX, othersTonight, questionNow } from "@/lib/night";
import { nightOf } from "@/lib/night-time";

/** The daily question, and what others said once this person has answered. */
export default async function Page() {
  const u = await pageUser("/discover");
  const mine = await myNight(u._id);
  const others = mine ? await othersTonight(u) : [];
  return (
    <main className="page tabbed">
      <p className="night-top"><IconMessageCircleQuestion size={20} aria-hidden="true" />One question every day</p>
      <h1>{mine ? "Your card for today" : "Today's question"}</h1>
      {!mine && <p className="lead">Your answer is the first thing people see about you. Then you see what they said.</p>}
      <NightForm key={nightOf()} night={nightOf()} question={questionNow()} start={mine?.text} max={NIGHT_MAX} />
      {mine && <p className="hint">It is now on your card, and kept in Me. The next question comes at 9 pm.</p>}
      {mine && (others.length ? <><h2 className="part">What others said</h2><NightList list={others} question={questionNow()} /></> : <p className="lead">Nobody else has answered yet. Look again later.</p>)}
      {!mine && <p className="hint">You can answer this one until 9 pm. Then the next question comes.</p>}
      <Nav user={u} />
    </main>
  );
}
