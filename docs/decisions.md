# Decision log

Decisions made while building the dashboard (Dec 2026), with the reason where one was given. Newest decisions on a topic replace older ones. Read this before you change a rule, so the same discussion does not happen twice.

## Purpose and audience

- **Leadership must see if each workstream will meet its deadline** (Dec 21). Feedback was that progress bars alone did not show risk. Of 4 options (calculated status with reasons; confidence level; owner status + note; risk summary table at the top), only the calculated status with a colored indicator was built, "to see how it goes". The other 3 are not built.
- **Every status shows its reasons.** Leadership must be able to check why a workstream has its color.

## Forecast and status method

- **Velocity forecast, not net pace** (Dec 21). A first version used "net pace" = (items closed − items added) ÷ 6 weeks. It was hard to explain. It was replaced by velocity = stories and bugs closed in the last 6 weeks ÷ 6, and forecast finish = today + open ÷ velocity.
- **Only stories and bugs count** for velocity and open counts (about 58 tasks, UX tasks, change requests and inquiries are left out). The progress bar and percentages still count all types.
- **Thresholds:** forecast up to 2 weeks late = Caution; more = At risk. No velocity = Caution, or At risk with 8 weeks or less left.
- **Scope growth stays** as a Caution reason (more added than closed in 4 weeks), because velocity alone ignores new scope.
- **Labels:** On track (green), Caution (yellow), At risk (red). They were first "On track / At risk / Off track"; renamed Dec 21.
- **Removed from the status line** (Dec 21): the "N weeks after/before the target end" text after the forecast date; the rule "N epics passed their target end with open work" (removed completely, so it no longer gives Caution); the "no update for 10+ days" part of the blocked rule. Now any blocked item gives Caution and the line shows only "N blocked items", so the count matches the epic tables.
- **Velocity unit:** "N stories a week" (bugs are included, the unit is still "stories").

## Attorney - Feature Development

- **Done = Code complete for status and forecast** (`doneAt: "cc"`, final decision Dec 21). This workstream is coding only. The decision changed several times (code complete → Closed → code complete); the final rule is: Code complete, In QA and Closed count as done for the status and forecast only. The progress bar and percentage still use Closed.
- Jira has no code-complete date, so velocity uses the Jira status history (first time an item reached Code complete or later in the last 6 weeks). If that query fails, the status falls back to Closed and says so.
- The status line starts with "Done = Code complete:" (shortened from "Done = Code complete, In QA or Closed").
- **Pending:** AAT-1584 was in the original epic list but is a sub-task, so it was removed. The correct epic key is still to come.

## Attorney - Go Live

- **Planned start Feb 1, 2027** (`start`). The team works on Feature Development until then. Before the start the status is grey "Not started", because a far deadline with no activity looked like a false Caution. From 4 weeks before the start, open planning gaps (epics with no items or no target end) give Caution, so leadership is warned in time.
- Built from all child epics of AAT-389.

## Other workstreams

- **Cloud Migration** = the child epics of Jira Initiative ACT-9705. ACT-10204 is optional (shown, not counted).
- **FCE 11 Stabilization** = ACT-9722, ACT-9723, ACT-9283, ACT-9424.
- **Removed workstreams:** Support & Maintenance (release-based; the release code is still in the page but unused) and Court Room Processing (Dec 22).
- **Workstream target ends** are kept in the page config (`due`), not in Jira: Attorney FD Jan 29, 2027; Go Live Jun 14, 2027; Cloud Migration Mar 21, 2027; FCE 11 Jan 29, 2027.
- **Epic target ends** are the Jira Due date. Several were filled in from "End Date (migrated)" (`customfield_13803`) in Dec 2026. AAT-2600 was set to Jan 22, 2027.

## Wording and layout

- The page says **"workstream"**, never "initiative" (the code and Jira keep "initiative").
- Bucket names: Not started, In Dev (capital D), Code complete, In QA, Closed. "Code Review" belongs to Code complete. Design statuses belong to In Dev.
- Bucket colors were chosen to be easy to tell apart and checked with a color-vision validator (light: #4f8a2e, #6a4ce2, #f47230, #257de0; dark: #0aac23, #9887ef, #e76624, #338ced).
- **Removed on purpose:** the summary table at the top (it repeated the section data), the PowerPoint export and Claude-written summaries, blocked counts in progress text, red row highlight for blocked items, day counts next to blocked statuses, "Behind schedule" labels, "nothing in flight" text, the "today" marker on progress bars, the "done" text under closed epic dates, the Updated column in item tables, and the "3 percentages" view (Dev done / Testing+ / Closed), which was tried and reverted.
- Epic column header is "Story Closed" (was "Done").
- The footer shows the bucket mapping table and the 4 status lines (Velocity, At risk, Caution, On track) only.

## Technical

- **No runtime Claude calls.** If they are added back, use Sonnet 5.5, not Opus.
- The connector is "Atlassian MCP". If Jira loading breaks, check the connector name and tools first.
