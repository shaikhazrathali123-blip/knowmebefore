import type { ObjectId, WithId } from "mongodb";
import { ageOn } from "./age";
import { testLoginOn } from "./auth";
import { matches, nightAnswers, swipes, users, type NightAnswer, type User } from "./db";
import { nightNumber, nightOf, numberOf } from "./night-time";
import { blockedWith, fits } from "./people";

export const NIGHT_MAX = 140;

/** Asked in this order, one a day, then again from the top. Each has three answers for made-up people. */
const NIGHTS: [question: string, ...tries: [string, string, string]][] = [
  ["What would you do with a free Monday?", "Sleep till ten, then a very slow breakfast", "Take the first train to anywhere", "Finally fix the shelf. Probably not"],
  ["What did you believe as a child that makes you laugh now?", "That the moon was following our car", "That teachers lived at school", "That swallowing a seed grows a tree inside"],
  ["Which smell takes you straight back home?", "Rain on hot dust", "Curry leaves in hot oil", "Old books and naphthalene"],
  ["What is a small thing people do that you find very attractive?", "Remembering how I take my tea", "Being kind to waiters", "Laughing at their own joke before finishing it"],
  ["If your week was a film title, what would it be?", "Three Meetings and a Samosa", "The Laundry Returns", "Almost Friday"],
  ["What are you a little too proud of?", "Never missing a bus, ever", "My round rotis", "Beating my nephew at chess. He is seven"],
  ["What would your friends warn a date about?", "I narrate films I have already seen", "I will order for the table", "I am early. Always"],
  ["Which rule do you break every time?", "No phone in bed", "Just one episode", "Do not eat before dinner"],
  ["What is the best money you ever spent under 500 rupees?", "A steel water bottle, six years ago", "Two tickets to a play in the rain", "Earplugs"],
  ["What do you want to be asked more often?", "What are you reading?", "Did you eat?", "How did you learn that?"],
  ["Where would you take someone who has one evening in your city?", "The oldest tea stall I know", "Up to the terrace, with bhel", "The bridge, at blue hour"],
  ["What did you change your mind about this year?", "Mornings", "Bitter gourd", "Replying at once"],
  ["What is your very ordinary superpower?", "I always find parking", "I can sleep anywhere", "I know when milk is about to boil"],
  ["What are you looking forward to, big or small?", "Mango season", "My sister coming home", "New shoes on Saturday"],
  ["Which sound makes you feel calm at once?", "A pressure cooker in another room", "Rain on a tin roof", "Pages turning"],
  ["What is the kindest thing a stranger did for you?", "Held an umbrella over me at a crossing", "Gave up a window seat on a night train", "Returned my wallet with a note inside"],
  ["What would you teach a class about, with no notes?", "How to pack one bag for ten days", "The correct way to eat a mango", "Every Rahman song from the nineties"],
  ["Which tiny thing annoys you more than it should?", "Lids put back loosely", "People who clap when the plane lands", "Alarms on snooze"],
  ["What did you last do for the first time?", "Ate dinner alone at a restaurant", "Tried pottery. It was a bowl, briefly", "Swam in the rain"],
  ["What makes a house feel like home?", "Slippers by the door", "Someone asking if I have eaten", "A plant that is somehow still alive"],
  ["Which meal would you happily eat for a week?", "Rajma chawal, no questions", "Idli with too much chutney", "Maggi, but the fancy way"],
  ["What do you do when nobody is watching?", "Full concerts in the kitchen", "Talk to the plants", "Practise arguments I already lost"],
  ["What have you kept for years for no good reason?", "Every train ticket since college", "A phone that does not turn on", "One very good cardboard box"],
  ["What is worth waking up early for?", "Mountains, and nothing else", "The first paratha", "An empty road and a cycle"],
  ["What is the best advice you ever ignored?", "Do not buy white shoes", "Sleep before midnight", "Carry an umbrella"],
  ["Who makes you laugh the most, and how?", "My grandmother, by accident", "My flatmate, reading old messages aloud", "My brother, just by walking in"],
  ["What would you do with one extra hour every day?", "Walk home the long way", "Read in the bath", "Honestly, nap"],
  ["What is a good day, from start to end?", "Chai, sun, friends, early bed", "No alarm and no plans", "A long drive that ends at the sea"],
];
const tonight = () => NIGHTS[nightNumber() % NIGHTS.length];
export const questionNow = () => tonight()[0];

