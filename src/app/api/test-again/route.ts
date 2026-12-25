import { Problem, userRoute } from "@/lib/api";
import { testLoginOn } from "@/lib/auth";
import { dropMatches } from "@/lib/chat";
import { blocks, swipes, users } from "@/lib/db";
import { forget } from "@/lib/limits";

/** Testing on this computer only: brings the made-up people back so they can be swiped again. */
export const POST = userRoute("/discover", async (u) => {
  if (!testLoginOn()) throw new Problem("Not found.", 404);
  await forget(u, "like");
  const demo = (await (await users()).find({ demo: { $exists: true } }).project({ _id: 1 }).toArray()).map((p) => p._id);
  await (await swipes()).deleteMany({ from: u._id, to: { $in: demo } });
  await (await blocks()).deleteMany({ by: u._id, who: { $in: demo } });
  await dropMatches({ $and: [{ people: u._id }, { people: { $in: demo } }] });
});
