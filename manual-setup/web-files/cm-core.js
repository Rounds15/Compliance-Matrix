/* cm-core.js: data access, dates, risk, deadlines, exports. No React components.
   Plain browser JavaScript, an ES module served as a Power Pages web file
   (partial URL cm-core.js, parent page Home). Imports use the other web files'
   partial URLs. No build step: edit this file as it is. Never write the
   text "<" + "script" in it; the check script fails if it appears.
   First made from portal/src by portal/tools/make-manual-setup.mjs. */

import { useState, useEffect, useMemo, useRef, useCallback } from "/cm-vendor.js";

/* ================================================================
   configuration from the header template's #cm-config
   (from portal/src/config.js)
   ================================================================ */

/* Page configuration.

   The Power Pages web template renders a single <div id="cm-root"> and puts
   everything the page needs to know on it as data- attributes: who is signed
   in, whether they hold the administrator web role, which backend to use, and
   the flow endpoints. Attributes rather than an inline JSON block, because
   Liquid's escape filter is HTML-attribute escaping, which is exactly right
   here and wrong inside an inline script block.

   Nothing here is trusted for security. isAdmin only decides what the screens
   offer; the table permissions (Dataverse) and the flow web-role assignments
   (SharePoint) decide what actually succeeds. */

const truthy = v => /^(true|1|yes)$/i.test(String(v || "").trim());

function json(v, fallback) {
  if (!v) return fallback;
  try { return JSON.parse(v); } catch (e) { return fallback; }
}

function siteLinks() {
  const t = document.getElementById("cm-site-links");
  if (!t) return [];
  const box = t.content || t;
  return Array.prototype.slice.call(box.querySelectorAll("a[href]"))
    .map(a => ({ name: (a.textContent || "").trim(), url: a.getAttribute("href"), ext: a.getAttribute("target") === "_blank" }))
    .filter(l => l.name && l.url);
}

function readConfig(el) {
  const d = (el && el.dataset) || {};
  const qs = new URLSearchParams(window.location.search);
  let backend = String(d.backend || "sample").trim().toLowerCase();
  /* ?backend=sample lets an administrator preview the page with the sample
     records on a live site. It only swaps what is read; it cannot reach any
     other backend than the one the site is configured for. */
  if (qs.get("backend") === "sample") backend = "sample";
  if (!["sample", "sharepoint", "dataverse"].includes(backend)) backend = "sample";

  const sample = backend === "sample";
  const cfg = {
    backend,
    user: {
      email: sample ? "cruiz@syr.edu" : (d.userEmail || ""),
      name: sample ? "Camila Ruiz" : (d.userName || ""),
      contactId: d.userId || ""
    },
    isAdmin: sample ? true : truthy(d.isAdmin),
    /* the administrators' emails, for the View as preview only (the template
       passes them to administrators): the web role's members, as the
       template's fetchxml could read them, and the site setting
       ComplianceMatrix/Administrators */
    administrators: [...new Set([...[].concat(json(d.adminEmails, [])), ...String(d.administrators || "").split(/[,;\s]+/)]
      .map(e => String(e || "").trim().toLowerCase()).filter(e => e.includes("@")))],
    flows: {
      read: d.flowRead || "",
      write: d.flowWrite || "",
      adminWrite: d.flowAdminWrite || "",
      findPerson: d.flowFindPerson || "",
      /* Dataverse: the server-side flow that carries out portal actions */
      action: d.flowAction || "",
      /* Dataverse: CM - Add to calendar */
      calendar: d.flowCalendar || ""
    },
    dataverseSets: json(d.dataverseSets, {}),
    timeZone: d.timeZone || "America/New_York",
    cacheMinutes: d.cacheMinutes !== undefined && d.cacheMinutes !== "" ? Number(d.cacheMinutes) : 5,
    /* the canvas app's utility bar links (the ?_gl= tracking string the app
       carries on the first one is left off) */
    /* the site's top-level navigation (web link set), from the template */
    siteLinks: siteLinks(),
    links: {
      siteHome: d.siteHomeUrl || "/",
      complianceHome: d.complianceHomeUrl || "https://finance.syr.edu/office-of-compliance/",
      policies: d.policiesUrl || "https://policies.syr.edu/policies/",
      reportConcern: d.reportConcernUrl || "https://finance.syr.edu/office-of-compliance/confidential-hotline/",
      powerBi: d.powerBiUrl || "https://app.powerbi.com",
      powerBiEmbed: d.powerBiEmbedUrl || ""
    }
  };
  return cfg;
}

/* ================================================================
   dates: fiscal year, the site time zone
   (from portal/src/lib/dates.js)
   ================================================================ */

/* Date helpers shared by every screen.

   Everything works on local-midnight Date objects standing for a calendar day.

   SharePoint stores a date-only column as midnight in the *site's* time zone
   and returns it in UTC ("2026-10-01T04:00:00Z" for Syracuse). Read in the
   viewer's zone, that is Sep 30 for anyone west of Eastern, so timestamps are
   converted to a calendar day in the site's zone instead - America/New_York
   unless the site setting ComplianceMatrix/TimeZone says otherwise. Dataverse
   DateOnly values arrive as a bare "2026-10-01" and are taken as written. */

let SITE_TZ = "America/New_York";
let fmt = null;
function setSiteTimeZone(tz) {
  if (!tz) return;
  try { new Intl.DateTimeFormat("en-CA", { timeZone: tz }); SITE_TZ = tz; fmt = null; } catch (e) { /* unknown zone: keep the default */ }
}
function siteDay(d) {
  if (!fmt) fmt = new Intl.DateTimeFormat("en-CA", { timeZone: SITE_TZ, year: "numeric", month: "2-digit", day: "2-digit" });
  const [y, m, dd] = fmt.format(d).split("-").map(Number);
  return new Date(y, m - 1, dd);
}

const MON = ["Jan","Feb","Mar","Apr","May","Jun","Jul","Aug","Sep","Oct","Nov","Dec"];
const MONTHS = ["January","February","March","April","May","June","July","August","September","October","November","December"];

function toDay(v) {
  if (v === null || v === undefined || v === "") return null;
  /* A bare "2026-09-10" (Dataverse DateOnly) is a calendar day, but
     new Date() reads it as UTC midnight - the evening before in Syracuse.
     Build it as a local date instead. */
  const m = typeof v === "string" && /^(\d{4})-(\d{2})-(\d{2})$/.exec(v);
  if (m) return new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3]));
  if (v instanceof Date) {
    if (isNaN(v.getTime())) return null;
    const d = new Date(v.getTime());
    d.setHours(0, 0, 0, 0);
    return d;
  }
  const d = new Date(v);
  if (isNaN(d.getTime())) return null;
  return siteDay(d);
}

function today() {
  const d = new Date();
  d.setHours(0, 0, 0, 0);
  return d;
}

const fmtDate = d => d ? `${MON[d.getMonth()]} ${d.getDate()}, ${d.getFullYear()}` : "No date";

function dayDiff(d, from) {
  if (!d) return 0;
  return Math.round((d - from) / 86400000);
}

/* Syracuse fiscal year starts July 1. FY27 Q1 = Jul-Sep 2026. */
function fiscalQ(d) {
  if (!d) return "";
  const m = d.getMonth();
  const q = Math.floor(((m + 6) % 12) / 3) + 1;
  const fy = m >= 6 ? d.getFullYear() + 1 : d.getFullYear();
  return `FY${String(fy).slice(2)} Q${q}`;
}

/* A gap's remediation target, from its Target Quarter and Target FY, on the
   July 1 fiscal year: Q1 ends Sep 30 of the year before the FY, Q2 Dec 31 of
   it, Q3 Mar 31 of the FY, Q4 Jun 30 of the FY. FY reads as "FY27", "27",
   "2027" or "FY2027". A quarter cell holding several quarters ("Q2, Q3", a
   SharePoint multi-choice) counts as the latest; an FY with no quarter as the
   end of that FY. Returns {label, end} ("Q4 FY27", a Date), {label, end:
   null} when the end cannot be worked out, or null when both are blank. */
function fiscalTarget(quarter, fy) {
  const qs = (String(quarter || "").match(/[1-4]/g) || []).map(Number);
  const q = qs.length ? Math.max(...qs) : 0;
  const m = /(\d{4}|\d{2})/.exec(String(fy || ""));
  const year = m ? (m[1].length === 2 ? 2000 + Number(m[1]) : Number(m[1])) : 0;
  if (!q && !year) return null;
  const label = [q ? "Q" + q : "", year ? "FY" + String(year).slice(2) : ""].filter(Boolean).join(" ");
  if (!year) return { label, end: null };
  const END = { 1: [year - 1, 8, 30], 2: [year - 1, 11, 31], 3: [year, 2, 31], 4: [year, 5, 30] };
  const [y, mo, d] = END[q || 4];
  return { label, end: new Date(y, mo, d) };
}

function addDays(d, n) {
  const x = new Date(d.getTime());
  x.setDate(x.getDate() + n);
  return x;
}

/* Power Fx DateAdd(..., TimeUnit.Months): clamps to the last day of a shorter
   month (Jan 31 + 1 month = Feb 28/29), exactly like the canvas app. */
function addMonths(d, n) {
  const x = new Date(d.getFullYear(), d.getMonth() + n, 1);
  const last = new Date(x.getFullYear(), x.getMonth() + 1, 0).getDate();
  x.setDate(Math.min(d.getDate(), last));
  return x;
}

/* Power Fx DateDiff(a, b, TimeUnit.Months) counts month boundaries crossed and
   ignores the day of month: DateDiff(Jan 31, Feb 1) = 1. */
function monthDiff(a, b) {
  return (b.getFullYear() - a.getFullYear()) * 12 + (b.getMonth() - a.getMonth());
}

const isoDate = d => d
  ? `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`
  : null;

/* ================================================================
   deadline roll-forward
   (from portal/src/lib/deadlines.js)
   ================================================================ */

/* Deadline roll-forward, ported from the canvas app's RefreshDeadlines() and
   CadenceMonths() (App.pa.yaml, Formulas). Kept line-for-line equivalent so the
   page and the Power App show the same next date and status for every row.

   A deadline row stores a base due date, a cadence, and the date it was last
   completed. The next occurrence is computed, never stored:

     withinHold  completed in the last 30 days -> shows as Completed, date stays
     otherwise   step the base date forward by whole cadence periods until it
                 reaches this month; if that lands in the past and was already
                 completed on or after it, step once more */


function cadenceMonths(cad) {
  const c = String(cad || "").trim();
  const is = list => list.includes(c);
  if (is(["Monthly"])) return 1;
  if (is(["Bi-monthly", "Bimonthly", "Every 2 Months"])) return 2;
  if (is(["Quarterly"])) return 3;
  if (is(["Semiannual", "Semi-Annual", "Semi-Annually", "Semiannually"])) return 6;
  if (is(["Annual", "Annually", "Yearly"])) return 12;
  /* Biennial and Every 2 years (two su_cadence options) are the same 24 months */
  if (is(["Biennial", "Biennially"])) return 24;
  if (is(["Triennial", "Triennially"])) return 36;
  /* the su_cadence options Every 2 years to Every 10 years, and the same
     words as SharePoint text, in either case */
  const years = /^every\s+(\d+)\s+years?$/i.exec(c);
  if (years && +years[1] >= 2 && +years[1] <= 10) return 12 * +years[1];
  return 0;
}

const HOLD_DAYS = 30;

/* base, lastDone, today: local-midnight Dates (base/lastDone may be null). */
function nextOccurrence(base, cadence, lastDone, today) {
  const mp = cadenceMonths(cadence);
  const withinHold = !!lastDone && today <= addDays(lastDone, HOLD_DAYS);
  let next;
  if (withinHold) {
    next = base;
  } else if (mp === 0 || !base) {
    next = base;
  } else {
    // Power Fx RoundDown(x, 0) truncates toward zero; Max(0, ...) keeps it >= 0.
    const n = Math.max(0, Math.trunc(monthDiff(base, today) / mp));
    const cand = addMonths(base, n * mp);
    next = (cand < today && lastDone && lastDone >= cand) ? addMonths(cand, mp) : cand;
  }
  const status = withinHold ? "Completed" : (next && today > next ? "Overdue" : "Upcoming");
  return { next, withinHold, status };
}

/* An administrator changing a deadline's cadence: the next due date under
   the new cadence, counted from the last completion (one new period after
   it) or, when it was never completed, from the current due date, then
   rolled forward the way the page and the reminder flow roll every row.
   A cadence with no period (One-time, Ongoing) keeps the current date.
   Returns a local-midnight Date, or null when there is nothing to count
   from. */
function recalcDue({ cadence, lastDone, currentDue, today }) {
  const mp = cadenceMonths(cadence);
  if (mp === 0) return currentDue || null;
  const base = lastDone ? addMonths(lastDone, mp) : currentDue;
  if (!base) return null;
  return nextOccurrence(base, cadence, lastDone, today).next;
}

/* ================================================================
   risk vocabulary
   (from portal/src/lib/risk.js)
   ================================================================ */

/* Risk vocabulary.

   The live lists use High / Moderate / Low, with a blank rating shown as
   Unrated ("Not Scored" in the canvas edit screen). The design prototype used
   Critical / High / Medium / Low. Both render: the colour map covers every
   value either source can produce, and the pickers offer only the live set so
   new edits never write a legacy value back. */

const RISK_COLOR = {
  Critical: "var(--crit)",
  High: "var(--high)",
  Moderate: "var(--cm-risk-moderate)",
  Medium: "var(--cm-risk-moderate)",
  Low: "var(--cm-risk-low)",
  Unrated: "var(--cm-neutral-270)"
};

/* Display order, most severe first. Filters show only the levels present. */
const RISK_ORDER = ["Critical", "High", "Moderate", "Medium", "Low", "Unrated"];

/* What an editor may choose. "" is stored as blank and reads back as Unrated. */
const RISK_CHOICES = [
  ["", "Not scored"],
  ["High", "High"],
  ["Moderate", "Moderate"],
  ["Low", "Low"]
];

function normRisk(v) {
  if (v === null || v === undefined) return "Unrated";
  const s = String(typeof v === "object" ? v.Value : v).trim();
  if (!s || /^not (scored|rated)$/i.test(s)) return "Unrated";
  const hit = RISK_ORDER.find(r => r.toLowerCase() === s.toLowerCase());
  return hit || s;
}

const riskRank = r => {
  const i = RISK_ORDER.indexOf(r);
  return i < 0 ? RISK_ORDER.length : i;
};

const isSevere = r => r === "Critical" || r === "High";

function levelsPresent(values) {
  const set = new Set(values);
  return RISK_ORDER.filter(r => set.has(r));
}

/* ================================================================
   function links
   (from portal/src/data/links.js)
   ================================================================ */

/* A function's additional links (su_functionlink): further statutes and
   regulations, guidance and Syracuse University resources, beyond the
   function's own Statute URL and Resource URL.

   Saving writes only the difference, in three steps, the way the ownership
   chain is saved (data/ownership.js):

     1. create the links that are new,
     2. change the links whose label, address, type or order changed,
     3. delete the links that were removed in the editor.

   If a step fails, the steps already done are undone in reverse order, and
   the error names the step and the link. */

const LINK_TYPES = ["Statute", "Regulation", "Guidance", "SU Resource"];
/* where each type shows on Function Detail */
const STATUTE_TYPES = ["Statute", "Regulation"];
const RESOURCE_TYPES = ["Guidance", "SU Resource"];

