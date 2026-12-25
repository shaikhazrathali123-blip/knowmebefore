import type { WithId } from "mongodb";
import { currentUser, mayOpen, siteOpen, stepOf, type Step } from "./auth";
import type { User } from "./db";

/** A problem the person can fix. Its message is shown on the screen as it is. */
export class Problem extends Error {
  constructor(message: string, readonly status = 400) { super(message); }
}

type Body = Record<string, unknown>;

/** Blocks other websites and turns errors into clear answers. */
function safely(fn: (req: Request) => Promise<unknown>) {
  return async (req: Request) => {
    try {
      const origin = req.headers.get("origin");
      if (origin && URL.parse(origin)?.host !== req.headers.get("host")) throw new Problem("This request came from another website.", 403);
      return Response.json((await fn(req)) ?? { ok: true });
    } catch (e) {
      if (e instanceof Problem) return Response.json({ error: e.message }, { status: e.status });
      console.error(e);
      return Response.json({ error: "Something went wrong on our side. Please try again." }, { status: 500 });
    }
  };
}

/** Wraps a route that takes JSON. */
export function route(fn: (body: Body) => Promise<unknown>) {
  return safely(async (req) => {
    if (!req.headers.get("content-type")?.startsWith("application/json")) throw new Problem("Send JSON.", 415);
    const text = await req.text();
    if (text.length > 10_000) throw new Problem("That is too long.", 413);
    let body: unknown;
    try { body = JSON.parse(text); } catch { throw new Problem("Send JSON."); }
    if (!body || typeof body !== "object" || Array.isArray(body)) throw new Problem("Send JSON.");
    return fn(body as Body);
  });
}

async function needUser(step: Step) {
  const u = await currentUser();
  if (!u) throw new Problem("Please sign in again.", 401);
  if (u.banned) throw new Problem("This account is closed.", 403);
  if (!mayOpen(u, step)) throw new Problem(stepOf(u) === "/too-young" ? "This app is only for people who are 18 or older." : "Please finish the earlier steps first.", 403);
  return u;
}

async function openUser() {
  const u = await needUser("/discover");
  if (!(await siteOpen())) throw new Problem("We are closed now. Come back on Thursday or Friday.", 423);
  return u;
}

/** For everything that works only on the open days. Safety, dates and the profile use `userRoute` and never close. */
export function openRoute(fn: (user: WithId<User>, body: Body) => Promise<unknown>) {
  return route(async (body) => fn(await openUser(), body));
}

/** For a voice note or photo: the file is the whole body, the rest is in the address. `read` stops at `max` bytes. */
export function fileRoute(max: number, fn: (user: WithId<User>, query: URLSearchParams, read: () => Promise<Buffer>) => Promise<unknown>) {
  return safely(async (req) => {
    if (!/^(audio|image)\//.test(req.headers.get("content-type") ?? "")) throw new Problem("Send a file.", 415);
    return fn(await openUser(), new URL(req.url).searchParams, async () => {
      const parts: Uint8Array[] = [];
      let size = 0;
      const line = req.body?.getReader();
      for (let p = await line?.read(); p && !p.done; p = await line!.read()) {
        size += p.value.length;
        if (size > max) { await line!.cancel(); throw new Problem("That file is too big.", 413); }
        parts.push(p.value);
      }
      return Buffer.concat(parts);
    });
  });
}

/** Same, for a signed-in person who has finished every step before `step`. */
export function userRoute(step: Step, fn: (user: WithId<User>, body: Body) => Promise<unknown>) {
  return route(async (body) => fn(await needUser(step), body));
}

/** The same for a message: single line breaks stay. */
export const cleanLines = (v: unknown) => (typeof v === "string" ? v.split(/\r?\n/).map(clean).join("\n").replace(/\n{3,}/g, "\n\n").trim() : "");

/** Trimmed text with extra spaces and hidden characters removed. */
export const clean = (v: unknown) => (typeof v === "string" ? v.replace(/[\p{Cc}\u200b\u200e\u200f\u202a-\u202e\u2066-\u2069]/gu, " ").replace(/\s+/g, " ").trim() : "");
