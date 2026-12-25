import { Problem, route } from "@/lib/api";
import { currentUser, signOut, stepOf } from "@/lib/auth";
import { dropMatches } from "@/lib/chat";
import { answers, blocks, nightAnswers, pushes, sessions, swipes, users } from "@/lib/db";

/** Deletes the account and everything kept about it, except safety reports: leaving must not wipe a complaint. */
export const DELETE = route(async (body) => {
  const u = await currentUser();
  if (!u) throw new Problem("Please sign in again.", 401);
  // Deleting would let someone under 18 come straight back with another date.
  if (stepOf(u) === "/too-young") throw new Problem("This app is only for people who are 18 or older.", 403);
  if (u.banned) throw new Problem("This account is closed.", 403); // deleting it would let them start again
  if (body.confirm !== true) throw new Problem("Please confirm first.");
  await (await answers()).deleteMany({ userId: u._id });
  await (await nightAnswers()).deleteMany({ userId: u._id });
  await (await pushes()).deleteMany({ userId: u._id });
  await (await swipes()).deleteMany({ $or: [{ from: u._id }, { to: u._id }] });
  await dropMatches({ people: u._id });
  await (await blocks()).deleteMany({ $or: [{ by: u._id }, { who: u._id }] });
  await (await users()).deleteOne({ _id: u._id });
  await signOut(); // first, so it can also end the live lines
  await (await sessions()).deleteMany({ userId: u._id });
  return { next: "/" };
});
