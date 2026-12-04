/* Data layer: deadline roll-forward parity with the canvas app, both
   adapters' mapping, and the model built on top. Run: npm test */

import test from "node:test";
import assert from "node:assert/strict";
import { nextOccurrence, cadenceMonths, recalcDue } from "../src/lib/deadlines.js";
import { addMonths, monthDiff, fiscalQ, fiscalTarget, toDay } from "../src/lib/dates.js";
import { normRisk } from "../src/lib/risk.js";
import { mapLists, LISTS } from "../src/data/adapters/sharepoint.js";
import { mapTables, DEFAULT_SETS, WEBAPI_FIELDS, WEBAPI_FIELDS_WITH_OPTIONAL, CADENCE, GOVERNING_BODY } from "../src/data/adapters/dataverse.js";
import { readFileSync } from "node:fs";
import { buildDataset, functionsFor, visibleDeadlines, roleOn, NOBODY, deadlineTitle } from "../src/data/model.js";
import { createSampleAdapter } from "../src/data/adapters/sample.js";
import { parseFlowResult, flowUrl } from "../src/data/transport.js";
import { sharepointLists, dataverseTables, DV_IDS as G } from "./fixtures.mjs";

const D = s => { const [y, m, d] = s.split("-").map(Number); return new Date(y, m - 1, d); };
const T = D("2026-09-23");

/* ---------------- dates: the Power Fx semantics the roll-forward leans on ---------------- */
test("DateAdd months clamps to the end of a short month", () => {
  assert.deepEqual(addMonths(D("2026-01-31"), 1), D("2026-02-28"));
  assert.deepEqual(addMonths(D("2024-01-31"), 1), D("2024-02-29"));
  assert.deepEqual(addMonths(D("2025-12-15"), 3), D("2026-03-15"));
});
test("DateDiff months counts boundaries, not days", () => {
  assert.equal(monthDiff(D("2026-01-31"), D("2026-02-01")), 1);
  assert.equal(monthDiff(D("2025-03-31"), D("2026-09-23")), 18);
  assert.equal(monthDiff(D("2026-09-01"), D("2026-09-30")), 0);
});
test("fiscal quarters start in July", () => {
  assert.equal(fiscalQ(D("2026-07-01")), "FY27 Q1");
  assert.equal(fiscalQ(D("2026-09-23")), "FY27 Q1");
  assert.equal(fiscalQ(D("2027-01-02")), "FY27 Q3");
  assert.equal(fiscalQ(D("2027-06-30")), "FY27 Q4");
});

test("a gap's target quarter ends on the July 1 fiscal year", () => {
  const end = (q, fy) => { const t = fiscalTarget(q, fy); return t && t.end && t.end.toDateString(); };
  assert.equal(end("Q1", "FY27"), D("2026-09-30").toDateString());
  assert.equal(end("Q2", "27"), D("2026-12-31").toDateString());
  assert.equal(end("Q3", "2027"), D("2027-03-31").toDateString());
  assert.equal(end("Q4", "FY2027"), D("2027-06-30").toDateString());
  assert.equal(fiscalTarget("Q4", "FY27").label, "Q4 FY27");
  assert.equal(fiscalTarget("Q4", "2027").label, "Q4 FY27", "the label is always Qn FYyy");
  assert.equal(end("Q2, Q3", "FY27"), D("2027-03-31").toDateString(), "several quarters: the latest");
  assert.equal(end("", "FY27"), D("2027-06-30").toDateString(), "an FY alone: the end of that FY");
  assert.deepEqual(fiscalTarget("Q2", ""), { label: "Q2", end: null }, "a quarter alone has no end date");
  assert.equal(fiscalTarget("", ""), null);
  assert.equal(fiscalTarget(null, undefined), null);
});

