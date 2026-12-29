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

test("check reviewed changes with case-sensitive OpenCode IDs and archived turns", t => {
  const cwd = mkdtempSync(join(tmpdir(), "review-check-"));
  t.after(() => rmSync(cwd, { recursive: true, force: true }));
  const path = ".agent/worklog/2026-01-01-update.md";
  const env = {
    PATH: process.env.PATH, HOME: cwd, MORPHEUS_PR_LABELS: "agent-reviewed",
    MORPHEUS_PR_BODY: "## Test plan\nRun fixture checks.\n## Open questions\nNone.\n\nreview-record: " + path,
  };
  function run(command, args, expected = 0) {
    const { status, stdout, stderr } = spawnSync(command, args, { cwd, env, encoding: "utf8" });
    assert.equal(status, expected, stdout + stderr);
    return stdout + stderr;
  }
  function commit() {
    run("git", ["add", "."]);
    run("git", ["-c", "user.name=Test", "-c", "user.email=test@example.org", "commit", "-qm", "fixture"]);
    return run("git", ["rev-parse", "HEAD"]).trim();
  }
  run("git", ["init", "-q", "-b", "topic"]);
  mkdirSync(join(cwd, ".agent/worklog"), { recursive: true });
  writeFileSync(join(cwd, "morpheus.json"), '{"review":{"required":true}}');
  const base = commit();
  const history = {
    reason: "Prior runner did not capture timing.", handoff: [],
    turns: [{ outcome: "incomplete", reviewerSession: null, timing: null, elapsedMinutes: null,
      evidence: "Historical fixture", summary: "Unfinished review", findings: [] }],
  };
  writeFileSync(join(cwd, "history.json"), JSON.stringify(history));
  const archive = { commit: commit(), path: "history.json" };
  writeFileSync(join(cwd, "config.json"), "{}");
  const reviewed = commit();
  const record = {
    version: 2, base, reviewed, covered: reviewed, risk: "normal", outcome: "complete",
    authorSession: "ses_abcdef123456Abcdefghijklmn", reviewerSession: "ses_abcdef123456abcdefghijklmn",
    elapsedMinutes: 2, timing: { source: "runner", durationMs: 120000, evidence: "Synthetic review" },
    findings: [], summary: "Checked the complete change.", legacyHistory: { archive, ...history },
  };
  function check(overrides, expected) {
    writeFileSync(join(cwd, path), record.summary + "\n\n```morpheus-review\n" + JSON.stringify({ ...record, ...overrides }) + "\n```\n");
    commit();
    return run("node", [resolve("run.mjs"), "check", "pr", "--base", base, "--dir", "hq/product"], expected);
  }
  assert.doesNotMatch(check({}, 0), /\[agent-review\]/);
  assert.match(check({ reviewerSession: "opencode:" + record.authorSession }, 1), /fresh independent session/);
  assert.match(check({ legacyHistory: { ...record.legacyHistory, reason: "Changed history" } }, 1), /differs from its committed archive/);
});

test("a caller cannot inherit the import review exception by reusing a repository name", t => {
  const cwd = mkdtempSync(join(tmpdir(), "import-identity-"));
  t.after(() => rmSync(cwd, { recursive: true, force: true }));
  const env = {
    PATH: process.env.PATH, HOME: cwd, MORPHEUS_PR_AUTHOR: "morpheus-security[bot]",
    MORPHEUS_PR_BODY: "<!-- morpheus-security-update -->",
  };
  function git(...args) {
    const result = spawnSync("git", ["-c", "user.name=Test", "-c", "user.email=test@example.org", ...args],
      { cwd, encoding: "utf8", env });
    assert.equal(result.status, 0, result.stderr);
    return result.stdout.trim();
  }
  git("init", "-q", "-b", "topic");
  git("commit", "--allow-empty", "-qm", "base");
  const base = git("rev-parse", "HEAD");
  writeFileSync(join(cwd, "index.js"), "export {};\n");
  git("add", "index.js");
  git("commit", "-qm", "source change");
  function check(repository, id, verified, expected) {
    const result = spawnSync(process.execPath, [resolve("run.mjs"), "check", "pr", "--dir", "hq/product", "--base", base], {
      cwd, encoding: "utf8",
      env: { ...env, GITHUB_REPOSITORY: repository, GITHUB_REPOSITORY_ID: id, MORPHEUS_SECURITY_IMPORT_VERIFIED: verified },
    });
    const log = result.stdout + result.stderr;
    assert.equal(result.status, expected, log);
    assert.match(log, expected === 0 ? /\[morpheus-security-import-contract\]/ : /\[morpheus-security-scope\]/);
  }
  check("cpheinrich/morpheus", "42", "true", 1);
  check("cpheinrich/morpheus", undefined, "true", 1);
  check("new-owner/morpheus", "1315563549", "false", 1);
  check("new-owner/morpheus", "1315563549", "true", 0);
});
