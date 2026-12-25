import type { ObjectId, WithId } from "mongodb";
import { testLoginOn } from "./auth";
import { messages, reveals, type Match } from "./db";
import { planOf, type Plan } from "./plan";

export const VOICE_AFTER = 20; // messages from each person
export const REVEAL_AFTER = 2; // different days on which both wrote: Thursday and Friday, before the date

/** What is open in a chat, as one person may know it. It never says whether the other person is ready to reveal. */
export type State = {
  voice: { open: boolean; mine: number; theirs: number };
  reveal: { can: boolean; days: number; ready: boolean; mine?: string; theirs?: string };
  date?: Plan;
};

const now = (m: Match) => Boolean(m.testOpen) && testLoginOn();
export function sharedDays(m: Match) {
  const [a, b] = m.people.map((p) => m.days?.[String(p)] ?? []);
  return a.filter((d) => b.includes(d)).length;
}
export const revealReady = (m: Match) => now(m) || sharedDays(m) >= REVEAL_AFTER;

const sent = async (chat: ObjectId, from: ObjectId) => (await messages()).countDocuments({ chat, from }, { limit: VOICE_AFTER });
export async function voiceReady(m: WithId<Match>) {
  return now(m) || (await Promise.all(m.people.map((p) => sent(m._id, p)))).every((n) => n >= VOICE_AFTER);
}

export async function stateOf(me: ObjectId, m: WithId<Match>): Promise<State> {
  const other = m.people.find((p) => !p.equals(me))!;
  const [mine, theirs, photos] = await Promise.all([sent(m._id, me), sent(m._id, other), (await reveals()).find({ chat: m._id }).toArray()]);
  const my = photos.find((p) => p.user.equals(me)), their = photos.find((p) => !p.user.equals(me));
  return {
    date: planOf(m, me),
    voice: { open: now(m) || (mine >= VOICE_AFTER && theirs >= VOICE_AFTER), mine, theirs },
    reveal: { can: revealReady(m), days: Math.min(sharedDays(m), REVEAL_AFTER), ready: Boolean(my), ...(my ? { mine: String(my.file) } : {}), ...(my && their ? { theirs: String(their.file) } : {}) },
  };
}
