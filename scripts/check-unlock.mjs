// Checks voice notes and Reveal against the running app, with its own test accounts, and removes them after.
import { MongoClient, ObjectId } from "mongodb";
const base = process.env.APP_URL || "http://localhost:3200";
let failed = 0;
const ok = (what, pass, got) => { if (!pass) failed++; console.log(`${pass ? "ok  " : "FAIL"} ${what}${pass ? "" : `  got: ${JSON.stringify(got)?.slice(0, 400)}`}`); };
const run = Date.now().toString(36);
const wait = (ms) => new Promise((go) => setTimeout(go, ms));
let n = 0;
const key = () => `unl-${run}-${n++}`;

/** A whole person, aged 91 to stay away from everyone else in the database. */
async function person(name, gender, meet) {
  let cookie = "";
  const raw = (path, init = {}) => fetch(base + path, { redirect: "manual", ...init, headers: { cookie, ...init.headers } });
  const read = async (res) => { for (const c of res.headers.getSetCookie()) if (c.startsWith("kmf_session=")) cookie = c.split(";")[0]; const text = await res.text(); let d = {}; try { d = JSON.parse(text); } catch {} return { status: res.status, ...d }; };
  const call = async (path, body, method = "POST") => read(await raw(path, { method, headers: { "content-type": "application/json" }, body: JSON.stringify(body) }));
  const send = async (path, type, body) => read(await raw(path, { method: "POST", headers: { "content-type": type }, body }));
  await call("/api/auth/test", { name: `unlock ${name} ${run}` });
  await call("/api/me/age", { day: 1, month: 1, year: new Date().getFullYear() - 91, rules: true });
  const { id } = await call("/api/me/face/start", { agree: true });
  await wait(2600);
  await call("/api/me/face", { id });
  await call("/api/me/about", { name, city: "Pune", gender, meet, ageFrom: 90, ageTo: 92 });
  await call("/api/me/interests", { interests: ["chai", "books", "cats", "songs", "trains"] });
  await call("/api/me/answers", { answers: [["song", "One"], ["rain", "Two"], ["good", "Three"]].map(([questionId, text]) => ({ questionId, text })) });
  const heard = [], stop = new AbortController();
  const listen = async () => { const res = await raw("/api/live", { signal: stop.signal }); (async () => { let b = ""; for await (const p of res.body.pipeThrough(new TextDecoderStream())) { b += p; const all = b.split("\n\n"); b = all.pop(); for (const e of all) if (e.startsWith("data: ")) heard.push(JSON.parse(e.slice(6))); } })().catch(() => {}); };
  return { call, send, raw, heard, listen, stop, find: async (o) => (await call("/api/discover", {})).people?.find((p) => p.name === o), state: async (chat) => (await call("/api/chat/messages", { chat })).state, file: async (id, headers) => raw(`/api/file/${id}`, { headers }) };
}
const until = async (fn, ms = 3000) => { for (const end = Date.now() + ms; Date.now() < end; await wait(20)) if (fn()) return true; return false; };
const jpg = (n) => new Uint8Array([0xff, 0xd8, 0xff, 0xe0, ...Array(200).fill(n), 0xff, 0xd9]);
const webm = new Uint8Array([0x1a, 0x45, 0xdf, 0xa3, ...Array(500).fill(7)]);

const [asha, ravi, eve] = await Promise.all([person("Asha", "woman", ["man"]), person("Ravi", "man", ["woman"]), person("Eve", "man", ["woman"])]);
const [raviId, ashaId] = [(await asha.find("Ravi")).id, (await ravi.find("Asha")).id];
await asha.call("/api/swipe", { to: raviId, like: true });
const chat = (await ravi.call("/api/swipe", { to: ashaId, like: true })).match.chat;
await Promise.all([asha.listen(), ravi.listen(), eve.listen()]);
const client = await new MongoClient("mongodb://127.0.0.1:27018").connect(), db = client.db("knowmefirst");
const id = new ObjectId(chat);
const voice = (p, seconds = 5, body = webm, k = key()) => p.send(`/api/chat/voice?chat=${chat}&key=${k}&seconds=${seconds}`, "audio/webm", body);
const photo = (p, b) => p.send(`/api/reveal?chat=${chat}`, "image/jpeg", b);

let r = await voice(asha); ok("voice is locked at first", r.status === 403, r);
r = await photo(asha, jpg(1)); ok("Reveal is locked at first", r.status === 403, r);
const talk = async (p, count) => { for (let i = 0; i < count; i++) await p.call("/api/chat/send", { chat, text: `m ${i}`, key: key() }); };
await Promise.all([talk(asha, 20), talk(ravi, 19)]);
r = await voice(asha); ok("voice stays locked at 20 and 19 messages", r.status === 403, r);
await talk(ravi, 1);
r = await asha.state(chat); ok("voice opens when both have sent 20", r.voice.open && r.voice.mine === 20 && r.voice.theirs === 20 && !r.reveal.can && r.reveal.days === 1, r);

