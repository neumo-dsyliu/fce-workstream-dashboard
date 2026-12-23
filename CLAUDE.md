# FCE Workstream Dashboard — instructions for Claude

This folder holds the source of a claude.ai artifact: the FCE Workstream Dashboard. Read `README.md` for how it works and `docs/decisions.md` for why. Do not undo a decision recorded there unless the user asks for it.

## The live artifact

- Slug `84b0faf2-944b-41d4-b275-b49d5dd7034f`, title "FCE Workstream Dashboard", URL https://claude.ai/artifact/HPM7uG7kWRYWdKuxcHTnUn
- It is shared with the organization (read mode `org`): pass `shared_live: "org"` on every update. If the call is rejected for the read mode, use the value the error names.
- Declared capability: Atlassian MCP, tools `searchJiraIssuesUsingJql` and `executeRead`. Contract 0.2.111.
- The served page has a server wrapper around `index.html`, and the server keeps `<title>` in step with the artifact title. Never edit `<title>` with `edit_version`; pass `title` to rename.

## Workflow for a change

1. **Sync first.** Get the live version with `get_artifact`. If it is not the version you last saw, someone changed the artifact: read the changed part with `read_artifact` and bring it into `index.html` before you edit.
2. Edit `index.html` here.
3. Run `npm test`. All checks must pass. If a change is meant to change behavior, update `tests/run-tests.js` in the same change. For layout changes, render the page and look at a screenshot (wide and narrow, light and dark).
4. Update the artifact with `edit_version`: the same edits, each `old_text` unique, `base_version` = the live version. Prefer small edits to resending the whole page.
5. Add the decision to `docs/decisions.md` if a rule changed or something was removed on purpose.
6. When you tell the user, say the dashboard was **updated**, not "published".

## Rules

- Each workstream status must show its reasons. Talk with the user before you change the forecast method or thresholds (`RISK`, `VEL_TYPES`).
- Visible text says "workstream", not "initiative".
- Bucket mapping lives in `PIPE`, `CLOSED`, `NOT_STARTED`, `BLOCKED`; keep the footer table in step with it.
- The page reads Jira with the viewer's own connector. It must work without any data store or runtime Claude call. If runtime Claude calls are ever added, use Sonnet 5.5, not Opus.
- Jira changes (for example epic Due dates) are outward-facing: confirm with the user first, then read the value back to verify.
- Jira site: `neumo.atlassian.net`. Epic target end = Jira `duedate`. "End Date (migrated)" = `customfield_13803`.
