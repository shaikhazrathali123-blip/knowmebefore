import { userRoute } from "@/lib/api";
import { needChat } from "@/lib/chat";
import { toId } from "@/lib/people";
import { answer } from "@/lib/plan";
import { stateOf } from "@/lib/unlock";

/** Open every day, so a date can always be cancelled. */
export const POST = userRoute("/discover", async (u, body) => {
  const chat = toId(body.chat);
  await answer(u._id, chat, toId(body.id), body.yes === true);
  return { state: await stateOf(u._id, (await needChat(u._id, chat)).match) };
});
