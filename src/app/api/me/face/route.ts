import { Problem, userRoute } from "@/lib/api";
import { stepOf } from "@/lib/auth";
import { users } from "@/lib/db";

const FASTEST = 2_500, SLOWEST = 180_000;

/**
 * The scan runs on the person's own device, so this can only check that it was started, took a believable time and is
 * used once. Someone with technical skill can cheat it. `method` lets us ask these people to scan again when the
 * stronger paid service replaces it.
 */
export const POST = userRoute("/start/face", async (u, body) => {
  if (u.face) throw new Problem("You have already done the face scan.", 409);
  const took = u.faceTry ? Date.now() - u.faceTry.at.getTime() : 0;
  if (!u.faceTry || body.id !== u.faceTry.id || took < FASTEST || took > SLOWEST) throw new Problem("The scan did not finish. Please try again.");
  const face = { passedAt: new Date(), agreedAt: u.faceTry.at, method: "browser" as const };
  const { matchedCount } = await (await users()).updateOne({ _id: u._id, "faceTry.id": u.faceTry.id }, { $set: { face }, $unset: { faceTry: "" } });
  if (!matchedCount) throw new Problem("The scan did not finish. Please try again.");
  return { next: stepOf({ ...u, face }) };
});
