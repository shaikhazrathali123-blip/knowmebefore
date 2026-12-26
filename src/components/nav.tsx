import type { WithId } from "mongodb";
import { unreadOf } from "@/lib/chat";
import type { User } from "@/lib/db";
import { myNight } from "@/lib/night";
import { Tabs } from "./tabs";

/** The bar at the bottom, with what is new for this person. */
export async function Nav({ user }: { user: WithId<User> }) {
  const [unread, night] = await Promise.all([unreadOf(user), myNight(user._id)]);
  return <Tabs unread={unread} ask={!night} />;
}
