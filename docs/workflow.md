# Branching and review workflow

## Flow

1. Issue opened with a form. It gets `status: needs triage` automatically.
2. A maintainer triages: adds a `type:` label and either `status: accepted`
   or closes it with a reason.
3. Contributor forks the repository and branches from an up-to-date `main`:
   `<type>/<issue-number>-<description>`. Maintainers may branch in this
   repository directly.
4. Contributor opens one pull request that says `Closes #<issue-number>`.
5. Automation runs the checks. For a first-time contributor, a maintainer
   first approves the workflow run (**Approve and run** on the pull request).
   Same-repository pull requests are labelled by area and size automatically;
   pull requests from forks are labelled by a maintainer, because GitHub gives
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
- Linear history, squash merges only.
- Required checks: `Branch, title and linked issue`, `Type check and build`,
  `CodeQL (javascript-typescript)`, `CodeQL (actions)`, `Dependency review`.
- No force pushes, no deletion.
- Organisation owners and repository admins can always bypass these rules,
  so a maintainer can never be locked out. Contributors cannot.

To add when a second maintainer joins:

- 1 approval, stale approvals dismissed on new commits.
- Code owner review (needs the `@MatrixLab-io/maintainers` team).

## Repository settings

Active now:

- **General:** squash merging only, with the pull request title as the commit
  title. Head branches are deleted automatically after merge, and pull requests
  offer "Update branch".
- **Actions:** the default `GITHUB_TOKEN` is read-only. Each workflow asks for
  the extra permissions it needs in its own `permissions:` block. Pull requests
  from forks never get write access or secrets, and first-time contributors
  need a maintainer's approval before their workflows run.
- **Code security:** secret scanning with push protection, Dependabot security
  updates, and private vulnerability reporting (the channel `SECURITY.md`
  points to).

Workflows use `pull_request`, never `pull_request_target`, so code from a fork
always runs without access to secrets.

## Deployment

Cloudflare Workers Builds deploys `main`: the website (`inboxbeacon-website`)
on every merge, the tracking server (`inboxbeacon-worker`) when its code or the
lockfile changes. Each build reports a `Workers Builds: <name>` check on the
commit.

When one of those succeeds, the `Deployment check` workflow probes production:
pages, the `/docs/` redirect, the security headers and the store link on
inboxbeacon.app; and `robots.txt`, a tracking image (with a HEAD request, which
is never recorded as an open) and the API's credential check on
api.inboxbeacon.app. It also runs daily and can be started by hand from the
Actions tab. A failure shows red there and is emailed to the maintainer.

Run the same probes locally:

```bash
.github/scripts/check-deployment.sh website
.github/scripts/check-deployment.sh worker
```

## Maintainer checklist before merging

- [ ] One issue, one concern in the diff.
- [ ] All required checks are green.
- [ ] No "Read" wording for pixel requests, no planned feature shown as working.
- [ ] No new central storage of user data, no new paid or mandatory service.
- [ ] Screenshots present for UI changes.
- [ ] `CHANGELOG.md` updated for user-visible changes.
