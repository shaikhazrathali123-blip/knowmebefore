import { IconMoon } from "@tabler/icons-react";
import { Nav } from "@/components/nav";
import { NightForm, NightList } from "@/components/night";
import { openPage } from "@/lib/auth";
import { myNight, NIGHT_MAX, othersTonight, questionNow } from "@/lib/night";
import { nightNumber, nightOf } from "@/lib/night-time";
import { isOpenAt } from "@/lib/week";

export default async function Page() {
  const u = await openPage();
  const mine = await myNight(u._id);
  const others = mine ? await othersTonight(u) : [];
  return (
    <main className="page tabbed">
      <p className="night-top"><IconMoon size={20} aria-hidden="true" />The 9 pm question</p>
      <h1>{questionNow()}</h1>
      {!mine && <p className="lead">Everyone gets the same question. Answer it to see what people you may like said.</p>}
      <NightForm key={nightOf()} night={nightOf()} start={mine?.text} max={NIGHT_MAX} />
      {mine && (others.length ? <NightList list={others} /> : <p className="lead">Nobody else has answered yet. Look again later tonight.</p>)}
      <p className="hint">The next question comes {isOpenAt((nightNumber() + 1) * 864e5 + 15.5 * 3600_000) ? "at 9 pm" : "on Thursday at 9 pm"}.</p>
      <Nav user={u} />
    </main>
  );
}
