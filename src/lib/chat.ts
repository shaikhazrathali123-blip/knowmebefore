import { MongoServerError, ObjectId, type Filter, type WithId } from "mongodb";
import { Problem } from "./api";
import { testLoginOn } from "./auth";
import { questionById } from "./content";
import { answers, blocks, files, matches, messages, reveals, swipes, users, type ChatMessage, type Match, type User } from "./db";
import { today } from "./age";
import { dropFiles, saveFile } from "./files";
import { giveBack, useOne } from "./limits";
import { tell, type Message } from "./live";
import { newestCards } from "./night";
import { blockedWith, pair, toPeople, type Person } from "./people";
import { planOf, type Plan } from "./plan";
import { notify } from "./push";
import { revealReady } from "./unlock";

export const TEXT_MAX = 1000;
const PAGE = 50;
const A_MINUTE = 30; // messages one person can send in a minute

export type ChatRow = { id: string; person: Person; last?: { text: string; mine: boolean; at: string }; unread: boolean; plan?: Plan };

const otherOf = (m: Match, me: ObjectId) => m.people.find((p) => !p.equals(me))!;
const isNew = (m: Match, me: ObjectId) => {
  const seen = m.seen?.[String(me)];
  return m.last ? !m.last.from.equals(me) && (!seen || m.last.at > seen) : !seen;
};
const show = (m: WithId<ChatMessage>, me: ObjectId): Message => {
  const mine = m.from.equals(me);
  return { id: String(m._id), mine, text: m.text, at: m.at.toISOString(), ...(m.about ? { about: m.about } : {}), ...(m.voice ? { voice: { file: String(m.voice.file), seconds: m.voice.seconds } } : {}), ...(mine ? { key: m.key } : {}) };
};

async function openMatches(me: ObjectId) {
  const away = new Set((await blockedWith(me)).map(String));
  const list = await (await matches()).find({ people: me }).toArray();
  for (const p of await (await users()).find({ _id: { $in: list.map((m) => otherOf(m, me)) }, banned: { $exists: true } }).project({ _id: 1 }).toArray()) away.add(String(p._id));
  return list.filter((m) => !away.has(String(otherOf(m, me))));
}

export const unreadOf = async (u: WithId<User>) => (await openMatches(u._id)).filter((m) => isNew(m, u._id)).length;

/** Every chat, the newest first. */
export async function chatsOf(u: WithId<User>): Promise<ChatRow[]> {
  const list = (await openMatches(u._id)).sort((a, b) => +(b.last?.at ?? b.at) - +(a.last?.at ?? a.at)).slice(0, 200);
  const found = await (await users()).find({ _id: { $in: list.map((m) => otherOf(m, u._id)) } }).toArray();
  const people = new Map((await toPeople(found, u)).map((p) => [p.id, p]));
  return list.flatMap((m) => {
    const person = people.get(String(otherOf(m, u._id)));
    return person ? [{ id: String(m._id), person, unread: isNew(m, u._id), plan: planOf(m, u._id), ...(m.last ? { last: { text: m.last.text, mine: m.last.from.equals(u._id), at: m.last.at.toISOString() } } : {}) }] : [];
  });
}

/** The chat, only if this person is in it and nobody is blocked or banned. Every chat action goes through here. */
export async function chatOf(me: ObjectId, id: ObjectId | null) {
  const match = id && (await (await matches()).findOne({ _id: id, people: me }));
  if (!match) return null;
  const other = otherOf(match, me);
  const blocked = await (await blocks()).findOne({ $or: [{ by: me, who: other }, { by: other, who: me }] });
  const banned = !blocked && (await (await users()).findOne({ _id: other, banned: { $exists: true } }, { projection: { _id: 1 } }));
  return blocked || banned ? null : { match, other };
}
export async function needChat(me: ObjectId, id: ObjectId | null) {
  const chat = await chatOf(me, id);
  if (!chat) throw new Problem("This chat is closed.", 404);
  return chat;
}

/** The newest messages, or the ones before `before`, in the order they were written. */
export async function readChat(me: ObjectId, chat: ObjectId, before?: ObjectId | null) {
  const list = await (await messages()).find({ chat, ...(before ? { _id: { $lt: before } } : {}) }).sort({ _id: -1 }).limit(PAGE + 1).toArray();
  return { messages: list.slice(0, PAGE).reverse().map((m) => show(m, me)), more: list.length > PAGE };
}

export async function markSeen(me: ObjectId, chat: ObjectId) {
  await (await matches()).updateOne({ _id: chat, people: me }, { $set: { [`seen.${me}`]: new Date() } });
}

