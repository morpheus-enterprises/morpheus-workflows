import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { test } from "node:test";
import * as checks from "./checks.mjs";

test("export only public checks", () => {
  assert.deepEqual(Object.keys(checks).sort(), ["check", "inbox", "index", "install", "pr", "rules", "team", "validate"]);
  for (const name of ["pm-check", "pr-check"]) {
    const workflow = readFileSync(".github/workflows/" + name + ".yml", "utf8");
    assert.match(workflow, /repository: morpheus-enterprises\/morpheus-workflows\s+ref: refs\/heads\/main\s+persist-credentials: false/);
    assert.doesNotMatch(workflow, /cpheinrich\/morpheus|secrets\.|dist\/cli/);
  }
});

test("validate a project and reject bad frontmatter and unreviewed changes", t => {
  const cwd = mkdtempSync(join(tmpdir(), "public-checks-"));
  t.after(() => rmSync(cwd, { recursive: true, force: true }));
  function run(cmd, args, expected = 0) {
    const result = spawnSync(cmd, args, { cwd, encoding: "utf8", env: { PATH: process.env.PATH, HOME: cwd } });
    const log = result.stdout + result.stderr;
    assert.equal(result.status, expected, log);
    return log;
  }
  const cli = resolve("run.mjs");
  const validate = [cli, "pm", "validate", "--dir", "hq/product"];
  for (const kind of ["goals", "requests", "roadmap"]) mkdirSync(join(cwd, "hq/product", kind), { recursive: true });
  assert.match(run("node", validate), /All project management files are valid/);
  writeFileSync(join(cwd, "hq/product/roadmap/broken.md"), "---\npriority: invalid\n---\n");
  assert.match(run("node", validate, 1), /broken.md/);
  run("git", ["init", "-q", "-b", "main"]);
  writeFileSync(join(cwd, "morpheus.json"), '{"review":{"required":true}}');
  run("git", ["add", "morpheus.json"]);
  run("git", ["-c", "user.name=Test", "-c", "user.email=test@example.org", "commit", "-qm", "base"]);
  const base = run("git", ["rev-parse", "HEAD"]).trim();
  const failure = run("node", [cli, "check", "pr", "--dir", "hq/product", "--base", base], 1);
  assert.match(failure, /\[agent-review\]/);
  assert.match(failure, /\[test-plan\]/);
});