/* ---------------- RefreshDeadlines() parity ---------------- */
test("a cadence change counts from the last completion, or from the current due date", () => {
  const today = D("2026-11-04");
  // completed Sep 30 2026, Annually to Quarterly: one quarter after the completion
  assert.equal(recalcDue({ cadence: "Quarterly", lastDone: D("2026-09-30"), currentDue: D("2027-09-30"), today }).toDateString(), D("2026-12-30").toDateString());
  // completed long ago: one period after it, rolled forward to this month
  assert.equal(recalcDue({ cadence: "Monthly", lastDone: D("2025-01-15"), currentDue: D("2026-01-15"), today }).toDateString(), D("2026-11-15").toDateString());
  // never completed: from the current due date
  assert.equal(recalcDue({ cadence: "Quarterly", lastDone: null, currentDue: D("2027-03-15"), today }).toDateString(), D("2027-03-15").toDateString());
  // never completed and past: its latest occurrence, which shows as overdue (the canvas app's rule)
  assert.equal(recalcDue({ cadence: "Semiannual", lastDone: null, currentDue: D("2025-12-01"), today }).toDateString(), D("2026-06-01").toDateString());
  // no period: the date stays
  assert.equal(recalcDue({ cadence: "One-time", lastDone: D("2026-01-01"), currentDue: D("2026-02-01"), today }).toDateString(), D("2026-02-01").toDateString());
  assert.equal(recalcDue({ cadence: "Ongoing", lastDone: null, currentDue: null, today }), null);
});
test("cadence vocabulary matches CadenceMonths()", () => {
  assert.equal(cadenceMonths("Annually"), 12);
  assert.equal(cadenceMonths("Annual"), 12);
  assert.equal(cadenceMonths("Semi-Annually"), 6);
  assert.equal(cadenceMonths("Every 2 Years"), 24);
  assert.equal(cadenceMonths("Ongoing"), 0);
  assert.equal(cadenceMonths(""), 0);
});
test("multi-year cadences: Every 2 years to Every 10 years, and Biennial the same as Every 2 years", () => {
  for (let n = 2; n <= 10; n++) {
    assert.equal(cadenceMonths(`Every ${n} years`), 12 * n, `Every ${n} years`);
    assert.equal(cadenceMonths(`Every ${n} Years`), 12 * n, "SharePoint's capitalized form");
  }
  assert.equal(cadenceMonths("Biennial"), cadenceMonths("Every 2 years"));
  assert.equal(cadenceMonths("Triennial"), cadenceMonths("Every 3 years"));
  assert.equal(cadenceMonths("Every 1 years"), 0, "not an option");
  assert.equal(cadenceMonths("Every 11 years"), 0, "not an option");
});
test("multi-year cadences: completing a deadline rolls it a whole interval forward", () => {
  // completed on its due date, seen after the 30-day hold
  const today = D("2026-12-15");
  for (let n = 2; n <= 10; n++) {
    const r = nextOccurrence(D("2026-10-01"), `Every ${n} years`, D("2026-10-01"), today);
    assert.deepEqual(r.next, D(`${2026 + n}-10-01`), `Every ${n} years`);
    assert.equal(r.status, "Upcoming");
  }
  // a base date several intervals back steps by whole intervals, never one year at a time
  assert.deepEqual(nextOccurrence(D("2014-06-30"), "Every 5 years", D("2024-07-15"), today).next, D("2029-06-30"));
  assert.deepEqual(nextOccurrence(D("2014-06-30"), "Every 5 years", null, today).next, D("2024-06-30"), "the missed 2024 one stays due");
  // Biennial and Every 2 years give the same dates
  for (const [base, done] of [["2022-03-31", "2026-04-02"], ["2023-11-15", null], ["2024-01-31", "2024-02-01"]]) {
    const a = nextOccurrence(D(base), "Biennial", done && D(done), today), b = nextOccurrence(D(base), "Every 2 years", done && D(done), today);
    assert.deepEqual([a.next, a.status], [b.next, b.status], base);
  }
  // an administrator switching to a multi-year cadence counts from the last completion
  assert.deepEqual(recalcDue({ cadence: "Every 3 years", lastDone: D("2026-10-01"), currentDue: D("2027-10-01"), today }), D("2029-10-01"));
});
test("multi-year cadences: the Dataverse option values read as their labels", () => {
  assert.equal(CADENCE[100000014], "Biennial");
  assert.deepEqual([111230001, 111230002, 111230003, 111230004, 111230005, 111230006, 111230007, 111230008, 111230009].map(v => CADENCE[v]),
    ["Every 2 years", "Every 3 years", "Every 4 years", "Every 5 years", "Every 6 years", "Every 7 years", "Every 8 years", "Every 9 years", "Every 10 years"]);
  const schema = readFileSync(new URL("../../solution/schema/dataverse-schema.yaml", import.meta.url), "utf8");
  for (const [v, label] of Object.entries(CADENCE)) assert.match(schema, new RegExp(`value: ${v}, label: ${label} }`), "the schema has " + label);
  const raw = mapTables({ deadlines: [{ su_compliancedeadlineid: "d1", _su_function_value: "f1", su_name: "Inventory", su_duedate: "2026-10-01", su_cadence: 111230006,
    su_completeddate: "2026-10-01", su_complete: false }] });
  assert.equal(raw.deadlines[0].cadence, "Every 7 years");
  assert.deepEqual(nextOccurrence(raw.deadlines[0].base, raw.deadlines[0].cadence, raw.deadlines[0].lastDone, D("2026-12-15")).next, D("2033-10-01"));
});
test("a missed annual deadline stays overdue on its latest occurrence", () => {
  const r = nextOccurrence(D("2025-03-31"), "Annual", null, T);
  assert.deepEqual(r.next, D("2026-03-31"));
  assert.equal(r.status, "Overdue");
});
test("completing the latest occurrence rolls to the next one after the hold", () => {
  const r = nextOccurrence(D("2025-03-31"), "Annual", D("2026-04-10"), T);
  assert.deepEqual(r.next, D("2027-03-31"));
  assert.equal(r.status, "Upcoming");
});
test("a completion inside 30 days holds the row as Completed on its stored date", () => {
  const r = nextOccurrence(D("2025-03-31"), "Annual", D("2026-09-01"), T);
  assert.equal(r.withinHold, true);
  assert.deepEqual(r.next, D("2025-03-31"));
  assert.equal(r.status, "Completed");
  // Today() <= DateAdd(lastDone, 30, Days): completed Aug 24 holds through Sep 23, Aug 23 does not
  assert.equal(nextOccurrence(D("2025-03-31"), "Annual", D("2026-08-24"), T).status, "Completed");
  assert.equal(nextOccurrence(D("2025-03-31"), "Annual", D("2026-08-23"), T).withinHold, false);
});
test("quarterly steps by whole periods and does not skip past an unfinished one", () => {
  const r = nextOccurrence(D("2026-01-15"), "Quarterly", null, T);
  assert.deepEqual(r.next, D("2026-07-15"));
  assert.equal(r.status, "Overdue");
});
test("no cadence or no date leaves the row as stored", () => {
  assert.deepEqual(nextOccurrence(D("2026-12-01"), "Ongoing", null, T).next, D("2026-12-01"));
  const blank = nextOccurrence(null, "Annual", null, T);
  assert.equal(blank.next, null);
  assert.equal(blank.status, "Upcoming");
});