/* an address the page will save: https:// and a host */
const validLinkUrl = url => /^https:\/\/[^\s/?#]+\.[^\s/?#]+(?:[/?#]\S*)?$/i.test(String(url || "").trim());

/* the links in the order the page shows them */
const byLinkOrder = (a, b) => (a.sort ?? 0) - (b.sort ?? 0) || String(a.label).localeCompare(String(b.label));

/* What is wrong with one link in the editor, or "" when it can be saved. */
function linkProblem(l) {
  if (!String(l.label || "").trim()) return "Give the link a label.";
  if (!validLinkUrl(l.url)) return "The address must start with https://.";
  if (!LINK_TYPES.includes(l.type)) return "Choose a link type.";
  return "";
}

/* existing: the function's links now, [{ id, label, url, type, sort, source }]
   rows:     the links to save, in order, [{ id?, label, url, type, source? }]
   Rows are numbered 1, 2, 3 in the order given. */
function linksPlan(existing, rows) {
  const before = new Map(existing.map(x => [String(x.id), x]));
  const keep = new Set();
  const create = [], update = [];
  rows.forEach((r, i) => {
    const row = { ...r, label: String(r.label || "").trim(), url: String(r.url || "").trim(), sort: i + 1 };
    const old = r.id != null ? before.get(String(r.id)) : null;
    if (!old) { create.push({ ...row, id: undefined }); return; }
    keep.add(String(r.id));
    if (old.label !== row.label || old.url !== row.url || old.type !== row.type || (old.sort ?? 0) !== row.sort)
      update.push({ ...row, id: old.id, old });
  });
  const remove = existing.filter(x => !keep.has(String(x.id)));
  return { create, update, remove };
}

const LINK_STEPS = ["", "Step 1 of 3 (adding", "Step 2 of 3 (changing", "Step 3 of 3 (removing"];

/* io: { create(link) -> new ID, update(link), remove(link) } */
async function runLinksSave(plan, io) {
  const done = { created: [], updated: [], removed: [] };
  let step = 0, at = null;
  try {
    step = 1;
    for (const l of plan.create) { at = l; done.created.push({ ...l, id: await io.create(l) }); }
    step = 2;
    for (const l of plan.update) { at = l; await io.update(l); done.updated.push(l); }
    step = 3;
    for (const l of plan.remove) { at = l; await io.remove(l); done.removed.push(l); }
    return done;
  } catch (e) {
    const what = l => '"' + (l.label || "a link") + '"';
    const notUndone = [];
    for (const l of done.removed.reverse()) { try { await io.create(l); } catch (er) { notUndone.push("put back " + what(l)); } }
    for (const l of done.updated.reverse()) { try { await io.update({ ...l.old, id: l.id }); } catch (er) { notUndone.push("put back " + what(l.old)); } }
    for (const l of done.created.reverse()) { try { if (l.id == null) throw new Error("no ID"); await io.remove(l); } catch (er) { notUndone.push("take out " + what(l)); } }
    const msg = LINK_STEPS[step] + " " + what(at) + ") failed: " + String(e.message || e).trim().replace(/[.\s]*$/, "") + ".";
    const undone = done.created.length + done.updated.length + done.removed.length;
    throw new Error("The links were not saved. " + msg + (notUndone.length
      ? " These earlier changes could not be undone: " + notUndone.join("; ") + ". Reload the page to see what is saved."
      : undone ? " The changes made before it were undone." : ""));
  }
}

/* a key that changes when anything the editor saves changes */
const linksKey = rows => JSON.stringify(rows.map(r => [r.id ?? null, String(r.label || "").trim(), String(r.url || "").trim(), r.type]));

/* ================================================================
   one data model for every backend
   (from portal/src/data/model.js)
   ================================================================ */

/* One data model for every backend.

   Each adapter (sample, SharePoint, Dataverse) returns the same set of plain
   tables - the "raw" shape documented below - and buildDataset() turns them
   into what the screens read: functions with their ownership chain resolved,
   deadlines rolled forward, gaps and flags joined to their function.

   Raw shape (ids are whatever the backend uses: integers for SharePoint,
   GUIDs for Dataverse; they are only ever compared, never parsed):

     riskAreas  {id, name, color}
     domains    {id, name, riskAreaId}
     people     {id, name, email, title, unit, phone, location, netid}
     functions  {id, code, name, riskAreaId, domainId, statute, citation,
                 statuteUrl, governingBody?, description, reporting, deadline, resourceLabel,
                 resourceUrl, risk, lastReviewed, fixedOwners?, assessedRisk?}
     ownership  {id, functionId, personId, role, sub}
     counsel    {riskAreaId, personId, isDefault}          (Dataverse only)
     deadlines  {id, functionId, title, base, cadence, lastDone, reason,
                 narrative?, reporting?, ownerId?, changedById?, changedOn?,
                 cadenceText?, deadlineType?}
     gaps       {id, code, functionId, title, status, source, note, closeNote,
                 unit, responsibleId, opened, closed, targetQuarter, targetFY,
                 severity?, gapCode?}
     flags      {id, functionId, reason, byId, byName, byEmail, at, open}
     links      {id, functionId, label, url, type, sort, source}   (Dataverse
                and the sample data; each function's additional links)   */


const ROLE_EXEC = "Executive Owner";
const ROLE_UNIT = "Unit Owner";
const ROLE_COMPLIANCE = "Compliance Owner";
const ROLE_COUNSEL = "General Counsel";
const ROLE_SUPPORT = "Support";
const CHAIN_ROLES = [ROLE_EXEC, ROLE_UNIT, ROLE_COMPLIANCE];
const SUBROLES = ["Primary", "Advisory"];

/* Stand-in for an unassigned role, so a missing owner renders as "Not
   assigned" instead of crashing a screen. Never matches anyone: its email is
   empty and every identity comparison goes through samePerson(). */
const NOBODY = Object.freeze({ id: null, n: "Not assigned", t: "", u: "", e: "", ph: "", l: "", none: true });

const lc = s => String(s || "").trim().toLowerCase();

function samePerson(a, b) {
  if (!a || !b || a.none || b.none) return false;
  if (a.id != null && b.id != null && String(a.id) === String(b.id)) return true;
  return !!a.e && lc(a.e) === lc(b.e);
}

/* A deadline's title as the lists stored it, without the record number the
   SharePoint Title led with ("344 | Annual Security Report | 10/1/2026"):
   a leading segment that is a number (with or without a number sign), or the function's own
   code, is dropped. Invisible characters a copy can carry are ignored, and
   the full-width and box-drawing bars count as the bar. */
const BAR = "|\uFF5C\u00A6\u2502";
const LEAD = new RegExp("^#?\\s*([^" + BAR + "]+?)\\s*[" + BAR + "]\\s*(\\S[\\s\\S]*)$");
function deadlineTitle(title, f) {
  const s = String(title || "").replace(/[\u200B-\u200D\u2060\uFEFF]/g, "").trim();
  if (/^#?\d+$/.test(s)) return "";
  const m = s.match(LEAD);
  if (!m) return s;
  const head = m[1].trim();
  return /^\d+$/.test(head) || (f && f.code != null && head === String(f.code)) ? m[2].trim() : s;
}

function toPerson(p) {
  if (!p) return null;
  return {
    id: p.id,
    n: p.name || p.email || "Unnamed",
    t: p.title || "",
    u: p.unit || "",
    e: p.email || "",
    ph: p.phone || "",
    l: p.location || "",
    netid: p.netid || (p.email && /@syr\.edu$/i.test(p.email) ? p.email.split("@")[0].toLowerCase() : ""),
    /* the Power Pages contact linked to this person (Dataverse only) */
    contact: p.contactId ? lc(p.contactId) : null,
    /* resolvable (counsel of record) but not a Compliance Directory entry */
    counselOnly: !!p.counselOnly
  };
}

const primaryOf = list => (list.find(x => x.sub === "Primary") || list[0] || null);

function buildDataset(raw, { today, meEmail, meName, meContactId }) {
  const people = (raw.people || []).map(toPerson);
  const personById = new Map(people.map(p => [String(p.id), p]));
  const findPerson = id => (id == null ? null : personById.get(String(id)) || null);

  const riskAreaById = new Map((raw.riskAreas || []).map(r => [String(r.id), r]));
  const domainById = new Map((raw.domains || []).map(d => [String(d.id), d]));

  /* ownership rows grouped per function */
  const ownByFn = new Map();
  for (const o of raw.ownership || []) {
    const person = findPerson(o.personId);
    if (!person) continue; // a row pointing at a deleted person has no one to show
    const k = String(o.functionId);
    if (!ownByFn.has(k)) ownByFn.set(k, []);
    ownByFn.get(k).push({ rowId: o.id, person, role: o.role, sub: o.sub || "Primary" });
  }

  const counselDefault = (raw.counsel || []).find(c => c.isDefault);
  /* each function's additional links, in their order */
  const linksByFn = new Map();
  for (const l of raw.links || []) {
    if (l.functionId == null) continue;
    const k = String(l.functionId);
    if (!linksByFn.has(k)) linksByFn.set(k, []);
    linksByFn.get(k).push({ id: l.id, label: l.label || l.url || "", url: l.url || "", type: l.type || "", sort: l.sort ?? 0, source: l.source || "" });
  }
  linksByFn.forEach(list => list.sort(byLinkOrder));
  const counselByArea = new Map((raw.counsel || []).filter(c => c.riskAreaId != null).map(c => [String(c.riskAreaId), c]));

  const fns = (raw.functions || []).map(f => {
    const ra = riskAreaById.get(String(f.riskAreaId));
    const dm = domainById.get(String(f.domainId));
    let rows = ownByFn.get(String(f.id)) || [];
    /* Dataverse keeps three fixed owner lookups beside the junction. Use them
       only when the junction has nothing for that role. */
    if (f.fixedOwners) {
      const add = (role, id) => {
        if (rows.some(r => r.role === role)) return;
        const p = findPerson(id);
        if (p) rows = rows.concat([{ rowId: null, person: p, role, sub: "Primary" }]);
      };
      add(ROLE_EXEC, f.fixedOwners.exec);
      add(ROLE_UNIT, f.fixedOwners.unit);
      add(ROLE_COMPLIANCE, f.fixedOwners.compliance);
    }
    const byRole = role => rows.filter(r => r.role === role);
    const chain = {
      exec: byRole(ROLE_EXEC),
      unit: byRole(ROLE_UNIT),
      compliance: byRole(ROLE_COMPLIANCE),
      counsel: byRole(ROLE_COUNSEL),
      support: byRole(ROLE_SUPPORT)
    };
    let counsel = chain.counsel[0] ? chain.counsel[0].person : null;
    if (!counsel) {
      const c = counselByArea.get(String(f.riskAreaId)) || counselDefault;
      counsel = c ? findPerson(c.personId) : null;
    }
    const pe = primaryOf(chain.exec), pu = primaryOf(chain.unit), pc = primaryOf(chain.compliance);
    return {
      id: f.id,
      code: f.code || String(f.id),
      name: f.name || "Untitled function",
      topic: ra ? ra.name : "No risk area",
      topicId: f.riskAreaId ?? null,
      area: dm ? dm.name : "No domain",
      areaId: f.domainId ?? null,
      statute: f.statute || "",
      citation: f.citation || "",
      statuteUrl: f.statuteUrl || "",
      /* Federal, State or Other (su_governingbody); "" when not set */
      governingBody: f.governingBody || "",
      description: f.description || "",
      reporting: f.reporting || "",
      deadline: f.deadline || "",
      resourceLabel: f.resourceLabel || "",
      resourceUrl: f.resourceUrl || "",
      risk: normRisk(f.risk),
      /* the latest accepted assessment's rating (Dataverse, written by the
         action flow), and what the screens show: that, else the rating set
         by hand. risk stays the hand-set rating, which the edit form edits. */
      assessedRisk: f.assessedRisk ? normRisk(f.assessedRisk) : "",
      displayRisk: f.assessedRisk ? normRisk(f.assessedRisk) : normRisk(f.risk),
      lastReviewed: f.lastReviewed || null,
      /* description, reporting and deadline are in (the Dataverse shell's read leaves them out: ensureText) */
      hasText: f.hasText !== false,
      /* additional links, alongside statuteUrl and resourceUrl */
      links: linksByFn.get(String(f.id)) || [],
      chain,
      counsel,
      exec: pe ? pe.person : NOBODY,
      unitOwner: pu ? pu.person : null,
      owner: pc ? pc.person : NOBODY
    };
  });
  const fnById = new Map(fns.map(f => [String(f.id), f]));

  /* risk areas, largest first, the order the design lists them in */
  const count = new Map();
  fns.forEach(f => count.set(String(f.topicId), (count.get(String(f.topicId)) || 0) + 1));
  const topics = (raw.riskAreas || [])
    .map(r => ({ id: r.id, name: r.name, color: r.color || "", count: count.get(String(r.id)) || 0 }))
    .sort((a, b) => b.count - a.count || a.name.localeCompare(b.name));
  const domains = (raw.domains || []).map(d => {
    const ra = riskAreaById.get(String(d.riskAreaId));
    return { id: d.id, name: d.name, topicId: d.riskAreaId ?? null, topic: ra ? ra.name : "" };
  }).sort((a, b) => a.name.localeCompare(b.name));

  const allDeadlines = (raw.deadlines || []).map(d => {
    const f = fnById.get(String(d.functionId));
    const r = nextOccurrence(d.base, d.cadence, d.lastDone, today);
    return {
      id: d.id,
      functionId: d.functionId,
      functionName: f ? f.name : "Unknown function",
      topic: f ? f.topic : "",
      title: deadlineTitle(d.title, f) || (f ? f.name : "Deadline"),
      due: r.next,
      base: d.base,
      cadence: d.cadence || "One-time",
      lastDone: d.lastDone || null,
      reason: d.reason || "",
      complete: r.withinHold,
      status: r.status,
      owner: f ? f.owner : NOBODY,
      risk: f ? f.displayRisk : "Unrated",
      /* for the administrators' editor; owner above stays the function's,
         which the calendar and Coming Up show */
      /* the name as stored, kept when an edit leaves the shown name alone */
      rawTitle: d.title || "",
      narrative: d.narrative || "",
      reporting: d.reporting || "",
      assignee: d.ownerId ? findPerson(d.ownerId) || null : null,
      changedOn: d.changedOn || null,
      changedBy: d.changedById ? findPerson(d.changedById) || null : null,
      deadlineType: d.deadlineType ?? null
    };
  }).filter(d => fnById.has(String(d.functionId)));

  const gaps = (raw.gaps || []).map(g => {
    const f = fnById.get(String(g.functionId));
    const status = g.status || "Open";
    const responsible = findPerson(g.responsibleId);
    return {
      id: g.id,
      code: g.code || String(g.id),
      /* the gap's own Gap ID as the backend holds it, blank when it has none
         (code above falls back to the row's ID) */
      gapCode: g.gapCode ?? g.code ?? "",
      functionId: g.functionId || null,
      /* a gap with no function: blank, as the canvas app's Gap Tracker shows it */
      functionName: f ? f.name : "",
      topic: f ? f.topic : "",
      title: g.title || "Untitled gap",
      /* the live Gap Tracker rates a gap by its function's risk rating */
      severity: g.severity ? normRisk(g.severity) : (f ? f.risk : "Unrated"),
      status,
      open: status !== "Closed",
      opened: g.opened || null,
      closed: g.closed || null,
      note: g.note || "",
      closeNote: g.closeNote || "",
      source: g.source || "",
      unit: g.unit || "",
      targetQuarter: g.targetQuarter || "",
      targetFY: g.targetFY || "",
      owner: responsible || (f ? f.owner : NOBODY)
    };
  /* Gaps with no function are kept (only administrators see them: the
     Gap Tracker's Admin view, and the gap table permission in
     docs/DATAVERSE-MIGRATION.md, section 5); a gap whose function is gone
     is dropped. */
  }).filter(g => !g.functionId || fnById.has(String(g.functionId)))
    .sort((a, b) => riskRank(a.severity) - riskRank(b.severity) || (a.opened || 0) - (b.opened || 0));

  const allFlags = (raw.flags || []).map(x => {
    const by = findPerson(x.byId);
    return {
      id: x.id,
      functionId: x.functionId,
      reason: x.reason || "",
      by: x.byName || (by ? by.n : "") || x.byEmail || "Unknown",
      byEmail: x.byEmail || (by ? by.e : ""),
      at: x.at || null,
      open: x.open !== false
    };
  }).filter(x => fnById.has(String(x.functionId)))
    .sort((a, b) => (b.at || 0) - (a.at || 0));

  /* executive owners: anyone holding the Executive Owner role somewhere,
     sorted by last name - the canvas app's colExecNames */
  const execSet = new Map();
  fns.forEach(f => f.chain.exec.forEach(r => execSet.set(String(r.person.id), r.person)));
  const lastName = p => p.n.split(" ").slice(-1)[0];
  const executives = [...execSet.values()].sort((a, b) => lastName(a).localeCompare(lastName(b)));

  /* who is signed in: by the directory's link to their contact where the
     backend has one (a contact may have no email), otherwise by email */
  const me = (meContactId && people.find(p => p.contact && p.contact === lc(meContactId)))
    || people.find(p => p.e && lc(p.e) === lc(meEmail))
    || { ...NOBODY, none: false, id: null, n: meName || meEmail || "Signed-in user", e: meEmail || "" };

  return {
    today,
    people: people.filter(p => !p.counselOnly).sort((a, b) => a.n.localeCompare(b.n)),
    topics,
    domains,
    fns,
    fnById,
    allDeadlines,
    gaps,
    allFlags,
    flags: allFlags.filter(x => x.open),
    executives,
    me,
    raw
  };
}

/* Every Accountability Structure row on a function, whatever the role. */
const allRows = f => [...f.chain.exec, ...f.chain.unit, ...f.chain.compliance, ...f.chain.counsel, ...f.chain.support];

/* A person's own functions: the canvas app's colMyFunctions, every function
   where they appear anywhere in the Accountability Structure. */
function functionsFor(person, fns) {
  if (!person || person.none) return [];
  return fns.filter(f => allRows(f).some(r => samePerson(r.person, person)));
}

/* The role shown for a person on a function in "Assigned to you". */
function roleOn(f, person) {
  if (f.chain.exec.some(r => samePerson(r.person, person))) return ROLE_EXEC;
  if (f.chain.unit.some(r => samePerson(r.person, person))) return ROLE_UNIT;
  return ROLE_COMPLIANCE;
}

/* Admin view shows every deadline; User view and View as show only the
   deadlines of the viewer's own functions. */
function visibleDeadlines(ds, person, adminView) {
  if (adminView) return ds.allDeadlines;
  const mine = new Set(functionsFor(person, ds.fns).map(f => String(f.id)));
  return ds.allDeadlines.filter(d => mine.has(String(d.functionId)));
}

/* ================================================================
   anti-forgery token, Web API, cloud flow calls
   (from portal/src/data/transport.js)
   ================================================================ */

/* HTTP plumbing for a page served by Power Pages.

   Every write - Web API or cloud flow - needs the portal's anti-forgery token
   in a __RequestVerificationToken header. Power Pages serves it from
   /_layout/tokenhtml; this is the endpoint the portal's own shell.js uses, and
   it works on a page that does not load the portal's scripts (this one ships
   its own layout, so there is no window.shell to borrow). */

let tokenPromise = null;

async function antiForgeryToken(force = false) {
  if (window.shell && typeof window.shell.getTokenDeferred === "function" && !force) {
    return new Promise((resolve, reject) => {
      window.shell.getTokenDeferred().done(resolve).fail(() => reject(new Error("Could not get the portal security token.")));
    });
  }
  if (!tokenPromise || force) {
    tokenPromise = fetch("/_layout/tokenhtml?_=" + Date.now(), { credentials: "same-origin" })
      .then(r => {
        if (!r.ok) throw new Error("Security token request failed (" + r.status + ").");
        return r.text();
      })
      .then(html => {
        const m = /value="([^"]+)"/.exec(html);
        if (!m) throw new Error("Security token not found in the portal response.");
        return m[1];
      })
      .catch(e => { tokenPromise = null; throw e; });
  }
  return tokenPromise;
}

class ApiError extends Error {
  constructor(message, status, detail) {
    super(message);
    this.status = status;
    this.detail = detail;
  }
}

async function readError(res) {
  let text = "";
  try { text = await res.text(); } catch (e) { /* body unreadable */ }
  let msg = text;
  try {
    const j = JSON.parse(text);
    msg = (j.error && (j.error.message || (j.error.innererror && j.error.innererror.message))) || j.message || text;
  } catch (e) { /* not JSON */ }
  /* an HTML error page (Power Pages' own "something went wrong"): its title,
     not its markup */
  if (/^\s*<(!doctype|html)/i.test(msg)) {
    const title = (/<title[^>]*>([\s\S]*?)<\/title>/i.exec(msg) || [])[1];
    msg = "The site answered " + res.status + (title ? ": " + title.replace(/\s+/g, " ").trim() : "") + ".";
  }
  if (res.status === 401 || res.status === 403) {
    msg = "You do not have permission to do that. " + (msg ? "(" + String(msg).slice(0, 200) + ")" : "");
  }
  return new ApiError(String(msg || res.statusText || "Request failed").slice(0, 600), res.status, text);
}

/* GET or write against the Power Pages Web API (/_api/...). */
async function webApi(method, path, body, extraHeaders = {}) {
  const headers = { Accept: "application/json", ...extraHeaders };
  if (method !== "GET") {
    headers["__RequestVerificationToken"] = await antiForgeryToken();
    headers["Content-Type"] = "application/json";
  }
  const init = { method, headers, credentials: "same-origin" };
  if (body !== undefined) init.body = JSON.stringify(body);
  let res = await fetch(path, init);
  if (res.status === 403 && method !== "GET") {
    // a stale token also reports 403; retry once with a fresh one
    headers["__RequestVerificationToken"] = await antiForgeryToken(true);
    res = await fetch(path, init);
  }
  if (!res.ok) throw await readError(res);
  if (res.status === 204) {
    const idHeader = res.headers.get("entityid") || res.headers.get("OData-EntityId") || "";
    const m = /([0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12})/i.exec(idHeader);
    return { id: m ? m[1] : null };
  }
  const text = await res.text();
  return text ? JSON.parse(text) : {};
}

/* Follow @odata.nextLink until every row is in. Power Pages pages at 5000. */
/* An image column's thumbnail, GET /_api/<set>(<id>)/<column>/$value
   (Power Pages: 204 when the row has no image). Resolves to an object URL,
   or null when there is no image or it cannot be read. */
async function webApiImage(path) {
  try {
    const res = await fetch(path, { credentials: "same-origin", headers: { Accept: "*/*", "Content-Type": "application/octet-stream" } });
    if (res.status !== 200) return null;
    const blob = await res.blob();
    return blob.size ? URL.createObjectURL(blob) : null;
  } catch (e) { return null; }
}

/* The header's early reads (web template Header): it starts the shell's
   Web API reads while the page and its scripts download, in
   window.cmEarly by address. Each is used once, by the read it matches. */
function takeEarly(path) {
  const early = typeof window !== "undefined" && window.cmEarly;
  if (!early || !early[path]) return null;
  const res = early[path];
  delete early[path];
  return res.then(async r => { if (!r.ok) throw await readError(r); return r.json(); });
}

async function webApiAll(path) {
  const rows = [];
  let next = path;
  let guard = 0;
  while (next && guard++ < 200) {
    const early = guard === 1 ? takeEarly(next) : null;
    const page = early ? await early : await webApi("GET", next, undefined, { Prefer: "odata.maxpagesize=5000" });
    rows.push(...(page.value || []));
    next = page["@odata.nextLink"] || null;
  }
  return rows;
}

/* Accepts what Power Pages shows for a flow ("/_api/cloudflow/v1.0/trigger/<id>"),
   a full URL to the same, or just the id. */
function flowUrl(v) {
  const s = String(v || "").trim();
  if (!s) return "";
  if (/^[0-9a-f-]{36}$/i.test(s)) return "/_api/cloudflow/v1.0/trigger/" + s;
  return s;
}

/* A flow's own HTTP URL ("When an HTTP request is received", in Power
   Automate) rather than the site's /_api/cloudflow/ path. */
const isHttpFlow = url => /^https?:\/\//i.test(String(url || "")) && !/\/_api\/cloudflow\//i.test(String(url));

/* Call a flow. Either it starts with "When Power Pages calls a flow" and has
   one text input named `request`, and answers through "Return value(s) to
   Power Pages" with one text output named `result` holding JSON; or it starts
   with "When an HTTP request is received" at its own URL and answers with the
   same {"result": "<json>"} body. The HTTP call goes to another origin, so it
   carries no cookies and no site token. It is sent as application/json, as
   the trigger's schema (an object) requires; text/plain arrives as a string
   and the trigger refuses it ("Invalid type. Expected Object but got
   String."). The browser checks with the flow first (a CORS preflight),
   which Power Automate answers for any origin. */
async function callFlow(url, request) {
  if (!url) throw new ApiError("This action needs a cloud flow that has not been configured on the site.", 0);
  if (isHttpFlow(url)) {
    let res;
    try {
      res = await fetch(url, { method: "POST", mode: "cors", credentials: "omit", headers: { "Content-Type": "application/json" }, body: JSON.stringify(request) });
    } catch (e) {
      throw new ApiError("The flow could not be reached at its HTTP URL. Check that the flow is on and that the site setting holds its HTTP POST URL.", 0);
    }
    if (!res.ok) throw await readError(res);
    return parseFlowResult(await res.text());
  }
  const payload = { eventData: JSON.stringify({ request: JSON.stringify(request) }) };
  const send = async token => fetch(url, {
    method: "POST",
    credentials: "same-origin",
    headers: { "Content-Type": "application/json", Accept: "application/json", "__RequestVerificationToken": token },
    body: JSON.stringify(payload)
  });
  let res = await send(await antiForgeryToken());
  if (res.status === 403) res = await send(await antiForgeryToken(true));
  if (!res.ok) {
    const e = await readError(res);
    /* Power Pages could not run the flow it was given */
    if (res.status >= 500) e.message = e.message.replace(/[.\s]*$/, "") + ". Power Pages could not run the flow at " + url + "; check it is on and added to the site, or move it to its HTTP trigger.";
    throw e;
  }
  const text = await res.text();
  return parseFlowResult(text);
}

/* Flow responses arrive as {"result":"<json>"} - output names can come back
   in any case - or occasionally as the bare JSON. Unwrap either. */
function parseFlowResult(text) {
  let body = text;
  for (let i = 0; i < 3 && typeof body === "string"; i++) {
    try { body = JSON.parse(body); } catch (e) { break; }
  }
  if (body && typeof body === "object" && !Array.isArray(body)) {
    const key = Object.keys(body).find(k => k.toLowerCase() === "result");
    if (key) return parseFlowResult(body[key]);
  }
  if (body && typeof body === "object" && body.ok === false) {
    throw new ApiError(body.error || "The flow reported an error.", 500, text);
  }
  return body;
}

/* ================================================================
   the Portal Action basic form
   (from portal/src/data/actionform.js)
   ================================================================ */

/* Record a Portal Action through the CM Portal Action basic form.

   Who made a request is never sent by the browser. The row is created by a
   Power Pages basic form (Insert mode) whose "Associate current portal user
   on insert" setting writes Requested By (su_requestedby) on the server, from
   the session. Requested By is not on the form, so a value added to the
   request is ignored. docs/DATAVERSE-MIGRATION.md, section 8, sets the form
   up and has a test that tries to spoof it.

   The form lives on its own page (/cm-action/). It is loaded into a hidden
   frame on the same site, filled in by field ID, and submitted with the
   form's own button. On success the form redirects to /cm-action-done/ with
   the new row's ID in the query string, which is all this returns. */

const ACTION_FORM_PATH = "/cm-action/";
const GUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
/* how long to wait for fields the site adds with script after the page loads */
const READY_MS = 10000;
const SETUP ="Check the CM Portal Action form and its page (docs/DATAVERSE-MIGRATION.md, section 8).";

/* What the form says when it refuses: its validation summary or alert. */
function formMessage(doc) {
  const box = doc.querySelector("#ValidationSummaryEntityFormView, .validation-summary, .alert-danger, .alert-error");
  return box ? (box.textContent || "").replace(/\s+/g, " ").trim() : "";
}

/* The new row's ID from the page the form went to: the id parameter, with
   or without braces, or on the done page any parameter that is an ID. */
function recordId(loc) {
  const q = new URLSearchParams(loc.search || "");
  const clean = v => String(v || "").replace(/^\{|\}$/g, "");
  const named = clean(q.get("id"));
  if (GUID.test(named)) return named.toLowerCase();
  if (!/^\/cm-action-done\/?$/i.test(loc.pathname || "")) return "";
  for (const v of q.values()) if (GUID.test(clean(v))) return clean(v).toLowerCase();
  return "";
}

/* Why a submitted form gave no record ID, from where it ended up. */
function afterSubmit(doc, loc) {
  const msg = formMessage(doc);
  if (msg) return msg;
  const path = loc.pathname || "";
  const text = el => (el ? (el.textContent || "").replace(/\s+/g, " ").trim() : "").slice(0, 200);
  const note = text(doc.querySelector(".alert, .message, [role=alert], .text-danger, .error"));
  if (/^\/cm-action-done\/?$/i.test(path))
    return "The action was saved, but the form did not pass back its ID, so it was not processed. In Portal Management > Basic Forms > CM Portal Action, " +
      "On Success Settings, set Append Record ID To Query String to Yes and Record ID Query String Parameter Name to id. " + SETUP;
  if (/^\/cm-action\/?$/i.test(path))
    return "The action form did not save" + (note ? `: "${note}"` : ", or it stayed on its page instead of going to CM Action Done") +
      ". Check that the form's On Submit is Redirect to a webpage, CM Action Done, and that its table permissions give this person's web role Create and Append, " +
      "and Append To on the function, deadline, gap and flag. " + SETUP;
  return `The action form went to ${path || "another page"} instead of CM Action Done` + (note ? `: "${note}"` : "") + `. ${SETUP}`;
}

/* Why a field is missing, from what the frame got: another page (sign-in,
   access denied, not found), a page with no basic form (or a message in its
   place, such as a permissions notice), or a form without that column. */
