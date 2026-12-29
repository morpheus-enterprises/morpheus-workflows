// Generated from Morpheus e4d13ace3dab5f7b0d5fc828ca6139f2ee6d0c0c by refresh.mjs. See LICENSE.md.
var __getOwnPropNames = Object.getOwnPropertyNames;
var __esm = (fn, res, err) => function __init() {
  if (err) throw err[0];
  try {
    return fn && (res = (0, fn[__getOwnPropNames(fn)[0]])(fn = 0)), res;
  } catch (e) {
    throw err = [e], e;
  }
};

// src/git-env.ts
function gitSubprocessEnv(env = process.env) {
  const clean = { ...env };
  for (const name of REPOSITORY_LOCAL_GIT_ENV) delete clean[name];
  return clean;
}
var REPOSITORY_LOCAL_GIT_ENV;
var init_git_env = __esm({
  "src/git-env.ts"() {
    REPOSITORY_LOCAL_GIT_ENV = [
      "GIT_ALTERNATE_OBJECT_DIRECTORIES",
      "GIT_COMMON_DIR",
      "GIT_DIR",
      "GIT_GRAFT_FILE",
      "GIT_IMPLICIT_WORK_TREE",
      "GIT_INDEX_FILE",
      "GIT_NAMESPACE",
      "GIT_NO_REPLACE_OBJECTS",
      "GIT_OBJECT_DIRECTORY",
      "GIT_PREFIX",
      "GIT_REPLACE_REF_BASE",
      "GIT_SHALLOW_FILE",
      "GIT_WORK_TREE"
    ];
  }
});

// src/session/git.ts
import { execFile } from "node:child_process";
import { promisify } from "node:util";
async function git(root, args) {
  try {
    const { stdout } = await run("git", args, { cwd: root, timeout: 15e3, env: gitSubprocessEnv() });
    return { ok: true, stdout: stdout.trim(), code: 0 };
  } catch (error) {
    const err = error;
    return {
      ok: false,
      stdout: (err.stdout ?? "").trim(),
      code: typeof err.code === "number" ? err.code : null
    };
  }
}
async function out(root, args) {
  const result = await git(root, args);
  return result.ok && result.stdout ? result.stdout : null;
}
function parseTrunk(ref) {
  const slash = ref.indexOf("/");
  if (slash <= 0) return { remote: "origin", branch: ref };
  return { remote: ref.slice(0, slash), branch: ref.slice(slash + 1) };
}
async function resolveTrunk(root, declared) {
  if (declared) return parseTrunk(declared);
  const head = await out(root, ["symbolic-ref", "--short", "refs/remotes/origin/HEAD"]);
  return parseTrunk(head ?? DEFAULT_TRUNK);
}
var run, DEFAULT_TRUNK;
var init_git = __esm({
  "src/session/git.ts"() {
    init_git_env();
    run = promisify(execFile);
    DEFAULT_TRUNK = "origin/main";
  }
});

// src/pm/id.ts
function roadmapIdFromBranch(branch) {
  const dated = /^([a-z]{2,4})-((?:\d{2}|\d{4})-\d{2}-\d{2}-(?:\d{2}\.\d{2}\.\d{2}|\d{3}))(?:-|$)/i.exec(branch);
  if (dated) return `${dated[1].toUpperCase()}-${dated[2]}`;
  const legacy = /^([a-z]{2,4})-(\d{3,})(?:-|$)/i.exec(branch);
  return legacy ? `${legacy[1].toUpperCase()}-${legacy[2]}` : null;
}
var ROADMAP_ID, ZONE, PARTS;
var init_id = __esm({
  "src/pm/id.ts"() {
    ROADMAP_ID = /^[A-Z]{2,4}-((?:\d{2}|\d{4})-\d{2}-\d{2}-(?:\d{2}\.\d{2}\.\d{2}|\d{3})|\d{3,})$/;
    ZONE = "America/Los_Angeles";
    PARTS = new Intl.DateTimeFormat("en-US", {
      timeZone: ZONE,
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
      hour: "2-digit",
      minute: "2-digit",
      second: "2-digit",
      // `h23` rather than `hour12: false`, which yields "24" for midnight in some
      // runtimes and would produce an id no parser accepts.
      hourCycle: "h23"
    });
  }
});

// src/iso-datetime.ts
import { z } from "zod";
function isoDatetimeWithOptionalSeconds(options = {}) {
  return z.union([
    z.iso.datetime(options),
    z.iso.datetime({ ...options, precision: -1 })
  ]);
}
var init_iso_datetime = __esm({
  "src/iso-datetime.ts"() {
  }
});

// src/pm/schema.ts
import { z as z2 } from "zod";
var GOAL_ID, REQUEST_ID, timestampForDate, isoDate, isoDateTime, looseString, RoadmapStatus, Priority, WorkTags, RoadmapItem, Goal, Request, JournalEntry, ARTIFACTS;
var init_schema = __esm({
  "src/pm/schema.ts"() {
    init_iso_datetime();
    init_id();
    GOAL_ID = /^[A-Z]{2,4}-G-\d{4}-(Q[1-4]|ANNUAL)-\d{2}$/;
    REQUEST_ID = /^[A-Z]{2,4}-FR-\d{3,}$/;
    timestampForDate = isoDatetimeWithOptionalSeconds({ offset: true, local: true });
    isoDate = z2.preprocess((v) => {
      if (v instanceof Date) return v.toISOString().slice(0, 10);
      if (typeof v === "string" && timestampForDate.safeParse(v).success) return v.slice(0, 10);
      return v;
    }, z2.iso.date());
    isoDateTime = z2.preprocess(
      (v) => v instanceof Date ? v.toISOString() : v,
      isoDatetimeWithOptionalSeconds({ offset: true })
    );
    looseString = z2.preprocess(
      (v) => typeof v === "number" || typeof v === "boolean" ? String(v) : v,
      z2.string().min(1)
    );
    RoadmapStatus = z2.enum([
      "backlog",
      "in-progress",
      "blocked",
      "review",
      "shipped",
      "dropped"
    ]);
    Priority = z2.enum(["P0", "P1", "P2", "P3"]);
    WorkTags = z2.array(
      z2.string().min(1).max(48).regex(/^[a-z][a-z0-9]*(?:-[a-z0-9]+)*$/, "use a lowercase tag such as devops or machine-learning")
    ).max(16).refine((tags) => new Set(tags).size === tags.length, "tags must be unique");
    RoadmapItem = z2.object({
      id: z2.string().regex(ROADMAP_ID, "must look like EV-014"),
      title: z2.string().min(3),
      status: RoadmapStatus,
      priority: Priority.default("P2"),
      tags: WorkTags.optional(),
      goal: z2.string().regex(GOAL_ID).optional(),
      owner: z2.enum(["agent", "human"]).default("agent"),
      prs: z2.array(z2.number().int().positive()).default([]),
      /** Linked GitHub issues; close each unless a later verifier owns its closure. */
      issues: z2.array(z2.number().int().positive()).default([]),
      /** Linked issues whose closure belongs to a later verifier, such as release admission. */
      issuesToKeepOpen: z2.array(z2.number().int().positive()).default([]),
      acceptance: z2.string().optional(),
      /** What would unblock this. Required when `status` is `blocked`. */
      needs: z2.string().optional(),
      created: isoDate,
      updated: isoDate
    }).refine((item) => item.status !== "blocked" || (item.needs?.trim().length ?? 0) > 0, {
      error: 'status "blocked" requires a non-empty "needs" \u2014 say what would unblock it',
      path: ["needs"]
    }).refine((item) => item.issuesToKeepOpen.every((issue) => item.issues.includes(issue)), {
      error: "issuesToKeepOpen must be a subset of issues",
      path: ["issuesToKeepOpen"]
    });
    Goal = z2.object({
      id: z2.string().regex(GOAL_ID, "must look like EV-G-2026-Q3-01"),
      title: z2.string().min(3),
      horizon: z2.enum(["annual", "quarterly"]),
      period: z2.string().min(4),
      metric: looseString,
      target: looseString,
      current: looseString.optional(),
      status: z2.enum(["on-track", "at-risk", "missed", "achieved"])
    }).refine(
      (goal) => {
        const segment = /^[A-Z]{2,4}-G-(\d{4})-(Q[1-4]|ANNUAL)-\d{2}$/.exec(goal.id);
        if (!segment) return true;
        const [, year, quarter] = segment;
        return goal.period.trim() === (quarter === "ANNUAL" ? year : `${year}-${quarter}`);
      },
      {
        error: "period must match the period in the id",
        path: ["period"]
      }
    );
    Request = z2.object({
      id: z2.string().regex(REQUEST_ID, "must look like EV-FR-007"),
      title: z2.string().min(3),
      source: z2.enum(["support", "analytics", "investor", "founder", "agent"]),
      status: z2.enum(["new", "triaged", "accepted", "declined", "duplicate"]),
      roadmap: z2.string().regex(ROADMAP_ID).optional(),
      created: isoDate
    });
    JournalEntry = z2.object({
      date: isoDate,
      agent: z2.enum(["claude", "codex", "human"]),
      roadmap: z2.string().regex(ROADMAP_ID).optional(),
      tags: WorkTags.optional(),
      outcome: z2.enum(["shipped", "abandoned", "blocked", "research"]),
      summary: z2.string().min(1)
    });
    ARTIFACTS = {
      roadmap: { schema: RoadmapItem, dir: "roadmap", label: "Roadmap" },
      goals: { schema: Goal, dir: "goals", label: "Goals" },
      requests: { schema: Request, dir: "requests", label: "Requests" }
    };
  }
});

// src/pm/parse.ts
import { readdir, readFile } from "node:fs/promises";
import { basename, join } from "node:path";
import matter from "@11ty/gray-matter";
async function listMarkdown(dir) {
  let entries;
  try {
    entries = await readdir(dir);
  } catch (err) {
    if (err.code === "ENOENT") return [];
    throw err;
  }
  return entries.filter((f) => f.endsWith(".md") && !NOT_AN_ITEM.has(f)).sort().map((f) => join(dir, f));
}
async function parseDir(dir, schema) {
  const items = [];
  const issues = [];
  for (const path of await listMarkdown(dir)) {
    const raw = await readFile(path, "utf8");
    let data;
    let content;
    try {
      const parsedFile = matter(raw);
      data = parsedFile.data;
      content = parsedFile.content;
    } catch (err) {
      const detail = err instanceof Error ? err.message.split("\n")[0] : String(err);
      issues.push({ path, message: `invalid YAML frontmatter \u2014 ${detail}` });
      continue;
    }
    const parsed = schema.safeParse(data);
    if (!parsed.success) {
      for (const issue of parsed.error.issues) {
        const field = issue.path.join(".") || "(root)";
        issues.push({ path, message: `${field}: ${issue.message}` });
      }
      continue;
    }
    const id = parsed.data.id;
    const name = basename(path);
    const ok = id ? name === `${id}.md` || name.startsWith(`${id}-`) : true;
    if (id && !ok) {
      issues.push({
        path,
        message: `filename must start with the id \u2014 expected ${id}.md or ${id}-<slug>.md`
      });
      continue;
    }
    items.push({ path, data: parsed.data, body: content.trim() });
  }
  return { items, issues };
}
async function parseArtifact(productDir, kind) {
  const { schema, dir } = ARTIFACTS[kind];
  return parseDir(join(productDir, dir), schema);
}
function findDuplicateIds(items) {
  const seen = /* @__PURE__ */ new Map();
  const issues = [];
  for (const item of items) {
    const first = seen.get(item.data.id);
    if (first) {
      issues.push({
        path: item.path,
        message: `duplicate id ${item.data.id} \u2014 also defined in ${first}`
      });
    } else {
      seen.set(item.data.id, item.path);
    }
  }
  return issues;
}
var NOT_AN_ITEM;
var init_parse = __esm({
  "src/pm/parse.ts"() {
    init_schema();
    NOT_AN_ITEM = /* @__PURE__ */ new Set(["README.md", "readme.md"]);
  }
});

// src/paths.ts
function isRecordsOnly(changedFiles3) {
  return changedFiles3.length > 0 && changedFiles3.every((f) => RECORDS.test(f));
}
function hasNoSubstantiveChange(changedFiles3) {
  return changedFiles3.length > 0 && changedFiles3.every((f) => RECORDS.test(f) || BOARD.test(f));
}
var TEAM_DIR, MEETING_NOTES_DIR, MEMBERS_FILE, TEAM_RESERVED, RECORDS, BOARD;
var init_paths = __esm({
  "src/paths.ts"() {
    TEAM_DIR = "hq/team";
    MEETING_NOTES_DIR = `${TEAM_DIR}/meeting-notes`;
    MEMBERS_FILE = `${TEAM_DIR}/members.md`;
    TEAM_RESERVED = /* @__PURE__ */ new Set(["readme.md", "members.md"]);
    RECORDS = /^(hq\/team\/|\.agent\/)/;
    BOARD = /^hq\/product\//;
  }
});

// src/file-io.ts
import { access, mkdir, readFile as readFile2, writeFile } from "node:fs/promises";
async function readIfExists(path) {
  try {
    return await readFile2(path, "utf8");
  } catch (error) {
    if (error.code === "ENOENT") return null;
    throw error;
  }
}

// src/cli/pm.ts
import { execFile as execFile2 } from "node:child_process";
import { readdir as readdir2, readFile as readFile3, realpath, stat } from "node:fs/promises";
import { basename as basename3, dirname, isAbsolute, join as join3, relative } from "node:path";
import { promisify as promisify2 } from "node:util";
init_parse();

// src/inbox/schema.ts
init_schema();
import { z as z3 } from "zod";
var HANDLE = /^[a-zA-Z\d](?:[a-zA-Z\d]|-(?=[a-zA-Z\d])){0,38}$/;
var Inbox = z3.object({
  /**
   * Whose inbox, by GitHub handle. "Owner" rather than "author" because the
   * agent did the writing, and rather than "manager" because collaborators
   * are peers — on Lakina nobody manages anybody.
   */
  owner: z3.string().regex(HANDLE, "must be a GitHub handle"),
  date: isoDate,
  /** Agents that contributed items this cycle. */
  agents: z3.array(z3.enum(["claude", "codex", "human"])).min(1),
  /** Path to the previous cycle in the archive, if there is one. */
  previous: z3.string().optional()
});
var ItemState = z3.enum(["open", "done"]);
var MARK_STATE = {
  "\u2757": "open",
  "\u2705": "done"
};
var InboxItem = z3.object({
  n: z3.number().int().positive(),
  state: ItemState,
  title: z3.string().min(3),
  agent: z3.enum(["claude", "codex", "human"]),
  /** Optional — not every item is a roadmap task. */
  roadmap: z3.string().regex(ROADMAP_ID).optional(),
  /** True when the item ends in an empty reply slot. */
  hasReplySlot: z3.boolean()
});

// src/markdown.ts
function markdownTable(headers, rows, empty) {
  if (rows.length === 0 && empty !== void 0) return empty;
  return [
    `| ${headers.join(" | ")} |`,
    `|${headers.map(() => "---").join("|")}|`,
    ...rows.map((row) => `| ${row.join(" | ")} |`)
  ].join("\n");
}

// src/pm/index-gen.ts
import { writeFile as writeFile2 } from "node:fs/promises";
import { basename as basename2, join as join2 } from "node:path";
var BEGIN = "<!-- morpheus:begin -->";
var END = "<!-- morpheus:end -->";
var STATIC_ROADMAP_README = `# Roadmap

One Markdown file per item. Item frontmatter is canonical: agents, Morpheus
commands, and the \`/hq\` roadmap view parse those files directly.

This README is deliberately static. Do not add a generated task table here:
concurrent status changes would all rewrite this one file and create avoidable
merge conflicts.
`;
function cell(value) {
  return value && value.length > 0 ? value.replace(/\|/g, "\\|") : "\u2014";
}
function link(id, path) {
  return `[${id}](./${basename2(path)})`;
}
function renderGoals(items) {
  const sorted2 = [...items].sort((a, b) => a.data.id.localeCompare(b.data.id));
  return markdownTable(
    ["ID", "Title", "Period", "Metric", "Target", "Current", "Status"],
    sorted2.map((i) => [
      link(i.data.id, i.path),
      cell(i.data.title),
      cell(i.data.period),
      cell(i.data.metric),
      cell(i.data.target),
      cell(i.data.current),
      i.data.status
    ]),
    "_Nothing here yet._"
  );
}
function renderRequests(items) {
  const sorted2 = [...items].sort((a, b) => a.data.id.localeCompare(b.data.id));
  return markdownTable(
    ["ID", "Title", "Source", "Status", "Roadmap"],
    sorted2.map((i) => [
      link(i.data.id, i.path),
      cell(i.data.title),
      i.data.source,
      i.data.status,
      cell(i.data.roadmap)
    ]),
    "_Nothing here yet._"
  );
}
function spliceIndex(existing, generated) {
  const block = `${BEGIN}
${generated}
${END}`;
  if (existing) {
    const start = existing.indexOf(BEGIN);
    const end = existing.indexOf(END);
    if (start !== -1 && end !== -1 && end > start) {
      return existing.slice(0, start) + block + existing.slice(end + END.length);
    }
    return `${existing.trimEnd()}

${block}
`;
  }
  return `${block}
`;
}
async function writeStaticRoadmapReadme(dir, checkOnly = false) {
  const path = join2(dir, "README.md");
  const existing = await readIfExists(path);
  if (existing !== null && !existing.includes(BEGIN) && !existing.includes(END)) return false;
  if (existing === STATIC_ROADMAP_README) return false;
  if (!checkOnly) await writeFile2(path, STATIC_ROADMAP_README, "utf8");
  return true;
}
async function writeIndex(dir, generated, checkOnly = false) {
  const path = join2(dir, "README.md");
  const existing = await readIfExists(path);
  const next = spliceIndex(existing, generated);
  if (existing === next) return false;
  if (!checkOnly) await writeFile2(path, next, "utf8");
  return true;
}

// src/cli/pm.ts
init_schema();
var KINDS = Object.keys(ARTIFACTS);
var INDEXED_KINDS = ["goals", "requests"];
var exec = promisify2(execFile2);
async function exists(path) {
  try {
    await stat(path);
    return true;
  } catch {
    return false;
  }
}
async function validateKind(productDir, kind) {
  switch (kind) {
    case "roadmap": {
      const { items, issues } = await parseArtifact(productDir, "roadmap");
      return {
        issues: [...issues, ...findDuplicateIds(items)],
        count: items.length
      };
    }
    case "goals": {
      const { items, issues } = await parseArtifact(productDir, "goals");
      return {
        issues: [...issues, ...findDuplicateIds(items)],
        count: items.length
      };
    }
    case "requests": {
      const { items, issues } = await parseArtifact(productDir, "requests");
      return {
        issues: [...issues, ...findDuplicateIds(items)],
        count: items.length
      };
    }
  }
}
async function renderIndexKind(productDir, kind) {
  switch (kind) {
    case "goals": {
      const { items, issues } = await parseArtifact(productDir, "goals");
      return {
        rendered: renderGoals(items),
        issues: [...issues, ...findDuplicateIds(items)],
        count: items.length
      };
    }
    case "requests": {
      const { items, issues } = await parseArtifact(productDir, "requests");
      return {
        rendered: renderRequests(items),
        issues: [...issues, ...findDuplicateIds(items)],
        count: items.length
      };
    }
  }
}
function report(issues) {
  for (const issue of issues) {
    console.error(`  ${issue.path}
    ${issue.message}`);
  }
}
async function validate(productDir) {
  let total = 0;
  for (const kind of KINDS) {
    const { issues, count } = await validateKind(productDir, kind);
    if (issues.length) {
      console.error(`
\u2717 ${ARTIFACTS[kind].label} \u2014 ${issues.length} issue(s)`);
      report(issues);
      total += issues.length;
    } else {
      console.log(`\u2713 ${ARTIFACTS[kind].label} \u2014 ${count} item(s)`);
    }
  }
  if (total) {
    console.error(`
${total} issue(s) found.`);
    return 1;
  }
  console.log("\nAll project management files are valid.");
  return 0;
}
async function index(productDir, check2 = false) {
  let stale2 = 0;
  const roadmapDir = join3(productDir, ARTIFACTS.roadmap.dir);
  if (await exists(roadmapDir)) {
    const changed = await writeStaticRoadmapReadme(roadmapDir, check2);
    if (changed) {
      stale2++;
      console.log(
        `${check2 ? "\u2717 stale  " : "updated  "}${roadmapDir}/README.md \u2014 removed generated table`
      );
    } else {
      console.log(`unchanged ${roadmapDir}/README.md \u2014 static`);
    }
  }
  for (const kind of INDEXED_KINDS) {
    const { rendered, issues } = await renderIndexKind(productDir, kind);
    if (issues.length) {
      console.error(`\u2717 ${ARTIFACTS[kind].label} \u2014 fix validation issues first`);
      report(issues);
      return 1;
    }
    const dir = join3(productDir, ARTIFACTS[kind].dir);
    if (!await exists(dir)) {
      console.log(`skipped   ${dir}/README.md \u2014 directory not present`);
      continue;
    }
    const changed = await writeIndex(dir, rendered, check2);
    if (changed) {
      stale2++;
      console.log(`${check2 ? "\u2717 stale  " : "updated  "}${dir}/README.md`);
    } else {
      console.log(`unchanged ${dir}/README.md`);
    }
  }
  if (check2 && stale2) {
    console.error(
      `
${stale2} README file(s) were out of date. Run \`morpheus pm index\` and commit the result.`
    );
    return 1;
  }
  return 0;
}

