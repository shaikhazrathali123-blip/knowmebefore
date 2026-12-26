import { userRoute } from "@/lib/api";
import { needChat } from "@/lib/chat";
import { toId } from "@/lib/people";
import { suggest } from "@/lib/plan";
import { stateOf } from "@/lib/unlock";

export const POST = userRoute("/discover", async (u, body) => {
  const chat = toId(body.chat);
  await suggest(u._id, chat, body);
  return { state: await stateOf(u._id, (await needChat(u._id, chat)).match) };
});
