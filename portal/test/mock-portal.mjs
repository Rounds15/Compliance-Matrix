/* A stand-in Power Pages site for end-to-end tests.

   Serves what a real site would, strictly enough to catch mistakes:
     GET  /matrix                  the real web template, rendered with Liquid
     GET  /cm-matrix.{js,css}      the built web files
     GET  /_layout/tokenhtml       an anti-forgery token
     POST /_api/cloudflow/v1.0/trigger/<read|write|admin|find>
                                   the three SharePoint flows, implemented to the
                                   contract in docs/SHAREPOINT-FLOWS.md
     GET  /cm-action/              the CM Portal Action basic form (Insert);
     POST /cm-action/              its postback, which sets Requested By from
                                   the session ("Associate current portal user
                                   on insert") and ignores any field that is
                                   not on the form, then redirects to
     GET  /cm-action-done/?id=     with the new row's ID
     POST /_api/cloudflow/v1.0/trigger/action
     POST /_api/cloudflow/v1.0/trigger/calendar  CM - Add to calendar, run as generated
     POST /flow-http/<action|calendar>?sig=...   the same flows behind an HTTP
                                   trigger (pageTriggers: http), called at
                                   their own URL with no cookies or token, on
                                   a second port (another origin, so the
                                   browser sends a CORS preflight first); a
                                   body that is not application/json is
                                   refused as the trigger's schema refuses it
                                   CM - Process portal action, the Dataverse
                                   flow that writes who-did-it and the archive
                                   (docs/DATAVERSE-MIGRATION.md, section 8)
     *    /_api/<entityset>...     the Power Pages Web API over Dataverse; off
                                   for su_portalaction, as on the site

   Every write is checked against the real column set - the SharePoint lists'
   internal names from the canvas app's metadata (sp-schema.json) and the
   Dataverse schema (dv-schema.json) - with value types, lookup targets, the
   token header, and the member flow's allow-list. A write the real backend
   would reject fails here too. */

import http from "node:http";
import { readFileSync, existsSync } from "node:fs";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";
import { randomUUID } from "node:crypto";
import { Liquid } from "liquidjs";
import { sharepointLists, dataverseTables, CONTACTS, ASSESSMENTS, internalRisk, universityRisk } from "./fixtures.mjs";
import { loadFlows, runFlow, dataverseConnector, usersConnector, outlookConnector } from "./flow-runner.mjs";
import { WEBAPI_FIELDS, WEBAPI_FIELDS_WITH_OPTIONAL } from "../src/data/adapters/dataverse.js";
import { makeFetchXml } from "./mock-fetchxml.mjs";

const HERE = dirname(fileURLToPath(import.meta.url));
const DIST = join(HERE, "..", "dist");
/* the separate-pages build (manual-setup/), served when startPortal({ pages: true }) */
const MS = join(HERE, "..", "..", "manual-setup");
/* each web file's parent page, from the README's web files table: "" for
   Home (served at /name), else the parent's partial URL (/parent/name) */
