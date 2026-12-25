// Checks the daily limits on likes and messages against the running app, with its own test accounts, and removes them after.
import { createHash } from "node:crypto";
import { MongoClient, ObjectId } from "mongodb";
const base = process.env.APP_URL || "http://localhost:3200";
let failed = 0;
const ok = (what, pass, got) => { if (!pass) failed++; console.log(`${pass ? "ok  " : "FAIL"} ${what}${pass ? "" : `  got: ${JSON.stringify(got)?.slice(0, 400)}`}`); };
const run = Date.now().toString(36), account = `test:limit asha ${run}`;
const wait = (ms) => new Promise((go) => setTimeout(go, ms));
const client = await new MongoClient("mongodb://127.0.0.1:27018").connect(), db = client.db("knowmefirst");
async function person(name, gender, meet) {
  let cookie = "";
  const call = async (path, body, method = "POST") => {
    const res = await fetch(base + path, { method, headers: { cookie, "content-type": "application/json" }, body: JSON.stringify(body) });
    for (const c of res.headers.getSetCookie()) if (c.startsWith("kmf_session=")) cookie = c.split(";")[0];
    return { status: res.status, ...(await res.json().catch(() => ({}))) };
  };
  const signUp = async () => {
    await call("/api/auth/test", { name: `limit ${name} ${run}` });
    await call("/api/me/age", { day: 1, month: 1, year: new Date().getFullYear() - 80, rules: true }); // an age nobody else in the checks has
    const { id } = await call("/api/me/face/start", { agree: true });
    await wait(2600);
    await call("/api/me/face", { id });
    await call("/api/me/about", { name, city: "Pune", gender, meet, ageFrom: 80, ageTo: 80 });
    await call("/api/me/interests", { interests: ["chai", "books", "cats", "songs", "trains"] });
    await call("/api/me/answers", { answers: [["song", "One"], ["rain", "Two"], ["good", "Three"]].map(([questionId, text]) => ({ questionId, text })) });
  };
  await signUp();
  return { call, signUp };
}
const [asha, ravi] = await Promise.all([person("asha", "woman", ["man"]), person("ravi", "man", ["woman"])]);
const users = db.collection("users"), raviDoc = await users.findOne({ account: `test:limit ravi ${run}` });
const { _id: _, ...copy } = raviDoc;
const men = Array.from({ length: 14 }, (_, i) => ({ ...copy, _id: new ObjectId(), account: `test:limit copy ${i} ${run}` }));
await users.insertMany(men);
const today = new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Kolkata" }).format(new Date());
const counter = (kind) => ({ _id: `${createHash("sha256").update(account).digest("hex")}:${kind}:${today}` });
const set = (kind, n) => db.collection("limits").updateOne(counter(kind), { $set: { n, until: new Date(Date.now() + 864e5) } }, { upsert: true });
const count = async (kind) => (await db.collection("limits").findOne(counter(kind)))?.n;
const like = (i, yes = true) => asha.call("/api/swipe", { to: String(men[i]._id), like: yes });
let r;

r = await Promise.all([like(0), like(1), like(2)]); ok("likes are counted, also when they come together", r.every((x) => x.status === 200) && (await count("like")) === 3, [r, await count("like")]);
await like(0); await like(3, false); ok("the same like again and a pass are free", (await count("like")) === 3, await count("like"));
await like(4); r = await asha.call("/api/swipe/undo", { to: String(men[4]._id) }); ok("a like taken back is returned", r.status === 200 && (await count("like")) === 3, await count("like"));
await set("like", 17);
r = await Promise.all([4, 5, 6, 7, 8, 9, 10].map((i) => like(i))); ok("a new account stops at 20 likes a day, even when they come together", r.filter((x) => x.status === 200).length === 3 && r.filter((x) => x.status === 429).length === 4 && (await count("like")) === 20, r.map((x) => x.status));
r = r.find((x) => x.status === 429); ok("the message says why", /your 20 likes for today/.test(r.error), r);
r = await like(11, false); ok("passing still works", r.status === 200, r);
const me = await users.findOne({ account });
await users.updateOne({ _id: me._id }, { $set: { doneAt: new Date(Date.now() - 8 * 864e5) } });
r = await like(12); ok("after a week there are more likes", r.status === 200 && (await count("like")) === 21, r);
await set("like", 50); r = await like(13); ok("but not without end", r.status === 429 && /50/.test(r.error), r);

await set("like", 0); await users.updateOne({ _id: me._id }, { $set: { doneAt: new Date() } });
await ravi.call("/api/swipe", { to: String(me._id), like: true });
const { chat } = (await asha.call("/api/swipe", { to: String(raviDoc._id), like: true })).match;
const say = (key) => asha.call("/api/chat/send", { chat, text: "hi", key: `lim-${run}-${key}` });
await say("a"); await say("a"); ok("a message sent twice by a bad connection counts once", (await count("message")) === 1, await count("message"));
await set("message", 199); r = [await say("b"), await say("c")]; ok("a new account stops at 200 messages a day", r[0].status === 200 && r[1].status === 429 && /200 messages/.test(r[1].error), r);
r = await ravi.call("/api/chat/send", { chat, text: "hi", key: `lim-${run}-r` }); ok("the other person can still write", r.status === 200, r);

await set("like", 20);
await asha.call("/api/me", { confirm: true }, "DELETE"); await asha.signUp();
r = await asha.call("/api/swipe", { to: String(men[0]._id), like: true }); ok("deleting the account and starting again does not reset it", r.status === 429, r);

await Promise.all([asha, ravi].map((p) => p.call("/api/me", { confirm: true }, "DELETE")));
await users.deleteMany({ _id: { $in: men.map((m) => m._id) } }); await db.collection("swipes").deleteMany({ to: { $in: men.map((m) => m._id) } });
await db.collection("limits").deleteMany({ _id: { $in: ["like", "message"].map((k) => counter(k)._id) } });
await client.close();
console.log(failed ? `\n${failed} failed` : "\nLimit checks passed");
process.exitCode = failed ? 1 : 0;