function missingField(doc, id, path = "") {
  const text = el => (el ? (el.textContent || "").replace(/\s+/g, " ").trim() : "").slice(0, 200);
  const where = path && !/^\/cm-action\/?$/i.test(path) ? ` The frame was sent to ${path} instead of ${ACTION_FORM_PATH}.` : "";
  const title = text(doc.querySelector("title"));
  const fields = [...doc.querySelectorAll("input[id], select[id], textarea[id]")]
    .filter(el => el.type !== "hidden" && el.type !== "submit" && !/_name$/.test(el.id)).map(el => el.id);
  if (/^\/(signin|account\/login)/i.test(path))
    return "The CM Action page sent you to sign in, although you are signed in on this page. Power Pages does that when the page's permissions do not " +
      "include one of your web roles, or when your session cookie did not reach it. In Design Studio > Pages > CM Action > Permissions, check that " +
      "your web role is listed, then sync and clear the cache. " + SETUP;
  if (!doc.getElementById("InsertButton")) {
    const note = text(doc.querySelector(".alert, .message, #ValidationSummaryEntityFormView, .validation-summary"));
    return `The action form page shows no form to fill in${title ? ` (page "${title}")` : ""}.${where}` +
      (note ? ` It says: "${note}".` : " Check that the CM Portal Action basic form is on the CM Action page, the page uses the default page template, and the form's table permission gives your web role Create.") +
      " " + SETUP;
  }
  return `The action form has no field ${id}.` + (fields.length ? ` Its fields are: ${fields.slice(0, 12).join(", ")}.` : "") +
    ` Add ${id} to a section in the body of the CM Portal Action main form (a field in the form header is not shown on the site), then publish the form and clear the cache. ${SETUP}`;
}

/* Fill the form in place. `values`: { name, action, reason, lookups: [[column, table, id], ...] }.
   Throws when a field the form needs is missing, so a mis-built form fails
   with a message rather than saving half a request. */
function fillActionForm(doc, values, path = "") {
  const need = id => {
    const el = doc.getElementById(id);
    if (!el) throw new Error(missingField(doc, id, path));
    return el;
  };
  need("su_name").value = String(values.name || "").slice(0, 400);
  const action = need("su_action");
  action.value = String(values.action);
  if (action.value !== String(values.action)) throw new Error(`The action form does not offer action type ${values.action}. ${SETUP}`);
  need("su_reason").value = values.reason || "";
  for (const [column, table, id] of values.lookups || []) {
    if (!id) continue;
    need(column).value = id;
    need(column + "_entityname").value = table;
    const label = doc.getElementById(column + "_name");
    if (label) label.value = id;
  }
  return need("InsertButton");
}

function submitActionForm(values, { path = ACTION_FORM_PATH, timeoutMs = 30000 } = {}) {
  return new Promise((resolve, reject) => {
    const frame = document.createElement("iframe");
    frame.setAttribute("aria-hidden", "true");
    frame.tabIndex = -1;
    frame.title = "Portal action";
    frame.style.cssText = "position:absolute;left:-10000px;top:0;width:10px;height:10px;border:0;visibility:hidden";
    let submitted = false;
    let poll = null;
    const finish = (err, id) => {
      clearTimeout(timer);
      clearInterval(poll);
      frame.remove();
      if (err) reject(err); else resolve(id);
    };
    const timer = setTimeout(() => finish(new Error("The action form did not answer. Reload the page and try again.")), timeoutMs);

    frame.addEventListener("load", () => {
      let doc, loc;
      try { doc = frame.contentDocument; loc = frame.contentWindow.location; }
      catch (e) { return finish(new Error("The action form could not be opened. " + SETUP)); }
      if (!doc || !loc) return finish(new Error("The action form could not be opened. " + SETUP));

      if (submitted) {
        const id = recordId(loc);
        if (id) return finish(null, id);
        return finish(new Error(afterSubmit(doc, loc)));
      }
      /* the site may add the form's fields with script after the page loads
         (for example, with form fill assistance on): wait for them */
      let tries = 0;
      const ready = () => doc.getElementById("InsertButton") && doc.getElementById("su_name");
      const fill = () => {
        try { if (submitted || !frame.isConnected || frame.contentDocument !== doc) return; } catch (e) { return; }
        if (!ready() && ++tries < READY_MS / 200) return void setTimeout(fill, 200);
        try {
          const button = fillActionForm(doc, values, loc.pathname);
          submitted = true;
          button.click();
          /* a client-side validation failure does not navigate; report it */
          poll = setInterval(() => {
            try {
              const msg = frame.contentDocument === doc ? formMessage(doc) : "";
              if (msg) finish(new Error(msg));
            } catch (e) { /* navigating */ }
          }, 400);
        } catch (e) {
          finish(e);
        }
      };
      fill();
    });
    frame.src = path + (path.includes("?") ? "&" : "?") + "_=" + Date.now();
    document.body.appendChild(frame);
  });
}

/* ================================================================
   Accountability Structure saves
   (from portal/src/data/ownership.js)
   ================================================================ */

/* Saving a function's people (its Function Ownership rows) without losing
   any of them.

   An editor sends the whole chain it shows. The save writes only the
   difference, in three steps:

     1. create the rows for people newly added,
     2. change the sub-role of rows whose sub-role was changed,
     3. delete the rows the person removed in the editor.

   A row is deleted only when the editor showed it (its row ID was on
   screen) and it is no longer in the chain. Rows the page could not show,
   such as one pointing at an inactive or missing directory person or with
   a role the page does not know, are left alone, as is a second row for
   the same person and role.

   If a step fails, the steps already done are undone in reverse order
   (created rows deleted, sub-roles put back, deleted rows created again),
   and the error names the step and the person. */


const keyOf = (personId, role) => String(personId).toLowerCase() + "|" + role;
const subOf = (role, sub) => (role === ROLE_COUNSEL ? "" : sub || "Primary");

/* existing: the function's rows now, [{ id, personId, role, sub, name? }]
   rows:     the chain to save, [{ personId, name, role, sub }]
   shownIds: the row IDs the editor started from */
function ownershipPlan(existing, rows, shownIds) {
  const shown = new Set((shownIds || []).filter(id => id != null).map(String));
  const byKey = new Map();
  for (const e of existing) {
    const k = keyOf(e.personId, e.role);
    if (!byKey.has(k)) byKey.set(k, []);
    byKey.get(k).push(e);
  }
  const wanted = new Map();
  for (const r of rows) { const k = keyOf(r.personId, r.role); if (!wanted.has(k)) wanted.set(k, r); }

  const create = [], update = [], remove = [];
  for (const [k, r] of wanted) {
    const there = byKey.get(k);
    if (!there) { create.push(r); continue; }
    for (const e of there)
      if (shown.has(String(e.id)) && subOf(e.role, e.sub) !== subOf(r.role, r.sub))
        update.push({ ...r, id: e.id, oldSub: e.sub });
  }
  for (const e of existing)
    if (shown.has(String(e.id)) && !wanted.has(keyOf(e.personId, e.role))) remove.push(e);
  /* the roles whose people changed, for the function's own owner columns */
  const roles = [...new Set([...create, ...update, ...remove].map(x => x.role))];
  return { create, update, remove, roles };
}

const OWNERSHIP_STEPS = ["", "Step 1 of 3 (adding", "Step 2 of 3 (changing the sub-role of", "Step 3 of 3 (removing"];

/* io: { create(row) -> new row ID, update(row, sub), remove(row) } */
async function runOwnershipSave(plan, io) {
  const done = { created: [], updated: [], removed: [] };
  let step = 0, at = null;
  try {
    step = 1;
    for (const r of plan.create) { at = r; done.created.push({ ...r, id: await io.create(r) }); }
    step = 2;
    for (const r of plan.update) { at = r; await io.update(r, r.sub); done.updated.push(r); }
    step = 3;
    for (const x of plan.remove) { at = x; await io.remove(x); done.removed.push(x); }
    return done;
  } catch (e) {
    const who = x => (x.name || "a person") + " as " + x.role;
    const notUndone = [];
    for (const x of done.removed.reverse()) {
      try { await io.create(x); } catch (er) { notUndone.push("put back " + who(x)); }
    }
    for (const r of done.updated.reverse()) {
      try { await io.update(r, r.oldSub); } catch (er) { notUndone.push("put back the sub-role of " + who(r)); }
    }
    for (const r of done.created.reverse()) {
      try { if (r.id == null) throw new Error("no ID"); await io.remove(r); } catch (er) { notUndone.push("take out " + who(r)); }
    }
    const what = OWNERSHIP_STEPS[step] + " " + who(at) + ") failed: " + String(e.message || e).trim().replace(/[.\s]*$/, "") + ".";
    const undone = done.created.length + done.updated.length + done.removed.length;
    throw new Error("The people were not saved. " + what + (notUndone.length
      ? " These earlier changes could not be undone: " + notUndone.join("; ") + ". Reload the page to see what is saved."
      : undone ? " The changes made before it were undone." : ""));
  }
}

/* ================================================================
   sample records
   (from portal/src/data/adapters/sample-data.js)
   ================================================================ */

