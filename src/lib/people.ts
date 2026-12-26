import type { Filter, WithId } from "mongodb";
import { ObjectId } from "mongodb";
import { ageOn, today } from "./age";
import { testLoginOn } from "./auth";
import { interestById, questionById, type InterestId } from "./content";
import { answers, blocks, matches, swipes, users, type User } from "./db";
import { Problem } from "./api";
import { startWithNotes } from "./chat";
import { giveBack, useOne } from "./limits";
import { tell } from "./live";
import { newestCards, type Daily } from "./night";
import { notify } from "./push";

/** Everything one person may see about another. Date of birth, email and who they want to meet never leave the server. */
export type Person = { id: string; name: string; age: number; city: string; interests: InterestId[]; shared: InterestId[]; quotes: { id: string; question: string; text: string }[];
  /** Their newest answer to the daily question: the red part of the card. */
  daily?: Daily; real: boolean };

export const DECK = 20;
const yearsAgo = (day: string, n: number) => `${Number(day.slice(0, 4)) - n}${day.slice(4)}`;
export const asInterests = (list: readonly string[] | undefined) => (list ?? []).filter((i): i is InterestId => interestById.has(i));

/** People this user may meet: both sides must fit on who they want to meet and on age. */
export function fits(u: User): Filter<User> {
  const now = today();
  const age = ageOn(u.dob!, now);
  return {
    doneAt: { $exists: true }, face: { $exists: true }, banned: { $exists: false },
    gender: { $in: u.meet! }, meet: u.gender!,
    dob: { $lte: yearsAgo(now, u.ageFrom!), $gt: yearsAgo(now, u.ageTo! + 1) },
    ageFrom: { $lte: age }, ageTo: { $gte: age },
    ...(testLoginOn() ? {} : { demo: { $exists: false }, account: { $not: /^(test|demo):/ } }), // made-up people and test accounts are never shown to real people
  };
}

export async function toPeople(list: WithId<User>[], me?: User): Promise<Person[]> {
  const ids = list.map((p) => p._id);
  const [said, daily] = await Promise.all([(await answers()).find({ userId: { $in: ids } }).sort({ order: 1 }).toArray(), newestCards(ids)]);
  return list.map((p) => {
    const interests = asInterests(p.interests);
    return {
      id: String(p._id), name: p.name!, age: ageOn(p.dob!), city: p.city!, interests, real: Boolean(p.face),
      daily: daily.get(String(p._id)),
      shared: interests.filter((i) => me?.interests?.includes(i)),
      quotes: said.filter((a) => a.userId.equals(p._id)).map((a) => ({ id: a.questionId, question: questionById.get(a.questionId)?.text ?? "", text: a.text })),
    };
  });
}

/** Everyone this person blocked or was blocked by. */
export async function blockedWith(me: ObjectId) {
  const list = await (await blocks()).find({ $or: [{ by: me }, { who: me }] }).toArray();
  return list.map((b) => (b.by.equals(me) ? b.who : b.by));
}

/** The next people to swipe, best fit first. `have` are the ones already on the screen. */
export async function deckFor(u: WithId<User>, have: ObjectId[] = []) {
  const seen = await (await swipes()).find({ from: u._id }).project<{ to: ObjectId }>({ to: 1 }).toArray();
  const found = await (await users()).find({ ...fits(u), _id: { $nin: [u._id, ...have, ...(await blockedWith(u._id)), ...seen.map((s) => s.to)] } }).limit(300).toArray();
  const likedMe = new Set((await (await swipes()).find({ to: u._id, like: true, from: { $in: found.map((p) => p._id) } }).toArray()).map((s) => String(s.from)));
  const myAge = ageOn(u.dob!);
  const score = (p: User & { _id: ObjectId }) =>
    asInterests(p.interests).filter((i) => u.interests!.includes(i)).length * 10
    + (p.city!.toLowerCase() === u.city!.toLowerCase() ? 25 : 0)
    + Math.max(0, 10 - Math.abs(ageOn(p.dob!) - myAge))
    + (likedMe.has(String(p._id)) ? 15 : 0);
  const best = found.map((p) => ({ p, s: score(p) })).sort((a, b) => b.s - a.s).slice(0, DECK).map((x) => x.p);
  return toPeople(best, u);
}

export const pair = (a: ObjectId, b: ObjectId) => (String(a) < String(b) ? [a, b] : [b, a]) as [ObjectId, ObjectId];
export const toId = (v: unknown) => (typeof v === "string" && /^[0-9a-f]{24}$/.test(v) ? new ObjectId(v) : null);

/** The id of a real, other person, for blocking and reporting. */
export async function needPerson(me: ObjectId, v: unknown) {
  const who = toId(v);
  if (!who || who.equals(me) || !(await (await users()).findOne({ _id: who, doneAt: { $exists: true } }))) throw new Problem("This person is not here any more.", 404);
  return who;
}

/** Saves a swipe, with the line sent with a like. Returns the other person, and their line, when both like each other. */
export async function swipe(u: WithId<User>, to: ObjectId, like: boolean, note = ""): Promise<(Person & { chat: string; note?: string }) | null | "gone"> {
  const other = to.equals(u._id) ? null : await (await users()).findOne({ ...fits(u), _id: to });
  if (!other || (await blockedWith(u._id)).some((b) => b.equals(to))) return "gone";
  const col = await swipes();
  // A second swipe on the same person changes nothing.
  if (await col.findOne({ from: u._id, to })) return null;
  const [them] = await toPeople([other], u);
  const about = (them.daily ?? them.quotes[0])?.text;
  if (like) await useOne(u, "like");
  const { upsertedCount } = await col.updateOne({ from: u._id, to }, { $setOnInsert: { from: u._id, to, like, ...(like && note ? { note, about } : {}), at: new Date() } }, { upsert: true });
  if (!upsertedCount && like) await giveBack(u, "like"); // the same swipe came twice at once
  if (!upsertedCount || !like) return null;
  // My like is saved before this look, so when two people swipe at the same moment at least one of them sees the match.
  const back = (other.demo?.likesBack && testLoginOn()) || (await col.findOne({ from: to, to: u._id, like: true }));
  if (!back) return null;
  const both = pair(u._id, to);
  const made = await (await matches()).findOneAndUpdate({ people: both }, { $setOnInsert: { people: both, at: new Date() } }, { upsert: true, returnDocument: "after" });
  const chat = String(made!._id);
  const notes = await startWithNotes(made!); // before anyone is told, so the chat opens with them
  if (made) for (const p of both) { tell(p, { type: "match", chat }); if (!p.equals(u._id)) notify(p, "match", chat); }
  return { ...them, chat, note: notes.find((s) => s.from.equals(to))?.note };
}