/* ---------------- risk vocabulary ---------------- */
test("blank and 'Not Scored' ratings read as Unrated; legacy values survive", () => {
  assert.equal(normRisk(null), "Unrated");
  assert.equal(normRisk(""), "Unrated");
  assert.equal(normRisk("Not Scored"), "Unrated");
  assert.equal(normRisk({ Value: "moderate" }), "Moderate");
  assert.equal(normRisk("Critical"), "Critical");
});

/* ---------------- SharePoint mapping ---------------- */
const spRaw = () => {
  const L = sharepointLists();
  const key = Object.fromEntries(Object.entries(LISTS).map(([k, v]) => [v, k]));
  return mapLists(Object.fromEntries(Object.entries(L).filter(([n]) => key[n] && n !== "Archive").map(([n, rows]) => [key[n], rows])));
};

test("SharePoint rows map through internal column names", () => {
  const raw = spRaw();
  const f = raw.functions.find(x => x.id === 201);
  assert.equal(f.statute, "Jeanne Clery Act");
  assert.equal(f.citation, "20 U.S.C. § 1092(f)");
  assert.equal(f.statuteUrl, "https://www.ed.gov/campus-safety"); // hyperlink object -> Url
  assert.equal(f.resourceUrl, "https://policies.syr.edu");
  assert.equal(f.risk, "High");
  assert.equal(f.code, "#201");
  assert.equal(raw.functions.find(x => x.id === 203).statuteUrl, "https://www.hhs.gov/hipaa"); // plain text also accepted
  const g = raw.gaps.find(x => x.id === 601);
  assert.equal(g.code, "Late");
  assert.equal(g.targetQuarter, "Q2");
  assert.equal(raw.flags.find(x => x.id === 502).open, false);
});

test("SharePoint model: chain, counsel, severity, deadlines, flags, identity", () => {
  const ds = buildDataset(spRaw(), { today: T, meEmail: "cruiz@syr.edu", meName: "Camila Ruiz" });
  const clery = ds.fnById.get("201");
  assert.equal(clery.exec.n, "Marcus Delgado");
  assert.equal(clery.owner.n, "Camila Ruiz");               // the Primary, not the Support
  assert.equal(clery.chain.compliance.length, 2);
  assert.equal(clery.unitOwner, null);
  assert.equal(clery.counsel.n, "Grace Whitfield");          // General Counsel row on the function
  const i9 = ds.fnById.get("202");
  assert.equal(i9.risk, "Unrated");
  assert.equal(i9.owner, NOBODY);                            // no compliance owner recorded
  assert.equal(i9.chain.unit.length, 1);                     // the row for a deleted person is dropped
  const hipaa = ds.fnById.get("203");
  assert.equal(hipaa.area, "No domain");

  assert.equal(ds.me.n, "Camila Ruiz");                      // email matched case-insensitively
  assert.deepEqual(functionsFor(ds.me, ds.fns).map(f => f.id), [201]);

  const gap = ds.gaps.find(g => g.id === 601);
  assert.equal(gap.severity, "Unrated");                     // Gap Tracker rates by the function's risk
  assert.equal(ds.gaps.find(g => g.id === 602).open, true);  // In Progress is still open
  assert.equal(ds.gaps.find(g => g.id === 603).open, false);
  assert.equal(ds.gaps.find(g => g.id === 602).owner.n, "Camila Ruiz");

  assert.equal(ds.allDeadlines.length, 2);                   // the orphan deadline is dropped
  const asr = ds.allDeadlines.find(d => d.id === 401);
  assert.equal(asr.status, "Overdue");
  assert.deepEqual(asr.due, D("2025-10-01"));
  const i9dl = ds.allDeadlines.find(d => d.id === 402);
  assert.equal(i9dl.complete, true);                         // completed 13 days ago

  assert.equal(ds.flags.length, 1);                          // resolved flags are history, not badges
  assert.equal(ds.flags[0].by, "Dwight Ferrell");
  assert.deepEqual(ds.executives.map(p => p.n), ["Delgado", "Whitaker"].map(l => ds.people.find(p => p.n.endsWith(l)).n));
  assert.equal(ds.topics[0].count >= ds.topics[ds.topics.length - 1].count, true);
});

test("non-administrators see only their functions' deadlines", () => {
  const ds = buildDataset(spRaw(), { today: T, meEmail: "cruiz@syr.edu" });
  assert.deepEqual(visibleDeadlines(ds, ds.me, false).map(d => d.id), [401]);
  assert.equal(visibleDeadlines(ds, ds.me, true).length, 2);
});

test("own functions are every Accountability Structure role, General Counsel and Support included", () => {
  const ds = buildDataset(spRaw(), { today: T, meEmail: "gwhitfield@syr.edu" });
  assert.deepEqual(functionsFor(ds.me, ds.fns).map(f => f.id), [201], "Grace is General Counsel on 201");
  const raw = spRaw();
  raw.ownership.push({ id: 399, functionId: 203, personId: 104, role: "Support", sub: "Primary" });
  const ds2 = buildDataset(raw, { today: T, meEmail: "gwhitfield@syr.edu" });
  assert.deepEqual(functionsFor(ds2.me, ds2.fns).map(f => f.id).sort(), [201, 203]);
  assert.equal(ds2.fnById.get("203").chain.support[0].person.n, "Grace Whitfield");
});

test("the Assigned to you role: Executive, then Unit, else Compliance Owner", () => {
  const ds = buildDataset(spRaw(), { today: T, meEmail: "dferrell@syr.edu" });
  assert.equal(roleOn(ds.fnById.get("201"), ds.me), "Compliance Owner");
  assert.equal(roleOn(ds.fnById.get("202"), ds.me), "Unit Owner");
  const andrea = ds.people.find(p => p.n === "Andrea Whitaker");
  assert.equal(roleOn(ds.fnById.get("202"), andrea), "Executive Owner");
});