// src/cli/check.ts
import { execFileSync as execFileSync2 } from "node:child_process";
import { readFileSync } from "node:fs";

// src/review/local.ts
import { execFileSync } from "node:child_process";
import { isDeepStrictEqual } from "node:util";
import matter2 from "@11ty/gray-matter";
import { z as z5 } from "zod";

// src/check/pr.ts
init_paths();
init_id();
init_parse();

// src/check/visual-evidence.ts
import { minimatch } from "minimatch";
import { z as z4 } from "zod";
var NON_REASONS = /* @__PURE__ */ new Set(["yes", "y", "true", "n/a", "na", "none", "ok", "-"]);
function isRealReason(reason) {
  return reason.length >= 4 && !NON_REASONS.has(reason.toLowerCase());
}
var Pattern = z4.string().trim().min(1).max(200).refine((value) => !value.startsWith("/"), "must be repository-relative").refine((value) => !value.startsWith("!"), "negation is not supported; use exclude").refine((value) => !value.includes("\\"), "must use forward slashes").refine(
  (value) => !value.split("/").includes(".."),
  "must not leave the repository with '..'"
);
var AllowedUrlPrefix = z4.string().trim().min(1).max(500).refine((value) => {
  try {
    const url = new URL(value);
    return url.protocol === "https:" && !url.username && !url.password && !url.search && !url.hash && url.pathname.endsWith("/");
  } catch {
    return false;
  }
}, "must be an HTTPS URL prefix ending in '/' with no credentials, query, or fragment");
var EnabledConfig = z4.object({
  enabled: z4.literal(true),
  include: z4.array(Pattern).min(1).max(32),
  exclude: z4.array(Pattern).max(32).default([]),
  allowedUrlPrefixes: z4.array(AllowedUrlPrefix).max(16).default([])
}).strict();
var DisabledConfig = z4.object({
  enabled: z4.literal(false),
  reason: z4.string().trim().refine(isRealReason, "must explain why visual evidence is disabled")
}).strict();
var Config = z4.discriminatedUnion("enabled", [EnabledConfig, DisabledConfig]);
function object(value) {
  return value !== null && typeof value === "object" && !Array.isArray(value) ? value : null;
}
function visualEvidencePolicy(manifest) {
  const root = object(manifest);
  if (!root) return { state: "invalid", message: "morpheus.json is not an object" };
  const review = root["review"];
  if (review === void 0) return { state: "absent" };
  const reviewObject = object(review);
  if (!reviewObject) return { state: "invalid", message: "review must be an object" };
  const raw = reviewObject["visualEvidence"];
  if (raw === void 0) return { state: "absent" };
  const parsed = Config.safeParse(raw);
  if (!parsed.success) {
    const issue = parsed.error.issues[0];
    const at = issue?.path.length ? ` at ${issue.path.join(".")}` : "";
    return {
      state: "invalid",
      message: `review.visualEvidence${at}: ${issue?.message ?? "invalid configuration"}`
    };
  }
  return parsed.data.enabled ? { state: "configured", config: parsed.data } : { state: "disabled", reason: parsed.data.reason };
}
function unreadableVisualEvidencePolicy(message) {
  return { state: "invalid", message: `could not read morpheus.json: ${message}` };
}
var FRONTEND_LIKE = /(?:\.(?:avif|css|gif|ico|jpeg|jpg|jsx|png|scss|storyboard|svg|swift|tsx|webp)$|\.xcassets\/)/i;
var GITHUB_ATTACHMENT = /https:\/\/(?:github\.com\/user-attachments\/assets\/[A-Za-z0-9-]+|user-images\.githubusercontent\.com\/[^\s)]+)/gi;
var GITHUB_ATTACHMENT_ON_LINE = /https:\/\/(?:github\.com\/user-attachments\/assets\/[A-Za-z0-9-]+|user-images\.githubusercontent\.com\/[^\s)]+)/i;
var HTTPS_URL = /https:\/\/[^\s)<>"']+/gi;
function matchesAllowedPrefix(value, prefixes) {
  try {
    const candidate = new URL(value);
    const query = [...candidate.searchParams];
    const accountSelector = candidate.hostname === "storage.googleapis.com" && query.length === 1 && query[0][0] === "authuser" && z4.email().safeParse(query[0][1]).success;
    return prefixes.some((prefix) => {
      const allowed = new URL(prefix);
      return candidate.protocol === "https:" && !candidate.username && !candidate.password && (!candidate.search || accountSelector) && !candidate.hash && candidate.origin === allowed.origin && candidate.pathname.startsWith(allowed.pathname) && candidate.pathname.length > allowed.pathname.length;
    });
  } catch {
    return false;
  }
}
function evidenceUrls(content, prefixes) {
  const github = content.match(GITHUB_ATTACHMENT) ?? [];
  const external = (content.match(HTTPS_URL) ?? []).filter((value) => matchesAllowedPrefix(value, prefixes));
  return [.../* @__PURE__ */ new Set([...github, ...external])];
}
function matches(path, patterns) {
  return patterns.some((pattern) => minimatch(path, pattern, { dot: true, nocase: false }));
}
function paths(paths2) {
  const shown = paths2.slice(0, 5);
  return shown.join(", ") + (paths2.length > shown.length ? ` (+${paths2.length - shown.length} more)` : "");
}
function sectionContent(body, heading) {
  const lines = body.replace(/<!--[\s\S]*?-->/g, "").replace(/```[\s\S]*?```/g, "").replace(/~~~[\s\S]*?~~~/g, "").replace(/`[^`\r\n]*`/g, "").split("\n");
  const want = heading.trim().toLowerCase();
  let start = -1;
  for (let i = 0; i < lines.length; i += 1) {
    const match = /^(#{1,6})\s+(.*?)\s*$/.exec(lines[i] ?? "");
    if (!match) continue;
    if (start >= 0) return lines.slice(start, i).join("\n").trim();
    if (match[2]?.toLowerCase() === want) start = i + 1;
  }
  return start >= 0 ? lines.slice(start).join("\n").trim() : null;
}
function checkVisualEvidence(input) {
  const { body, changedFiles: changedFiles3, policy } = input;
  const likely = changedFiles3.filter((path) => FRONTEND_LIKE.test(path));
  if (policy.state === "invalid") {
    return [{
      level: "error",
      rule: "visual-evidence-config",
      message: `${policy.message}. Fix the manifest before CI can determine the evidence rule.`
    }];
  }
  if (policy.state === "absent") {
    return likely.length ? [{
      level: "warning",
      rule: "visual-evidence-config",
      message: `Front-end-looking files changed (${paths(likely)}), but this legacy manifest has no review.visualEvidence policy. Add the default-on path contract before enabling the blocking rollout.`
    }] : [];
  }
  if (policy.state === "disabled") {
    return likely.length ? [{
      level: "waived",
      rule: "visual-evidence",
      message: `visual evidence disabled for this repository \u2014 "${policy.reason}"`
    }] : [];
  }
  const { include, exclude } = policy.config;
  const excluded = changedFiles3.filter((path) => matches(path, exclude));
  const required = changedFiles3.filter(
    (path) => matches(path, include) && !excluded.includes(path)
  );
  const unclassified = likely.filter(
    (path) => !required.includes(path) && !excluded.includes(path)
  );
  const findings = [];
  if (unclassified.length) {
    findings.push({
      level: "warning",
      rule: "visual-evidence-paths",
      message: `Front-end-looking files sit outside the declared path contract: ${paths(unclassified)}. Evidence is not required for them; update include or exclude if the contract drifted.`
    });
  }
  if (!required.length) return findings;
  const content = sectionContent(body, "Visual evidence");
  if (!content) {
    findings.push({
      level: "error",
      rule: "visual-evidence",
      message: `Declared front-end paths changed (${paths(required)}). Add a non-empty "## Visual evidence" section with an approved screen recording or screenshots.`
    });
    return findings;
  }
  const allowedUrlPrefixes = policy.config.allowedUrlPrefixes ?? [];
  const attachments = evidenceUrls(content, allowedUrlPrefixes);
  if (!attachments.length) {
    findings.push({
      level: "error",
      rule: "visual-evidence",
      message: 'The "## Visual evidence" section has no approved evidence URL. Paste a GitHub attachment or link media under review.visualEvidence.allowedUrlPrefixes; CI validates the URL without fetching it.'
    });
    return findings;
  }
  const recording = content.split("\n").some(
    (line) => /(?:screen\s+recording|recording|video)(?:\*\*)?\s*:/i.test(line) && (GITHUB_ATTACHMENT_ON_LINE.test(line) || evidenceUrls(line, allowedUrlPrefixes).length > 0)
  );
  if (!recording) {
    findings.push({
      level: "warning",
      rule: "visual-evidence-recording",
      message: "Visual evidence is attached. A screen recording is preferred; label its line `Recording:`. Screenshots remain accepted when a recording is not practical."
    });
  }
  return findings;
}

// src/dependabot/policy.ts
var DEPENDABOT_LOGIN = "dependabot[bot]";
var DEPENDENCY_FILES = /* @__PURE__ */ new Set([
  "Cargo.lock",
  "Cargo.toml",
  "Gemfile",
  "Gemfile.lock",
  "Pipfile",
  "Pipfile.lock",
  "composer.json",
  "composer.lock",
  "go.mod",
  "go.sum",
  "npm-shrinkwrap.json",
  "package-lock.json",
  "package.json",
  "pnpm-lock.yaml",
  "poetry.lock",
  "pyproject.toml",
  "setup.cfg",
  "setup.py",
  "uv.lock",
  "yarn.lock"
]);
function isDependencyFile(path) {
  const basename4 = path.split("/").at(-1) ?? "";
  return DEPENDENCY_FILES.has(basename4) || /^requirements(?:[-_.].+)?\.txt$/.test(basename4);
}
function isDependencyOnly(paths2) {
  return paths2.length > 0 && paths2.every(isDependencyFile);
}

// src/security/policy.ts
var MORPHEUS_SECURITY_LOGIN = "morpheus-security[bot]";
var SECURITY_MARKER = "<!-- morpheus-security-update -->";
function isSecurityDependencyOnly(paths2) {
  return paths2.length > 0 && paths2.every((path) => {
    const base = path.split("/").at(-1) ?? "";
    return [
      "Cargo.lock",
      "Cargo.toml",
      "Gemfile",
      "Gemfile.lock",
      "composer.json",
      "composer.lock",
      "go.mod",
      "go.sum",
      "package-lock.json",
      "package.json",
      "pnpm-lock.yaml",
      "pnpm-workspace.yaml",
      "pyproject.toml",
      "uv.lock",
      "yarn.lock"
    ].includes(base) || /^requirements(?:[-_.].+)?\.txt$/.test(base);
  });
}
function hasSecurityMarker(body) {
  return body.includes(SECURITY_MARKER);
}

// src/check/pr.ts
function waiverReason(body, key) {
  const m = new RegExp(`(^|\\n)[ \\t]*${key}:[ \\t]*(.*)$`, "im").exec(body);
  if (!m) return null;
  return (m[2] ?? "").trim();
}
var NON_REASONS2 = /* @__PURE__ */ new Set(["yes", "y", "true", "n/a", "na", "none", "ok", "-"]);
function isRealReason2(reason) {
  return reason.length >= 4 && !NON_REASONS2.has(reason.toLowerCase());
}
function visibleProse(body) {
  return stripCode(stripHtmlComments(body));
}
function visibleText(body) {
  return stripFences(stripHtmlComments(body));
}
function stripFences(body) {
  return body.replace(/```[\s\S]*?```/g, "").replace(/~~~[\s\S]*?~~~/g, "");
}
function stripHtmlComments(body) {
  return body.replace(/<!--[\s\S]*?-->/g, "");
}
function stripCode(body) {
  return stripFences(body).replace(/`[^`\r\n]*`/g, "");
}
function closingKeywordInText(text, issue) {
  const keyword = String.raw`(?:close[sd]?|fix(?:e[sd])?|resolve[sd]?)`;
  return new RegExp(String.raw`(?:^|[^A-Za-z0-9])${keyword}(?:\s*:\s*|\s+)#${issue}(?!\d)`, "im").test(text);
}
function closesIssue(body, issue) {
  const visible = visibleProse(body);
  return closingKeywordInText(visible, issue);
}
function referencesIssue(body, issue) {
  return new RegExp(String.raw`(?:^|[^A-Za-z0-9])Refs\s+#${issue}(?!\d)`, "im").test(
    visibleProse(body)
  );
}
var SOURCE = /^src\/.*\.(ts|tsx)$/;
var TEST = /(^tests\/|\.test\.tsx?$)/;
var DOCS = /^(docs\/|architecture\.md$|AGENTS\.md$)|(^|\/)README\.md$/;
var CANONICAL = /^(AGENTS\.md$|CLAUDE\.md$|\.agent\/(decisions|learned)\.md$|hq\/team\/[^/]+\.md$)/;
var GENERATED = /^hq\/product\/(goals|requests)\/README\.md$/;
function hasSection(body, heading) {
  const want = heading.trim().toLowerCase();
  const lines = stripHtmlComments(body).split("\n");
  let inSection = false;
  for (const line of lines) {
    const m = /^(#{1,6})\s+(.*?)\s*$/.exec(line);
    if (m) {
      if (inSection) return false;
      inSection = m[2].toLowerCase() === want;
      continue;
    }
    if (inSection && line.trim().length > 0) return true;
  }
  return false;
}
async function checkPr(ctx) {
  const findings = [];
  const { body, branch, changedFiles: changedFiles3, productDir } = ctx;
  const botWaiver = appWaiver(ctx, findings);
  if (botWaiver) return botWaiver;
  if (!hasNoSubstantiveChange(changedFiles3)) {
    findings.push(...ctx.agentReview ?? [{ level: "error", rule: "agent-review", message: "Independent review evidence was not verified." }]);
  }
  const source = changedFiles3.filter((f) => SOURCE.test(f) && !TEST.test(f));
  const tests = changedFiles3.filter((f) => TEST.test(f));
  const docs = changedFiles3.filter((f) => DOCS.test(f) && !GENERATED.test(f));
  findings.push(...testsWithSource(body, source, tests), ...bodySections(body));
  findings.push(
    ...checkVisualEvidence({
      body,
      changedFiles: changedFiles3,
      // Direct callers predating the policy are legacy manifests, not proof
      // that evidence is disabled. The CLI supplies an explicit invalid state
      // when morpheus.json itself cannot be read.
      policy: ctx.visualEvidence ?? { state: "absent" }
    })
  );
  const id = roadmapIdFromBranch(branch);
  findings.push(...reviewWaiver(body), ...claimedWork(id, branch, changedFiles3, body));
  if (!isRecordsOnly(changedFiles3)) findings.push(...await roadmapLinkage(ctx, id, branch, productDir));
  const staleContext = (ctx.trunkChanges ?? []).filter((f) => CANONICAL.test(f));
  if (staleContext.length) {
    findings.push({
      level: "warning",
      rule: "context-drift",
      message: `Canonical records changed on the base branch while this one was open: ${staleContext.join(", ")}. Merge the base and re-read them \u2014 \`morpheus context refresh\` prints what landed.`
    });
  }
  const changedPublicApi = source.some((f) => /\/index\.ts$/.test(f));
  if (changedPublicApi && docs.length === 0) {
    findings.push({
      level: "warning",
      rule: "docs-with-api",
      message: "A public entry point changed but no documentation did."
    });
  }
  return findings;
}
function appWaiver(ctx, findings) {
  const { body, changedFiles: changedFiles3 } = ctx;
  if (ctx.author === DEPENDABOT_LOGIN) {
    if (isDependencyOnly(changedFiles3)) {
      return [
        {
          level: "waived",
          rule: "dependabot-contract",
          message: "human PR-body, visual-evidence, branch, and roadmap conventions waived for an exact Dependabot dependency-only change"
        }
      ];
    }
    findings.push({
      level: "error",
      rule: "dependabot-scope",
      message: "Dependabot changed a path outside the dependency manifest allowlist; refusing the bot waiver."
    });
  }
  if (ctx.author === MORPHEUS_SECURITY_LOGIN) {
    if (hasSecurityMarker(body) && isSecurityDependencyOnly(changedFiles3)) {
      return [{
        level: "waived",
        rule: "morpheus-security-contract",
        message: "human authoring and independent review waived for a marked Morpheus Security dependency-only change; branch protection remains mandatory"
      }];
    }
    if (hasSecurityMarker(body) && ctx.securityImportVerified === true) {
      return [{
        level: "waived",
        rule: "morpheus-security-import-contract",
        message: "exact-head Security candidate and independent Manager App review verified; only human authoring conventions waived"
      }];
    }
    findings.push({
      level: "error",
      rule: "morpheus-security-scope",
      message: "Morpheus Security PR is unmarked or changes a path outside the dependency manifest allowlist."
    });
  }
  return void 0;
}
function testsWithSource(body, source, tests) {
  const testsReason = waiverReason(body, "skip-tests");
  const testsWaived = testsReason !== null && isRealReason2(testsReason);
  if (source.length > 0 && tests.length === 0 && !testsWaived) {
    return [{
      level: "error",
      rule: "tests-with-source",
      message: `${source.length} source file(s) changed with no test changes. Add tests, or put "skip-tests: <reason>" in the PR body.` + (testsReason !== null ? `
    "${testsReason}" is not a reason \u2014 say why these changes cannot be tested.` : "")
    }];
  } else if (source.length > 0 && tests.length === 0 && testsWaived) {
    return [{
      level: "waived",
      rule: "tests-with-source",
      message: `tests waived \u2014 "${testsReason}"`
    }];
  }
  return [];
}
function bodySections(body) {
  const findings = [];
  if (!hasSection(body, "Test plan")) {
    findings.push({
      level: "error",
      rule: "test-plan",
      message: 'PR body needs a non-empty "## Test plan" section. For a local check, pass the GitHub body with MORPHEUS_PR_BODY.'
    });
  }
  if (!hasSection(body, "Open questions")) {
    findings.push({
      level: "warning",
      rule: "open-questions",
      message: 'No "## Open questions" section. Write "None" explicitly rather than omitting it.'
    });
  }
  return findings;
}
function reviewWaiver(body) {
  const findings = [];
  const reviewReason = waiverReason(visibleProse(body), "review-waived");
  if (reviewReason !== null && isRealReason2(reviewReason)) {
    findings.push({
      level: "waived",
      rule: "review-waived",
      message: `legacy agent-review delivery waived \u2014 "${reviewReason}". This does not waive the independent review: agent-reviewed and a review-record: line are still required.`
    });
  } else if (reviewReason !== null) {
    findings.push({
      level: "error",
      rule: "review-waived",
      message: `"review-waived: ${reviewReason}" is not a reason \u2014 the delivery check will refuse it. Say why merging without the review is right.`
    });
  }
  return findings;
}
function claimedWork(id, branch, changedFiles3, body) {
  const findings = [];
  const recordsReason = waiverReason(body, "records-only");
  const recordsWaived = recordsReason !== null && isRealReason2(recordsReason);
  if (id && hasNoSubstantiveChange(changedFiles3)) {
    if (!recordsWaived) {
      findings.push({
        level: "error",
        rule: "no-work-for-claimed-item",
        message: `"${branch}" claims ${id}, but this PR changes only records and board files \u2014 no work on ${id} itself. Merging it would mark ${id} shipped. Move the commits to a branch that stakes no id (e.g. "inbox-2026-07-29"), or put "records-only: <reason>" in the body if the deliverable really is the record.` + (recordsReason !== null ? `
    "${recordsReason}" is not a reason \u2014 say why the record is the deliverable.` : "")
      });
    } else {
      findings.push({
        level: "waived",
        rule: "no-work-for-claimed-item",
        message: `${id} ships on records alone \u2014 "${recordsReason}"`
      });
    }
  }
  return findings;
}
async function roadmapLinkage(ctx, id, branch, productDir) {
  const findings = [];
  const body = ctx.body;
  if (!id) {
    findings.push({
      level: "warning",
      rule: "branch-name",
      message: `Branch "${branch}" does not reference a roadmap item (expected mo-014-slug). Branches are derived, not typed: \`morpheus pm claim <ID>\` makes one from the id.`
    });
  } else {
    const { items } = await parseArtifact(productDir, "roadmap");
    const item = items.find((i) => i.data.id === id);
    if (!item) {
      findings.push({
        level: "error",
        rule: "roadmap-item-exists",
        message: `Branch references ${id}, but no such item exists in ${productDir}/roadmap/. Create it with \`morpheus pm new roadmap "<title>"\`, then \`morpheus pm claim\` the id it allocates \u2014 claiming derives the branch, so the two cannot disagree.`
      });
    } else {
      const held = new Set(item.data.issuesToKeepOpen);
      const missingClosures = item.data.issues.filter((issue) => !held.has(issue) && !closesIssue(body, issue));
      if (missingClosures.length) {
        findings.push({
          level: "error",
          rule: "issue-closure",
          message: `${id} declares GitHub issue${missingClosures.length === 1 ? "" : "s"} ${missingClosures.map((issue) => `#${issue}`).join(", ")}, but the PR body does not close ${missingClosures.length === 1 ? "it" : "them"}. Add ` + missingClosures.map((issue) => `"Closes #${issue}."`).join(" ") + " so GitHub closes the issue when this PR merges."
        });
      }
      for (const issue of held) {
        const sources = [body, ctx.title ?? "", ...ctx.commitMessages ?? []];
        if (ctx.commitMessages === null) {
          findings.push({
            level: "error",
            rule: "issue-history-unreadable",
            message: `${id} keeps #${issue} open, but PR commit messages could not be read. Check the PR head history before merging.`
          });
        }
        if (sources.some((text) => closingKeywordInText(text, issue))) {
          findings.push({
            level: "error",
            rule: "issue-kept-open",
            message: `${id} keeps #${issue} open for a later verifier. Remove the closing keyword and use "Refs #${issue}" so the PR merge cannot close it early.`
          });
        } else if (!referencesIssue(body, issue)) {
          findings.push({
            level: "error",
            rule: "issue-reference",
            message: `${id} keeps #${issue} open for a later verifier. Add "Refs #${issue}" to the PR body without a closing keyword.`
          });
        }
      }
      if (!["review", "shipped"].includes(item.data.status)) {
        findings.push({
          level: "error",
          rule: "roadmap-status",
          message: item.data.status === "blocked" ? `${id} is "blocked" and must keep its claimed branch for the partial work. Do not set it to "review" or merge this branch. Publish the block records on a branch that stakes no item (for example "inbox-<YYYY-MM-DD>").` : `${id} is "${item.data.status}" \u2014 set it to "review" when opening a PR, so the board does not lag the work.`
        });
      }
    }
  }
  return findings;
}
var MARK = {
  error: "\u2717",
  warning: "!",
  waived: "~"
};
function formatFindings(findings) {
  const waived = findings.filter((f) => f.level === "waived");
  const rest = findings.filter((f) => f.level !== "waived");
  if (rest.length === 0 && waived.length === 0) return "\u2713 PR conventions satisfied.";
  const lines = findings.map((f) => `${MARK[f.level]} [${f.rule}] ${f.message}`);
  if (rest.length === 0) {
    return [
      `\u2713 PR conventions satisfied \u2014 ${waived.length} waived.`,
      ...lines
    ].join("\n");
  }
  return lines.join("\n");
}

// src/review/local.ts
init_iso_datetime();
init_id();
init_schema();
var Sha = z5.string().regex(/^[a-f0-9]{40}$/);
var Text = z5.string().trim().min(8);
var Session = z5.string().trim().min(3);
var GlobalSession = /^(?:[a-z][a-z0-9-]*[:/])?(?:[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}|[0-9a-f]{16,})$/i;
var OpenCodeSession = /^ses_[0-9a-f]{12}[0-9A-Za-z]{14}$/;
var SessionPrefix = /^[a-z][a-z0-9-]*[:/]/i;
var TaskSession = /^\/root(?:\/[a-z0-9_]+)+$/;
var ReviewerSession = z5.string().trim().refine((value) => isGlobalSession(value) || TaskSession.test(value), "reviewerSession must be the runner-issued session id, not an author-chosen label");
function isGlobalSession(value) {
  return GlobalSession.test(value) || OpenCodeSession.test(value.replace(SessionPrefix, ""));
}
function bareSession(value) {
  const bare = value.replace(SessionPrefix, "");
  return OpenCodeSession.test(bare) ? bare : bare.toLowerCase();
}
var Path = z5.string().regex(/^(?!\/)(?!.*(?:^|\/)\.\.(?:\/|$))[^\s\\]+$/);
var Timing = z5.object({
  source: z5.enum(["runner", "clock"]),
  durationMs: z5.number().int().nonnegative(),
  evidence: Text
}).strict();
var FindingId = z5.string().trim().min(3);
var HumanAuthorization = z5.object({
  approvedBy: z5.string().trim().min(1),
  approvedAt: isoDatetimeWithOptionalSeconds({ offset: true }),
  reason: Text
}).strict();
var LegacyTurn = z5.object({
  outcome: z5.enum(["cleared", "incomplete", "blocked"]),
  reviewerSession: ReviewerSession.nullable(),
  elapsedMinutes: z5.number().positive().nullable(),
  timing: Timing.nullable(),
  evidence: Text,
  summary: Text,
  humanAuthorization: HumanAuthorization.optional(),
  findings: z5.array(z5.object({
    id: FindingId,
    severity: z5.enum(["minor", "substantive", "incidental"]),
    description: Text,
    paths: z5.array(Path).min(1)
  }).strict()).max(200)
}).strict();
var FollowUp = z5.object({
  reviewerSession: ReviewerSession,
  commit: Sha,
  base: Sha.optional(),
  scopeReason: Text.optional(),
  // A separate, explicit human decision is required for every ordinary turn beyond the automatic cap.
  humanAuthorization: HumanAuthorization.optional(),
  /**
   * Recorded when this turn's reviewer is a different session from the turn before it: why the
   * earlier reviewer did not continue (timed out, crashed, session lost), and the ids of every
   * finding recorded before this turn, all of which the fresh reviewer was given. A replacement
   * is allowed without anyone's approval; dropping what the earlier reviewer found is not.
   */
  handoff: z5.object({
    reason: Text,
    findings: z5.array(FindingId).max(200)
  }).strict().optional(),
  /**
   * The substantive findings a `blocked` turn rests on. Required when a fresh reviewer takes over
   * from it, so the findings a replaced reviewer blocked on are named, kept in the record and
   * handed over rather than lost with the session.
   */
  blockedOn: z5.array(FindingId).min(1).max(50).optional(),
  /** The narrow fourth-turn shape from the three-turn contract; still validated, no longer needed. */
  verification: z5.object({
    kind: z5.enum(["finding-fix", "late-test"]),
    paths: z5.array(Path).min(1).max(4),
    evidence: Text
  }).strict().optional(),
  /**
   * The one automatic finalization-only turn a pull request gets beyond the cap, attested by the
   * reviewer: the exact paths it covered, the evidence it checked, and its scope statement. It
   * exists so finishing an already-approved change does not cost a human decision, and it is
   * deliberately too narrow to approve new implementation.
   */
  finalization: z5.object({
    paths: z5.array(Path).min(1),
    evidence: Text,
    attestation: Text
  }).strict().optional(),
  outcome: z5.enum(["cleared", "incomplete", "blocked"]),
  elapsedMinutes: z5.number().nonnegative(),
  timing: Timing.optional(),
  summary: Text
}).strict();
var MAX_REVIEW_TURNS = 8;
var MAX_FOLLOW_UPS = MAX_REVIEW_TURNS - 1;
var VERIFICATION_TURN_INDEX = 2;
var FINAL_VERIFICATION_CEILING_MINUTES = 5;
var FINAL_VERIFICATION_NON_TEST_LINES = 40;
var FINAL_VERIFICATION_TEST_LINES = 80;
var FINALIZATION_CEILING_MINUTES = 5;
var NORMATIVE = /(?:^|\/)(?:AGENTS|CLAUDE)\.md$|(?:^|\/)morpheus\.json$|(?:^|\/)\.(?:github|ci|morpheus)\//i;
var ReviewRecord = z5.object({
  version: z5.union([z5.literal(1), z5.literal(2)]),
  base: Sha,
  reviewed: Sha,
  covered: Sha,
  authorSession: Session,
  reviewerSession: ReviewerSession,
  risk: z5.enum(["small", "normal", "high"]),
  elapsedMinutes: z5.number().nonnegative(),
  timing: Timing.optional(),
  extensionReason: Text.optional(),
  outcome: z5.enum(["complete", "incomplete", "blocked"]),
  /**
   * The initial turn's own verdict, when it was incomplete and a later turn (the same reviewer
   * resumed, or a fresh one) completed the review. `outcome` is the final verdict, so without this
   * the incomplete initial verdict would have to be rewritten rather than preserved.
   */
  initialOutcome: z5.literal("incomplete").optional(),
  summary: Text,
  /**
   * Project records the reviewer read while orienting, as it reported them. Optional so older
   * records stay valid; a record without it, or with an empty list, is reported, never refused.
   */
  contextRead: z5.array(Path).max(50).optional(),
  /** A chronological prefix retained before the newly measured, whole-change review. */
  legacyHistory: z5.object({
    archive: z5.object({ commit: Sha, path: Path }).strict(),
    reason: Text,
    turns: z5.array(LegacyTurn).min(1).max(20),
    handoff: z5.array(FindingId).max(200)
  }).strict().optional(),
  /** Needed when the new initial review is beyond the cap after counting the legacy prefix. */
  humanAuthorization: HumanAuthorization.optional(),
  /**
   * Hand-resolved trunk merges after coverage. A merge Git reproduces exactly needs no entry;
   * one an author resolved by hand carries unreviewed edits, so it is accepted only when named.
   */
  trunkIntegrations: z5.array(z5.object({ commit: Sha, reason: Text }).strict()).min(1).max(20).optional(),
  /**
   * Evidence records wrote under the 2026-09-16 documentation-only rule. Still parsed so those
   * records stay valid; no longer enforced, because every trunk merge is now verified the same way.
   */
  documentationIntegrations: z5.array(z5.object({
    base: Sha,
    commit: Sha,
    reason: Text,
    sources: z5.array(z5.object({
      commit: Sha,
      reviewRecord: z5.string().regex(/^\.agent\/worklog\/[A-Za-z0-9][A-Za-z0-9._-]*\.md$/)
    }).strict()).min(1).max(20)
  }).strict()).min(1).max(20).optional(),
  findings: z5.array(z5.object({
    id: Session,
    /**
     * The review turn that first raised it: 1 is the initial review, absent means 1. Only a handoff
     * reads it, to know which findings existed before a fresh reviewer took over.
     */
    turn: z5.number().int().min(1).optional(),
    /** Original 1-based turn in legacyHistory; turn still numbers the measured review sequence. */
    legacyTurn: z5.number().int().min(1).optional(),
    severity: z5.enum(["minor", "substantive", "incidental"]),
    description: Text,
    paths: z5.array(Path).min(1),
    disposition: z5.enum(["fixed", "disputed", "deferred", "open"]),
    response: Text,
    /** The roadmap item tracking a finding left deferred or open; a deferral without one rots. */
    roadmap: z5.string().regex(ROADMAP_ID).optional(),
    /**
     * Conditional clearance, set by the reviewer only: "fix it within these paths, run this
     * evidence, and it is clear" without another turn. The author records `conditionMet`.
     */
    condition: z5.object({ paths: z5.array(Path).min(1), evidence: Text }).strict().optional(),
    conditionMet: Text.optional()
  }).strict()),
  /** The single-follow-up shape records written under the two-turn contract still carry. */
  followUp: FollowUp.optional(),
  /** Follow-up turns in order; the last one must clear `covered`. */
  followUps: z5.array(FollowUp).min(1).max(20).optional()
}).strict().refine((record) => [record, ...record.followUps ?? [], ...record.followUp ? [record.followUp] : []].every((turn) => !TaskSession.test(turn.reviewerSession)) || isGlobalSession(record.authorSession), {
  message: "task-path reviewerSession requires the runner-issued parent session id in authorSession"
}).refine((record) => !(record.followUp && record.followUps), { message: "record follow-up turns as either followUp or followUps, not both" });
function followUpTurns(record) {
  return record.followUps ?? (record.followUp ? [record.followUp] : []);
}
function sameReviewer(a, b) {
  if (TaskSession.test(a) || TaskSession.test(b)) return a.trim() === b.trim();
  return bareSession(a) === bareSession(b);
}
function reviewerSessions(record) {
  const sessions = [];
  for (const turn of [record, ...followUpTurns(record)]) {
    if (!sessions.some((session) => sameReviewer(session, turn.reviewerSession))) sessions.push(turn.reviewerSession);
  }
  return sessions;
}
function coveredBase(record) {
  return followUpTurns(record).reduce((base, turn) => turn.base ?? base, record.base);
}
function conditionallyCleared(record) {
  return record.findings.filter((f) => f.condition && f.disposition === "fixed" && f.conditionMet).flatMap((f) => f.condition.paths);
}
function finalizationProblems(record, turn, worklog) {
  const conditioned = new Set(conditionallyCleared(record));
  return (turn.finalization?.paths ?? []).flatMap((path) => {
    if (NORMATIVE.test(path)) return [`${path} is normative policy; a change there needs a substantive review turn`];
    if (conditioned.has(path) || path === worklog) return [];
    if (path.endsWith(".md")) return [];
    return [`${path} is neither a conditioned path nor explanatory documentation; a finalization turn cannot cover it`];
  });
}
var REVIEW_BUDGET_MINUTES = { small: 10, normal: 15, high: 30 };
var TRIVIAL_DIFF_MAX_LINES = 20;
var TRIVIAL_DIFF_MAX_TEST_LINES = 40;
var TRIVIAL_DIFF_RECORDS = /^(?:\.agent\/worklog\/|hq\/product\/)/;
var TRIVIAL_DIFF_TESTS = /\.(?:test|spec)\.[A-Za-z0-9]+$|(?:^|\/)test_[^/]+\.py$|_test\.(?:py|go)$|Tests?\.(?:swift|kt|java)$/;
var TRIVIAL_DIFF_CONFIG = /\.(?:md|mdx|txt|ya?ml|json|jsonc|toml)$/i;
function trivialDiff(root, older, newer) {
  let lines = 0, tests = 0;
  const logic = [];
  for (const row of git2(root, ["diff", "--numstat", "-z", "--no-renames", older, newer, "--"]).split("\0").filter(Boolean)) {
    const [added, removed, file] = row.split("	");
    if (!file || TRIVIAL_DIFF_RECORDS.test(file)) continue;
    if (!/^\d+$/.test(added ?? "") || !/^\d+$/.test(removed ?? "")) return { trivial: false, reason: `${file} is binary and cannot be measured`, nonTestLines: lines, testLines: tests };
    const count = Number(added) + Number(removed);
    if (TRIVIAL_DIFF_TESTS.test(file)) {
      tests += count;
      continue;
    }
    lines += count;
    if (!TRIVIAL_DIFF_CONFIG.test(file)) logic.push(file);
  }
  const reason = `${lines} changed non-test lines (max ${TRIVIAL_DIFF_MAX_LINES}), ${tests} test lines (max ${TRIVIAL_DIFF_MAX_TEST_LINES})${logic.length ? `, source outside configuration and docs: ${logic.slice(0, 3).join(", ")}` : ""}`;
  return { trivial: lines <= TRIVIAL_DIFF_MAX_LINES && tests <= TRIVIAL_DIFF_MAX_TEST_LINES && !logic.length, reason, nonTestLines: lines, testLines: tests };
}
var REVIEW_FLOOR_RULE = "review-floor";
function floorWaiver(size) {
  return `waived: review floor (trivial diff: ${size.nonTestLines} non-test, ${size.testLines} test lines)`;
}
function reviewRequired(config) {
  const parsed = z5.object({ review: z5.object({ required: z5.boolean().optional() }).passthrough().optional() }).passthrough().parse(config);
  return parsed.review?.required ?? true;
}
function git2(root, args) {
  return execFileSync("git", args, { cwd: root, encoding: "utf8", stdio: ["ignore", "pipe", "pipe"], maxBuffer: 8 * 1024 * 1024 }).trim();
}
function isAncestor(root, older, newer) {
  try {
    git2(root, ["merge-base", "--is-ancestor", older, newer]);
    return true;
  } catch {
    return false;
  }
}
function parseReviewRecord(markdown) {
  const blocks = [...markdown.matchAll(/^```morpheus-review\r?\n([\s\S]*?)^```[ \t]*$/gm)];
  if (blocks.length !== 1) throw new Error("worklog needs exactly one morpheus-review JSON block");
  const record = ReviewRecord.parse(JSON.parse(blocks[0][1]));
  if (!visibleText(markdown.replace(blocks[0][0], "")).includes(record.summary)) {
    throw new Error("repeat the review summary as a visible paragraph outside the JSON block");
  }
  return record;
}
function validateReviewRecord(record, opts = {}) {
  const waivers = [];
  const turns = followUpTurns(record);
  checkSessionAndOutcome(record, turns);
  checkFindings(record);
  const historical = checkLegacyHistory(record);
  const substantive = record.findings.some((f) => f.severity === "substantive" && !historical.has(f.id));
  const unconditional = record.findings.some((f) => f.severity === "substantive" && !historical.has(f.id) && !(f.condition && f.disposition === "fixed" && f.conditionMet));
  checkTurnTimings(record, turns);
  checkSubstantiveResolved(record, turns, unconditional);
  const budget = REVIEW_BUDGET_MINUTES[record.risk];
  const multiplier = record.extensionReason ? 1.5 : 1;
  if (overrun({ outcome: record.initialOutcome ?? record.outcome, elapsedMinutes: record.elapsedMinutes }, budget * multiplier)) throw new Error("review exceeded its budget; record incomplete and escalate instead of claiming completion");
  checkTurnCount(turns, (record.legacyHistory?.turns.length ?? 0) + 1, record.humanAuthorization);
  const resumed = record.initialOutcome === "incomplete";
  if (resumed && !turns.length) throw new Error("an incomplete initial review needs a later turn that clears; resume the reviewer or start a fresh one with the earlier findings");
  const floor = checkReviewFloor(record, turns, resumed, opts.trivialChange);
  if (floor) waivers.push(floor);
  if (!substantive && !resumed && turns[0] && !turns[0].scopeReason) throw new Error("a follow-up after a clean initial review is a late correction and needs an explicit scope reason");
  checkHandoffs(record, turns);
  const finalization = checkFinalization(turns, resumed, unconditional);
  checkFinalVerification(record, turns, finalization, budget);
  checkTurnBudgets(record, turns, budget, opts.hasNewDeferral);
  return waivers;
}
function overrun(turn, ceiling) {
  return turn.outcome !== "incomplete" && turn.elapsedMinutes > ceiling;
}
function checkSessionAndOutcome(record, turns) {
  if ([record, ...turns].some((turn) => bareSession(record.authorSession) === bareSession(turn.reviewerSession))) throw new Error("reviewer must be a fresh independent session");
  if (record.outcome !== "complete") throw new Error(`review is ${record.outcome}; leave the PR open and disable auto-merge`);
}
function checkSubstantiveResolved(record, turns, unconditional) {
  if (unconditional && !turns.length) throw new Error("substantive findings require a follow-up review turn unless cleared under a recorded condition");
  if (record.findings.some((f) => f.severity === "substantive" && f.disposition !== "fixed" && f.disposition !== "disputed")) throw new Error("substantive findings cannot be deferred");
}
function checkFindings(record) {
  if (new Set(record.findings.map((f) => f.id)).size !== record.findings.length) throw new Error("finding IDs must be unique");
  if (record.findings.some((f) => f.severity !== "incidental" && f.disposition === "open")) throw new Error("unresolved finding");
  for (const f of record.findings) {
    if ((f.disposition === "deferred" || f.disposition === "open") && !f.roadmap) throw new Error(`finding ${f.id} is left ${f.disposition} without a roadmap item to track it`);
    if (f.condition && f.disposition === "fixed" && !f.conditionMet) throw new Error(`finding ${f.id} was cleared conditionally; record conditionMet with the evidence that was run`);
    if (f.conditionMet && !f.condition) throw new Error(`finding ${f.id} records conditionMet without a reviewer condition`);
  }
}
function checkTurnTimings(record, turns) {
  for (const turn of [record, ...turns]) {
    if (!turn.timing && record.version === 2) throw new Error("version 2 requires measured timing for the initial review and every follow-up");
    if (turn.timing && Math.abs(turn.elapsedMinutes - turn.timing.durationMs / 6e4) > 1e-9) {
      throw new Error("elapsedMinutes must equal timing.durationMs / 60000 without rounding; use the measured duration, never a reviewer estimate");
    }
    if (record.version === 2 && turn.timing?.durationMs === 0) {
      throw new Error("version 2 requires a positive measured duration for every turn; zero is the template placeholder");
    }
  }
}
function checkTurnCount(turns, ordinal = 1, authorization) {
  if (ordinal > MAX_REVIEW_TURNS && !authorization) throw new Error(`review turn ${ordinal} is beyond the ${MAX_REVIEW_TURNS} automatic turns; the recovery review needs explicit humanAuthorization`);
  for (const turn of turns) {
    if (turn.finalization) continue;
    ordinal += 1;
    if (ordinal > MAX_REVIEW_TURNS && !turn.humanAuthorization) {
      throw new Error(`review turn ${ordinal} is beyond the ${MAX_REVIEW_TURNS} automatic turns (the initial review counts); each ordinary turn beyond the cap needs explicit humanAuthorization`);
    }
  }
}
function checkLegacyHistory(record) {
  const history = record.legacyHistory;
  const retained = /* @__PURE__ */ new Set();
  if (!history) {
    if (record.findings.some((f) => f.legacyTurn)) throw new Error("legacyTurn requires legacyHistory");
    return retained;
  }
  if (record.version !== 2) throw new Error("legacy recovery requires a version 2 measured review");
  if (history.turns.at(-1).outcome === "cleared") throw new Error("legacy recovery requires an unfinished historical review");
  if (!history.turns.some((t) => t.reviewerSession === null || t.elapsedMinutes === null || t.timing === null)) throw new Error("known legacy provenance must use the ordinary review sequence");
  history.turns.forEach((turn, index2) => {
    checkLegacyTurn(record, turn, index2);
    for (const original of turn.findings) {
      if (retained.has(original.id)) throw new Error("record each legacy finding once at its original turn");
      retained.add(original.id);
      const current = record.findings.find((f) => f.id === original.id);
      if (!current || current.legacyTurn !== index2 + 1 || (current.turn ?? 1) !== 1 || current.severity !== original.severity || current.description !== original.description || JSON.stringify(current.paths) !== JSON.stringify(original.paths)) {
        throw new Error(`legacy finding ${original.id} must retain its original turn, severity, description and paths`);
      }
    }
  });
  const handed = new Set(history.handoff);
  if (handed.size !== history.handoff.length || handed.size !== retained.size || [...retained].some((id) => !handed.has(id))) throw new Error("legacy handoff must include every historical finding exactly once");
  if (record.findings.some((f) => f.legacyTurn && !retained.has(f.id))) throw new Error("legacyTurn must name a retained historical finding");
  if (record.reviewed !== record.covered && !followUpTurns(record).length) throw new Error("legacy recovery requires whole-change clearance of the integrated covered commit");
  return retained;
}
function checkLegacyTurn(record, turn, index2) {
  if (index2 >= MAX_REVIEW_TURNS && !turn.humanAuthorization) throw new Error("legacy turns beyond the automatic cap require their original humanAuthorization");
  if (turn.reviewerSession && sameReviewer(turn.reviewerSession, record.reviewerSession)) throw new Error("legacy recovery requires a fresh whole-change reviewer");
  if (turn.timing && (turn.timing.durationMs === 0 || turn.elapsedMinutes !== turn.timing.durationMs / 6e4)) throw new Error("legacy measured timing must agree with elapsedMinutes");
  if (turn.elapsedMinutes !== null && overrun({ outcome: turn.outcome, elapsedMinutes: turn.elapsedMinutes }, REVIEW_BUDGET_MINUTES[record.risk] * 1.5)) throw new Error("known legacy verdict exceeded the initial-review ceiling including its extension");
}
function checkLegacyArchive(root, record) {
  if (!record.legacyHistory) return;
  const { archive, ...history } = record.legacyHistory;
  if (!isAncestor(root, archive.commit, record.reviewed)) throw new Error("legacy archive must precede the fresh reviewed commit");
  const mode = git2(root, ["ls-tree", archive.commit, "--", archive.path]).split(" ")[0];
  if (mode !== "100644") throw new Error("legacy archive must be a regular committed JSON file");
  const saved = JSON.parse(git2(root, ["show", `${archive.commit}:${archive.path}`]));
  if (!isDeepStrictEqual(saved, history)) throw new Error("legacy history differs from its committed archive; preserve every turn, verdict and finding");
}
function checkReviewFloor(record, turns, resumed, trivialChange) {
  const rescuedByTurn = turns.some((turn) => !turn.finalization && turn.outcome === "cleared" && turn.elapsedMinutes >= 0.5);
  if (!(record.risk !== "small" && record.elapsedMinutes < 0.5 && !(resumed && rescuedByTurn))) return void 0;
  const measured = [record, ...turns].every((turn) => turn.elapsedMinutes > 0);
  const size = measured ? trivialChange?.() : void 0;
  if (size?.trivial) return floorWaiver(size);
  const why = size ? ` (not a trivial change: ${size.reason})` : "";
  if (!resumed) throw new Error(`an initial review under 30 seconds at normal or high risk is not a review; record it as initialOutcome incomplete, or record what was actually done${why}`);
  throw new Error(`an initial review under 30 seconds at normal or high risk needs a later turn of at least 30 seconds that clears${why}`);
}
function checkFinalization(turns, resumed, unconditional) {
  const finalizations = turns.filter((turn) => turn.finalization);
  if (finalizations.length > 1) throw new Error("a pull request gets one automatic finalization-only turn; record a second as an ordinary turn");
  const finalization = finalizations[0];
  if (!finalization) return void 0;
  const finalizationIndex = turns.indexOf(finalization);
  if (finalization.outcome !== "cleared") throw new Error(`a finalization turn that is ${finalization.outcome} leaves the pull request blocked; it cannot be recorded as finalization`);
  if (finalization.elapsedMinutes > FINALIZATION_CEILING_MINUTES) throw new Error(`a finalization turn is capped at ${FINALIZATION_CEILING_MINUTES} minutes; anything longer is a review and spends a turn`);
  if (!finalization.scopeReason) throw new Error("a finalization turn must name what it finalized in its scopeReason, so it cannot quietly become a new topic");
  const previous = turns[finalizationIndex - 1];
  const previousOutcome = previous?.outcome ?? (resumed ? "incomplete" : "cleared");
  if (previousOutcome !== "cleared") throw new Error(`a finalization turn only follows a cleared turn; the ${previousOutcome} turn before it leaves the pull request blocked`);
  if (unconditional && previous?.outcome !== "cleared") throw new Error("an automatic finalization turn cannot resolve substantive findings; an ordinary turn must clear them first");
  return finalization;
}
function checkFinalVerification(record, turns, finalization, budget) {
  const verifications = turns.filter((turn) => turn.verification);
  if (verifications.length > 1) throw new Error("only one automatic final verification turn is allowed");
  const verification = verifications[0];
  if (!verification) return;
  const index2 = turns.indexOf(verification);
  if (index2 !== VERIFICATION_TURN_INDEX || verification.humanAuthorization || verification.finalization) {
    throw new Error("automatic final verification is only the fourth ordinary turn");
  }
  if (finalization && turns.indexOf(finalization) < index2) {
    throw new Error("nothing follows finalization automatically");
  }
  if (index2 < 1 || turns[index2 - 1].outcome === "incomplete") {
    throw new Error("final verification cannot resume an incomplete review");
  }
  if (!verification.scopeReason || verification.outcome !== "cleared") {
    throw new Error("final verification needs a scope reason and a cleared outcome; unresolved concerns escalate");
  }
  if (verification.elapsedMinutes > FINAL_VERIFICATION_CEILING_MINUTES) {
    throw new Error(`final verification exceeded its ${FINAL_VERIFICATION_CEILING_MINUTES}-minute ceiling`);
  }
  const ordinaryMinutes = record.elapsedMinutes + turns.slice(0, index2 + 1).filter((turn) => !turn.finalization).reduce((sum, turn) => sum + turn.elapsedMinutes, 0);
  if (ordinaryMinutes > budget * 2) {
    throw new Error("final verification exceeded the cumulative two-initial-budget limit");
  }
}
function checkTurnBudgets(record, turns, budget, hasNewDeferral) {
  turns.forEach((turn, index2) => {
    const fresh = !sameReviewer(turn.reviewerSession, (turns[index2 - 1] ?? record).reviewerSession);
    const ceiling = fresh && !turn.finalization && !turn.verification ? budget : budget / 2;
    if (overrun(turn, ceiling)) throw new Error(fresh ? "a fresh reviewer's turn exceeded the initial-review budget; record it incomplete and continue with another turn" : "follow-up exceeded its budget; record it incomplete and continue with another turn instead of claiming a verdict");
    const next = turns[index2 + 1];
    if (!next) {
      if (turn.outcome !== "cleared") throw new Error("the final follow-up must clear the covered commit");
      const coversLast = turn.commit === record.covered || conditionallyCleared(record).length > 0 || hasNewDeferral?.(turn.commit);
      if (!coversLast) throw new Error("the final follow-up must clear the covered commit");
    } else if (turn.outcome === "cleared" && !next.scopeReason) {
      throw new Error("a turn after a cleared turn is a late correction and needs an explicit scope reason; otherwise a turn follows only a blocked or incomplete one");
    }
  });
}
function checkHandoffs(record, turns) {
  const ids = new Map(record.findings.map((f) => [f.id, f]));
  const turnCount = turns.length + 1;
  for (const f of record.findings) {
    if ((f.turn ?? 1) > turnCount) throw new Error(`finding ${f.id} names turn ${f.turn}, but the record has ${turnCount} turn${turnCount === 1 ? "" : "s"}`);
  }
  turns.forEach((turn, index2) => {
    const number = index2 + 2;
    const previous = turns[index2 - 1] ?? record;
    checkBlockedOn(ids, turn, number);
    if (sameReviewer(turn.reviewerSession, previous.reviewerSession)) {
      if (turn.handoff) throw new Error(`turn ${number} records a handoff but uses the same reviewer session as the turn before it`);
      return;
    }
    checkHandoff(record, turns, turn, index2);
  });
}
function checkBlockedOn(ids, turn, number) {
  if (!turn.blockedOn) return;
  if (turn.outcome !== "blocked") throw new Error(`turn ${number} records blockedOn but returned ${turn.outcome}`);
  for (const id of turn.blockedOn) {
    const finding = ids.get(id);
    if (!finding) throw new Error(`turn ${number} blocked on finding ${id}, which is not in the record; a reviewer's blocking findings are never dropped`);
    if (finding.severity !== "substantive") throw new Error(`turn ${number} blocked on ${id}, a ${finding.severity} finding; only substantive findings block`);
    if ((finding.turn ?? 1) > number) throw new Error(`turn ${number} blocked on ${id}, which a later turn raised`);
  }
}
function checkHandoff(record, turns, turn, index2) {
  const number = index2 + 2;
  if (!turn.handoff) throw new Error(`turn ${number} is taken by a fresh reviewer session; record handoff { reason, findings } naming every earlier finding it was given`);
  const unnamed = turns.slice(0, index2).findIndex((earlier2) => earlier2.outcome === "blocked" && !earlier2.blockedOn?.length);
  if (unnamed >= 0) {
    throw new Error(`the blocked turn ${unnamed + 2} must name its substantive findings in blockedOn when a fresh reviewer takes over at turn ${number}`);
  }
  const earlier = record.findings.filter((f) => (f.turn ?? 1) < number).map((f) => f.id);
  const given = new Set(turn.handoff.findings);
  const dropped = earlier.filter((id) => !given.has(id));
  if (dropped.length) throw new Error(`the fresh reviewer at turn ${number} was not given earlier finding${dropped.length === 1 ? "" : "s"} ${dropped.join(", ")}; every earlier finding goes to the fresh reviewer`);
  const unknown = [...given].filter((id) => !earlier.includes(id));
  if (unknown.length) throw new Error(`the handoff at turn ${number} names ${unknown.join(", ")}, which ${unknown.length === 1 ? "is not an earlier finding" : "are not earlier findings"} in this record; a finding given to a reviewer stays in the record`);
}
function changedPaths(root, older, newer) {
  return git2(root, ["diff", "--name-only", "-z", "--no-renames", older, newer, "--"]).split("\0").filter(Boolean);
}
var ROADMAP_DIR = "hq/product/roadmap/";
function committedRoadmapPath(root, commit, id) {
  const entries = git2(root, ["ls-tree", "-r", "-z", commit, "--", ROADMAP_DIR]).split("\0").filter(Boolean);
  for (const entry of entries) {
    const match = /^100644 blob [a-f0-9]{40}\t(.+)$/.exec(entry);
    if (!match) continue;
    const path = match[1];
    const name = path.startsWith(ROADMAP_DIR) ? path.slice(ROADMAP_DIR.length) : "";
    if (!name || name.includes("/") || !(name === `${id}.md` || name.startsWith(`${id}-`) && name.endsWith(".md"))) continue;
    try {
      const parsed = RoadmapItem.safeParse(matter2(git2(root, ["show", `${commit}:${path}`])).data);
      if (parsed.success && parsed.data.id === id) return path;
    } catch {
    }
  }
  return null;
}
function addedByAuthor(root, from, to, path) {
  let previous = from;
  for (const commit of git2(root, ["rev-list", "--first-parent", "--reverse", `${from}..${to}`]).split("\n").filter(Boolean)) {
    const had = git2(root, ["ls-tree", previous, "--", path]);
    const has = git2(root, ["ls-tree", commit, "--", path]);
    if (!had && has) return git2(root, ["show", "-s", "--format=%P", commit]).split(" ").length === 1;
    previous = commit;
  }
  return false;
}
function newlyFiledDeferralPaths(root, record, from, to) {
  const ids = new Set(record.findings.filter((f) => f.disposition === "deferred" || f.disposition === "open").map((f) => f.roadmap).filter((id) => Boolean(id)));
  return [...ids].flatMap((id) => {
    const path = committedRoadmapPath(root, to, id);
    if (!path || committedRoadmapPath(root, from, id)) return [];
    return !git2(root, ["ls-tree", from, "--", path]) && addedByAuthor(root, from, to, path) ? [path] : [];
  });
}
function exactMerge(root, commit, parents) {
  let expected = "";
  try {
    expected = git2(root, ["merge-tree", "--write-tree", parents[0], parents[1]]);
  } catch {
    return false;
  }
  return /^[a-f0-9]{40}$/.test(expected) && git2(root, ["rev-parse", `${commit}^{tree}`]) === expected;
}
function verifyUncoveredCommits(root, record, from, to, trunk, allowed, refusal) {
  const named = new Map((record.trunkIntegrations ?? []).map((entry) => [entry.commit, entry]));
  const accepted = /* @__PURE__ */ new Set();
  for (const commit of git2(root, ["rev-list", "--first-parent", "--reverse", `${from}..${to}`]).split("\n").filter(Boolean)) {
    const parents = git2(root, ["show", "-s", "--format=%P", commit]).split(" ");
    if (parents.length === 2) {
      if (!isAncestor(root, parents[1], trunk)) throw new Error("a merge after review coverage may bring in trunk only");
      if (!exactMerge(root, commit, parents) && !named.has(commit)) {
        throw new Error("a hand-resolved trunk merge after review coverage must be named in trunkIntegrations with its reason");
      }
      accepted.add(commit);
      continue;
    }
    if (parents.length !== 1) throw new Error("only two-parent trunk merges are accepted after review coverage");
    if (changedPaths(root, parents[0], commit).some((p) => !allowed.has(p))) throw new Error(refusal);
  }
  return accepted;
}
var FINAL_VERIFICATION_POLICY = /^(?:architecture\.md|docs\/runbooks\/independent-review\.md|\.agent\/decisions\.md)$/i;
function verifyFinalVerification(root, record, turn, from, trunk, worklog) {
  const attested = checkAttestedPaths(record, turn.verification);
  verifyUncoveredCommits(root, record, from, turn.commit, trunk, /* @__PURE__ */ new Set([worklog, ...attested]), "final verification changed a path outside its attested scope");
  const { changed, testLines, nonTestLines } = authorDiffSize(root, from, turn.commit, worklog);
  if (changed.size === 0 || changed.size > 4 || changed.size !== attested.size || [...changed].some((path) => !attested.has(path))) {
    throw new Error("final verification must attest exactly one to four changed paths");
  }
  if (testLines > FINAL_VERIFICATION_TEST_LINES || nonTestLines > FINAL_VERIFICATION_NON_TEST_LINES) {
    throw new Error(`final verification exceeds the ${FINAL_VERIFICATION_TEST_LINES} test-line or ${FINAL_VERIFICATION_NON_TEST_LINES} non-test-line limit`);
  }
}
function checkAttestedPaths(record, scope2) {
  const attested = new Set(scope2.paths);
  const allowedFindings = new Set(record.findings.filter((f) => f.disposition === "fixed").flatMap((f) => f.paths));
  for (const path of attested) {
    if (NORMATIVE.test(path) || FINAL_VERIFICATION_POLICY.test(path)) throw new Error(`final verification cannot cover normative policy: ${path}`);
    if (scope2.kind === "late-test" && !TRIVIAL_DIFF_TESTS.test(path)) throw new Error(`late-test verification can cover test files only: ${path}`);
    if (scope2.kind === "finding-fix" && !TRIVIAL_DIFF_TESTS.test(path) && !allowedFindings.has(path)) {
      throw new Error(`finding-fix verification needs a previously recorded finding path: ${path}`);
    }
  }
  return attested;
}
function authorDiffSize(root, from, to, worklog) {
  const changed = /* @__PURE__ */ new Set();
  let testLines = 0, nonTestLines = 0;
  for (const commit of git2(root, ["rev-list", "--first-parent", "--reverse", `${from}..${to}`]).split("\n").filter(Boolean)) {
    const parents = git2(root, ["show", "-s", "--format=%P", commit]).split(" ");
    if (parents.length !== 1) continue;
    for (const line of git2(root, ["diff", "--numstat", "--no-renames", parents[0], commit, "--"]).split("\n").filter(Boolean)) {
      const match = /^(\d+|-)\t(\d+|-)\t(.+)$/.exec(line);
      if (!match || match[1] === "-" || match[2] === "-") throw new Error("final verification cannot cover binary or unmeasurable changes");
      const path = match[3];
      if (path === worklog) continue;
      changed.add(path);
      const lines = Number(match[1]) + Number(match[2]);
      if (TRIVIAL_DIFF_TESTS.test(path)) testLines += lines;
      else nonTestLines += lines;
    }
  }
  return { changed, testLines, nonTestLines };
}
function trunkMerges(root, from, to, trunk) {
  return git2(root, ["rev-list", "--first-parent", "--merges", `${from}..${to}`]).split("\n").filter(Boolean).filter((commit) => {
    const parents = git2(root, ["show", "-s", "--format=%P", commit]).split(" ");
    return parents.length === 2 && isAncestor(root, parents[1], trunk);
  });
}
function committedConfig(root, commit) {
  try {
    git2(root, ["cat-file", "-e", `${commit}^{commit}`]);
  } catch {
    throw new Error(`commit ${commit} is not in this checkout, so committed review configuration cannot be read. Fetch it (git fetch origin ${commit}) or check out with full history, then re-run.`);
  }
  if (!git2(root, ["ls-tree", "--name-only", commit, "--", "morpheus.json"])) return {};
  const text = git2(root, ["show", `${commit}:morpheus.json`]);
  try {
    return JSON.parse(text);
  } catch (error) {
    throw new Error(`morpheus.json at ${commit.slice(0, 12)} is not valid JSON: ${error instanceof Error ? error.message : String(error)}`);
  }
}
function resolveReviewBase(root, base) {
  const ref = base.startsWith("origin/") ? `refs/remotes/${base}` : base;
  try {
    return ref.startsWith("refs/remotes/") ? git2(root, ["show-ref", "--verify", "--hash", ref]) : git2(root, ["rev-parse", "--verify", "--end-of-options", `${ref}^{commit}`]);
  } catch {
    throw new Error(`commit ${base} is not in this checkout. Fetch the trusted target branch and re-run.`);
  }
}
function reviewRequiredAtBase(root, base, head) {
  const required = reviewRequired(committedConfig(root, base));
  reviewRequired(committedConfig(root, head));
  return required;
}
var MISSING_LABEL = "agent-reviewed label is not applied, so the PR is not marked merge-ready. Review record validation was not run. Apply the label once independent review covers the current head; leave it absent while a correction or follow-up is pending. While review is under way, keep the PR a draft (gh pr ready --undo): conventions then wait, unreported, until it is labelled or marked ready.";
var MISSING_CONTEXT_READ = "review record has no contextRead: the reviewer should orient with the Morpheus Context MCP and report the records it read";
function checkLocalReview(opts) {
  try {
    const base = resolveReviewBase(opts.root, opts.base);
    if (!reviewRequiredAtBase(opts.root, base, opts.head)) return [{ level: "waived", rule: "agent-review", message: "independent review disabled by project review.required=false" }];
    if (!opts.labels.includes("agent-reviewed")) throw new Error(MISSING_LABEL);
    const { record, waivers } = verifyReviewRecord({ root: opts.root, path: reviewRecordLine(opts.body), head: opts.head, base });
    const findings = waivers.map((message) => ({ level: "waived", rule: REVIEW_FLOOR_RULE, message }));
    if (!record.contextRead?.length) findings.push({ level: "warning", rule: "review-context", message: MISSING_CONTEXT_READ });
    return findings;
  } catch (error) {
    return [{ level: "error", rule: "agent-review", message: error instanceof Error ? error.message : String(error) }];
  }
}
function reviewRecordLine(body) {
  const lines = [...visibleProse(body).matchAll(/^review-record:[ \t]*(\S+)[ \t]*$/gm)];
  if (lines.length !== 1) throw new Error("PR body needs one visible review-record: .agent/worklog/<task>.md line");
  return lines[0][1];
}
function verifyReviewRecord(opts) {
  const path = opts.path;
  if (!/^\.agent\/worklog\/[A-Za-z0-9][A-Za-z0-9._-]*\.md$/.test(path)) throw new Error("review-record must name a worklog Markdown file");
  const mode = git2(opts.root, ["ls-tree", opts.head, "--", path]).split(" ")[0];
  if (mode !== "100644") throw new Error("review worklog must be a regular committed file");
  const record = parseReviewRecord(git2(opts.root, ["show", `${opts.head}:${path}`]));
  checkLegacyArchive(opts.root, record);
  const waivers = validateReviewRecord(record, {
    trivialChange: () => {
      try {
        return trivialDiff(opts.root, record.base, record.covered);
      } catch {
        return { trivial: false, reason: "the reviewed range could not be measured", nonTestLines: 0, testLines: 0 };
      }
    },
    hasNewDeferral: (from) => isAncestor(opts.root, from, record.covered) && newlyFiledDeferralPaths(opts.root, record, from, record.covered).length > 0
  });
  checkFreshReviewer(opts.root, record, path, opts.head);
  checkTrackedDeferrals(opts.root, record, opts.head);
  checkRecordChain(opts, record);
  const merges = coveredMerges(opts, record, path);
  if (followUpTurns(record).length) for (const commit of trunkMerges(opts.root, record.reviewed, record.covered, opts.base)) merges.add(commit);
  const stray = (record.trunkIntegrations ?? []).find((entry) => !merges.has(entry.commit));
  if (stray) throw new Error("trunkIntegrations names a commit that is not a trunk merge on this branch after review");
  return { record, waivers };
}
function checkRecordChain(opts, record) {
  for (const [older, newer, olderName, newerName] of [[record.base, record.reviewed, "base", "reviewed"], [record.reviewed, record.covered, "reviewed", "covered"], [record.covered, opts.head, "covered", "the PR head"]]) {
    if (!isAncestor(opts.root, older, newer)) throw new Error(`record ${olderName} ${older.slice(0, 12)} is not an ancestor of ${newerName} ${newer.slice(0, 12)} on this branch (or is not in this checkout); base, reviewed, covered and the head must form one chain`);
  }
  checkFollowUpChain(opts.root, record);
  if (!isAncestor(opts.root, coveredBase(record), git2(opts.root, ["merge-base", opts.base, opts.head]))) {
    throw new Error("the recorded review base must precede the PR's merge base with trunk; reconcile the base and coverage explicitly");
  }
}
function coveredMerges(opts, record, path) {
  const merges = /* @__PURE__ */ new Set(), add = (commits) => {
    for (const commit of commits) merges.add(commit);
  };
  const turns = followUpTurns(record);
  const conditional = conditionallyCleared(record);
  if (!turns.length && record.reviewed !== record.covered) {
    const allowed = /* @__PURE__ */ new Set([path, ...conditional, ...newlyFiledDeferralPaths(opts.root, record, record.reviewed, record.covered), ...record.findings.filter((f) => f.severity === "minor" && f.disposition === "fixed").flatMap((f) => f.paths)]);
    add(verifyUncoveredCommits(opts.root, record, record.reviewed, record.covered, opts.base, allowed, "author-only fixes exceed the minor finding paths and reviewer conditions; review coverage must be renewed explicitly"));
  }
  const last = turns[turns.length - 1];
  if (last && last.commit !== record.covered) {
    if (!isAncestor(opts.root, last.commit, record.covered)) throw new Error("the final follow-up must clear the covered commit");
    add(verifyUncoveredCommits(opts.root, record, last.commit, record.covered, opts.base, /* @__PURE__ */ new Set([path, ...conditional, ...newlyFiledDeferralPaths(opts.root, record, last.commit, record.covered)]), "author fixes after the final follow-up exceed the reviewer's recorded conditions"));
  }
  for (const [index2, turn] of turns.entries()) {
    if (!turn.finalization) continue;
    const problems = finalizationProblems(record, turn, path);
    if (problems.length) throw new Error(`finalization turn is out of scope: ${problems.join("; ")}`);
    const from = turns[index2 - 1]?.commit ?? record.reviewed;
    add(verifyUncoveredCommits(opts.root, record, from, turn.commit, opts.base, /* @__PURE__ */ new Set([path, ...conditional, ...turn.finalization.paths]), "a finalization turn may cover only the review record, previously conditioned paths and the explanatory documentation it attested"));
  }
  for (const [index2, turn] of turns.entries()) {
    if (turn.verification) verifyFinalVerification(opts.root, record, turn, turns[index2 - 1]?.commit ?? record.reviewed, opts.base, path);
  }
  add(verifyUncoveredCommits(opts.root, record, record.covered, opts.head, opts.base, /* @__PURE__ */ new Set([path]), "changes after covered commit invalidate review (only its worklog and trunk merges may follow)"));
  return merges;
}
function checkFreshReviewer(root, record, worklog, head) {
  for (const session of reviewerSessions(record)) {
    const other = reusedIn(root, record.authorSession, session, worklog, head);
    if (other) throw new Error(`reviewer session ${session} already appears in ${other}; every review needs a fresh reviewer session`);
  }
}
function reusedIn(root, authorSession, session, worklog, head) {
  const bare = bareSession(session);
  let hits = [];
  try {
    hits = git2(root, ["grep", "-l", ...OpenCodeSession.test(bare) ? [] : ["-i"], "-F", bare, head, "--", ".agent/worklog"]).split("\n").filter(Boolean);
  } catch {
    hits = [];
  }
  return hits.map((hit) => hit.replace(/^[^:]*:/, "")).find((p) => {
    if (p === worklog) return false;
    if (!TaskSession.test(session)) return true;
    const markdown = git2(root, ["show", `${head}:${p}`]);
    return [...markdown.matchAll(/^```morpheus-review\r?\n([\s\S]*?)^```[ \t]*$/gm)].some((block) => {
      let previous;
      try {
        previous = JSON.parse(block[1]);
      } catch {
        return false;
      }
      const turn = z5.object({ reviewerSession: z5.string().trim() }).passthrough();
      const identity = z5.object({ authorSession: z5.string().trim(), reviewerSession: z5.string().trim(), followUp: turn.optional(), followUps: z5.array(turn).optional() }).passthrough().safeParse(previous);
      if (!identity.success || bareSession(identity.data.authorSession) !== bareSession(authorSession)) return false;
      const sessions = [identity.data.reviewerSession, identity.data.followUp?.reviewerSession, ...(identity.data.followUps ?? []).map((t) => t.reviewerSession)];
      return sessions.some((s) => s === session.trim());
    });
  });
}
function checkTrackedDeferrals(root, record, head) {
  const ids = [...new Set(record.findings.map((f) => f.roadmap).filter((id) => Boolean(id)))];
  if (!ids.length) return;
  for (const id of ids) {
    if (!committedRoadmapPath(root, head, id)) throw new Error(`finding tracked by ${id}, but no such roadmap item exists on this branch; file it with pm new`);
  }
}
function checkFollowUpChain(root, record) {
  let previousCommit = record.reviewed;
  let previousBase = record.base;
  for (const turn of followUpTurns(record)) {
    if (!isAncestor(root, previousCommit, turn.commit)) throw new Error("follow-up turns must be recorded in commit order, each covering a descendant of the last");
    if (turn.base) {
      if (!turn.scopeReason) throw new Error("base integration requires an explicit follow-up scope reason");
      if (!isAncestor(root, previousBase, turn.base) || !isAncestor(root, turn.base, turn.commit)) throw new Error("a follow-up base must move forward along trunk and precede that turn's commit");
      previousBase = turn.base;
    }
    previousCommit = turn.commit;
  }
}

// src/review/manager.ts
import { z as z7 } from "zod";

// src/gh-manager/policy.ts
import { z as z6 } from "zod";
var GH_MANAGER_LOGIN = "morpheus-gh-manager[bot]";
var GH_MANAGER_POLICY_PATH = ".github/morpheus-gh-manager.json";
var MANAGER_REVIEWED_LABEL = "manager-reviewed";
var Actions = z6.object({
  /** Enable auto-merge on a reviewed, green pull request. */
  merge: z6.boolean().default(true),
  /** Resolve conflicts and fix failing checks. */
  repair: z6.boolean().default(true),
  /** Conduct the manager review and fix its findings in the same session. */
  review: z6.boolean().default(true),
  /** Mark a draft ready when the work reads as complete. */
  undraft: z6.boolean().default(true),
  /**
   * Give a quiet draft or WIP pull request one read-only session that classifies it as ready,
   * incomplete (a handoff for another agent) or dormant. Off restores the plain skip.
   */
  triage: z6.boolean().default(true),
  /** Close a pull request other work made obsolete. */
  close: z6.boolean().default(true)
}).strict();
var GhManagerPolicy = z6.object({
  version: z6.literal(1),
  enabled: z6.boolean().default(true),
  /**
   * Hours a head commit must have sat untouched before the manager acts. An
   * authoring session may still be driving the branch, and two authors on one
   * branch is the collision the worktree rule exists to prevent.
   */
  quietHours: z6.number().min(0).max(24 * 14).default(24),
  /**
   * Hours a draft or WIP pull request must have sat untouched before it is triaged. Triage never
   * merges a draft: at most it marks a plain draft ready, and the ordinary path then decides. A
   * rescued `wip/trunk-*` draft is not triaged; it ages out on `RESCUE_MAX_AGE_DAYS` (sweep.ts).
   */
  draftQuietHours: z6.number().min(0).max(24 * 30).default(48),
  /** Model sessions per run. Each one spends subscription usage and runner minutes. */
  maxSessionsPerRun: z6.number().int().min(0).max(20).default(4),
  /** Sessions the manager may spend on one pull request before it stops and asks a human. */
  maxAttemptsPerPullRequest: z6.number().int().min(1).max(5).default(2),
  /**
   * Send a reviewed, green pull request through a session before merging it, instead of
   * enabling auto-merge from the sweep. For a project whose authors deliberately leave finished
   * work open for a human to merge or redirect: only something that reads the pull request can
   * tell that from one whose author simply left.
   */
  sessionBeforeMerge: z6.boolean().default(false),
  /** Days after a stale warning before an unanswered pull request is closed. */
  closeGraceDays: z6.number().int().min(1).max(90).default(7),
  /** Extra path prefixes, beyond the normative set, that the manager must leave to a human. */
  // Plain repository-relative prefixes. A leading slash, `./` or a glob would pass a looser
  // schema and then match nothing, protecting nothing in silence.
  protectedPaths: z6.array(z6.string().regex(/^(?!\.{0,2}\/)(?!.*(?:^|\/)\.\.?(?:\/|$))[A-Za-z0-9._/-]+$/, "must be a repository-relative path prefix without globs")).max(50).default([]),
  model: z6.string().trim().regex(/^claude-[a-z0-9.-]+$/).default("claude-opus-5-5"),
  actions: Actions.default(() => Actions.parse({}))
}).strict();
function parsePolicy(raw) {
  return GhManagerPolicy.parse(JSON.parse(raw));
}
function humanGatedPaths(paths2, policy) {
  return paths2.filter((path) => NORMATIVE.test(path) || policy.protectedPaths.some((prefix) => path === prefix || path.startsWith(prefix.endsWith("/") ? prefix : `${prefix}/`)));
}

// src/review/manager.ts
var Sha2 = z7.string().regex(/^[a-f0-9]{40}$/);
var Text2 = z7.string().trim().min(8);
var Path2 = z7.string().regex(/^(?!\/)(?!.*(?:^|\/)\.\.(?:\/|$))[^\s\\]+$/);
var ManagerReviewRecord = z7.object({
  version: z7.literal(1),
  /** The operations run that conducted the review, as the runner reports it. */
  managerSession: Text2,
  /** The head the manager reviewed, after integrating trunk if it had to. */
  reviewed: Sha2,
  /** The last commit of the manager's own fixes; equals `reviewed` when it changed nothing. */
  covered: Sha2,
  /** What the manager found when it read the reviews already on record. */
  priorReview: z7.object({
    state: z7.enum(["none", "complete", "stalled", "exhausted", "invalid"]),
    note: Text2
  }).strict(),
  findings: z7.array(z7.object({
    id: z7.string().trim().min(3),
    severity: z7.enum(["minor", "substantive", "incidental"]),
    description: Text2,
    paths: z7.array(Path2).min(1),
    /** `noted` is for an incidental finding only: a pre-existing problem this change did not cause. */
    disposition: z7.enum(["fixed", "noted"]),
    response: Text2
  }).strict()).max(50),
  /** Hand-resolved trunk merges after `reviewed`; an exact merge needs no entry. */
  trunkIntegrations: z7.array(z7.object({ commit: Sha2, reason: Text2 }).strict()).min(1).max(20).optional(),
  outcome: z7.enum(["cleared", "escalated"]),
  summary: Text2
}).strict();
var FENCE = /^```morpheus-manager-review\r?\n([\s\S]*?)^```[ \t]*$/gm;
function parseManagerReviewRecord(markdown) {
  const blocks = [...markdown.matchAll(FENCE)];
  if (blocks.length !== 1) throw new Error("worklog needs exactly one morpheus-manager-review JSON block");
  const record = ManagerReviewRecord.parse(JSON.parse(blocks[0][1]));
  if (!visibleText(markdown.replace(blocks[0][0], "")).includes(record.summary)) {
    throw new Error("repeat the manager review summary as a visible paragraph outside the JSON block");
  }
  return record;
}
function validateManagerReviewRecord(record) {
  if (record.outcome !== "cleared") throw new Error(`manager review is ${record.outcome}; the pull request stays open for a human`);
  if (new Set(record.findings.map((f) => f.id)).size !== record.findings.length) throw new Error("finding IDs must be unique");
  for (const finding of record.findings) {
    if (finding.severity !== "incidental" && finding.disposition !== "fixed") throw new Error(`finding ${finding.id} is ${finding.severity} and not fixed; the manager fixes what it finds or escalates`);
  }
}
function usesManagerReview(labels) {
  return labels.includes(MANAGER_REVIEWED_LABEL);
}
function assertManagerClearance(opts) {
  if (opts.labelActor !== GH_MANAGER_LOGIN) {
    throw new Error(`${MANAGER_REVIEWED_LABEL} must be applied by ${GH_MANAGER_LOGIN}; it was applied by ${opts.labelActor ?? "an actor that could not be determined"}. Remove it and use the ordinary independent review.`);
  }
  if (!opts.clearedHead || !/^[a-f0-9]{40}$/.test(opts.clearedHead)) {
    throw new Error(`no clearance from ${GH_MANAGER_LOGIN} could be read for this pull request; the label alone does not clear it`);
  }
  if (!isAncestor(opts.root, opts.clearedHead, opts.head)) throw new Error("the head the GitHub Manager cleared is not an ancestor of this pull request's head; the branch was rewritten after clearance");
  verifyUncoveredCommits(opts.root, {}, opts.clearedHead, opts.head, opts.base, /* @__PURE__ */ new Set(), "commits were pushed after the GitHub Manager cleared this pull request; its clearance covers the head it reviewed and exact trunk merges only");
}
function readManagerRecord(opts) {
  const lines = [...visibleProse(opts.body).matchAll(/^manager-review-record:[ \t]*(\S+)[ \t]*$/gm)];
  if (lines.length !== 1) throw new Error("PR body needs one visible manager-review-record: .agent/worklog/<task>.md line");
  const path = lines[0][1];
  if (!/^\.agent\/worklog\/[A-Za-z0-9][A-Za-z0-9._-]*\.md$/.test(path)) throw new Error("manager-review-record must name a worklog Markdown file");
  const mode = git2(opts.root, ["ls-tree", opts.head, "--", path]).split(" ")[0];
  if (mode !== "100644") throw new Error("manager review worklog must be a regular committed file");
  const record = parseManagerReviewRecord(git2(opts.root, ["show", `${opts.head}:${path}`]));
  validateManagerReviewRecord(record);
  return { record, path };
}
function assertManagerScope(opts, record) {
  const fork = git2(opts.root, ["merge-base", opts.base, opts.head]);
  for (const [older, newer] of [[record.reviewed, record.covered], [record.covered, opts.clearedHead], [opts.clearedHead, opts.head]]) {
    if (!isAncestor(opts.root, older, newer)) throw new Error("reviewed, covered and the pull request head must form an ancestor chain");
  }
  if (isAncestor(opts.root, record.reviewed, fork)) throw new Error("the reviewed commit is trunk history, not this pull request's work");
  const gated = humanGatedPaths(changedPaths(opts.root, fork, opts.head), managerPolicy(opts.root, opts.base));
  if (gated.length) {
    throw new Error(`the manager cannot clear a change to policy a project is operated by, or to a protected path: ${gated.slice(0, 5).join(", ")}${gated.length > 5 ? ` (+${gated.length - 5} more)` : ""}. This needs the ordinary independent review or a human.`);
  }
}
function checkManagerReview(opts) {
  try {
    opts = { ...opts, base: resolveReviewBase(opts.root, opts.base) };
    if (!reviewRequiredAtBase(opts.root, opts.base, opts.head)) return [{ level: "waived", rule: "agent-review", message: "independent review disabled by project review.required=false" }];
    assertManagerClearance(opts);
    const { record, path } = readManagerRecord(opts);
    assertManagerScope(opts, record);
    const merges = /* @__PURE__ */ new Set();
    const fixPaths = /* @__PURE__ */ new Set([path, ...record.findings.filter((f) => f.disposition === "fixed").flatMap((f) => f.paths)]);
    for (const commit of verifyUncoveredCommits(opts.root, record, record.reviewed, record.covered, opts.base, fixPaths, "the manager's fix commits touch paths no fixed finding names; every change it makes must be recorded as a finding")) merges.add(commit);
    for (const commit of verifyUncoveredCommits(opts.root, record, record.covered, opts.head, opts.base, /* @__PURE__ */ new Set([path]), "changes after the covered commit invalidate the manager review (only its worklog and trunk merges may follow)")) merges.add(commit);
    const stray = (record.trunkIntegrations ?? []).find((entry) => !merges.has(entry.commit));
    if (stray) throw new Error("trunkIntegrations names a commit that is not a trunk merge on this branch after review");
    const fixed = record.findings.filter((f) => f.disposition === "fixed").length;
    return [{
      level: "waived",
      rule: "agent-review",
      message: `cleared by the GitHub Manager (${record.managerSession}): one review, ${fixed} finding${fixed === 1 ? "" : "s"} fixed in the same session; prior review was ${record.priorReview.state}`
    }];
  } catch (error) {
    return [{ level: "error", rule: "agent-review", message: error instanceof Error ? error.message : String(error) }];
  }
}
function managerPolicy(root, base) {
  let raw = "";
  if (!git2(root, ["ls-tree", base, "--", GH_MANAGER_POLICY_PATH])) return { protectedPaths: [] };
  raw = git2(root, ["show", `${base}:${GH_MANAGER_POLICY_PATH}`]);
  try {
    return parsePolicy(raw);
  } catch (error) {
    throw new Error(`${GH_MANAGER_POLICY_PATH} is invalid, so protected paths cannot be determined: ${error instanceof Error ? error.message : String(error)}`);
  }
}

// src/gh-manager/sweep.ts
var HOUR = 60 * 60 * 1e3;
var DAY = 24 * HOUR;
var MARKER = /<!-- morpheus-gh-manager (\{[^\n]*\}) -->/g;
var VERDICTS = ["merge", "escalate", "close", "warn-stale", "incomplete", "ready", "dormant", "wait"];
function parseMarker(body) {
  const match = [...body.matchAll(MARKER)].at(-1);
  if (!match) return void 0;
  try {
    const raw = JSON.parse(match[1]);
    if (!wellFormedMarker(raw)) return void 0;
    return { head: raw.head, verdict: raw.verdict, attempts: raw.attempts, at: raw.at, ...raw.cleared ? { cleared: raw.cleared } : {}, ...raw.updated ? { updated: raw.updated } : {}, ...raw.triage ? { triage: true } : {} };
  } catch {
    return void 0;
  }
}
function wellFormedMarker(raw) {
  if (typeof raw.head !== "string" || typeof raw.verdict !== "string" || typeof raw.attempts !== "number" || typeof raw.at !== "string") return false;
  if (!VERDICTS.includes(raw.verdict)) return false;
  return (raw.cleared === void 0 || typeof raw.cleared === "string") && (raw.updated === void 0 || typeof raw.updated === "string") && (raw.triage === void 0 || typeof raw.triage === "boolean");
}

// src/cli/check.ts
function gitOutput(args) {
  try {
    return execFileSync2("git", args, { encoding: "utf8", stdio: ["ignore", "pipe", "pipe"] }).trim();
  } catch {
    return "";
  }
}
function currentBranch() {
  return process.env["GITHUB_HEAD_REF"] || process.env["MORPHEUS_BRANCH"] || gitOutput(["rev-parse", "--abbrev-ref", "HEAD"]);
}
function changedFiles(base) {
  const out2 = gitOutput(["diff", "--name-only", `${base}...HEAD`]);
  return out2 ? out2.split("\n").filter(Boolean) : [];
}
function trunkChanges(base) {
  const head = gitOutput(["rev-parse", "--verify", "--quiet", "HEAD^2"]) || "HEAD";
  const fork = gitOutput(["merge-base", base, head]);
  if (!fork) return [];
  const out2 = gitOutput(["diff", "--name-only", `${fork}..${base}`]);
  return out2 ? out2.split("\n").filter(Boolean) : [];
}
function prBody() {
  const eventPath = process.env["GITHUB_EVENT_PATH"];
  if (eventPath) {
    try {
      const payload = JSON.parse(readFileSync(eventPath, "utf8"));
      return payload.pull_request?.body ?? "";
    } catch {
    }
  }
  return process.env["MORPHEUS_PR_BODY"] ?? "";
}
function prTitle() {
  const eventPath = process.env["GITHUB_EVENT_PATH"];
  if (eventPath) {
    try {
      const payload = JSON.parse(readFileSync(eventPath, "utf8"));
      return payload.pull_request?.title ?? "";
    } catch {
    }
  }
  return process.env["MORPHEUS_PR_TITLE"] ?? "";
}
function prCommitMessages(base, head, cwd = process.cwd()) {
  try {
    const output = execFileSync2("git", ["log", "--format=%B%x00", "--right-only", `${base}...${head}`], {
      cwd,
      encoding: "utf8",
      stdio: ["ignore", "pipe", "pipe"]
    });
    return output.split("\0").map((message) => message.trim()).filter(Boolean);
  } catch {
    return null;
  }
}
function prAuthor() {
  const eventPath = process.env["GITHUB_EVENT_PATH"];
  if (eventPath) {
    try {
      const payload = JSON.parse(readFileSync(eventPath, "utf8"));
      return payload.pull_request?.user?.login;
    } catch {
    }
  }
  return process.env["MORPHEUS_PR_AUTHOR"];
}
function projectVisualEvidencePolicy() {
  try {
    return visualEvidencePolicy(JSON.parse(readFileSync("morpheus.json", "utf8")));
  } catch (error) {
    return unreadableVisualEvidencePolicy(
      error instanceof Error ? error.message : String(error)
    );
  }
}
function securityImportVerified(env) {
  return env["GITHUB_REPOSITORY_ID"] === "1315563549" && env["MORPHEUS_SECURITY_IMPORT_VERIFIED"] === "true";
}
async function pr(productDir, base) {
  let reviewEvent = {};
  try {
    reviewEvent = JSON.parse(readFileSync(process.env["GITHUB_EVENT_PATH"] ?? "", "utf8"));
  } catch {
  }
  const head = reviewEvent.pull_request?.head?.sha ?? gitOutput(["rev-parse", "HEAD"]);
  let target;
  try {
    target = resolveReviewBase(process.cwd(), base);
  } catch (error) {
    console.error(error instanceof Error ? error.message : String(error));
    return 1;
  }
  const labels = reviewEvent.pull_request?.labels?.map((l) => l.name) ?? (process.env["MORPHEUS_PR_LABELS"] ?? "").split(",").map((s) => s.trim());
  const labelActor = reviewEvent.pull_request?.manager_label_actor ?? process.env["MORPHEUS_MANAGER_LABEL_ACTOR"] ?? void 0;
  const clearance = reviewEvent.pull_request?.manager_clearance ?? process.env["MORPHEUS_MANAGER_CLEARANCE"] ?? "";
  const clearedHead = parseMarker(clearance)?.cleared;
  const review = { root: process.cwd(), body: prBody(), labels, head, base: target };
  const files = changedFiles(target);
  const findings = await checkPr({
    agentReview: usesManagerReview(labels) ? checkManagerReview({ ...review, labelActor, clearedHead }) : checkLocalReview(review),
    // The separate CI proof job reads live GitHub App receipts with read-only checks access.
    // This flag is accepted only in Morpheus's own workflow; other repositories cannot opt in.
    securityImportVerified: securityImportVerified(process.env),
    body: prBody(),
    title: prTitle(),
    commitMessages: prCommitMessages(target, head),
    author: prAuthor(),
    branch: currentBranch(),
    changedFiles: files,
    trunkChanges: trunkChanges(target),
    visualEvidence: projectVisualEvidencePolicy(),
    productDir
  });
  console.log(formatFindings(findings));
  const errors = findings.filter((f) => f.level === "error").length;
  if (errors) {
    console.error(`
${errors} blocking issue(s).`);
    return 1;
  }
  return 0;
}

// src/cli/inbox.ts
init_paths();
import { readdir as readdir3 } from "node:fs/promises";
import { join as join4 } from "node:path";

// src/inbox/parse.ts
import { readFile as readFile4 } from "node:fs/promises";
import matter3 from "@11ty/gray-matter";
var HEADING = /^##\s+(❗|✅)\s*(\d+)\.\s+(.+?)\s*$/;
function parseHeading(line) {
  const m = HEADING.exec(line);
  if (!m) return null;
  return { mark: m[1], n: Number(m[2]), rest: m[3] };
}
function splitTail(rest) {
  const parts = rest.split("\xB7").map((p) => p.trim());
  const title = parts[0] ?? rest;
  let agent;
  let roadmap;
  for (const p of parts.slice(1)) {
    const a = /^`(claude|codex|human)`$/.exec(p);
    if (a) agent = a[1];
    const r = /\b([A-Z]{2,4}-\d{3,})\b/.exec(p);
    if (r) roadmap = r[1];
  }
  return { title, ...agent ? { agent } : {}, ...roadmap ? { roadmap } : {} };
}
function parseInbox(path, raw) {
  const issues = [];
  let data;
  let content;
  try {
    const f = matter3(raw);
    data = f.data;
    content = f.content;
  } catch (err) {
    const detail = err instanceof Error ? err.message.split("\n")[0] : String(err);
    return {
      meta: {},
      items: [],
      summary: "",
      issues: [{ path, message: `invalid YAML frontmatter \u2014 ${detail}` }]
    };
  }
  const metaResult = Inbox.safeParse(data);
  if (!metaResult.success) {
    for (const i of metaResult.error.issues) {
      issues.push({ path, message: `frontmatter ${i.path.join(".") || "(root)"}: ${i.message}` });
    }
  }
  const lines = content.split("\n");
  const items = [];
  const summaryLines = [];
  let current = null;
  let bodyLines = [];
  let seenFirstItem = false;
  const flush = () => {
    if (!current) return;
    const hasReplySlot = bodyLines.some((l) => l.trim() === "~");
    const parsed = InboxItem.safeParse({
      n: current.n,
      state: MARK_STATE[current.state],
      title: current.title,
      agent: current.agent ?? "claude",
      ...current.roadmap ? { roadmap: current.roadmap } : {},
      hasReplySlot
    });
    if (!parsed.success) {
      for (const i of parsed.error.issues) {
        issues.push({ path, message: `item ${current.n}: ${i.path.join(".")}: ${i.message}` });
      }
    } else {
      items.push(parsed.data);
      if (parsed.data.state === "open" && !hasReplySlot) {
        issues.push({
          path,
          message: `item ${parsed.data.n} "${parsed.data.title}" is open (\u2757) but has no empty \`~\` reply slot`
        });
      }
      if (parsed.data.state === "done" && hasReplySlot) {
        issues.push({
          path,
          message: `item ${parsed.data.n} "${parsed.data.title}" is done (\u2705) but still offers a reply slot`
        });
      }
    }
    bodyLines = [];
  };
  for (const line of lines) {
    const h = parseHeading(line);
    if (h) {
      flush();
      seenFirstItem = true;
      current = { n: h.n, state: h.mark, ...splitTail(h.rest) };
      continue;
    }
    if (current) bodyLines.push(line);
    else if (!seenFirstItem) summaryLines.push(line);
  }
  flush();
  items.forEach((item, idx) => {
    if (item.n !== idx + 1) {
      issues.push({
        path,
        message: `item numbering is not sequential \u2014 expected ${idx + 1}, found ${item.n}`
      });
    }
  });
  const summary = summaryLines.join("\n").trim();
  if (seenFirstItem && summary.length === 0) {
    issues.push({
      path,
      message: "no summary before the first item \u2014 an inbox leads with what got done"
    });
  }
  return {
    meta: metaResult.success ? metaResult.data : {},
    items,
    summary,
    issues
  };
}
async function parseInboxFile(path) {
  return parseInbox(path, await readFile4(path, "utf8"));
}

// src/cli/inbox.ts
async function validate2(dir) {
  const read = async (d) => (await readdir3(d)).filter((f) => f.endsWith(".md") && !TEAM_RESERVED.has(f.toLowerCase()));
  let files;
  try {
    files = await read(dir);
  } catch {
    console.error(`No inbox directory at ${dir}`);
    return 1;
  }
  if (files.length === 0) {
    console.error(`No inbox found in ${dir} \u2014 the directory exists but holds nobody.`);
    return 1;
  }
  let total = 0;
  for (const f of files.sort()) {
    const path = join4(dir, f);
    const { items, issues, meta } = await parseInboxFile(path);
    const open = items.filter((i) => i.state === "open").length;
    if (issues.length) {
      console.error(`
\u2717 ${f} \u2014 ${issues.length} issue(s)`);
      for (const i of issues) console.error(`    ${i.message}`);
      total += issues.length;
    } else {
      console.log(
        `\u2713 ${f} \u2014 ${items.length} item(s), ${open} open` + (meta.agents ? `  [${meta.agents.join(", ")}]` : "")
      );
    }
  }
  if (total) {
    console.error(`
${total} issue(s) found.`);
    return 1;
  }
  return 0;
}

// src/cli/team.ts
init_paths();

// src/team/validate.ts
init_paths();
init_parse();
import { readFile as readFile5 } from "node:fs/promises";
import { join as join5 } from "node:path";
import matter4 from "@11ty/gray-matter";

// src/team/note-structure.ts
var PRIORITY_FIRST_SECTIONS = [
  "Executive summary",
  "Key decisions",
  "Key action items"
];
function levelTwoHeadings(body) {
  const headings = [];
  const lines = body.split(/\r?\n/);
  let fence;
  for (const [index2, line] of lines.entries()) {
    const marker = /^ {0,3}(`{3,}|~{3,})/.exec(line)?.[1];
    if (marker) {
      const character = marker[0];
      if (!fence) {
        fence = { character, length: marker.length };
      } else if (character === fence.character && marker.length >= fence.length && new RegExp(`^ {0,3}\\${character}{${fence.length},}\\s*$`).test(line)) {
        fence = void 0;
      }
      continue;
    }
    if (fence) continue;
    const match = /^ {0,3}##(?!#)\s+(.+?)\s*#*\s*$/.exec(line);
    if (match) headings.push({ title: match[1], line: index2 });
  }
  return headings;
}
function hasSectionContent(lines, start, end) {
  let fence;
  const comment = { open: false };
  for (const line of lines.slice(start, end)) {
    const marker = /^ {0,3}(`{3,}|~{3,})/.exec(line)?.[1];
    if (marker) {
      fence = nextFence(fence, marker, line);
      continue;
    }
    if (fence) continue;
    if (rendersContent(withoutComments(line, comment))) return true;
  }
  return false;
}
function nextFence(fence, marker, line) {
  const character = marker[0];
  if (!fence) return { character, length: marker.length };
  const closes = character === fence.character && marker.length >= fence.length && new RegExp(`^ {0,3}\\${character}{${fence.length},}\\s*$`).test(line);
  return closes ? void 0 : fence;
}
function withoutComments(line, comment) {
  let visible = line;
  while (visible.length > 0) {
    if (comment.open) {
      const endComment2 = visible.indexOf("-->");
      if (endComment2 < 0) return "";
      visible = visible.slice(endComment2 + 3);
      comment.open = false;
    }
    const startComment = visible.indexOf("<!--");
    if (startComment < 0) break;
    const endComment = visible.indexOf("-->", startComment + 4);
    if (endComment < 0) {
      comment.open = true;
      return visible.slice(0, startComment);
    }
    visible = visible.slice(0, startComment) + visible.slice(endComment + 3);
  }
  return visible;
}
function rendersContent(visible) {
  const rendered = visible.trim().replace(/^>+\s*/, "").replace(/^(?:[-+*]|\d+[.)])\s*/, "").replace(/^\[[ xX]\]\s*/, "").trim();
  return rendered.length > 0 && !/^#{1,6}(?:\s|$)/.test(rendered) && !/^(?:-{3,}|_{3,}|\*{3,})$/.test(rendered);
}
function validateMeetingNoteBody(note2, body) {
  if (note2.note_format !== "priority-first-v1") return [];
  const headings = levelTwoHeadings(body);
  const issues = [];
  for (const [index2, expected] of PRIORITY_FIRST_SECTIONS.entries()) {
    const actual = headings[index2];
    if (actual?.title !== expected) {
      issues.push(
        `note_format priority-first-v1 requires section ${index2 + 1} to be "${expected}"` + (actual ? `, found "${actual.title}"` : ", but it is missing")
      );
      continue;
    }
    const lines = body.split(/\r?\n/);
    const next = headings[index2 + 1]?.line ?? lines.length;
    if (!hasSectionContent(lines, actual.line + 1, next)) {
      issues.push(`section "${expected}" must contain a summary, bullets, or "None recorded."`);
    }
  }
  return issues;
}