const SAMPLE_DATA = (function () {
/* Sample records from the Claude design prototype, unchanged.
   Used by the "sample" backend (preview.html and local development) so the
   page can be compared screen-for-screen against the original design.
   Day offsets are relative to the day the page is opened. */

const P = {
  agnew:{n:"Lois Agnew",t:"Vice Chancellor, Provost and Chief Academic Officer",u:"Academic Affairs",e:"lpagnew@syr.edu",ph:"315-443-2941",l:"500 Crouse Hinds Hall"},
  padgett:{n:"Brett Padgett",t:"Senior Vice President and Chief Financial Officer",u:"Business, Finance and Administrative Services",e:"bpadgett@syr.edu",ph:"315-443-2444",l:"640 Skytop Road"},
  whitaker:{n:"Andrea Whitaker",t:"Chief Human Resources Officer",u:"Human Resources",e:"awhitaker@syr.edu",ph:"315-443-4042",l:"640 Skytop Road"},
  delgado:{n:"Marcus Delgado",t:"Senior Vice President for Safety and Chief Campus Safety Officer",u:"Campus Safety and Emergency Management",e:"mdelgado@syr.edu",ph:"315-443-2224",l:"005 Sims Hall"},
  raman:{n:"Priya Raman",t:"Vice President for Research",u:"Office of Research",e:"praman@syr.edu",ph:"315-443-2807",l:"113 Bowne Hall"},
  okafor:{n:"Daniel Okafor",t:"Chief Information Officer",u:"Information Technology Services",e:"dokafor@syr.edu",ph:"315-443-2677",l:"206 Machinery Hall"},
  vasquez:{n:"Erin Vasquez",t:"Director of Athletics",u:"Athletics",e:"evasquez@syr.edu",ph:"315-443-2385",l:"Manley Field House"},
  brennan:{n:"Thomas Brennan",t:"Senior Vice President for Government and Community Relations",u:"Government and Community Relations",e:"tbrennan@syr.edu",ph:"315-443-3021",l:"400 Crouse Hinds Hall"},
  lindstrom:{n:"Grace Lindstrom",t:"Senior Vice President for Advancement and External Affairs",u:"Advancement",e:"glindstrom@syr.edu",ph:"315-443-1848",l:"640 Skytop Road"},
  caruso:{n:"Nina Caruso",t:"Senior Vice President for the Student Experience",u:"Student Experience",e:"ncaruso@syr.edu",ph:"315-443-4357",l:"306 Steele Hall"},
  chin:{n:"Robert Chin",t:"Vice President for Communications",u:"Communications",e:"rchin@syr.edu",ph:"315-443-3784",l:"820 Comstock Avenue"},
  ambrose:{n:"Helen Ambrose",t:"Senior Vice President and General Counsel",u:"Office of University Counsel",e:"hambrose@syr.edu",ph:"315-443-1104",l:"300 Crouse Hinds Hall"},

  campbell:{n:"Kelly Campbell",t:"University Registrar",u:"Registrar",e:"kmnieder@syr.edu",ph:"315-443-2422",l:"106 Steele Hall"},
  rupert:{n:"Katie Rupert",t:"Manager, Curriculum Compliance",u:"Academic Affairs",e:"kmrupert@syr.edu",ph:"315-443-9905",l:"500 Crouse Hinds Hall"},
  hollis:{n:"Marta Hollis",t:"Director of Benefits",u:"Human Resources",e:"mhollis@syr.edu",ph:"315-443-4013",l:"640 Skytop Road"},
  ferrell:{n:"Dwight Ferrell",t:"Director of Employee Relations",u:"Human Resources",e:"dferrell@syr.edu",ph:"315-443-4109",l:"640 Skytop Road"},
  sundberg:{n:"Anika Sundberg",t:"Associate Director, Payroll",u:"Payroll Services",e:"asundberg@syr.edu",ph:"315-443-4042",l:"640 Skytop Road"},
  novak:{n:"Peter Novak",t:"Director of Environmental Health and Safety",u:"EHSS",e:"pnovak@syr.edu",ph:"315-443-4132",l:"027 Skytop Office Building"},
  ruiz:{n:"Camila Ruiz",t:"Clery Act Compliance Coordinator",u:"Campus Safety",e:"cruiz@syr.edu",ph:"315-443-2224",l:"005 Sims Hall"},
  bhatt:{n:"Rohan Bhatt",t:"Director of Sponsored Programs",u:"Office of Research",e:"rbhatt@syr.edu",ph:"315-443-2807",l:"113 Bowne Hall"},
  olsen:{n:"Ingrid Olsen",t:"Director, Research Integrity and Protections",u:"Office of Research",e:"iolsen@syr.edu",ph:"315-443-3013",l:"214 Lyman Hall"},
  duval:{n:"Marc Duval",t:"University Controller",u:"Comptroller's Office",e:"mduval@syr.edu",ph:"315-443-2444",l:"640 Skytop Road"},
  greaves:{n:"Tonya Greaves",t:"Director of Financial Aid",u:"Financial Aid and Scholarship Programs",e:"tgreaves@syr.edu",ph:"315-443-1513",l:"200 Bowne Hall"},
  iyer:{n:"Sanjay Iyer",t:"Chief Information Security Officer",u:"Information Technology Services",e:"siyer@syr.edu",ph:"315-443-2677",l:"206 Machinery Hall"},
  monroe:{n:"Alicia Monroe",t:"University Privacy Officer",u:"Office of University Counsel",e:"amonroe@syr.edu",ph:"315-443-1104",l:"300 Crouse Hinds Hall"},
  kowalski:{n:"Jenna Kowalski",t:"Associate AD for Compliance",u:"Athletics",e:"jkowalski@syr.edu",ph:"315-443-2385",l:"Manley Field House"},
  osei:{n:"Kwame Osei",t:"Director of Community Engagement",u:"Government and Community Relations",e:"kosei@syr.edu",ph:"315-443-3021",l:"400 Crouse Hinds Hall"},
  freeman:{n:"Dana Freeman",t:"Director of Student Conduct",u:"Student Experience",e:"dfreeman@syr.edu",ph:"315-443-3728",l:"804 University Avenue"},
  petrov:{n:"Yelena Petrov",t:"Director of Advancement Services",u:"Advancement",e:"ypetrov@syr.edu",ph:"315-443-1848",l:"640 Skytop Road"},
  lang:{n:"Owen Lang",t:"Director of Digital Communications",u:"Communications",e:"olang@syr.edu",ph:"315-443-3784",l:"820 Comstock Avenue"},
  achebe:{n:"Ruth Achebe",t:"Director, Center for International Services",u:"International Services",e:"rachebe@syr.edu",ph:"315-443-2457",l:"310 Walnut Place"},
  tanaka:{n:"Hiro Tanaka",t:"Director of Study Abroad Operations",u:"Syracuse Abroad",e:"htanaka@syr.edu",ph:"315-443-3471",l:"106 Walnut Place"},
  boyle:{n:"Sean Boyle",t:"Director of Risk Management and Insurance",u:"Risk Management",e:"sboyle@syr.edu",ph:"315-443-4011",l:"640 Skytop Road"},
  ellsworth:{n:"Gina Ellsworth",t:"Director of Title IX Compliance",u:"Equal Opportunity and Title IX",e:"gellsworth@syr.edu",ph:"315-443-0211",l:"005 Steele Hall"},
  march:{n:"Leo March",t:"Manager, Facilities Compliance",u:"Campus Planning, Design and Construction",e:"lmarch@syr.edu",ph:"315-443-1234",l:"621 Skytop Road"}
};

const TOPICS = [
  {name:"Human Resources",count:105},{name:"Academic and Faculty Affairs",count:73},
  {name:"Safety and Security",count:44},{name:"Finance, CFO Office",count:42},
  {name:"Research",count:34},{name:"Government and Community Relations",count:29},
  {name:"IT and Cyber Security",count:19},{name:"Athletics",count:17},
  {name:"Privacy",count:15},{name:"Student Experience",count:13},
  {name:"Advancement",count:6},{name:"Communications",count:5},{name:"Off Campus Activities",count:2}
];

const F = [
["CF-1041","Academic and Faculty Affairs","Academic Programs","Clock-to-Credit Hour Conversion","Higher Education Act","34 CFR § 668.8, Eligible program","https://www.ecfr.gov/current/title-34/section-668.8","agnew","campbell","rupert","For programs measured in clock hours and converted to credit hours for Title IV purposes, the institution must apply the federal conversion formula and document that the program meets minimum length and eligibility requirements.","Conversion ratios must be documented and certified. State licensing approval required where applicable.","At program creation or modification. Recertified during PPA renewal.","Credit Hours Policy","https://policies.syr.edu","Medium"],
["CF-1042","Academic and Faculty Affairs","Student Records","FERPA Annual Notification","Family Educational Rights and Privacy Act","34 CFR § 99.7","https://www.ecfr.gov/current/title-34/section-99.7","agnew","campbell","monroe","Institutions must annually notify students of their rights under FERPA, including the right to inspect records, request amendment, and file a complaint with the Department of Education.","Annual notice published to all enrolled students; directory information categories disclosed.","Annually, published before the start of the fall term.","Student Records Policy","https://policies.syr.edu","High"],
["CF-1043","Academic and Faculty Affairs","Accreditation","Middle States Periodic Review Report","MSCHE Standards for Accreditation","MSCHE Standard VII","https://www.msche.org","agnew","campbell","rupert","The university must submit periodic self-study and review documentation demonstrating continued compliance with the Commission's standards and requirements of affiliation.","Periodic Review Report submitted to MSCHE with supporting evidence inventory.","Every 8 years, with a mid-point peer review at year 4.","Accreditation Overview","https://policies.syr.edu","Critical"],
["CF-1044","Academic and Faculty Affairs","Faculty Affairs","Faculty Credentialing Documentation","MSCHE Standards for Accreditation","MSCHE Standard III.2","https://www.msche.org","agnew","campbell","rupert","Official transcripts and credential verification must be on file for all instructors of record prior to the start of instruction.","Credential file audit reported to the Provost each term.","Each term, before the start of instruction.","Faculty Manual","https://policies.syr.edu","Medium"],
["CF-1045","Academic and Faculty Affairs","Distance Education","State Authorization for Distance Education","Higher Education Act","34 CFR § 600.9(c)","https://www.ecfr.gov/current/title-34/section-600.9","agnew","campbell","rupert","The institution must be authorized, or exempt from authorization, in every state where it enrolls distance-education students, and must disclose that status to students.","SARA annual renewal and enrollment reporting by state.","Annually, SARA renewal each spring.","Distance Education Authorization","https://policies.syr.edu","High"],
["CF-2010","Human Resources","Benefits","ACA Employer Reporting (Forms 1094-C / 1095-C)","Affordable Care Act","26 U.S.C. § 6056","https://www.irs.gov/affordable-care-act","whitaker","hollis","sundberg","Applicable large employers must report health coverage offered to full-time employees to the IRS and furnish statements to employees.","Forms 1095-C furnished to employees; 1094-C transmittal filed with the IRS.","Employee statements by March 2; IRS e-filing by March 31.","Benefits Administration","https://policies.syr.edu","High"],
["CF-2011","Human Resources","Benefits","ERISA Form 5500 Filing","Employee Retirement Income Security Act","29 U.S.C. § 1023","https://www.dol.gov/agencies/ebsa","whitaker","hollis","hollis","Annual report of employee benefit plan financial condition, investments, and operations must be filed for each covered plan.","Form 5500 with schedules and independent auditor's report filed via EFAST2.","Last day of the 7th month after plan year end; extension to October 15.","Retirement Plan Governance","https://policies.syr.edu","High"],
["CF-2012","Human Resources","Employment Eligibility","Form I-9 Employment Verification","Immigration Reform and Control Act","8 CFR § 274a.2","https://www.uscis.gov/i-9","whitaker","ferrell","ferrell","Employers must verify the identity and employment authorization of every new hire and retain the completed Form I-9 for the required period.","Internal I-9 audit sample reported to HR leadership annually.","Section 1 by first day of work; Section 2 within 3 business days.","Hiring Procedures","https://policies.syr.edu","Critical"],
["CF-2013","Human Resources","Wage and Hour","FLSA Exemption Classification Review","Fair Labor Standards Act","29 CFR Part 541","https://www.dol.gov/agencies/whd/flsa","whitaker","ferrell","sundberg","Positions must be reviewed against the duties and salary-basis tests to confirm exempt or non-exempt classification, and reclassified when thresholds change.","Classification review summary to HR leadership and the CFO.","Annually, and upon any change to the federal salary threshold.","Compensation Policy","https://policies.syr.edu","High"],
["CF-2014","Human Resources","Leave Administration","FMLA Eligibility and Designation Notices","Family and Medical Leave Act","29 CFR § 825.300","https://www.dol.gov/agencies/whd/fmla","whitaker","hollis","hollis","Employers must provide eligibility, rights and responsibilities, and designation notices within five business days of a leave request or knowledge of a qualifying reason.","Leave tracking log retained 3 years; no external filing.","Within 5 business days of each qualifying leave event.","Leave of Absence Policy","https://policies.syr.edu","Medium"],
["CF-2015","Human Resources","Affirmative Action","EEO-1 Component 1 Data Filing","Title VII / Executive Order 11246","29 CFR Part 1602","https://www.eeoc.gov/employers/eeo-1-data-collection","whitaker","ferrell","ferrell","Employers with 100 or more employees must submit demographic workforce data by job category, race, ethnicity, and sex.","EEO-1 Component 1 report filed through the EEOC collection portal.","Annually, filing window typically opens in the spring.","Equal Opportunity Statement","https://policies.syr.edu","Medium"],
["CF-2016","Human Resources","Workplace Safety","OSHA Form 300A Posting","Occupational Safety and Health Act","29 CFR § 1904.32","https://www.osha.gov/recordkeeping","whitaker","novak","novak","The annual summary of work-related injuries and illnesses must be certified by a company executive and posted in a conspicuous location.","Form 300A posted February 1 through April 30 and retained 5 years.","Post by February 1 each year.","Workplace Safety Program","https://policies.syr.edu","Medium"],
["CF-3020","Safety and Security","Campus Crime Reporting","Clery Act Annual Security Report","Jeanne Clery Act","20 U.S.C. § 1092(f)","https://www.ed.gov/campus-safety","delgado","ruiz","ruiz","The institution must publish an annual security report containing three years of crime statistics, security policy statements, and required disclosures, and distribute it to all students and employees.","ASR published and crime statistics submitted to the Department of Education.","Annually by October 1.","Clery Compliance","https://policies.syr.edu","Critical"],
["CF-3021","Safety and Security","Emergency Management","Emergency Response and Evacuation Testing","Jeanne Clery Act","34 CFR § 668.46(g)","https://www.ecfr.gov/current/title-34/section-668.46","delgado","ruiz","ruiz","The institution must test emergency response and evacuation procedures at least annually and publicize its procedures in conjunction with at least one test per year.","Test date, description, and whether announced or unannounced documented in the ASR.","At least annually; documented each test.","Emergency Management Plan","https://policies.syr.edu","High"],
["CF-3022","Safety and Security","Environmental Health","Hazardous Waste Generator Reporting","Resource Conservation and Recovery Act","40 CFR Part 262","https://www.epa.gov/hw","delgado","novak","novak","Large quantity generators must characterize, label, store, and manifest hazardous waste and file a biennial report of waste generated and managed.","Biennial Report filed with NYSDEC; manifests retained 3 years.","Biennial report due March 1 of even-numbered years.","Hazardous Materials Handling","https://policies.syr.edu","High"],
["CF-3023","Safety and Security","Fire Safety","Annual Fire Safety Report for On-Campus Housing","Higher Education Opportunity Act","34 CFR § 668.49","https://www.ecfr.gov/current/title-34/section-668.49","delgado","march","march","Institutions with on-campus student housing must publish an annual fire safety report including fire statistics, systems in each facility, and evacuation procedures.","Fire statistics submitted with the ASR; fire log maintained and open to inspection.","Annually by October 1, published with the ASR.","Fire Safety Program","https://policies.syr.edu","High"],
["CF-4030","Finance, CFO Office","Tax","IRS Form 990 Return of Organization Exempt from Income Tax","Internal Revenue Code","26 U.S.C. § 6033","https://www.irs.gov/forms-pubs/about-form-990","padgett","duval","duval","Tax-exempt organizations must file an annual information return reporting finances, governance, compensation, and program activities.","Form 990 and Schedules filed with the IRS and made publicly available.","15th day of the 5th month after fiscal year end; extensions available.","Tax Compliance","https://policies.syr.edu","Critical"],
["CF-4031","Finance, CFO Office","Financial Reporting","Uniform Guidance Single Audit","OMB Uniform Guidance","2 CFR § 200.512","https://www.ecfr.gov/current/title-2/part-200","padgett","duval","duval","Entities expending $1,000,000 or more in federal awards in a fiscal year must have a single or program-specific audit and submit the reporting package to the Federal Audit Clearinghouse.","Data Collection Form and reporting package submitted to the FAC.","Within 9 months of fiscal year end (March 31 for a June 30 year end).","Sponsored Accounting","https://policies.syr.edu","Critical"],
["CF-4032","Finance, CFO Office","Student Financial Services","Title IV Return of Funds (R2T4)","Higher Education Act","34 CFR § 668.22","https://www.ecfr.gov/current/title-34/section-668.22","padgett","greaves","greaves","When a recipient of Title IV aid withdraws, the institution must calculate the amount of unearned aid and return it to the appropriate program within the required window.","R2T4 calculations retained; returns reported through COD.","Funds returned within 45 days of the date of determination.","Financial Aid Policies","https://policies.syr.edu","High"],
["CF-4033","Finance, CFO Office","Financial Responsibility","Composite Score and Financial Statement Submission","Higher Education Act","34 CFR § 668.23","https://www.ecfr.gov/current/title-34/section-668.23","padgett","duval","duval","Institutions must annually submit audited financial statements and a compliance audit used to calculate the financial responsibility composite score.","Audited financials and compliance audit submitted through eZ-Audit.","Within 6 months of fiscal year end (December 31 for a June 30 year end).","Financial Statements","https://policies.syr.edu","High"],
["CF-4034","Finance, CFO Office","Procurement","Federal Procurement Standards for Sponsored Purchases","OMB Uniform Guidance","2 CFR §§ 200.317–200.327","https://www.ecfr.gov/current/title-2/part-200","padgett","duval","boyle","Purchases charged to federal awards must follow documented procurement methods, competition requirements, and cost or price analysis thresholds.","Procurement files retained for audit; sole-source justifications documented.","Continuous; reviewed at each purchase above the micro-purchase threshold.","Purchasing Policy","https://policies.syr.edu","Medium"],
["CF-5040","Research","Human Subjects","IRB Review and Continuing Review","Common Rule","45 CFR § 46.109","https://www.hhs.gov/ohrp","raman","olsen","olsen","Research involving human subjects must receive IRB approval before initiation and be reviewed at intervals appropriate to the degree of risk.","Approval and continuing-review determinations recorded in the IRB system of record.","Before initiation; continuing review at least annually where required.","Human Research Protections","https://policies.syr.edu","Critical"],
["CF-5041","Research","Research Integrity","Financial Conflict of Interest Disclosure (PHS)","PHS FCOI Regulation","42 CFR Part 50 Subpart F","https://grants.nih.gov/grants/policy/coi","raman","bhatt","olsen","Investigators on PHS-funded research must disclose significant financial interests, and the institution must review, manage, and report identified conflicts.","FCOI reports submitted to the PHS awarding component before expenditure of funds.","At time of application, annually thereafter, and within 30 days of a new interest.","Conflict of Interest Policy","https://policies.syr.edu","High"],
["CF-5042","Research","Export Control","Export Controlled Research Screening","Export Administration Regulations","15 CFR Parts 730–774","https://www.bis.doc.gov","raman","bhatt","bhatt","Research involving controlled technology, foreign nationals, or restricted destinations must be screened and, where required, licensed before access is granted.","Restricted party screening records and technology control plans retained.","Continuous; screening at project setup and personnel change.","Export Control Program","https://policies.syr.edu","Critical"],
["CF-5043","Research","Animal Care","IACUC Protocol Review and Facility Inspection","Animal Welfare Act","9 CFR § 2.31","https://www.aphis.usda.gov/animal-welfare","raman","olsen","olsen","The IACUC must review and approve activities involving animals and inspect animal facilities and study areas at least once every six months.","Semiannual report to the Institutional Official; annual report filed with USDA APHIS.","Semiannual inspections; USDA annual report due December 1.","Animal Care and Use","https://policies.syr.edu","High"],
["CF-6050","Government and Community Relations","Lobbying","Federal Lobbying Disclosure Reports","Lobbying Disclosure Act","2 U.S.C. § 1604","https://lda.congress.gov","brennan","osei","osei","Registrants must file quarterly reports of lobbying activities, issues, and expenses, and semiannual contribution reports.","LD-2 quarterly reports and LD-203 semiannual reports filed with Congress.","Quarterly: Jan 20, Apr 20, Jul 20, Oct 20. LD-203: Jan 30 and Jul 30.","Government Relations","https://policies.syr.edu","High"],
["CF-6051","Government and Community Relations","State Reporting","NYS Charities Bureau Annual Filing (CHAR500)","NY Executive Law Article 7-A","N.Y. Exec. Law § 172-b","https://www.charitiesnys.com","brennan","duval","petrov","Charitable organizations registered in New York must file an annual financial report with the Attorney General's Charities Bureau.","CHAR500 with audited financial statements filed online.","4.5 months after fiscal year end; extensions available.","Charitable Registration","https://policies.syr.edu","Medium"],
["CF-6052","Government and Community Relations","Immigration","SEVIS Reporting for F and J Visa Holders","Immigration and Nationality Act","8 CFR § 214.3(g)","https://www.ice.gov/sevis","brennan","achebe","achebe","Designated school officials must report student status events, address changes, and program information in SEVIS within the required timeframes.","Event reporting in SEVIS; recertification petition every two years.","Within 21 days of a reportable event; recertification every 2 years.","International Student Services","https://policies.syr.edu","High"],
["CF-7060","IT and Cyber Security","Data Security","GLBA Safeguards Rule Information Security Program","Gramm-Leach-Bliley Act","16 CFR Part 314","https://www.ftc.gov/business-guidance/privacy-security","okafor","iyer","iyer","The institution must maintain a written information security program with a qualified individual, risk assessments, access controls, encryption, and vendor oversight.","Annual written report to the Board or governing body by the qualified individual.","Annual program report; risk assessment refreshed annually.","Information Security Policy","https://policies.syr.edu","Critical"],
["CF-7061","IT and Cyber Security","Data Security","NY SHIELD Act Breach Notification Readiness","NY General Business Law","N.Y. Gen. Bus. Law § 899-aa","https://ag.ny.gov/internet/data-breach","okafor","iyer","monroe","The institution must maintain reasonable safeguards for private information of New York residents and notify affected individuals and regulators in the event of a breach.","Notification to affected residents, NY AG, DOS, and State Police when triggered.","Notification without unreasonable delay upon determination of a breach.","Data Breach Response Plan","https://policies.syr.edu","Critical"],
["CF-7062","IT and Cyber Security","Accessibility","Digital Accessibility Conformance (WCAG 2.1 AA)","Americans with Disabilities Act","28 CFR § 35.200","https://www.ada.gov/resources/web-guidance","okafor","lang","lang","Web content and mobile apps used by the public must conform to WCAG 2.1 Level AA, with documented remediation for non-conforming content.","Accessibility audit results and remediation plan reported to ITS leadership.","Continuous; full audit cycle annually.","Digital Accessibility Policy","https://policies.syr.edu","High"],
["CF-8070","Athletics","NCAA Compliance","NCAA Academic Progress Rate Reporting","NCAA Division I Manual","NCAA Bylaw 14.8","https://www.ncaa.org","vasquez","kowalski","kowalski","Institutions must submit term-by-term academic eligibility and retention data for all student-athletes on athletically related aid.","APR data submitted through the NCAA Academic Portal.","Annually, submission window in the spring.","Athletics Compliance","https://policies.syr.edu","High"],
["CF-8071","Athletics","Gender Equity","Equity in Athletics Disclosure Act Report","Equity in Athletics Disclosure Act","20 U.S.C. § 1092(g)","https://ope.ed.gov/athletics","vasquez","kowalski","kowalski","Co-educational institutions with intercollegiate athletics must annually report participation, staffing, revenues, and expenses by team and sex.","EADA survey submitted through the Department of Education portal.","Annually by October 15.","Athletics Reporting","https://policies.syr.edu","Medium"],
["CF-9080","Privacy","Health Information","HIPAA Security Rule Risk Analysis","Health Insurance Portability and Accountability Act","45 CFR § 164.308(a)(1)","https://www.hhs.gov/hipaa","ambrose","monroe","monroe","Covered components must conduct an accurate and thorough assessment of risks to electronic protected health information and implement measures to reduce risk.","Risk analysis and risk management plan documented and retained 6 years.","Annually and upon significant environmental or operational change.","HIPAA Program","https://policies.syr.edu","Critical"],
["CF-9081","Privacy","Consumer Privacy","Website Privacy Notice and Consent Management","NY General Business Law","N.Y. Gen. Bus. Law § 899-bb","https://ag.ny.gov","ambrose","monroe","lang","Public-facing digital properties must publish an accurate privacy notice and honor consent and opt-out preferences for tracking technologies.","Annual notice review documented by the Privacy Officer.","Reviewed annually and upon material change to data practices.","Privacy Notice","https://policies.syr.edu","Medium"],
["CF-9082","Privacy","Records Management","Records Retention Schedule Adherence","Institutional policy / multiple statutes","SU Records Management Policy","https://policies.syr.edu","ambrose","monroe","monroe","University records must be retained and disposed of in accordance with the approved retention schedule and applicable legal-hold obligations.","Annual attestation from records liaisons in each unit.","Annual attestation each fiscal year.","Records Management","https://policies.syr.edu","Low"],
["CF-9090","Student Experience","Civil Rights","Title IX Grievance Procedures and Training","Title IX of the Education Amendments","34 CFR Part 106","https://www.ed.gov/laws-and-policy/civil-rights-laws/title-ix","caruso","ellsworth","ellsworth","The institution must publish grievance procedures, designate a Title IX Coordinator, and train all Title IX personnel on the required topics.","Training materials posted publicly; coordinator contact published.","Training annually; materials posted continuously.","Title IX Policy","https://policies.syr.edu","Critical"],
["CF-9091","Student Experience","Health and Wellness","Drug-Free Schools and Communities Act Biennial Review","Drug-Free Schools and Communities Act","34 CFR Part 86","https://www.ecfr.gov/current/title-34/part-86","caruso","freeman","freeman","Institutions must annually distribute standards of conduct and health-risk information and conduct a biennial review of program effectiveness and sanction consistency.","Biennial review report retained and available to the Department on request.","Annual distribution; biennial review by December 31 of even years.","Alcohol and Other Drug Policy","https://policies.syr.edu","High"],
["CF-9100","Advancement","Gift Administration","Charitable Contribution Substantiation","Internal Revenue Code","26 U.S.C. § 170(f)(8)","https://www.irs.gov/charities-non-profits","lindstrom","petrov","petrov","Contemporaneous written acknowledgment must be provided for contributions of $250 or more, including a statement of goods or services provided.","Acknowledgment letters issued and retained; Form 8282 filed on disposition of gifted property.","Acknowledgment before the donor files their return; Form 8282 within 125 days.","Gift Acceptance Policy","https://policies.syr.edu","Medium"],
["CF-9110","Communications","Marketing","Truth in Advertising for Educational Programs","Federal Trade Commission Act","15 U.S.C. § 45","https://www.ftc.gov","chin","lang","lang","Recruitment and marketing materials must be truthful, substantiated, and free of misrepresentation regarding cost, outcomes, accreditation, or employment.","Substantiation files retained for outcome and placement claims.","Continuous; review at each campaign launch.","Marketing Standards","https://policies.syr.edu","Medium"],
["CF-9120","Off Campus Activities","Study Abroad","Clery Geography for Non-Campus Study Abroad Locations","Jeanne Clery Act","34 CFR § 668.46(a)","https://www.ecfr.gov/current/title-34/section-668.46","caruso","tanaka","ruiz","Crime statistics must be collected for non-campus locations controlled by the institution for educational purposes, including short-term and semester study abroad sites.","Statistics from local law enforcement incorporated into the ASR.","Annually, in advance of the October 1 ASR publication.","Study Abroad Health and Safety","https://policies.syr.edu","Medium"],
["CF-9121","Off Campus Activities","Minors on Campus","Protection of Minors Program Registration","NY Social Services Law","N.Y. Soc. Serv. Law § 413","https://ocfs.ny.gov","caruso","boyle","freeman","Programs serving participants under 18 must register, complete background checks, and ensure staff are trained as mandated reporters.","Program registration and background-check completion tracked centrally.","Registration at least 30 days before each program start.","Minors on Campus Policy","https://policies.syr.edu","High"]
];

const DL = [
["CF-3020","Publish Annual Security Report",59,"Annual",false],
["CF-3023","Publish Annual Fire Safety Report",59,"Annual",false],
["CF-4031","Submit Single Audit reporting package to FAC",-12,"Annual",false],
["CF-6050","LD-2 Q3 lobbying disclosure",78,"Quarterly",false],
["CF-6050","LD-203 semiannual contribution report",-4,"Semiannual",false],
["CF-4030","File IRS Form 990 (extended)",103,"Annual",false],
["CF-5043","USDA APHIS annual animal report",120,"Annual",false],
["CF-5043","Semiannual facility inspection",21,"Semiannual",false],
["CF-2011","Form 5500 filing (extended)",73,"Annual",false],
["CF-8071","EADA survey submission",73,"Annual",false],
["CF-1042","FERPA annual notification to students",25,"Annual",false],
["CF-1045","SARA institutional renewal",216,"Annual",false],
["CF-7060","GLBA annual report to the Board",145,"Annual",false],
["CF-9080","HIPAA security risk analysis refresh",-27,"Annual",false],
["CF-9091","DFSCA biennial review report",150,"Biennial",false],
["CF-2013","FLSA exemption classification review",41,"Annual",false],
["CF-9090","Title IX personnel training cycle",13,"Annual",false],
["CF-2012","I-9 internal audit sample",-40,"Annual",false],
["CF-3022","RCRA biennial hazardous waste report",211,"Biennial",false],
["CF-8070","NCAA APR data submission",-96,"Annual",true],
["CF-2010","Furnish Forms 1095-C to employees",-154,"Annual",true],
["CF-4033","eZ-Audit financial statement submission",150,"Annual",false],
["CF-9121","Summer minors program registrations",-63,"Annual",true],
["CF-6052","SEVIS recertification petition",34,"Biennial",false],
["CF-5041","Annual FCOI disclosure campaign",6,"Annual",false],
["CF-9082","Records retention attestation cycle",95,"Annual",false],
["CF-3021","Emergency evacuation drill (fall)",47,"Annual",false],
["CF-9120","Collect study abroad crime statistics",31,"Annual",false]
];

const GP = [
["CF-2012","I-9 Section 2 completed after the 3-day window for 14 summer hires","High",-52,"Open","Sampling found 14 of 210 records completed late. Remediation training scheduled for hiring managers.","","Q1","FY27","Human Resources","Assessment"],
["CF-7060","Vendor risk assessments missing for 9 systems handling covered data","Critical",-73,"Open","Third-party oversight required by the Safeguards Rule is not evidenced for nine SaaS vendors.","","Q3","FY27","Information Technology Services","Assessment"],
["CF-9080","HIPAA risk analysis is 14 months old","High",-27,"Open","Prior analysis predates the migration of the student health record system.","","Q4","2027","Health Services","Assessment"],
["CF-1045","Two states lack current distance-education authorization","High",-101,"Open","Enrollments recorded in two non-SARA jurisdictions without documented exemption.",""],
["CF-3022","Satellite accumulation area labeling inconsistent in three labs","Medium",-19,"Open","Identified during EHSS walkthrough; corrective labeling issued.","","Q2","27","Environmental Health and Safety","Manual"],
["CF-7062","41 legacy PDFs on public sites fail WCAG 2.1 AA","Medium",-140,"Open","Remediation queue established; 118 of 159 documents remediated to date.","","Q4","FY26","Digital Accessibility","Assessment"],
["CF-6052","SEVIS address updates exceeded 21 days for 6 students","Medium",-33,"Open","Process gap between housing assignment feed and SEVIS batch job.",""],
["CF-2013","Classification review not completed for 3 position families","Medium",-66,"Open","Research staff, athletics operations, and facilities trades pending.",""],
["CF-9121","Background checks missing for 4 volunteer coaches","High",-11,"Open","Program paused pending completion.",""],
["CF-4034","Sole-source justifications absent from 5 sponsored purchases","Medium",-88,"Open","Files reconstructed for 3; 2 remain outstanding.",""],
["CF-5042","Technology control plan not on file for one restricted project","Critical",-6,"Open","Project access suspended pending plan approval.",""],
["CF-1044","Official transcripts missing for 7 adjunct instructors","Low",-45,"Open","Requests issued to institutions of record.",""],
["CF-9082","Two units did not submit records retention attestations","Low",-120,"Open","Reminders escalated to unit leadership.",""],
["CF-3021","Fall evacuation drill not publicized in advance","Low",-8,"Open","Documentation of publicity requirement was not retained.",""],
["CF-2010","1095-C corrections needed for 6 employees","Medium",-190,"Closed","Coverage months misstated for six mid-year hires.","Corrected returns filed; payroll feed logic updated to prevent recurrence.","Q3","FY26","Payroll","Assessment"],
["CF-8070","APR data mismatch for two rosters","Medium",-215,"Closed","Squad list did not reconcile with aid records.","Reconciliation completed before submission window closed."],
["CF-4032","R2T4 calculations exceeded 45 days for 3 withdrawals","High",-240,"Closed","Delayed date-of-determination entry.","Withdrawal workflow automated; returns now average 19 days."]
];

const FLAGS = [
  {functionId:"CF-4033",reason:"Composite score methodology changed; confirm which fiscal year the submission covers.",by:"Marc Duval",at:-4},
  {functionId:"CF-9090",reason:"Grievance procedure language needs review against the current federal rule before the training cycle.",by:"Gina Ellsworth",at:-9}
];

const EXEC_KEYS = ["agnew","padgett","whitaker","delgado","raman","okafor","vasquez","brennan","lindstrom","caruso","chin","ambrose"];

const COUNSEL = {
  "Research":{n:"Miriam Adler",t:"Associate General Counsel, Research and Technology",u:"Office of University Counsel",e:"madler@syr.edu",ph:"315-443-1108",l:"300 Crouse Hinds Hall"},
  "Privacy":{n:"Alicia Monroe",t:"University Privacy Officer and Counsel",u:"Office of University Counsel",e:"amonroe@syr.edu",ph:"315-443-1104",l:"300 Crouse Hinds Hall"},
  "IT and Cyber Security":{n:"Alicia Monroe",t:"University Privacy Officer and Counsel",u:"Office of University Counsel",e:"amonroe@syr.edu",ph:"315-443-1104",l:"300 Crouse Hinds Hall"},
  "Human Resources":{n:"Daniel Reyes",t:"Associate General Counsel, Employment and Labor",u:"Office of University Counsel",e:"dreyes@syr.edu",ph:"315-443-1112",l:"300 Crouse Hinds Hall"},
  "Academic and Faculty Affairs":{n:"Daniel Reyes",t:"Associate General Counsel, Employment and Labor",u:"Office of University Counsel",e:"dreyes@syr.edu",ph:"315-443-1112",l:"300 Crouse Hinds Hall"},
  "Athletics":{n:"Grace Whitfield",t:"Deputy General Counsel, Athletics and Title IX",u:"Office of University Counsel",e:"gwhitfield@syr.edu",ph:"315-443-1117",l:"300 Crouse Hinds Hall"},
  "Student Experience":{n:"Grace Whitfield",t:"Deputy General Counsel, Athletics and Title IX",u:"Office of University Counsel",e:"gwhitfield@syr.edu",ph:"315-443-1117",l:"300 Crouse Hinds Hall"},
  "Safety and Security":{n:"Grace Whitfield",t:"Deputy General Counsel, Athletics and Title IX",u:"Office of University Counsel",e:"gwhitfield@syr.edu",ph:"315-443-1117",l:"300 Crouse Hinds Hall"},
  "Finance, CFO Office":{n:"Peter Lund",t:"Associate General Counsel, Finance and Tax",u:"Office of University Counsel",e:"plund@syr.edu",ph:"315-443-1121",l:"300 Crouse Hinds Hall"},
  "Advancement":{n:"Peter Lund",t:"Associate General Counsel, Finance and Tax",u:"Office of University Counsel",e:"plund@syr.edu",ph:"315-443-1121",l:"300 Crouse Hinds Hall"}
};

const AD_DIRECTORY = [
  {n:"Priya Raghavan",t:"Director of Export Control",u:"Office of Research",e:"praghavan@syr.edu",ph:"315-443-2807",l:"113 Bowne Hall",netid:"praghav"},
  {n:"Owen Castellano",t:"Associate Director, Environmental Health and Safety",u:"Campus Safety and Emergency Services",e:"ocastellano@syr.edu",ph:"315-443-4132",l:"027 Physical Plant",netid:"ocastel"},
  {n:"Rachel Kim",t:"Assistant Controller",u:"Comptroller's Office",e:"rkim@syr.edu",ph:"315-443-2497",l:"640 Skytop Road",netid:"rkim03"},
  {n:"Devon Mbeki",t:"Title IX Investigator",u:"Equal Opportunity, Inclusion and Resolution Services",e:"dmbeki@syr.edu",ph:"315-443-4018",l:"005 Steele Hall",netid:"dmbeki"},
  {n:"Hannah Sorensen",t:"Manager of Clinical Research Compliance",u:"Office of Research",e:"hsorensen@syr.edu",ph:"315-443-2811",l:"113 Bowne Hall",netid:"hsorens"},
  {n:"Marcus Bell",t:"Director of Emergency Management",u:"Campus Safety and Emergency Services",e:"mbell@syr.edu",ph:"315-443-4299",l:"005 Sims Hall",netid:"mbell07"},
  {n:"Elena Duarte",t:"Senior Immigration Specialist",u:"Center for International Services",e:"eduarte@syr.edu",ph:"315-443-2457",l:"310 Walnut Place",netid:"eduarte"},
  {n:"Simon Whitlock",t:"Manager of Athletics Eligibility",u:"Athletics",e:"swhitlock@syr.edu",ph:"315-443-2377",l:"Manley Field House",netid:"swhitlo"},
  {n:"Aisha Karim",t:"Records and Registration Analyst",u:"Registrar",e:"akarim@syr.edu",ph:"315-443-2438",l:"106 Steele Hall",netid:"akarim2"},
  {n:"Gregory Nolan",t:"IT Risk and Compliance Analyst",u:"Information Technology Services",e:"gnolan@syr.edu",ph:"315-443-2691",l:"206 Machinery Hall",netid:"gnolan"}
];

/* additional links: [function, label, type, url] */
const LINKS = [
["CF-2012","8 U.S.C. § 1324a","Statute","https://www.law.cornell.edu/uscode/text/8/1324a"],
["CF-2012","8 C.F.R. § 274a","Regulation","https://www.ecfr.gov/current/title-8/chapter-I/subchapter-B/part-274a"],
["CF-2012","Handbook for Employers (M-274)","Guidance","https://www.uscis.gov/i-9-central/form-i-9-resources/handbook-for-employers-m-274"],
["CF-9080","45 C.F.R. § 164.308","Regulation","https://www.ecfr.gov/current/title-45/subtitle-A/subchapter-C/part-164/subpart-C/section-164.308"],
["CF-9080","Guidance on Risk Analysis","Guidance","https://www.hhs.gov/hipaa/for-professionals/security/guidance/guidance-risk-analysis/index.html"],
["CF-7060","16 C.F.R. § 314","Regulation","https://www.ecfr.gov/current/title-16/chapter-I/subchapter-C/part-314"],
["CF-7060","University policies","SU Resource","https://policies.syr.edu/"]
];

/* deadline descriptions and reporting requirements: title -> [description, reporting] */
const DL_DETAIL = {
  "I-9 internal audit sample": ["Pull a sample of new-hire I-9 forms and check Sections 1 and 2 against the hire dates.", "Results and corrective actions to HR leadership."],
  "Publish Annual Security Report": ["Publish the ASR with three years of Clery crime statistics and the required policy statements.", "Notice of availability to all students and employees by October 1."]
};

return { P, TOPICS, F, DL, GP, FLAGS, EXEC_KEYS, COUNSEL, AD_DIRECTORY, LINKS, DL_DETAIL };
})();

