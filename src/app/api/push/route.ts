import { Problem, userRoute } from "@/lib/api";
import { currentSession } from "@/lib/auth";
import { pushes } from "@/lib/db";
import { goodAddress } from "@/lib/push";

/** Saves what this browser wants to be told. With both off it is forgotten. */
export const POST = userRoute("/discover", async (u, body) => {
  const { endpoint, keys, chat, night } = body as { endpoint?: unknown; keys?: { p256dh?: unknown; auth?: unknown }; chat?: unknown; night?: unknown };
  const key = (v: unknown, n: number) => typeof v === "string" && /^[\w-]+=*$/.test(v) && Buffer.from(v, "base64url").length === n;
  if (!goodAddress(endpoint) || typeof chat !== "boolean" || typeof night !== "boolean") throw new Problem("Notifications did not start. Please try again.");
  const col = await pushes();
  if (!chat && !night) return void (await col.deleteOne({ endpoint, userId: u._id }));
  if (!key(keys?.p256dh, 65) || !key(keys?.auth, 16)) throw new Problem("Notifications did not start. Please try again.");
  const session = (await currentSession())!.tokenHash;
  await col.updateOne({ endpoint }, { $set: { userId: u._id, session, keys: { p256dh: String(keys!.p256dh), auth: String(keys!.auth) }, chat, night, at: new Date() } }, { upsert: true });
  const old = await col.find({ userId: u._id }).sort({ at: -1 }).skip(10).toArray(); // ten browsers per person
  await col.deleteMany({ endpoint: { $in: old.map((p) => p.endpoint) } });
});
