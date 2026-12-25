import { currentUser, mayOpen } from "@/lib/auth";
import { listen } from "@/lib/live";

/** A line that stays open, so new messages arrive without asking again and again. */
export async function GET(req: Request) {
  const u = await currentUser();
  if (!u || u.banned || !mayOpen(u, "/discover")) return new Response(null, { status: 401 });
  const text = new TextEncoder();
  let stop = () => {};
  const body = new ReadableStream({
    start(line) {
      const write = (s: string) => { try { line.enqueue(text.encode(s)); } catch { stop(); } };
      const beat = setInterval(() => write(":\n\n"), 25_000); // keeps phones and proxies from closing a quiet line
      const end = setTimeout(() => stop(), 3600_000); // the browser connects again, and the sign-in is checked again
      const leave = listen(String(u._id), { send: (e) => write(`data: ${JSON.stringify(e)}\n\n`), close: () => stop() });
      stop = () => { stop = () => {}; clearInterval(beat); clearTimeout(end); leave(); try { line.close(); } catch { /* already closed */ } };
      req.signal.addEventListener("abort", () => stop());
      write("retry: 2000\n\n");
    },
    cancel() { stop(); },
  });
  return new Response(body, { headers: { "Content-Type": "text/event-stream", "Cache-Control": "no-cache, no-transform", "X-Accel-Buffering": "no" } });
}
