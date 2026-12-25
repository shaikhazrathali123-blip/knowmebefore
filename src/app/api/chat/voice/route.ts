import { fileRoute, Problem } from "@/lib/api";
import { goodKey, madeUpReply, needChat, sendMessage } from "@/lib/chat";
import { VOICE_SECONDS } from "@/lib/content";
import { typeOf, VOICE_MAX } from "@/lib/files";
import { toId } from "@/lib/people";
import { voiceReady } from "@/lib/unlock";

export const POST = fileRoute(VOICE_MAX, async (u, q, read) => {
  const { match } = await needChat(u._id, toId(q.get("chat")));
  if (!(await voiceReady(match))) throw new Problem("Voice notes are not open yet in this chat.", 403);
  const seconds = Number(q.get("seconds"));
  if (!Number.isInteger(seconds) || seconds < 1 || seconds > VOICE_SECONDS) throw new Problem("That voice note is too short or too long.");
  const key = goodKey(q.get("key"));
  const data = await read();
  const type = typeOf(data);
  if (!type?.startsWith("audio/")) throw new Problem("That is not a voice note.");
  const message = await sendMessage(u._id, match._id, { key, text: "", voice: { data, type, seconds } });
  await madeUpReply(u._id, match._id);
  return { message };
});
