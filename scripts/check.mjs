// Checks the sign-up rules against the running app. Start it first with: npm run dev
// Makes its own test accounts and deletes them again.
import { MongoClient } from "mongodb";

const base = process.env.APP_URL || "http://localhost:3200";
let failed = 0;
const ok = (what, pass, got) => { if (!pass) failed++; console.log(`${pass ? "ok  " : "FAIL"} ${what}${pass ? "" : `  got: ${JSON.stringify(got)}`}`); };

function person() {
  let cookie = "";
  return async (path, body, { method = "POST", headers = {} } = {}) => {
    const res = await fetch(base + path, { method, redirect: "manual", headers: { cookie, ...(body ? { "content-type": "application/json" } : {}), ...headers }, body: body && JSON.stringify(body) });
    for (const c of res.headers.getSetCookie()) if (c.startsWith("kmf_session=")) cookie = c.split(";")[0];
    const text = await res.text();
    let data = {};
    try { data = JSON.parse(text); } catch {}
    return { status: res.status, to: res.headers.get("location"), text, ...data };
  };
}
const run = Date.now().toString(36);
const [y, m, d] = new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Kolkata" }).format(new Date()).split("-").map(Number);
const next = new Date(Date.UTC(y - 18, m - 1, d + 1));
const about = { name: "Asha", city: "Pune", gender: "woman", meet: ["man"], ageFrom: 22, ageTo: 32 };
const five = ["trains", "books", "chai", "photos", "songs"];
const three = [{ questionId: "song", text: "Lag Ja Gale" }, { questionId: "rain", text: "Pakode and a book" }, { questionId: "good", text: "Folding maps" }];
let r;

const none = person();
r = await none("/api/me/about", about); ok("signed out: cannot save", r.status === 401, r);
r = await none("/card", null, { method: "GET" }); ok("signed out: card page goes to welcome", r.to === "/", r.to);

const kid = person();
await kid("/api/auth/test", { name: `kid ${run}` });
r = await kid("/api/me/age", { day: next.getUTCDate(), month: next.getUTCMonth() + 1, year: next.getUTCFullYear(), rules: true }); ok("one day under 18 is stopped", r.next === "/too-young", r);
r = await kid("/api/me/age", { day: 1, month: 1, year: 1990, rules: true }); ok("under 18 cannot try another date", r.status === 403, r);
r = await kid("/api/me", { confirm: true }, { method: "DELETE" }); ok("under 18 cannot delete and start again", r.status === 403, r);

