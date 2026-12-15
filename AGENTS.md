# Working on Morpheus Workflows

Use this repository for reusable checks that anyone can inspect and execute using
only public dependencies and the calling repository's GitHub token. Keep a single
implementation here. Projects call it with a thin workflow. Before adding a new
workflow, check existing jobs and inputs and reuse them when they fit.

Keep iOS delivery, signing, deployment credentials, host enrollment, internal
operations and project records in their private repositories. If a public check
requires private source, stop and separate the dependency before publishing.
Never import a private repository's Git history, full CLI, build cache or logs.

Work on a branch. Run the tests in README.md and inspect the complete staged diff.
Exercise success and rejection paths against the real workflow. Preserve required
job names and output contracts. Obtain independent review and pass required CI
before merging through a pull request. Changes to main reach every floating caller.
When moving a workflow, verify caller checks on the new path before retiring the old one.
