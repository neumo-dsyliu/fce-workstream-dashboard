// Render test for index.html with made-up Jira data. No network, no Jira access needed.
// Run: npm test   (or: node tests/run-tests.js [path/to/index.html])
//
// The page reads Jira through window.claude.use("mcp").callTool(...). This test replaces that with a fake
// that answers each JQL query from the scenarios below, freezes "today" so the expected statuses never drift,
// renders the page in jsdom and checks the workstream statuses, the forecast and the work item table.
// If you change a workstream in INITIATIVES or a status rule, update the scenarios or expectations here.

const fs = require("fs");
const path = require("path");
const { JSDOM } = require("jsdom");

const file = process.argv[2] || path.join(__dirname, "..", "index.html");
const html = fs.readFileSync(file, "utf8");
const TODAY = new Date("2026-12-22T12:00:00");
const DAY = 864e5;

// ---- Fake Jira data ----
const ago = (d) => new Date(TODAY.getTime() - d * DAY).toISOString().replace("Z", "+0000");
const epic = (key, due, parent, status) => ({ key, fields: { summary: "Epic " + key,
  status: { name: status || "In Dev", statusCategory: { key: "indeterminate" } }, issuetype: { name: "Epic" },
  duedate: due, created: ago(200), parent: parent ? { key: parent } : undefined } });
const STATUS = {
  prog: { name: "In Dev", statusCategory: { key: "indeterminate" } },
  cc: { name: "Build Needed", statusCategory: { key: "indeterminate" } },
  done: { name: "Closed", statusCategory: { key: "done" } },
  block: { name: "On Hold", statusCategory: { key: "new" } }
};
let n = 0;
// item(epic, stage, created N days ago, status category changed N days ago, type)
const item = (epicKey, st, createdDaysAgo, changedDaysAgo, type) => ({ key: "X-" + (++n), fields: {
  summary: "Item " + n, issuetype: { name: type || "Story" }, status: STATUS[st], parent: { key: epicKey },
  created: ago(createdDaysAgo), updated: ago(1), statuscategorychangedate: ago(changedDaysAgo ?? createdDaysAgo) } });
const many = (k, f) => Array.from({ length: k }, f);

// Epics listed by key in INITIATIVES (Attorney - Feature Development, FCE 11). Keys not here come back "not found".
const EPICS = {
  "AAT-1374": epic("AAT-1374", "2027-01-29"), "AAT-883": epic("AAT-883", "2027-01-29"),
  "ACT-9722": epic("ACT-9722", "2027-01-29"), "ACT-9723": epic("ACT-9723", "2027-01-29"),
  "ACT-9283": epic("ACT-9283", "2026-12-04", null, "Closed"), "ACT-9424": epic("ACT-9424", null)
};
// Child epics of the Jira Initiatives used as "parents" (Attorney - Go Live, Cloud Migration).
const PARENTS = {
  "AAT-389": [epic("G-1", null, "AAT-389"), epic("G-2", "2027-06-01", "AAT-389"), epic("G-3", "2027-07-01", "AAT-389")],
  "ACT-9705": [epic("C-1", "2027-03-01", "ACT-9705"), epic("C-2", "2027-04-30", "ACT-9705")]
};
const ITEMS = [
  // Attorney - Feature Development (done = Code complete): 40 in dev, 6 closed + 20 code complete in the last 6 weeks.
  ...many(40, () => item("AAT-1374", "prog", 100)), ...many(6, () => item("AAT-883", "done", 100, 20)),
  ...many(20, () => item("AAT-883", "cc", 100, 100)),
  // FCE 11: 6 open, 12 closed 10 days ago; ACT-9424 has no target end -> Caution.
  ...many(4, () => item("ACT-9722", "prog", 100)), ...many(12, () => item("ACT-9723", "done", 100, 10)),
  ...many(2, () => item("ACT-9424", "prog", 5)),
  // Cloud Migration: 30 open, 12 closed 30 days ago -> velocity 2, forecast more than 2 weeks late -> At risk.
  ...many(30, () => item("C-1", "prog", 100)), ...many(12, () => item("C-2", "done", 100, 30)),
  // Tasks and blocked items, to check that velocity ignores tasks and that blocked items are counted.
  ...many(5, () => item("C-1", "prog", 10, 10, "Task")), ...many(2, () => item("C-1", "block", 100))
];
// Items that reached Code complete or later (answer to the status-history JQL for Attorney - Feature Development).
const REACHED = (x) => /Closed|Build Needed/.test(x.fields.status.name);

