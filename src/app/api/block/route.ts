import { userRoute } from "@/lib/api";
import { block } from "@/lib/chat";
import { needPerson } from "@/lib/people";

export const POST = userRoute("/discover", async (u, body) => block(u._id, await needPerson(u._id, body.who)));
