import { userRoute } from "@/lib/api";
import { needChat, readChat } from "@/lib/chat";
import { toId } from "@/lib/people";
import { stateOf } from "@/lib/unlock";

export const POST = userRoute("/discover", async (u, body) => {
  const { match } = await needChat(u._id, toId(body.chat));
  return { ...(await readChat(u._id, match._id, toId(body.before))), state: await stateOf(u._id, match) };
});
