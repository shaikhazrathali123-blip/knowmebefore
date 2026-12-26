// Checks the 9 pm question, notifications, admin and bans against the running app, with its own test accounts, and removes them after.
import { createECDH, randomBytes } from "node:crypto";
import { createServer } from "node:http";
import ece from "http_ece";
import { MongoClient, ObjectId } from "mongodb";
import { justStarted, nightOf } from "../src/lib/night-time.ts";
const base = process.env.APP_URL || "http://localhost:3200";
let failed = 0;
const ok = (what, pass, got) => { if (!pass) failed++; console.log(`${pass ? "ok  " : "FAIL"} ${what}${pass ? "" : `  got: ${JSON.stringify(got)?.slice(0, 400)}`}`); };
const run = Date.now().toString(36);
const wait = (ms) => new Promise((go) => setTimeout(go, ms));
const until = async (fn, ms = 3000) => { for (const end = Date.now() + ms; Date.now() < end; await wait(20)) if (fn()) return true; return false; };
let n = 0;
const key = () => `ngt-${run}-${n++}`;

const at = (s) => Date.parse(`${s}+05:30`);
ok("the night changes at 9 pm in India", nightOf(at("2026-12-26T20:59:59")) === "2026-12-25" && nightOf(at("2026-12-26T21:00:00")) === "2026-12-26" && nightOf(at("2026-12-27T00:30:00")) === "2026-12-26");
ok("its notification goes out only from 9 to 11 pm", !justStarted(at("2026-12-26T20:59:59")) && justStarted(at("2026-12-26T21:00:00")) && justStarted(at("2026-12-26T22:59:00")) && !justStarted(at("2026-12-26T23:00:00")));

async function login(name) {
  let cookie = "";
  const raw = (path, init = {}) => fetch(base + path, { redirect: "manual", ...init, headers: { cookie, ...init.headers } });
  const call = async (path, body, method = "POST") => {
    const res = await raw(path, { method, headers: { "content-type": "application/json" }, body: body && JSON.stringify(body) });
    for (const c of res.headers.getSetCookie()) if (c.startsWith("kmf_session=")) cookie = c.split(";")[0];
    const text = await res.text(); let d = {}; try { d = JSON.parse(text); } catch {}
    return { status: res.status, to: res.headers.get("location"), text, ...d };
  };
  await call("/api/auth/test", { name });
  return { call, raw, page: (p) => call(p, null, "GET"), find: async (o) => (await call("/api/discover", {})).people?.find((p) => p.name === o) };
}
/** A whole person, aged 96 to stay away from everyone else in the database. */
async function person(name, gender, meet) {
  const p = await login(`night ${name} ${run}`), { call } = p;
  await call("/api/me/age", { day: 1, month: 1, year: new Date().getFullYear() - 96, rules: true });
  const { id } = await call("/api/me/face/start", { agree: true });
  await wait(2600);
  await call("/api/me/face", { id });
  await call("/api/me/about", { name, city: "Pune", gender, meet, ageFrom: 95, ageTo: 97 });
  await call("/api/me/interests", { interests: ["chai", "books", "cats", "songs", "trains"] });
  await call("/api/me/answers", { answers: [["song", "One"], ["rain", "Two"], ["good", "Three"]].map(([questionId, text]) => ({ questionId, text })) });
  return p;
}

// A stand-in for the push service of Google or Apple. It can read what is sent only because it plays the browser too.
const got = [];
let answer = 201;
const server = createServer((req, res) => { const parts = []; req.on("data", (p) => parts.push(p)); req.on("end", () => { got.push({ who: req.url.slice(1), headers: req.headers, body: Buffer.concat(parts) }); res.writeHead(answer).end(); }); });
await new Promise((go) => server.listen(0, "127.0.0.1", go));
const browser = (name) => { const dh = createECDH("prime256v1"); dh.generateKeys(); const auth = randomBytes(16); return { endpoint: `http://127.0.0.1:${server.address().port}/${name}`, keys: { p256dh: dh.getPublicKey("base64url"), auth: auth.toString("base64url") }, open: (b) => JSON.parse(ece.decrypt(b, { version: "aes128gcm", privateKey: dh, authSecret: auth.toString("base64url") })) }; };
const sub = (b, chat, night) => ({ endpoint: b.endpoint, keys: b.keys, chat, night });

