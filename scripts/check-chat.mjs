// Checks chat, block and report against the running app, with its own test accounts, and removes them after.
import { MongoClient, ObjectId } from "mongodb";
const base = process.env.APP_URL || "http://localhost:3200";
let failed = 0;
const ok = (what, pass, got) => { if (!pass) failed++; console.log(`${pass ? "ok  " : "FAIL"} ${what}${pass ? "" : `  got: ${JSON.stringify(got)?.slice(0, 400)}`}`); };
const run = Date.now().toString(36);
const wait = (ms) => new Promise((go) => setTimeout(go, ms));
let n = 0;
const key = () => `key-${run}-${n++}`;

/** A whole person, aged over 80 to stay away from everyone else in the database. */
async function person(name, gender, meet) {
  let cookie = "";
  const call = async (path, body, method = "POST") => {
    const res = await fetch(base + path, { method, redirect: "manual", headers: { cookie, "content-type": "application/json" }, body: body && JSON.stringify(body) });
    for (const c of res.headers.getSetCookie()) if (c.startsWith("kmf_session=")) cookie = c.split(";")[0];
    const text = await res.text();
    let data = {};
    try { data = JSON.parse(text); } catch {}
    return { status: res.status, text, ...data };
  };
  await call("/api/auth/test", { name: `chat ${name} ${run}` });
  await call("/api/me/age", { day: 1, month: 1, year: new Date().getFullYear() - 84, rules: true });
  const { id } = await call("/api/me/face/start", { agree: true });
  await wait(2600);
  await call("/api/me/face", { id });
  await call("/api/me/about", { name, city: "Pune", gender, meet, ageFrom: 82, ageTo: 86 });
  await call("/api/me/interests", { interests: ["chai", "books", "cats", "songs", "trains"] });
  await call("/api/me/answers", { answers: [["song", `Song of ${name}`], ["rain", "Two"], ["good", "Three"]].map(([questionId, text]) => ({ questionId, text })) });
  const find = async (other) => (await call("/api/discover", {})).people?.find((p) => p.name === other);
  /** Opens the live line and collects what arrives. */
  const live = async () => {
    const got = [], stop = new AbortController();
    const res = await fetch(`${base}/api/live`, { headers: { cookie }, signal: stop.signal });
    const line = { got, status: res.status, ended: false, stop: () => stop.abort() };
    (async () => { let buf = ""; for await (const part of res.body.pipeThrough(new TextDecoderStream())) { buf += part; const all = buf.split("\n\n"); buf = all.pop(); for (const e of all) if (e.startsWith("data: ")) got.push(JSON.parse(e.slice(6))); } line.ended = true; })().catch(() => { line.ended = true; });
    return line;
  };
  return { call, find, live, page: async (path) => (await call(path, null, "GET")) };
}
const until = async (fn, ms = 3000) => { for (const end = Date.now() + ms; Date.now() < end; await wait(20)) if (fn()) return true; return false; };

const [asha, ravi, eve] = await Promise.all([person("Asha", "woman", ["man"]), person("Ravi", "man", ["woman"]), person("Eve", "man", ["woman"])]);
const [raviId, ashaId, eveId] = [(await asha.find("Ravi")).id, (await ravi.find("Asha")).id, (await asha.find("Eve")).id];
let r = await fetch(`${base}/api/live`); ok("no live line without signing in", r.status === 401, r.status);
const [a, b, e] = await Promise.all([asha.live(), ravi.live(), eve.live()]);

await asha.call("/api/swipe", { to: raviId, like: true });
const { match } = await ravi.call("/api/swipe", { to: ashaId, like: true });
const chat = match.chat;
ok("a match opens a chat, live for both", chat && (await until(() => a.got.some((x) => x.type === "match") && b.got.some((x) => x.type === "match"))), match);
ok("the new match shows as new", (await asha.page("/matches")).text.includes('class="new"'));

const t0 = Date.now(), k = key();
r = await asha.call("/api/chat/send", { chat, text: "  Hello\u202e Ravi\r\n\n\n\nनमस्ते 👋 ", key: k, about: "song" });
ok("a message is saved, cleaned, with the answer it replies to", r.message?.text === "Hello Ravi\n\nनमस्ते 👋" && r.message.about === "Song of Ravi", r);
const came = await until(() => b.got.some((x) => x.type === "message"));
const got = b.got.find((x) => x.type === "message")?.message;
ok(`the other person gets it live (${Date.now() - t0} ms)`, came && got.mine === false && got.text.startsWith("Hello"), got);
ok("the live message carries no private details", got && !/key|from|email|account/.test(Object.keys(got).join()), got);
r = await asha.call("/api/chat/send", { chat, text: "again", key: k }); ok("the same message sent twice is saved once", r.message?.id === got?.id, r);
await ravi.call("/api/chat/seen", { chat }); ok("an opened chat is no longer new", !(await ravi.page("/matches")).text.includes('class="new"'));

