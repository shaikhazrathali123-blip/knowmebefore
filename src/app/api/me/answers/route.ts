import { clean, Problem, userRoute } from "@/lib/api";
import { ANSWER_MAX, ANSWERS, hasContact, questionById } from "@/lib/content";
import { answers, users } from "@/lib/db";

export const POST = userRoute("/start/questions", async (u, body) => {
  const list = (Array.isArray(body.answers) ? body.answers : []).map((a) => ({ questionId: String(a?.questionId), text: clean(a?.text) }));
  if (list.length !== ANSWERS || new Set(list.map((a) => a.questionId)).size !== ANSWERS || !list.every((a) => questionById.has(a.questionId)))
    throw new Problem(`Please answer ${ANSWERS} questions.`);
  for (const a of list) {
    const q = questionById.get(a.questionId)!.text;
    if (a.text.length < 2) throw new Problem(`Please write an answer to "${q}"`);
    if (a.text.length > ANSWER_MAX) throw new Problem(`Your answer to "${q}" is too long.`);
    if (hasContact(a.text)) throw new Problem(`Please leave phone numbers, emails and links out of "${q}"`);
  }
  const col = await answers();
  const at = new Date();
  await col.bulkWrite([
    ...list.map((a, order) => ({ updateOne: { filter: { userId: u._id, questionId: a.questionId }, update: { $set: { text: a.text, order, at } }, upsert: true } })),
    { deleteMany: { filter: { userId: u._id, questionId: { $nin: list.map((a) => a.questionId) } } } },
  ]);
  if (!u.doneAt) await (await users()).updateOne({ _id: u._id }, { $set: { doneAt: at } });
  return { next: u.doneAt ? "/card" : "/discover" };
});
