"use client";
import { useEffect, useRef } from "react";
import type { Live } from "@/lib/live";

/** "open" comes each time the line connects: anything sent while it was down must be fetched. */
type Event = Live | { type: "open" };
const listeners = new Set<(e: Event) => void>();
let line: EventSource | null = null;

function connect() {
  if (line && line.readyState !== EventSource.CLOSED) return;
  line = new EventSource("/api/live");
  const all = (e: Event) => listeners.forEach((l) => l(e));
  line.onopen = () => all({ type: "open" });
  line.onmessage = (e) => all(JSON.parse(e.data));
}

/** Calls `fn` for everything the server sends. The whole app shares one line. */
export function useLive(fn: (e: Event) => void) {
  const now = useRef(fn);
  useEffect(() => { now.current = fn; });
  useEffect(() => {
    const on = (e: Event) => now.current(e);
    // A hidden app hangs up. The server then knows to send notifications instead.
    const wake = () => { if (document.hidden) { line?.close(); line = null; } else connect(); };
    listeners.add(on);
    wake();
    document.addEventListener("visibilitychange", wake);
    addEventListener("online", wake);
    return () => {
      listeners.delete(on);
      document.removeEventListener("visibilitychange", wake);
      removeEventListener("online", wake);
      setTimeout(() => { if (!listeners.size) { line?.close(); line = null; } }, 1000); // the next page usually needs it
    };
  }, []);
}
