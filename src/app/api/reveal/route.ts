import { fileRoute, Problem } from "@/lib/api";
import { needChat } from "@/lib/chat";
import { PHOTO_MAX, typeOf } from "@/lib/files";
import { toId } from "@/lib/people";
import { madeUpReady, ready } from "@/lib/reveal";
import { revealReady, stateOf } from "@/lib/unlock";

export const POST = fileRoute(PHOTO_MAX, async (u, q, read) => {
  const { match } = await needChat(u._id, toId(q.get("chat")));
  if (!revealReady(match)) throw new Problem("Reveal is not open yet in this chat.", 403);
  const photo = await read();
  if (typeOf(photo) !== "image/jpeg") throw new Problem("Choose a photo.");
  await ready(u._id, match, photo);
  await madeUpReady(u._id, match._id);
  return { state: await stateOf(u._id, match) };
});
