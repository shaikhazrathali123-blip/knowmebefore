import { cleanLines, Problem, userRoute } from "@/lib/api";
import { block, proof } from "@/lib/chat";
import { REASONS } from "@/lib/content";
import { reports } from "@/lib/db";
import { needPerson } from "@/lib/people";

/** Saves a report with the last messages, then blocks the person. */
export const POST = userRoute("/discover", async (u, body) => {
  const who = await needPerson(u._id, body.who);
  const reason = REASONS.find((r) => r.id === body.reason)?.id;
  if (!reason) throw new Problem("Choose what is wrong.");
  const note = cleanLines(body.note).slice(0, 500);
  const col = await reports();
  if ((await col.countDocuments({ by: u._id, at: { $gt: new Date(Date.now() - 864e5) } })) >= 20) throw new Problem("You have sent many reports today. You can still block people.", 429);
  await col.insertOne({ by: u._id, who, reason, note, ...(await proof(u._id, who)), at: new Date(), status: "open" });
  await block(u._id, who);
});
