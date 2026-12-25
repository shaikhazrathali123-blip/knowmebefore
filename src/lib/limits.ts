import { createHash } from "node:crypto";
import { MongoServerError } from "mongodb";
import { today } from "./age";
import { Problem } from "./api";
import { limits, type User } from "./db";

/** How many one person can send in a day. New accounts get less, because spam comes from new accounts. */
const MOST = { like: { fresh: 20, later: 50 }, message: { fresh: 200, later: 1000 } };
const FRESH_DAYS = 7; // counted from the day the profile was finished
const WORDS = { like: "likes", message: "messages" };
type Kind = keyof typeof MOST;

// Counted for the sign-in, not the profile, so deleting an account and starting again does not reset it.
const idOf = (u: User, kind: Kind) => `${createHash("sha256").update(u.account).digest("hex")}:${kind}:${today()}`;

/** Counts one, or stops the person when the day's number is used up. */
export async function useOne(u: User, kind: Kind) {
  if (u.demo) return; // made-up people
  const fresh = !u.doneAt || Date.now() - +u.doneAt < FRESH_DAYS * 864e5;
  const most = MOST[kind][fresh ? "fresh" : "later"];
  const col = await limits();
  const add = (upsert: boolean) => col.updateOne({ _id: idOf(u, kind), n: { $lt: most } }, { $inc: { n: 1 }, $setOnInsert: { until: new Date(Date.now() + 2 * 864e5) } }, { upsert });
  // When the number is used up the filter finds nothing, and adding a second counter with the same name fails.
  // Two first likes at the same moment fail in the same way, so look once more before saying no.
  const r = await add(true).catch((e) => { if (e instanceof MongoServerError && e.code === 11000) return add(false); throw e; });
  if (!r.modifiedCount && !r.upsertedCount) throw new Problem(`You have used your ${most} ${WORDS[kind]} for today.${fresh ? " You get more after your first week." : ""}`, 429);
}

/** Testing on this computer: a fresh start for today. */
export const forget = async (u: User, kind: Kind) => (await limits()).deleteOne({ _id: idOf(u, kind) });

/** Gives one back: it was not saved after all, or they took it back. */
export async function giveBack(u: User, kind: Kind) {
  await (await limits()).updateOne({ _id: idOf(u, kind), n: { $gt: 0 } }, { $inc: { n: -1 } });
}
