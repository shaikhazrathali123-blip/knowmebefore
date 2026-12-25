/** What the server tells an open app. `chat` is the match's id. */
export type Live =
  | { type: "message"; chat: string; message: Message }
  | { type: "match" | "gone" | "reveal" | "date"; chat: string };
export type Message = { id: string; mine: boolean; text: string; about?: string; voice?: { file: string; seconds: number }; at: string; key?: string };

type Listener = { send: (event: Live) => void; close: () => void };
// Kept on globalThis because each route can get its own copy of this file. It works for ONE server:
// with more than one, these events must go through something they share, such as Redis.
const all: Map<string, Set<Listener>> = ((globalThis as unknown as { _live?: Map<string, Set<Listener>> })._live ??= new Map());
const MOST = 10; // open tabs per person

export function listen(user: string, l: Listener) {
  const mine = all.get(user) ?? new Set();
  all.set(user, mine);
  mine.add(l);
  if (mine.size > MOST) mine.values().next().value!.close();
  return () => { mine.delete(l); if (!mine.size && all.get(user) === mine) all.delete(user); };
}

export const tell = (user: unknown, event: Live) => all.get(String(user))?.forEach((l) => l.send(event));
/** True when they have the app open in front of them: a hidden app hangs up. */
export const here = (user: unknown) => all.has(String(user));
/** Ends a person's live lines, for example when they sign out. A browser still signed in connects again by itself. */
export const hangUp = (user: unknown) => [...(all.get(String(user)) ?? [])].forEach((l) => l.close());
