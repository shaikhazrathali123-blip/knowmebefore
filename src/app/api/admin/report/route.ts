import { adminRoute, ban } from "@/lib/admin";
import { Problem } from "@/lib/api";
import { reports } from "@/lib/db";
import { toId } from "@/lib/people";

export const POST = adminRoute(async (admin, body) => {
  const id = toId(body.id);
  const col = await reports();
  const r = id && (await col.findOne({ _id: id }));
  if (!r || (body.action !== "none" && body.action !== "ban")) throw new Problem("This report is not here any more.");
  const done = { status: "closed" as const, action: body.action as "none" | "ban", closedBy: admin._id, closedAt: new Date() };
  if (body.action === "ban") {
    await ban(r.who, admin._id);
    await col.updateMany({ who: r.who, status: "open" }, { $set: done }); // one ban answers every open report about them
  } else await col.updateOne({ _id: r._id, status: "open" }, { $set: done });
  return { next: "/admin" };
});
