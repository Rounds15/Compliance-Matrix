/* The header's early data reads (manual-setup/web-templates/header.liquid)
   start the shell's Web API reads before the page's scripts arrive;
   cm-core.js uses one only when its address is exactly the one it would
   read. This runs the header's script with each state of the tab and
   checks its addresses against cm-core.js (shellReadPaths). */
import test from "node:test";
import assert from "node:assert/strict";
import vm from "node:vm";
import { readFileSync, writeFileSync, mkdtempSync } from "node:fs";
import { join, dirname } from "node:path";
import { tmpdir } from "node:os";
import { fileURLToPath, pathToFileURL } from "node:url";

const MS = join(dirname(fileURLToPath(import.meta.url)), "..", "..", "manual-setup");
const WF = join(MS, "web-files");
const dir = mkdtempSync(join(tmpdir(), "cm-early-"));
writeFileSync(join(dir, "cm-core.js"), readFileSync(join(WF, "cm-core.js"), "utf8").split('from "/cm-vendor.js"').join('from "' + pathToFileURL(join(WF, "cm-vendor.js")).href + '"'));
const core = await import(pathToFileURL(join(dir, "cm-core.js")).href);

const header = readFileSync(join(MS, "web-templates", "header.liquid"), "utf8");
const script = /<script>\(function \(\) \{\n  try \{\n    var mins[\s\S]*?<\/script>/.exec(header)[0].replace(/^<script>|<\/script>$/g, "");

function run({ cache = null, missing = null, minutes = "5", user = "c-1" } = {}) {
  const store = { "cm-matrix-cache-v1": cache, "cm-dv-missing-columns": missing };
  const asked = [];
  const window = {};
  const code = script
    .replace(/\{\{ settings\['ComplianceMatrix\/CacheMinutes'\] \| default: '5' \| escape \}\}/, minutes)
    .replace(/\{\{ user\.id \| escape \}\}/, user);
  assert.ok(!/\{\{|\{%/.test(code), "every Liquid value filled in");
  vm.runInNewContext(code, {
    window, JSON, Number, Date,
    sessionStorage: { getItem: k => store[k] ?? null },
    fetch: (u, init) => { asked.push({ u, init }); return Promise.resolve({ ok: true }); }
  });
  return { asked, early: window.cmEarly };
}
const box = (t, user = "c-1") => JSON.stringify({ backend: "dataverse", user, t, raw: { functions: [] } });

test("with no copy of the data in the tab: the shell's reads, each address exactly as cm-core.js reads it", () => {
  const { asked, early } = run();
  assert.deepEqual(asked.map(a => a.u), core.shellReadPaths());
  assert.deepEqual(Object.keys(early), core.shellReadPaths());
  for (const a of asked) {
    assert.equal(a.init.headers.Prefer, "odata.maxpagesize=5000");
    assert.equal(a.init.credentials, "same-origin");
  }
  /* the long text stays out (it is read when a page needs it) */
  const fns = asked.find(a => a.u.startsWith("/_api/su_compliancefunctions?")).u;
  assert.ok(!/su_description|su_reporting\b|su_deadlinenarrative/.test(fns), fns);
});

test("a site without su_governingbody (remembered for the tab): the functions read leaves it out, as cm-core.js does", () => {
  const missing = ["su_compliancefunction.su_governingbody"];
  const { asked } = run({ missing: JSON.stringify(missing) });
  assert.deepEqual(asked.map(a => a.u), core.shellReadPaths(missing));
});

test("a fresh copy in the tab: nothing is read early; a stale copy, another person's, or CacheMinutes 0: read early", () => {
  assert.equal(run({ cache: box(Date.now() - 60000) }).asked.length, 0, "fresh");
  assert.equal(run({ cache: box(Date.now() - 6 * 60000) }).asked.length, 10, "older than 5 minutes");
  assert.equal(run({ cache: box(Date.now(), "someone-else") }).asked.length, 10, "another person's copy");
  assert.equal(run({ cache: box(Date.now()), minutes: "0" }).asked.length, 10, "no caching");
  assert.equal(run({ cache: box(Date.now() - 20 * 60000), minutes: "30" }).asked.length, 0, "fresh within 30 minutes");
});

test("cm-core.js caches in the shape the header's check reads", () => {
  const src = readFileSync(join(WF, "cm-core.js"), "utf8");
  assert.match(src, /const CACHE_KEY = "cm-matrix-cache-v1";/);
  assert.match(src, /JSON\.stringify\(\{ backend: cfg\.backend, user: cacheUser\(cfg\), t: Date\.now\(\), raw \}\)/);
  assert.match(src, /const MISSING_KEY = "cm-dv-missing-columns";/);
});

/* The CM Portal Action form's pages load in a hidden frame when an action
   is saved; the header leaves the early reads out there. This renders the
   header's Liquid for the early data (from cm_path to its endif) at each
   address. */
test("the action form's pages (/cm-action/, /cm-action-done/) start no early reads; other pages do", async () => {
  const { Liquid } = await import("liquidjs");
  const start = header.indexOf("{% assign cm_backend");
  const stop = header.indexOf("{% endif %}<template id=\"cm-site-links\">");
  assert.ok(start > 0 && stop > start, "the early data block is where the test expects it");
  const part = "{% assign cm_path = request.path | downcase %}" + header.slice(start, stop);
  const liquid = new Liquid();
  const render = path => liquid.parseAndRender(part, { request: { path }, user: { id: "c-1" }, settings: {} });
  for (const path of ["/cm-action/", "/cm-action", "/CM-Action/", "/cm-action-done/", "/cm-action-done"])
    assert.ok(!/window\.cmEarly/.test(await render(path)), path + " starts no reads");
  for (const path of ["/", "/browse/functions/", "/function/", "/cm-actions/", "/print/"])
    assert.ok(/window\.cmEarly/.test(await render(path)), path + " starts the reads");
  const renamed = await liquid.parseAndRender(part, { request: { path: "/" }, user: { id: "c-1" }, settings: { "ComplianceMatrix/Dataverse/EntitySets": "x" } });
  assert.ok(!/window\.cmEarly/.test(renamed), "a renamed table still turns the reads off");
});
