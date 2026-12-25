/** Runs once when the server starts: keeps an eye on the clock for the 9 pm question. */
export async function register() {
  if (process.env.NEXT_RUNTIME !== "nodejs") return;
  const { nightTick } = await import("./lib/push");
  const g = globalThis as unknown as { _night?: NodeJS.Timeout };
  clearInterval(g._night);
  g._night = setInterval(() => nightTick().catch((e) => console.error("The nightly question was not sent:", e.message)), 30_000);
}