/* ================================================================
   sample backend
   (from portal/src/data/adapters/sample.js)
   ================================================================ */

const S = SAMPLE_DATA;
const todayFn = today;

/* In-memory backend built from the design prototype's sample records.

   Everything the live backends do, this does against arrays in memory, so the
   whole page - reads and every write - runs with no Power Pages site behind
   it. Nothing persists past a reload. */


const clone = x => JSON.parse(JSON.stringify(x), (k, v) =>
  (typeof v === "string" && /^\d{4}-\d{2}-\d{2}T/.test(v) ? new Date(v) : v));

/* the prototype rated Critical / High / Medium / Low; the live lists and the
   app use High / Moderate / Low */
const LIVE_RISK = { Critical: "High", Medium: "Moderate" };

function sampleRaw(today = todayFn()) {
  const dt = n => addDays(today, n);
  const people = Object.entries(S.P).map(([k, p]) => ({
    id: k, name: p.n, title: p.t, unit: p.u, email: p.e, phone: p.ph, location: p.l
  }));
  const riskAreas = S.TOPICS.map(t => ({ id: t.name, name: t.name, color: "" }));
  const domainKey = (topic, area) => topic + " / " + area;
  const domains = [];
  const seen = new Set();
  S.F.forEach(r => {
    const k = domainKey(r[1], r[2]);
    if (!seen.has(k)) { seen.add(k); domains.push({ id: k, name: r[2], riskAreaId: r[1] }); }
  });
  /* the preview's governing body, from the citation: a federal one (U.S.C.,
     C.F.R.) reads as Federal, a New York one as State */
  const body = cite => /U\.?\s?S\.?\s?C\.?|C\.?\s?F\.?\s?R\.?/i.test(cite || "") ? "Federal" : /\bN\.?\s?Y\.?\b|New York/i.test(cite || "") ? "State" : "";
  /* a spread of last-assessed dates, so the record status reads like live data */
  const functions = S.F.map((r, i) => ({
    id: r[0], code: r[0], riskAreaId: r[1], domainId: domainKey(r[1], r[2]), name: r[3],
    statute: r[4], citation: r[5], statuteUrl: r[6], governingBody: body(r[5] + " " + r[4]), description: r[10], reporting: r[11],
    deadline: r[12], resourceLabel: r[13], resourceUrl: r[14], risk: LIVE_RISK[r[15]] || r[15], lastReviewed: dt(-(20 + (i * 37) % 340))
  }));
  let n = 0;
  const ownership = [];
  S.F.forEach(r => {
    const add = (key, role) => { if (key) ownership.push({ id: "OWN-" + (++n), functionId: r[0], personId: key, role, sub: "Primary" }); };
    add(r[7], "Executive Owner");
    // the prototype leaves one function without a unit owner on purpose
    add(r[0] === "CF-9082" ? null : r[8], "Unit Owner");
    add(r[9], "Compliance Owner");
  });
  const deadlines = S.DL.map((r, i) => ({
    id: "DL-" + (1000 + i), functionId: r[0], title: r[1], base: dt(r[2]), cadence: r[3],
    lastDone: r[4] ? today : null, reason: "",
    narrative: S.DL_DETAIL[r[1]] ? S.DL_DETAIL[r[1]][0] : "", reporting: S.DL_DETAIL[r[1]] ? S.DL_DETAIL[r[1]][1] : "",
    ownerId: null, changedById: null, changedOn: null
  }));
  const gaps = S.GP.map((r, i) => ({
    id: "GAP-" + (200 + i), code: "GAP-" + (200 + i), functionId: r[0], title: r[1],
    opened: dt(r[3]), status: r[4], note: r[5], closeNote: r[6],
    closed: r[4] === "Closed" ? dt(r[3] + 30) : null,
    targetQuarter: r[7] || "", targetFY: r[8] || "", unit: r[9] || "", source: r[10] || ""
  }));
  const flags = S.FLAGS.map((f, i) => ({
    id: "FLAG-" + (i + 1), functionId: f.functionId, reason: f.reason, byName: f.by, at: dt(f.at), open: true
  }));
  /* counsel of record by risk area, Helen Ambrose as the default */
  const counselPeople = [];
  const counsel = [];
  Object.entries(S.COUNSEL).forEach(([topic, p]) => {
    let person = people.find(x => x.email === p.e) || counselPeople.find(x => x.email === p.e);
    if (!person) {
      person = { id: "gc-" + p.e, name: p.n, title: p.t, unit: p.u, email: p.e, phone: p.ph, location: p.l, counselOnly: true };
      counselPeople.push(person);
    }
    counsel.push({ riskAreaId: topic, personId: person.id, isDefault: false });
  });
  counsel.push({ riskAreaId: null, personId: "ambrose", isDefault: true });
  const links = S.LINKS.map((r, i) => ({ id: "LINK-" + (i + 1), functionId: r[0], label: r[1], type: r[2], url: r[3], sort: i + 1, source: "Sample" }));
  return { riskAreas, domains, people, counselPeople, functions, ownership, deadlines, gaps, flags, counsel, links };
}

function createSampleAdapter() {
  let raw = null;
  let seq = 1;
  const newId = p => p + "-NEW-" + (seq++);
  const nowDay = ctx => ctx.today;
  const find = (list, id) => raw[list].find(x => String(x.id) === String(id));

  /* the directory screen lists directory people only; counsel records exist
     for the Legal Questions card */
  const view = () => ({ ...raw, people: raw.people.concat(raw.counselPeople.filter(c => !raw.people.some(p => p.email === c.email))) });

  return {
    name: "sample",
    label: "Sample data",
    governingBody: true,
    tables: ["riskAreas", "domains", "people", "functions", "ownership", "deadlines", "flags", "gaps", "counsel", "links"],
    canLookupPeople: true,
    /* the roles the ownership editor offers (the Accountability Structure Role choices) */
    roles: ["Executive Owner", "Unit Owner", "Compliance Owner", "Support"],
    canSearchPeople: true,
    counselPerFunction: true,
    configured: true,

    async load(tables, ctx) {
      if (!raw) raw = sampleRaw(ctx && ctx.today);
      const v = view();
      const out = {};
      for (const k of tables || this.tables) out[k] = clone(v[k]);
      return out;
    },

    async searchPeople(q) {
      const words = (q || "").trim().toLowerCase().split(/\s+/).filter(Boolean);
      return S.AD_DIRECTORY.filter(p => words.every(w => (p.n + " " + p.e + " " + (p.netid || "")).toLowerCase().includes(w)))
        .map(p => ({ name: p.n, email: p.e, title: p.t, unit: p.u, phone: p.ph, location: p.l, netid: p.netid }));
    },

    async addFlag({ fn, reason }, ctx) {
      raw.flags.unshift({ id: newId("FLAG"), functionId: fn.id, reason, byId: ctx.me.id, byName: ctx.me.n, at: nowDay(ctx), open: true });
      return ["flags"];
    },
    async logGap({ fn, title, note }, ctx) {
      const id = newId("GAP");
      raw.gaps.unshift({ id, code: id, functionId: fn.id, title, note, status: "Open", opened: nowDay(ctx), closeNote: "" });
      return ["gaps"];
    },
    async saveDeadline({ draft, isNew }, ctx) {
      const fields = { title: draft.title, base: draft.due, narrative: draft.narrative || "", reporting: draft.reporting || "",
        ownerId: draft.ownerId || null, changedById: ctx && ctx.me ? ctx.me.id : null, changedOn: new Date() };
      if (isNew || draft.cadenceChanged) fields.cadence = draft.cadence;
      if (isNew) {
        const id = newId("DL");
        raw.deadlines.push({ id, functionId: draft.functionId, lastDone: null, reason: "", ...fields });
        return { id, reload: ["deadlines"] };
      }
      Object.assign(find("deadlines", draft.id), fields);
      return { id: draft.id, reload: ["deadlines"] };
    },
    async deleteDeadline({ dl }) {
      raw.deadlines = raw.deadlines.filter(x => String(x.id) !== String(dl.id));
      return ["deadlines"];
    },
    async completeDeadline({ dl, reason }, ctx) {
      Object.assign(find("deadlines", dl.id), { lastDone: nowDay(ctx), reason });
      return ["deadlines"];
    },
    async reverseDeadline({ dl }) {
      Object.assign(find("deadlines", dl.id), { lastDone: null, reason: "" });
      return ["deadlines"];
    },
    async resolveFlag({ flag }) { find("flags", flag.id).open = false; return ["flags"]; },
    async closeGap({ gap, note }, ctx) {
      Object.assign(find("gaps", gap.id), { status: "Closed", closeNote: note, closed: nowDay(ctx) });
      return ["gaps"];
    },
    async reopenGap({ gap }) {
      Object.assign(find("gaps", gap.id), { status: "Open", closeNote: "", closed: null });
      return ["gaps"];
    },
    async saveFunction({ draft, isNew }, ctx) {
      const row = {
        id: isNew ? newId("CF") : draft.id, code: isNew ? "" : draft.code, name: draft.name,
        riskAreaId: draft.topicId, domainId: draft.areaId, statute: draft.statute, citation: draft.citation,
        statuteUrl: draft.statuteUrl, governingBody: draft.governingBody || "", description: draft.description, reporting: draft.reporting,
        deadline: draft.deadline, resourceLabel: draft.resourceLabel, resourceUrl: draft.resourceUrl,
        risk: draft.risk === "Unrated" ? "" : draft.risk
      };
      if (isNew) { row.code = row.id; raw.functions.push(row); }
      else Object.assign(find("functions", draft.id), row);
      return { id: row.id, reload: ["functions"] };
    },
    async deleteFunction({ fn }) {
      const keep = x => String(x.functionId) !== String(fn.id);
      raw.functions = raw.functions.filter(x => String(x.id) !== String(fn.id));
      raw.ownership = raw.ownership.filter(keep);
      raw.deadlines = raw.deadlines.filter(keep);
      raw.gaps = raw.gaps.filter(keep);
      raw.flags = raw.flags.filter(keep);
      return ["functions", "ownership", "deadlines", "gaps", "flags"];
    },
    async setOwnership({ fn, rows, existing, shownIds }) {
      const find = id => raw.ownership.find(x => String(x.id) === String(id));
      await runOwnershipSave(ownershipPlan(existing, rows, shownIds), {
        create: async r => { const id = newId("OWN"); raw.ownership.push({ id, functionId: fn.id, personId: r.personId, role: r.role, sub: r.sub || "Primary" }); return id; },
        update: async (r, sub) => { const row = find(r.id); if (row) row.sub = sub || "Primary"; },
        remove: async x => { raw.ownership = raw.ownership.filter(o => String(o.id) !== String(x.id)); }
      });
      return ["ownership"];
    },
    async setLinks({ fn, links, existing }) {
      const find = id => raw.links.find(x => String(x.id) === String(id));
      await runLinksSave(linksPlan(existing, links), {
        create: async l => { const id = newId("LINK"); raw.links.push({ id, functionId: fn.id, label: l.label, url: l.url, type: l.type, sort: l.sort, source: l.source || "" }); return id; },
        update: async l => { Object.assign(find(l.id) || {}, { label: l.label, url: l.url, type: l.type, sort: l.sort }); },
        remove: async l => { raw.links = raw.links.filter(x => String(x.id) !== String(l.id)); }
      });
      return ["links"];
    },
    async addPerson({ person }) {
      const id = newId("P");
      raw.people.push({ id, name: person.name, email: person.email, title: person.title, unit: person.unit, phone: person.phone, location: person.location, netid: person.netid });
      return { id, reload: ["people"] };
    },
    async updatePerson({ person }) {
      Object.assign(find("people", person.id), { name: person.name, email: person.email, title: person.title, unit: person.unit, phone: person.phone, location: person.location });
      return ["people"];
    },
    async deletePerson({ person, ownershipRowIds }) {
      const drop = new Set(ownershipRowIds.map(String));
      raw.ownership = raw.ownership.filter(x => !drop.has(String(x.id)));
      raw.people = raw.people.filter(x => String(x.id) !== String(person.id));
      return ["people", "ownership"];
    },
    async replacePerson({ to, ownershipRowIds, removeRowIds = [] }) {
      const ids = new Set(ownershipRowIds.map(String));
      const drop = new Set(removeRowIds.map(String));
      raw.ownership = raw.ownership.filter(x => !drop.has(String(x.id)));
      raw.ownership.forEach(x => { if (ids.has(String(x.id))) x.personId = to.id; });
      return ["ownership"];
    },
    async addRiskArea({ name }) { raw.riskAreas.push({ id: newId("RA"), name, color: "" }); return ["riskAreas"]; },
    async deleteRiskArea({ riskArea }) { raw.riskAreas = raw.riskAreas.filter(x => String(x.id) !== String(riskArea.id)); return ["riskAreas"]; },
    async addDomain({ name, riskAreaId }) { raw.domains.push({ id: newId("DM"), name, riskAreaId }); return ["domains"]; },
    async deleteDomain({ domain }) { raw.domains = raw.domains.filter(x => String(x.id) !== String(domain.id)); return ["domains"]; }
  };
}

/* ================================================================
   SharePoint backend
   (from portal/src/data/adapters/sharepoint.js)
   ================================================================ */

/* SharePoint lists backend, reached through Power Automate.

   A Power Pages page cannot call SharePoint itself: the Power Pages Web API
   only speaks Dataverse, and the browser will not send the SharePoint session
   cross-origin. The supported bridge is a cloud flow that starts with "When
   Power Pages calls a flow". Three flows do everything (docs/SHAREPOINT-FLOWS.md):

     read         one list per call, REST items, allow-listed list names
     write        signed-in users: raise a flag, log a gap, complete/reverse
                  a deadline (and the Archive row that goes with it)
     adminWrite   administrators: every create/update/delete the app makes

   Column names below are the SharePoint *internal* names of the Compliance
   Matrix 2.0 lists (sumailsyr.sharepoint.com/sites/SyracuseComplianceMatrix),
   read from the canvas app's own data source metadata. The lists were created
   by import, so most columns are field_N. If a list is rebuilt, fix the name
   here and nowhere else. */


const LISTS = {
  riskAreas: "Risk Areas",
  domains: "Domains",
  people: "Compliance Directory",
  functions: "Compliance Functions",
  ownership: "Accountability Structure",
  deadlines: "Deadlines",
  flags: "Flags List",
  gaps: "Gap List",
  archive: "Archive"
};

const F = {
  riskArea: { color: "field_1" },
  person: { email: "field_1" },
  fn: {
    riskArea: "RiskAreaId", domain: "DomainId",
    statute: "field_3", citation: "field_4", statuteUrl: "field_5", description: "field_6",
    reporting: "field_7", deadline: "field_8", resourceLabel: "field_9", resourceUrl: "field_10",
    risk: "field_11", lastAssessed: "LastAssessedDate", nextDue: "NextDueDate"
  },
  own: { person: "PersonId", fn: "FunctionId", role: "field_3", sub: "field_4" },
  dl: {
    fn: "FunctionId", due: "field_1", cadence: "field_2", narrative: "field_3",
    lastDone: "field_4", reason: "field_5", byName: "field_6", at: "field_7", by: "CompletedById"
  },
  flag: { fn: "FunctionId", by: "FlaggedById", created: "field_4", text: "field_1", source: "field_2", done: "field_3", email: "RespondentEmail" },
  gap: {
    code: "field_1", status: "field_2", source: "field_3", measure: "field_6", unit: "field_7",
    quarter: "field_9", fy: "field_10", assessed: "field_11", closed: "field_13", closeNote: "field_14",
    fn: "FunctionId", responsible: "ResponsiblePersonId", closedBy: "ClosedById"
  },
  archive: {
    recordType: "field_1", eventType: "field_2", functionName: "field_3", functionId: "field_4",
    resolvedBy: "field_5", resolvedAt: "field_6", sourceItem: "field_7", reason: "field_8",
    flaggedBy: "field_11", flaggedDate: "field_12", flagSource: "field_13"
  }
};

/* Hyperlink columns come back from REST as {Url, Description} and must be
   written as SP.FieldUrlValue. */
const HYPERLINK = new Set([F.fn.statuteUrl, F.fn.resourceUrl]);

/* ---- reading helpers: REST returns choices as strings (or arrays for
   multi-choice), lookups as <Name>Id, hyperlinks as objects ---- */
const str = v => {
  if (v === null || v === undefined) return "";
  if (Array.isArray(v)) return v.map(str).filter(Boolean).join(", ");
  if (typeof v === "object") {
    if (Array.isArray(v.results)) return v.results.map(str).filter(Boolean).join(", ");
    return String(v.Url || v.Value || v.Title || "");
  }
  return String(v);
};
const id = v => (v === null || v === undefined || v === "" ? null : (typeof v === "object" ? v.Id ?? null : v));
const bool = v => v === true || v === "true" || v === 1 || v === "1" || v === "Yes";

function mapLists(t) {
  const out = {};
  if (t.riskAreas) out.riskAreas = t.riskAreas.map(r => ({ id: r.Id ?? r.ID, name: str(r.Title), color: str(r[F.riskArea.color]) }));
  if (t.domains) out.domains = t.domains.map(r => ({ id: r.Id ?? r.ID, name: str(r.Title), riskAreaId: id(r.RiskAreaId) }));
  if (t.people) out.people = t.people.map(r => ({ id: r.Id ?? r.ID, name: str(r.Title), email: str(r[F.person.email]) }));
  if (t.functions) out.functions = t.functions.map(r => ({
    id: r.Id ?? r.ID,
    code: "#" + (r.Id ?? r.ID),
    name: str(r.Title),
    riskAreaId: id(r[F.fn.riskArea]),
    domainId: id(r[F.fn.domain]),
    statute: str(r[F.fn.statute]),
    citation: str(r[F.fn.citation]),
    statuteUrl: str(r[F.fn.statuteUrl]),
    description: str(r[F.fn.description]),
    reporting: str(r[F.fn.reporting]),
    deadline: str(r[F.fn.deadline]),
    resourceLabel: str(r[F.fn.resourceLabel]),
    resourceUrl: str(r[F.fn.resourceUrl]),
    risk: str(r[F.fn.risk]),
    lastReviewed: toDay(r[F.fn.lastAssessed])
  }));
  if (t.ownership) out.ownership = t.ownership.map(r => ({
    id: r.Id ?? r.ID, functionId: id(r[F.own.fn]), personId: id(r[F.own.person]),
    role: str(r[F.own.role]), sub: str(r[F.own.sub]) || "Primary"
  }));
  if (t.deadlines) out.deadlines = t.deadlines.map(r => ({
    id: r.Id ?? r.ID, functionId: id(r[F.dl.fn]), title: str(r.Title),
    base: toDay(r[F.dl.due]), cadence: str(r[F.dl.cadence]),
    lastDone: toDay(r[F.dl.lastDone]), reason: str(r[F.dl.reason])
  }));
  if (t.flags) out.flags = t.flags.map(r => ({
    id: r.Id ?? r.ID, functionId: id(r[F.flag.fn]), reason: str(r[F.flag.text]),
    byId: id(r[F.flag.by]), byEmail: str(r[F.flag.email]),
    at: toDay(r[F.flag.created] || r.Created), open: !bool(r[F.flag.done])
  }));
  if (t.gaps) out.gaps = t.gaps.map(r => ({
    id: r.Id ?? r.ID, code: str(r[F.gap.code]) || ("GAP-" + (r.Id ?? r.ID)), gapCode: str(r[F.gap.code]),
    functionId: id(r[F.gap.fn]), title: str(r.Title), status: str(r[F.gap.status]) || "Open",
    source: str(r[F.gap.source]), note: str(r[F.gap.measure]), closeNote: str(r[F.gap.closeNote]),
    unit: str(r[F.gap.unit]), responsibleId: id(r[F.gap.responsible]),
    opened: toDay(r[F.gap.assessed] || r.Created), closed: toDay(r[F.gap.closed]),
    targetQuarter: str(r[F.gap.quarter]), targetFY: str(r[F.gap.fy])
  }));
  out.counsel = [];
  return out;
}