// src/team/schema.ts
import { z as z8 } from "zod";
init_schema();
var Member = z8.object({
  /** GitHub handle. Also names this person's inbox: `hq/team/<github>.md`. */
  github: z8.string().regex(HANDLE, "must be a GitHub handle"),
  name: z8.string().min(2),
  role: z8.string().optional(),
  /**
   * Free prose about how to work with this person.
   *
   * The highest-value field here and the only one an agent cannot derive from
   * the repo. It reaches a voice session's standing explainer and a reviewer's
   * sense of who wrote a change.
   */
  context: z8.string().optional(),
  /**
   * Identifiers in other systems, so a chat message or a calendar invite can be
   * attributed to the same person a commit can.
   */
  channels: z8.record(z8.string(), z8.string()).optional()
});
var Members = z8.object({
  members: z8.array(Member).min(1)
});
var NoteSource = z8.enum({ session: "session", granola: "granola", manual: "manual", otter: "otter", zoom: "zoom" });
var MeetingNoteFormat = z8.enum(["priority-first-v1"]);
var MeetingNote = z8.object({
  /**
   * `PREFIX-YY-MM-DD-HH.MM.SS`, same shape as a roadmap id — but taken from
   * **when the meeting happened**, not when the file was written.
   *
   * Roadmap ids come from the creation clock because nothing better exists. A
   * meeting has a real event time, and using creation time would sort notes by
   * when somebody got round to writing them rather than by when things were
   * said. Same format, different source, and worth stating because an
   * unstated difference between two identical-looking things is how they rot.
   */
  id: z8.string().regex(/^[A-Z]{2,4}-\d{2}-\d{2}-\d{2}-\d{2}\.\d{2}\.\d{2}$/, "must look like MO-26-08-03-09.30.00"),
  title: z8.string().min(3),
  /** The meeting's start, with an offset. The id is derived from this. */
  occurred: isoDateTime,
  /** GitHub handles. Validated against members.yaml by `team validate`. */
  attendees: z8.array(z8.string().regex(HANDLE)).min(1),
  /** Who wrote the summary — an agent name or a handle. */
  recorded_by: z8.string().min(2),
  source: NoteSource,
  /** New notes opt into an enforceable layout without invalidating historical records. */
  note_format: MeetingNoteFormat.optional(),
  /** Lets the original be re-fetched; never itself the note. */
  source_ref: z8.string().optional(),
  duration_minutes: z8.number().int().positive().optional(),
  /**
   * Roadmap ids this meeting produced, once they have been filed.
   *
   * Empty is honest — it means nothing has been filed yet, not that nothing
   * was decided. The action items live in the body until they become items.
   */
  roadmap: z8.array(z8.string()).default([]),
  /**
   * Written by the note-taker after redacting. See the README.
   *
   * **Defaults to `false`, so omitting it fails.** The first version defaulted
   * to `true`, which meant the only note refused was one that *declared* it
   * had skipped the pass — while the person who forgot the line entirely, who
   * is the whole population this field exists for, sailed through. Silence has
   * to read as "not yet redacted" or the gate is decorative.
   */
  redacted: z8.boolean().default(false),
  created: isoDate
}).refine((n) => n.redacted, {
  error: "meeting notes must be redacted before they are committed \u2014 see meeting-notes/README.md",
  path: ["redacted"]
});

