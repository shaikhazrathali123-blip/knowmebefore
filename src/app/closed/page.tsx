import { redirect } from "next/navigation";
import { ClosedList } from "@/components/closed-list";
import { Nav } from "@/components/nav";
import { Countdown, DaySwitch } from "@/components/week";
import { pageUser, siteOpen, testLoginOn } from "@/lib/auth";
import { chatsOf } from "@/lib/chat";
import { nextOpening } from "@/lib/week";

/** Where people land from Saturday to Wednesday. */
export default async function Page() {
  const u = await pageUser("/discover");
  if (await siteOpen()) redirect("/discover");
  const list = (await chatsOf(u)).sort((a, b) => Number(Boolean(b.plan)) - Number(Boolean(a.plan)));
  const now = Date.now();
  return (
    <main className="page tabbed">
      <p className="brand">Know Me First</p>
      <h1>We open on Thursday</h1>
      <div className="bubble opens"><p>See you in</p><blockquote><Countdown to={nextOpening()} now={now} /></blockquote></div>
      <p className="lead">Open every Thursday and Friday. Two days to match and talk, then go and meet for real.</p>
      {list.length > 0 && <><h2 className="part">Your matches</h2><ClosedList list={list} now={now} /><p className="hint">Your chats are saved and open again on Thursday.</p></>}
      {testLoginOn() && <DaySwitch open={false} />}
      <Nav user={u} />
    </main>
  );
}
