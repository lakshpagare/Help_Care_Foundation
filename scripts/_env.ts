import fs from "node:fs";
import mongoose from "mongoose";

/** Load .env.local then .env (without overriding real environment variables). */
export function loadEnv() {
  for (const f of [".env.local", ".env"]) {
    if (fs.existsSync(f)) {
      for (const line of fs.readFileSync(f, "utf8").split(/\r?\n/)) {
        const m = /^\s*([A-Z0-9_]+)\s*=\s*(.*)\s*$/.exec(line);
        if (!m || line.trim().startsWith("#")) continue;
        const v = m[2].replace(/^"(.*)"$/, "$1").replace(/^'(.*)'$/, "$1");
        if (process.env[m[1]] === undefined) process.env[m[1]] = v;
      }
    }
  }
}

export async function connect() {
  loadEnv();
  const uri = process.env.MONGODB_URI;
  if (!uri) {
    console.error("✖ MONGODB_URI is not set. Add it to .env.local first.");
    process.exit(1);
  }
  await mongoose.connect(uri, { serverSelectionTimeoutMS: 10000 });
  console.log("✔ Connected to MongoDB");
}

export async function disconnect() {
  await mongoose.disconnect();
}
