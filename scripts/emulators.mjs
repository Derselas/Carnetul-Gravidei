import { spawn } from "node:child_process";
import { existsSync } from "node:fs";
const args = [
  "emulators:start",
  "--project",
  "demo-carnet",
  "--only",
  "auth,firestore,storage",
  "--export-on-exit=.demo-state",
];
if (existsSync(".demo-state/firebase-export-metadata.json"))
  args.push("--import=.demo-state");
const child = spawn("node_modules/.bin/firebase", args, { stdio: "inherit" });
for (const sig of ["SIGINT", "SIGTERM"]) process.on(sig, () => child.kill(sig));
child.on("exit", (code) => process.exit(code ?? 0));
