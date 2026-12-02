# Contributing

This repo holds **static HTML dashboard prototypes**. To keep the project focused and easy to review, please follow these rules.

## What you may edit

Only these two files should receive feature or design updates:

| File | Purpose |
|------|---------|
| `EnterpriseDashboard.html` | Enterprise consent dashboard |
| `regulator-portal-migration-dashboard 2.html` | Regulator portal migration dashboard |

All dashboard changes belong **inside these files**. Do not add new HTML files, split dashboards into separate assets, or introduce a build step unless a maintainer asks for it.

## What you should not edit

| File | Role |
|------|------|
| `DESIGN_GUIDELINES.md` | Shared design reference — read-only for contributors |
| `.github/` | Repo workflow — maintainer-only |
| `CONTRIBUTING.md` | Collaboration rules — maintainer-only |

If you think the design guidelines need an update, open an issue and describe the change instead of editing the file directly.

## Before you start

1. Read `DESIGN_GUIDELINES.md` — colours, typography, layout, and components must match the shared tokens and patterns described there.
2. Open the HTML file you are changing in a browser and confirm your edit renders correctly.
3. Keep each dashboard **self-contained** (HTML, CSS, and JS stay in the same file).

## Workflow

1. **Fork** the repo (or create a branch if you have write access).
2. **Edit only** one or both of the HTML files listed above.
3. **Test locally** — open the changed file(s) in your browser.
4. **Open a pull request** with:
   - Which HTML file(s) you changed
   - A short description of what changed and why
   - A screenshot of the updated view (if the change is visual)
5. **Keep PRs small** — one dashboard or one logical change per PR when possible.

## Pull request checklist

- [ ] I changed only `EnterpriseDashboard.html` and/or `regulator-portal-migration-dashboard 2.html`
- [ ] I did not add new HTML files or external dependencies
- [ ] I followed `DESIGN_GUIDELINES.md` (tokens, fonts, spacing, status colours)
- [ ] I tested the dashboard in a browser
- [ ] I included a screenshot for visual changes

## What not to submit

- New HTML files or renamed dashboard files
- Changes to `DESIGN_GUIDELINES.md`, `CONTRIBUTING.md`, or CI/config without maintainer approval
- Hardcoded colours, fonts, or shadows that bypass the design tokens
- Large unrelated refactors mixed with feature work

## Questions or larger changes

Open a GitHub issue before starting work if you want to:

- Add a new dashboard file
- Change the repo structure or tooling
- Update the design guidelines

Maintainers will review PRs and may ask you to revise if changes fall outside these rules.
