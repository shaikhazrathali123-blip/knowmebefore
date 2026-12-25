import { Problem, openRoute } from "@/lib/api";
import { swipe, toId } from "@/lib/people";

export const POST = openRoute(async (u, body) => {
  const to = toId(body.to);
  if (!to || typeof body.like !== "boolean") throw new Problem("Please try that swipe again.");
  const match = await swipe(u, to, body.like);
  // They left or changed who they want to meet: the card simply goes.
  return { match: match === "gone" ? null : match };
});
