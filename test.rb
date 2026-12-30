require "yaml"
require "open3"
require "tmpdir"

workflow = YAML.safe_load(File.read(".github/workflows/release-preflight.yml"))
job = workflow.fetch("jobs").fetch("verify")
script = job.fetch("steps").find { |s| s["id"] == "source" }.fetch("run")
sha = "a" * 40
newer = "b" * 40
defaults = {
  "EXPECTED_SHA" => sha, "GITHUB_REF" => "refs/heads/main", "GITHUB_REPOSITORY" => "example/app",
  "GITHUB_RUN_ATTEMPT" => "2", "ALLOW_PINNED_SOURCE" => "false", "MAIN" => sha,
  "MERGE" => sha, "ANCESTRY" => "ahead", "HEAD_SHA" => sha
}
fixtures = <<~'BASH'
  git() {
    case "$1" in
      rev-parse) echo "$HEAD_SHA" ;;
      status) echo "${DIRTY:-}" ;;
      *) return 1 ;;
    esac
  }
  gh() {
    case "$*" in
      *"/git/ref/heads/main"*) echo "$MAIN" ;;
      *"/compare/$EXPECTED_SHA...$MAIN"*) echo "$ANCESTRY" ;;
      *"/commits/$EXPECTED_SHA/pulls"*) printf '7\tmain\t%s\n' "$MERGE" ;;
      *) return 1 ;;
    esac
  }
BASH
pinned = { "MAIN" => newer, "ALLOW_PINNED_SOURCE" => "true" }
receipt = "sha=#{sha}\npr=7\n"
cases = {
  "current merge" => [{}, receipt + "current-main-attempt=2\n"],
  "reviewed ancestor" => [pinned, receipt],
  "older default" => [{ "MAIN" => newer }, nil],
  "divergent pin" => [pinned.merge("ANCESTRY" => "diverged"), nil],
  "unreviewed" => [{ "MERGE" => newer }, nil],
  "wrong branch" => [{ "GITHUB_REF" => "refs/heads/topic" }, nil],
  "wrong checkout" => [{ "HEAD_SHA" => newer }, nil],
  "dirty" => [{ "DIRTY" => " M file" }, nil]
}
Dir.mktmpdir do |dir|
  cases.each do |name, (inputs, expected)|
    output = File.join(dir, name)
    env = defaults.merge(inputs).merge("GITHUB_OUTPUT" => output)
    log, status = Open3.capture2e(env, "bash", "-c", fixtures + script, unsetenv_others: true)
    actual = File.exist?(output) ? File.read(output) : nil
    abort "#{name} failed: #{log}" unless status.success? == !expected.nil? && actual == expected
    puts "ok #{name}"
  end
end

pr = YAML.safe_load(File.read(".github/workflows/pr-check.yml"))
steps = pr.fetch("jobs").fetch("conventions").fetch("steps")
base = steps.find { |s| s.dig("with", "path") == "checker-base" }
raise "unexpected base source" unless base.fetch("if") == "needs.head.outputs.superseded-by == '' && github.repository_id == '1315563549' && github.base_ref == 'main'" &&
  base.fetch("uses").start_with?("actions/checkout@") &&
  base.fetch("with") == { "ref" => '${{ github.event.pull_request.base.sha }}', "persist-credentials" => false, "path" => "checker-base" }
install = steps.find { |s| s["name"] == "Install the public check runtime" }
raise "wrong event base" unless install.fetch("env").fetch("EVENT_BASE") == base["with"]["ref"]
raise "wrong builder" unless install["working-directory"] == ".morpheus"
commands = <<~'BASH'
  git() { [[ "$*" == "-C ../checker-base rev-parse HEAD" ]] && echo "$HEAD_SHA"; }
  pnpm() { echo "pnpm $*"; }
  node() { echo "node $*"; return "$BUILD_STATUS"; }
