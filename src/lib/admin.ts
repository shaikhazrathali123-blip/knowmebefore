import { notFound } from "next/navigation";
import { ObjectId, type WithId } from "mongodb";
import { ageOn } from "./age";
import { Problem, route } from "./api";
import { currentUser, testLoginOn } from "./auth";
import { REASONS } from "./content";
import { matches, reports, users, type Report, type User } from "./db";
import { hangUp, tell } from "./live";

/** Admins are the Google accounts in ADMIN_EMAILS. On this computer the test account named "admin" is one too. */
export function isAdmin(u: User) {
  const list = (process.env.ADMIN_EMAILS ?? "").toLowerCase().split(",").map((e) => e.trim()).filter(Boolean);
  return !u.banned && ((u.account.startsWith("google:") && Boolean(u.email) && list.includes(u.email!.toLowerCase())) || (testLoginOn() && u.account === "test:admin"));
}
/** For others the page and its routes do not exist. */
export async function adminPage() {
  const u = await currentUser();
  if (!u || !isAdmin(u)) notFound();
  return u;
}
export const adminRoute = (fn: (admin: WithId<User>, body: Record<string, unknown>) => Promise<unknown>) => route(async (body) => {
  const u = await currentUser();
  if (!u || !isAdmin(u)) throw new Problem("Not found.", 404);
  return fn(u, body);
});

export type ReportRow = {
  id: string; reason: string; note: string; at: string; by: string;
  who: { name: string; age?: number; city?: string; state: "here" | "banned" | "gone"; others: number };
  said: { question: string; text: string }[];
  chat: { them: boolean; text: string; voice?: string; at: string }[]; photo?: string;
};

export async function openReports(): Promise<{ rows: ReportRow[]; total: number }> {
  const col = await reports();
  // "May be under 18" first, then the oldest.
  const list = await col.aggregate<WithId<Report>>([{ $match: { status: "open" } }, { $addFields: { rank: { $cond: [{ $eq: ["$reason", "young"] }, 0, 1] } } }, { $sort: { rank: 1, at: 1 } }, { $limit: 30 }]).toArray();
  const people = new Map((await (await users()).find({ _id: { $in: list.flatMap((r) => [r.by, r.who]) } }).toArray()).map((p) => [String(p._id), p]));
  const counts = new Map((await col.aggregate<{ _id: ObjectId; n: number }>([{ $match: { who: { $in: list.map((r) => r.who) } } }, { $group: { _id: "$who", n: { $sum: 1 } } }]).toArray()).map((c) => [String(c._id), c.n]));
  const rows = list.map((r): ReportRow => {
    const p = people.get(String(r.who));
    return {
      id: String(r._id), reason: REASONS.find((x) => x.id === r.reason)?.label ?? r.reason, note: r.note, at: r.at.toISOString(), by: people.get(String(r.by))?.name ?? "Someone who left",
      who: { name: r.name ?? p?.name ?? "Someone who left", ...(p?.dob ? { age: ageOn(p.dob) } : {}), city: p?.city, state: !p ? "gone" : p.banned ? "banned" : "here", others: (counts.get(String(r.who)) ?? 1) - 1 },
      said: r.said ?? [], chat: r.chat.map((m) => ({ them: m.from.equals(r.who), text: m.text, at: m.at.toISOString(), ...(m.voice ? { voice: String(m.voice) } : {}) })), ...(r.photo ? { photo: String(r.photo) } : {}),
    };
  });
  return { rows, total: await col.countDocuments({ status: "open" }) };
}

/** Closes someone's account. They stay in the database, so the same Google account cannot start again. */
export async function ban(who: ObjectId, by: ObjectId) {
  if (who.equals(by)) throw new Problem("You cannot ban yourself.");
  const u = await (await users()).findOneAndUpdate({ _id: who }, { $set: { banned: { at: new Date(), by } } });
  if (!u) return;
  for (const m of await (await matches()).find({ people: who }).toArray()) for (const p of m.people) tell(p, { type: "gone", chat: String(m._id) });
  hangUp(who);
}
