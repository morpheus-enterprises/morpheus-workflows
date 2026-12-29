# Morpheus Workflows

Shared GitHub Actions for public and private projects. Callers need only their own
GitHub workflow token. This repository contains no app signing or distribution logic.

## Release preflight

The check requires a merged pull request matching the current main commit. Enforce review with branch protection. Use the exact output
commit for every build and publishing step. The following example assumes a release
started on main. Grant write access only to the publishing job if required.

```yaml
permissions:
  contents: read
  pull-requests: read

jobs:
  preflight:
    uses: morpheus-enterprises/morpheus-workflows/.github/workflows/release-preflight.yml@main
  build:
    needs: preflight
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@3d3c42e5aac5ba805825da76410c181273ba90b1
        with:
          ref: ${{ needs.preflight.outputs.sha }}
          persist-credentials: false
```

Use a reviewed full commit SHA instead of `@main` when you need a fixed version.
`allow-pinned-source` is reserved for controllers which independently enforce release
ordering. A pinned commit must still be a reviewed merge contained in main.

## Development

Run `ruby test.rb` and `actionlint .github/workflows/*.yml`. The tests run the
workflow's shell with local fixtures and no network. See [AGENTS.md](AGENTS.md) for
the boundary between public automation and private delivery work.

## Project validation

Call `pm-check.yml` for project records and `pr-check.yml` for PR conventions.
Both load this repository's protected main, even if the workflow definition is
pinned. Projects use the published checks without access to any other private
repository. Only for PRs targeting protected `main` in Morpheus (repository ID `1315563549`),
the PR workflow rebuilds the allowed check subset from that PR's exact base
commit. It uses the same generator and input list as a public refresh. The
result stays on the runner. A missing base or failed build fails the check.

The default product directory is
`hq/product`. Set `inbox-dir` to an empty string for projects with no team inboxes.

```yaml
jobs:
  pm:
    uses: morpheus-enterprises/morpheus-workflows/.github/workflows/pm-check.yml@main
  pr:
    if: github.event_name == 'pull_request'
    permissions:
      contents: read
      pull-requests: read
    uses: morpheus-enterprises/morpheus-workflows/.github/workflows/pr-check.yml@main
```

Preserve existing event filters and draft conditions when migrating an application.
Run `pnpm install --frozen-lockfile` and `node --test checks.test.mjs` locally.