// ---- Fake connector ----
const keysIn = (jql) => (jql.match(/\(([^)]*)\)/) || [, ""])[1].split(",").map((s) => s.trim());
function render(opts) {
  return new Promise((resolve) => {
    const dom = new JSDOM(html, { runScripts: "dangerously", url: "https://example.test/", beforeParse(w) {
      const RealDate = w.Date;
      w.Date = class extends RealDate { constructor(...a) { super(...(a.length ? a : [TODAY.getTime()])); } static now() { return TODAY.getTime(); } };
      w.matchMedia = () => ({ matches: false });
      w.Element.prototype.scrollIntoView = () => {};
      const page = (nodes) => ({ payload: { issues: { nodes, pageInfo: { hasNextPage: false } } }, cache: { storedAt: TODAY.getTime() } });
      const mcp = { callTool: async (server, tool, input) => {
        const jql = input.jql || "", ks = keysIn(jql);
        if (/CHANGED TO/.test(jql)) {
          if (opts.failHistory) throw { code: "tool_error", message: "test failure" };
          return page(ITEMS.filter((x) => ks.includes(x.fields.parent.key) && REACHED(x)));
        }
        if (/^key in/.test(jql)) return page(ks.map((k) => EPICS[k] || (PARENTS[k] ? epic(k, null) : null)).filter(Boolean));
        if (/issuetype = Epic/.test(jql)) return page(ks.flatMap((k) => PARENTS[k] || []));
        if (/^parent in/.test(jql)) return page(ITEMS.filter((x) => ks.includes(x.fields.parent.key)));
        return page([]);
      } };
      w.claude = { use: async (name) => (name === "mcp" ? mcp : null) };
    } });
    setTimeout(() => {
      const d = dom.window.document;
      d.querySelectorAll("details").forEach((x) => { x.open = true; });
      const ws = {};
      d.querySelectorAll(".isec").forEach((s) => {
        const r = s.querySelector(".isum-risk");
        ws[s.querySelector(".isum-name .t").textContent] = {
          status: r ? r.querySelector(".rag").textContent : "", why: r ? r.querySelector(".why").textContent : "",
          forecast: (s.querySelector(".fc") || {}).textContent || ""
        };
      });
      resolve({ ws, doc: d });
    }, 1500);
  });
}

// ---- Checks ----
let failed = 0;
const check = (name, ok, detail) => { console.log((ok ? "PASS " : "FAIL ") + name + (ok ? "" : "\n     " + detail)); if (!ok) failed++; };

(async () => {
  const { ws, doc } = await render({});
  const A = ws["Attorney - Feature Development"], G = ws["Attorney - Go Live"], C = ws["Cloud Migration"], F = ws["FCE 11 Stabilization"];
  check("4 workstreams", Object.keys(ws).length === 4, Object.keys(ws).join(", "));
  check("Attorney FD: At risk", A && A.status === "At risk", JSON.stringify(A));
  check("Attorney FD: done = Code complete, velocity 4.3", A && /^Done = Code complete:/.test(A.why) && /Velocity 4\.3 stories a week \(26 done in 6 weeks\)/.test(A.why), A && A.why);
  check("Attorney FD: 40 open, forecast shown", A && /40 stories and bugs open/.test(A.why) && /^Forecast /.test(A.forecast), A && A.why);
  check("Go Live: Not started before Feb 1, 2027", G && G.status === "Not started" && /^Planned start Feb 1, 2027/.test(G.why), JSON.stringify(G));
  // 30 in dev + 2 blocked stories = 32 open; the 5 open Tasks are not counted.
  check("Cloud Migration: At risk, tasks not counted", C && C.status === "At risk" && /32 stories and bugs open/.test(C.why), JSON.stringify(C));
  check("Cloud Migration: blocked count only", C && /2 blocked items/.test(C.why) && !/days/.test(C.why), C && C.why);
  check("FCE 11: Caution (epic with no target end)", F && F.status === "Caution" && /1 epic has no target end/.test(F.why), JSON.stringify(F));
  check("No relative time after the forecast date", Object.values(ws).every((w) => !/after the target end|before the target end/.test(w.why)), "");
  const head = [...doc.querySelectorAll(".itable thead th")].slice(0, 5).map((th) => th.textContent).join(",");
  check("Item table columns", head === "Key,Summary,Type,Status,Assignee", head);
  check("Epic column header", /Story Closed/.test(doc.querySelector(".rhead").textContent), doc.querySelector(".rhead").textContent);
  check("No today marker", !doc.querySelector(".today"), "");

  const fb = (await render({ failHistory: true })).ws["Attorney - Feature Development"];
  check("Attorney FD: falls back to Closed when status history fails", fb && /^Code complete history could not be loaded/.test(fb.why) && /6 closed in 6 weeks/.test(fb.why), fb && fb.why);

  console.log(failed ? "\n" + failed + " check(s) failed" : "\nAll checks passed");
  process.exit(failed ? 1 : 0);
})();
