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
