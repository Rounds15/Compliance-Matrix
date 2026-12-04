/* Checks on manual-setup/ (the separate-pages build for the preview site).
   Check-ManualSetup.ps1 makes the same checks without Node, for Ben's
   machine; this file adds the ones that need a JavaScript parser. */

import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync, readdirSync, existsSync, statSync } from "node:fs";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";
import vm from "node:vm";
import * as esbuild from "esbuild";
import { WEBAPI_FIELDS } from "../src/data/adapters/dataverse.js";

const MS = join(dirname(fileURLToPath(import.meta.url)), "..", "..", "manual-setup");
const WF = join(MS, "web-files");
const read = p => readFileSync(p, "utf8");
const walk = d => readdirSync(d).flatMap(n => { const p = join(d, n); return statSync(p).isDirectory() ? walk(p) : [p]; });
const pages = readdirSync(join(MS, "pages")).map(p => join(MS, "pages", p));
const jsFiles = [...readdirSync(WF).filter(f => f.endsWith(".js")).map(f => join(WF, f)), ...pages.map(p => join(p, "custom.js"))];
const textFiles = walk(MS).filter(p => /\.(js|css|html|liquid|md|ps1)$/.test(p));
const readme = read(join(MS, "README.md"));

test("no <script text in any .js file (Power Pages would add a nonce to it)", () => {
  for (const f of jsFiles) assert.ok(!/<script/i.test(read(f)), f);
});

test("no em dashes anywhere in manual-setup", () => {
  for (const f of textFiles) assert.ok(!read(f).includes("\u2014"), f);
});

test("the shared modules parse as modules, the page scripts and cm-site.js as classic scripts", async () => {
  for (const f of ["cm-vendor.js", "cm-core.js", "cm-ui.js"]) await esbuild.transform(read(join(WF, f)), { loader: "js", format: "esm", sourcefile: f });
  for (const f of [join(WF, "cm-site.js"), ...pages.map(p => join(p, "custom.js"))]) new vm.Script(read(f), { filename: f });
});

/* the names after a module's last export { ... } (a minified one writes
   export{a as React,...}) */
const exportsOf = f => {
  const all = [...read(join(WF, f)).matchAll(/export\s*\{([^}]*)\}/g)];
  return all[all.length - 1][1].split(",").map(s => s.trim().split(/\s+as\s+/).pop()).filter(Boolean);
};

test("every import points at a web file that exists, and asks only for names it exports", () => {
  for (const f of jsFiles) {
    const src = read(f);
    const specs = [...src.matchAll(/(?:from\s*|import\()\s*"(\/[^"]+)"/g)].map(m => m[1]);
    for (const s of specs) assert.ok(existsSync(join(WF, s.slice(1).split("?")[0])), f + " imports " + s);
    for (const m of src.matchAll(/(?:import|const)\s*\{([^}]*)\}\s*(?:from\s*|=\s*await import\()\s*"(\/cm-[a-z]+\.js)"/g)) {
      const have = exportsOf(m[2].slice(1));
      for (const n of m[1].split(",").map(s => s.trim()).filter(Boolean)) assert.ok(have.includes(n), `${f}: ${m[2]} does not export ${n}`);
    }
  }
});

test("files the templates, the stylesheet and the pages refer to are web files that exist", () => {
  const refs = new Set();
  for (const f of [...readdirSync(join(MS, "web-templates")).map(f => join(MS, "web-templates", f)), join(WF, "cm-matrix.css"), ...jsFiles]) {
    for (const m of read(f).matchAll(/(?:href|src)="(\/cm-[^"?]+)|url\("(\/[^")]+)"\)|"(\/cm-[a-z-]+\.(?:png|svg|css|js))"/g)) refs.add(m[1] || m[2] || m[3]);
  }
  assert.ok(refs.size > 8);
  for (const r of refs) assert.ok(existsSync(join(WF, r.slice(1))), "missing web file " + r);
});

/* the README's site settings table, as name -> value */
const settings = Object.fromEntries([...readme.matchAll(/^\| `([A-Za-z]+\/[^`]+)` \| (.*?) \|$/gm)].map(m => [m[1], m[2].trim()]));

test("preview safety: every ComplianceMatrix/Flow/* setting is empty, registration is off, the backend is Dataverse", () => {
  const flows = Object.keys(settings).filter(k => k.startsWith("ComplianceMatrix/Flow/"));
  assert.deepEqual(flows.sort(), ["Action", "AdminWrite", "Calendar", "FindPerson", "Read", "Write"].map(n => "ComplianceMatrix/Flow/" + n).sort());
  for (const k of flows) assert.equal(settings[k], "(empty)", k);
  assert.equal(settings["Authentication/Registration/Enabled"], "`false`");
  assert.equal(settings["ComplianceMatrix/Backend"], "`dataverse`");
  assert.equal(settings["ComplianceMatrix/PreviewBanner"], "`on`");
  assert.ok(!Object.keys(settings).some(k => /^Webapi\/(su_portalaction|contact|su_archive)\//.test(k)), "no Web API on portal actions, contacts or the archive");
});

test("preview safety: every table permission is Read only", () => {
  const sec = readme.split("### Table permissions")[1].split("###")[0];
  const rows = [...sec.matchAll(/^\| (CM Preview[^|]*)\|([^|]*)\|([^|]*)\|([^|]*)\|([^|]*)\|$/gm)];
  assert.ok(rows.length >= 10);
  for (const r of rows) assert.equal(r[4].trim(), "Read", r[1] + r[2]);
});

test("the README's Web API settings are exactly what the Dataverse adapter reads", () => {
  for (const [t, fields] of Object.entries(WEBAPI_FIELDS)) {
    assert.equal(settings[`Webapi/${t}/enabled`], "`true`", t);
    assert.equal(settings[`Webapi/${t}/fields`], "`" + fields + "`", t);
  }
  const listed = Object.keys(settings).filter(k => k.startsWith("Webapi/")).length;
  assert.equal(listed, Object.keys(WEBAPI_FIELDS).length * 2);
});

test("the header's import map lists each shared module, with ?v=", () => {
  const h = read(join(MS, "web-templates", "cm-site-header.liquid"));
  const map = /<script type="importmap">([\s\S]*?)<\/script>/.exec(h)[1];
  for (const f of ["cm-vendor.js", "cm-core.js", "cm-ui.js"]) assert.ok(map.includes(`"/${f}": "/${f}?v=`), f);
  assert.ok(h.includes("Preview site. Changes are not saved."));
});

test("the page addresses in the page shell match the README's page list", () => {
  const ui = read(join(WF, "cm-ui.js"));
  const block = /const PAGES = \{([\s\S]*?)\};/.exec(ui)[1];
  const urls = [...block.matchAll(/"(\/[^"]*)"/g)].map(m => m[1]);
  for (const u of urls) assert.ok(readme.includes("`" + u), "README lists " + u);
});
