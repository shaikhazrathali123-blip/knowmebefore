import { Problem, userRoute } from "@/lib/api";
import { matches, swipes } from "@/lib/db";
import { giveBack } from "@/lib/limits";
import { pair, toId } from "@/lib/people";

/** Takes back the newest swipe, unless it already made a match. */
export const POST = userRoute("/discover", async (u, body) => {
  const to = toId(body.to);
  const col = await swipes();
  const last = await col.findOne({ from: u._id }, { sort: { at: -1, _id: -1 } });
  if (!to || !last?.to.equals(to)) throw new Problem("Only your last swipe can be taken back.");
  if (await (await matches()).findOne({ people: pair(u._id, to) })) throw new Problem("You two already matched.", 409);
  const { deletedCount } = await col.deleteOne({ _id: last._id });
  if (deletedCount && last.like) await giveBack(u, "like");
});
