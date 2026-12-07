/* Checks on manual-setup/ (the separate-pages build for the preview site).
   Check-ManualSetup.ps1 makes the same checks without Node, for Ben's
   machine; this file adds the ones that need a JavaScript parser. */

import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync, readdirSync, existsSync, statSync } from "node:fs";
import { join, dirname } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import vm from "node:vm";
import * as esbuild from "esbuild";
import { WEBAPI_FIELDS, WEBAPI_FIELDS_WITH_OPTIONAL, GOVERNING_BODY } from "../src/data/adapters/dataverse.js";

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
  for (const r of refs) {
    const [, folder = "", name] = /^\/(?:([a-z0-9-]+)\/)?([^/]+)$/.exec(r);
    assert.ok(existsSync(join(WF, name)), "missing web file " + r);
    assert.equal(folder, PARENTS[name] === "Home" ? "" : "cm-assets", r + " is not where its parent page (" + PARENTS[name] + ") serves it");
  }
});

/* the README's web files table: web file name -> parent page */
const PARENTS = {};
for (const row of readme.matchAll(/^\| (`[^|]+`) \| `web-files\/[^`]*` [^|]*\| ([^|]+) \|/gm))
  for (const [, n] of row[1].matchAll(/`([^`]+)`/g)) PARENTS[n] = row[2].trim();

test("the stylesheet's parent page is not Home, so Power Pages does not add it to the head as well", () => {
  assert.equal(PARENTS["cm-matrix.css"], "CM Assets");
  for (const f of readdirSync(WF)) assert.ok(PARENTS[f], "README lists a parent page for " + f);
  for (const [n, p] of Object.entries(PARENTS)) if (n.endsWith(".css")) assert.notEqual(p, "Home", n);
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

test("roles: the site's own Authenticated Users and Administrators, no separate testers role; Home unrestricted", () => {
  assert.ok(!/Testers/.test(readme), "no testers role in the README");
  const sec = readme.split("### Table permissions")[1].split("###")[0];
  const rows = [...sec.matchAll(/^\| (CM Preview[^|]*)\|([^|]*)\|([^|]*)\|([^|]*)\|([^|]*)\|$/gm)];
  for (const r of rows) for (const role of r[5].split(",").map(x => x.trim()))
    assert.ok(["Authenticated Users", "Administrators"].includes(role), r[1] + r[2] + ": " + role);
  const list = readme.split("## Page list")[1].split("\n---")[0];
  const pages = [...list.matchAll(/^\| \d+ \|([^|]*)\|([^|]*)\|([^|]*)\|([^|]*)\|([^|]*)\|/gm)];
  assert.ok(pages.length >= 14);
  for (const r of pages) {
    const who = r[5].trim();
    assert.ok(/^(unrestricted|from |Authenticated Users, Administrators$|Administrators$|Authenticated Users$)/.test(who), r[1] + ": " + who);
  }
  assert.match(pages[0][2], /`\/`/, "page 1 is the site's Home page at /");
  assert.match(pages[0][5], /^ unrestricted/, "Home stays unrestricted");
  assert.match(readme, /Site visibility/, "the README says the site's access list limits who can get in");
  assert.match(readme, /redirect from `\/compliance-matrix\/`\s+to `\/`/, "the README notes the redirect live needs");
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
  const h = read(join(MS, "web-templates", "header.liquid"));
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

/* ---- Syracuse University Digital Design System: colors, fonts and
   spacing come from the tokens (section 2 of cm-matrix.css) ---- */
const HEX = /(?<![&\w])#(?:[0-9a-fA-F]{8}|[0-9a-fA-F]{6}|[0-9a-fA-F]{3,4})\b|\b(?:rgba?|hsla?)\(\s*\d/g;
/* cm-matrix.css split at its numbered section heads: { "2. tokens": text, ... } */
const cssSections = () => {
  const css = read(join(WF, "cm-matrix.css")), out = {};
  const heads = [...css.matchAll(/\/\* =+\n {3}(\d+\. [a-z]+):/g)];
  heads.forEach((h, i) => { out[h[1]] = css.slice(h.index, i + 1 < heads.length ? heads[i + 1].index : css.length); });
  return out;
};
const lineOf = (text, i) => text.slice(0, i).split("\n").length;

test("DDS: no color values in cm-matrix.css outside the token section (the DDS snapshot's own greys are named tokens too)", () => {
  const secs = cssSections();
  assert.ok(secs["2. tokens"] && secs["3. dds"] && secs["8. pages"], "sections found: " + Object.keys(secs));
  for (const [name, text] of Object.entries(secs)) {
    if (name === "2. tokens") continue;
    const hits = [...text.matchAll(HEX)].map(m => m[0] + " at line " + lineOf(text, m.index));
    assert.deepEqual(hits, [], "colors in section " + name);
  }
});

test("DDS: no color values in the templates, the pages or our scripts", () => {
  const files = [...readdirSync(join(MS, "web-templates")).map(f => join(MS, "web-templates", f)), ...walk(join(MS, "pages")),
    ...["cm-core.js", "cm-ui.js", "cm-site.js"].map(f => join(WF, f))];
  for (const f of files) assert.deepEqual([...read(f).matchAll(HEX)].map(m => m[0]), [], f);
});

/* ---- font sizes: every font-size is a type token (--text-xs and up),
   outside the token definitions. Allowed besides: inherit, a fluid clamp()
   whose ends are tokens, and the DDS reset's relative sizes, by selector.
   Checked in cm-matrix.css, each page's custom.css, inline styles in the
   page copy and templates, and fontSize in our scripts' style objects. */
const FONT_SIZE_EXCEPTIONS = { "h1": ["2em"], "small": ["80%", "90%"], "sub,sup": ["75%"], "code,kbd": ["1em"], "code": [".88em"] };
const RAW_LENGTH = /(?<![\w-])\d*\.?\d+(?:px|rem|em|pt|%)(?![\w-])/;
const fontSizeOk = (sel, prop, value) => {
  const v = value.replace(/\s*!important\s*$/, "").trim();
  if (v === "inherit") return true;
  if (prop === "font-size" && (FONT_SIZE_EXCEPTIONS[sel.replace(/\s+/g, "")] || []).includes(v)) return true;
  return /var\(--text-[a-z0-9]+\)/.test(v) && !RAW_LENGTH.test(v);
};
/* [file, selector, property, value] for each font-size (and font shorthand) */
const fontSizes = () => {
  const secs = cssSections();
  const sheets = [...Object.entries(secs).filter(([n]) => n !== "2. tokens").map(([n, t]) => ["cm-matrix.css " + n, t]),
    ...walk(join(MS, "pages")).filter(f => /custom\.css$/.test(f)).map(f => [f, read(f)])];
  const out = [];
  for (const [f, raw] of sheets) {
    const css = raw.replace(/\/\*[\s\S]*?\*\//g, "");
    for (const r of css.matchAll(/([^{}]+)\{([^{}]*)\}/g))
      for (const d of r[2].matchAll(/(?:^|;)\s*(font-size|font)\s*:\s*([^;]*)/g)) out.push([f, r[1].trim(), d[1], d[2]]);
  }
  for (const f of [...walk(join(MS, "pages")).filter(f => /\.(html|js)$/.test(f)), ...readdirSync(join(MS, "web-templates")).map(f => join(MS, "web-templates", f)),
    ...["cm-ui.js", "cm-site.js", "cm-core.js"].map(f => join(WF, f))]) {
    const text = read(f);
    for (const m of text.matchAll(/style="([^"]*)"/g))
      for (const d of m[1].matchAll(/(?:^|;)\s*(font-size|font)\s*:\s*([^;]*)/g)) out.push([f, "style attribute", d[1], d[2]]);
    if (f.endsWith(".js"))
      for (const m of text.matchAll(/\bfontSize\s*:\s*([^,}\n]+)/g)) out.push([f, "style object", "font-size", m[1].replace(/"/g, "")]);
  }
  return out;
};

test("DDS: every font size is a type token (no raw px, rem or em outside the token definitions)", () => {
  const all = fontSizes();
  assert.ok(all.length > 200, "font sizes found: " + all.length);
  const bad = all.filter(([, sel, prop, v]) => !fontSizeOk(sel, prop, v)).map(([f, sel, prop, v]) => f + ": " + sel + " { " + prop + ": " + v.trim() + " }");
  assert.deepEqual(bad, []);
});

test("DDS: the font-size check catches raw sizes", () => {
  assert.equal(fontSizeOk(".x", "font-size", "13.5px"), false);
  assert.equal(fontSizeOk(".x", "font-size", "calc(var(--text-sm) - 1px)"), false);
  assert.equal(fontSizeOk(".x", "font-size", "12"), false);
  assert.equal(fontSizeOk(".x", "font-size", "80%"), false);
  assert.equal(fontSizeOk("small", "font-size", "80%"), true);
  assert.equal(fontSizeOk(".x", "font-size", "clamp(var(--text-xl), 4vw, var(--text-3xl))"), true);
  assert.equal(fontSizeOk(".x", "font-size", "var(--text-sm)!important"), true);
});

/* the separate-pages CSS (section 8, each page's custom.css and inline styles
   in the page copy and templates): fonts and spacing from tokens too */
const pageCss = () => [["cm-matrix.css 8. pages", cssSections()["8. pages"]],
  ...walk(join(MS, "pages")).filter(f => /custom\.css$/.test(f)).map(f => [f, read(f)]),
  ...[...walk(join(MS, "pages")).filter(f => /\.html$/.test(f)), ...readdirSync(join(MS, "web-templates")).map(f => join(MS, "web-templates", f))]
    .map(f => [f, [...read(f).matchAll(/style="([^"]*)"/g)].map(m => m[1]).join(";")])]
  .map(([f, css]) => [f, css.replace(/\/\*[\s\S]*?\*\//g, "")]);   /* comments are not rules */

test("DDS: page CSS takes its fonts from the tokens", () => {
  for (const [f, css] of pageCss())
    for (const m of css.matchAll(/font-family\s*:\s*([^;}]*)/g)) assert.match(m[1].trim(), /^(var\(--[a-z0-9-]+\)|inherit)$/, f + ": font-family " + m[1]);
});

test("DDS: page CSS takes its spacing from the tokens", () => {
  for (const [f, css] of pageCss())
    for (const m of css.matchAll(/(?:^|[;{\s])((?:margin|padding|gap|row-gap|column-gap)(?:-[a-z]+)?)\s*:\s*([^;}]*)/g))
      assert.ok(!/(?<![\w-])(?:[2-9]|\d{2,})(?:\.\d+)?(?:px|rem|em)\b/.test(m[2]), f + ": " + m[1] + ": " + m[2]);
});

test("governing body: the README gives the column's spec and the fields value to use once it exists", () => {
  const sec = readme.split("### Governing body (su_governingbody)")[1].split("\n## ")[0];
  assert.ok(sec.includes("`" + WEBAPI_FIELDS_WITH_OPTIONAL.su_compliancefunction + "`"));
  for (const [v, label] of Object.entries(GOVERNING_BODY)) assert.ok(sec.includes(`| ${label} | \`${v}\` |`), label);
  assert.match(sec, /`su_GoverningBody` \(logical name `su_governingbody`\)/);
});

/* Design Studio's canvas draws a page copy itself, with three rules found
   on Compliance Functions (the queries and row logic rendered; markup did
   not): (1) a tag with Liquid inside it (an output in an attribute, an if
   in a start tag) empties the canvas; (2) Liquid output shows as text, so
   Liquid must never build a tag (no markup in a capture, no "<" or ">" in a
   Liquid string); (3) a "<" followed by a letter or "/" inside a Liquid tag
   or output breaks it too. The values the script needs are the text of
   hidden spans instead. */
const stripLiquidComments = t => t.replace(/\{%-?\s*comment\s*-?%\}[\s\S]*?\{%-?\s*endcomment\s*-?%\}/g, "");
const stripHtmlComments = t => t.replace(/<!--[\s\S]*?-->/g, "");
const liquidSpans = t => [...stripLiquidComments(t).matchAll(/\{\{[\s\S]*?\}\}|\{%[\s\S]*?%\}/g)].map(m => m[0]);
const canvasProblems = text => {
  const out = [];
  const t = stripHtmlComments(stripLiquidComments(text));
  for (const m of t.matchAll(/<\/?[a-zA-Z][^>]*?(?:\{\{|\{%)/g)) out.push("Liquid inside a tag: " + m[0].slice(0, 70));
  /* each capture's body, to its own endcapture (captures can nest) */
  const lt = stripLiquidComments(text), marks = [...lt.matchAll(/\{%-?\s*(capture|endcapture)\b[^%]*%\}/g)], open = [];
  for (const m of marks) {
    if (m[1] === "capture") open.push(m);
    else { const o = open.pop(); if (o && /<\/?[a-zA-Z]/.test(lt.slice(o.index + o[0].length, m.index))) out.push("markup in a capture: " + o[0].slice(0, 70)); }
  }
  for (const l of liquidSpans(text)) {
    if (/"[^"]*[<>][^"]*"|'[^']*[<>][^']*'/.test(l)) out.push("an angle bracket in a Liquid string: " + l.slice(0, 70));
    if (/<[a-zA-Z/]/.test(l)) out.push("a tag inside Liquid: " + l.slice(0, 70));
  }
  return out;
};
test("page copy: written so Design Studio's canvas can draw it (no Liquid inside a tag, Liquid never builds a tag)", () => {
  for (const f of walk(join(MS, "pages")).filter(f => /page-copy\.html$/.test(f))) assert.deepEqual(canvasProblems(read(f)), [], f);
});
test("page copy check: catches each of the three", () => {
  const n = t => canvasProblems(t).length;
  assert.equal(n('<tr data-id="{{ cm_id }}">'), 1);
  assert.equal(n('<div class="x"{% if a > b %} hidden{% endif %}>'), 1);
  assert.equal(n('{% capture r %}<tr><td>{{ x }}</td></tr>{% endcapture %}{{ r }}'), 1);
  assert.equal(n('{% capture r %}{% capture s %}{{ a }}{% endcapture %}<tr>x</tr>{% endcapture %}'), 1);
  assert.equal(n('{% assign lt = "<" %}{{ lt }}tr>'), 1);
  assert.equal(n('{% assign n = s | split: "<High>" | size %}'), 2);
  assert.equal(n('{% if a %}<tr hidden>{% else %}<tr>{% endif %}<td><span data-k="id" hidden>{{ id }}</span></td></tr>{% if n < 10 %}x{% endif %}'), 0);
  assert.equal(n('{% capture s %}{{ a }} {{ b }}{% endcapture %}<!-- <a href="{{ x }}"> -->{% comment %} <b>{{ x }}</b> {% endcomment %}'), 0);
});

test("page scripts carry no Liquid markers, so Power Pages cannot swallow part of them", () => {
  for (const d of readdirSync(join(MS, "pages"))) {
    const js = read(join(MS, "pages", d, "custom.js"));
    assert.ok(!/\{\{|\{%|\}\}/.test(js), d + "/custom.js contains {{, {% or }}");
  }
});

test("html never hands React a style as a string", async () => {
  const { html, styleObject } = await import(pathToFileURL(join(WF, "cm-vendor.js")).href);
  assert.deepEqual(html`<div style="color: red; font-size:12px; --cm-x: 1" />`.props.style, { color: "red", fontSize: "12px", "--cm-x": "1" });
  assert.deepEqual(html`<div style=${"$"} />`.props.style, {});
  assert.equal(html`<div style=${42} />`.props.style, undefined);
  assert.equal(html`<div style=${null} />`.props.style, undefined);
  const o = { color: "var(--su-blue)" };
  assert.equal(html`<div style=${o} />`.props.style, o);
  assert.equal(styleObject(undefined), undefined);
});