const [asha, ravi, sam, admin] = await Promise.all([person("Asha", "woman", ["man"]), person("Ravi", "man", ["woman"]), person("Sam", "man", ["man"]), login("admin")]);
const [raviId, ashaId] = [(await asha.find("Ravi")).id, (await ravi.find("Asha")).id];
const client = await new MongoClient("mongodb://127.0.0.1:27018").connect(), db = client.db("knowmefirst");
const night = nightOf();
let r;

await ravi.call("/api/tonight", { text: "Sleep under a fan", night });
await sam.call("/api/tonight", { text: "Sam said this", night });
r = await asha.page("/tonight"); ok("others' answers are hidden until you answer", r.status === 200 && !r.text.includes("Sleep under a fan"), r.status);
r = await Promise.all([asha.call("/api/tonight", { text: "Call 98765 43210", night }), asha.call("/api/tonight", { text: "a".repeat(141), night }), asha.call("/api/tonight", { text: "Late answer", night: "2026-01-01" })]);
ok("numbers, long texts and old questions are refused", r.map((x) => x.status).join() === "400,400,409", r);
await asha.call("/api/tonight", { text: "Take a slow train", night });
r = await asha.page("/tonight"); ok("after answering you see people you may like, and only them", r.text.includes("Sleep under a fan") && !r.text.includes("Sam said this"));
await asha.call("/api/tonight", { text: "Take a slow boat", night });
ok("one answer a day, which you can change", (await db.collection("nightAnswers").countDocuments({ userId: new ObjectId(ashaId) })) === 1 && (await ravi.page("/tonight")).text.includes("slow boat"));

const nights = db.collection("nightAnswers"), asked = (await nights.findOne({ userId: new ObjectId(ashaId), night })).question;
const card = async () => (await ravi.find("Asha")).daily;
r = await card(); ok("today's question and answer are on the card others see", asked && r?.question === asked && r.text === "Take a slow boat", r);
await nights.insertMany([1, 2, 3, 4, 5].map((n) => ({ userId: new ObjectId(ashaId), night: nightOf(Date.now() - n * 864e5), question: `Old question ${n}`, text: `Old answer ${n}`, at: new Date(Date.now() - n * 864e5) })));
r = await card(); ok("others see only the newest card", r?.text === "Take a slow boat" && !JSON.stringify(await ravi.call("/api/discover", {})).includes("Old answer"), r);
r = await Promise.all([asha.page("/card"), asha.page("/cards"), ravi.page("/cards")]);
ok("my profile keeps every card I answered, for me only", r[0].text.includes("Old answer 3") && !r[0].text.includes("Old answer 4") && ["Take a slow boat", "Old question 5", "Old answer 5"].every((t) => r[1].text.includes(t)) && !r[2].text.includes("Old answer"), r.map((x) => x.status));

for (const bad of ["https://evil.example/x", "http://127.0.0.1.evil.example/x", "https://fcm.googleapis.com.evil.example/x", "https://user@fcm.googleapis.com/x", "http://localhost:3200/api/me"]) { r = await asha.call("/api/push", { ...sub(browser("x"), true, true), endpoint: bad }); ok(`not a push service: ${bad.slice(0, 40)}`, r.status === 400, r); }
const [ba, br] = [browser("asha"), browser("ravi")];
r = await asha.call("/api/push", sub(ba, true, false)); ok("notifications can be turned on", r.status === 200, r);
await ravi.call("/api/push", sub(br, true, true));

