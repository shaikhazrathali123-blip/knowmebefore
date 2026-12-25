"use client";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";

const words = (ms: number) => {
  const min = Math.max(1, Math.ceil(ms / 60_000)), d = Math.floor(min / 1440), h = Math.floor(min / 60) % 24, m = min % 60;
  const say = (n: number, w: string) => (n ? [`${n} ${w}${n === 1 ? "" : "s"}`] : []);
  return (d ? [...say(d, "day"), ...say(h, "hour")] : [...say(h, "hour"), ...say(m, "minute")]).join(" ");
};

/** Loads the page again at the moment the app opens or closes. */
export function AtChange({ at }: { at?: number }) {
  const router = useRouter();
  useEffect(() => {
    if (!at) return;
    const check = () => { if (Date.now() >= at) router.refresh(); };
    const t = setTimeout(check, Math.max(0, at - Date.now()) + 500);
    document.addEventListener("visibilitychange", check); // a sleeping phone stops timers
    return () => { clearTimeout(t); document.removeEventListener("visibilitychange", check); };
  }, [at, router]);
  return null;
}

/** Time left until the app opens. `now` is the server's clock, so both draw the same words first. */
export function Countdown({ to, now }: { to: number; now: number }) {
  const [at, setAt] = useState(now);
  useEffect(() => { const t = setInterval(() => setAt(Date.now()), 1000); return () => clearInterval(t); }, []);
  return <>{words(to - at)}</>;
}

/** Testing only: looks at the closed days without waiting for them. */
export function DaySwitch({ open }: { open: boolean }) {
  const router = useRouter();
  return <button type="button" className="quiet" onClick={() => { document.cookie = `kmf_day=${open ? "closed" : "open"}; path=/; samesite=lax`; router.refresh(); }}>{open ? "See the closed days (testing only)" : "Open the app now (testing only)"}</button>;
}
