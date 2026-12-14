// Allow importing server modules in Node tests: "server-only" is a Next.js build-time guard.
const Module = require("node:module");
const path = require("node:path");
const empty = path.join(__dirname, "empty.cjs");
const orig = Module._resolveFilename;
Module._resolveFilename = function (request, ...rest) {
  if (request === "server-only") return empty;
  return orig.call(this, request, ...rest);
};