await asha.call("/api/swipe", { to: raviId, like: true }); await wait(300);
ok("a like alone sends nothing", got.length === 0, got.length);
const chat = (await ravi.call("/api/swipe", { to: ashaId, like: true })).match.chat;
ok("a match is notified, only to the one who is away", (await until(() => got.length)) && got.length === 1 && got[0].who === "asha" && ba.open(got[0].body).body === "You have a new match", got.map((g) => g.who));
await ravi.call("/api/chat/send", { chat, text: "A very private sentence", key: key() });
await until(() => got.length > 1);
const note = got[1] && ba.open(got[1].body);
ok("a message is notified without names or words", note?.body === "You have a new message" && note.url === `/chat/${chat}` && !/Ravi|private/.test(JSON.stringify(note)), note);
ok("it is locked and signed on its way", got[1]?.headers["content-encoding"] === "aes128gcm" && /^vapid /i.test(got[1]?.headers.authorization) && !got[1].body.includes("message"));
const stop = new AbortController(), line = await asha.raw("/api/live", { signal: stop.signal });
await ravi.call("/api/chat/send", { chat, text: "hi", key: key() }); await wait(400);
ok("nothing is sent while the app is open", line.status === 200 && got.length === 2, got.length);
stop.abort(); await wait(300);
await asha.call("/api/push/try", {}); await wait(300); ok("someone who did not ask for the 9 pm question gets none", got.length === 2, got.length);
await ravi.call("/api/push/try", {}); await until(() => got.length > 2);
ok("the 9 pm question arrives for those who want it", got[2]?.who === "ravi" && br.open(got[2].body).url === "/tonight", got[2]?.who);
answer = 410; await ravi.call("/api/push/try", {}); await wait(300); answer = 201;
ok("a browser that turned them off is forgotten", (await db.collection("pushes").countDocuments({ endpoint: br.endpoint })) === 0);
await asha.call("/api/auth/signout", {}); ok("signing out stops them", (await db.collection("pushes").countDocuments({ endpoint: ba.endpoint })) === 0);
await asha.call("/api/auth/test", { name: `night asha ${run}` });

r = await Promise.all([asha.page("/admin"), fetch(`${base}/admin`), asha.call("/api/admin/report", { id: chat, action: "ban" }), asha.call("/api/admin/unban", { who: raviId })]);
ok("for others there is no admin page", r.every((x) => x.status === 404), r.map((x) => x.status));
await asha.call("/api/report", { who: raviId, reason: "abuse", note: `Rude ${run}` });
r = await admin.page("/admin"); ok("an admin sees the report, the profile and the messages", r.status === 200 && r.text.includes(`Rude ${run}`) && r.text.includes("A very private sentence") && r.text.includes("Sleep under a fan"), r.status);
await asha.call("/api/block/undo", { who: raviId });
ok("before the ban the chat is open", (await asha.call("/api/chat/messages", { chat })).status === 200);
r = [await ravi.call("/api/chat/send", { chat, text: "About today", key: key(), about: night }), await ravi.call("/api/chat/send", { chat, text: "About before", key: key(), about: nightOf(Date.now() - 864e5) })];
ok("a chat can reply to the newest card, never to an older one", r[0].message?.about === "Take a slow boat" && r[1].message && !r[1].message.about, r);
const report = await db.collection("reports").findOne({ note: `Rude ${run}` });
r = await admin.call("/api/admin/report", { id: String(report._id), action: "ban" }); ok("an admin can ban", r.status === 200, r);
r = await Promise.all([ravi.page("/discover"), ravi.call("/api/discover", {}), ravi.call("/api/chat/send", { chat, text: "hi", key: key() }), ravi.call("/api/me", { confirm: true }, "DELETE"), ravi.raw("/api/live")]);
ok("a banned person can do nothing, not even delete and start again", /\/banned/.test(r[0].to ?? r[0].text) && r.slice(1, 4).every((x) => x.status === 403) && r[4].status === 401, r.map((x) => x.status));
await ravi.call("/api/auth/test", { name: `night ravi ${run}` }); ok("signing in again does not help", (await ravi.call("/api/discover", {})).status === 403);
r = await asha.page("/tonight"); ok("a banned person is gone for others", !(await asha.page("/matches")).text.includes("Ravi") && !r.text.includes("Sleep under a fan") && (await asha.call("/api/chat/messages", { chat })).status === 404);
r = await db.collection("reports").findOne({ _id: report._id }); ok("the report is closed with what was done", r.status === "closed" && r.action === "ban" && r.closedBy, r);
await admin.call("/api/admin/unban", { who: raviId }); ok("a ban can be undone", (await ravi.call("/api/discover", {})).status === 200 && (await asha.call("/api/chat/messages", { chat })).status === 200);

await Promise.all([asha, ravi, sam].map((p) => p.call("/api/me", { confirm: true }, "DELETE")));
ok("deleting an account removes its answers and notifications", (await db.collection("nightAnswers").countDocuments({ userId: { $in: [ashaId, raviId].map((i) => new ObjectId(i)) } })) === 0);
await db.collection("reports").deleteOne({ _id: report._id });
await admin.call("/api/auth/signout", {});
await client.close(); server.close(); server.closeAllConnections();
console.log(failed ? `\n${failed} failed` : "\nNight, notification and admin checks passed");
process.exitCode = failed ? 1 : 0;
