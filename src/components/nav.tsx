import type { WithId } from "mongodb";
import { unreadOf } from "@/lib/chat";
import type { User } from "@/lib/db";
import { myNight } from "@/lib/night";
import { siteOpen, testLoginOn } from "@/lib/auth";
import { closesAt, nextOpening } from "@/lib/week";
import { Tabs } from "./tabs";
import { AtChange } from "./week";

/** The bar at the bottom, with what is new for this person. */
export async function Nav({ user }: { user: WithId<User> }) {
  const [unread, night, open] = await Promise.all([unreadOf(user), myNight(user._id), siteOpen()]);
  return <><Tabs unread={unread} ask={!night} open={open} /><AtChange at={testLoginOn() ? undefined : open ? closesAt() : nextOpening()} /></>;
}