test("a signed-in user missing from the directory still gets a usable identity", () => {
  const ds = buildDataset(spRaw(), { today: T, meEmail: "newhire@syr.edu", meName: "New Hire" });
  assert.equal(ds.me.n, "New Hire");
  assert.equal(functionsFor(ds.me, ds.fns).length, 0);
});

/* ---------------- Dataverse mapping ---------------- */
const dvRaw = () => {
  const t = dataverseTables();
  return mapTables({
    riskAreas: t.su_riskareas, domains: t.su_domains, people: t.su_compliancedirectorys, functions: t.su_compliancefunctions,
    ownership: t.su_functionownerships, deadlines: t.su_compliancedeadlines, gaps: t.su_compliancegaps,
    flags: t.su_functionflags, counsel: t.su_counselassignments
  });
};

test("Dataverse rows map choice codes and lookups", () => {
  const raw = dvRaw();
  assert.equal(raw.functions.find(f => f.id === G(201)).risk, "High");
  assert.equal(raw.functions.find(f => f.id === G(203)).risk, "Moderate");
  assert.equal(raw.ownership[0].role, "Compliance Owner");
  assert.equal(raw.ownership[1].sub, "Support");
  assert.equal(raw.deadlines[0].cadence, "Annually");
  assert.equal(raw.gaps[0].status, "Open");
  assert.equal(raw.flags[1].open, false);
  assert.equal(raw.people.some(p => p.name === "Left Already"), false); // inactive rows are leavers
});

test("Dataverse model: junction first, fixed lookups fill gaps, counsel by risk area", () => {
  const ds = buildDataset(dvRaw(), { today: T, meEmail: "cruiz@syr.edu" });
  const clery = ds.fnById.get(G(201));
  assert.equal(clery.code, "201");                          // the SharePoint ID is the function ID
  assert.equal(clery.owner.n, "Camila Ruiz");
  assert.equal(clery.chain.compliance.length, 2);            // junction wins over the fixed lookup
  assert.equal(clery.exec.n, "Marcus Delgado");              // no junction row: fixed lookup used
  assert.equal(clery.counsel.n, "Grace Whitfield");          // su_counselassignment for the risk area
  assert.equal(ds.fnById.get(G(203)).counsel.n, "Marcus Delgado"); // default escalation row
  const i9 = ds.fnById.get(G(202));
  assert.equal(i9.unitOwner.n, "Dwight Ferrell");
  assert.equal(ds.gaps.find(g => g.id === G(601)).severity, "High"); // Dataverse gaps carry their own severity
});

test("Dataverse: General Counsel and Support are ownership roles; counsel per function wins", () => {
  const t = dataverseTables();
  t.su_functionownerships.push(
    { su_functionownershipid: G(310), _su_function_value: G(201), _su_person_value: G(102), su_role: 100000033, su_subrole: 100000041 },
    { su_functionownershipid: G(311), _su_function_value: G(201), _su_person_value: G(100), su_role: 100000034, su_subrole: 100000040 });
  t.su_compliancedeadlines[1].su_completedreason = "Sample reviewed";
  Object.assign(t.su_compliancegaps[0], { su_responsibleunit: "Human Resources", su_gapsource: "Assessment" });
  t.su_functionflags[0].su_respondentemail = "dferrell@syr.edu";
  const raw = mapTables({ riskAreas: t.su_riskareas, domains: t.su_domains, people: t.su_compliancedirectorys, functions: t.su_compliancefunctions,
    ownership: t.su_functionownerships, deadlines: t.su_compliancedeadlines, gaps: t.su_compliancegaps, flags: t.su_functionflags, counsel: t.su_counselassignments });
  assert.deepEqual(raw.ownership.slice(-2).map(o => [o.role, o.sub]), [["General Counsel", "Advisory"], ["Support", "Primary"]]);
  assert.equal(raw.deadlines[1].reason, "Sample reviewed");
  assert.equal(raw.gaps[0].unit, "Human Resources");
  assert.equal(raw.gaps[0].source, "Assessment");
  assert.equal(raw.flags[0].byEmail, "dferrell@syr.edu");
  const ds = buildDataset(raw, { today: T, meEmail: "cruiz@syr.edu" });
  const clery = ds.fnById.get(G(201));
  assert.equal(clery.counsel.n, "Andrea Whitaker");          // the function's own General Counsel row
  assert.equal(clery.chain.support[0].person.n, "Marcus Delgado");
});

test("both backends describe the same matrix the same way", () => {
  const a = buildDataset(spRaw(), { today: T, meEmail: "cruiz@syr.edu" });
  const b = buildDataset(dvRaw(), { today: T, meEmail: "cruiz@syr.edu" });
  const shape = ds => ds.fns.map(f => [f.name, f.topic, f.owner.n, f.chain.compliance.length]).sort();
  assert.deepEqual(shape(a), shape(b));
  assert.deepEqual(a.allDeadlines.map(d => [d.title, d.status]).sort(), b.allDeadlines.map(d => [d.title, d.status]).sort());
});

/* ---------------- sample backend reproduces the design ---------------- */
test("sample data matches the design prototype's figures", async () => {
  const raw = await createSampleAdapter().load(null, { today: T });
  const ds = buildDataset(raw, { today: T, meEmail: "cruiz@syr.edu" });
  assert.equal(ds.fns.length, 42);
  assert.equal(ds.topics.length, 13);
  assert.equal(ds.gaps.filter(g => g.open).length, 14);
  assert.equal(ds.gaps.filter(g => !g.open).length, 3);
  assert.equal(ds.flags.length, 2);
  assert.equal(ds.fnById.get("CF-9082").unitOwner, null);
  assert.equal(ds.people.some(p => p.counselOnly), false);    // counsel-only records stay out of the directory
  assert.equal(ds.fnById.get("CF-5040").counsel.n, "Miriam Adler");
  assert.equal(ds.fnById.get("CF-8070").counsel.n, "Grace Whitfield");
  assert.deepEqual([...new Set(ds.fns.map(f => f.risk))].sort(), ["High", "Low", "Moderate"], "the live rating vocabulary");
  assert.ok(ds.fns.every(f => f.lastReviewed && f.lastReviewed < T), "last reviewed is a past assessment, not today");
});

