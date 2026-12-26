import { Problem, userRoute } from "@/lib/api";
import { testLoginOn } from "@/lib/auth";
import { needChat } from "@/lib/chat";
import { matches } from "@/lib/db";
import { tell } from "@/lib/live";
import { toId } from "@/lib/people";

/** Testing on this computer only: opens voice notes and Reveal without waiting three days. */
export const POST = userRoute("/discover", async (u, body) => {
  if (!testLoginOn()) throw new Problem("Not found.", 404);
  const { match } = await needChat(u._id, toId(body.chat));
  await (await matches()).updateOne({ _id: match._id }, { $set: { testOpen: true } });
  for (const p of match.people) tell(p, { type: "reveal", chat: String(match._id) });
});
