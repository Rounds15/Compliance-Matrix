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

import { webApi, webApiAll, webApiImage, callFlow, flowUrl } from "../transport.js";
import { submitActionForm } from "../actionform.js";
import { toDay, isoDate } from "../../lib/dates.js";
import { ownershipPlan, runOwnershipSave } from "../ownership.js";
import { linksPlan, runLinksSave } from "../links.js";

export const DEFAULT_SETS = {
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
export const RISK = { 100000001: "High", 100000002: "Moderate", 100000003: "Low" };
export const GOVERNING_BODY = { 100000150: "Federal", 100000151: "State", 100000152: "Other" };
export const CADENCE = { 100000010: "Annually", 100000011: "Semiannual", 100000012: "Quarterly", 100000013: "Monthly", 100000014: "Biennial", 100000015: "Ongoing", 100000016: "One-time",
  /* the multi-year options: Every 2 years (111230001) is the same interval as Biennial */
  ...Object.fromEntries([2, 3, 4, 5, 6, 7, 8, 9, 10].map(n => [111230000 + n - 1, `Every ${n} years`])) };
export const GAP_STATUS = { 100000020: "Open", 100000022: "In Progress", 100000021: "Closed" };
export const ROLE = { 100000030: "Executive Owner", 100000031: "Unit Owner", 100000032: "Compliance Owner", 100000033: "General Counsel", 100000034: "Support" };
export const SUB = { 100000040: "Primary", 100000041: "Advisory", 100000042: "Support" };
export const LINK_TYPE = { 100000140: "Statute", 100000141: "Regulation", 100000142: "Guidance", 100000143: "SU Resource" };
const FLAG_CLEARED = 100000051;
const invert = o => Object.fromEntries(Object.entries(o).map(([k, v]) => [v, Number(k)]));
const RISK_CODE = invert(RISK), ROLE_CODE = invert(ROLE), SUB_CODE = invert(SUB), LINK_TYPE_CODE = invert(LINK_TYPE), CADENCE_CODE = invert(CADENCE), GOVERNING_BODY_CODE = invert(GOVERNING_BODY);
/* su_deadlinetype: the reminder flow reads Fixed Recurring and One-time rows */
const DL_TYPE = { fixed: 100000070, ongoing: 100000072, oneTime: 100000074 };
const typeFor = cadence => (cadence === "One-time" ? DL_TYPE.oneTime : cadence === "Ongoing" ? DL_TYPE.ongoing : DL_TYPE.fixed);
const GAP_OPEN = 100000020;
export const ACTION = { completeDeadline: 100000120, reverseDeadline: 100000121, closeGap: 100000122, resolveFlag: 100000123, raiseFlag: 100000124, deleteFunction: 100000125, addToCalendar: 100000126, reopenGap: 100000127 };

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

/* Columns the page reads only where the site has them. su_governingbody is
   not in Dataverse yet: once it is created and added to
   Webapi/su_compliancefunction/fields (WEBAPI_FIELDS_WITH_OPTIONAL), the page
   picks it up. Until then Power Pages refuses a request that names it, so
   the page asks again without it, leaves the governing body out, and
   remembers that for the browser tab (MISSING_KEY). */
export const OPTIONAL = { su_compliancefunction: ["su_governingbody"] };
const MISSING_KEY = "cm-dv-missing-columns";
/* Lookups the fields setting also names by their own name, as live's
   Webapi/su_compliancefunction/fields does (su_riskarea next to
   _su_riskarea_value). The page reads and clears them as _<lookup>_value. */
const ALSO_BY_NAME = { su_compliancefunction: ["su_riskarea", "su_domain", "su_executiveowner", "su_unitowner", "su_complianceowner"] };

/* Columns the page writes but does not read back. */
const WRITE_ONLY = { su_functionownership: ["su_name"] };
/* Image columns, read one row at a time through .../<column>/$value rather
   than in the table's $select, so the page loads without every photo. */
export const IMAGES = { su_compliancedirectory: ["su_photo"] };

/* The value of each table's Webapi/<table>/fields site setting: every column
   the page reads or writes, with a lookup as _<lookup>_value (the form Power
   Pages accepts there; su_riskarea alone is refused). Power Pages refuses a
   request that reads or writes any other column, and no longer accepts "*".
   docs/DATAVERSE-MIGRATION.md, section 5, lists these values. */
export const WEBAPI_FIELDS = Object.fromEntries(Object.entries(SELECT).map(([table, select]) => [table,
  [...new Set([...select.split(",").flatMap(c => {
    const m = /^_(.+)_value$/.exec(c);
    return m && (ALSO_BY_NAME[table] || []).includes(m[1]) ? [m[1], c] : [c];
  }), ...(WRITE_ONLY[table] || []), ...(IMAGES[table] || [])])].join(",")]));
/* the same with each optional column: the value once the column exists */
export const WEBAPI_FIELDS_WITH_OPTIONAL = Object.fromEntries(Object.entries(WEBAPI_FIELDS).map(([table, fields]) => [table,
  [fields, ...(OPTIONAL[table] || [])].join(",")]));

export function mapTables(t) {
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

export function createDataverseAdapter(cfg) {
  /* optional columns this site does not have, as "<table>.<column>" */
  const missing = new Set((() => { try { return JSON.parse(window.sessionStorage.getItem(MISSING_KEY) || "[]"); } catch (e) { return []; } })());
  const has = (table, column) => !missing.has(table + "." + column);
  const selectFor = table => [SELECT[table], ...(OPTIONAL[table] || []).filter(c => has(table, c))].join(",");
  /* a table's rows; a refusal over its optional columns marks them missing */
  async function readTable(table) {
    const optional = (OPTIONAL[table] || []).filter(c => has(table, c));
    try {
      return await webApiAll(`/_api/${set(table)}?$select=${selectFor(table)}`);
    } catch (e) {
      if (!optional.length || (e.status !== 400 && e.status !== 403)) throw e;
      const rows = await webApiAll(`/_api/${set(table)}?$select=${SELECT[table]}`);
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
      const body = {
        su_name: draft.name, su_statute: draft.statute || "", su_citation: draft.citation || "",
        su_statuteurl: draft.statuteUrl || "", su_description: draft.description || "",
        su_reporting: draft.reporting || "", su_deadlinenarrative: draft.deadline || "",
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