// src/team/validate.ts
async function readMembers(root) {
  const path = join5(root, MEMBERS_FILE);
  let raw;
  try {
    raw = await readFile5(path, "utf8");
  } catch {
    return { members: [], issues: [] };
  }
  let data;
  try {
    data = matter4(raw).data;
  } catch (err) {
    const detail = err instanceof Error ? err.message.split("\n")[0] : String(err);
    return { members: [], issues: [{ path, message: `invalid frontmatter \u2014 ${detail}` }] };
  }
  const parsed = Members.safeParse(data);
  if (!parsed.success) {
    return {
      members: [],
      issues: parsed.error.issues.map((i) => ({
        path,
        message: `${i.path.join(".") || "(root)"}: ${i.message}`
      }))
    };
  }
  const seen = /* @__PURE__ */ new Set();
  const issues = [];
  for (const m of parsed.data.members) {
    if (seen.has(m.github)) {
      issues.push({ path, message: `duplicate member ${m.github}` });
    }
    seen.add(m.github);
  }
  return { members: parsed.data.members, issues };
}
async function validateTeam(root) {
  const { members, issues } = await readMembers(root);
  const known = new Set(members.map((m) => m.github));
  const { items, issues: noteIssues } = await parseDir(join5(root, MEETING_NOTES_DIR), MeetingNote);
  const all = [...issues, ...noteIssues];
  for (const note2 of items) {
    for (const message of validateMeetingNoteBody(note2.data, note2.body)) {
      all.push({ path: note2.path, message });
    }
    if (known.size > 0) {
      for (const who of note2.data.attendees) {
        if (!known.has(who)) {
          all.push({
            path: note2.path,
            message: `attendee "${who}" is not in ${MEMBERS_FILE} \u2014 a typo, or somebody nobody wrote down`
          });
        }
      }
    }
    const stamp = note2.data.id.slice(note2.data.id.indexOf("-") + 1);
    const expected = expectedStamp(note2.data.occurred);
    if (stamp !== expected) {
      all.push({
        path: note2.path,
        message: `id says ${stamp} but occurred is ${expected} \u2014 the id is derived from the meeting's start`
      });
    }
  }
  return { members, noteCount: items.length, issues: all };
}
function expectedStamp(occurred) {
  const m = /^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2}):(\d{2})/.exec(occurred);
  if (!m) return "";
  const [, y, mo, d, h, mi, s] = m;
  return `${y.slice(2)}-${mo}-${d}-${h}.${mi}.${s}`;
}

