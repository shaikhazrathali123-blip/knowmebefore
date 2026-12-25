import { clean, Problem, userRoute } from "@/lib/api";
import { stepOf } from "@/lib/auth";
import { GENDERS, hasContact } from "@/lib/content";
import { users, type Gender } from "@/lib/db";

const ids = GENDERS.map((g) => g.id) as string[];

export const POST = userRoute("/start/about", async (u, body) => {
  const name = clean(body.name);
  const city = clean(body.city);
  if (!/^[\p{L}\p{M}][\p{L}\p{M} .'’-]{1,19}$/u.test(name)) throw new Problem("Use 2 to 20 letters for your name.");
  if (!/^[\p{L}\p{M}][\p{L}\p{M} .'’-]{1,29}$/u.test(city)) throw new Problem("Please write your city.");
  if (hasContact(name)) throw new Problem("Please use only a first name or nickname.");
  if (!ids.includes(body.gender as string)) throw new Problem("Please choose what describes you.");
  const meet = Array.isArray(body.meet) ? ids.filter((g) => (body.meet as unknown[]).includes(g)) : [];
  if (!meet.length) throw new Problem("Please choose who you want to meet.");
  const [from, to] = [body.ageFrom, body.ageTo] as number[];
  if (![from, to].every(Number.isInteger) || from < 18 || to > 99 || from > to) throw new Problem("Please check the ages you want to meet, from 18 to 99.");
  await (await users()).updateOne({ _id: u._id }, { $set: { name, city, gender: body.gender as Gender, meet: meet as Gender[], ageFrom: from, ageTo: to } });
  return { next: u.doneAt ? "/card" : stepOf({ ...u, name }) };
});
