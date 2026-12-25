import { Problem, userRoute } from "@/lib/api";
import { testLoginOn } from "@/lib/auth";
import { sendNight } from "@/lib/push";

/** Testing on this computer only: sends tonight's question to yourself now. */
export const POST = userRoute("/discover", async (u) => {
  if (!testLoginOn()) throw new Problem("Not found.", 404);
  await sendNight({ userId: u._id });
});