const k = key();
r = await voice(asha, 5, webm, k); ok("a voice note is saved", r.message?.voice?.seconds === 5, r);
const note = r.message?.voice?.file;
r = await voice(asha, 5, webm, k); ok("sent twice, saved once", r.message?.voice?.file === note && (await db.collection("files").countDocuments({ chat: id })) === 1, r);
ok("the other person gets it live", await until(() => ravi.heard.some((e) => e.message?.voice?.file === note)));
r = await ravi.file(note); ok("the other person can play it", r.status === 200 && r.headers.get("content-type") === "audio/webm" && r.headers.get("cache-control").includes("no-store") && (await r.arrayBuffer()).byteLength === webm.length, r.status);
r = await ravi.file(note, { range: "bytes=0-1" }); ok("an iPhone can ask for a piece", r.status === 206 && r.headers.get("content-range") === `bytes 0-1/${webm.length}` && (await r.arrayBuffer()).byteLength === 2, r.status);
ok("a stranger cannot play it", (await eve.file(note)).status === 404 && (await fetch(`${base}/api/file/${note}`)).status === 404);
r = await Promise.all([voice(asha, 61), voice(asha, 0), voice(asha, 5, new TextEncoder().encode("<script>alert(1)</script>")), voice(asha, 5, new Uint8Array(1_000_001)), voice(eve)]);
ok("bad, fake, huge and strangers' voice notes are refused", r.map((x) => x.status).join() === "400,400,400,413,404", r);

const days = (list) => db.collection("matches").updateOne({ _id: id }, { $set: { [`days.${ashaId}`]: list[0], [`days.${raviId}`]: list[1] } });
await days([["2026-01-01", "2026-01-02", "2026-01-03"], ["2026-01-03", "2026-01-04", "2026-01-05"]]);
r = await asha.state(chat); ok("only days when both wrote count", r.reveal.days === 1 && !r.reveal.can, r);
await db.collection("messages").updateMany({ chat: id }, { $set: { at: new Date(0) } }); // so the speed limit does not stop this test
await talk(asha, 1); await talk(ravi, 1);
r = await asha.state(chat); ok("Reveal opens on the second shared day", r.reveal.can && !r.reveal.ready, r);

r = await photo(asha, webm); ok("only a photo is accepted", r.status === 400, r);
r = await photo(asha, new Uint8Array(1_500_001)); ok("a huge photo is refused", r.status === 413, r);
const quiet = ravi.heard.length;
r = await photo(asha, jpg(1)); const pic = r.state?.reveal?.mine;
ok("one person is ready", r.status === 200 && r.state.reveal.ready && !r.state.reveal.theirs, r);
await wait(400);
r = await ravi.call("/api/chat/messages", { chat });
ok("the other person learns nothing", ravi.heard.length === quiet && !JSON.stringify(r).includes(pic) && r.state.reveal.ready === false && !r.state.reveal.theirs && (await ravi.file(pic)).status === 404, r.state);
ok("you can see your own photo", (await asha.file(pic)).status === 200);
r = await photo(asha, jpg(2)); ok("a second photo needs a take back first", r.status === 409, r);
r = await asha.call("/api/reveal/undo", { chat }); await wait(300);
ok("taking it back deletes it, silently", !r.state.reveal.ready && (await asha.file(pic)).status === 404 && ravi.heard.length === quiet && (await db.collection("files").countDocuments({ chat: id, kind: "photo" })) === 0, r);

r = await Promise.all([photo(asha, jpg(3)), photo(ravi, jpg(4))]);
ok("both at the same moment opens both", r.every((x) => x.status === 200) && (await until(() => [asha, ravi].every((p) => p.heard.some((e) => e.type === "reveal")))), r);
const [sa, sr] = [(await asha.state(chat)).reveal, (await ravi.state(chat)).reveal];
ok("each sees the other's photo", sa.theirs === sr.mine && sr.theirs === sa.mine && (await asha.file(sa.theirs)).status === 200 && (await ravi.file(sr.theirs)).status === 200, { sa, sr });
ok("a stranger sees no photo", (await eve.file(sa.mine)).status === 404 && !eve.heard.length);

await asha.call("/api/reveal/undo", { chat });
ok("removing yours closes both", (await asha.file(sa.theirs)).status === 404 && (await ravi.file(sr.theirs)).status === 404);
await photo(asha, jpg(5));
const last = (await asha.state(chat)).reveal;
r = await asha.call("/api/report", { who: raviId, reason: "abuse" });
const report = await db.collection("reports").findOne({ by: new ObjectId(ashaId) });
ok("a report keeps the photo and voice notes", String(report?.photo) === last.theirs && report.chat.some((m) => String(m.voice) === note), report && { photo: report.photo });
ok("after a block no file opens", (await asha.file(last.theirs)).status === 404 && (await ravi.file(note)).status === 404 && (await ravi.file(last.mine)).status === 404);
await ravi.call("/api/me", { confirm: true }, "DELETE");
const left = await db.collection("files").find({ chat: id }).project({ kept: 1, kind: 1 }).toArray();
ok("deleting the account removes the rest, not the proof", left.length === 2 && left.every((f) => f.kept), left);

await Promise.all([asha, eve].map((p) => p.call("/api/me", { confirm: true }, "DELETE")));
await db.collection("files").deleteMany({ chat: id });
await db.collection("reports").deleteMany({ _id: report?._id });
[asha, ravi, eve].forEach((p) => p.stop.abort());
await client.close();
console.log(failed ? `\n${failed} failed` : "\nVoice and Reveal checks passed");
process.exitCode = failed ? 1 : 0;