/* ---------------- flow responses ---------------- */
test("flow results unwrap whatever envelope comes back", () => {
  assert.deepEqual(parseFlowResult(JSON.stringify({ result: JSON.stringify({ items: [1] }) })), { items: [1] });
  assert.deepEqual(parseFlowResult(JSON.stringify({ Result: JSON.stringify({ items: [2] }) })), { items: [2] });
  assert.deepEqual(parseFlowResult(JSON.stringify({ items: [3] })), { items: [3] });
  assert.throws(() => parseFlowResult(JSON.stringify({ result: JSON.stringify({ ok: false, error: "List not allowed" }) })), /List not allowed/);
  assert.equal(flowUrl("44a4b2f2-0d1a-4820-bf93-9376278d49c4"), "/_api/cloudflow/v1.0/trigger/44a4b2f2-0d1a-4820-bf93-9376278d49c4");
  assert.equal(flowUrl("/_api/cloudflow/v1.0/trigger/x"), "/_api/cloudflow/v1.0/trigger/x");
});

test("toDay reads both backends' date-only values as the local calendar day", () => {
  assert.deepEqual(toDay("2026-10-01T04:00:00Z"), D("2026-10-01")); // SharePoint: Eastern midnight in UTC
  assert.deepEqual(toDay("2026-10-01"), D("2026-10-01"));           // Dataverse DateOnly
  assert.equal(toDay(""), null);
  assert.equal(toDay("not a date"), null);
});

test("the Dataverse adapter requests each table by the solution's entity set name", () => {
  const schema = JSON.parse(readFileSync(new URL("./dv-schema.json", import.meta.url), "utf8"));
  for (const [table, set] of Object.entries(DEFAULT_SETS)) {
    assert.ok(schema[table], table + " is in the solution");
    assert.equal(set, schema[table].set, table + " is requested as its EntitySetName");
    assert.notEqual(set, table, "the entity set is plural, not the logical name");
  }
});

test("the guide lists each table's Webapi fields value exactly as the adapter uses it", () => {
  const guide = readFileSync(new URL("../../docs/DATAVERSE-MIGRATION.md", import.meta.url), "utf8");
  for (const [table, fields] of Object.entries(WEBAPI_FIELDS)) {
    assert.ok(guide.includes(`| ${table} | ${DEFAULT_SETS[table]} | \`${fields}\` |`), table + " row in section 5");
    assert.ok(!fields.includes("*") && !fields.includes(" "), table + ": explicit, no spaces");
    const schema = JSON.parse(readFileSync(new URL("./dv-schema.json", import.meta.url), "utf8"));
    for (const c of fields.split(",")) {
      const kind = String(schema[table].columns[c] || "");
      /* a lookup by its own name only next to its _<lookup>_value, as live lists them */
      if (kind.startsWith("lookup:")) assert.ok(fields.split(",").includes("_" + c + "_value"), table + ": lookup " + c + " must be listed as _" + c + "_value");
      const lk = /^_(.+)_value$/.exec(c);
      if (lk) assert.ok(String(schema[table].columns[lk[1]] || "").startsWith("lookup:"), table + ": " + c + " is a lookup");
    }
  }
});

test("deadline titles drop the record number the SharePoint Title led with", () => {
  assert.equal(deadlineTitle("344 | Annual Security Report (ASR) and Crime Statistics | 10/1/2026"), "Annual Security Report (ASR) and Crime Statistics | 10/1/2026");
  assert.equal(deadlineTitle("CF-3020 | Fire Safety Report", { code: "CF-3020" }), "Fire Safety Report", "the function's own code too");
  assert.equal(deadlineTitle("Title IX | Annual training"), "Title IX | Annual training", "a name with a bar is left alone");
  assert.equal(deadlineTitle("Publish Annual Security Report"), "Publish Annual Security Report");
  assert.equal(deadlineTitle(""), "");
  assert.equal(deadlineTitle("\uFEFF344 | Annual Security Report"), "Annual Security Report", "a leading byte-order mark");
  assert.equal(deadlineTitle("\u200B344\u00A0|\u00A0Annual Security Report"), "Annual Security Report", "zero-width and non-breaking spaces");
  assert.equal(deadlineTitle("344 \uFF5C Annual Security Report"), "Annual Security Report", "a full-width bar");
  assert.equal(deadlineTitle("#344 | Annual Security Report"), "Annual Security Report");
  assert.equal(deadlineTitle("344|Annual Security Report|10/1/2026"), "Annual Security Report|10/1/2026", "no spaces round the bar");
  assert.equal(deadlineTitle("344"), "", "a bare number falls back to the function name");
  const ds = buildDataset({
    functions: [{ id: 344, code: "344", name: "Clery Act", riskAreaId: 1 }], riskAreas: [{ id: 1, name: "Safety" }],
    deadlines: [{ id: 1, functionId: 344, title: "344 | Annual Security Report | 10/1/2026", base: new Date(2026, 9, 1), cadence: "Annual" }]
  }, { today: new Date(2026, 6, 1) });
  assert.equal(ds.allDeadlines[0].title, "Annual Security Report | 10/1/2026");
});