// src/cli/team.ts
async function validate3(root) {
  const { members, noteCount, issues } = await validateTeam(root);
  if (issues.length) {
    console.error(`
\u2717 Team \u2014 ${issues.length} issue(s)`);
    for (const i of issues) console.error(`  ${i.path}
    ${i.message}`);
    console.error(`
${issues.length} issue(s) found.`);
    return 1;
  }
  console.log(
    members.length ? `\u2713 Members \u2014 ${members.length} in ${MEMBERS_FILE}` : `\xB7 No ${MEMBERS_FILE} \u2014 this project records no collaborators`
  );
  console.log(`\u2713 Meeting notes \u2014 ${noteCount} in ${MEETING_NOTES_DIR}/`);
  return 0;
}

// src/cli/hq.ts
import { readFile as readFile6, writeFile as writeFile3 } from "node:fs/promises";
import { resolve } from "node:path";

// src/hq/roles.ts
var ROLES = ["admin", "employee", "investor"];
var HQ_ROLES = ["admin", "employee"];

// src/hq/rules.ts
var BEGIN2 = "// morpheus:begin roles \u2014 generated by `morpheus hq rules`, do not edit";
var END2 = "// morpheus:end roles";
var camel = (role) => `is${role[0].toUpperCase()}${role.slice(1)}`;
function renderRoleHelpers() {
  const hqCheck = HQ_ROLES.map((r) => `role() == '${r}'`).join(" || ");
  const perRole = ROLES.map(
    (role) => `    function ${camel(role)}() {
      return role() == '${role}';
    }`
  ).join("\n\n");
  return [
    `    ${BEGIN2}`,
    "",
    "    // The `role` custom claim, written by `morpheus access sync` from the",
    "    // allowlists in morpheus.json. Nothing in the client can set it.",
    "    function role() {",
    "      return request.auth != null ? request.auth.token.get('role', '') : '';",
    "    }",
    "",
    "    // True for any role that may reach /hq. The route gate asks the same",
    "    // question of the same claim \u2014 see canAccessHq() in morpheus-kit/hq.",
    "    function canAccessHq() {",
    `      return ${hqCheck};`,
    "    }",
    "",
    perRole,
    "",
    `    ${END2}`
  ].join("\n");
}
function renderFirestoreRules() {
  return `rules_version = '2';

// Firestore access, gated on the same \`role\` custom claim the route gate
// reads. This file is the reason /hq is not on Auth.js: a session that is
// opaque to Firestore protects the route and leaves the data open, which needs
// a second, separately-maintained rule system underneath. Here the claim is one
// fact with two readers.

service cloud.firestore {
  match /databases/{database}/documents {

${renderRoleHelpers()}

    // Operating data. Readable by the team, writable only by admins \u2014 so an
    // agent running as an employee can report but not rewrite the books.
    match /hq/{document=**} {
      allow read: if canAccessHq();
      allow write: if isAdmin();
    }

    // Investor surface. A separate tree with its own allowlist, deliberately
    // not a subset of /hq \u2014 conflating them is how an investor ends up reading
    // supplier terms.
    match /investor/{document=**} {
      allow read: if isInvestor() || canAccessHq();
      allow write: if isAdmin();
    }

    // Anything not named above is closed. Listed explicitly so that adding a
    // collection is a deliberate act rather than an inherited default.
    match /{document=**} {
      allow read, write: if false;
    }
  }
}
`;
}
function updateRoleHelpers(existing) {
  const start = existing.indexOf(BEGIN2);
  const end = existing.indexOf(END2);
  if (start === -1 || end === -1 || end < start) return null;
  const lineStart = existing.lastIndexOf("\n", start) + 1;
  const lineEnd = existing.indexOf("\n", end);
  const tail = lineEnd === -1 ? "" : existing.slice(lineEnd);
  const content = existing.slice(0, lineStart) + renderRoleHelpers() + tail;
  return { content, changed: content !== existing };
}

