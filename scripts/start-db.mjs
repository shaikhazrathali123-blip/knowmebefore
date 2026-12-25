// Starts a MongoDB for this app on this computer. Data lives in .data/db.
// Does nothing when MONGODB_URI is set (Atlas) or when it is already running.
import { spawn } from "node:child_process";
import { existsSync, mkdirSync, openSync, readdirSync } from "node:fs";
import { createConnection } from "node:net";
import { join, resolve } from "node:path";

const PORT = 27018; // not 27017, so it never mixes with another project's database
const here = resolve(import.meta.dirname, "..");
if (existsSync(join(here, ".env.local"))) process.loadEnvFile(join(here, ".env.local"));

if (process.env.MONGODB_URI) {
  console.log("Using the MongoDB in MONGODB_URI.");
  process.exit(0);
}

const portOpen = () => new Promise((done) => {
  const s = createConnection({ port: PORT, host: "127.0.0.1" });
  s.once("connect", () => { s.end(); done(true); });
  s.once("error", () => done(false));
});

function findMongod() {
  if (process.env.MONGOD_PATH) return process.env.MONGOD_PATH;
  const root = "C:/Program Files/MongoDB/Server";
  if (existsSync(root)) {
    for (const v of readdirSync(root).sort().reverse()) {
      const exe = join(root, v, "bin", "mongod.exe");
      if (existsSync(exe)) return exe;
    }
  }
  return "mongod";
}

if (await portOpen()) {
  console.log(`MongoDB is running on port ${PORT}.`);
  process.exit(0);
}

const dbPath = join(here, ".data", "db");
mkdirSync(dbPath, { recursive: true });
const log = openSync(join(here, ".data", "mongod.log"), "a");
const child = spawn(findMongod(), ["--dbpath", dbPath, "--port", String(PORT), "--bind_ip", "127.0.0.1", "--wiredTigerCacheSizeGB", "0.25"], {
  detached: true, stdio: ["ignore", log, log], windowsHide: true,
});
child.on("error", (e) => {
  console.error("Could not start MongoDB. Install MongoDB Community Server, or set MONGOD_PATH.", e.message);
  process.exit(1);
});
child.unref();

for (let i = 0; i < 60; i++) {
  if (await portOpen()) {
    console.log(`MongoDB started on port ${PORT}.`);
    process.exit(0);
  }
  await new Promise((r) => setTimeout(r, 500));
}
console.error("MongoDB did not start in 30 seconds. See .data/mongod.log");
process.exit(1);
