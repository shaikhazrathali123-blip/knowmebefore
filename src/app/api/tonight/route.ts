import { clean, Problem, userRoute } from "@/lib/api";
import { hasContact } from "@/lib/content";
import { nightAnswers } from "@/lib/db";
import { NIGHT_MAX, questionNow } from "@/lib/night";
import { nightOf } from "@/lib/night-time";

/** Works every day of the week. */
export const POST = userRoute("/discover", async (u, body) => {
  const text = clean(body.text);
  if (text.length < 2) throw new Problem("Write your answer first.");
  if (text.length > NIGHT_MAX) throw new Problem(`Your answer can have ${NIGHT_MAX} letters at most.`);
  if (hasContact(text)) throw new Problem("Please leave out phone numbers, emails and links.");
  // A page left open past 9 pm must not put its answer under the new question.
  if (body.night !== nightOf()) throw new Problem("A new question has started. Open this page again to see it.", 409);
  await (await nightAnswers()).updateOne({ night: nightOf(), userId: u._id }, { $set: { text }, $setOnInsert: { question: questionNow(), at: new Date() } }, { upsert: true });
  return { next: "/tonight" };
});