// src/cli/hq.ts
async function rules(repoRoot, check2, rulesPath) {
  if (!rulesPath) {
    console.error("hq rules requires --rules-path <path> so it checks the file Firebase deploys.");
    return 1;
  }
  const path = resolve(repoRoot, rulesPath);
  const existing = await readFile6(path, "utf8").catch(() => null);
  if (existing === null) {
    if (check2) {
      console.error(
        `No ${rulesPath} here. Run \`morpheus hq rules --rules-path ${rulesPath}\` to create it.`
      );
      return 1;
    }
    try {
      await writeFile3(path, renderFirestoreRules(), "utf8");
    } catch (error) {
      const detail = error instanceof Error ? `: ${error.message}` : "";
      console.error(`Cannot write ${rulesPath}${detail}`);
      return 1;
    }
    console.log(`Wrote ${rulesPath}`);
    console.log("Review the match blocks \u2014 the role helpers are generated, the policy is yours.");
    return 0;
  }
  const update = updateRoleHelpers(existing);
  if (!update) {
    console.error(
      `${rulesPath} has no \`morpheus:begin roles\` block, so there is nothing to refresh.
Paste the generated helpers in yourself, inside the \`match /databases/...\` scope:

  morpheus hq rules --print
`
    );
    return 1;
  }
  if (!update.changed) {
    console.log(`${rulesPath} is current.`);
    return 0;
  }
  if (check2) {
    console.error(
      `${rulesPath} role helpers are stale \u2014 the vocabulary has changed since they were generated.
Run \`morpheus hq rules --rules-path ${rulesPath}\` and commit the result.`
    );
    return 1;
  }
  await writeFile3(path, update.content, "utf8");
  console.log(`Refreshed the role helpers in ${rulesPath}`);
  return 0;
}

