import { setServers } from "node:dns";
import { MongoClient, type Binary, type Db, type ObjectId } from "mongodb";

export type Gender = "woman" | "man" | "nonbinary";

export type User = {
  _id: ObjectId;
  /** "google:<id>", or "test:<name>" for test accounts on this computer. */
  account: string;
  email?: string;
  createdAt: Date;
  /** Date of birth as YYYY-MM-DD. Set once. Only the age is ever shown. */
  dob?: string;
  rulesAt?: Date;
  /** Set instead of `dob` when someone is under 18: the day they turn 18. */
  tooYoungUntil?: string;
  /** The face scan: only that they agreed and passed, never a picture or face data. */
  face?: { passedAt: Date; agreedAt: Date; method: "browser" };
  /** A scan that has started and not finished. */
  faceTry?: { id: string; at: Date };
  name?: string;
  city?: string;
  gender?: Gender;
  meet?: Gender[];
  ageFrom?: number;
  ageTo?: number;
  interests?: string[];
  /** A made-up person for testing on this computer. */
  demo?: { likesBack: boolean };
  /** Closed by an admin. The account stays, so it cannot be made again. */
  banned?: { at: Date; by: ObjectId };
  /** When the profile was finished for the first time. */
  doneAt?: Date;
};

export type Session = { tokenHash: string; userId: ObjectId; expiresAt: Date };
export type Answer = { userId: ObjectId; questionId: string; text: string; order: number; at: Date };

/** One person swiped another. `like` is false for a pass. `note` is the line they sent with a like, about the answer in `about`: secret until they match. */
export type Swipe = { from: ObjectId; to: ObjectId; like: boolean; note?: string; about?: string; at: Date };
/** Two people who like each other, with the smaller id first so a pair exists only once. */
export type Match = {
  /** The date they plan to go on. `agreed` is set when the second person says yes. */
  date?: { id: ObjectId; by: ObjectId; day: string; time: string; place: string; at: Date; agreed?: Date };
  people: [ObjectId, ObjectId];
  at: Date;
  /** The newest message, for the list of chats. */
  last?: { from: ObjectId; text: string; at: Date };
  /** When each person last had the chat open, by user id. */
  seen?: Record<string, Date>;
  /** The days (India) each person wrote, by user id, until Reveal opens. */
  days?: Record<string, string[]>;
  /** Opened early for testing on this computer. */
  testOpen?: true;
};
/** `chat` is the match's id. `about` is the answer it replies to. */
export type ChatMessage = { chat: ObjectId; from: ObjectId; text: string; about?: string; voice?: { file: ObjectId; seconds: number }; key: string; at: Date };
/** A voice note or a Reveal photo. `kept` means it belongs to a safety report. */
export type StoredFile = { chat: ObjectId; owner: ObjectId; kind: "voice" | "photo"; type: string; data: Binary; at: Date; kept?: true };
/** One person is ready to show their face in one chat. Two of these open both photos. */
export type Reveal = { chat: ObjectId; user: ObjectId; file: ObjectId; at: Date };
export type Block = { by: ObjectId; who: ObjectId; at: Date };
export type Report = { by: ObjectId; who: ObjectId; reason: string; note: string; chat: { from: ObjectId; text: string; voice?: ObjectId; at: Date }[]; photo?: ObjectId; at: Date;
  /** The person's name and answers when they were reported, in case they change them. */
  name?: string; said?: { question: string; text: string }[];
  status: "open" | "closed"; action?: "none" | "ban"; closedBy?: ObjectId; closedAt?: Date;
};
/** One answered card. `question` is saved with it, so an old card keeps its words when the list of questions changes. */
export type NightAnswer = { night: string; userId: ObjectId; question?: string; text: string; at: Date };
/** One browser that wants notifications. It stops with the sign-in it was made in. */
export type Push = { userId: ObjectId; session: string; endpoint: string; keys: { p256dh: string; auth: string }; chat: boolean; night: boolean; at: Date };
/** How many likes or messages someone sent on one day. Removed by itself after two days. */
export type Limit = { _id: string; n: number; until: Date };
/** "push": our notification keys. "night": the last night whose notification went out. */
export type Setting = { _id: "push" | "night"; publicKey?: string; privateKey?: string; sent?: string };