/* ---- writing helpers ---- */
const url = v => (v ? { __metadata: { type: "SP.FieldUrlValue" }, Url: v, Description: v } : null);
const nowIso = () => new Date().toISOString();
const dayIso = d => (d ? new Date(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate(), 12)).toISOString() : null);

function fnFields(d) {
  const x = {
    Title: d.name,
    [F.fn.riskArea]: d.topicId ?? null,
    [F.fn.domain]: d.areaId ?? null,
    [F.fn.statute]: d.statute || "",
    [F.fn.citation]: d.citation || "",
    [F.fn.description]: d.description || "",
    [F.fn.reporting]: d.reporting || "",
    [F.fn.deadline]: d.deadline || "",
    [F.fn.resourceLabel]: d.resourceLabel || "",
    [F.fn.risk]: d.risk && d.risk !== "Unrated" ? d.risk : null
  };
  for (const [k, v] of [[F.fn.statuteUrl, d.statuteUrl], [F.fn.resourceUrl, d.resourceUrl]]) x[k] = HYPERLINK.has(k) ? url(v) : (v || "");
  return x;
}

const archive = (a) => ({
  op: "create", list: LISTS.archive,
  fields: {
    Title: a.title,
    [F.archive.recordType]: a.recordType,
    [F.archive.eventType]: a.eventType,
    [F.archive.functionName]: a.functionName || "",
    [F.archive.functionId]: a.functionId ?? null,
    [F.archive.resolvedBy]: a.by || "",
    [F.archive.resolvedAt]: nowIso(),
    [F.archive.reason]: a.reason || "",
    ...(a.extra || {})
  }
});

function createSharePointAdapter(cfg) {
  const readUrl = flowUrl(cfg.flows.read);
  const writeUrl = flowUrl(cfg.flows.write);
  const adminUrl = flowUrl(cfg.flows.adminWrite);
  const findUrl = flowUrl(cfg.flows.findPerson);

  async function readList(key) {
    const list = LISTS[key];
    const items = [];
    let next = "";
    for (let page = 0; page < 50; page++) {
      const res = await callFlow(readUrl, { list, next });
      items.push(...(res.items || res.value || (Array.isArray(res) ? res : [])));
      next = res.next || "";
      if (!next) break;
    }
    return items;
  }

  /* Ops run in order in one flow run. Administrators always go through the
     admin flow; everyone else through the member flow, which accepts only its
     own short allow-list. */
  async function write(ops, admin) {
    const u = admin ? adminUrl : writeUrl;
    const res = await callFlow(u, { ops });
    return (res && res.results) || [];
  }

  const me = ctx => ctx.me || {};

  return {
    name: "sharepoint",
    label: "SharePoint lists",
    tables: ["riskAreas", "domains", "people", "functions", "ownership", "deadlines", "flags", "gaps"],
    canLookupPeople: !!findUrl,
    /* General Counsel is a role on each function's Accountability Structure */
    /* the roles the ownership editor offers (the Accountability Structure Role choices) */
    roles: ["Executive Owner", "Unit Owner", "Compliance Owner", "Support"],
    canSearchPeople: !!findUrl,
    counselPerFunction: true,
    configured: !!readUrl,

    async load(tables) {
      const keys = tables || this.tables;
      const got = await Promise.all(keys.map(k => readList(k).then(rows => [k, rows])));
      return mapLists(Object.fromEntries(got));
    },

    /* null when no find-person flow is configured, so the page falls back
       to entering a name and email by hand */
    async searchPeople(q) {
      if (!findUrl) return null;
      const res = await callFlow(findUrl, { q });
      return (res.users || res.value || []).map(u => ({
        name: u.displayName || u.DisplayName || "",
        email: u.mail || u.Mail || "",
        title: u.jobTitle || u.JobTitle || "",
        unit: u.department || u.Department || "",
        phone: (u.businessPhones && u.businessPhones[0]) || u.TelephoneNumber || "",
        location: u.officeLocation || u.OfficeLocation || ""
      }));
    },

    /* ---------------- member actions ---------------- */
    async addFlag({ fn, reason }, ctx) {
      const m = me(ctx);
      await write([{
        op: "create", list: LISTS.flags, fields: {
          Title: fn.name, [F.flag.fn]: fn.id, [F.flag.text]: reason,
          [F.flag.by]: m.id ?? null, [F.flag.email]: m.e || "", [F.flag.source]: "Manual",
          [F.flag.done]: false, [F.flag.created]: nowIso()
        }
      }], ctx.admin);
      return ["flags"];
    },

    async logGap({ fn, title, note }, ctx) {
      await write([{
        op: "create", list: LISTS.gaps, fields: {
          Title: title, [F.gap.fn]: fn.id, [F.gap.measure]: note || "",
          [F.gap.status]: "Open", [F.gap.source]: "Manual", [F.gap.assessed]: nowIso()
        }
      }], ctx.admin);
      return ["gaps"];
    },

    async completeDeadline({ dl, fn, reason }, ctx) {
      const by = me(ctx).n || "";
      await write([
        { op: "update", list: LISTS.deadlines, id: dl.id, fields: {
          [F.dl.lastDone]: dayIso(ctx.today), [F.dl.at]: nowIso(), [F.dl.reason]: reason, [F.dl.byName]: by } },
        archive({ title: "Deadline Completed - " + fn.name, recordType: "Deadline Completion", eventType: "Completed",
          functionId: fn.id, functionName: fn.name, by, reason })
      ], ctx.admin);
      return ["deadlines"];
    },

    async reverseDeadline({ dl, fn, reason }, ctx) {
      const by = me(ctx).n || "";
      await write([
        { op: "update", list: LISTS.deadlines, id: dl.id, fields: {
          [F.dl.lastDone]: null, [F.dl.at]: null, [F.dl.reason]: null, [F.dl.byName]: null } },
        archive({ title: "Deadline Reversed - " + fn.name, recordType: "Deadline Completion", eventType: "Reversed",
          functionId: fn.id, functionName: fn.name, by, reason })
      ], ctx.admin);
      return ["deadlines"];
    },

    /* ---------------- administrator actions ---------------- */
    async resolveFlag({ flag, fn }, ctx) {
      await write([
        { op: "update", list: LISTS.flags, id: flag.id, fields: { [F.flag.done]: true } },
        archive({ title: "Flag Resolved - " + fn.name, recordType: "Flag Resolution", eventType: "Resolved",
          functionId: fn.id, functionName: fn.name, by: me(ctx).n, reason: flag.reason,
          extra: { [F.archive.sourceItem]: flag.id, [F.archive.flaggedBy]: flag.by,
            [F.archive.flaggedDate]: flag.at ? flag.at.toISOString() : null, [F.archive.flagSource]: "Manual" } })
      ], true);
      return ["flags"];
    },

    /* owners close gaps on their own functions too, through the member flow,
       which rebuilds a Gap List update as a closure and nothing else */
    async closeGap({ gap, note }, ctx) {
      await write([{ op: "update", list: LISTS.gaps, id: gap.id, fields: {
        [F.gap.status]: "Closed", [F.gap.closed]: nowIso(), [F.gap.closeNote]: note || null,
        [F.gap.closedBy]: me(ctx).id ?? null } }], ctx.admin);
      return ["gaps"];
    },

    async saveFunction({ draft, isNew }) {
      if (isNew) {
        const r = await write([{ op: "create", list: LISTS.functions, fields: fnFields(draft) }], true);
        return { id: r[0] && r[0].id, reload: ["functions"] };
      }
      await write([{ op: "update", list: LISTS.functions, id: draft.id, fields: fnFields(draft) }], true);
      return { id: draft.id, reload: ["functions"] };
    },

    /* Same as the canvas app: an Archive copy of every gap, deadline, flag
       and ownership row, then of the function, and only then the deletes.
       related: {gaps, deadlines, flags, ownership}, each [{id, reason}]. */
    async deleteFunction({ fn, related }, ctx) {
      const copy = (x, reason) => archive({ title: "Function Deleted - " + fn.name, recordType: "Function Deleted", eventType: "Deleted",
        functionId: fn.id, functionName: fn.name, by: me(ctx).n, reason, extra: { [F.archive.sourceItem]: x } });
      const kinds = ["gaps", "deadlines", "flags", "ownership"];
      const ops = [
        ...kinds.flatMap(k => related[k].map(x => copy(x.id, x.reason))),
        copy(fn.id, "Function record deleted"),
        ...related.gaps.map(x => ({ op: "delete", list: LISTS.gaps, id: x.id })),
        ...related.deadlines.map(x => ({ op: "delete", list: LISTS.deadlines, id: x.id })),
        ...related.flags.map(x => ({ op: "delete", list: LISTS.flags, id: x.id })),
        ...related.ownership.map(x => ({ op: "delete", list: LISTS.ownership, id: x.id })),
        { op: "delete", list: LISTS.functions, id: fn.id }
      ];
      await write(ops, true);
      return ["functions", "ownership", "deadlines", "gaps", "flags"];
    },

    /* rows: [{personId, name, role, sub}] - replaces the function's whole
       chain, which is how the canvas app saves ownership edits. */
    /* the difference only, in three steps that are undone if one fails
       (data/ownership.js); one operation per flow run, so a failure is
       known exactly */
    async setOwnership({ fn, rows, existing, shownIds }) {
      const plan = ownershipPlan(existing, rows, shownIds);
      if (!plan.create.length && !plan.update.length && !plan.remove.length) return [];
      const sub = (role, s) => (role === "General Counsel" ? null : (s || "Primary"));
      await runOwnershipSave(plan, {
        create: async r => {
          const res = await write([{ op: "create", list: LISTS.ownership, fields: {
            Title: `${fn.id} | ${r.name} | ${r.role}`, [F.own.fn]: fn.id, [F.own.person]: r.personId,
            [F.own.role]: r.role, [F.own.sub]: sub(r.role, r.sub) } }], true);
          return res[0] && res[0].id;
        },
        update: (r, s) => write([{ op: "update", list: LISTS.ownership, id: r.id, fields: { [F.own.sub]: sub(r.role, s) } }], true),
        remove: x => write([{ op: "delete", list: LISTS.ownership, id: x.id }], true)
      });
      return ["ownership"];
    },

    async addPerson({ person }) {
      const r = await write([{ op: "create", list: LISTS.people, fields: { Title: person.name, [F.person.email]: person.email } }], true);
      return { id: r[0] && r[0].id, reload: ["people"] };
    },
    async updatePerson({ person }) {
      await write([{ op: "update", list: LISTS.people, id: person.id, fields: { Title: person.name, [F.person.email]: person.email } }], true);
      return ["people"];
    },
    async deletePerson({ person, ownershipRowIds }) {
      await write([
        ...ownershipRowIds.map(x => ({ op: "delete", list: LISTS.ownership, id: x })),
        { op: "delete", list: LISTS.people, id: person.id }
      ], true);
      return ["people", "ownership"];
    },
    async replacePerson({ to, ownershipRowIds, removeRowIds = [] }) {
      await write([
        ...ownershipRowIds.map(x => ({ op: "update", list: LISTS.ownership, id: x, fields: { [F.own.person]: to.id } })),
        ...removeRowIds.map(x => ({ op: "delete", list: LISTS.ownership, id: x }))
      ], true);
      return ["ownership"];
    },

    async addRiskArea({ name }) {
      await write([{ op: "create", list: LISTS.riskAreas, fields: { Title: name } }], true);
      return ["riskAreas"];
    },
    async deleteRiskArea({ riskArea }) {
      await write([{ op: "delete", list: LISTS.riskAreas, id: riskArea.id }], true);
      return ["riskAreas", "functions"];
    },
    async addDomain({ name, riskAreaId }) {
      await write([{ op: "create", list: LISTS.domains, fields: { Title: name, RiskAreaId: riskAreaId } }], true);
      return ["domains"];
    },
    async deleteDomain({ domain }) {
      await write([{ op: "delete", list: LISTS.domains, id: domain.id }], true);
      return ["domains", "functions"];
    }
  };
}

/* ================================================================
   Dataverse backend
   (from portal/src/data/adapters/dataverse.js)
   ================================================================ */

/* Dataverse backend, through the Power Pages Web API (/_api).

   Tables and choice codes are this repository's solution
   (solution/schema/dataverse-schema.yaml). Entity set names follow the
   solution builder, which sets EntitySetName to logical name + "s"
   (tools/build_solution.py); override `sets` in the site setting
   ComplianceMatrix/Dataverse/EntitySets if an environment differs.

   Security is Dataverse's: every call below is checked against the table
   permissions of the signed-in contact's web roles. The screens hide what a
   role cannot do, but the table permissions are what stop it.

   Who did something, and the archive row that records it, are never written
   from the browser. Completing or reversing a deadline, closing a gap,
   raising or resolving a flag and deleting a function each create a Portal
   Action row (su_portalaction) through the CM Portal Action basic form, which
   sets Requested By to the signed-in contact on the server (actionform.js),
   then call the CM - Process portal action flow with its ID. The Web API is
   off for su_portalaction, so there is no other way to create one. The flow
   checks the person may act, does the work, and writes Completed By / Closed
   By / Flagged By / Cleared By and the Archive entry server-side
   (docs/DATAVERSE-MIGRATION.md, section 8). */


const DEFAULT_SETS = {
  su_riskarea: "su_riskareas",
  su_domain: "su_domains",
  su_compliancedirectory: "su_compliancedirectorys",
  su_compliancefunction: "su_compliancefunctions",
  su_functionownership: "su_functionownerships",
  su_compliancedeadline: "su_compliancedeadlines",
  su_compliancegap: "su_compliancegaps",
  su_functionflag: "su_functionflags",
  su_counselassignment: "su_counselassignments",
  su_functionlink: "su_functionlinks"
};

/* choice codes from dataverse-schema.yaml */
const RISK = { 100000001: "High", 100000002: "Moderate", 100000003: "Low" };
const GOVERNING_BODY = { 100000150: "Federal", 100000151: "State", 100000152: "Other" };
const CADENCE = { 100000010: "Annually", 100000011: "Semiannual", 100000012: "Quarterly", 100000013: "Monthly", 100000014: "Biennial", 100000015: "Ongoing", 100000016: "One-time",
  /* the multi-year options: Every 2 years (111230001) is the same interval as Biennial */
  ...Object.fromEntries([2, 3, 4, 5, 6, 7, 8, 9, 10].map(n => [111230000 + n - 1, `Every ${n} years`])) };
const GAP_STATUS = { 100000020: "Open", 100000022: "In Progress", 100000021: "Closed" };
const ROLE = { 100000030: "Executive Owner", 100000031: "Unit Owner", 100000032: "Compliance Owner", 100000033: "General Counsel", 100000034: "Support" };
const SUB = { 100000040: "Primary", 100000041: "Advisory", 100000042: "Support" };
const LINK_TYPE = { 100000140: "Statute", 100000141: "Regulation", 100000142: "Guidance", 100000143: "SU Resource" };
const FLAG_CLEARED = 100000051;
const invert = o => Object.fromEntries(Object.entries(o).map(([k, v]) => [v, Number(k)]));
const RISK_CODE = invert(RISK), ROLE_CODE = invert(ROLE), SUB_CODE = invert(SUB), LINK_TYPE_CODE = invert(LINK_TYPE), CADENCE_CODE = invert(CADENCE), GOVERNING_BODY_CODE = invert(GOVERNING_BODY);
/* su_deadlinetype: the reminder flow reads Fixed Recurring and One-time rows */
const DL_TYPE = { fixed: 100000070, ongoing: 100000072, oneTime: 100000074 };
const typeFor = cadence => (cadence === "One-time" ? DL_TYPE.oneTime : cadence === "Ongoing" ? DL_TYPE.ongoing : DL_TYPE.fixed);
const GAP_OPEN = 100000020;
const ACTION = { completeDeadline: 100000120, reverseDeadline: 100000121, closeGap: 100000122, resolveFlag: 100000123, raiseFlag: 100000124, deleteFunction: 100000125, addToCalendar: 100000126, reopenGap: 100000127 };

const TABLE_OF = {
  riskAreas: "su_riskarea", domains: "su_domain", people: "su_compliancedirectory",
  functions: "su_compliancefunction", ownership: "su_functionownership",
  deadlines: "su_compliancedeadline", gaps: "su_compliancegap", flags: "su_functionflag",
  counsel: "su_counselassignment", links: "su_functionlink"
};

const SELECT = {
  su_riskarea: "su_riskareaid,su_name,su_colorhex,su_sortorder",
  su_domain: "su_domainid,su_name,_su_riskarea_value",
  su_compliancedirectory: "su_compliancedirectoryid,su_name,su_email,su_jobtitle,su_unit,su_phone,su_location,su_netid,su_active,_su_contact_value",
  su_compliancefunction: "su_compliancefunctionid,su_name,su_functioncode,_su_riskarea_value,_su_domain_value,su_statute,su_citation,su_statuteurl,su_description,su_reporting,su_deadlinenarrative,su_resourcelabel,su_resourceurl,su_risk,su_assessedrisk,su_lastreviewed,_su_executiveowner_value,_su_unitowner_value,_su_complianceowner_value",
  su_functionownership: "su_functionownershipid,_su_function_value,_su_person_value,su_role,su_subrole",
  su_compliancedeadline: "su_compliancedeadlineid,su_name,_su_function_value,su_duedate,su_cadence,su_cadencetext,su_complete,su_completeddate,su_completedreason,su_notes,su_deadlinetype,su_narrative,su_reportingrequirement,_su_owner_value,_su_changedby_value,su_changedon",
  su_compliancegap: "su_compliancegapid,su_name,su_gapcode,_su_function_value,su_severity,su_status,su_openeddate,su_closeddate,su_targetquarter,su_targetfy,su_note,su_closenote,_su_owner_value,su_responsibleunit,su_gapsource",
  su_functionflag: "su_functionflagid,_su_function_value,su_reason,su_status,_su_flaggedby_value,su_flaggedon,su_respondentemail",
  su_counselassignment: "su_counselassignmentid,_su_riskarea_value,_su_attorney_value,su_isdefault",
  su_functionlink: "su_functionlinkid,su_name,_su_function_value,su_url,su_linktype,su_sortorder,su_source"
};

/* Long text the shell's read leaves out, so the matrix loads faster: each
   function's description, reporting requirement and deadline narrative.
   Function Detail's page copy draws them with Liquid; the edit form, the
   printable summary and the Reports CSV ask for them when they need them
   (loadText below). They stay in SELECT, so Webapi/su_compliancefunction/
   fields is unchanged. */
const LONG_TEXT = { su_compliancefunction: ["su_description", "su_reporting", "su_deadlinenarrative"] };
const shellSelect = table => SELECT[table].split(",").filter(c => !(LONG_TEXT[table] || []).includes(c)).join(",");
/* the addresses the shell reads, with the default entity sets; missing:
   optional columns the site does not have ("<table>.<column>"). The
   Header web template starts these early; a test checks they match. */
const shellReadPaths = (missing = []) => Object.values(TABLE_OF).map(table =>
  `/_api/${DEFAULT_SETS[table]}?$select=${[shellSelect(table), ...(OPTIONAL[table] || []).filter(c => !missing.includes(table + "." + c))].join(",")}`);

/* Columns the page reads only where the site has them. su_governingbody is
   not in Dataverse yet: once it is created and added to
   Webapi/su_compliancefunction/fields (WEBAPI_FIELDS_WITH_OPTIONAL), the page
   picks it up. Until then Power Pages refuses a request that names it, so
   the page asks again without it, leaves the governing body out, and
   remembers that for the browser tab (MISSING_KEY). */
const OPTIONAL = { su_compliancefunction: ["su_governingbody"] };
const MISSING_KEY = "cm-dv-missing-columns";
/* Lookups the fields setting also names by their own name, as live's
   Webapi/su_compliancefunction/fields does (su_riskarea next to
   _su_riskarea_value). The page reads and clears them as _<lookup>_value. */
const ALSO_BY_NAME = { su_compliancefunction: ["su_riskarea", "su_domain", "su_executiveowner", "su_unitowner", "su_complianceowner"] };

/* Columns the page writes but does not read back. */
const WRITE_ONLY = { su_functionownership: ["su_name"] };
/* Image columns, read one row at a time through .../<column>/$value rather
   than in the table's $select, so the page loads without every photo. */
const IMAGES = { su_compliancedirectory: ["su_photo"] };

/* The value of each table's Webapi/<table>/fields site setting: every column
   the page reads or writes, with a lookup as _<lookup>_value (the form Power
   Pages accepts there; su_riskarea alone is refused). Power Pages refuses a
   request that reads or writes any other column, and no longer accepts "*".
   docs/DATAVERSE-MIGRATION.md, section 5, lists these values. */
const WEBAPI_FIELDS = Object.fromEntries(Object.entries(SELECT).map(([table, select]) => [table,
  [...new Set([...select.split(",").flatMap(c => {
    const m = /^_(.+)_value$/.exec(c);
    return m && (ALSO_BY_NAME[table] || []).includes(m[1]) ? [m[1], c] : [c];
  }), ...(WRITE_ONLY[table] || []), ...(IMAGES[table] || [])])].join(",")]));
/* the same with each optional column: the value once the column exists */
const WEBAPI_FIELDS_WITH_OPTIONAL = Object.fromEntries(Object.entries(WEBAPI_FIELDS).map(([table, fields]) => [table,
  [fields, ...(OPTIONAL[table] || [])].join(",")]));

