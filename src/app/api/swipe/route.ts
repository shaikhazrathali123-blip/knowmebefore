import { clean, Problem, userRoute } from "@/lib/api";
import { madeUpReply } from "@/lib/chat";
import { hasContact, NOTE_MAX } from "@/lib/content";
import { swipe, toId } from "@/lib/people";

export const POST = userRoute("/discover", async (u, body) => {
  const to = toId(body.to);
  if (!to || typeof body.like !== "boolean") throw new Problem("Please try that swipe again.");
  const note = body.like ? clean(body.note) : "";
  if (note.length > NOTE_MAX) throw new Problem(`Your line can have ${NOTE_MAX} letters at most.`);
  if (hasContact(note)) throw new Problem("Please leave out phone numbers, emails and links.");
  const match = await swipe(u, to, body.like, note);
  if (note && match && match !== "gone") await madeUpReply(u._id, toId(match.chat)!);
  // They left or changed who they want to meet: the card simply goes.
  return { match: match === "gone" ? null : match };
});