const msParents = () => {
  const readme = readFileSync(join(MS, "README.md"), "utf8"), out = {};
  for (const row of readme.matchAll(/^\| (`[^|]+`) \| `web-files\/[^`]*` [^|]*\| (Home|CM Assets) \|/gm))
    for (const [, n] of row[1].matchAll(/`([^`]+)`/g)) out[n] = row[2] === "Home" ? "" : "cm-assets";
  return out;
};
const MS_TYPES = { js: "text/javascript", css: "text/css", png: "image/png", svg: "image/svg+xml", woff2: "font/woff2" };
/* the preview site's pages: address, folder in manual-setup/pages, administrators only */
const MS_PAGES = {
  "/": "home", "/browse/": "browse", "/browse/functions/": "functions", "/browse/deadlines/": "deadlines",
  "/browse/directory/": "directory", "/risk/": "risk-and-reporting", "/risk/gaps/": "gap-tracker", "/risk/dashboard/": "risk-dashboard",
  "/risk/reports/": "reports", "/risk/flags/": "flagged-for-review", "/executive-team/": "executive-team", "/function/": "function-detail",
  "/definitions/": "definitions", "/print/": "print", "/getting-started/": "getting-started",
  /* pages of the site that are not Matrix pages (null: a stand-in body):
     Profile, and the starter site's default Access Denied page, which the
     Access Denied site marker points at */
  "/profile": null, "/access-denied/": null
};
const MS_ADMIN_ONLY = ["/risk/dashboard/", "/risk/reports/", "/risk/flags/"];
const SP_SCHEMA = JSON.parse(readFileSync(join(HERE, "sp-schema.json"), "utf8"));
const DV_SCHEMA = JSON.parse(readFileSync(join(HERE, "dv-schema.json"), "utf8"));
const TOKEN = "mock-antiforgery-token";
const FLOWS = loadFlows();

const READ_LISTS = ["Risk Areas", "Domains", "Compliance Directory", "Compliance Functions", "Accountability Structure", "Deadlines", "Flags List", "Gap List"];
const MEMBER_OPS = ["create|Flags List", "create|Gap List", "create|Archive", "update|Deadlines", "update|Gap List"];
const MEMBER_DEADLINE_FIELDS = ["field_4", "field_5", "field_6", "field_7"];
const MEMBER_GAP_FIELDS = ["field_13", "field_14", "ClosedById"];

/* web templates the matrix template includes, by name, as Power Pages finds them */
const liquid = new Liquid({ templates: { "CM Sign In": readFileSync(join(DIST, "cm-sign-in.webtemplate.liquid"), "utf8") } });
liquid.registerFilter("url_escape", v => encodeURIComponent(String(v ?? "")));
/* Power Pages' replace and replace_first read their first argument as a
   regular expression (replace: "|", " " puts a space between every letter),
   so the mock does too; remove and remove_first stay plain text. */
liquid.registerFilter("replace", (v, a, b) => String(v ?? "").replace(new RegExp(String(a ?? ""), "g"), String(b ?? "")));
liquid.registerFilter("replace_first", (v, a, b) => String(v ?? "").replace(new RegExp(String(a ?? "")), String(b ?? "")));
/* {% fetchxml name %}...{% endfetchxml %}: the query is rendered and kept,
   and the result is what the page's context offers as __fetchxml, the way
   Power Pages answers within the viewer's table permissions */
liquid.registerTag("fetchxml", {
  parse(token, remain) {
    this.name = token.args.trim();
    this.tpl = [];
    const stream = this.liquid.parser.parseStream(remain);
    stream.on("tag:endfetchxml", () => stream.stop()).on("template", t => this.tpl.push(t))
      .on("end", () => { throw new Error("fetchxml not closed"); });
    stream.start();
  },
  * render(ctx) {
    const xml = yield this.liquid.renderer.renderTemplates(this.tpl, ctx);
    const answer = ctx.getSync(["__fetchxml"]);
    if (answer) answer.queries.push(xml);
    ctx.bottom()[this.name] = { results: { entities: answer ? answer.rows(xml) : [] } };
  }
});

export async function startPortal({ backend = "sharepoint", admin = true, user = { email: "cruiz@syr.edu", name: "Camila Ruiz" }, settings: extra = {}, formWithout = null, formDone = null, webApiOff = [], refuse = [], readOnly = false, assessments = false, tokenFail = false, webRoleMembers = null, pages = false, navWithoutHome = false, governingBody = !pages, promoted = false, aggregateShape = "record" } = {}) {
  /* Webapi/<table>/fields: governingBody false is a site without su_governingbody
     in it (the preview today), so the page has to ask again without it */
  const FIELDS = governingBody ? WEBAPI_FIELDS_WITH_OPTIONAL : WEBAPI_FIELDS;
  const sp = sharepointLists();
  const dv = dataverseTables();
  /* assessments: the 9 assessments with their current figures, and the open
     I-9 gap (601) as one of Revenue Share's missing controls */
  if (assessments) {
    const LEVEL = { High: 100000001, Moderate: 100000002, Low: 100000003 };
    dv.su_assessments = ASSESSMENTS.map(a => {
      const i = internalRisk(a.su_keycontrolsmissing, a.su_frequencyband), u = universityRisk(i, a.su_externalrisk);
      return { ...a, su_opencontrolgaps: a.su_keycontrolsmissing, su_internalriskcurrent: i, su_universityriskcurrent: u || null, su_risk: LEVEL[u] ?? null };
    });
    Object.assign(dv.su_compliancegaps.find(g => g.su_compliancegapid === "00000000-0000-4000-8000-000000000601"),
      { _su_assessment_value: "00000000-0000-4000-8000-000000001109", su_gapsource: "Assessment" });
  }
  const log = [];
  const fail = (res, status, msg) => { res.writeHead(status, { "Content-Type": "application/json" }); res.end(JSON.stringify({ error: { message: msg } })); };
  const body = req => new Promise(r => { let b = ""; req.on("data", c => b += c); req.on("end", () => r(b)); });

  const settings = {
    "ComplianceMatrix/Backend": backend,
    "ComplianceMatrix/Flow/Read": "/_api/cloudflow/v1.0/trigger/read",
    "ComplianceMatrix/Flow/Write": "/_api/cloudflow/v1.0/trigger/write",
    "ComplianceMatrix/Flow/AdminWrite": "/_api/cloudflow/v1.0/trigger/admin",
    "ComplianceMatrix/Flow/FindPerson": "/_api/cloudflow/v1.0/trigger/find",
    "ComplianceMatrix/Flow/Action": "/_api/cloudflow/v1.0/trigger/action",
    "ComplianceMatrix/Flow/Calendar": "/_api/cloudflow/v1.0/trigger/calendar",
    "ComplianceMatrix/CacheMinutes": "0",
    "ComplianceMatrix/PageUrl": "/matrix/",
    ...extra
  };
  const template = readFileSync(join(DIST, "compliance-matrix.webtemplate.liquid"), "utf8");
  const siteHeader = readFileSync(join(DIST, "site-header.webtemplate.liquid"), "utf8");
  const siteFooter = readFileSync(join(DIST, "site-footer.webtemplate.liquid"), "utf8");
  /* the site's navigation, as Design Studio's Pages workspace keeps it: a web
     link set with a link that has child links, one that shows its child
     pages, and the matrix itself (which the header does not repeat) */
  const weblinks = { Default: { weblinks: [
    { name: "Home", url: "/", weblinks: [] },
    { name: "Compliance Matrix", url: "/matrix/", weblinks: [] },
    { name: "Policies and Training", url: "/policies/", description: "Required training", weblinks: [
      { name: "Annual training", url: "/policies/annual/", description: "Who must complete it" },
      { name: "Conflict of interest", url: "/policies/coi/" }] },
    { name: "Resources", url: "/resources/", display_page_child_links: true, weblinks: [] },
    { name: "Contact", url: "/contact/", weblinks: [] }] } };
  const sitemap = { "/resources/": { children: [{ title: "Forms", url: "/resources/forms/", description: "<p>Every form the office uses</p>" }] } };
  const contactId = user ? (user.contactId || CONTACTS[String(user.email).toLowerCase()] || "c0ffee00-0000-4000-8000-000000000001") : null;
  const userCtx = () => (user ? { emailaddress1: user.email, fullname: user.name, id: contactId, roles: admin ? ["Authenticated Users", "Administrators"] : ["Authenticated Users"] } : null);

  /* ---------------- SharePoint: value checks per column kind ---------------- */
  const checkSpFields = (list, fields, op) => {
    const cols = SP_SCHEMA[list];
    if (!cols) return `No list named '${list}'`;
    for (const [k, v] of Object.entries(fields || {})) {
      if (k === "__metadata") continue;
      const kind = cols[k];
      if (!kind) return `Column '${k}' does not exist on '${list}'`;
      const ok = v === null
        || (kind === "text" && typeof v === "string")
        || (kind === "choice" && typeof v === "string")
        || (kind === "lookup" && Number.isInteger(v))
        || (kind === "number" && typeof v === "number")
        || (kind === "bool" && typeof v === "boolean")
        || (kind === "date" && typeof v === "string" && !isNaN(Date.parse(v)))
        || (kind === "url" && typeof v === "object" && v.__metadata && v.__metadata.type === "SP.FieldUrlValue" && typeof v.Url === "string");
      if (!ok) return `'${list}'.${k} is ${kind}; got ${JSON.stringify(v)}`;
      if (kind === "lookup" && v !== null) {
        const target = { FunctionId: "Compliance Functions", PersonId: "Compliance Directory", RiskAreaId: "Risk Areas", DomainId: "Domains",
          FlaggedById: "Compliance Directory", ResponsiblePersonId: "Compliance Directory", ClosedById: "Compliance Directory", CompletedById: "Compliance Directory" }[k];
        if (target && !sp[target].some(r => r.Id === v)) return `'${list}'.${k} points at missing ${target} item ${v}`;
      }
    }
    if (op === "create" && list !== "Archive" && !fields.Title) return `'${list}' needs a Title`;
    return null;
  };

  function runOps(ops, member) {
    const results = [];
    for (const o of ops) {
      if (member) {
        if (!MEMBER_OPS.includes(o.op + "|" + o.list)) throw new Error(`Not allowed for members: ${o.op} on ${o.list}`);
        /* the member flow rebuilds a deadline update from the four completion
           columns only (docs/SHAREPOINT-FLOWS.md, section 3) */
        if (o.list === "Deadlines") o.fields = Object.fromEntries(MEMBER_DEADLINE_FIELDS.map(k => [k, (o.fields || {})[k] ?? null]));
        /* and a gap update as a closure: status Closed plus the closure columns */
        if (o.op === "update" && o.list === "Gap List") o.fields = { field_2: "Closed", ...Object.fromEntries(MEMBER_GAP_FIELDS.map(k => [k, (o.fields || {})[k] ?? null])) };
      }
      const rows = sp[o.list];
      if (!rows) throw new Error(`No list named '${o.list}'`);
      if (o.op !== "delete") { const e = checkSpFields(o.list, o.fields, o.op); if (e) throw new Error(e); }
      if (o.op === "create") {
        const Id = Math.max(0, ...rows.map(r => r.Id)) + 1;
        rows.push({ Id, ...unwrap(o.fields), Created: new Date().toISOString() });
        results.push({ id: Id });
      } else {
        const row = rows.find(r => r.Id === o.id);
        if (!row) throw new Error(`Item ${o.id} does not exist in '${o.list}'`);
        if (o.op === "update") Object.assign(row, unwrap(o.fields));
        else rows.splice(rows.indexOf(row), 1);
        results.push({ id: o.id });
      }
    }
    return results;
  }
  /* SharePoint returns a hyperlink as {Description, Url} without the metadata */
  const unwrap = f => Object.fromEntries(Object.entries(f).map(([k, v]) => [k, v && v.__metadata ? { Description: v.Description, Url: v.Url } : v]));

  /* ---------------- CM - Process portal action ----------------
     The generated flow itself (solution/src/Workflows), run by
     flow-runner.mjs over these tables. The signed-in contact holds the
     administrator web role when the session is an administrator's. */
  const ADMIN_ROLE = "Administrators", ROLE_REL = "powerpagecomponent_mspp_webrole_contact";
  const contactRows = [...new Set([...Object.values(CONTACTS), contactId].filter(Boolean))].map(id => ({
    contactid: id, fullname: id === contactId && user ? user.name : "Contact",
    [ROLE_REL]: ["Authenticated Users", ...(id === contactId && admin ? [ADMIN_ROLE] : [])] }));
  const outlook = outlookConnector();
  const dataverse = dataverseConnector({ dv, schema: DV_SCHEMA, contacts: contactRows, roleRelationship: ROLE_REL });
  function processAction(requestText, flowName = "CM - Process portal action") {
    const r = runFlow(FLOWS[flowName], { trigger: { body: { text: requestText } }, dataverse, users: usersConnector([]), outlook });
    if (!r.response) throw new Error(flowName + " ended without replying: " + r.status);
    return r.response.body;
  }
  const FLOW_OF = { action: "CM - Process portal action", calendar: "CM - Add to calendar" };
  const httpFlow = name => FLOWS[FLOW_OF[name]] && Object.values(FLOWS[FLOW_OF[name]].properties.definition.triggers)[0].kind === "Http";
  /* a flow behind "When an HTTP request is received", as Power Automate runs
     it: the preflight answered for any origin, the body parsed only when it
     is sent as application/json and checked against the trigger's schema,
     then the reply and headers its Response action gives */
  const CORS = { "Access-Control-Allow-Origin": "*" };
  async function httpTriggered(name, req, res, url) {
    const refuse = (status, msg) => { res.writeHead(status, { "Content-Type": "application/json", ...CORS }); res.end(JSON.stringify({ error: { code: "TriggerInputSchemaMismatch", message: msg } })); };
    if (req.method === "OPTIONS") {
      log.push({ preflight: name, headers: req.headers["access-control-request-headers"] || "" });
      res.writeHead(200, { ...CORS, "Access-Control-Allow-Methods": "POST", "Access-Control-Allow-Headers": req.headers["access-control-request-headers"] || "" });
      return res.end();
    }
    if (url.searchParams.get("sig") !== "test-signature") return refuse(401, "The request must be authenticated.");
    if (!httpFlow(name)) return refuse(404, "This flow does not have an HTTP trigger.");
    const raw = await body(req);
    const json = /^application\/json\b/i.test(req.headers["content-type"] || "");
    let parsed = raw;
    if (json) { try { parsed = JSON.parse(raw); } catch (e) { return refuse(400, "The request body is not valid JSON."); } }
    log.push({ flow: name, http: true, contentType: req.headers["content-type"], cookie: !!req.headers.cookie,
      token: !!req.headers["__requestverificationtoken"], request: (() => { try { return JSON.parse(raw); } catch (e) { return raw; } })() });
    const schema = Object.values(FLOWS[FLOW_OF[name]].properties.definition.triggers)[0].inputs.schema;
    const typeOf = v => (v === null ? "Null" : Array.isArray(v) ? "Array" : typeof v === "object" ? "Object" : typeof v === "string" ? "String" : typeof v === "number" ? "Number" : "Boolean");
    if (schema && schema.type === "object" && typeOf(parsed) !== "Object")
      return refuse(400, "Invalid type. Expected Object but got " + typeOf(parsed) + ".");
    const r = runFlow(FLOWS[FLOW_OF[name]], { trigger: { body: parsed }, dataverse, users: usersConnector([]), outlook });
    if (!r.response) return fail(res, 502, FLOW_OF[name] + " ended without replying: " + r.status);
    res.writeHead(r.response.statusCode || 200, { ...(r.response.headers || {}), "Content-Type": "application/json" });
    return res.end(JSON.stringify(r.response.body));
  }

  async function flow(name, req, res) {
    const raw = await body(req);
    let request, requestText;
    try { requestText = JSON.parse(JSON.parse(raw).eventData).request; request = JSON.parse(requestText); }
    catch (e) { return fail(res, 400, "Body must be {eventData: '{\"request\": \"<json>\"}'}"); }
    log.push({ flow: name, request });
    const reply = obj => { res.writeHead(200, { "Content-Type": "application/json" }); res.end(JSON.stringify({ result: JSON.stringify(obj) })); };
    if (name === "admin" && !admin) return fail(res, 403, "This flow is not available to your web role.");
    try {
      if (name === "read") {
        if (!READ_LISTS.includes(request.list)) return reply({ ok: false, error: "List not allowed: " + request.list });
        const rows = sp[request.list];
        // page Accountability Structure two rows at a time, to prove the client follows `next`
        const size = request.list === "Accountability Structure" ? 2 : 5000;
        const start = request.next ? Number(String(request.next).split(":")[1]) : 0;
        const next = start + size < rows.length ? "page:" + (start + size) : "";
        return reply({ ok: true, items: rows.slice(start, start + size), next });
      }
      if (name === "find") {
        const q = String(request.q || "").toLowerCase();
        const users = [{ displayName: "Priya Raghavan", mail: "praghavan@syr.edu", jobTitle: "Director of Export Control", department: "Office of Research" }];
        return reply({ ok: true, users: users.filter(u => (u.displayName + u.mail).toLowerCase().includes(q)) });
      }
      if (name === "action" || name === "calendar") {
        const out = processAction(requestText, name === "calendar" ? "CM - Add to calendar" : undefined);
        res.writeHead(200, { "Content-Type": "application/json" }); return res.end(JSON.stringify(out));
      }
      return reply({ ok: true, results: runOps(request.ops || [], name === "write") });
    } catch (e) {
      return reply({ ok: false, error: e.message });
    }
  }

  /* ---------------- Dataverse Web API ---------------- */
  const tableOfSet = set => Object.entries(DV_SCHEMA).find(([, t]) => t.set === set);
  const idOf = s => (/\(([0-9a-f-]{36})\)/i.exec(s) || [])[1];

  function checkDvBody(tableName, b) {
    const t = DV_SCHEMA[tableName];
    for (const [k, v] of Object.entries(b)) {
      if (k.endsWith("@odata.bind")) {
        const nav = k.replace("@odata.bind", "");
        const col = t.columns[nav];
        if (!col || !col.startsWith("lookup:")) return `${tableName} has no lookup named ${nav}`;
        const target = col.slice(7);
        const m = /^\/([a-z_]+)\(([0-9a-f-]{36})\)$/i.exec(String(v));
        if (!m) return `${k} must be /<entityset>(<guid>), got ${v}`;
        if (target === "contact") {
          if (m[1] !== "contacts") return `${k} must bind to contacts, got ${m[1]}`;
          if (!Object.values(CONTACTS).includes(m[2]) && m[2] !== contactId) return `${k} points at a missing contact`;
          continue;
        }
        if (target !== "systemuser" && m[1] !== DV_SCHEMA[target].set) return `${k} must bind to ${DV_SCHEMA[target].set}, got ${m[1]}`;
        if (target !== "systemuser" && !dv[m[1]].some(r => r[target + "id"] === m[2])) return `${k} points at a missing ${target}`;
        continue;
      }
      const col = t.columns[k];
      if (!col) return `${tableName} has no column ${k}`;
      if (col.startsWith("lookup:")) return `${k} is a lookup; set it with ${k}@odata.bind`;
      if (v !== null && col === "Choice" && !Number.isInteger(v)) return `${k} is a choice; send the integer code`;
      if (v !== null && col === "Boolean" && typeof v !== "boolean") return `${k} is a yes/no column`;
      if (v !== null && col === "DateTime" && !/^\d{4}-\d{2}-\d{2}/.test(v)) return `${k} needs an ISO date`;
    }
    return null;
  }
  const applyDv = (tableName, row, b) => {
    for (const [k, v] of Object.entries(b)) {
      if (k.endsWith("@odata.bind")) row["_" + k.replace("@odata.bind", "") + "_value"] = idOf(v);
      else row[k] = v;
    }
  };

  async function webApi(req, res, url) {
    const m = /^\/_api\/([a-z_]+)(?:\(([0-9a-f-]{36})\))?(?:\/([a-z_]+)\/\$ref)?(?:\/([a-z_]+)\/\$value)?$/i.exec(url.pathname);
    if (!m) return fail(res, 404, "Unknown Web API path " + url.pathname);
    const [, set, id, nav, image] = m;
    const entry = tableOfSet(set);
    if (!entry) return fail(res, 404, `Resource not found for the segment '${set}'.`);
    const [tableName, t] = entry;
    if (set === "su_portalactions") return fail(res, 403, "The Web API is not enabled for su_portalaction (no Webapi/su_portalaction/enabled site setting).");
    /* a table without Webapi/<table>/enabled answers 404, as Power Pages does */
    if (webApiOff.includes(tableName)) return fail(res, 404, `Resource not found for the segment '${set}'.`);
    /* Webapi/<table>/fields: only the listed columns may be read or written */
    const allowed = new Set(String(FIELDS[tableName] || "").split(","));
    /* lookups are listed as _<lookup>_value, which covers reading the lookup
       and setting or clearing it (su_<lookup>@odata.bind, .../su_<lookup>/$ref) */
    const asListed = c => (c.endsWith("@odata.bind") ? "_" + c.slice(0, -11) + "_value" : c);
    const notListed = cols => cols.map(asListed).find(c => !allowed.has(c));
    if (req.method === "GET") {
      const bad = notListed((url.searchParams.get("$select") || "").split(",").filter(Boolean));
      if (bad) return fail(res, 403, `Attribute ${bad} in table ${tableName} is not enabled for Web Api.`);
    }
    if (nav && !allowed.has("_" + nav + "_value")) return fail(res, 403, `Attribute ${nav} in table ${tableName} is not enabled for Web Api.`);
    /* an image column's thumbnail: the bytes, or 204 when the row has none */
    if (image) {
      if (req.method !== "GET" || !id) return fail(res, 405, "Only GET of one row's image is modelled");
      if (!allowed.has(image)) return fail(res, 403, `Attribute ${image} in table ${tableName} is not enabled for Web Api.`);
      if (t.columns[image] !== "Image") return fail(res, 400, `${image} is not an image column`);
      const row = dv[set].find(r => r[t.id] === id.toLowerCase());
      if (!row) return fail(res, 404, `${tableName} With Id = ${id} Does Not Exist`);
      log.push({ api: "GET " + url.pathname });
      if (!row[image]) { res.writeHead(204); return res.end(); }
      const bytes = Buffer.from(row[image], "base64");
      res.writeHead(200, { "Content-Type": "application/octet-stream", "Content-Length": bytes.length });
      return res.end(bytes);
    }
    const rows = dv[set];
    if (req.method !== "GET" && req.headers["__requestverificationtoken"] !== TOKEN) return fail(res, 403, "Missing or invalid anti-forgery token");
    log.push({ api: req.method + " " + url.pathname + url.search });
    if (req.method === "GET") {
      const select = (url.searchParams.get("$select") || "").split(",").filter(Boolean);
      for (const c of select) {
        const lk = /^_([a-z_]+)_value$/.exec(c);
        if (c !== t.id && !t.columns[c] && !(lk && String(t.columns[lk[1]] || "").startsWith("lookup:")) && c !== "statecode")
          return fail(res, 400, `Could not find a property named '${c}' on type 'Microsoft.Dynamics.CRM.${tableName}'.`);
      }
      /* CM Read gaps reaches a gap through its function (Parent scope), so
         only administrators read a gap that has no function */
      const visible0 = set === "su_compliancegaps" && !admin ? rows.filter(r => r._su_function_value) : rows;
      /* only the columns asked for, as Power Pages answers */
      const pick = r => (select.length ? Object.fromEntries(Object.entries(r).filter(([k]) => k === t.id || select.includes(k))) : r);
      /* one row by its ID */
      if (id) {
        const row = visible0.find(r => String(r[t.id]) === id);
        if (!row) return fail(res, 404, "Not found");
        res.writeHead(200, { "Content-Type": "application/json" });
        return res.end(JSON.stringify(pick(row)));
      }
      const visible = visible0.map(pick);
      const size = set === "su_functionownerships" ? 1 : 5000;
      const skip = Number(url.searchParams.get("$skiptoken") || 0);
      const page = visible.slice(skip, skip + size);
      const out = { value: page };
      if (skip + size < visible.length) { const n = new URL(url); n.searchParams.set("$skiptoken", String(skip + size)); out["@odata.nextLink"] = n.pathname + n.search; }
      res.writeHead(200, { "Content-Type": "application/json" });
      return res.end(JSON.stringify(out));
    }
    /* The table permissions in docs/DATAVERSE-MIGRATION.md, section 5: owners
       may log a gap; administrators edit the matrix directly; nobody writes
       the archive or a who-did-it column from the browser (the action flow
       does). Portal actions are created by the basic form only: the Web API
       is not enabled for su_portalaction. */
    if (set === "su_archives") return fail(res, 403, "No table permission for this operation.");
    /* readOnly: the preview site, whose table permissions allow reading only */
    if (readOnly) return fail(res, 403, "No table permission for this operation.");
    const ownerMay = req.method === "POST" && set === "su_compliancegaps";
    if (!admin && !ownerMay) return fail(res, 403, "No table permission for this operation.");
    if (req.method === "DELETE" && nav) {
      const row = rows.find(r => r[t.id] === id); if (!row) return fail(res, 404, "Row not found");
      row["_" + nav + "_value"] = null; res.writeHead(204); return res.end();
    }
    if (req.method === "DELETE") {
      const i = rows.findIndex(r => r[t.id] === id); if (i < 0) return fail(res, 404, "Row not found");
      rows.splice(i, 1);
      /* the schema cascades deletes from a function to its children */
      if (tableName === "su_compliancefunction")
        for (const s of ["su_compliancedeadlines", "su_compliancegaps", "su_functionownerships", "su_functionflags"])
          dv[s] = dv[s].filter(r => r._su_function_value !== id);
      res.writeHead(204); return res.end();
    }
    const b = JSON.parse(await body(req) || "{}");
    const unlisted = notListed(Object.keys(b));
    if (unlisted) return fail(res, 403, `Attribute ${unlisted} in table ${tableName} is not enabled for Web Api.`);
    const err = checkDvBody(tableName, b);
    if (err) return fail(res, 400, err);
    const serverOnly = ["su_completedby", "su_closedby", "su_clearedby", "su_flaggedby"].find(c => (c + "@odata.bind") in b || c in b);
    if (serverOnly) return fail(res, 403, `${serverOnly} is written by the portal action flow, not the browser.`);
    /* a request the test asks the site to refuse, e.g. "POST su_functionownerships" */
    if (refuse.includes(req.method + " " + set)) return fail(res, 403, "Refused for the test: " + req.method + " " + set);
    if (req.method === "POST") {
      const row = { [t.id]: randomUUID() }; applyDv(tableName, row, b);
      /* su_functionownership's alternate key: one row per function, person and role */
      if (tableName === "su_functionownership" && rows.some(r => r._su_function_value === row._su_function_value && r._su_person_value === row._su_person_value && r.su_role === row.su_role))
        return fail(res, 412, "A record with matching key values already exists.");
      rows.push(row);
      res.writeHead(204, { entityid: row[t.id], "OData-EntityId": `/_api/${set}(${row[t.id]})` }); return res.end();
    }
    if (req.method === "PATCH") {
      const row = rows.find(r => r[t.id] === id); if (!row) return fail(res, 404, "Row not found");
      applyDv(tableName, row, b); res.writeHead(204); return res.end();
    }
    return fail(res, 405, "Method not allowed");
  }

  /* ---------------- CM Portal Action basic form ----------------
     Power Pages renders a basic form as an ASP.NET postback form: each field
     has the column's logical name as its ID and a long control path as its
     name, a lookup is a hidden ID plus _name and _entityname, and Submit is
     #InsertButton. Only the form's own columns are read from a postback. */
  const FORM_PREFIX = "ctl00$ContentContainer$EntityFormControl$EntityFormView$";
  const FORM_LOOKUPS = { su_function: "su_compliancefunction", su_deadline: "su_compliancedeadline", su_gap: "su_compliancegap", su_flag: "su_functionflag" };
  const ACTION_TYPES = { 100000120: "Complete deadline", 100000121: "Reverse completion", 100000122: "Close gap", 100000123: "Resolve flag", 100000124: "Raise flag", 100000125: "Delete function", 100000126: "Add to calendar", 100000127: "Reopen gap" };
  const esc = v => String(v ?? "").replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);
  /* formWithout "form": the page shows the notice Power Pages puts in place
     of a basic form the visitor's web role cannot create with */
  const formPage = (errors = []) => formWithout === "form" ? "<!DOCTYPE html><html><head><meta charset=utf-8><title>CM Action</title></head><body>" +
    `<div class="alert alert-block alert-danger"><span class="fa fa-lock"></span> You don't have the appropriate permissions.</div></body></html>` :
    "<!DOCTYPE html><html><head><meta charset=utf-8><title>CM Action</title></head><body>" +
    `<form method="post" action="/cm-action/" id="content_form">` +
    `<input type="hidden" name="__RequestVerificationToken" value="${TOKEN}">` +
    `<div id="ValidationSummaryEntityFormView" class="validation-summary">${errors.map(esc).join(" ")}</div>` +
    (formWithout === "su_name" ? "" : `<input type="text" id="su_name" name="${FORM_PREFIX}su_name">`) +
    `<select id="su_action" name="${FORM_PREFIX}su_action"><option value=""></option>${Object.entries(ACTION_TYPES).map(([v, l]) => `<option value="${v}">${l}</option>`).join("")}</select>` +
    (formWithout === "su_reason" ? "" : `<textarea id="su_reason" name="${FORM_PREFIX}su_reason"></textarea>`) +
    Object.keys(FORM_LOOKUPS).map(c => `<input type="text" id="${c}_name" readonly><input type="hidden" id="${c}" name="${FORM_PREFIX}${c}"><input type="hidden" id="${c}_entityname" name="${FORM_PREFIX}${c}_entityname">`).join("") +
    `<input type="submit" id="InsertButton" name="${FORM_PREFIX}InsertButton" value="Submit">` +
    "</form>" +
    /* formWithout "late": the fields are added by script after the page
       loads, as with form fill assistance on */
    (formWithout === "late" ? `<script>(() => { const f = document.getElementById("content_form"), t = document.createElement("template");` +
      `t.innerHTML = f.innerHTML; f.innerHTML = ""; setTimeout(() => f.append(t.content), 1500); })();</script>` : "") +
    "</body></html>";

  async function actionForm(req, res) {
    /* formWithout "signin": the page's permissions leave this person out, so
       Power Pages sends them to sign in */
    if (!user || formWithout === "signin") { res.writeHead(302, { Location: "/SignIn?returnUrl=%2Fcm-action%2F" }); return res.end(); }
    const html = (status, errors) => { res.writeHead(status, { "Content-Type": "text/html; charset=utf-8" }); res.end(formPage(errors)); };
    if (req.method === "GET") return html(200, []);
    if (req.method !== "POST") return fail(res, 405, "Method not allowed");
    const posted = new URLSearchParams(await body(req));
    if (posted.get("__RequestVerificationToken") !== TOKEN) return html(403, ["Your session has expired. Reload the page."]);
    /* the form's columns only, by control name; anything else is ignored */
    const f = {};
    for (const [k, v] of posted) if (k.startsWith(FORM_PREFIX)) f[k.slice(FORM_PREFIX.length)] = v;
    const errors = [];
    if (!String(f.su_name || "").trim()) errors.push("Action is a required field.");
    if (!ACTION_TYPES[f.su_action]) errors.push("Action Type is a required field.");
    const row = { su_portalactionid: randomUUID(), su_name: String(f.su_name || "").slice(0, 400), su_action: Number(f.su_action), su_reason: f.su_reason || "",
      _su_requestedby_value: contactId };
    for (const [col, table] of Object.entries(FORM_LOOKUPS)) {
      if (!f[col]) continue;
      if (f[col + "_entityname"] !== table) { errors.push(`${col} must be a ${table}.`); continue; }
      if (!dv[DV_SCHEMA[table].set].some(r => r[table + "id"] === f[col])) { errors.push(`${col} points at a missing ${table}.`); continue; }
      row["_" + col + "_value"] = f[col];
    }
    log.push({ form: "cm-action", fields: Object.keys(f).filter(k => k !== "InsertButton" && f[k] !== "").sort() });
    if (errors.length) return html(200, errors);
    /* formDone "stay": the site refuses with a plain alert and stays on the
       form; "noid": it saves but redirects without the record ID; "braces":
       it passes the ID in braces */
    if (formDone === "stay") { res.writeHead(200, { "Content-Type": "text/html; charset=utf-8" });
      return res.end(`<!DOCTYPE html><html><head><title>CM Action</title></head><body><div class="alert alert-danger" role="alert">Permission denied for the Compliance Function.</div></body></html>`.replace("alert-danger", "alert-info")); }
    dv.su_portalactions.push(row);
    if (formDone === "noid") { res.writeHead(302, { Location: "/cm-action-done/" }); return res.end(); }
    res.writeHead(302, { Location: "/cm-action-done/?id=" + (formDone === "braces" ? "{" + row.su_portalactionid.toUpperCase() + "}" : row.su_portalactionid) });
    return res.end();
  }

  /* the template's fetchxml for the administrator web role's members. With
     the site's CM Self permission on contact, Power Pages returns only the
     signed-in contact; webRoleMembers stands for a site where
     administrators can read contacts */
  const runFetchXml = makeFetchXml({ dv, schema: DV_SCHEMA, aggregateShape });
  const fetchxml = {
    queries: [],
    rows: xml => {
      const roleQuery = /link-entity name="powerpagecomponent_mspp_webrole_contact"[\s\S]*value="Administrators"/.test(xml);
      if (roleQuery) {
        const members = webRoleMembers || (user && admin ? [user.email] : []);
        return members.map(e => ({ emailaddress1: e }));
      }
      /* the Matrix tables: the small fetchxml engine over the mock's rows */
      return runFetchXml(xml);
    }
  };
  /* manual-setup: Main navigation as Design Studio keeps it (pages with
     subpages), with the pages the viewer cannot open left out, as Power
     Pages leaves them out */
  const pagesNav = () => {
    const can = u => admin || !MS_ADMIN_ONLY.includes(u);
    const kids = list => list.filter(([, u]) => can(u)).map(([name, url]) => ({ name, url, weblinks: [] }));
    return { Default: { weblinks: [
      ...(navWithoutHome ? [] : [{ name: "Home", url: "/", weblinks: [] }]),
      { name: "Browse", url: "/browse/", weblinks: kids([["Compliance Functions", "/browse/functions/"], ["Deadlines", "/browse/deadlines/"], ["Directory", "/browse/directory/"]]) },
      { name: "Risk and Reporting", url: "/risk/", weblinks: kids([["Gap Tracker", "/risk/gaps/"], ["Risk Dashboard", "/risk/dashboard/"], ["Reports", "/risk/reports/"], ["Flagged Items", "/risk/flags/"]]) },
      { name: "Executive Team", url: "/executive-team/", weblinks: [] }] } };
  };
  const pagesRoute = async (url, res) => {
    /* a stand-in for the default Power Pages theme (bootstrap and theme.css,
       linked in the page head): its body font is Arial, and it beats the
       Matrix's own body rule, as the real theme does on the preview site */
    if (url.pathname === "/theme.css") {
      res.writeHead(200, { "Content-Type": "text/css" });
      return res.end("html body { font-family: Arial, Helvetica, sans-serif; font-size: 14px; color: #333; }\nh1, h2, h3, h4, h5, h6 { font-family: Arial, Helvetica, sans-serif; }\n");
    }
    /* and the Design Studio Styling theme, which gives links their own font,
       and Arial to paragraphs (seen on the preview site, for example Function
       Detail's "What the obligation is"); the stand-in also covers the other
       text elements cm-matrix.css guards */
    if (url.pathname === "/portalbasictheme.css") {
      res.writeHead(200, { "Content-Type": "text/css" });
      return res.end("a, .a { font-family: Arial, Helvetica, sans-serif; }\np, li, td, th, label, dd, dt { font-family: Arial, Helvetica, sans-serif; }\n");
    }
    const path = url.pathname;
    const parents = msParents();
    const wf = /^\/(?:([a-z0-9-]+)\/)?((?:cm-|sherman-)[a-z0-9-]+\.(js|css|png|svg|woff2))$/.exec(path);
    if (wf && parents[wf[2]] !== undefined) {
      /* served only under its own parent page */
      if ((wf[1] || "") !== parents[wf[2]]) { fail(res, 404, "No web file at " + path); return true; }
      const f = join(MS, "web-files", wf[2]);
      if (!existsSync(f)) { fail(res, 404, "No web file " + wf[1]); return true; }
      res.writeHead(200, { "Content-Type": MS_TYPES[wf[3]] });
      return res.end(readFileSync(f));
    }
    /* the site's sign-in page: where a signed-out visitor is sent */
    if (path === "/SignIn") {
      log.push({ signInPage: url.searchParams.get("returnUrl") });
      res.writeHead(200, { "Content-Type": "text/html; charset=utf-8" });
      return res.end("<!DOCTYPE html><html><head><meta charset=utf-8><title>Sign in</title></head><body><p>Sign in.</p></body></html>");
    }
    /* promoted: the redirects the promotion plan adds on the live site
       (PROMOTION-PLAN.md, section 8.3). The browser keeps the #/... part. */
    if (promoted && (path === "/compliance-matrix/" || path === "/compliance-matrix")) { res.writeHead(302, { Location: "/" }); return res.end(); }
    const folder = MS_PAGES[path];
    if (folder === undefined) return undefined;
    /* every page but Home is restricted: Power Pages sends a signed-out visitor to sign in */
    if (!user && path !== "/") { res.writeHead(302, { Location: "/SignIn?returnUrl=" + encodeURIComponent(path + url.search) }); return res.end(); }
    /* the Redirects (Power Pages Management > Redirects): Browse and Risk and
       Reporting are menu headings with no content of their own */
    const REDIRECTS = { "/browse/": "/browse/functions/", "/risk/": "/risk/gaps/" };
    if (REDIRECTS[path]) { res.writeHead(302, { Location: REDIRECTS[path] }); return res.end(); }
    /* a page the viewer's web roles cannot open: Power Pages sends them to the
       page the Access Denied site marker points at (the starter site's
       default Access Denied page), with where they were going */
    if (MS_ADMIN_ONLY.includes(path) && !admin) {
      res.writeHead(302, { Location: "/access-denied/?ReturnUrl=" + encodeURIComponent(path + url.search) });
      return res.end();
    }
    /* a page of the list not written yet: a placeholder, as an empty page would be */
    if (folder && !existsSync(join(MS, "pages", folder))) {
      res.writeHead(200, { "Content-Type": "text/html; charset=utf-8" });
      return res.end("<!DOCTYPE html><html><head><meta charset=utf-8><title>Not yet</title></head><body><p>Page not created yet: " + path + "</p></body></html>");
    }
    const links = pagesNav();
    links.Default.weblinks.forEach(l => {
      l.is_sitemap_current = l.url === path;
      l.is_sitemap_ancestor = path !== l.url && l.url !== "/" && path.startsWith(l.url);
      l.weblinks.forEach(k => { k.is_sitemap_current = k.url === path; });
    });
    const ctx = { user: userCtx(), settings, weblinks: links, website: { id: "11111111-2222-4333-8444-555555555555", name: "Compliance Matrix Preview" },
      request: { path, path_and_query: path + url.search, params: Object.fromEntries(url.searchParams) }, __fetchxml: fetchxml };
    let main;
    if (folder === null) main = path === "/access-denied/" ? "<h1>Access denied</h1><p>Power Pages' default Access Denied page.</p>" : "<h1>Profile</h1>";
    else {
      const dir = join(MS, "pages", folder);
      const copy = await liquid.parseAndRender(readFileSync(join(dir, "page-copy.html"), "utf8"), ctx);
      const css = readFileSync(join(dir, "custom.css"), "utf8");
      /* Power Pages may run Liquid over the page's custom JavaScript too, so
         the mock does: "{{ ... }}" in it would be swallowed (or, here, refused) */
      const js = await liquid.parseAndRender(readFileSync(join(dir, "custom.js"), "utf8"), ctx);
      main = (css.trim() ? `<style>${css}</style>` : "") + copy + `<script>${js}</script>`;
    }
    const html = "<!DOCTYPE html><html lang=en><head><meta charset=utf-8><meta name=viewport content=\"width=device-width, initial-scale=1\"><title>Preview</title>" +
      /* Power Pages adds each CSS web file under Home to the head, with a cache stamp, before the theme */
      Object.entries(parents).filter(([n, p]) => p === "" && n.endsWith(".css")).map(([n]) => `<link rel=stylesheet href="/${n}?1796404595922">`).join("") +
      "<link rel=stylesheet href=\"/theme.css\"><link rel=stylesheet href=\"/portalbasictheme.css\"></head><body>" +
      await liquid.parseAndRender(readFileSync(join(MS, "web-templates", "header.liquid"), "utf8"), ctx) +
      `<div id="mainContent" class="wrapper-body" role="main">${main}</div>` +
      await liquid.parseAndRender(readFileSync(join(MS, "web-templates", "footer.liquid"), "utf8"), ctx) + "</body></html>";
    res.writeHead(200, { "Content-Type": "text/html; charset=utf-8" });
    return res.end(html);
  };
  const handler = async (req, res) => {
    const url = new URL(req.url, "http://localhost");
    try {
      if (pages) { const r = await pagesRoute(url, res); if (r !== undefined) return r; }
      if (url.pathname === "/matrix" || url.pathname === "/matrix/") {
        const html = await liquid.parseAndRender(template, {
          user: userCtx(), settings, weblinks, request: { path: url.pathname, path_and_query: url.pathname + url.search },
          __fetchxml: fetchxml
        });
        res.writeHead(200, { "Content-Type": "text/html; charset=utf-8" }); return res.end(html);
      }
      /* any other page: the site header and footer around a stand-in body,
         as Power Pages' layout would place them */
      if (/^\/(|policies\/.*|resources\/.*|contact\/)$/.test(url.pathname)) {
        const path = url.pathname;
        const links = JSON.parse(JSON.stringify(weblinks));
        links.Default.weblinks.forEach(l => {
          l.is_sitemap_current = l.url === path;
          l.is_sitemap_ancestor = path !== l.url && l.url !== "/" && path.startsWith(l.url);
          (l.weblinks || []).forEach(k => { k.is_sitemap_current = k.url === path; });
        });
        const ctx = { user: userCtx(), settings, weblinks: links, sitemap, website: { name: "Office of Compliance" }, request: { path, path_and_query: path + url.search } };
        const html = "<!DOCTYPE html><html><head><meta charset=utf-8><title>Site</title></head><body>" +
          await liquid.parseAndRender(siteHeader, ctx) + `<div id="mainContent"><h1>Page ${path}</h1><a href="#">theme link</a></div>` +
          await liquid.parseAndRender(siteFooter, ctx) + "</body></html>";
        res.writeHead(200, { "Content-Type": "text/html; charset=utf-8" }); return res.end(html);
      }
      if (url.pathname === "/cm-site.js" || url.pathname === "/cm-site.css") {
        res.writeHead(200, { "Content-Type": url.pathname.endsWith(".js") ? "text/javascript" : "text/css" });
        return res.end(readFileSync(join(DIST, url.pathname.slice(1))));
      }
      if (url.pathname === "/cm-matrix.js" || url.pathname === "/cm-matrix.css") {
        res.writeHead(200, { "Content-Type": url.pathname.endsWith(".js") ? "text/javascript" : "text/css" });
        return res.end(readFileSync(join(DIST, url.pathname.slice(1))));
      }
      /* in pages mode /cm-matrix.css is the preview's web file address, so the
         single-page build's stylesheet is here too, for comparing the two
         (set ComplianceMatrix/CssUrl to it) */
      if (url.pathname === "/single-page/matrix.css") {
        res.writeHead(200, { "Content-Type": "text/css" });
        return res.end(readFileSync(join(DIST, "cm-matrix.css")));
      }
      if (url.pathname === "/cm-action/") return actionForm(req, res);
      if (url.pathname === "/cm-action-done/") {
        res.writeHead(200, { "Content-Type": "text/html; charset=utf-8" });
        return res.end("<!DOCTYPE html><html><head><meta charset=utf-8><title>Done</title></head><body><p>Recorded.</p></body></html>");
      }
      if (url.pathname === "/favicon.ico") { res.writeHead(204); return res.end(); }
      /* the built-in external sign-in: record what was posted */
      if (url.pathname === "/Account/Login/ExternalLogin" && req.method === "POST") {
        const f = Object.fromEntries(new URLSearchParams(await body(req)));
        log.push({ signIn: { ...f, queryReturnUrl: url.searchParams.get("ReturnUrl"), tokenOk: f.__RequestVerificationToken === TOKEN } });
        res.writeHead(200, { "Content-Type": "text/html; charset=utf-8" });
        return res.end("<!DOCTYPE html><html><head><meta charset=utf-8><title>Microsoft sign-in</title></head><body><p>Signing in.</p></body></html>");
      }
      if (url.pathname === "/_layout/tokenhtml") {
        if (tokenFail) return fail(res, 500, "token service down for the test");
        res.writeHead(200, { "Content-Type": "text/html" });
        return res.end(`<input name="__RequestVerificationToken" type="hidden" value="${TOKEN}" />`);
      }
      const fm = /^\/_api\/cloudflow\/v1\.0\/trigger\/([a-z]+)$/.exec(url.pathname);
      if (fm) {
        if (req.method !== "POST") return fail(res, 405, "POST only");
        if (req.headers["__requestverificationtoken"] !== TOKEN) return fail(res, 403, "Missing or invalid anti-forgery token");
        return flow(fm[1], req, res);
      }
      const hm = /^\/flow-http\/([a-z]+)$/.exec(url.pathname);
      if (hm && (req.method === "POST" || req.method === "OPTIONS")) return httpTriggered(hm[1], req, res, url);
      if (url.pathname.startsWith("/_api/")) return webApi(req, res, url);
      fail(res, 404, "Not found: " + url.pathname);
    } catch (e) {
      if (res.headersSent) { console.error("mock portal: " + (e.stack || e)); return res.end(); }
      fail(res, 500, e.stack || String(e));
    }
  };
  const server = http.createServer(handler);
  /* the flows' own host: another origin than the site, as in Power Automate */
  const flowHost = http.createServer((req, res) => {
    const url = new URL(req.url, "http://localhost");
    if (!/^\/flow-http\//.test(url.pathname)) return fail(res, 404, "Not found: " + url.pathname);
    return handler(req, res);
  });
  await new Promise(r => server.listen(0, "127.0.0.1", r));
  await new Promise(r => flowHost.listen(0, "127.0.0.1", r));
  /* a flow behind an HTTP trigger is called at its own absolute URL */
  for (const [name, key] of [["action", "ComplianceMatrix/Flow/Action"], ["calendar", "ComplianceMatrix/Flow/Calendar"]])
    if (httpFlow(name) && !(key in extra)) settings[key] = `http://127.0.0.1:${flowHost.address().port}/flow-http/${name}?api-version=2016-06-01&sig=test-signature`;
  const { port } = server.address();
  return { url: pages ? `http://127.0.0.1:${port}/` : `http://127.0.0.1:${port}/matrix/`, base: `http://127.0.0.1:${port}`, sp, dv, log, fetchxml: fetchxml.queries, emails: outlook.sent, events: outlook.events,
    close: () => Promise.all([new Promise(r => server.close(r)), new Promise(r => flowHost.close(r))]) };
}