r = await asha.call("/api/chat/send", { chat, text: " \n ", key: key() }); ok("an empty message is refused", r.status === 400, r);
r = await asha.call("/api/chat/send", { chat, text: "a".repeat(1001), key: key() }); ok("a very long message is refused", r.status === 400, r);
r = await asha.call("/api/chat/send", { chat, text: "x", key: { $ne: 1 } }); ok("odd data is refused", r.status === 400, r);

r = await Promise.all([eve.call("/api/chat/messages", { chat }), eve.call("/api/chat/send", { chat, text: "hi", key: key() }), eve.call("/api/chat/seen", { chat }), eve.page(`/chat/${chat}`)]);
ok("a stranger cannot read, write or open the chat", r.slice(0, 3).every((x) => x.status === 404) && !r[3].text.includes("Hello Ravi"), r.map((x) => x.status));
ok("a stranger's live line hears nothing", e.got.length === 0, e.got);

r = []; for (let i = 0; i < 31; i++) r.push((await ravi.call("/api/chat/send", { chat, text: `no ${i}`, key: key() })).status);
ok("too many messages in a minute are slowed down", r.slice(0, 30).every((s) => s === 200) && r[30] === 429, r);
const first = await asha.call("/api/chat/messages", { chat });
ok("messages come back in order", first.messages.length === 31 && first.messages.slice(1).every((m, i) => m.text === `no ${i}`), first.messages?.length);
r = await asha.call("/api/chat/messages", { chat, before: first.messages[5].id }); ok("earlier messages can be fetched", r.messages.length === 5 && r.more === false, r);

const db = (await new MongoClient("mongodb://127.0.0.1:27018").connect());
const reports = db.db("knowmefirst").collection("reports");
r = await asha.call("/api/report", { who: raviId, reason: "nope" }); ok("a report needs a reason", r.status === 400, r);
r = await asha.call("/api/report", { who: raviId, reason: "money", note: "Asked for cash" });
const saved = await reports.findOne({ who: new ObjectId(raviId) });
ok("a report is saved with the last messages", r.status === 200 && saved?.chat.length === 31 && saved.note === "Asked for cash", { r, n: saved?.chat.length });
ok("reporting closes the chat live for both", await until(() => a.got.some((x) => x.type === "gone") && b.got.some((x) => x.type === "gone")));
r = await Promise.all([asha, ravi].flatMap((p) => [p.call("/api/chat/send", { chat, text: "hi", key: key() }), p.call("/api/chat/messages", { chat })]));
ok("after a block neither can write or read", r.every((x) => x.status === 404), r.map((x) => x.status));
ok("after a block neither sees the other", !(await asha.page("/matches")).text.includes("Ravi") && !(await ravi.page("/matches")).text.includes("Asha"));
r = await ravi.call("/api/block/undo", { who: ashaId }); ok("the blocked person cannot undo it", (await ravi.call("/api/chat/messages", { chat })).status === 404, r);
ok("the blocked list shows who you blocked", (await asha.page("/blocked")).text.includes("Ravi") && !(await ravi.page("/blocked")).text.includes("Asha"));
await asha.call("/api/block/undo", { who: raviId }); ok("unblocking opens the chat again", (await asha.call("/api/chat/messages", { chat })).messages?.length === 31);
await asha.call("/api/block", { who: eveId });
ok("a blocked person leaves the swipe cards of both", !(await asha.find("Eve")) && !(await eve.find("Asha")));
r = await eve.call("/api/swipe", { to: ashaId, like: true }); ok("a blocked person's like goes nowhere", r.match === null, r);

await eve.call("/api/auth/signout", {}); ok("signing out ends the live line", await until(() => e.ended));
await eve.call("/api/auth/test", { name: `chat Eve ${run}` });
await ravi.call("/api/me", { confirm: true }, "DELETE");
ok("deleting an account deletes its chats", (await db.db("knowmefirst").collection("messages").countDocuments({ chat: new ObjectId(chat) })) === 0 && (await asha.call("/api/chat/messages", { chat })).status === 404);
await Promise.all([asha, eve].map((p) => p.call("/api/me", { confirm: true }, "DELETE")));
await reports.deleteMany({ _id: saved?._id });
await db.close();
[a, b, e].forEach((x) => x.stop());
console.log(failed ? `\n${failed} failed` : "\nChat checks passed");
process.exitCode = failed ? 1 : 0;
