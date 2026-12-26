// Checks the 9 pm timer with a pretend clock. It uses its own database (kmf_tick_test) and removes it after.
import { registerHooks, stripTypeScriptTypes } from "node:module";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { createServer } from "node:http";
import { createECDH, randomBytes } from "node:crypto";
import { pathToFileURL } from "node:url";
import { resolve } from "node:path";
const root = resolve(import.meta.dirname, "..").replaceAll("\\", "/"), src = pathToFileURL(root + "/src/").href;
registerHooks({ resolve(s, c, next) {
  if (s === "next/headers" || s === "next/navigation") return { url: "data:text/javascript,export const cookies=()=>{},redirect=()=>{},notFound=()=>{}", shortCircuit: true };
  if (s.startsWith("@/")) return next(src + s.slice(2) + ".ts", c);
  if (s.startsWith("./") && c.parentURL?.startsWith(src) && !/\.\w+$/.test(s)) return next(s + ".ts", c);
  return next(s, c);
}, load(url, c, next) {
  if (!url.startsWith(src)) return next(url, c);
  const code = readFileSync(fileURLToPath(url), "utf8").replace('client.db("knowmefirst")', 'client.db("kmf_tick_test")');
  return { format: "module", shortCircuit: true, source: stripTypeScriptTypes(code, { mode: "transform" }) };
} });
process.env.NODE_ENV = "development";
process.env.MONGODB_URI = "mongodb://127.0.0.1:27018";
const real = Date.now; let now = Date.parse("2026-12-31T20:59:00+05:30"); Date.now = () => now;
const { nightTick } = await import(src + "lib/push.ts");
const db = await import(src + "lib/db.ts");
const col = await db.pushes(); 
if (col.dbName !== "kmf_tick_test") { console.log("STOP: wrong database", col.dbName); process.exit(1); }
const { ObjectId } = await import(pathToFileURL(root + "/node_modules/mongodb/lib/index.js").href);
let got = []; const srv = createServer((q, r) => { q.resume(); q.on("end", () => { got.push(q.url.slice(1)); r.writeHead(201).end(); }); }); await new Promise((g) => srv.listen(0, "127.0.0.1", g));
const ids = {};
for (const [who, night] of [["wants", true], ["answered", true], ["chatonly", false]]) {
  const dh = createECDH("prime256v1"); dh.generateKeys(); ids[who] = new ObjectId();
  await (await db.sessions()).insertOne({ tokenHash: who, userId: ids[who], expiresAt: new Date(real() + 9e9) });
  await col.insertOne({ userId: ids[who], session: who, endpoint: `http://127.0.0.1:${srv.address().port}/${who}`, keys: { p256dh: dh.getPublicKey("base64url"), auth: randomBytes(16).toString("base64url") }, chat: true, night, at: new Date() });
}
let failed = 0;
const say = (w, p) => { if (!p) failed++; console.log(`${p ? "ok  " : "FAIL"} ${w}${p ? "" : `  got: ${got}`}`); };
await (await db.nightAnswers()).insertOne({ night: "2026-12-31", userId: ids.answered, text: "x", at: new Date() });
await nightTick(); say("nothing goes out at 20:59", got.length === 0);
now = Date.parse("2026-12-31T21:00:10+05:30");
await Promise.all(Array.from({ length: 6 }, nightTick)); say("at 21:00 six servers together send it once, only to people who want it and have not answered", got.join() === "wants");
await nightTick(); say("it is not sent twice in one night", got.length === 1);
now += 864e5; await nightTick(); say("it is sent again the next night", got.length === 3 && !got.includes("chatonly"));
now += 864e5; await nightTick(); say("it is sent on Saturday too, because the question comes every day", got.length === 5 && !got.includes("chatonly"));
now = Date.parse("2027-01-07T23:59:00+05:30"); await nightTick(); say("a server started late does not send it late", got.length === 5);
const { MongoClient } = await import(pathToFileURL(root + "/node_modules/mongodb/lib/index.js").href);
const client = await new MongoClient(process.env.MONGODB_URI).connect();
await client.db("kmf_tick_test").dropDatabase();
console.log(failed ? `\n${failed} failed` : "\nTimer checks passed");
process.exit(failed ? 1 : 0);
