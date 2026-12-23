# FCE Workstream Dashboard

A live dashboard of the FCE workstreams, built from Jira. It shows the progress of each workstream and its epics, and a status that tells leadership if each workstream will finish by its target end.

- **Live dashboard:** https://claude.ai/artifact/HPM7uG7kWRYWdKuxcHTnUn (a claude.ai artifact, shared with the organization)
- **Source:** `index.html` in this folder. It is one self-contained HTML page.
- **Tests:** `npm test` (see [Tests](#tests)).
- **Why things are the way they are:** [docs/decisions.md](docs/decisions.md).

## How it works

The page runs in claude.ai. It reads Jira **live, with the Atlassian connection of the person who opens it**, through the "Atlassian MCP" connector (`searchJiraIssuesUsingJql`, and `executeRead` for one operation). Nothing is stored on a server.

To see data, a viewer needs:
1. The Atlassian connector added in claude.ai **Settings → Connectors**, with their work account.
2. Jira access to `neumo.atlassian.net`.

If Jira returns a login or "request access" page, the dashboard shows a long error. The usual cause is no Jira access, or a connector linked to another site.

## What the page shows

For each **workstream** (a group of epics):
- A progress bar with 5 colored **status buckets** (see below), the counts, and the percentage of closed work items.
- **Target end** (set in the page config) and **Forecast** finish date.
- A **status**: On track (green), Caution (yellow), At risk (red), or Not started (grey), with the reasons.

For each **epic** (open a workstream): the progress bar, its target end (the Jira **Due date** of the epic), and the "Story Closed" percentage. Open an epic to see its work items: Key, Summary, Type, Status, Assignee.

## Configuration: the `INITIATIVES` list in `index.html`

Each workstream is one entry (the code says "initiative"; the page says "workstream"):

| Field | Meaning |
|---|---|
| `id` | Short id, used in the page link (`#id`). |
| `name` | Name shown on the page. |
| `space` | Jira project key shown under the name. |
| `epics` | Epic keys, **or** leave empty and use `parents`. |
| `parents` | Jira Initiative keys; their child epics are found automatically. |
| `optional` | Epic keys shown, but not counted in the workstream totals or status. |
| `due` | Workstream target end, `YYYY-MM-DD`. Required for a status. Not stored in Jira. |
| `start` | Planned start, `YYYY-MM-DD`. Before it, the status is grey "Not started". |
| `doneAt: "cc"` | For the status and forecast only: Code complete and In QA count as done. |

Current workstreams:

| Workstream | Source | Target end | Notes |
|---|---|---|---|
| Attorney - Feature Development | 16 epics (AAT-1374 … AAT-539, ACT-2882) | Jan 29, 2027 | `doneAt: "cc"` |
| Attorney - Go Live | Child epics of AAT-389 | Jun 14, 2027 | Planned start Feb 1, 2027 |
| Cloud Migration | Child epics of ACT-9705 | Mar 21, 2027 | ACT-10204 is optional |
| FCE 11 Stabilization | ACT-9722, ACT-9723, ACT-9283, ACT-9424 | Jan 29, 2027 | |

Epic target ends come from the Jira **Due date** field of each epic. To change one, edit it in Jira.

## Status buckets

| Bucket | Jira statuses |
|---|---|
| Closed | Jira "Done" category (Closed, Resolved, Archived), plus Transferred to Support |
| In QA | In Testing, Ready for UAT, Deployed to UAT, Testing on UAT, PM Review, Ready for Production |
| Code complete | Code Review, Build Needed, Ready To Test |
| In Dev | In Dev, In Progress, Reopened, Functional Design, Technical Design, and any other "In Progress" category status |
| Not started | Open, Ready for Dev, Open (migrated), blocked statuses (On Hold, Waiting for Info, Requirements clarification, Blocked, Pending, Impeded), and any other "To Do" category status |

In the code: `PIPE`, `CLOSED`, `NOT_STARTED` and `BLOCKED`.

## Workstream status rules

Constants: `VEL_TYPES` and `RISK` in `index.html`.

- **Velocity** = stories and bugs closed in the last 6 weeks ÷ 6. Only the Jira types Story and Bug count; tasks and other types do not.
- **Forecast finish** = today + open stories and bugs ÷ velocity.
- **At risk** (red): forecast more than 2 weeks after the target end; or the target end passed with open stories or bugs; or no velocity (nothing closed in 6 weeks) with 8 weeks or less left.
- **Caution** (yellow): forecast 1 day to 2 weeks late; or no velocity; or more stories and bugs added than closed in the last 4 weeks; or an epic ends after the workstream target end, has no work items or has no target end; or any work item is blocked.
- **On track** (green): none of the above.
- **Not started** (grey): before the `start` date. Velocity rules are off, and planning gaps show as notes. From 4 weeks before the start, open planning gaps give Caution.
- **Attorney - Feature Development** (`doneAt: "cc"`): Code complete and In QA count as done. Its velocity counts stories and bugs that reached Code complete or later for the first time in the last 6 weeks, from the Jira status history (a `status CHANGED TO … AFTER -42d` JQL query). If that query fails, the status uses Closed and says so. The progress bar and percentage still use Closed.

"Closed date" = the date the item entered Jira's "Done" category (`statuscategorychangedate`). "Added" = the Jira created date.

## Making a change

1. Edit `index.html` in this folder.
2. Run `npm test`. Update `tests/run-tests.js` if the change is intended to change what it checks.
3. Update the live artifact (only the owner or an editor of the artifact can do this):
   - With Claude Code: ask Claude to apply the change to the artifact. It uses the claude-artifacts tools (`edit_version` with the live version id). See `CLAUDE.md`.
   - The artifact is the live copy. **If someone changed the artifact directly, copy it back here first**, or the next update will undo their change.
4. Add a line to [docs/decisions.md](docs/decisions.md) if you changed a rule or removed something on purpose.

## Tests

```
npm install
npm test
```

`tests/run-tests.js` renders `index.html` in jsdom with made-up Jira data and a fixed "today" (Dec 22, 2026). It checks the status of each workstream, the velocity and forecast text, the Attorney code-complete rule and its fallback, and the item table. It needs no Jira access.
