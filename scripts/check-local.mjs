// The checks make and delete test accounts, so they must never run on a real database.
import { existsSync } from "node:fs";
import { resolve } from "node:path";
const env = resolve(import.meta.dirname, "../.env.local");
if (existsSync(env)) process.loadEnvFile(env);
if (process.env.MONGODB_URI && !/^mongodb:\/\/(127\.0\.0\.1|localhost)[:/]/.test(process.env.MONGODB_URI)) {
  console.error("Stopped: MONGODB_URI in .env.local is a real database. Empty that line and start the app again, then run the checks.");
  process.exit(1);
}