// src/cli/complexity.ts
import { appendFile, readFile as readFile9 } from "node:fs/promises";

// src/complexity/check.ts
init_git_env();
init_git();
import { readFile as readFile8 } from "node:fs/promises";
import { join as join7 } from "node:path";

// src/complexity/diff.ts
init_git_env();

// src/complexity/install.ts
init_git_env();
import { execFile as execFile3 } from "node:child_process";
import { mkdir as mkdir2, readFile as readFile7, rename, rm, writeFile as writeFile4 } from "node:fs/promises";
import { homedir } from "node:os";
import { dirname as dirname2, join as join6 } from "node:path";
import { realpathSync } from "node:fs";
import { fileURLToPath } from "node:url";

// src/complexity/pin.ts
import { createHash } from "node:crypto";
var LIZARD_PIN = {
  // Upstream master 4f6979da (PR552, PR557) plus open PRs 556, 558, 559, 560 (at d2d52d9, which
  // reads JSX spread, hyphenated and valueless attributes, and stops a slash in JSX text from
  // swallowing a closing tag) and 562. Adopt plain upstream once all five merge; until then a new
  // integration gets a new tag, never a moved one. The previous pin, 541623c (tag
  // morpheus-analyzer-2026-11-06-jsx-boolean), is this commit's first parent.
  repository: "https://github.com/cpheinrich/lizard.git",
  commit: "b57041bf0ea29c53dee4dfa858dff1dc53caa035",
  reachableFrom: "annotated tag morpheus-analyzer-2026-11-06-jsx-text-slash (object e5a9e4a26a5c5d319f8bbfb0553ff394e541ab2d)",
  requirements: [
    "pygments==2.21.0 --hash=sha256:2363c69b61c4a97c838da3b130dcd6468f4848992b21a82f2a63ec34377137d9",
    "pathspec==1.1.1 --hash=sha256:a00ce642f577bf7f473932318056212bc4f8bfdf53128c78bbd5af0b9b20b189"
  ],
  pythonFloor: [3, 9]
};
function pinKey(pin) {
  const material = JSON.stringify({ repository: pin.repository, commit: pin.commit, requirements: pin.requirements });
  return createHash("sha256").update(material).digest("hex").slice(0, 16);
}
var CANARY_EXPECTED = [
  { path: "canary.js", name: "canary", ccn: 6, cognitive: 8 },
  { path: "canary.swift", name: "label", ccn: 3, cognitive: 2 },
  { path: "canary.swift", name: "check", ccn: 4, cognitive: 1 },
  { path: "canary.swift", name: "*global*", ccn: 1, cognitive: 0 },
  { path: "canary.tsx", name: "pick", ccn: 2, cognitive: 0 },
  { path: "canary.tsx", name: "Notice", ccn: 2, cognitive: 1 },
  { path: "canary.ts", name: "choose", ccn: 4, cognitive: 1 },
  { path: "canary.ts", name: "run", ccn: 3, cognitive: 2 },
  { path: "canary.ts", name: "*global*", ccn: 1, cognitive: 0 },
  { path: "attributes.tsx", name: "Row", ccn: 1, cognitive: 0, lines: [1, 3] },
  { path: "attributes.tsx", name: "Grid", ccn: 3, cognitive: 2, lines: [4, 11] },
  { path: "attributes.tsx", name: "Card", ccn: 2, cognitive: 1, lines: [12, 14] },
  { path: "attributes.tsx", name: "after", ccn: 2, cognitive: 1, lines: [15, 15] },
  { path: "attributes.jsx", name: "Row", ccn: 1, cognitive: 0, lines: [1, 3] },
  { path: "attributes.jsx", name: "Grid", ccn: 3, cognitive: 2, lines: [4, 11] },
  { path: "attributes.jsx", name: "Card", ccn: 2, cognitive: 1, lines: [12, 14] },
  { path: "attributes.jsx", name: "after", ccn: 2, cognitive: 1, lines: [15, 15] },
  { path: "valueless.tsx", name: "Chart", ccn: 2, cognitive: 1, lines: [1, 9] },
  { path: "valueless.tsx", name: "after", ccn: 2, cognitive: 1, lines: [10, 10] },
  { path: "valueless.jsx", name: "Chart", ccn: 2, cognitive: 1, lines: [1, 9] },
  { path: "valueless.jsx", name: "after", ccn: 2, cognitive: 1, lines: [10, 10] },
  { path: "slash-text.tsx", name: "Rates", ccn: 2, cognitive: 1, lines: [1, 7] },
  { path: "slash-text.tsx", name: "escape", ccn: 2, cognitive: 1, lines: [8, 8] },
  { path: "slash-text.tsx", name: "after", ccn: 2, cognitive: 1, lines: [9, 9] },
  { path: "slash-text.jsx", name: "Rates", ccn: 2, cognitive: 1, lines: [1, 7] },
  { path: "slash-text.jsx", name: "escape", ccn: 2, cognitive: 1, lines: [8, 8] },
  { path: "slash-text.jsx", name: "after", ccn: 2, cognitive: 1, lines: [9, 9] }
];

// src/complexity/install.ts
function run2(command, args, opts = {}) {
  return new Promise((resolveRun) => {
    const child = execFile3(
      command,
      args,
      { cwd: opts.cwd, env: opts.env, timeout: 10 * 6e4, maxBuffer: 256 * 1024 * 1024 },
      (error, stdout, stderr) => {
        const failed = error;
        const code = !failed ? 0 : typeof failed.code === "number" ? failed.code : 1;
        resolveRun({ code, stdout: String(stdout), stderr: String(stderr || failed?.message || "") });
      }
    );
    if (opts.input !== void 0) child.stdin?.end(opts.input);
  });
}
var RUNNER_PATH = fileURLToPath(new URL("./lizard_runner.py", import.meta.url));
function toolchainFor(pin = LIZARD_PIN, env = process.env) {
  const root = env["MORPHEUS_TOOLS_DIR"] || join6(homedir(), ".morpheus", "tools");
  const dir = join6(root, "lizard", pinKey(pin));
  return { dir, lizard: join6(dir, "src"), python: join6(dir, "venv", "bin", "python") };
}
async function toolStatus(pin = LIZARD_PIN, env = process.env) {
  const toolchain = toolchainFor(pin, env);
  const stamp = await readFile7(join6(toolchain.dir, "ready.json"), "utf8").catch(() => null);
  if (stamp === null) return { state: "missing", toolchain, reason: `not installed for this pin (${toolchain.dir})` };
  const source = await sourceIdentity(toolchain.lizard, pin);
  if (source) return { state: "broken", toolchain, reason: source };
  const result = await run2(toolchain.python, ["-I", "-B", RUNNER_PATH, "--lizard", toolchain.lizard, "--canary"]);
  if (result.code !== 0) return { state: "broken", toolchain, reason: `canary did not run: ${firstLine(result.stderr)}` };
  return canaryVerdict(toolchain, result.stdout);
}
async function sourceIdentity(src, pin) {
  const head = await run2("git", ["-C", src, "rev-parse", "HEAD"], { env: gitSubprocessEnv() });
  if (head.code !== 0 || head.stdout.trim() !== pin.commit) return `Lizard source is ${head.stdout.trim() || "unreadable"}, not the pinned ${pin.commit}`;
  const dirty = await run2("git", ["-C", src, "status", "--porcelain", "--untracked-files=all"], { env: gitSubprocessEnv() });
  if (dirty.code !== 0 || dirty.stdout.trim() !== "") return "Lizard source has local modifications";
  return null;
}
function canaryVerdict(toolchain, stdout) {
  let parsed;
  try {
    parsed = JSON.parse(stdout);
  } catch {
    return { state: "broken", toolchain, reason: "canary printed no JSON" };
  }
  if (!sameDir(parsed.lizardFile, toolchain.lizard)) {
    return { state: "broken", toolchain, reason: `Lizard loaded from ${parsed.lizardFile ?? "an unknown path"}, not the pinned checkout` };
  }
  const mismatch = CANARY_EXPECTED.map((want) => canaryMismatch(parsed, want)).find(Boolean);
  if (mismatch) return { state: "broken", toolchain, reason: mismatch };
  return { state: "ok", toolchain, lizardVersion: parsed.lizardVersion ?? null, python: parsed.python ?? "unknown" };
}
function sameDir(file, dir) {
  if (!file) return false;
  try {
    return dirname2(file) === realpathSync(dir);
  } catch {
    return false;
  }
}
function canaryMismatch(parsed, want) {
  const row = parsed.files?.find((f) => f.path === want.path)?.functions?.find((f) => f.name === want.name);
  const span = (start, end) => want.lines ? `, lines ${start}-${end}` : "";
  const boundsMatch = !want.lines || row?.start === want.lines[0] && row.end === want.lines[1];
  if (row && row.ccn === want.ccn && row.cognitive === want.cognitive && boundsMatch) return null;
  const got = row ? `CCN ${row.ccn}, cognitive ${row.cognitive}${span(row.start, row.end)}` : "no such function";
  const expected = `CCN ${want.ccn}, cognitive ${want.cognitive}${want.lines ? span(...want.lines) : ""}`;
  return `canary ${want.path} ${want.name} measured ${got}; the pinned build gives ${expected}`;
}
function firstLine(text) {
  return text.trim().split("\n").filter(Boolean).pop() ?? "no output";
}
async function installLizard(pin = LIZARD_PIN, env = process.env) {
  const current = await toolStatus(pin, env);
  if (current.state === "ok") return { ok: true, status: current, changed: false };
  const { dir } = current.toolchain;
  const scratch = `${dir}.tmp-${process.pid}`;
  await rm(scratch, { recursive: true, force: true });
  await mkdir2(scratch, { recursive: true });
  const failure = await buildInto(scratch, pin, env);
  if (failure) {
    await rm(scratch, { recursive: true, force: true });
    return { ok: false, reason: failure };
  }
  await rm(dir, { recursive: true, force: true });
  await rename(scratch, dir);
  const status = await toolStatus(pin, env);
  if (status.state !== "ok") return { ok: false, reason: status.reason };
  return { ok: true, status, changed: true };
}
async function buildInto(dir, pin, env) {
  const python = env["MORPHEUS_PYTHON"] || "python3";
  return await checkPython(python, pin) ?? await fetchLizard(join6(dir, "src"), pin) ?? await buildVenv(dir, python, pin);
}
async function checkPython(python, pin) {
  const probe = await run2(python, ["-I", "-c", "import sys; print('%d.%d' % sys.version_info[:2])"]);
  if (probe.code !== 0) return `${python} is not runnable: ${firstLine(probe.stderr)}`;
  const [major, minor] = probe.stdout.trim().split(".").map(Number);
  const [floorMajor, floorMinor] = pin.pythonFloor;
  if (major === void 0 || minor === void 0 || major < floorMajor || major === floorMajor && minor < floorMinor) {
    return `${python} is ${probe.stdout.trim()}; the pinned analyzer needs ${floorMajor}.${floorMinor} or newer`;
  }
  return null;
}
async function fetchLizard(src, pin) {
  const git4 = (args) => run2("git", args, { env: gitSubprocessEnv() });
  const steps = [
    ["init", "--quiet", src],
    ["-C", src, "fetch", "--quiet", "--depth", "1", "--no-tags", pin.repository, pin.commit],
    ["-C", src, "checkout", "--quiet", "--detach", "FETCH_HEAD"]
  ];
  for (const args of steps) {
    const result = await git4(args);
    if (result.code !== 0) return `git ${args.slice(args[0] === "-C" ? 2 : 0, 3).join(" ")} failed: ${firstLine(result.stderr)}`;
  }
  const head = await git4(["-C", src, "rev-parse", "HEAD"]);
  if (head.stdout.trim() !== pin.commit) return `fetched ${head.stdout.trim()}, not the pinned ${pin.commit}`;
  return null;
}
async function buildVenv(dir, python, pin) {
  const venv = await run2(python, ["-I", "-m", "venv", join6(dir, "venv")]);
  if (venv.code !== 0) return `python -m venv failed: ${firstLine(venv.stderr)}`;
  const requirements = join6(dir, "requirements.txt");
  await writeFile4(requirements, `${pin.requirements.join("\n")}
`);
  const pip = await run2(join6(dir, "venv", "bin", "python"), [
    "-I",
    "-m",
    "pip",
    "install",
    "--isolated",
    "--disable-pip-version-check",
    "--no-input",
    "--require-hashes",
    "--no-deps",
    "--only-binary",
    ":all:",
    "-r",
    requirements
  ]);
  if (pip.code !== 0) return `pip install failed: ${firstLine(pip.stderr)}`;
  await writeFile4(join6(dir, "ready.json"), `${JSON.stringify({ key: pinKey(pin), ...pin }, null, 2)}
`);
  return null;
}
function formatStatus(status) {
  if (status.state === "ok") {
    return `Lizard ${status.lizardVersion ?? "?"} at ${LIZARD_PIN.commit.slice(0, 12)} (Python ${status.python}): operational \u2014 canary measured as expected.`;
  }
  return `Lizard analyzer ${status.state}: ${status.reason}`;
}

