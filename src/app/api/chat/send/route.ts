import { cleanLines, Problem, userRoute } from "@/lib/api";
import { goodKey, madeUpReply, sendMessage, TEXT_MAX } from "@/lib/chat";
import { toId } from "@/lib/people";

export const POST = userRoute("/discover", async (u, body) => {
  const text = cleanLines(body.text);
  if (!text) throw new Problem("Write something first.");
  if (text.length > TEXT_MAX) throw new Problem(`A message can have ${TEXT_MAX} letters at most.`);
  const chat = toId(body.chat);
  const message = await sendMessage(u._id, chat, { text, key: goodKey(body.key), questionId: typeof body.about === "string" ? body.about : undefined });
  await madeUpReply(u._id, chat!);
  return { message };
});
