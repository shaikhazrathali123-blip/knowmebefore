import { clean, Problem, route } from "@/lib/api";
import { signIn, stepOf, testLoginOn } from "@/lib/auth";

export const POST = route(async (body) => {
  if (!testLoginOn()) throw new Problem("Not found.", 404);
  const name = clean(body.name).toLowerCase();
  if (!/^[a-z0-9 -]{2,30}$/.test(name)) throw new Problem("Use 2 to 30 letters or numbers for the test name.");
  return { next: stepOf(await signIn(`test:${name}`)) };
});