const a = person();
r = await a("/api/auth/test", { name: `check ${run}` }); ok("new account starts at age", r.next === "/start/age", r);
r = await a("/api/me/about", about); ok("cannot skip the age check", r.status === 403, r);
r = await a("/api/me/age", { day: 31, month: 2, year: 1998, rules: true }); ok("31 February is refused", r.status === 400, r);
r = await a("/api/me/age", { day: d, month: m, year: y - 18, rules: false }); ok("rules must be agreed", r.status === 400, r);
if (!(m === 2 && d === 29)) { r = await a("/api/me/age", { day: d, month: m, year: y - 18, rules: true }); ok("18 today is allowed", r.next === "/start/face", r); }
r = await a("/api/me/age", { day: 1, month: 1, year: 1990, rules: true }); ok("date of birth cannot be changed", r.status === 409, r);
r = await a("/api/me/about", about); ok("cannot skip the face scan", r.status === 403, r);
r = await a("/card", null, { method: "GET" }); ok("without a scan every page leads back to it", r.to === "/start/face", r.to);
r = await a("/api/me/face", { id: "x" }); ok("a scan that never started is refused", r.status === 400, r);
r = await a("/api/me/face/start", {}); ok("no scan without permission", r.status === 400, r);
let scan = await a("/api/me/face/start", { agree: true }); ok("scan has a blink, a turn and three moves", scan.moves?.length === 3 && new Set(scan.moves).size === 3 && scan.moves.includes("blink") && /left|right/.test(scan.moves.join()), scan);
r = await a("/api/me/face", { id: scan.id }); ok("a scan done in no time is refused", r.status === 400, r);
await new Promise((go) => setTimeout(go, 2600));
r = await a("/api/me/face", { id: "x" }); ok("another scan's id is refused", r.status === 400, r);
r = await a("/api/me/face", { id: scan.id }); ok("a finished scan is saved", r.next === "/start/about", r);
r = await a("/api/me/face", { id: scan.id }); ok("a scan cannot be used twice", r.status === 409, r);
r = await a("/api/me/interests", { interests: five }); ok("cannot skip about", r.status === 403, r);
r = await a("/api/me/about", { ...about, ageFrom: 16 }); ok("cannot look for under 18", r.status === 400, r);
r = await a("/api/me/about", { ...about, meet: [] }); ok("must choose who to meet", r.status === 400, r);
r = await a("/api/me/about", { ...about, name: { $gt: "" } }); ok("odd data in the name is refused", r.status === 400, r);
r = await a("/api/me/about", { ...about, name: "आशा" }); ok("a Hindi name works", r.next === "/start/interests", r);
r = await a("/api/me/answers", { answers: three }); ok("cannot skip interests", r.status === 403, r);
for (const [what, list] of [["four", five.slice(1)], ["repeated", [...five.slice(1), "chai"]], ["unknown", [...five.slice(1), "x"]]]) { r = await a("/api/me/interests", { interests: list }); ok(`${what} interests refused`, r.status === 400, r); }
r = await a("/api/me/interests", { interests: five }); ok("five interests saved", r.next === "/start/questions", r);
for (const bad of ["Call 98765 43210", "asha@mail.com", "www.me.in", "insta @asha_p", "x", "a".repeat(81)]) { r = await a("/api/me/answers", { answers: [{ ...three[0], text: bad }, three[1], three[2]] }); ok(`answer refused: ${bad.slice(0, 20)}`, r.status === 400, r); }
r = await a("/api/me/answers", { answers: three }); ok("three answers open swiping", r.next === "/discover", r);
r = await a("/card", null, { method: "GET" }); ok("card shows name, age and answers", ["आशा, 18", "Lag Ja Gale", "Pakode and a book"].every((t) => r.text.includes(t)), r.status);
ok("card shows the Real person badge", r.text.includes("Real person"), r.status);
ok("card page never shows the date of birth", !r.text.includes(`${y - 18}-`), "found it");
r = await a("/api/me/answers", { answers: [three[0], three[1], { questionId: "food", text: "Misal pav" }] });
r = await a("/card", null, { method: "GET" }); ok("a changed answer replaces the old one", r.text.includes("Misal pav") && !r.text.includes("Folding maps"), r.status);
r = await a("/api/me/about", about, { headers: { origin: "https://evil.example" } }); ok("another website cannot post", r.status === 403, r);
r = await a("/api/auth/google", null, { method: "GET" }); ok("Google sign in answers", [302, 307].includes(r.status), r.status);
r = await a("/api/auth/google/callback?code=x&state=y", null, { method: "GET" }); ok("a made-up Google reply is refused", r.to?.endsWith("/?error=google"), r.to);
r = await a("/api/me", { confirm: true }, { method: "DELETE" }); ok("account can be deleted", r.next === "/", r);
r = await a("/card", null, { method: "GET" }); ok("deleted account is signed out", r.to === "/", r.to);

// The under-18 account cannot delete itself, so it is removed here, from the database on this computer.
const mongo = await new MongoClient("mongodb://127.0.0.1:27018", { serverSelectionTimeoutMS: 3000 }).connect();
const db = mongo.db("knowmefirst");
const left = await db.collection("users").findOneAndDelete({ account: `test:kid ${run}` });
if (left) await db.collection("sessions").deleteMany({ userId: left._id });
await mongo.close();

console.log(failed ? `\n${failed} failed` : "\nAll checks passed");
process.exitCode = failed ? 1 : 0;
