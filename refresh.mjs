// Run only in a trusted checkout. Review the generated diff locally before pushing.
import { build } from "esbuild";
import { execFileSync } from "node:child_process";
import { copyFileSync, readFileSync, writeFileSync } from "node:fs";
import { resolve } from "node:path";

const root = resolve(process.argv[2]);
const git = (...args) => execFileSync("git", ["-C", root, ...args], { encoding: "utf8" }).trim();
if (git("status", "--porcelain", "--", "src")) throw new Error("Use a clean source tree");
const sha = git("rev-parse", "HEAD");
const entry = [
  'export { validate, index } from "./src/cli/pm.ts";',
  'export { pr } from "./src/cli/check.ts";',
  'export { validate as inbox } from "./src/cli/inbox.ts";',
  'export { validate as team } from "./src/cli/team.ts";',
  'export { rules } from "./src/cli/hq.ts";',
  'export { install, check } from "./src/cli/complexity.ts";',
];
const result = await build({
  absWorkingDir: root,
  stdin: { contents: entry.join("\n"), resolveDir: root },
  format: "esm", platform: "node", packages: "external", bundle: true,
  // Skip unrelated commands imported by the CLI barrels, including host bootstrap.
  plugins: [{ name: "check-only", setup(builder) {
    builder.onResolve({ filter: /^\..*\.(js|ts)$/ }, ({ path, resolveDir }) => ({
      path: resolve(resolveDir, path.replace(/\.js$/, ".ts")), sideEffects: false,
    }));
  } }],
  treeShaking: true, write: false, metafile: true,
  banner: { js: "// Generated from Morpheus " + sha + " by refresh.mjs. See LICENSE.md." },
});
const output = Object.values(result.metafile.outputs)[0];
const sources = Object.entries(output.inputs).filter(([, info]) => info.bytesInOutput > 0).map(([file]) => file);
const approved = new Set(readFileSync("public-inputs.txt", "utf8").trim().split("\n"));
const unexpected = sources.filter(file => !approved.has(file));
if (unexpected.length) throw new Error("Unexpected public inputs: " + unexpected.join(", "));
console.log(sources.sort().join("\n"));
writeFileSync("checks.mjs", result.outputFiles[0].text);
copyFileSync(resolve(root, "src/complexity/lizard_runner.py"), "lizard_runner.py");