// src/complexity/diff.ts
async function git3(root, args) {
  return run2("git", ["-c", "core.quotePath=off", ...args], { cwd: root, env: gitSubprocessEnv() });
}
async function changedFiles2(root, base, untrackedToo = true) {
  const mb = await git3(root, ["merge-base", base, "HEAD"]);
  if (mb.code !== 0) return { ok: false, reason: `no merge base between ${base} and HEAD: ${mb.stderr.trim() || "unknown"}` };
  const mergeBase = mb.stdout.trim();
  const status = await git3(root, ["diff", "-z", "--name-status", "-M", "--no-ext-diff", "--no-textconv", "--ignore-submodules=all", mergeBase, "--"]);
  if (status.code !== 0) return { ok: false, reason: `git diff failed: ${status.stderr.trim()}` };
  const untracked = untrackedToo ? await git3(root, ["ls-files", "-z", "--others", "--exclude-standard"]) : { code: 0, stdout: "", stderr: "" };
  if (untracked.code !== 0) return { ok: false, reason: `git ls-files failed: ${untracked.stderr.trim()}` };
  const files = [];
  for (const entry of parseNameStatus(status.stdout)) {
    if (entry.status === "D") continue;
    if (entry.status === "A") {
      files.push({ path: entry.path, whole: true, ranges: [] });
      continue;
    }
    const hunks = await fileHunks(root, mergeBase, entry);
    if (hunks === null) return { ok: false, reason: `git diff of ${entry.path} failed` };
    files.push(hunks);
  }
  for (const path of untracked.stdout.split("\0").filter(Boolean)) files.push({ path, whole: true, ranges: [] });
  return { ok: true, mergeBase, files };
}
function parseNameStatus(out2) {
  const fields = out2.split("\0");
  const entries = [];
  for (let i = 0; i + 1 < fields.length; ) {
    const code = fields[i] ?? "";
    const letter = code.charAt(0);
    if (letter === "R" || letter === "C") {
      entries.push({ status: letter, from: fields[i + 1] ?? "", path: fields[i + 2] ?? "" });
      i += 3;
    } else {
      entries.push({ status: letter, path: fields[i + 1] ?? "" });
      i += 2;
    }
  }
  return entries.filter((e) => e.path !== "");
}
async function fileHunks(root, mergeBase, entry) {
  const paths2 = entry.from ? [entry.from, entry.path] : [entry.path];
  const diff = await git3(root, [
    "diff",
    "-U0",
    "-M",
    "--no-ext-diff",
    "--no-textconv",
    "--no-color",
    mergeBase,
    "--",
    ...paths2.map((p) => `:(literal)${p}`)
  ]);
  if (diff.code !== 0) return null;
  const ranges = parseHunkRanges(diff.stdout);
  const binary = ranges.length === 0 && /^Binary files /m.test(diff.stdout);
  return { path: entry.path, whole: binary, ranges };
}
function parseHunkRanges(diff) {
  const ranges = [];
  for (const match of diff.matchAll(/^@@ -\d+(?:,\d+)? \+(\d+)(?:,(\d+))? @@/gm)) {
    const start = Number(match[1]);
    const count = match[2] === void 0 ? 1 : Number(match[2]);
    ranges.push(count === 0 ? [start, start + 1] : [start, start + count - 1]);
  }
  return ranges;
}
async function allFiles(root, untrackedToo = true) {
  const listed = await git3(root, ["ls-files", "-z", "--cached", ...untrackedToo ? ["--others", "--exclude-standard"] : [], "--deduplicate"]);
  const gone = await git3(root, ["ls-files", "-z", "--deleted"]);
  if (listed.code !== 0 || gone.code !== 0) return { ok: false, reason: `git ls-files failed: ${listed.stderr.trim() || gone.stderr.trim()}` };
  const deleted = new Set(gone.stdout.split("\0").filter(Boolean));
  return { ok: true, files: listed.stdout.split("\0").filter((p) => p && !deleted.has(p)) };
}

// src/complexity/evaluate.ts
import { extname } from "node:path";

// src/complexity/policy.ts
import { minimatch as minimatch2 } from "minimatch";
import { z as z9 } from "zod";
var ExceptionSchema = z9.strictObject({
  path: z9.string().min(1),
  /** Lizard's long name, e.g. `init ( coder : NSCoder )`; a Swift file has several `init`s. */
  longName: z9.string().min(1),
  ccn: z9.number().int().positive(),
  kind: z9.enum(["analyzer-false-positive", "semantic"]),
  reason: z9.string().min(10),
  /** An upstream issue or PR for a false positive; the review or decision for a semantic one. */
  ref: z9.string().min(3)
});
var Glob = z9.string().min(1).refine((g) => !g.startsWith("!"), "a leading ! negates the whole pattern; name the directories instead");
var ComplexityConfigSchema = z9.strictObject({
  mode: z9.enum(["advisory", "enforce"]).default("advisory"),
  ccn: z9.number().int().positive().default(15),
  cognitiveWarn: z9.number().int().positive().default(15),
  include: z9.array(Glob).default(["**"]),
  exclude: z9.array(Glob).default([]),
  exceptions: z9.array(ExceptionSchema).default([])
});
function readConfig(manifestText) {
  if (manifestText === null) return { ok: true, enrolled: false, config: ComplexityConfigSchema.parse({}), raw: void 0 };
  let manifest;
  try {
    manifest = JSON.parse(manifestText);
  } catch (error) {
    return { ok: false, reason: `morpheus.json is not JSON: ${error.message}` };
  }
  const raw = manifest?.["complexity"];
  if (raw === void 0) return { ok: true, enrolled: false, config: ComplexityConfigSchema.parse({}), raw };
  const parsed = ComplexityConfigSchema.safeParse(raw);
  if (!parsed.success) {
    const issues = parsed.error.issues.map((i) => `${i.path.join(".") || "complexity"}: ${i.message}`).join("; ");
    return { ok: false, reason: `morpheus.json complexity is invalid \u2014 ${issues}` };
  }
  return { ok: true, enrolled: true, config: parsed.data, raw };
}
function inScope(config, path) {
  const match = (pattern) => minimatch2(path, pattern, { dot: true });
  return config.include.some(match) && !config.exclude.some(match);
}
function policyDelta(before, after) {
  const show = (value) => value === void 0 ? "(absent)" : JSON.stringify(value);
  if (show(before) === show(after)) return [];
  return [`complexity policy changed in this range`, `  before: ${show(before)}`, `  after:  ${show(after)}`];
}

// src/complexity/evaluate.ts
var GLOBAL = "*global*";
function isTouched(fn, target, all) {
  if (target === "all" || target.whole) return true;
  if (fn.name !== GLOBAL) return target.ranges.some(([lo, hi]) => fn.start <= hi && fn.end >= lo);
  const inner = all.filter((f) => f.name !== GLOBAL);
  return target.ranges.some(([lo, hi]) => hasLineOutside(lo, hi, inner));
}
function hasLineOutside(lo, hi, functions) {
  for (let line = lo; line <= hi; line++) {
    if (!functions.some((f) => f.start <= line && line <= f.end)) return true;
  }
  return false;
}
function evaluate(config, results, targets, scope2 = "changed") {
  const findings = [];
  const evaluation = { findings, targeted: 0, inTouchedFiles: 0, measuredFiles: 0 };
  const unsupported = [];
  for (const file of results) {
    if (file.status === "unsupported") unsupported.push(file.path);
    else if (file.status === "skipped") findings.push({ rule: "coverage", severity: "note", path: file.path, message: `${file.path} was not read: ${file.error ?? "skipped"}` });
    else if (file.status === "unmeasured") findings.push({ rule: "unmeasured", severity: "error", path: file.path, message: `${file.path} has a language Lizard reads but was not measured (${file.error ?? "unknown"})` });
    else evaluateFile(config, file, targets.get(file.path) ?? "all", evaluation);
  }
  if (unsupported.length) findings.push(coverageNote(unsupported));
  findings.push(...exceptionFindings(config, results, targets, scope2));
  return evaluation;
}
function evaluateFile(config, file, target, evaluation) {
  const functions = file.functions ?? [];
  evaluation.measuredFiles += 1;
  evaluation.inTouchedFiles += functions.length;
  for (const directive of file.directives ?? []) {
    evaluation.findings.push({ rule: "directive", severity: "warning", path: file.path, line: directive.line, message: `"${directive.text}" in ${file.path}:${directive.line} would hide code from Lizard; it was neutralised and the file measured in full. Generated files belong in complexity.exclude.` });
  }
  for (const fn of functions) {
    if (!isTouched(fn, target, functions)) continue;
    evaluation.targeted += 1;
    evaluation.findings.push(...functionFindings(config, file.path, fn));
  }
}
function functionFindings(config, path, fn) {
  const out2 = [];
  const line = Math.max(fn.start, 1);
  const label = fn.name === GLOBAL ? "top-level code" : fn.longName;
  const excepted = config.exceptions.some((e) => e.path === path && e.longName === fn.longName);
  if (fn.ccn > config.ccn && !excepted) {
    out2.push({ rule: "ccn-over", severity: "error", path, line, message: `${path}:${line} ${label} has CCN ${fn.ccn} (limit ${config.ccn})` });
  }
  if (fn.cognitive !== null && fn.cognitive > config.cognitiveWarn) {
    out2.push({ rule: "cognitive-over", severity: "warning", path, line, message: `${path}:${line} ${label} has cognitive complexity ${fn.cognitive} (advisory ${config.cognitiveWarn})` });
  }
  return out2;
}
function coverageNote(paths2) {
  const byExtension = /* @__PURE__ */ new Map();
  for (const p of paths2) {
    const ext = extname(p) || "(no extension)";
    byExtension.set(ext, (byExtension.get(ext) ?? 0) + 1);
  }
  const summary = [...byExtension].map(([ext, n]) => `${ext}\xD7${n}`).join(", ");
  return { rule: "coverage", severity: "note", message: `${paths2.length} file(s) in a language Lizard does not read were not measured: ${summary}` };
}
function measurements(results, targets) {
  return results.map(({ functions, ...file }) => {
    if (!functions) return file;
    const target = targets.get(file.path) ?? "all";
    return { ...file, functions: functions.map((fn) => ({ ...fn, targeted: isTouched(fn, target, functions) })) };
  });
}
function exceptionFindings(config, results, targets, scope2 = "changed") {
  const measured = new Map(results.filter((r) => r.status === "measured").map((r) => [r.path, r.functions ?? []]));
  const findings = [];
  for (const exception of config.exceptions) {
    const functions = measured.get(exception.path);
    if (functions) findings.push(judgeException(config, exception, functions.filter((f) => f.longName === exception.longName)));
    else findings.push(unanalysed(config, exception, targets.has(exception.path), scope2));
  }
  return findings;
}
function unanalysed(config, exception, targeted, scope2) {
  if (targeted) return stale(exception, "its file was not measured");
  if (scope2 === "all" && inScope(config, exception.path)) return stale(exception, "its file no longer exists (deleted or renamed); remove or move the exception");
  return note(exception, "not evaluated: its file was not analysed in this run");
}
function judgeException(config, exception, matches2) {
  if (matches2.length === 0) return stale(exception, "no function with that longName exists any more");
  if (matches2.length > 1) return stale(exception, `${matches2.length} functions share that longName; it cannot say which one it covers`);
  const ccn = matches2[0].ccn;
  if (ccn > exception.ccn) return stale(exception, `measured CCN ${ccn} exceeds the recorded ${exception.ccn}; an exception never covers growth`);
  if (ccn <= config.ccn) return warn(exception, `measured CCN ${ccn} is within the limit; remove the exception`);
  if (ccn < exception.ccn) return warn(exception, `measured CCN ${ccn} is below the recorded ${exception.ccn}; tighten it to ${ccn}`);
  return note(exception, `excepted at CCN ${ccn} (${exception.kind}: ${exception.reason}; ${exception.ref})`);
}
var where = (e) => `exception ${e.path} ${e.longName}`;
var stale = (e, why) => ({ rule: "stale-exception", severity: "error", path: e.path, message: `${where(e)}: ${why}` });
var warn = (e, why) => ({ rule: "loose-exception", severity: "warning", path: e.path, message: `${where(e)}: ${why}` });
var note = (e, why) => ({ rule: "exception", severity: "note", path: e.path, message: `${where(e)}: ${why}` });
function applyMode(config, findings) {
  if (config.mode === "enforce") return findings;
  return findings.map((f) => f.severity === "error" ? { ...f, severity: "warning" } : f);
}

// src/complexity/check.ts
async function runCheck(opts) {
  const env = opts.env ?? process.env;
  const read = await projectConfig(opts.root);
  if (!read.ok) return notRun(read.reason, false, "unknown");
  const { config, enrolled } = read;
  const tool = await toolStatus(opts.pin ?? LIZARD_PIN, env);
  if (tool.state !== "ok") return notRun(`${tool.reason}. Run \`morpheus complexity install\`.`, enrolled, config.mode);
  const scoped = await scope(opts, config);
  if (!scoped.ok) return notRun(scoped.reason, enrolled, config.mode);
  const measured = await measure(opts.root, tool.toolchain.python, tool.toolchain.lizard, [...scoped.targets.keys()]);
  if (!measured.ok) return notRun(measured.reason, enrolled, config.mode);
  const evaluation = evaluate(config, measured.files, scoped.targets, opts.all ? "all" : "changed");
  const findings = applyMode(config, evaluation.findings);
  const delta = scoped.mergeBase ? policyDelta(await baseBlock(opts.root, scoped.mergeBase), read.raw) : [];
  const exitCode = findings.some((f) => f.severity === "error") ? 1 : 0;
  return { state: "ran", enrolled, config, scope: opts.all ? "all" : "changed", mergeBase: scoped.mergeBase, delta, evaluation, findings, files: measurements(measured.files, scoped.targets), lizardVersion: measured.lizardVersion, exitCode };
}
async function projectConfig(root) {
  return readConfig(await readFile8(join7(root, "morpheus.json"), "utf8").catch(() => null));
}
function notRun(reason, enrolled, mode) {
  return { state: "not-run", reason, enrolled, mode, exitCode: 2 };
}
async function scope(opts, config) {
  const base = opts.base ?? await trunkRef(opts.root);
  if (opts.all) {
    const listed = await allFiles(opts.root, opts.untracked ?? true);
    if (!listed.ok) return listed;
    const targets = new Map(listed.files.filter((p) => inScope(config, p)).map((p) => [p, "all"]));
    const mb = await run2("git", ["merge-base", base, "HEAD"], { cwd: opts.root, env: gitSubprocessEnv() });
    return { ok: true, targets, mergeBase: mb.code === 0 ? mb.stdout.trim() : null };
  }
  const changes = await changedFiles2(opts.root, base, opts.untracked ?? true);
  if (!changes.ok) return changes;
  const inside = changes.files.filter((f) => inScope(config, f.path));
  return { ok: true, targets: new Map(inside.map((f) => [f.path, f])), mergeBase: changes.mergeBase };
}
async function trunkRef(root) {
  const trunk = await resolveTrunk(root);
  return `${trunk.remote}/${trunk.branch}`;
}
async function baseBlock(root, mergeBase) {
  const shown = await run2("git", ["show", `${mergeBase}:morpheus.json`], { cwd: root, env: gitSubprocessEnv() });
  if (shown.code !== 0) return void 0;
  const read = readConfig(shown.stdout);
  return read.ok ? read.raw : "(unreadable)";
}
async function measure(root, python, lizard, paths2) {
  if (paths2.length === 0) return { ok: true, files: [], lizardVersion: null };
  const result = await run2(python, ["-I", "-B", RUNNER_PATH, "--lizard", lizard], { cwd: root, input: JSON.stringify(paths2) });
  if (result.code !== 0) return { ok: false, reason: `the analyzer failed: ${result.stderr.trim().split("\n").pop() ?? "no output"}` };
  try {
    const parsed = JSON.parse(result.stdout);
    if (parsed.files.length !== paths2.length) return { ok: false, reason: `the analyzer returned ${parsed.files.length} results for ${paths2.length} files` };
    return { ok: true, files: parsed.files, lizardVersion: parsed.lizardVersion };
  } catch {
    return { ok: false, reason: "the analyzer printed no JSON" };
  }
}

// src/complexity/format.ts
var ORDER = { error: 0, warning: 1, note: 2 };
var MARK2 = { error: "\u2717", warning: "!", note: "\xB7" };
function formatReport(report2) {
  if (report2.state === "not-run") {
    return `Complexity check did not run (${report2.mode}${report2.enrolled ? "" : ", not enrolled"}): ${report2.reason}`;
  }
  const { config, evaluation } = report2;
  const lines = [
    `Complexity: ${verdict(report2)} \u2014 ${config.mode}${report2.enrolled ? "" : " (not enrolled; defaults)"}, CCN limit ${config.ccn}, cognitive advisory ${config.cognitiveWarn}, Lizard ${report2.lizardVersion ?? "?"}`,
    `Scope: ${report2.scope === "all" ? "every in-scope file" : `changes since ${report2.mergeBase?.slice(0, 12) ?? "?"}`} \u2014 ${evaluation.targeted} function(s) checked, ${evaluation.inTouchedFiles} in ${evaluation.measuredFiles} measured file(s)`
  ];
  for (const line of report2.delta) lines.push(`! ${line}`);
  if (config.exclude.length) lines.push(`Excluded by complexity.exclude: ${config.exclude.join(", ")}`);
  if (config.include.join() !== "**") lines.push(`Limited by complexity.include: ${config.include.join(", ")}`);
  for (const f of sorted(report2.findings)) lines.push(`${MARK2[f.severity]} ${f.message}`);
  return lines.join("\n");
}
function verdict(report2) {
  const errors = report2.findings.filter((f) => f.severity === "error").length;
  const warned = report2.delta.length > 0 || report2.findings.some((f) => f.severity === "warning");
  if (errors) return `${errors} blocking finding(s)`;
  return warned ? "passes with warnings" : "passes";
}
function sorted(findings) {
  return [...findings].sort((a, b) => ORDER[a.severity] - ORDER[b.severity]);
}
function annotations(report2) {
  if (report2.state === "not-run") return [`::warning::${escape(`Complexity check did not run: ${report2.reason}`)}`];
  const out2 = report2.delta.length ? [`::warning title=Complexity policy changed::${escape(report2.delta.join("\n"))}`] : [];
  for (const f of report2.findings) {
    if (f.severity === "note") continue;
    const at = f.path ? ` file=${property(f.path)}${f.line ? `,line=${f.line}` : ""}` : "";
    out2.push(`::${f.severity}${at}::${escape(f.message)}`);
  }
  return out2;
}
var escape = (s) => s.replace(/%/g, "%25").replace(/\r/g, "%0D").replace(/\n/g, "%0A");
var property = (s) => escape(s).replace(/:/g, "%3A").replace(/,/g, "%2C");
function stepSummary(report2) {
  const body = formatReport(report2).split("\n");
  return ["## Complexity", "", "```", ...body, "```", ""].join("\n");
}

// src/cli/complexity.ts
async function install(check2) {
  if (check2) {
    const status = await toolStatus();
    console.log(formatStatus(status));
    if (status.state !== "ok") console.log("\nRun `morpheus complexity install`; it is idempotent and pinned.");
    return status.state === "ok" ? 0 : 1;
  }
  const result = await installLizard();
  if (!result.ok) {
    console.log(`Could not install the pinned Lizard analyzer: ${result.reason}`);
    return 1;
  }
  console.log(formatStatus(result.status));
  console.log(result.changed ? "Installed." : "Already installed; nothing changed.");
  return 0;
}
async function check(root, flags) {
  const all = flags.all || flags.ci && await enforcing(root);
  const report2 = await runCheck({ root, all, untracked: !flags.ci, ...flags.base ? { base: flags.base } : {} });
  if (flags.json) console.log(JSON.stringify(report2, null, 2));
  else console.log(formatReport(report2));
  if (flags.ci) await reportToGitHub(report2);
  return report2.exitCode;
}
async function enforcing(root) {
  const read = await projectConfig(root);
  return read.ok && read.config.mode === "enforce";
}
async function reportToGitHub(report2) {
  for (const line of annotations(report2)) console.log(line);
  const summary = process.env["GITHUB_STEP_SUMMARY"];
  if (summary) await appendFile(summary, stepSummary(report2));
}
var PROMPT_PATH = new URL("../complexity/refactoring-prompt.md", import.meta.url);
export {
  check,
  validate2 as inbox,
  index,
  install,
  pr,
  rules,
  validate3 as team,
  validate
};
