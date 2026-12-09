# Branching and review workflow

## Flow

1. Issue opened with a form. It gets `status: needs triage` automatically.
2. A maintainer triages: adds a `type:` label and either `status: accepted`
   or closes it with a reason.
3. Contributor branches from `main`: `<type>/<issue-number>-<description>`.
4. Contributor opens one pull request that says `Closes #<issue-number>`.
5. Automation labels the pull request by area and size and runs the checks.
   Pull requests from forks are labelled by a maintainer, because GitHub gives
   them a read-only token.
6. A maintainer reviews. Changes are pushed to the same branch.
7. Squash merge into `main`. The issue closes and the branch is deleted.

One issue, one branch, one pull request. Never stack a second feature on a
branch that is already in review; branch again from `main`.

## Labels

| Group  | Labels                                                                                                                                     |
| ------ | ------------------------------------------------------------------------------------------------------------------------------------------ |
| Type   | `type: bug`, `type: feature`, `type: docs`, `type: chore`, `type: security`                                                                |
| Status | `status: needs triage`, `status: accepted`, `status: needs info`, `status: blocked`                                                        |
| Area   | `area: dashboard`, `area: extension`, `area: worker`, `area: tracking-core`, `area: providers`, `area: branding`, `area: docs`, `area: ci` |
| Size   | `size: small`, `size: medium`, `size: large`                                                                                               |
| Other  | `good first issue`, `help wanted`, `dependencies`, `duplicate`, `wontfix`                                                                  |

Labels are defined in `.github/labels.json` and synced by the
`Sync labels` workflow. Edit the file, not the repository settings.

## Branch protection for `main`

`.github/rulesets/main.json` holds the ruleset that is active on `main`. To
recreate it, import the file under **Settings → Rules → Rulesets → New
ruleset → Import a ruleset**.

Active now, sized for a single maintainer:

- Pull request required. No approval count, because GitHub does not let an
  author approve their own pull request.
- Conversations must be resolved.
- Linear history: squash or rebase merges only.
- No force pushes, no deletion.
- Organisation owners and repository admins can always bypass these rules,
  so a maintainer can never be locked out. Contributors cannot.

To add once the workflows are on `main`:

- Required checks: `Branch, title and linked issue`, `Type check and build`.

To add when a second maintainer joins:

- 1 approval, stale approvals dismissed on new commits.
- Code owner review (needs the `@MatrixLab-io/maintainers` team).

Also recommended in **Settings → General**: allow squash merging only, enable
"Automatically delete head branches", and enable private vulnerability
reporting under **Settings → Code security**.

## Maintainer checklist before merging

- [ ] One issue, one concern in the diff.
- [ ] All required checks are green.
- [ ] No "Read" wording for pixel requests, no planned feature shown as working.
- [ ] No new central storage of user data, no new paid or mandatory service.
- [ ] Screenshots present for UI changes.
- [ ] `CHANGELOG.md` updated for user-visible changes.
