import { createHash, randomBytes } from "node:crypto";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { type ObjectId, type WithId } from "mongodb";
import { hangUp } from "./live";
import { pushes, sessions, users, type User } from "./db";
import { today } from "./age";
import { PICKS } from "./content";
import { isOpenAt } from "./week";

const COOKIE = "kmf_session";
const DAYS = 30;
const hash = (s: string) => createHash("sha256").update(s).digest("hex");

/** Where the app is opened. On Vercel, an APP_URL that is empty or still says localhost is replaced by the site's real address. */
export function appUrl() {
  const set = (process.env.APP_URL ?? "").trim().replace(/\/+$/, "");
  const vercel = process.env.VERCEL_PROJECT_PRODUCTION_URL;
  return vercel && (!set || URL.parse(set)?.hostname === "localhost") ? `https://${vercel}` : set || "http://localhost:3200";
}
export const googleReady = () => Boolean(process.env.GOOGLE_CLIENT_ID && process.env.GOOGLE_CLIENT_SECRET);
/** Test accounts need no password, so they exist only in `npm run dev`, never in a real build. */
export const testLoginOn = () => process.env.NODE_ENV === "development";

export async function signIn(account: string, email?: string): Promise<WithId<User>> {
  const col = await users();
  const user = await col.findOneAndUpdate(
    { account },
    { $setOnInsert: { account, createdAt: new Date(), ...(email ? { email } : {}) } },
    { upsert: true, returnDocument: "after" },
  );
  await startSession(user!._id);
  return user!;
}

async function startSession(userId: ObjectId) {
  const token = randomBytes(32).toString("base64url");
  const expiresAt = new Date(Date.now() + DAYS * 864e5);
  await (await sessions()).insertOne({ tokenHash: hash(token), userId, expiresAt });
  (await cookies()).set(COOKIE, token, { httpOnly: true, sameSite: "lax", secure: appUrl().startsWith("https:"), path: "/", expires: expiresAt });
}

export async function signOut() {
  const jar = await cookies();
  const token = jar.get(COOKIE)?.value;
  const s = token && (await (await sessions()).findOneAndDelete({ tokenHash: hash(token) }));
  if (s) { await (await pushes()).deleteMany({ session: s.tokenHash }); hangUp(s.userId); } // no notifications for the next person on this phone
  jar.delete(COOKIE);
}

export async function currentSession() {
  const token = (await cookies()).get(COOKIE)?.value;
  return token ? (await sessions()).findOne({ tokenHash: hash(token), expiresAt: { $gt: new Date() } }) : null;
}
export async function currentUser() {
  const s = await currentSession();
  return s ? (await users()).findOne({ _id: s.userId }) : null;
}

export const STEPS = ["/start/age", "/start/face", "/start/about", "/start/interests", "/start/questions", "/discover"] as const;
export type Step = (typeof STEPS)[number];

/** The first thing this person still has to do. */
export function stepOf(u: User): Step | "/too-young" | "/banned" {
  if (u.banned) return "/banned";
  if (!u.dob) return u.tooYoungUntil && u.tooYoungUntil > today() ? "/too-young" : "/start/age";
  if (!u.face) return "/start/face";
  if (!u.name) return "/start/about";
  if (u.interests?.length !== PICKS) return "/start/interests";
  if (!u.doneAt) return "/start/questions";
  return "/discover";
}

/** True when everything before `step` is done. */
export function mayOpen(u: User, step: Step) {
  const at = stepOf(u);
  return at !== "/too-young" && at !== "/banned" && STEPS.indexOf(step) <= STEPS.indexOf(at);
}

/** For pages: the signed-in user, or a redirect to where they should be. */
export async function pageUser(step: Step) {
  const u = await currentUser();
  if (!u) redirect("/");
  if (!mayOpen(u, step)) redirect(stepOf(u));
  if ((step === "/start/age" && u.dob) || (step === "/start/face" && u.face)) redirect(stepOf(u)); // done once
  return u;
}

/** Thursday and Friday. On this computer it is always open, unless the testing button asks for the closed days. */
export const siteOpen = async () => (testLoginOn() ? (await cookies()).get("kmf_day")?.value !== "closed" : isOpenAt());

/** For pages that work only on the open days. */
export async function openPage() {
  const u = await pageUser("/discover");
  if (!(await siteOpen())) redirect("/closed");
  return u;
}
