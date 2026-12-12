# Contributing to Orchestra

Start with [developer setup](docs/DEVELOPMENT.md), [Clean Architecture](docs/ARCHITECTURE.md) and the [documentation index](docs/README.md).

## One spec, one branch, one PR

1. Fetch main and inspect existing specs and open PRs. Reserve the next unused three-digit number and a short slug. Use `git switch -c NNN-short-name origin/main` with the actual name before writing a new spec.
2. Keep `specs/NNN-short-name/` on its matching branch. Spec Kit is configured without automatic Git branch creation. Check the generated folder name. Include `spec.md`, `plan.md`, `tasks.md` and `progress.md`. Link it from [the register](specs/README.md).
3. Describe outcomes, exclusions, acceptance criteria and risks. Design the smallest change and list tasks with evidence. Never combine new specs in one PR.
4. Use short, readable functions and explicit failure cases. Test the changed boundary. Document each step in the same change. Follow [the documentation rules](docs/DOCUMENTATION.md).
5. Run `npm run format`, `npm run check`, `npm run demo`, the Spec Kit prerequisite check and `git diff --check`. Review staged files for credentials and local data.
6. With authorization, publish the feature branch and open one PR against main. Keep follow-up commits on that branch through review. Use draft status for incomplete work. No direct feature pushes to main. Merge approved work by rebase.

If a new feature needs an unmerged change, document the dependency and use a stacked PR only when needed. Retarget it after the base merges. Small documentation fixes can use a focused PR without a new product spec.

## Review expectations

Explain impact, affected requirements, validation and rollback. Include the tested host tag for any host claim. Distinguish simulations from live checks. Never include provider credentials or private artifacts. Contributions are under the [MIT license](LICENSE).
