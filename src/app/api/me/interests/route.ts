import { Problem, userRoute } from "@/lib/api";
import { interestById, PICKS } from "@/lib/content";
import { users } from "@/lib/db";

export const POST = userRoute("/start/interests", async (u, body) => {
  const picks = Array.isArray(body.interests) ? (body.interests as unknown[]) : [];
  // The order matters: the first one is the big picture on the card.
  const ok = picks.length === PICKS && new Set(picks).size === PICKS && picks.every((p) => typeof p === "string" && interestById.has(p));
  if (!ok) throw new Problem(`Please choose ${PICKS} interests.`);
  await (await users()).updateOne({ _id: u._id }, { $set: { interests: picks as string[] } });
  return { next: u.doneAt ? "/card" : "/start/questions" };
});
