"use client";
import { IconCalendarHeart, IconCards, IconHeart, IconMessageCircleQuestion, IconUser } from "@tabler/icons-react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useLive } from "./live";

const TABS = [{ href: "/discover", label: "Swipe", Icon: IconCards }, { href: "/tonight", label: "Question", Icon: IconMessageCircleQuestion }, { href: "/matches", label: "Matches", Icon: IconHeart }, { href: "/card", label: "Me", Icon: IconUser }];

const CLOSED = [{ href: "/closed", label: "Dates", Icon: IconCalendarHeart }, TABS[1], TABS[3]];

export function Tabs({ unread, ask, open }: { unread: number; ask: boolean; open: boolean }) {
  const path = usePathname();
  const router = useRouter();
  useLive(() => router.refresh()); // a new message or match: the page and the number are fetched again
  return <nav className="tabs" aria-label="Main">{(open ? TABS : CLOSED).map(({ href, label, Icon }) => <Link key={href} href={href} aria-current={path === href ? "page" : undefined}><Icon size={26} stroke={path === href ? 2.4 : 1.8} aria-hidden="true" />{label}{href === "/matches" && unread > 0 && <b>{unread > 9 ? "9+" : unread}<span className="sr-only"> new</span></b>}{href === "/tonight" && ask && <i><span className="sr-only">Not answered yet</span></i>}</Link>)}</nav>;
}
