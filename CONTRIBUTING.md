# Contributing to InboxBeacon

Thanks for wanting to help. This guide exists to keep reviews fast and to
avoid pull requests that can't be merged. Automated checks enforce most of it,
so reading this first saves you a round trip.

## The one rule

**One feature = one issue = one branch = one pull request.**

- Do not work on several features in one branch.
- Do not close several feature issues with one pull request.
- If you notice an unrelated bug while working, open a separate issue for it.

Mixed branches cause merge conflicts and make review slow, so they are closed
and asked to be split.

## Before you write code

1. **Search existing issues** so you don't duplicate one.
2. **Open an issue** with the bug report or feature request form.
3. **Wait for the `status: accepted` label** on feature requests. A maintainer
   adds it once the idea fits the project scope. Pull requests for features
   that were never accepted are usually closed. Bug fixes and documentation
   fixes don't need to wait.
4. Comment on the issue to say you are taking it.

InboxBeacon is deliberately small. It is not a CRM, marketing platform or bulk
sender, and requests that move it in that direction will be declined.

## Fork and clone

You can't push to this repository directly. Work in your own fork and open a
pull request from it. This is the usual GitHub open-source flow.

1. Choose **Fork** at the top of the repository page.
2. Clone your fork and add this repository as `upstream`:

   ```bash
   git clone https://github.com/<your-username>/inboxbeacon.git
   cd inboxbeacon
   git remote add upstream https://github.com/MatrixLab-io/inboxbeacon.git
   ```

3. Before each new branch, update `main` from `upstream`:

   ```bash
   git checkout main
   git pull upstream main
   git push origin main
   ```

4. Create a branch (see below), commit, and push it to your fork:

   ```bash
   git checkout -b fix/57-duplicate-open-events
   git push -u origin fix/57-duplicate-open-events
   ```

5. Open a pull request from your fork's branch into `MatrixLab-io/inboxbeacon`
   `main`. GitHub offers a **Compare & pull request** button after the push.

If `main` moves on while your pull request is open, rebase rather than merge:

```bash
git fetch upstream
git rebase upstream/main
git push --force-with-lease
```

### What happens when you open a pull request

- If it's your first contribution, the checks wait until a maintainer approves
  running them. This is a GitHub safeguard for public repositories.
- The checks run with read-only access. Nothing in a pull request can reach
  secrets or write to the repository.
- **The pull request can't be merged until every required check passes.** A
  red check means the merge button stays disabled. Read the check's summary,
  fix the problem, and push to the same branch; the checks run again.
- A maintainer adds the area and size labels, because pull requests from forks
  can't add labels themselves.

## Branches

Create your branch from an up-to-date `main` and name it:

```
<type>/<issue-number>-<short-description>
```

| Type       | Use for                                       |
| ---------- | --------------------------------------------- |
| `feature`  | New user-facing capability                    |
| `fix`      | Bug fix                                       |
| `docs`     | Documentation only                            |
| `refactor` | Code change with no behaviour change          |
| `test`     | Tests only                                    |
| `chore`    | Tooling, dependencies, repository maintenance |
| `ci`       | CI and automation                             |

Examples: `feature/42-notification-center`, `fix/57-duplicate-open-events`.

Lowercase letters, digits and hyphens only. The issue number in the branch
name must match the issue the pull request closes.

## Commits

- Imperative mood, sentence case, no trailing period, about 72 characters:
  `Add status filter to tracking history`.
- One logical change per commit.
- Explain _why_ in the body when it isn't obvious.

## Pull requests

- Title follows the commit rules above.
- The description contains exactly one closing reference: `Closes #<issue>`.
- Fill in every section of the template. UI changes need before and after
  screenshots.
- Keep it small. Pull requests over 600 changed lines are labelled
  `size: large` and take much longer to review; over 1500 lines they are
  normally asked to be split.
- Keep your branch up to date with `main` by rebasing. `main` has linear
  history and merges are squashed.

### Checks that must pass

| Check        | What it verifies                                                      |
| ------------ | --------------------------------------------------------------------- |
| Branch name  | Matches `<type>/<issue-number>-<description>`                         |
| PR title     | Sentence case, imperative, no trailing period, 72 characters or fewer |
| Linked issue | Exactly one `Closes #N`, matching the branch, and the issue is open   |
| Template     | No required section left empty                                        |
| CI           | Formatting, type check, lint, tests and build                         |
| CodeQL       | No security problems found by static analysis                         |
| Dependencies | No new dependency with a known moderate or higher vulnerability       |

These are required: a pull request that fails any of them can't be merged, and
isn't reviewed until it is fixed. Run `npm run format:check`, `npm run
typecheck`, `npm run lint`, `npm test` and `npm run build` locally to catch
problems before you push.

## Project rules that reviewers will hold you to

- **Never call a tracking pixel request "read".** Use the status vocabulary:
  Detected open, Possible automated open, No detected open, Tracking
  unavailable.
- **Don't fake capability.** Planned providers and features are labelled as
  planned. Don't invent provider APIs or rely on undocumented ones.
- **Local first.** Email subjects, addresses and bodies stay in the browser.
  Don't add central storage of user data.
- **No new paid or mandatory services**, and no traditional backend server.
- **Don't change approved UI** while wiring up functionality. UI changes get
  their own issue and review.
- TypeScript strict mode, no unused dependencies, tests for critical logic.

## Development setup

Requirements: Node.js 22 or later.

```bash
npm install
npm run dev        # start the dashboard
npm run typecheck  # type check
npm run lint       # lint
npm test           # unit tests
npm run build      # production build
npm run format     # format with Prettier
```

## Reporting security issues

Do not open a public issue. See [SECURITY.md](SECURITY.md).

## Code of conduct

Participation is covered by the [Code of Conduct](CODE_OF_CONDUCT.md).
