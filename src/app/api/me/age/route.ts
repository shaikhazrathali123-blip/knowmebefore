import { ageOn, MIN_AGE, toDob, turns18 } from "@/lib/age";
import { Problem, userRoute } from "@/lib/api";
import { users } from "@/lib/db";

export const POST = userRoute("/start/age", async (u, body) => {
  if (u.dob) throw new Problem("Your date of birth is already set and cannot be changed.", 409);
  const dob = toDob(body.day as number, body.month as number, body.year as number);
  if (!dob || ageOn(dob) > 110) throw new Problem("Please check your date of birth.");
  const col = await users();
  if (ageOn(dob) < MIN_AGE) {
    // Keep only what stops a second try, and forget the email.
    await col.updateOne({ _id: u._id, dob: { $exists: false } }, { $set: { tooYoungUntil: turns18(dob) }, $unset: { email: "" } });
    return { next: "/too-young" };
  }
  if (body.rules !== true) throw new Problem("Please agree to the rules to continue.");
  await col.updateOne({ _id: u._id, dob: { $exists: false } }, { $set: { dob, rulesAt: new Date() }, $unset: { tooYoungUntil: "" } });
  return { next: "/start/face" };
});
