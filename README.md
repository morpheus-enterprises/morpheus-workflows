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

## Hosted web checks

Use a separate caller workflow name for each site. A newer run cancels the
previous run for the same workflow name and ref.

```yaml
jobs:
  web:
    permissions:
      contents: read
    uses: morpheus-enterprises/morpheus-workflows/.github/workflows/web-ci.yml@main
    with:
      node-version: "24"
      working-directory: apps/web
      build-tokens: true
```

The hosted Ubuntu job installs from the root pnpm lockfile. Set `build-tokens`
to false if the root has no `build:tokens` script. The site must provide a
`build` script. Its `typecheck`, `lint` and `test` scripts run when present.
Set `run-e2e` to true for Playwright tests from the repository root.

## Firebase emulator tests

Call the workflow from a repository with a pnpm lockfile and Firebase emulator
configuration at the root. The caller supplies its test scripts. Use a demo
project and point the client at the emulators. No deployment access is required.

```yaml
jobs:
  firebase:
    permissions:
      contents: read
    uses: morpheus-enterprises/morpheus-workflows/.github/workflows/firebase-tests.yml@main
    with:
      node-version: "24"
      working-directory: apps/web
```

The `emulators` job runs the root `test:emulator` script. The `e2e` job runs
`build:tokens`, installs Chromium from the site directory, and runs the root
`test:e2e` script. Set `run-e2e` or `build-tokens` to false to skip that job or
token build. Use `emulator-script` and `e2e-script` for alternate script names.
By default newer runs cancel older ones on the same ref. Set `concurrency-key`
to a unique value per run when independent runs must finish.

## Node projects

Use this hosted check for a pnpm project with a root lockfile and required
`typecheck`, `test` and `build` scripts. Declare `packageManager` in the root
`package.json` or supply `pnpm-version`. The default Node version is 22.
The following job reports as `node / check`.

```yaml
jobs:
  node:
    permissions:
      contents: read
    uses: morpheus-enterprises/morpheus-workflows/.github/workflows/node-ci.yml@main
```
