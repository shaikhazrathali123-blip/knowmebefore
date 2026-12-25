import type { Filter, ObjectId } from "mongodb";
import { generateRequestDetails, generateVAPIDKeys } from "web-push";
import { appUrl, testLoginOn } from "./auth";
import { nightAnswers, pushes, sessions, settings, type Push } from "./db";
import { here } from "./live";
import { justStarted, nightOf } from "./night-time";
import { questionNow } from "./night";
import { isOpenAt } from "./week";

/** The app's own key pair for notifications. Made once and kept in the database, so there is nothing to set up. */
async function keys() {
  const col = await settings();
  const saved = await col.findOne({ _id: "push" });
  if (saved?.publicKey) return saved as { publicKey: string; privateKey: string };
  return (await col.findOneAndUpdate({ _id: "push" }, { $setOnInsert: generateVAPIDKeys() }, { upsert: true, returnDocument: "after" })) as unknown as { publicKey: string; privateKey: string };
}
export const publicKey = async () => (await keys()).publicKey;

/** The address comes from the browser and our server calls it, so only real push services are allowed. */
export function goodAddress(v: unknown): v is string {
  if (typeof v !== "string" || v.length > 1000) return false;
  const u = URL.parse(v);
  if (!u || u.username || u.password) return false;
  if (testLoginOn() && u.protocol === "http:" && u.hostname === "127.0.0.1") return true; // for the checks on this computer
  return u.protocol === "https:" && !u.port && /^(fcm\.googleapis\.com|web\.push\.apple\.com|updates\.push\.services\.mozilla\.com|[\w.-]+\.notify\.windows\.com)$/.test(u.hostname);
}

type Note = { body: string; url: string; tag: string };

async function send(p: Push, note: Note) {
  const contact = process.env.PUSH_CONTACT || (appUrl().startsWith("https:") ? appUrl() : "mailto:nobody@example.com");
  try {
    const r = generateRequestDetails({ endpoint: p.endpoint, keys: p.keys }, JSON.stringify(note), { TTL: 86_400, vapidDetails: { subject: contact, ...(await keys()) } });
    const res = await fetch(r.endpoint, { method: "POST", headers: r.headers as Record<string, string>, body: r.body ? new Uint8Array(r.body) : null, redirect: "error", signal: AbortSignal.timeout(10_000) });
    if (res.status === 404 || res.status === 410) await (await pushes()).deleteOne({ endpoint: p.endpoint }); // turned off in the browser
    else if (!res.ok) console.error("A notification was refused:", res.status);
  } catch (e) { console.error("A notification failed:", (e as Error).message); }
}

/** Sends to every matching browser that is still signed in, a few at a time. */
async function sendAll(which: Filter<Push>, note: Note) {
  let some: Push[] = [];
  const go = async () => {
    const open = new Set((await (await sessions()).find({ tokenHash: { $in: some.map((p) => p.session) }, expiresAt: { $gt: new Date() } }).toArray()).map((s) => s.tokenHash));
    await Promise.all(some.filter((p) => open.has(p.session)).map((p) => send(p, note)));
    some = [];
  };
  for await (const p of (await pushes()).find(which)) { some.push(p); if (some.length === 50) await go(); }
  if (some.length) await go();
}

// No names and no words from the chat: other people can see a locked phone.
const SAYS = { message: "You have a new message", match: "You have a new match", reveal: "Your photos are open", date: "A date plan has changed" };

/** Tells someone who does not have the app open right now. */
export function notify(user: ObjectId, what: keyof typeof SAYS, chat: string) {
  if (here(user)) return;
  sendAll({ userId: user, chat: true }, { body: SAYS[what], url: `/chat/${chat}`, tag: chat }).catch((e) => console.error(e));
}

export const sendNight = async (which: Filter<Push> = {}) => sendAll({ ...which, night: true }, { body: questionNow(), url: "/tonight", tag: "night" });

/** Runs every half minute. The database lets only one server send each night's question, and only once. */
export async function nightTick() {
  if (!justStarted() || !isOpenAt()) return; // only Thursday and Friday
  const night = nightOf();
  const col = await settings();
  await col.updateOne({ _id: "night" }, { $setOnInsert: { sent: "" } }, { upsert: true });
  const { modifiedCount } = await col.updateOne({ _id: "night", sent: { $lt: night } }, { $set: { sent: night } });
  if (!modifiedCount) return;
  const done = await (await nightAnswers()).distinct("userId", { night });
  await sendNight({ userId: { $nin: done } });
}