function mapTables(t) {
  const out = {};
  if (t.riskAreas) out.riskAreas = t.riskAreas.map(r => ({ id: r.su_riskareaid, name: r.su_name, color: r.su_colorhex || "" }));
  if (t.domains) out.domains = t.domains.map(r => ({ id: r.su_domainid, name: r.su_name, riskAreaId: r._su_riskarea_value || null }));
  if (t.people) out.people = t.people.filter(r => r.su_active !== false).map(r => ({
    id: r.su_compliancedirectoryid, name: r.su_name, email: r.su_email || "", title: r.su_jobtitle || "",
    unit: r.su_unit || "", phone: r.su_phone || "", location: r.su_location || "", netid: r.su_netid || "",
    /* the signed-in contact this person is, set server-side (docs/DATAVERSE-MIGRATION.md, section 6) */
    contactId: r._su_contact_value || null
  }));
  if (t.functions) out.functions = t.functions.map(r => ({
    id: r.su_compliancefunctionid, code: r.su_functioncode || "", name: r.su_name,
    riskAreaId: r._su_riskarea_value || null, domainId: r._su_domain_value || null,
    statute: r.su_statute, citation: r.su_citation, statuteUrl: r.su_statuteurl, governingBody: GOVERNING_BODY[r.su_governingbody] || "",
    description: r.su_description, reporting: r.su_reporting, deadline: r.su_deadlinenarrative,
    /* false when the read left the long text out (LONG_TEXT) */
    hasText: "su_description" in r,
    resourceLabel: r.su_resourcelabel, resourceUrl: r.su_resourceurl,
    risk: RISK[r.su_risk] || "", assessedRisk: RISK[r.su_assessedrisk] || "", lastReviewed: toDay(r.su_lastreviewed),
    fixedOwners: { exec: r._su_executiveowner_value, unit: r._su_unitowner_value, compliance: r._su_complianceowner_value }
  }));
  if (t.ownership) out.ownership = t.ownership.map(r => ({
    id: r.su_functionownershipid, functionId: r._su_function_value, personId: r._su_person_value,
    role: ROLE[r.su_role] || "", sub: SUB[r.su_subrole] || "Primary"
  }));
  if (t.deadlines) out.deadlines = t.deadlines.map(r => ({
    id: r.su_compliancedeadlineid, functionId: r._su_function_value, title: r.su_name,
    base: toDay(r.su_duedate), cadence: CADENCE[r.su_cadence] || r.su_cadencetext || "",
    /* a one-off marked complete keeps showing as complete; a recurring row
       rolls forward from its last completion like the SharePoint lists do */
    lastDone: toDay(r.su_completeddate) || (r.su_complete ? toDay(r.su_duedate) : null),
    reason: r.su_completedreason || "",
    /* for the administrators' editor */
    cadenceText: r.su_cadencetext || "", deadlineType: r.su_deadlinetype ?? null,
    narrative: r.su_narrative || "", reporting: r.su_reportingrequirement || "",
    ownerId: r._su_owner_value || null, changedById: r._su_changedby_value || null,
    changedOn: r.su_changedon ? new Date(r.su_changedon) : null
  }));
  if (t.gaps) out.gaps = t.gaps.map(r => ({
    id: r.su_compliancegapid, code: r.su_gapcode || "", functionId: r._su_function_value,
    title: r.su_name, status: GAP_STATUS[r.su_status] || "Open", severity: RISK[r.su_severity] || "",
    note: r.su_note || "", closeNote: r.su_closenote || "", responsibleId: r._su_owner_value || null,
    unit: r.su_responsibleunit || "", source: r.su_gapsource || "",
    opened: toDay(r.su_openeddate), closed: toDay(r.su_closeddate),
    targetQuarter: r.su_targetquarter || "", targetFY: r.su_targetfy || ""
  }));
  if (t.flags) out.flags = t.flags.map(r => ({
    id: r.su_functionflagid, functionId: r._su_function_value, reason: r.su_reason || "",
    byId: r._su_flaggedby_value || null, byEmail: r.su_respondentemail || "",
    at: toDay(r.su_flaggedon), open: r.su_status !== FLAG_CLEARED
  }));
  if (t.links) out.links = t.links.map(r => ({
    id: r.su_functionlinkid, functionId: r._su_function_value || null, label: r.su_name || "", url: r.su_url || "",
    type: LINK_TYPE[r.su_linktype] || "", sort: r.su_sortorder ?? 0, source: r.su_source || ""
  }));
  if (t.counsel) out.counsel = t.counsel.map(r => ({
    riskAreaId: r._su_riskarea_value || null, personId: r._su_attorney_value, isDefault: !!r.su_isdefault
  }));
  return out;
}

function createDataverseAdapter(cfg) {
  /* optional columns this site does not have, as "<table>.<column>" */
  const missing = new Set((() => { try { return JSON.parse(window.sessionStorage.getItem(MISSING_KEY) || "[]"); } catch (e) { return []; } })());
  const has = (table, column) => !missing.has(table + "." + column);
  const selectFor = table => [shellSelect(table), ...(OPTIONAL[table] || []).filter(c => has(table, c))].join(",");
  /* a table's rows; a refusal over its optional columns marks them missing */
  async function readTable(table) {
    const optional = (OPTIONAL[table] || []).filter(c => has(table, c));
    try {
      return await webApiAll(`/_api/${set(table)}?$select=${selectFor(table)}`);
    } catch (e) {
      if (!optional.length || (e.status !== 400 && e.status !== 403)) throw e;
      const rows = await webApiAll(`/_api/${set(table)}?$select=${shellSelect(table)}`);
      optional.forEach(c => missing.add(table + "." + c));
      try { window.sessionStorage.setItem(MISSING_KEY, JSON.stringify([...missing])); } catch (err) { /* the page works without it */ }
      return rows;
    }
  }
  const sets = { ...DEFAULT_SETS, ...(cfg.dataverseSets || {}) };
  const set = table => sets[table];
  const ref = (table, id) => `/${set(table)}(${id})`;
  const bind = (nav, table, id) => (id ? { [nav + "@odata.bind"]: ref(table, id) } : {});
  const post = (table, body) => webApi("POST", "/_api/" + set(table), body);
  const patch = (table, id, body) => webApi("PATCH", `/_api/${set(table)}(${id})`, body);
  const del = (table, id) => webApi("DELETE", `/_api/${set(table)}(${id})`);
  /* the Web API clears a lookup by deleting its reference, not by PATCHing null */
  const unbind = (table, id, nav) => webApi("DELETE", `/_api/${set(table)}(${id})/${nav}/$ref`).catch(() => null);
  const actionUrl = flowUrl(cfg.flows && cfg.flows.action);
  const calendarUrl = flowUrl(cfg.flows && cfg.flows.calendar);

  /* CM - Add to calendar: the request goes through the CM Portal Action form
     like any other action (Requested By set by the server), with the
     deadlines in Reason; the flow invites the person it reads from the row.
     The date sent is the one the page shows (the roll-forward is the
     page's), and the page link lets the event point back here. */
  async function addToCalendar({ deadlines }) {
    if (!cfg.user || !cfg.user.contactId) throw new Error("Sign in to add deadlines to your calendar.");
    const list = deadlines.slice(0, 50).map(d => ({ id: d.id, due: isoDate(d.due), title: d.title }));
    const actionId = await submitActionForm({
      name: "Add to calendar: " + list.length + " deadline" + (list.length === 1 ? "" : "s"), action: ACTION.addToCalendar,
      reason: JSON.stringify({ page: window.location.href.split("#")[0], deadlines: list })
    });
    const res = await callFlow(calendarUrl, { actionId });
    if (!res || res.ok === false) throw new Error((res && res.error) || "The deadlines could not be added to your calendar.");
    return { ...res, reload: [] };
  }

  /* Photos (su_photo, set by the CM - Sync directory from M365 flow): one
     request per person, at most four at a time, each made once per page. */
  const photos = new Map();
  let running = 0;
  const waiting = [];
  const turn = () => new Promise(go => { if (running < 4) { running++; go(); } else waiting.push(go); });
  const done = () => { const next = waiting.shift(); if (next) next(); else running--; };
  const photo = person => {
    if (!person || person.none || person.counselOnly || !person.id) return null;
    const key = String(person.id);
    if (!photos.has(key)) photos.set(key, turn().then(() => webApiImage(`/_api/${set("su_compliancedirectory")}(${key})/su_photo/$value`)).finally(done));
    return photos.get(key);
  };

  /* Record the request through the basic form, which names the signed-in
     contact on the server, then have the flow carry it out. The flow's
     answer is the outcome: {ok, error}. */
  async function runAction(kind, label, targets, reason) {
    if (!actionUrl) throw new Error("The site setting ComplianceMatrix/Flow/Action is empty, so this change cannot be saved.");
    if (!cfg.user || !cfg.user.contactId) throw new Error("Sign in to make this change.");
    const actionId = await submitActionForm({
      name: label, action: ACTION[kind], reason: reason || "",
      lookups: [["su_function", "su_compliancefunction", targets.fn], ["su_deadline", "su_compliancedeadline", targets.dl],
        ["su_gap", "su_compliancegap", targets.gap], ["su_flag", "su_functionflag", targets.flag]]
    });
    const res = await callFlow(actionUrl, { actionId });
    if (!res || res.ok === false) throw new Error((res && res.error) || "The change could not be saved.");
    return res;
  }

  return {
    name: "dataverse",
    label: "Dataverse",
    /* su_governingbody: shown, offered in the edit form and saved only where
       the site has the column (see OPTIONAL) */
    get governingBody() { return has("su_compliancefunction", "su_governingbody"); },
    tables: ["riskAreas", "domains", "people", "functions", "ownership", "deadlines", "flags", "gaps", "counsel", "links"],
    canLookupPeople: false,
    /* the roles the ownership editor offers (the Ownership Role choices);
       General Counsel is a row on each function, as on the SharePoint list,
       with su_counselassignment as the per-risk-area fallback */
    roles: ["Executive Owner", "Unit Owner", "Compliance Owner", "Support"],
    canSearchPeople: false,
    counselPerFunction: true,
    photo,
    /* without the flow's site setting, the page offers the calendar file instead */
    addToCalendar: calendarUrl ? addToCalendar : null,
    configured: true,

    async load(tables) {
      const keys = tables || this.tables;
      const got = await Promise.all(keys.map(async k => {
        const table = TABLE_OF[k];
        try {
          return [k, await readTable(table)];
        } catch (e) {
          // counsel assignments are optional; everything else must load
          if (k === "counsel") return [k, []];
          /* say which table failed, so the page can name its site settings */
          e.table = table;
          e.entitySet = set(table);
          e.fields = WEBAPI_FIELDS[table];
          e.renamed = !!(cfg.dataverseSets && cfg.dataverseSets[table]);
          throw e;
        }
      }));
      return mapTables(Object.fromEntries(got));
    },

    /* the long text the shell's read leaves out (LONG_TEXT): one function
       by its ID, or every function (ids null or more than one) */
    async loadText(ids) {
      const cols = "su_compliancefunctionid," + LONG_TEXT.su_compliancefunction.join(",");
      const one = ids && ids.length === 1;
      const rows = one ? [await webApi("GET", `/_api/${set("su_compliancefunction")}(${ids[0]})?$select=${cols}`)]
        : await webApiAll(`/_api/${set("su_compliancefunction")}?$select=${cols}`);
      return new Map(rows.filter(Boolean).map(r => [lc(r.su_compliancefunctionid),
        { description: r.su_description || "", reporting: r.su_reporting || "", deadline: r.su_deadlinenarrative || "" }]));
    },

    async addFlag({ fn, reason }) {
      await runAction("raiseFlag", "Flag: " + fn.name, { fn: fn.id }, reason);
      return ["flags"];
    },

    /* No severity is copied from the function: the function's rating lives
       in one place, so it can move to its own scoped table later. */
    async logGap({ fn, title, note }, ctx) {
      await post("su_compliancegap", {
        su_name: title.slice(0, 400), su_note: note || "", su_status: GAP_OPEN,
        su_openeddate: isoDate(ctx.today), su_gapsource: "Manual",
        ...bind("su_function", "su_compliancefunction", fn.id),
        ...bind("su_owner", "su_compliancedirectory", fn.owner && fn.owner.id)
      });
      return ["gaps"];
    },

    /* administrators edit and add deadlines through the Web API (CM
       Administer); the cadence is written only when it was changed, so a
       SharePoint value with no option (su_cadencetext) is kept otherwise */
    async saveDeadline({ draft, isNew }, ctx) {
      const body = {
        su_name: draft.title.slice(0, 300), su_duedate: isoDate(draft.due),
        su_narrative: draft.narrative || "", su_reportingrequirement: draft.reporting || "",
        su_changedon: new Date().toISOString(),
        ...bind("su_changedby", "su_compliancedirectory", ctx && ctx.me && !ctx.me.none ? ctx.me.id : null),
        ...bind("su_owner", "su_compliancedirectory", draft.ownerId)
      };
      if (isNew || draft.cadenceChanged) {
        body.su_cadence = CADENCE_CODE[draft.cadence] ?? null;
        body.su_cadencetext = draft.cadence;
        /* leave an Event-Relative or Conditional row's type alone */
        if (isNew || [DL_TYPE.fixed, DL_TYPE.ongoing, DL_TYPE.oneTime, null].includes(draft.deadlineType ?? null)) body.su_deadlinetype = typeFor(draft.cadence);
      }
      if (isNew) {
        const r = await post("su_compliancedeadline", { ...body, su_complete: false, ...bind("su_function", "su_compliancefunction", draft.functionId) });
        return { id: r.id, reload: ["deadlines"] };
      }
      await patch("su_compliancedeadline", draft.id, body);
      if (!draft.ownerId) await unbind("su_compliancedeadline", draft.id, "su_owner");
      return { id: draft.id, reload: ["deadlines"] };
    },
    async deleteDeadline({ dl }) {
      await del("su_compliancedeadline", dl.id);
      return ["deadlines"];
    },

    async completeDeadline({ dl, fn, reason }) {
      await runAction("completeDeadline", "Complete: " + fn.name, { fn: fn.id, dl: dl.id }, reason);
      return ["deadlines"];
    },
    async reverseDeadline({ dl, fn, reason }) {
      await runAction("reverseDeadline", "Reverse: " + fn.name, { fn: fn.id, dl: dl.id }, reason);
      return ["deadlines"];
    },
    async resolveFlag({ flag, fn }) {
      await runAction("resolveFlag", "Resolve flag: " + fn.name, { fn: fn.id, flag: flag.id }, "");
      return ["flags"];
    },
    async closeGap({ gap, note }) {
      await runAction("closeGap", "Close gap: " + gap.title, { fn: gap.functionId, gap: gap.id }, note);
      /* the flow recounts the gap's assessment and rates its function */
      return ["gaps", "functions"];
    },
    /* administrators only; the flow refuses anyone else */
    async reopenGap({ gap, reason }) {
      await runAction("reopenGap", "Reopen gap: " + gap.title, { fn: gap.functionId, gap: gap.id }, reason);
      return ["gaps", "functions"];
    },

    async saveFunction({ draft, isNew }) {
      /* the long text only when the edit form had it, so a record edited
         before its text arrived keeps the text it has */
      const text = isNew || draft.hasText !== false ? {
        su_description: draft.description || "", su_reporting: draft.reporting || "", su_deadlinenarrative: draft.deadline || ""
      } : {};
      const body = {
        su_name: draft.name, su_statute: draft.statute || "", su_citation: draft.citation || "",
        su_statuteurl: draft.statuteUrl || "", ...text,
        su_resourcelabel: draft.resourceLabel || "", su_resourceurl: draft.resourceUrl || "",
        su_risk: RISK_CODE[draft.risk] || null,
        ...(has("su_compliancefunction", "su_governingbody") ? { su_governingbody: GOVERNING_BODY_CODE[draft.governingBody] || null } : {}),
        ...bind("su_riskarea", "su_riskarea", draft.topicId),
        ...bind("su_domain", "su_domain", draft.areaId)
      };
      if (isNew) {
        const r = await post("su_compliancefunction", body);
        return { id: r.id, reload: ["functions"] };
      }
      await patch("su_compliancefunction", draft.id, body);
      if (!draft.topicId) await unbind("su_compliancefunction", draft.id, "su_riskarea");
      if (!draft.areaId) await unbind("su_compliancefunction", draft.id, "su_domain");
      return { id: draft.id, reload: ["functions"] };
    },

    /* The flow archives every gap, deadline, flag and ownership row, then the
       function, as the canvas app does, and only then deletes; the schema
       cascades the delete to the children. */
    async deleteFunction({ fn }) {
      await runAction("deleteFunction", "Delete: " + fn.name, { fn: fn.id }, "");
      return ["functions", "ownership", "deadlines", "gaps", "flags"];
    },

    /* the difference only, in three steps that are undone if one fails
       (data/ownership.js); then the function's own owner columns, for the
       roles whose people changed */
    async setOwnership({ fn, rows, existing, shownIds }) {
      const known = x => ROLE_CODE[x.role];
      const chainRows = rows.filter(known);
      const plan = ownershipPlan(existing.filter(known), chainRows, shownIds);
      await runOwnershipSave(plan, {
        create: async r => (await post("su_functionownership", {
          su_name: `${fn.name} | ${r.name} | ${r.role}`.slice(0, 400),
          su_role: ROLE_CODE[r.role], su_subrole: SUB_CODE[r.sub] || SUB_CODE.Primary,
          ...bind("su_function", "su_compliancefunction", fn.id),
          ...bind("su_person", "su_compliancedirectory", r.personId)
        })).id,
        update: (r, sub) => patch("su_functionownership", r.id, { su_subrole: SUB_CODE[sub] || SUB_CODE.Primary }),
        remove: x => del("su_functionownership", x.id)
      });
      /* keep the three fixed lookups pointing at each changed role's Primary,
         which is what the list views and the reminder flow read */
      const primary = role => {
        const list = chainRows.filter(r => r.role === role);
        return (list.find(r => r.sub === "Primary") || list[0] || {}).personId;
      };
      const fixed = [["su_executiveowner", "Executive Owner"], ["su_unitowner", "Unit Owner"], ["su_complianceowner", "Compliance Owner"]]
        .filter(([, role]) => plan.roles.includes(role));
      try {
        const body = {};
        for (const [nav, role] of fixed) Object.assign(body, bind(nav, "su_compliancedirectory", primary(role)));
        if (Object.keys(body).length) await patch("su_compliancefunction", fn.id, body);
        for (const [nav, role] of fixed) if (!primary(role)) await unbind("su_compliancefunction", fn.id, nav);
      } catch (e) {
        return { reload: ["ownership", "functions"], warning: "The people were saved, but the function's owner columns could not be updated: " + (e.message || String(e)) };
      }
      return ["ownership", "functions"];
    },

    /* the difference only, in three steps that are undone if one fails
       (data/links.js); the order is saved as 1, 2, 3 */
    async setLinks({ fn, links, existing }) {
      const plan = linksPlan(existing, links);
      const body = l => ({ su_name: l.label.slice(0, 400), su_url: l.url, su_linktype: LINK_TYPE_CODE[l.type] ?? null, su_sortorder: l.sort });
      await runLinksSave(plan, {
        create: async l => (await post("su_functionlink", { ...body(l), su_source: l.source || "", ...bind("su_function", "su_compliancefunction", fn.id) })).id,
        update: l => patch("su_functionlink", l.id, body(l)),
        remove: l => del("su_functionlink", l.id)
      });
      return ["links"];
    },

    async addPerson({ person }) {
      const r = await post("su_compliancedirectory", {
        su_name: person.name, su_email: person.email, su_jobtitle: person.title || "", su_unit: person.unit || "",
        su_phone: person.phone || "", su_location: person.location || "", su_active: true
      });
      return { id: r.id, reload: ["people"] };
    },
    async updatePerson({ person }) {
      await patch("su_compliancedirectory", person.id, {
        su_name: person.name, su_email: person.email, su_jobtitle: person.title || "", su_unit: person.unit || "",
        su_phone: person.phone || "", su_location: person.location || ""
      });
      return ["people"];
    },
    /* Directory rows are deactivated, not deleted: the leaver rule in the
       schema, and every closed gap and cleared flag still points at them. */
    async deletePerson({ person, ownershipRowIds }) {
      for (const x of ownershipRowIds) await del("su_functionownership", x);
      await patch("su_compliancedirectory", person.id, { su_active: false });
      return ["people", "ownership"];
    },
    async replacePerson({ to, ownershipRowIds, removeRowIds = [] }) {
      for (const x of ownershipRowIds) await patch("su_functionownership", x, bind("su_person", "su_compliancedirectory", to.id));
      for (const x of removeRowIds) await del("su_functionownership", x);
      return ["ownership"];
    },

    async addRiskArea({ name }) { await post("su_riskarea", { su_name: name }); return ["riskAreas"]; },
    async deleteRiskArea({ riskArea }) { await del("su_riskarea", riskArea.id); return ["riskAreas", "domains", "functions"]; },
    async addDomain({ name, riskAreaId }) {
      await post("su_domain", { su_name: name, ...bind("su_riskarea", "su_riskarea", riskAreaId) });
      return ["domains"];
    },
    async deleteDomain({ domain }) { await del("su_domain", domain.id); return ["domains", "functions"]; }
  };
}

/* ================================================================
   load, cache, View as, every write
   (from portal/src/data/store.js)
   ================================================================ */

/* Application state: load once, reload what a write touched, never guess.

   Writes are not optimistic. Each action awaits the backend, then re-reads the
   tables the adapter says it touched and rebuilds the model, so the screen only
   ever shows what the backend actually holds. On SharePoint that costs a flow
   run per list touched (a second or two); the button shows it is working. */


function createAdapter(cfg) {
  if (cfg.backend === "sharepoint") return createSharePointAdapter(cfg);
  if (cfg.backend === "dataverse") return createDataverseAdapter(cfg);
  return createSampleAdapter(cfg);
}

/* ---- session cache: SharePoint reads cost a flow run per list ---- */
const CACHE_KEY = "cm-matrix-cache-v1";
const reviveDates = (k, v) => (typeof v === "string" && /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}/.test(v) ? new Date(v) : v);

/* whose copy the cached data is: a contact may have no email */
const cacheUser = cfg => cfg.user.contactId || cfg.user.email;

function readCache(cfg) {
  if (!cfg.cacheMinutes || cfg.backend === "sample") return null;
  try {
    const box = JSON.parse(window.sessionStorage.getItem(CACHE_KEY) || "null", reviveDates);
    if (!box || box.backend !== cfg.backend || box.user !== cacheUser(cfg)) return null;
    return box;
  } catch (e) { return null; }
}
function writeCache(cfg, raw) {
  if (!cfg.cacheMinutes || cfg.backend === "sample") return;
  try {
    window.sessionStorage.setItem(CACHE_KEY, JSON.stringify({ backend: cfg.backend, user: cacheUser(cfg), t: Date.now(), raw }));
  } catch (e) { /* storage full or disabled: the page works without it */ }
}

/* View as follows an administrator from page to page, for this browser tab
   only (each screen is its own page now). Only an administrator's choice is
   kept, and only for the same signed-in person. */
