import { userRoute } from "@/lib/api";
import { deckFor, toId } from "@/lib/people";

export const POST = userRoute("/discover", async (u, body) => {
  const have = (Array.isArray(body.have) ? body.have.slice(0, 50) : []).flatMap((i) => toId(i) ?? []);
  return { people: await deckFor(u, have) };
});
