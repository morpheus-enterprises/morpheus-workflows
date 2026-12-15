import { parseArgs } from "node:util";
import * as checks from "./checks.mjs";

const [group, action, ...args] = process.argv.slice(2);
const { values } = parseArgs({ args, options: {
  dir: { type: "string" }, base: { type: "string" }, "rules-path": { type: "string" },
  check: { type: "boolean" }, ci: { type: "boolean" },
} });
const root = process.cwd();
const commands = {
  "pm validate": () => checks.validate(values.dir),
  "pm index": () => checks.index(values.dir, true),
  "inbox validate": () => checks.inbox(values.dir),
  "team validate": () => checks.team(root),
  "hq rules": () => checks.rules(root, true, values["rules-path"]),
  "check pr": () => checks.pr(values.dir, values.base),
  "complexity install": () => checks.install(Boolean(values.check)),
  "complexity check": () => checks.check(root, { base: values.base, all: false, json: false, ci: true }),
};
const command = commands[group + " " + action];
if (!command) throw new Error("Unsupported public check");
process.exitCode = await command();
