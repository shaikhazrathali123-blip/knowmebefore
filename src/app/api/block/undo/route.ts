import { Problem, userRoute } from "@/lib/api";
import { blocks } from "@/lib/db";
import { toId } from "@/lib/people";

export const POST = userRoute("/discover", async (u, body) => {
  const who = toId(body.who);
  if (!who) throw new Problem("Please try again.");
  await (await blocks()).deleteOne({ by: u._id, who });
  return { next: "/blocked" };
});