/** Cards from before the question was saved with the answer: there were 14 questions then. */
const questionOf = (a: NightAnswer) => a.question ?? NIGHTS[numberOf(a.night) % 14][0];

export type Daily = { id: string; question: string; text: string };
const asDaily = (a: NightAnswer): Daily => ({ id: a.night, question: questionOf(a), text: a.text });

/** The newest answered card of each of these people: the red part of their card. Only this one is shown to others. */
export async function newestCards(ids: ObjectId[]) {
  const list = await (await nightAnswers()).aggregate<{ newest: NightAnswer }>([
    { $match: { userId: { $in: ids } } },
    { $sort: { userId: 1, night: -1 } },
    { $group: { _id: "$userId", newest: { $first: "$$ROOT" } } },
  ]).toArray();
  return new Map(list.map(({ newest }) => [String(newest.userId), asDaily(newest)]));
}

export type StoredCard = Daily & { at: string };
/** Every card this person ever answered, the newest first. Only for their own profile. */
export async function myCards(me: ObjectId, most = 0): Promise<StoredCard[]> {
  const list = await (await nightAnswers()).find({ userId: me }).sort({ night: -1 }).limit(most).toArray();
  return list.map((a) => ({ ...asDaily(a), at: a.at.toISOString() }));
}
export const countCards = async (me: ObjectId) => (await nightAnswers()).countDocuments({ userId: me });

export const myNight = async (me: ObjectId) => (await nightAnswers()).findOne({ night: nightOf(), userId: me });

/** Made-up people answer too, so the page is not empty on this computer. */
async function madeUpAnswers() {
  if (!testLoginOn()) return;
  const [question, ...tries] = tonight();
  const people = await (await users()).find({ demo: { $exists: true } }).sort({ account: 1 }).toArray();
  const some = (["woman", "man"] as const).flatMap((g) => people.filter((p) => p.gender === g).slice(0, tries.length).map((p, i) => ({ p, text: tries[i] })));
  const col = await nightAnswers();
  await Promise.all(some.map(({ p, text }) => col.updateOne({ night: nightOf(), userId: p._id }, { $setOnInsert: { night: nightOf(), userId: p._id, question, text, at: new Date() } }, { upsert: true })));
}

export type NightCard = { id: string; name: string; age: number; city: string; text: string; state: "new" | "liked" | "matched"; chat?: string };

/** What people they may like said tonight. Call it only for someone who has answered. */
export async function othersTonight(u: WithId<User>): Promise<NightCard[]> {
  await madeUpAnswers();
  const mine = await (await swipes()).find({ from: u._id }).toArray();
  const away = [u._id, ...(await blockedWith(u._id)), ...mine.filter((s) => !s.like).map((s) => s.to)];
  const list = await (await nightAnswers()).aggregate<{ text: string; user: WithId<User> }>([
    { $match: { night: nightOf(), userId: { $nin: away } } },
    { $sort: { at: -1 } },
    { $limit: 2000 },
    { $lookup: { from: "users", localField: "userId", foreignField: "_id", as: "user", pipeline: [{ $match: fits(u) }] } },
    { $unwind: "$user" },
    { $limit: 50 },
  ]).toArray();
  const met = await (await matches()).find({ people: u._id }).toArray();
  return list.map(({ text, user: p }) => {
    const match = met.find((m) => m.people.some((x) => x.equals(p._id)));
    return { id: String(p._id), name: p.name!, age: ageOn(p.dob!), city: p.city!, text, ...(match ? { state: "matched" as const, chat: String(match._id) } : { state: mine.some((s) => s.to.equals(p._id)) ? "liked" as const : "new" as const }) };
  });
}
