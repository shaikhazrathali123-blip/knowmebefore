import { ObjectId, type WithId } from "mongodb";
import { clean, Problem } from "./api";
import { needChat } from "./chat";
import { hasContact } from "./content";
import { matches, type Match } from "./db";
import { tell } from "./live";
import { notify } from "./push";
import { DATE_TIMES, dateDays, momentOf, thisWeek } from "./week";

export const PLACE_MAX = 80;
/** A date two people plan to go on, as one of them sees it. */
export type Plan = { id: string; mine: boolean; day: string; time: string; place: string; agreed: boolean };

export function planOf(m: Match, me: ObjectId): Plan | undefined {
  const p = m.date;
  return p && p.day >= thisWeek() ? { id: String(p.id), mine: p.by.equals(me), day: p.day, time: p.time, place: p.place, agreed: Boolean(p.agreed) } : undefined;
}

function changed(match: WithId<Match>, by: ObjectId, quiet = false) {
  const chat = String(match._id);
  for (const p of match.people) { tell(p, { type: "date", chat }); if (!p.equals(by) && !quiet) notify(p, "date", chat); }
}

/** Suggests a date. It replaces an earlier suggestion, but never a date both agreed on. */
export async function suggest(me: ObjectId, chat: ObjectId | null, body: Record<string, unknown>) {
  const { match } = await needChat(me, chat);
  const place = clean(body.place), day = String(body.day), time = String(body.time);
  if (!dateDays().includes(day) || !DATE_TIMES.includes(time)) throw new Problem("Choose a day and a time.");
  if (momentOf(day, time) < Date.now()) throw new Problem("That time has passed. Choose a later one.");
  if (place.length < 3) throw new Problem("Write where you want to meet.");
  if (place.length > PLACE_MAX) throw new Problem(`The place can have ${PLACE_MAX} letters at most.`);
  if (hasContact(place)) throw new Problem("Please leave out phone numbers, emails and links.");
  const { modifiedCount } = await (await matches()).updateOne(
    { _id: match._id, $or: [{ "date.agreed": { $exists: false } }, { "date.day": { $lt: thisWeek() } }] },
    { $set: { date: { id: new ObjectId(), by: me, day, time, place, at: new Date() } } },
  );
  if (!modifiedCount) throw new Problem("You already have a date planned. Cancel it first to change it.", 409);
  changed(match, me, Boolean(match.date?.by.equals(me) && !match.date.agreed)); // changing my own suggestion does not notify again
}

/** Says yes, or no. No also cancels a date both agreed on, and works for both people on every day. */
export async function answer(me: ObjectId, chat: ObjectId | null, id: ObjectId | null, yes: boolean) {
  const { match } = await needChat(me, chat);
  const p = match.date;
  // The id makes sure they answer the plan they saw, not one changed a moment ago.
  if (!p || !id?.equals(p.id)) throw new Problem("This plan was changed. Look at it again.", 409);
  if (yes && momentOf(p.day, p.time) < Date.now()) throw new Problem("That time has passed. Suggest a new one.");
  if (yes && p.by.equals(me)) throw new Problem("The other person has to say yes.");
  const { modifiedCount } = await (await matches()).updateOne({ _id: match._id, "date.id": p.id }, yes ? { $set: { "date.agreed": new Date() } } : { $unset: { date: "" } });
  if (modifiedCount) changed(match, me);
}