export const NO_DATABASE = "MONGODB_URI is not set on this server";
const uri = process.env.MONGODB_URI || "mongodb://127.0.0.1:27018";
const cached = globalThis as unknown as { _db?: Promise<Db> };

async function open() {
  if (process.env.VERCEL && !process.env.MONGODB_URI) throw new Error(NO_DATABASE); // there is no database on that computer
  const connect = () => new MongoClient(uri, { serverSelectionTimeoutMS: 10_000 }).connect();
  const client = await connect().catch((e) => {
    // Some phone hotspots garble the lookup that Atlas addresses need, so ask public DNS servers instead.
    if (e.code !== "EBADRESP") throw e;
    setServers(["1.1.1.1", "8.8.8.8"]);
    return connect();
  });
  const db = client.db("knowmefirst");
  await Promise.all([
    db.collection("users").createIndex({ account: 1 }, { unique: true }),
    db.collection("sessions").createIndex({ tokenHash: 1 }, { unique: true }),
    db.collection("sessions").createIndex({ userId: 1 }),
    db.collection("sessions").createIndex({ expiresAt: 1 }, { expireAfterSeconds: 0 }),
    db.collection("answers").createIndex({ userId: 1, questionId: 1 }, { unique: true }),
    db.collection("swipes").createIndex({ from: 1, to: 1 }, { unique: true }),
    db.collection("swipes").createIndex({ to: 1, like: 1 }),
    db.collection("matches").createIndex({ "people.0": 1, "people.1": 1 }, { unique: true }),
    db.collection("matches").createIndex({ people: 1, at: -1 }),
    db.collection("messages").createIndex({ chat: 1, _id: -1 }),
    db.collection("messages").createIndex({ chat: 1, from: 1, key: 1 }, { unique: true }),
    db.collection("messages").createIndex({ from: 1, at: -1 }),
    db.collection("nightAnswers").createIndex({ night: 1, userId: 1 }, { unique: true }),
    db.collection("nightAnswers").createIndex({ night: 1, at: -1 }),
    db.collection("nightAnswers").createIndex({ userId: 1, night: -1 }),
    db.collection("pushes").createIndex({ endpoint: 1 }, { unique: true }),
    db.collection("pushes").createIndex({ userId: 1 }),
    db.collection("pushes").createIndex({ session: 1 }),
    db.collection("reports").createIndex({ who: 1 }),
    db.collection("users").createIndex({ banned: 1 }, { sparse: true }),
    db.collection("limits").createIndex({ until: 1 }, { expireAfterSeconds: 0 }),
    db.collection("files").createIndex({ chat: 1 }),
    db.collection("reveals").createIndex({ chat: 1, user: 1 }, { unique: true }),
    db.collection("blocks").createIndex({ by: 1, who: 1 }, { unique: true }),
    db.collection("blocks").createIndex({ who: 1 }),
    db.collection("reports").createIndex({ status: 1, at: 1 }),
    db.collection("reports").createIndex({ by: 1, at: -1 }),
    db.collection("users").createIndex({ gender: 1, dob: 1 }),
  ]);
  return db;
}

async function getDb() {
  // A failed connection is forgotten, so the next request tries again.
  cached._db ??= open().catch((e) => { cached._db = undefined; throw e; });
  return cached._db;
}

export const users = async () => (await getDb()).collection<User>("users");
export const sessions = async () => (await getDb()).collection<Session>("sessions");
export const answers = async () => (await getDb()).collection<Answer>("answers");
export const swipes = async () => (await getDb()).collection<Swipe>("swipes");
export const matches = async () => (await getDb()).collection<Match>("matches");
export const messages = async () => (await getDb()).collection<ChatMessage>("messages");
export const blocks = async () => (await getDb()).collection<Block>("blocks");
export const reports = async () => (await getDb()).collection<Report>("reports");
export const files = async () => (await getDb()).collection<StoredFile>("files");
export const reveals = async () => (await getDb()).collection<Reveal>("reveals");
export const nightAnswers = async () => (await getDb()).collection<NightAnswer>("nightAnswers");
export const pushes = async () => (await getDb()).collection<Push>("pushes");
export const settings = async () => (await getDb()).collection<Setting>("settings");
export const limits = async () => (await getDb()).collection<Limit>("limits");