BASH
common = { "GITHUB_BASE_REF" => "main", "GITHUB_REPOSITORY_ID" => "1315563549", "HEAD_SHA" => sha, "EVENT_BASE" => sha, "BUILD_STATUS" => "0" }
build = "pnpm install --ignore-scripts --frozen-lockfile\nnode refresh.mjs ../checker-base\n"
{
  "ordinary caller" => [{ "GITHUB_REPOSITORY_ID" => "123" }, true, "pnpm install --prod --ignore-scripts --frozen-lockfile\n"],
  "non-main core PR" => [{ "GITHUB_BASE_REF" => "topic" }, true, "pnpm install --prod --ignore-scripts --frozen-lockfile\n"],
  "core base" => [{}, true, build + "Built Morpheus checks from event base #{sha}\n"],
  "missing base" => [{ "EVENT_BASE" => "" }, false, ""],
  "wrong base" => [{ "HEAD_SHA" => newer }, false, ""],
  "failed rebuild" => [{ "BUILD_STATUS" => "1" }, false, build]
}.each do |name, (overrides, success, expected)|
  log, status = Open3.capture2e(common.merge(overrides), "bash", "-c", commands + install.fetch("run"), unsetenv_others: true)
  raise "#{name}: #{log}" unless status.success? == success && log == expected
  puts "ok #{name}"
end

web = YAML.safe_load(File.read(".github/workflows/web-ci.yml"))
inputs = web.fetch(true).fetch("workflow_call").fetch("inputs")
raise "unexpected web defaults" unless inputs.transform_values { |v| v.fetch("default") } == {
  "working-directory" => "apps/web", "node-version" => "22", "pnpm-version" => "",
  "build-tokens" => true, "run-e2e" => false
}
job = web.fetch("jobs").fetch("web")
raise "unexpected web access" unless web["permissions"] == { "contents" => "read" } &&
  job["runs-on"] == "ubuntu-latest" && job["steps"].first.fetch("with") == { "persist-credentials" => false }
commands = job.fetch("steps").select { |step| step.key?("run") }
raise "wrong web execution order" unless commands.map { |s| s["run"] } == [
  "pnpm install --frozen-lockfile", "pnpm run build:tokens", "pnpm run --if-present typecheck",
  "pnpm run --if-present lint", "pnpm run --if-present test", "pnpm build",
  "pnpm exec playwright install --with-deps chromium && pnpm exec playwright test"
]
raise "wrong web directory" unless commands.map { |s| s["working-directory"] } ==
  [nil, nil, *(['${{ inputs.working-directory }}'] * 4), nil]
raise "wrong optional steps" unless commands.map { |s| s["if"] } ==
  [nil, '${{ inputs.build-tokens }}', nil, nil, nil, nil, '${{ inputs.run-e2e }}']
puts "ok hosted web checks"

firebase = YAML.safe_load(File.read(".github/workflows/firebase-tests.yml"), aliases: true)
raise "unexpected Firebase permissions" unless firebase["permissions"] == { "contents" => "read" }
raise "unexpected Firebase jobs" unless firebase.fetch("jobs").keys == %w[emulators e2e]
firebase.fetch("jobs").each do |name, spec|
  group = 'firebase-tests-' + name + '-${{ inputs.concurrency-key || github.ref }}'
  raise "unexpected cancellation" unless spec["concurrency"] ==
    { "group" => group, "cancel-in-progress" => "${{ inputs.concurrency-key == '' }}" }
  steps = spec.fetch("steps")
  raise "checkout persisted credentials" unless steps.first.dig("with", "persist-credentials") == false
  step = steps.find { |s| s.dig("env", "SUITE") }
  input = name == "emulators" ? "emulator-script" : "e2e-script"
  raise "wrong suite" unless step.dig("env", "SUITE") == '${{ inputs.' + input + ' }}'
  ["test:unit", "failed", "test:unit; exit 0"].each do |suite|
    shell = 'pnpm() { [[ $# == 2 && $1 == run && $2 == test:unit ]]; }' + "\n" + step.fetch("run")
    _, status = Open3.capture2e({ "SUITE" => suite }, "bash", "-ec", shell, unsetenv_others: true)
    raise "unexpected suite result" unless status.success? == (suite == "test:unit")
  end
  puts "ok Firebase #{name}"
end

node_ci = YAML.safe_load(File.read(".github/workflows/node-ci.yml"))
check = node_ci.fetch("jobs").fetch("check")
raise "unexpected Node access" unless node_ci["permissions"] == { "contents" => "read" } &&
  check["runs-on"] == "ubuntu-latest" && check["steps"].first.dig("with", "persist-credentials") == false
required = check.fetch("steps").select { |s| s.key?("run") }
raise "optional Node check" if required.any? { |s| s.key?("if") || s["continue-on-error"] }
commands = required.map { |s| s.fetch("run") }
raise "unexpected Node commands" unless commands ==
  ["pnpm install --frozen-lockfile", "pnpm typecheck", "pnpm test", "pnpm run build"]
puts "ok required Node checks"
