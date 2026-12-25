import { randomInt, randomUUID } from "node:crypto";
import { Problem, userRoute } from "@/lib/api";
import { users } from "@/lib/db";
import type { Move } from "@/lib/liveness";

/** Always a blink and a turn, plus one more, in an order nobody can know before. */
function pickMoves(): Move[] {
  const [turn, other]: Move[] = randomInt(2) ? ["left", "right"] : ["right", "left"];
  const list: Move[] = ["blink", turn, randomInt(2) ? "smile" : other];
  for (let i = list.length - 1; i > 0; i--) { const j = randomInt(i + 1); [list[i], list[j]] = [list[j], list[i]]; }
  return list;
}

export const POST = userRoute("/start/face", async (u, body) => {
  if (u.face) throw new Problem("You have already done the face scan.", 409);
  if (body.agree !== true) throw new Problem("We need your permission to use the camera.");
  const id = randomUUID();
  const moves = pickMoves();
  await (await users()).updateOne({ _id: u._id }, { $set: { faceTry: { id, at: new Date() } } });
  return { id, moves };
});
