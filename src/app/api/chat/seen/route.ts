import { userRoute } from "@/lib/api";
import { markSeen, needChat } from "@/lib/chat";
import { toId } from "@/lib/people";

export const POST = userRoute("/discover", async (u, body) => markSeen(u._id, (await needChat(u._id, toId(body.chat))).match._id));
