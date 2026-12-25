import { adminRoute } from "@/lib/admin";
import { Problem } from "@/lib/api";
import { users } from "@/lib/db";
import { toId } from "@/lib/people";

export const POST = adminRoute(async (_, body) => {
  const who = toId(body.who);
  if (!who) throw new Problem("Please try again.");
  await (await users()).updateOne({ _id: who }, { $unset: { banned: "" } });
  return { next: "/admin" };
});