/** `key` is made by the sender's app, so a message sent twice on a bad connection is saved once. */
export function goodKey(v: unknown) {
  if (typeof v !== "string" || !/^[\w-]{8,40}$/.test(v)) throw new Problem("Please try sending that again.");
  return v;
}
type Draft = { text: string; key: string; questionId?: string; voice?: { data: Uint8Array; type: string; seconds: number } };
export async function sendMessage(from: ObjectId, id: ObjectId | null, { text, key, questionId, voice }: Draft) {
  const { match, other } = await needChat(from, id);
  const col = await messages();
  const at = new Date();
  if ((await col.countDocuments({ from, at: { $gt: new Date(+at - 60_000) } }, { limit: A_MINUTE })) >= A_MINUTE) throw new Problem("That is a lot of messages. Wait a minute and try again.", 429);
  const sender = (await (await users()).findOne({ _id: from }))!;
  await useOne(sender, "message");
  const daily = questionId ? (await newestCards([other])).get(String(other)) : undefined; // older cards are private
  const answer = daily && daily.id === questionId ? daily : questionId && questionById.has(questionId) ? await (await answers()).findOne({ userId: other, questionId }) : null;
  const file = voice && (await saveFile({ chat: match._id, owner: from, kind: "voice", type: voice.type }, voice.data));
  const message: WithId<ChatMessage> = { _id: new ObjectId(), chat: match._id, from, text, key, at, ...(file ? { voice: { file, seconds: voice.seconds } } : {}), ...(answer ? { about: answer.text } : {}) };
  try {
    await col.insertOne(message);
  } catch (e) {
    if (file) await dropFiles({ _id: file });
    await giveBack(sender, "message");
    const twice = e instanceof MongoServerError && e.code === 11000 && (await col.findOne({ chat: match._id, from, key }));
    if (twice) return show(twice, from);
    throw e;
  }
  await (await matches()).updateOne({ _id: match._id, $or: [{ last: { $exists: false } }, { "last.at": { $lte: at } }] }, { $set: { last: { from, text: voice ? "Voice note" : text.slice(0, 120), at }, [`seen.${from}`]: at } });
  if (!revealReady(match)) await (await matches()).updateOne({ _id: match._id }, { $addToSet: { [`days.${from}`]: today() } });
  for (const p of [from, other]) tell(p, { type: "message", chat: String(match._id), message: show(message, p) });
  notify(other, "message", String(match._id));
  return show(message, from);
}

/** Puts the lines two people sent with their likes into their new chat, the first like first. Doing it twice changes nothing. */
export async function startWithNotes(match: WithId<Match>) {
  const [a, b] = match.people;
  const notes = await (await swipes()).find({ $or: [{ from: a, to: b }, { from: b, to: a }], like: true, note: { $exists: true } }).sort({ at: 1 }).toArray();
  const now = Date.now();
  for (const [i, s] of notes.entries()) {
    const at = new Date(now + i), what = { chat: match._id, from: s.from, key: "sent-with-like" };
    const { upsertedCount } = await (await messages()).updateOne(what, { $setOnInsert: { ...what, text: s.note!, ...(s.about ? { about: s.about } : {}), at } }, { upsert: true })
      .catch((e) => { if (e instanceof MongoServerError && e.code === 11000) return { upsertedCount: 0 }; throw e; }); // both swiped at the same moment
    if (upsertedCount) await (await matches()).updateOne({ _id: match._id, $or: [{ last: { $exists: false } }, { "last.at": { $lte: at } }] }, { $set: { last: { from: s.from, text: s.note!.slice(0, 120), at } } });
  }
  return notes;
}

const REPLIES = ["Haha, I did not expect that. Tell me more.", "Same here, honestly. What got you into it?", "Okay, now I am curious. What is the story behind that?", "I would argue with you, but over chai.", "That made me smile. What are you doing this weekend?"];
/** Made-up people answer by themselves, so chat can be tried alone on this computer. */
export async function madeUpReply(me: ObjectId, chat: ObjectId) {
  if (!testLoginOn()) return;
  const open = await chatOf(me, chat);
  if (!open || !(await (await users()).findOne({ _id: open.other, demo: { $exists: true } }))) return;
  setTimeout(async () => {
    try {
      const said = await (await messages()).countDocuments({ chat, from: open.other });
      await sendMessage(open.other, chat, { text: REPLIES[said % REPLIES.length], key: new ObjectId().toHexString() });
    } catch { /* the chat was closed meanwhile */ }
  }, 1500);
}

/** Removes matches with their messages, voice notes and photos, and closes those chats on open screens. */
export async function dropMatches(filter: Filter<Match>) {
  const list = await (await matches()).find(filter).toArray();
  const ids = list.map((m) => m._id);
  await (await messages()).deleteMany({ chat: { $in: ids } });
  await dropFiles({ chat: { $in: ids } });
  await (await reveals()).deleteMany({ chat: { $in: ids } });
  await (await matches()).deleteMany({ _id: { $in: ids } });
  for (const m of list) for (const p of m.people) tell(p, { type: "gone", chat: String(m._id) });
}

/** Blocks someone. Both disappear for each other at once. The messages stay saved, so they can still be reported. */
export async function block(by: ObjectId, who: ObjectId) {
  await (await blocks()).updateOne({ by, who }, { $setOnInsert: { by, who, at: new Date() } }, { upsert: true });
  const match = await (await matches()).findOne({ people: pair(by, who) });
  if (match) for (const p of match.people) tell(p, { type: "gone", chat: String(match._id) });
}

/** What is kept with a report: the last messages and voice notes, and the reported person's photo if it was open. */
export async function proof(by: ObjectId, who: ObjectId) {
  const person = (await toPeople(await (await users()).find({ _id: who }).toArray()))[0];
  const about = { name: person?.name, said: [...(person?.daily ? [person.daily] : []), ...(person?.quotes ?? [])].map(({ question, text }) => ({ question, text })) };
  const match = await (await matches()).findOne({ people: pair(by, who) });
  if (!match) return { ...about, chat: [] };
  if (match.date) about.said.push({ question: match.date.agreed ? "The date they agreed on" : "A date that was suggested", text: `${match.date.day} ${match.date.time}, ${match.date.place}` });
  const list = await (await messages()).find({ chat: match._id }).sort({ _id: -1 }).limit(PAGE).toArray();
  const photos = await (await reveals()).find({ chat: match._id }).toArray();
  const photo = photos.length === 2 ? photos.find((p) => p.user.equals(who))!.file : undefined;
  await (await files()).updateMany({ _id: { $in: [...list.flatMap((m) => m.voice?.file ?? []), ...(photo ? [photo] : [])] } }, { $set: { kept: true } });
  return { ...about, chat: list.reverse().map(({ from, text, voice, at }) => ({ from, text, at, ...(voice ? { voice: voice.file } : {}) })), ...(photo ? { photo } : {}) };
}
