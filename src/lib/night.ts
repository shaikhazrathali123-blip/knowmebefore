import type { ObjectId, WithId } from "mongodb";
import { ageOn } from "./age";
import { testLoginOn } from "./auth";
import { matches, nightAnswers, swipes, users, type User } from "./db";
import { nightNumber, nightOf } from "./night-time";
import { blockedWith, fits } from "./people";

export const NIGHT_MAX = 140;

/** Asked in this order, one a night, then again from the top. Each has three answers for made-up people. */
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
];
const tonight = () => NIGHTS[nightNumber() % NIGHTS.length];
export const questionNow = () => tonight()[0];

export const myNight = async (me: ObjectId) => (await nightAnswers()).findOne({ night: nightOf(), userId: me });

/** Made-up people answer too, so the page is not empty on this computer. */
async function madeUpAnswers() {
  if (!testLoginOn()) return;
  const [, ...tries] = tonight();
  const people = await (await users()).find({ demo: { $exists: true } }).sort({ account: 1 }).toArray();
  const some = (["woman", "man"] as const).flatMap((g) => people.filter((p) => p.gender === g).slice(0, tries.length).map((p, i) => ({ p, text: tries[i] })));
  const col = await nightAnswers();
  await Promise.all(some.map(({ p, text }) => col.updateOne({ night: nightOf(), userId: p._id }, { $setOnInsert: { night: nightOf(), userId: p._id, text, at: new Date() } }, { upsert: true })));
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
