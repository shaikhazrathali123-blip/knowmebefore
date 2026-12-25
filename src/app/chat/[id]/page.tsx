import { redirect } from "next/navigation";
import { Chat } from "@/components/chat";
import { openPage, testLoginOn } from "@/lib/auth";
import { chatOf, markSeen, readChat } from "@/lib/chat";
import { users } from "@/lib/db";
import { toId, toPeople } from "@/lib/people";
import { stateOf } from "@/lib/unlock";
import { closesAt } from "@/lib/week";

export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  const u = await openPage();
  const chat = await chatOf(u._id, toId((await params).id));
  const other = chat && (await (await users()).findOne({ _id: chat.other }));
  if (!other) redirect("/matches");
  const start = { ...(await readChat(u._id, chat.match._id)), state: await stateOf(u._id, chat.match) };
  await markSeen(u._id, chat.match._id);
  return <Chat id={String(chat.match._id)} person={(await toPeople([other], u))[0]} start={start} madeUp={Boolean(other.demo) && testLoginOn()} testing={testLoginOn()} closes={testLoginOn() ? undefined : closesAt()} />;
}
