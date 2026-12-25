import { userRoute } from "@/lib/api";
import { pushes } from "@/lib/db";

export const POST = userRoute("/discover", async (u, body) => {
  const p = typeof body.endpoint === "string" ? await (await pushes()).findOne({ endpoint: body.endpoint, userId: u._id }) : null;
  return { chat: Boolean(p?.chat), night: Boolean(p?.night) };
});
