import { openRoute } from "@/lib/api";
import { markSeen, needChat } from "@/lib/chat";
import { toId } from "@/lib/people";

export const POST = openRoute(async (u, body) => markSeen(u._id, (await needChat(u._id, toId(body.chat))).match._id));
