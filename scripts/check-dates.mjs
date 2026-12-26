// Checks date plans, and that nothing is closed on any day, against the running app, with its own test accounts, and removes them after.
import { MongoClient, ObjectId } from "mongodb";
import { dateDays, DATE_TIMES, isOver, momentOf } from "../src/lib/dates.ts";
const base = process.env.APP_URL || "http://localhost:3200";
let failed = 0;
const ok = (what, pass, got) => { if (!pass) failed++; console.log(`${pass ? "ok  " : "FAIL"} ${what}${pass ? "" : `  got: ${JSON.stringify(got)?.slice(0, 400)}`}`); };
const run = Date.now().toString(36);
const wait = (ms) => new Promise((go) => setTimeout(go, ms));
const at = (s) => Date.parse(`${s}+05:30`);

const days = dateDays(at("2026-12-31T01:00:00"));
ok("a date can be from today to two weeks ahead", days.length === 14 && days[0] === "2026-12-31" && days[1] === "2027-01-01" && days[13] === "2027-01-13" && dateDays(at("2026-12-31T23:59:59"))[0] === "2026-12-31", days);
ok("a date is over the day after it", !isOver("2026-12-31", at("2026-12-31T23:59:59")) && isOver("2026-12-31", at("2027-01-01T00:00:00")));

async function person(name, gender, meet) {
  let cookie = "";
  const call = async (path, body, { method = "POST" } = {}) => {
    const res = await fetch(base + path, { method, redirect: "manual", headers: { cookie, "content-type": "application/json" }, body: body && JSON.stringify(body) });
    for (const c of res.headers.getSetCookie()) if (c.startsWith("kmf_session=")) cookie = c.split(";")[0];
    const text = await res.text(); let d = {}; try { d = JSON.parse(text); } catch {}
    return { status: res.status, to: res.headers.get("location"), text, ...d };
  };
  await call("/api/auth/test", { name: `week ${name} ${run}` });
  await call("/api/me/age", { day: 1, month: 1, year: new Date().getFullYear() - 88, rules: true }); // an age nobody else in the checks has
  const { id } = await call("/api/me/face/start", { agree: true });
  await wait(2600);
  await call("/api/me/face", { id });
  await call("/api/me/about", { name, city: "Pune", gender, meet, ageFrom: 87, ageTo: 89 });
  await call("/api/me/interests", { interests: ["chai", "books", "cats", "songs", "trains"] });
  await call("/api/me/answers", { answers: [["song", "One"], ["rain", "Two"], ["good", "Three"]].map(([questionId, text]) => ({ questionId, text })) });
  return { call, page: (p, o) => call(p, null, { method: "GET", ...o }), find: async (n) => (await call("/api/discover", {})).people.find((p) => p.name === n).id };
}
const [asha, ravi, eve] = await Promise.all([person("Asha", "woman", ["man"]), person("Ravi", "man", ["woman"]), person("Eve", "woman", ["woman"])]);
const raviId = await asha.find("Ravi"), ashaId = await ravi.find("Asha");
await asha.call("/api/swipe", { to: raviId, like: true });
const { chat } = (await ravi.call("/api/swipe", { to: ashaId, like: true })).match;
const state = async (p) => (await p.call("/api/chat/messages", { chat })).state;
const day = dateDays().at(-1), plan = { chat, day, time: "17:00", place: "The big cafe by the station" };
let r;

r = await Promise.all(["/discover", "/tonight", "/matches", `/chat/${chat}`, "/card", "/cards"].map((p) => asha.page(p)));
ok("every page opens", r.every((x) => x.status === 200), r.map((x) => [x.status, x.to]));
r = await asha.page("/closed"); ok("the old closed page leads to swiping", /\/discover/.test(r.to ?? ""), [r.status, r.to]);

r = await Promise.all([{ day: "2026-01-01" }, { day: "x" }, { time: "03:00" }, { place: "a" }, { place: "call 98765 43210" }, { place: "b".repeat(81) }].map((x) => asha.call("/api/date", { ...plan, ...x })));
ok("wrong days, times and places are refused", r.every((x) => x.status === 400), r.map((x) => x.status));
r = await eve.call("/api/date", plan); ok("a stranger cannot suggest a date in this chat", r.status === 404, r);
r = await asha.call("/api/date", plan); const first = r.state?.date; ok("a date can be suggested", first?.mine && !first.agreed && first.place === plan.place, r);
r = await asha.call("/api/date/answer", { chat, id: first.id, yes: true }); ok("nobody can say yes to their own plan", r.status === 400, r);
await asha.call("/api/date", { ...plan, time: "18:00" });
r = await ravi.call("/api/date/answer", { chat, id: first.id, yes: true }); ok("nobody can say yes to a plan that changed meanwhile", r.status === 409, r);
const now = (await state(ravi)).date;
r = await eve.call("/api/date/answer", { chat, id: now.id, yes: false }); ok("a stranger cannot answer it", r.status === 404, r);
r = await ravi.page("/matches"); ok("the list of matches shows the plan", r.text.includes("Suggests"), r.status);
r = await ravi.call("/api/date/answer", { chat, id: now.id, yes: true }); ok("the other person can say yes", r.state?.date?.agreed, r);
r = await asha.call("/api/date", { ...plan, time: "19:00" }); ok("an agreed date is not changed by one person", r.status === 409 && (await state(asha)).date.time === "18:00", r);
r = await asha.call("/api/date/answer", { chat, id: now.id, yes: false }); ok("both can cancel a date", r.status === 200 && !(await state(ravi)).date, r);
r = await Promise.all([asha.call("/api/date", plan), ravi.call("/api/date", { ...plan, time: "20:00" })]); ok("two plans at once leave one", r.every((x) => x.status === 200) && (await state(asha)).date.id === (await state(ravi)).date.id, r.map((x) => x.status));

const client = await new MongoClient("mongodb://127.0.0.1:27018").connect(), db = client.db("knowmefirst"), id = new ObjectId(chat);
await db.collection("matches").updateOne({ _id: id }, { $set: { "date.day": "2026-01-02", "date.agreed": new Date() } });
r = await state(asha); ok("a past date is gone, and a new one can be made", !r.date && (await asha.call("/api/date", plan)).status === 200, r);
r = await asha.call("/api/report", { who: raviId, reason: "abuse", note: `Week ${run}` }); const report = await db.collection("reports").findOne({ note: `Week ${run}` });
ok("reporting keeps the date plan", r.status === 200 && report?.said.some((s) => s.text.includes(plan.place)), r);
r = await ravi.call("/api/date/answer", { chat, id: (await db.collection("matches").findOne({ _id: id })).date.id, yes: true }); ok("after a block the date is closed", r.status === 404, r);
r = await Promise.all([asha, ravi, eve].map((p) => p.call("/api/me", { confirm: true }, { method: "DELETE" }))); ok("an account can be deleted", r.every((x) => x.status === 200), r.map((x) => x.status));
await db.collection("reports").deleteOne({ note: `Week ${run}` });
await client.close();
ok("every time is a real time", DATE_TIMES.length === 25 && DATE_TIMES.every((t) => momentOf("2027-01-02", t) > 0));
console.log(failed ? `\n${failed} failed` : "\nDate checks passed");
process.exitCode = failed ? 1 : 0;