test("the administrator web role is the site's Administrators role, the same in both templates and the flow", () => {
  const role = t => (t.match(/AdminWebRole'\] \| default: '([^']*)'/) || [])[1];
  const page = readFileSync(new URL("../power-pages/compliance-matrix.webtemplate.liquid", import.meta.url), "utf8");
  const header = readFileSync(new URL("../power-pages/site-header.webtemplate.liquid", import.meta.url), "utf8");
  const flows = readFileSync(new URL("../../solution/schema/flows.yaml", import.meta.url), "utf8");
  assert.equal(role(page), "Administrators");
  assert.equal(role(header), "Administrators");
  assert.equal((flows.match(/^adminWebRole: (.*)$/m) || [])[1], "Administrators");
});

import { ownershipPlan, runOwnershipSave } from "../src/data/ownership.js";

test("ownership plan: only what changed, and only rows the editor showed are ever removed", () => {
  const existing = [
    { id: 1, personId: "A", role: "Executive Owner", sub: "Primary" },
    { id: 2, personId: "B", role: "Compliance Owner", sub: "Primary" },
    { id: 3, personId: "C", role: "Compliance Owner", sub: "Support" },   // a legacy sub-role, untouched
    { id: 4, personId: "D", role: "Unit Owner", sub: "Primary" },         // removed in the editor
    { id: 5, personId: "A", role: "Executive Owner", sub: "Primary" },    // a second row for A: kept
    { id: 6, personId: "G", role: "General Counsel", sub: null },
    { id: 7, personId: "X", role: "Unit Owner", sub: "Primary" }          // an inactive person: the page never showed it
  ];
  const shownIds = [1, 2, 3, 4, 5, 6];
  const rows = [
    { personId: "a", name: "A", role: "Executive Owner", sub: "Primary" },   // IDs match ignoring case
    { personId: "B", name: "B", role: "Compliance Owner", sub: "Advisory" }, // sub-role changed
    { personId: "C", name: "C", role: "Compliance Owner", sub: "Support" },
    { personId: "E", name: "E", role: "Support", sub: "Primary" },           // new
    { personId: "E", name: "E", role: "Support", sub: "Primary" },           // asked twice: made once
    { personId: "G", name: "G", role: "General Counsel", sub: "Advisory" }   // counsel has no sub-role to compare
  ];
  const plan = ownershipPlan(existing, rows, shownIds);
  assert.deepEqual(plan.create.map(r => r.personId + " " + r.role), ["E Support"]);
  assert.deepEqual(plan.update.map(r => [r.id, r.oldSub, r.sub]), [[2, "Primary", "Advisory"]]);
  assert.deepEqual(plan.remove.map(x => x.id), [4], "only D, whom the person removed; not the duplicate, not the hidden row");
  assert.deepEqual(plan.roles.sort(), ["Compliance Owner", "Support", "Unit Owner"]);
  assert.deepEqual(ownershipPlan(existing, rows, []).remove, [], "nothing shown: nothing removed");
  const same = ownershipPlan(existing.slice(0, 1), rows.slice(0, 1), [1]);
  assert.deepEqual([same.create, same.update, same.remove], [[], [], []], "nothing changed: nothing written");
});

/* io over an array, failing where told, recording the order of writes */
function fakeIo(rows, failOn = () => false) {
  const log = [];
  let n = 100;
  const io = {
    create: async r => { log.push("create " + r.personId); if (failOn("create", r)) throw new Error("Refused"); const id = ++n; rows.push({ ...r, id }); return id; },
    update: async (r, sub) => { log.push("update " + r.id + " " + sub); if (failOn("update", r)) throw new Error("Refused"); rows.find(x => x.id === r.id).sub = sub; },
    remove: async x => { log.push("delete " + x.id); if (failOn("remove", x)) throw new Error("Refused"); rows.splice(rows.findIndex(y => y.id === x.id), 1); }
  };
  return { io, log };
}
const keys = rows => rows.map(r => r.personId + "|" + r.role + "|" + r.sub).sort();

test("ownership save: creates, then updates, then deletes; a failure undoes what was done and names the step", async () => {
  const start = () => [{ id: 1, personId: "A", role: "Unit Owner", sub: "Primary", name: "Ann" }, { id: 2, personId: "B", role: "Support", sub: "Primary", name: "Bo" }];
  const want = [{ personId: "A", name: "Ann", role: "Unit Owner", sub: "Advisory" }, { personId: "C", name: "Cy", role: "Support", sub: "Primary" }];
  // all three steps, in order
  let rows = start(), f = fakeIo(rows);
  await runOwnershipSave(ownershipPlan(start(), want, [1, 2]), f.io);
  assert.deepEqual(f.log, ["create C", "update 1 Advisory", "delete 2"]);
  // the create fails: nothing else is tried, nothing changed
  rows = start(); f = fakeIo(rows, op => op === "create");
  await assert.rejects(runOwnershipSave(ownershipPlan(start(), want, [1, 2]), f.io),
    /^Error: The people were not saved\. Step 1 of 3 \(adding Cy as Support\) failed: Refused\.$/);
  assert.deepEqual(f.log, ["create C"]);
  assert.deepEqual(keys(rows), keys(start()));
  // the update fails: the created row is taken out again
  rows = start(); f = fakeIo(rows, op => op === "update");
  await assert.rejects(runOwnershipSave(ownershipPlan(start(), want, [1, 2]), f.io), /Step 2 of 3 \(changing the sub-role of Ann as Unit Owner\) failed: Refused\. The changes made before it were undone\./);
  assert.deepEqual(f.log, ["create C", "update 1 Advisory", "delete 101"]);
  assert.deepEqual(keys(rows), keys(start()));
  // the delete fails: the sub-role is put back and the created row taken out
  rows = start(); f = fakeIo(rows, op => op === "remove" && rows.length && f.log.at(-1) === "delete 2");
  await assert.rejects(runOwnershipSave(ownershipPlan(start(), want, [1, 2]), f.io), /Step 3 of 3 \(removing Bo as Support\) failed/);
  assert.deepEqual(keys(rows), keys(start()));
  // the undo itself fails: say which change is left
  rows = start(); f = fakeIo(rows, (op, r) => op === "update" || (op === "remove" && r.id === 101));
  await assert.rejects(runOwnershipSave(ownershipPlan(start(), want, [1, 2]), f.io),
    /These earlier changes could not be undone: take out Cy as Support\. Reload the page to see what is saved\./);
});

test("Dataverse ownership save: a failed create deletes nothing", async () => {
  const { createDataverseAdapter } = await import("../src/data/adapters/dataverse.js");
  const calls = [];
  globalThis.window = {};
  globalThis.fetch = async (url, init = {}) => {
    calls.push((init.method || "GET") + " " + String(url).replace(/\?.*/, ""));
    if (/tokenhtml/.test(url)) return new Response('<input name="__RequestVerificationToken" value="t" />', { status: 200 });
    if (init.method === "POST") return new Response(JSON.stringify({ error: { message: "Refused" } }), { status: 500, headers: { "Content-Type": "application/json" } });
    return new Response(null, { status: 204 });
  };
  try {
    const a = createDataverseAdapter({ backend: "dataverse", user: { contactId: G(901) }, flows: {} });
    const existing = [{ id: G(301), personId: G(100), role: "Executive Owner", sub: "Primary" }, { id: G(302), personId: G(101), role: "Compliance Owner", sub: "Primary" }];
    await assert.rejects(a.setOwnership({ fn: { id: G(201), name: "Clery" }, existing, shownIds: [G(301), G(302)],
      rows: [{ personId: G(102), name: "Andrea", role: "Support", sub: "Primary" }, { personId: G(101), name: "Camila", role: "Compliance Owner", sub: "Primary" }] }));
    assert.ok(calls.some(c => c.startsWith("POST /_api/su_functionownerships")), "it tried the create");
    assert.ok(!calls.some(c => c.startsWith("DELETE")), "and deleted nothing: " + calls.join(", "));
  } finally { delete globalThis.fetch; delete globalThis.window; }
});

/* ---------------- additional links (su_functionlink) ---------------- */
import { validLinkUrl, linksPlan, runLinksSave, linkProblem } from "../src/data/links.js";
import { matrixCsv } from "../src/ui/exports.js";

test("links: Dataverse rows map to each function's links, in their order", () => {
  const t = dataverseTables();
  const raw = mapTables({ riskAreas: t.su_riskareas, domains: t.su_domains, people: t.su_compliancedirectorys, functions: t.su_compliancefunctions,
    ownership: t.su_functionownerships, deadlines: t.su_compliancedeadlines, gaps: t.su_compliancegaps, flags: t.su_functionflags,
    counsel: t.su_counselassignments, links: [...t.su_functionlinks].reverse() });
  const ds = buildDataset(raw, { today: T, meEmail: "cruiz@syr.edu" });
  const clery = ds.fns.find(f => f.id === G(201));
  assert.deepEqual(clery.links.map(l => [l.label, l.type, l.sort]), [
    ["34 C.F.R. § 668.46", "Regulation", 1], ["20 U.S.C. § 1092(f)", "Statute", 2], ["Campus Safety and Security handbook", "Guidance", 3]]);
  assert.equal(clery.statuteUrl, t.su_compliancefunctions.find(f => f.su_compliancefunctionid === G(201)).su_statuteurl || "", "statuteUrl is unchanged");
  assert.deepEqual(ds.fns.find(f => f.id === G(202)).links, [], "a function with none has an empty list");
  assert.match(matrixCsv(ds), /Additional Links\r\n/, "the last column");
  assert.match(matrixCsv(ds), /"Regulation: 34 C\.F\.R\. § 668\.46 <https:\/\/www\.ecfr\.gov\/[^>]+>\nStatute: 20 U\.S\.C\. § 1092\(f\) <https:\/\/www\.law\.cornell\.edu\/uscode\/text\/20\/1092>\nGuidance: /);
  assert.ok(WEBAPI_FIELDS.su_functionlink.split(",").includes("_su_function_value"));
});

test("links: the sample data has a few", async () => {
  const a = createSampleAdapter();
  const raw = await a.load(null, { today: T });
  assert.ok(raw.links.length >= 5);
  const ds = buildDataset(raw, { today: T, meEmail: "x@syr.edu" });
  assert.ok(ds.fns.some(f => f.links.length >= 3));
});

test("links: only https:// addresses with a host are accepted", () => {
  for (const ok of ["https://www.ecfr.gov/current/title-34/part-668", "https://policies.syr.edu/", "HTTPS://example.org?a=1", "https://a.b#x"]) assert.equal(validLinkUrl(ok), true, ok);
  for (const bad of ["http://www.ecfr.gov/", "www.ecfr.gov", "https://", "https://localhost", "javascript:alert(1)", "https://a b.org", " ", null]) assert.equal(validLinkUrl(bad), false, String(bad));
  assert.equal(linkProblem({ label: "", url: "https://a.b", type: "Statute" }), "Give the link a label.");
  assert.equal(linkProblem({ label: "x", url: "http://a.b", type: "Statute" }), "The address must start with https://.");
  assert.equal(linkProblem({ label: "x", url: "https://a.b", type: "Statute" }), "");
});

test("links: the plan writes only what changed, numbered in the order given", () => {
  const existing = [
    { id: "a", label: "A", url: "https://a.org", type: "Statute", sort: 1 },
    { id: "b", label: "B", url: "https://b.org", type: "Regulation", sort: 2 },
    { id: "c", label: "C", url: "https://c.org", type: "Guidance", sort: 3 }];
  assert.deepEqual(linksPlan(existing, existing.map(x => ({ ...x }))), { create: [], update: [], remove: [] }, "nothing changed");
  const p = linksPlan(existing, [
    { id: "b", label: "B", url: "https://b.org", type: "Regulation" },
    { id: "a", label: " A2 ", url: "https://a.org", type: "Statute" },
    { id: null, label: "New", url: " https://n.org ", type: "Statute", source: "" }]);
  assert.deepEqual(p.create.map(x => [x.label, x.url, x.sort]), [["New", "https://n.org", 3]]);
  assert.deepEqual(p.update.map(x => [x.id, x.label, x.sort]), [["b", "B", 1], ["a", "A2", 2]]);
  assert.deepEqual(p.remove.map(x => x.id), ["c"]);
});

test("links: a failed step undoes the steps before it and names the step", async () => {
  const rows = [{ id: "a", label: "A", url: "https://a.org", type: "Statute", sort: 1 }];
  const store = rows.map(x => ({ ...x }));
  const io = {
    create: async l => { if (l.label === "Bad") throw new Error("Refused."); const id = "n" + store.length; store.push({ ...l, id }); return id; },
    update: async l => { Object.assign(store.find(x => x.id === l.id), { label: l.label, sort: l.sort }); },
    remove: async l => { store.splice(store.findIndex(x => x.id === l.id), 1); }
  };
  const plan = linksPlan(rows, [{ id: null, label: "Good", url: "https://g.org", type: "Statute" }, { id: null, label: "Bad", url: "https://b.org", type: "Statute" }]);
  await assert.rejects(runLinksSave(plan, io), /^Error: The links were not saved\. Step 1 of 3 \(adding "Bad"\) failed: Refused\. The changes made before it were undone\.$/);
  assert.deepEqual(store.map(x => x.label), ["A"], "the good one was taken out again; A is kept");
});

/* ---------------- a flow that answers with an HTML error page ---------------- */
import { callFlow } from "../src/data/transport.js";
test("a 500 HTML error page from Power Pages reads as its title and a hint, not as markup", async () => {
  const page = "<!DOCTYPE html PUBLIC '-//W3C//DTD XHTML 1.0 Transitional//EN' 'http://www.w3.org/TR/xhtml1/DTD/xhtml1-transitional.dtd'> <html xmlns='http://www.w3.org/1999/xhtml'> <head> <title>We're sorry, but something went wrong (500)</title> <style type='text/css'> body { color: #333 } </style></head><body>x</body></html>";
  const real = globalThis.fetch, hadWindow = "window" in globalThis;
  if (!hadWindow) globalThis.window = {};
  globalThis.fetch = async url => String(url).includes("tokenhtml")
    ? new Response('<input name="__RequestVerificationToken" type="hidden" value="t" />', { status: 200 })
    : new Response(page, { status: 500, headers: { "Content-Type": "text/html" } });
  try {
    await assert.rejects(callFlow("/_api/cloudflow/v1.0/trigger/abc", { actionId: "x" }), e => {
      assert.equal(e.message, "The site answered 500: We're sorry, but something went wrong (500). Power Pages could not run the flow at /_api/cloudflow/v1.0/trigger/abc; check it is on and added to the site, or move it to its HTTP trigger.");
      assert.doesNotMatch(e.message, /<|DOCTYPE|style/);
      return true;
    });
  } finally { globalThis.fetch = real; if (!hadWindow) delete globalThis.window; }
});

test("governing body: the su_governingbody options read as Federal, State and Other, and the page asks for the column", () => {
  assert.deepEqual(GOVERNING_BODY, { 100000150: "Federal", 100000151: "State", 100000152: "Other" });
  const schema = readFileSync(new URL("../../solution/schema/dataverse-schema.yaml", import.meta.url), "utf8");
  for (const [v, label] of Object.entries(GOVERNING_BODY)) assert.match(schema, new RegExp(`value: ${v}, label: ${label} }`));
  /* optional until the column exists: not in today's fields value, added once it is */
  assert.ok(!WEBAPI_FIELDS.su_compliancefunction.split(",").includes("su_governingbody"));
  assert.equal(WEBAPI_FIELDS_WITH_OPTIONAL.su_compliancefunction, WEBAPI_FIELDS.su_compliancefunction + ",su_governingbody");
  const raw = mapTables({ functions: [{ su_compliancefunctionid: "f1", su_name: "A", su_governingbody: 100000151 }, { su_compliancefunctionid: "f2", su_name: "B" }] });
  assert.deepEqual(raw.functions.map(f => f.governingBody), ["State", ""]);
});

test("Compliance Function: the fields value is live's Webapi/su_compliancefunction/fields exactly", () => {
  /* Power Pages refuses the whole request when the page names a column that
     is not in it, as su_governingbody was (400) */
  assert.equal(WEBAPI_FIELDS.su_compliancefunction, "su_compliancefunctionid,su_name,su_functioncode,su_riskarea,_su_riskarea_value,su_domain,_su_domain_value,su_statute,su_citation,su_statuteurl,su_description,su_reporting,su_deadlinenarrative,su_resourcelabel,su_resourceurl,su_risk,su_assessedrisk,su_lastreviewed,su_executiveowner,_su_executiveowner_value,su_unitowner,_su_unitowner_value,su_complianceowner,_su_complianceowner_value");
});
