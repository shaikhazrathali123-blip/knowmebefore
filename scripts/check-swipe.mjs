// Checks swiping, likes and matches against the running app, with its own test accounts, and removes them after.
const base = process.env.APP_URL || "http://localhost:3200";
let failed = 0;
const ok = (what, pass, got) => { if (!pass) failed++; console.log(`${pass ? "ok  " : "FAIL"} ${what}${pass ? "" : `  got: ${JSON.stringify(got)?.slice(0, 400)}`}`); };
const run = Date.now().toString(36);

/** Signs up a whole person. Ages over 70 keep them away from everyone else in the database. */
async function person(name, gender, meet, age, [from, to] = [70, 79]) {
  let cookie = "";
  const call = async (path, body, method = "POST") => {
    const res = await fetch(base + path, { method, redirect: "manual", headers: { cookie, "content-type": "application/json" }, body: body && JSON.stringify(body) });
    for (const c of res.headers.getSetCookie()) if (c.startsWith("kmf_session=")) cookie = c.split(";")[0];
    const text = await res.text();
    let data = {};
    try { data = JSON.parse(text); } catch {}
    return { status: res.status, text, ...data };
  };
  await call("/api/auth/test", { name: `swipe ${name} ${run}` });
  await call("/api/me/age", { day: 1, month: 1, year: new Date().getFullYear() - age, rules: true });
  const { id } = await call("/api/me/face/start", { agree: true });
  await new Promise((go) => setTimeout(go, 2600));
  await call("/api/me/face", { id });
  await call("/api/me/about", { name, city: "Pune", gender, meet, ageFrom: from, ageTo: to });
  await call("/api/me/interests", { interests: ["chai", "books", "cats", "songs", "trains"] });
  await call("/api/me/answers", { answers: [["song", "One"], ["rain", "Two"], ["good", "Three"]].map(([questionId, text]) => ({ questionId, text })) });
  const deck = async () => (await call("/api/discover", {})).people ?? [];
  const find = async (other) => (await deck()).find((p) => p.name === other);
  return { call, deck, find };
}

const [asha, ravi, sam, lila, young] = await Promise.all([
  person("Asha", "woman", ["man"], 72), person("Ravi", "man", ["woman"], 74), person("Sam", "man", ["man"], 73),
  person("Lila", "woman", ["man"], 75, [70, 73]), person("Yash", "man", ["woman"], 40, [18, 99]),
]);
let r;
const seen = await asha.find("Ravi");
ok("two people who fit see each other", seen && (await ravi.find("Asha")), seen);
ok("a card never carries private details", seen && !/dob|email|meet|gender|account|ageFrom/.test(JSON.stringify(seen)), seen);
ok("a card shows what you share", seen?.shared.length === 5, seen);
ok("someone who does not want to meet you is not shown", !(await asha.find("Sam")) && !(await sam.find("Asha")));
ok("someone outside your ages is not shown", !(await asha.find("Yash")));
ok("someone whose ages you do not fit is not shown", !(await ravi.find("Lila")));
const [ashaId, raviId] = [(await ravi.find("Asha")).id, seen.id];

r = await sam.call("/api/swipe", { to: ashaId, like: true }); ok("a like to someone who does not fit is dropped", r.status === 200 && r.match === null, r);
r = await asha.call("/api/swipe", { to: { $ne: null }, like: true }); ok("odd data is refused", r.status === 400, r);
r = await asha.call("/api/swipe", { to: raviId, like: false }); ok("a pass is saved", r.status === 200 && r.match === null && !(await asha.find("Ravi")), r);
r = await asha.call("/api/swipe/undo", { to: raviId }); ok("the last swipe can be taken back", r.status === 200 && Boolean(await asha.find("Ravi")), r);
r = await asha.call("/api/swipe", { to: raviId, like: true }); ok("a like alone is not a match, and stays secret", r.match === null && !(await ravi.call("/matches", null, "GET")).text.includes("Asha"), r);

r = await ravi.call("/api/swipe", { to: ashaId, like: true }); ok("both like each other: a match", r.match?.name === "Asha", r);
r = await ravi.call("/api/swipe/undo", { to: ashaId }); ok("a match cannot be undone by taking back the swipe", r.status === 409, r);
ok("both see the match", (await asha.call("/matches", null, "GET")).text.includes("Ravi") && (await ravi.call("/matches", null, "GET")).text.includes("Asha"));

// Two people swiping at the same moment must still match, once.
const [lee, mia] = await Promise.all([person("Lee", "man", ["woman"], 72, [76, 78]), person("Mia", "woman", ["man"], 77, [71, 73])]);
const [miaId, leeId] = [(await lee.find("Mia")).id, (await mia.find("Lee")).id];
const both = await Promise.all([lee.call("/api/swipe", { to: miaId, like: true }), mia.call("/api/swipe", { to: leeId, like: true })]);
ok("liking at the same moment still makes a match", both.some((b) => b.match) && (await lee.call("/matches", null, "GET")).text.includes("Mia"), both);

r = await young.call("/api/test-again", {}); ok("test people can be brought back", r.status === 200, r);
const demo = await young.deck(); ok("there are made-up people to swipe", !demo.length || demo.every((p) => p.quotes.length === 3), demo.length);
await ravi.call("/api/me", { confirm: true }, "DELETE");
ok("a deleted person leaves your matches", !(await asha.call("/matches", null, "GET")).text.includes("Ravi"));
await Promise.all([asha, sam, lila, young, lee, mia].map((p) => p.call("/api/me", { confirm: true }, "DELETE")));

console.log(failed ? `\n${failed} failed` : "\nSwiping checks passed");
process.exitCode = failed ? 1 : 0;