const VIEW_KEY = "cm-matrix-viewas-v1";
function readViewAs(cfg) {
  if (!cfg.isAdmin || cfg.backend === "sample") return { mode: "User" };
  try {
    const v = JSON.parse(window.sessionStorage.getItem(VIEW_KEY) || "null");
    if (v && v.user === cacheUser(cfg) && v.view && ["Admin", "User", "AsUser"].includes(v.view.mode)) return v.view;
  } catch (e) { /* storage off: start in User view */ }
  return { mode: "User" };
}
function writeViewAs(cfg, view) {
  if (!cfg.isAdmin) return;
  try { window.sessionStorage.setItem(VIEW_KEY, JSON.stringify({ user: cacheUser(cfg), view })); } catch (e) { /* storage off */ }
}

function useStore(cfg) {
  const adapter = useMemo(() => createAdapter(cfg), [cfg]);
  const today = useMemo(() => todayFn(), []);
  const [raw, setRaw] = useState(null);
  const [status, setStatus] = useState("loading"); // loading | ready | error
  const [error, setError] = useState(null);
  const [loadedAt, setLoadedAt] = useState(null);
  const [busy, setBusy] = useState(null);
  const [toast, setToast] = useState(null);
  /* the canvas app's varViewMode: Admin | User | AsUser, User on load */
  const [viewAs, setViewAsState] = useState(() => readViewAs(cfg));
  const setViewAs = useCallback(v => { setViewAsState(v); writeViewAs(cfg, v); }, [cfg]);
  const rawRef = useRef(null);
  const toastTimer = useRef(null);

  const flash = useCallback((msg, tone = "ok") => {
    setToast({ msg, tone });
    clearTimeout(toastTimer.current);
    toastTimer.current = setTimeout(() => setToast(null), tone === "error" ? 7000 : 2800);
  }, []);

  const baseCtx = { today, me: null, admin: cfg.isAdmin };

  const loadAll = useCallback(async (background = false) => {
    if (!background) setStatus(s => (s === "ready" ? s : "loading"));
    try {
      const next = await adapter.load(null, baseCtx);
      rawRef.current = next;
      setRaw(next);
      setLoadedAt(new Date());
      setStatus("ready");
      setError(null);
      writeCache(cfg, next);
    } catch (e) {
      if (!rawRef.current) { setError(e); setStatus("error"); }
      else flash("Could not refresh from " + adapter.label + ": " + e.message, "error");
    }
    // baseCtx is rebuilt each render but only carries stable values
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [adapter, cfg, flash]);

  useEffect(() => {
    const cached = readCache(cfg);
    if (cached) {
      rawRef.current = cached.raw;
      setRaw(cached.raw);
      setLoadedAt(new Date(cached.t));
      setStatus("ready");
      if (Date.now() - cached.t > cfg.cacheMinutes * 60000) loadAll(true);
    } else {
      loadAll();
    }
  }, [cfg, loadAll]);

  /* the long text the Dataverse shell's read leaves out, for the functions
     read with it: asked for by the page that needs it, and dropped when
     the functions are read again, so the page asks again */
  const [text, setText] = useState(null);
  const ensureText = useCallback(async ids => {
    if (typeof adapter.loadText !== "function") return new Map();
    const of = rawRef.current && rawRef.current.functions;
    const got = await adapter.loadText(ids && ids.length ? ids.map(String) : null);
    setText(t => ({ of, map: new Map([...(t && t.of === of ? t.map : []), ...got]) }));
    return got;
  }, [adapter]);

  const ds = useMemo(() => {
    if (!raw) return null;
    const d = buildDataset(raw, { today, meEmail: cfg.user.email, meName: cfg.user.name, meContactId: cfg.user.contactId });
    if (text && text.of === raw.functions) d.fns.forEach(f => {
      const t = !f.hasText && text.map.get(lc(f.id));
      if (t) Object.assign(f, t, { hasText: true });
    });
    return d;
  }, [raw, today, cfg, text]);

  /* who the "me"-scoped figures are drawn for: the signed-in user, or, when
     an administrator picks View as specific user, that person. Writes are
     always made as the real user. */
  const actingPerson = useMemo(() => {
    if (!ds) return NOBODY;
    if (cfg.isAdmin && viewAs.mode === "AsUser") return ds.people.find(p => String(p.id) === String(viewAs.personId)) || ds.me;
    return ds.me;
  }, [ds, viewAs, cfg]);
  const adminView = cfg.isAdmin && viewAs.mode === "Admin";
  /* View as specific user, on someone other than the administrator: a
     preview of what that person sees, admin controls included. The page
     cannot read another person's web roles (contact access is Self only):
     someone whose email is in the site setting ComplianceMatrix/
     Administrators is previewed as an Administrator, with the admin
     controls; anyone else as an Owner when they are in a function's
     Accountability Structure, a Tester otherwise. Display only: writes are
     still made as the administrator. */
  const simulating = useMemo(() => {
    if (!ds || !cfg.isAdmin || viewAs.mode !== "AsUser") return null;
    if (actingPerson === ds.me || samePerson(actingPerson, ds.me)) return null;
    const email = String(actingPerson.e || "").trim().toLowerCase();
    const admin = !!email && (cfg.administrators || []).includes(email);
    return { person: actingPerson, admin, role: admin ? "Administrator" : functionsFor(actingPerson, ds.fns).length ? "Owner" : "Tester" };
  }, [ds, cfg, viewAs, actingPerson]);
  /* an administrator (the administrator web role) sees and opens everything
     in Admin view and User view, when viewing as themselves, and when
     previewing another administrator */
  const fullAccess = cfg.isAdmin && (!simulating || simulating.admin);
  /* whether admin-only controls show: the web role, unless previewing a
     non-administrator */
  const adminUi = fullAccess;

  const reload = useCallback(async tables => {
    const part = await adapter.load(tables, baseCtx);
    const next = { ...rawRef.current, ...part };
    rawRef.current = next;
    setRaw(next);
    setLoadedAt(new Date());
    writeCache(cfg, next);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [adapter, cfg]);

  /* every write goes through here */
  const act = useCallback(async (key, fn, okMsg) => {
    setBusy(key);
    try {
      const ctx = { today, me: ds ? ds.me : null, admin: cfg.isAdmin };
      const r = await fn(adapter, ctx);
      const tables = Array.isArray(r) ? r : (r && r.reload) || [];
      if (tables.length) await reload(tables);
      if (okMsg) flash(typeof okMsg === "function" ? okMsg(r) : okMsg, r && r.warning ? "error" : "ok");
      return r;
    } catch (e) {
      /* on the preview site the read-only table permissions refuse each
         change, and its flow settings are empty: say so plainly */
      const previewSite = typeof document !== "undefined" && !!document.querySelector(".cm-preview-banner");
      const refused = !!e && (e.status === 401 || e.status === 403 ||
        /You do not have permission to do that\.|ComplianceMatrix\/Flow\/\w+ is empty/.test(e.message || ""));
      flash(previewSite && refused ? "This is the preview site, so this change was not saved." : (e.message || String(e)), "error");
      throw e;
    } finally {
      setBusy(null);
    }
  }, [adapter, ds, cfg, today, reload, flash]);

  const ownershipRowsFor = useCallback(person => (rawRef.current.ownership || [])
    .filter(o => ds && samePerson(ds.people.find(p => String(p.id) === String(o.personId)), person))
    .map(o => o.id), [ds]);

  /* what an ownership save starts from: the function's rows as loaded (with
     each person's name, to put a row back if a save has to be undone) and
     the row IDs the editors showed, the only rows a save may delete */
  const ownershipNow = useCallback(fnId => {
    if (fnId == null) return { existing: [], shownIds: [] };
    const name = id => { const p = ds && ds.people.find(x => String(x.id) === String(id)); return p ? p.n : ""; };
    const existing = (rawRef.current.ownership || []).filter(o => String(o.functionId) === String(fnId)).map(o => ({ ...o, name: name(o.personId) }));
    const f = ds && ds.fns.find(x => String(x.id) === String(fnId));
    return { existing, shownIds: f ? allRows(f).map(r => r.rowId).filter(id => id != null) : [] };
  }, [ds]);

  const actions = useMemo(() => ({
    addFlag: (fn, reason) => act("flag", (a, c) => a.addFlag({ fn, reason }, c), "Flag submitted to the compliance office."),
    resolveFlag: (flag, fn) => act("flag-" + flag.id, (a, c) => a.resolveFlag({ flag, fn }, c), "Flag resolved."),
    logGap: (fn, form) => act("gap", (a, c) => a.logGap({ fn, ...form }, c), "Gap logged and routed to the gap tracker."),
    closeGap: (gap, note) => act("gap-" + gap.id, (a, c) => a.closeGap({ gap, note }, c), "Gap closed."),
    reopenGap: (gap, reason) => act("gap-" + gap.id, (a, c) => a.reopenGap({ gap, reason }, c), "Gap reopened."),
    completeDeadline: (dl, fn, reason) => act("dl-" + dl.id, (a, c) => a.completeDeadline({ dl, fn, reason }, c), "Deadline marked complete"),
    reverseDeadline: (dl, fn, reason) => act("dl-" + dl.id, (a, c) => a.reverseDeadline({ dl, fn, reason }, c), "Completion reversed"),
    /* administrators: edit, add and delete a deadline */
    saveDeadline: (draft, isNew) => act("dl-edit", (a, c) => a.saveDeadline({ draft, isNew }, c), isNew ? "Deadline added." : "Deadline saved."),
    deleteDeadline: dl => act("dl-del", (a, c) => a.deleteDeadline({ dl }, c), "Deadline deleted."),
    /* the record and, when rows is given, its ownership rows, and when links
       is given, its additional links, under one button: the function first
       (a new one needs its ID), then the rows, then the links */
    saveFunction: (draft, isNew, rows, links) => act("fn", async (a, c) => {
      const r = await a.saveFunction({ draft, isNew }, c);
      if (r.id == null || (!rows && !(links && a.setLinks))) return r;
      const fn = { ...draft, id: r.id };
      const reloads = [...(r.reload || ["functions"])];
      /* the record itself was saved: show it, and say what was not */
      const partly = async (e, also) => {
        await reload([...new Set([...reloads, ...also])]).catch(() => null);
        throw new Error("The record was saved. " + (e.message || String(e)));
      };
      let warning;
      if (rows) {
        let o;
        try { o = await a.setOwnership({ fn, rows, ...ownershipNow(isNew ? null : r.id) }, c); }
        catch (e) { await partly(e, ["ownership"]); }
        reloads.push(...(Array.isArray(o) ? o : (o && o.reload) || []));
        warning = o && o.warning;
      }
      if (links && a.setLinks) {
        const existing = isNew ? [] : (rawRef.current.links || []).filter(l => String(l.functionId) === String(r.id));
        try { await a.setLinks({ fn, links, existing }, c); }
        catch (e) { await partly(e, ["links"]); }
        reloads.push("links");
      }
      return { id: r.id, warning, reload: [...new Set(reloads)] };
    }, r => (r && r.warning) || (isNew ? "New function created and added to the matrix." : "Changes saved to the matrix.")),
    deleteFunction: fn => act("fn-del", (a, c) => {
      const r = rawRef.current;
      const mine = x => String(x.functionId) === String(fn.id);
      const d2 = d => (d ? `${String(d.getMonth() + 1).padStart(2, "0")}/${String(d.getDate()).padStart(2, "0")}/${d.getFullYear()}` : "");
      const person = id => { const p = ds.people.find(x => String(x.id) === String(id)); return p ? p.n : ""; };
      const dl = new Map(ds.allDeadlines.map(x => [String(x.id), x]));
      /* the Archive reasons the canvas app writes */
      const related = {
        gaps: (r.gaps || []).filter(mine).map(x => ({ id: x.id, reason: "Gap: " + (x.title || "") })),
        deadlines: (r.deadlines || []).filter(mine).map(x => {
          const v = dl.get(String(x.id));
          return { id: x.id, reason: "Deadline: " + d2(v ? v.due : x.base) + " " + (x.cadence || "") };
        }),
        flags: (r.flags || []).filter(mine).map(x => ({ id: x.id, reason: "Flag: " + (x.reason || "") })),
        ownership: (r.ownership || []).filter(mine).map(x => ({ id: x.id, reason: `Owner: ${person(x.personId)} (${x.role})` }))
      };
      return a.deleteFunction({ fn, related }, c);
    }, "Function deleted and archived."),
    setOwnership: (fn, rows, msg) => act("own", (a, c) => a.setOwnership({ fn, rows, ...ownershipNow(fn.id) }, c),
      r => (r && r.warning) || msg || "Ownership chain saved."),
    /* "Calendar invite sent to your email", with what was moved or already there */
    addToCalendar: async list => {
      const r = await act("cal", (a, c) => a.addToCalendar({ deadlines: list }, c));
      const sent = (r.added || 0) + (r.moved || 0), extra = [];
      if (r.moved) extra.push(r.moved + " moved to " + (r.moved === 1 ? "its" : "their") + " new date");
      if (r.already) extra.push(r.already + " already on your calendar");
      flash(!sent && r.already ? "Already on your Outlook calendar."
        : (sent === 1 ? "Calendar invite sent to your email" : sent + " calendar invites sent to your email") + (extra.length ? " (" + extra.join(", ") + ")" : "") + ".");
      return r;
    },
    addPerson: person => act("person", (a, c) => a.addPerson({ person }, c), person.name + " added to the Compliance Directory."),
    updatePerson: person => act("person", (a, c) => a.updatePerson({ person }, c), "Saved."),
    deletePerson: person => act("person-del", (a, c) => a.deletePerson({ person, ownershipRowIds: ownershipRowsFor(person) }, c), person.n + " removed from the directory."),
    /* the Directory's Reassign: move the chosen functions' rows from one
       person to another; where the new person already holds that role on the
       function, the old row is removed instead of duplicated */
    reassign: (from, to, fnIds) => act("person-swap", (a, c) => {
      const r = rawRef.current;
      const pick = new Set(fnIds.map(String));
      const isPerson = (o, p) => samePerson(ds.people.find(x => String(x.id) === String(o.personId)), p);
      const rows = (r.ownership || []).filter(o => pick.has(String(o.functionId)) && isPerson(o, from));
      const held = o => (r.ownership || []).some(x => String(x.functionId) === String(o.functionId) && x.role === o.role && isPerson(x, to));
      return a.replacePerson({ from, to, ownershipRowIds: rows.filter(o => !held(o)).map(o => o.id), removeRowIds: rows.filter(held).map(o => o.id) }, c);
    }, () => {
      /* read after the reload: how much the old owner still holds */
      const left = new Set((rawRef.current.ownership || []).filter(o => String(o.personId) === String(from.id)).map(o => String(o.functionId))).size;
      return left === 0 ? from.n + " no longer owns any functions." : `Reassigned. ${left} function(s) still assigned to ${from.n}.`;
    }),
    addRiskArea: name => act("tax", (a, c) => a.addRiskArea({ name }, c), "Risk area created: " + name),
    deleteRiskArea: riskArea => act("tax", (a, c) => a.deleteRiskArea({ riskArea }, c), "Risk area deleted."),
    addDomain: (name, riskAreaId) => act("tax", (a, c) => a.addDomain({ name, riskAreaId }, c), "Domain created: " + name),
    deleteDomain: domain => act("tax", (a, c) => a.deleteDomain({ domain }, c), "Domain deleted."),
    searchPeople: q => adapter.searchPeople ? adapter.searchPeople(q) : Promise.resolve(null),
    refresh: () => loadAll(true).then(() => flash("Refreshed from " + adapter.label + "."))
  }), [act, adapter, ownershipRowsFor, ownershipNow, reload, loadAll, flash]);

  return {
    cfg, adapter, today, status, error, ds, loadedAt, busy, toast, flash,
    viewAs, setViewAs, actingPerson, adminView, fullAccess, adminUi, simulating, realAdmin: cfg.isAdmin, actions, retry: () => loadAll(),
    ensureText
  };
}

/* ================================================================
   CSV and calendar exports
   (from portal/src/ui/exports.js)
   ================================================================ */

/* Exports generated in the browser from what the page has loaded - nothing
   leaves the viewer's machine except the file they download. */


const cell = v => {
  const s = v === null || v === undefined ? "" : (v instanceof Date ? isoDate(v) : String(v));
  return /[",\n\r]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s;
};
const toCsv = (header, rows) => [header, ...rows].map(r => r.map(cell).join(",")).join("\r\n");

function download(name, text, type) {
  // BOM so Excel opens UTF-8 (en dashes, section signs) correctly
  const blob = new Blob([type.startsWith("text/csv") ? "\uFEFF" + text : text], { type });
  const a = document.createElement("a");
  a.href = URL.createObjectURL(blob);
  a.download = name;
  document.body.appendChild(a);
  a.click();
  setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 0);
}

const names = list => list.map(r => r.person.n).join("; ");

/* text: the long text loadText read (ensureText), by function ID, where
   the functions were read without it */
function matrixCsv(ds, text) {
  const tx = f => (text && text.get(lc(f.id))) || f;
  return toCsv(
    ["Function ID", "Compliance Function", "Risk Area", "Domain", "Risk Rating", "Statute", "Citation", "Statute URL",
      "Executive Owner", "Unit Owner", "Compliance Owner", "General Counsel", "Description", "Reporting Requirement",
      "Deadline", "Resource Label", "Resource URL", "Open Gaps", "Flagged", "Additional Links",
      /* a new feature on the preview: live's file ends at Additional Links */
      "Governing Body"],
    ds.fns.map(f => [f.code, f.name, f.topic, f.area, f.risk, f.statute, f.citation, f.statuteUrl,
      names(f.chain.exec), names(f.chain.unit), names(f.chain.compliance), f.counsel ? f.counsel.n : "",
      tx(f).description, tx(f).reporting, tx(f).deadline, f.resourceLabel, f.resourceUrl,
      ds.gaps.filter(g => g.open && String(g.functionId) === String(f.id)).length,
      ds.flags.some(x => String(x.functionId) === String(f.id)) ? "Yes" : "No",
      /* "Type: label <url>", one per line, in their order */
      (f.links || []).map(l => `${l.type}: ${l.label} <${l.url}>`).join("\n"),
      f.governingBody || "Not recorded"]));
}

function gapsCsv(ds, today) {
  return toCsv(
    ["Gap ID", "Summary", "Status", "Severity", "Function", "Risk Area", "Owner", "Opened", "Days Open", "Closed", "Target", "Detail", "Closure Note"],
    ds.gaps.map(g => [g.code, g.title, g.status, g.severity, g.functionName, g.topic, g.owner.n, g.opened,
      g.opened ? Math.round(((g.closed || today) - g.opened) / 86400000) : "", g.closed,
      [g.targetQuarter, g.targetFY].filter(Boolean).join(" "), g.note, g.closeNote]));
}

function ownershipCsv(ds) {
  const rows = [];
  ds.fns.forEach(f => [["Executive Owner", "exec"], ["Unit Owner", "unit"], ["Compliance Owner", "compliance"], ["General Counsel", "counsel"]]
    .forEach(([role, k]) => f.chain[k].forEach(r => rows.push([f.code, f.name, f.topic, role, r.sub || "", r.person.n, r.person.e]))));
  return toCsv(["Function ID", "Compliance Function", "Risk Area", "Role", "Sub-role", "Person", "Email"], rows);
}

/* RFC 5545 all-day events, one per open deadline, titled as the canvas app
   titles the Outlook events it creates ("Compliance deadline: ..."). The
   calendar buttons use it when the CM - Add to calendar flow is not set up
   (calendar.js); the Reporting page offers it as an export. */
function deadlinesIcs(deadlines, host) {
  const esc = s => String(s || "").replace(/\\/g, "\\\\").replace(/;/g, "\\;").replace(/,/g, "\\,").replace(/\r?\n/g, "\\n");
  const day = d => isoDate(d).replace(/-/g, "");
  const next = d => { const x = new Date(d.getTime()); x.setDate(x.getDate() + 1); return x; };
  const stamp = new Date().toISOString().replace(/[-:]/g, "").replace(/\.\d{3}/, "");
  const fold = line => line.length <= 74 ? line : line.match(/.{1,74}/g).join("\r\n ");
  const lines = ["BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//Syracuse University//Compliance Matrix//EN", "CALSCALE:GREGORIAN", "X-WR-CALNAME:Compliance Matrix deadlines"];
  deadlines.filter(d => d.due && d.status !== "Completed").forEach(d => {
    lines.push("BEGIN:VEVENT", "UID:cm-" + String(d.id).replace(/[^A-Za-z0-9-]/g, "") + "-" + day(d.due) + "@" + host, "DTSTAMP:" + stamp,
      "DTSTART;VALUE=DATE:" + day(d.due), "DTEND;VALUE=DATE:" + day(next(d.due)),
      fold("SUMMARY:" + esc("Compliance deadline: " + d.functionName)), fold("DESCRIPTION:" + esc(d.cadence + " \u00B7 Compliance owner: " + d.owner.n)), "END:VEVENT");
  });
  lines.push("END:VCALENDAR");
  return lines.join("\r\n");
}

export {
  shellReadPaths,
  readConfig,
  setSiteTimeZone,
  MON,
  MONTHS,
  toDay,
  today,
  fmtDate,
  dayDiff,
  fiscalQ,
  fiscalTarget,
  addDays,
  addMonths,
  monthDiff,
  isoDate,
  cadenceMonths,
  HOLD_DAYS,
  nextOccurrence,
  recalcDue,
  RISK_COLOR,
  RISK_ORDER,
  RISK_CHOICES,
  normRisk,
  riskRank,
  isSevere,
  levelsPresent,
  LINK_TYPES,
  STATUTE_TYPES,
  RESOURCE_TYPES,
  validLinkUrl,
  byLinkOrder,
  linkProblem,
  linksPlan,
  runLinksSave,
  linksKey,
  ROLE_EXEC,
  ROLE_UNIT,
  ROLE_COMPLIANCE,
  ROLE_COUNSEL,
  ROLE_SUPPORT,
  CHAIN_ROLES,
  SUBROLES,
  NOBODY,
  samePerson,
  deadlineTitle,
  toPerson,
  buildDataset,
  allRows,
  functionsFor,
  roleOn,
  visibleDeadlines,
  antiForgeryToken,
  ApiError,
  webApi,
  webApiImage,
  webApiAll,
  flowUrl,
  isHttpFlow,
  callFlow,
  parseFlowResult,
  ACTION_FORM_PATH,
  recordId,
  afterSubmit,
  missingField,
  fillActionForm,
  submitActionForm,
  ownershipPlan,
  runOwnershipSave,
  SAMPLE_DATA,
  sampleRaw,
  createSampleAdapter,
  LISTS,
  F,
  mapLists,
  createSharePointAdapter,
  DEFAULT_SETS,
  RISK,
  GOVERNING_BODY,
  CADENCE,
  GAP_STATUS,
  ROLE,
  SUB,
  LINK_TYPE,
  ACTION,
  OPTIONAL,
  IMAGES,
  WEBAPI_FIELDS,
  WEBAPI_FIELDS_WITH_OPTIONAL,
  mapTables,
  createDataverseAdapter,
  createAdapter,
  useStore,
  toCsv,
  download,
  matrixCsv,
  gapsCsv,
  ownershipCsv,
  deadlinesIcs
};
