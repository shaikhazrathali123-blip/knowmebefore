import { userRoute } from "@/lib/api";
import { needChat } from "@/lib/chat";
import { toId } from "@/lib/people";
import { takeBack } from "@/lib/reveal";
import { stateOf } from "@/lib/unlock";

export const POST = userRoute("/discover", async (u, body) => {
  const { match } = await needChat(u._id, toId(body.chat));
  await takeBack(u._id, match);
  return { state: await stateOf(u._id, match) };
});
