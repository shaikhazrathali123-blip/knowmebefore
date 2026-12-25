import type { ObjectId } from "mongodb";
import { answers } from "./db";

/** A person's answers, in the order they chose. */
export async function answersOf(userId: ObjectId) {
  const found = await (await answers()).find({ userId }).sort({ order: 1 }).toArray();
  return found.map(({ questionId, text }) => ({ questionId, text }));
}
