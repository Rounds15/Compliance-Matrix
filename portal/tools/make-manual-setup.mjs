/* One-time generator for manual-setup/: the Compliance Matrix as separate
   Power Pages pages, in plain browser JavaScript (htm, no build step).

   It reads portal/src (the single-page build) and writes:
     manual-setup/web-files/cm-vendor.js   React 18.3.1, ReactDOM, htm
     manual-setup/web-files/cm-core.js     data access, dates, risk, deadlines, exports
     manual-setup/web-files/cm-ui.js       shared UI and the page shell
     manual-setup/web-files/cm-matrix.css  the stylesheet, readable
     manual-setup/web-files/<fonts, images>
     manual-setup/pages/<page>/custom.js   each screen, as a page's custom JavaScript

   The files in manual-setup/ are the source of truth, not this script:
   they are edited by hand (and on the preview site). So this script
   overwrites nothing that was edited since it wrote it:
     - without --force it writes only files that do not exist yet
     - with --force it also rewrites a file that is exactly what this script
       last wrote (tools/manual-setup/generated.json keeps a SHA-256 of each)
     - a file whose content differs from that record, or that has no record,
       was edited by hand: the run stops and writes nothing. Only
       --discard-hand-edits rewrites such files, and it names each one.
   Every check runs before the first write, so a refused run changes nothing.

     node tools/make-manual-setup.mjs [--force] [--discard-hand-edits] [--only=core,ui,vendor,css,pages] */

import { readFileSync, writeFileSync, mkdirSync, existsSync, readdirSync } from "node:fs";
import { createHash } from "node:crypto";
import { join, dirname, normalize, posix } from "node:path";
import { fileURLToPath } from "node:url";
import { parse } from "@babel/parser";
import _traverse from "@babel/traverse";
import * as esbuild from "esbuild";
import { PurgeCSS } from "purgecss";
import { jsxToHtm } from "./jsx-to-htm.mjs";

const traverse = _traverse.default || _traverse;
const PORTAL = join(dirname(fileURLToPath(import.meta.url)), "..");
const SRC = join(PORTAL, "src");
const HERE = join(PORTAL, "tools", "manual-setup");
/* CM_SETUP_OUT and CM_SETUP_MANIFEST point a test at a copy */
const OUT = process.env.CM_SETUP_OUT || join(PORTAL, "..", "manual-setup");
const WF = join(OUT, "web-files");
const force = process.argv.includes("--force");
const discard = process.argv.includes("--discard-hand-edits");
const MANIFEST = process.env.CM_SETUP_MANIFEST || join(HERE, "generated.json");
const onlyArg = (process.argv.find(a => a.startsWith("--only=")) || "").slice(7);
const only = onlyArg ? new Set(onlyArg.split(",")) : null;
const want = k => !only || only.has(k);

const read = p => readFileSync(p, "utf8");
/* outputs are staged here, checked, and only then written */
const staged = new Map();
function write(p, text) { staged.set(p, Buffer.isBuffer(text) ? text : Buffer.from(text)); }
const sha = b => createHash("sha256").update(b).digest("hex");
const rel = p => posix.normalize(p.slice(OUT.length + 1).split("\\").join("/"));
function commit() {
  const manifest = existsSync(MANIFEST) ? JSON.parse(read(MANIFEST)) : {};
  const plan = [], refused = [], discarded = [];
  for (const [p, bytes] of staged) {
    const k = rel(p);
    if (!existsSync(p)) { plan.push([p, bytes]); continue; }
    const now = sha(readFileSync(p));
    if (now === sha(bytes)) { manifest[k] = now; continue; }          /* already the same */
    if (!force) { refused.push(k + " exists (rerun with --force to rewrite files this script wrote)"); continue; }
    if (manifest[k] !== now) {
      if (discard) { discarded.push(k); plan.push([p, bytes]); }
      else refused.push(k + (manifest[k] ? " was edited by hand since this script wrote it" : " has no record of being written by this script, so it may hold hand edits"));
      continue;
    }
    plan.push([p, bytes]);
  }
  if (refused.length) {
    console.error("Nothing written. These files would be overwritten:\n  " + refused.join("\n  ") +
      "\nEdit them in manual-setup/ instead, or, to throw their edits away, rerun with --force --discard-hand-edits.");
    process.exit(1);
  }
  for (const [p, bytes] of plan) { mkdirSync(dirname(p), { recursive: true }); writeFileSync(p, bytes); manifest[rel(p)] = sha(bytes); }
  writeFileSync(MANIFEST, JSON.stringify(Object.fromEntries(Object.entries(manifest).sort()), null, 2) + "\n");
  if (discarded.length) console.log("Hand edits discarded in:\n  " + discarded.join("\n  "));
  console.log(plan.length + " file(s) written, " + (staged.size - plan.length) + " unchanged");
}

/* ---------------- edits to the source, by file ----------------
   Each is checked: if the text it expects is gone, the run stops. */
function swap(code, from, to, file) {
  if (!code.includes(from)) throw new Error(file + ": expected text not found: " + from.slice(0, 60));
  return code.replace(from, to);
}
const PATCH = {
  "config.js": c => swap(c, "here and wrong inside <script>.", "here and wrong inside an inline script block.", "config.js"),
  "data/store.js": c => {
    c = swap(c, "export function useStore(cfg) {", `/* View as follows an administrator from page to page, for this browser tab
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

export function useStore(cfg) {`, "store.js");
    return swap(c, `  const [viewAs, setViewAs] = useState({ mode: "User" });`,
      `  const [viewAs, setViewAsState] = useState(() => readViewAs(cfg));
  const setViewAs = useCallback(v => { setViewAsState(v); writeViewAs(cfg, v); }, [cfg]);`, "store.js");
  },
  "ui/Header.jsx": c => swap(c, "function ViewAs() {", "export function ViewAs() {", "Header.jsx")
};
/* declarations left out: the single-page header (the Header
   template draws it now) */
const DROP = { "ui/Header.jsx": ["Dropdown", "Header", "inBrowse", "inRisk"] };
/* names that would clash once files share one module */
const RENAME = { "data/links.js": { STEPS: "LINK_STEPS" }, "data/ownership.js": { STEPS: "OWNERSHIP_STEPS" } };
/* files imported as a namespace (import * as S): kept as one object */
const NAMESPACE = { "data/adapters/sample-data.js": "SAMPLE_DATA" };
const ASSETS = { "assets/block-s.png": "/cm-block-s.png", "assets/wordmark-knockout.svg": "/cm-wordmark-knockout.svg" };
const VIRTUAL = { "ui/shell.js": join(HERE, "shell.js") };
const ABOUT = {
  "config.js": "configuration from the header template's #cm-config",
  "lib/dates.js": "dates: fiscal year, the site time zone",
  "lib/deadlines.js": "deadline roll-forward",
  "lib/risk.js": "risk vocabulary",
  "data/links.js": "function links",
  "data/model.js": "one data model for every backend",
  "data/transport.js": "anti-forgery token, Web API, cloud flow calls",
  "data/actionform.js": "the Portal Action basic form",
  "data/ownership.js": "Accountability Structure saves",
  "data/adapters/sample-data.js": "sample records",
  "data/adapters/sample.js": "sample backend",
  "data/adapters/sharepoint.js": "SharePoint backend",
  "data/adapters/dataverse.js": "Dataverse backend",
  "data/store.js": "load, cache, View as, every write",
  "ui/exports.js": "CSV and calendar exports",
  "ui/parts.jsx": "shared pieces: icons, avatars, pills, dialogs",
  "ui/calendar.js": "Add to my calendar",
  "ui/Header.jsx": "View as, the open gaps count, the menu groups",
  "ui/Palette.jsx": "quick search",
  "ui/Completion.jsx": "complete or reverse a deadline",
  "ui/DeadlineEditor.jsx": "deadline editor",
  "ui/Ownership.jsx": "Accountability Structure and the people picker",
  "ui/Links.jsx": "function links editor",
  "ui/Taxonomy.jsx": "risk area and domain manager",
  "ui/NoAccess.jsx": "No Access",
  "ui/shell.js": "the page shell: mountPage, page addresses, Back, search"
};

const GROUPS = {
  core: ["config.js", "lib/dates.js", "lib/deadlines.js", "lib/risk.js", "data/links.js", "data/model.js", "data/transport.js",
    "data/actionform.js", "data/ownership.js", "data/adapters/sample-data.js", "data/adapters/sample.js",
    "data/adapters/sharepoint.js", "data/adapters/dataverse.js", "data/store.js", "ui/exports.js"],
  ui: ["ui/parts.jsx", "ui/calendar.js", "ui/Header.jsx", "ui/Palette.jsx", "ui/Completion.jsx", "ui/DeadlineEditor.jsx",
    "ui/Ownership.jsx", "ui/Links.jsx", "ui/Taxonomy.jsx", "ui/NoAccess.jsx", "ui/shell.js"]
};
const GROUP_URL = { core: "/cm-core.js", ui: "/cm-ui.js" };
const groupOf = p => Object.keys(GROUPS).find(g => GROUPS[g].includes(p));
const VENDOR_NAMES = new Set(["React", "ReactDOM", "createRoot", "createPortal", "html", "Fragment", "createContext", "useContext",
  "useState", "useEffect", "useMemo", "useRef", "useCallback", "useLayoutEffect", "useReducer", "useId"]);

function sourceOf(p) { return VIRTUAL[p] ? read(VIRTUAL[p]) : read(join(SRC, p)); }

/* rename a top-level binding everywhere it is used in one file */
function renameIn(code, map, file) {
  const ast = parse(code, { sourceType: "module", plugins: ["jsx"] });
  const at = [];
  traverse(ast, {
    Program(path) {
      for (const [from, to] of Object.entries(map)) {
        const b = path.scope.getBinding(from);
        if (!b) throw new Error(file + ": no binding " + from);
        at.push([b.identifier.start, b.identifier.end, to]);
        b.referencePaths.forEach(r => at.push([r.node.start, r.node.end, to]));
        b.constantViolations.forEach(v => { if (v.node.left && v.node.left.name === from) at.push([v.node.left.start, v.node.left.end, to]); });
      }
      path.stop();
    }
  });
  at.sort((a, b) => b[0] - a[0]);
  for (const [s, e, to] of at) code = code.slice(0, s) + to + code.slice(e);
  return code;
}

/* one source file, ready to sit in a shared module or a page */
function prepare(p) {
  let code = sourceOf(p);
  if (PATCH[p]) code = PATCH[p](code);
  if (RENAME[p]) code = renameIn(code, RENAME[p], p);
  if (DROP[p]) {
    const ast = parse(code, { sourceType: "module", plugins: ["jsx"] });
    const cut = ast.program.body.filter(n => {
      const d = n.type.startsWith("Export") && n.declaration ? n.declaration : n;
      const nm = d.id ? d.id.name : d.type === "VariableDeclaration" ? d.declarations[0].id.name : null;
      return DROP[p].includes(nm);
    });
    for (const n of cut.sort((a, b) => b.start - a.start)) {
      const start = n.leadingComments && n.leadingComments.length ? n.leadingComments[0].start : n.start;
      code = code.slice(0, start) + code.slice(n.end).replace(/^\n/, "");
    }
  }
  const conv = /<[A-Za-z>]/.test(code) && p.endsWith(".jsx") ? jsxToHtm(code, { file: p }) : { code, usesHtml: false, usesFragment: false };
  return conv;
}

/* imports and exports of a prepared file: what to keep, what to drop */
function analyse(p, code) {
  const ast = parse(code, { sourceType: "module" });
  const cuts = [];
  const vendor = new Set();
  const cross = {};      // url -> Set(names)
  const aliases = [];    // [local, imported]
  const consts = [];     // [local, value]
  const exports = [];
  for (const n of ast.program.body) {
    if (n.type === "ImportDeclaration") {
      cuts.push([n.start, n.end + (code[n.end] === "\n" ? 1 : 0), ""]);
      const s = n.source.value;
      if (s === "react" || s === "react-dom" || s === "react-dom/client" || s === "/cm-vendor.js") {
        for (const sp of n.specifiers) {
          const nm = sp.type === "ImportDefaultSpecifier" ? (s === "react" ? "React" : "ReactDOM") : sp.imported.name;
          if (!VENDOR_NAMES.has(nm)) throw new Error(p + ": vendor name not exported: " + nm);
          if (sp.local.name !== nm) throw new Error(p + ": renamed vendor import " + nm);
          vendor.add(nm);
        }
        continue;
      }
      const target = normalize(join(dirname(p), s)).split("\\").join("/");
      if (ASSETS[target]) { consts.push([n.specifiers[0].local.name, ASSETS[target]]); continue; }
      const g = groupOf(target);
      if (!g) throw new Error(p + ": import of unknown module " + target);
      for (const sp of n.specifiers) {
        if (sp.type === "ImportNamespaceSpecifier") { aliases.push([sp.local.name, NAMESPACE[target], g, target, true]); continue; }
        if (sp.type === "ImportDefaultSpecifier") throw new Error(p + ": default import from " + target);
        aliases.push([sp.local.name, sp.imported.name, g, target, false]);
      }
      continue;
    }
    if (n.type === "ExportNamedDeclaration") {
      if (n.source) throw new Error(p + ": re-export");
      if (n.declaration) {
        cuts.push([n.start, n.declaration.start, ""]);
        const d = n.declaration;
        if (d.type === "VariableDeclaration") d.declarations.forEach(v => exports.push(v.id.name));
        else exports.push(d.id.name);
      } else {
        cuts.push([n.start, n.end + (code[n.end] === "\n" ? 1 : 0), ""]);
        n.specifiers.forEach(sp => { if (sp.local.name !== sp.exported.name) throw new Error(p + ": renamed export"); exports.push(sp.local.name); });
      }
    }
    if (n.type === "ExportDefaultDeclaration" || n.type === "ExportAllDeclaration") throw new Error(p + ": " + n.type);
  }
  let body = code;
  for (const [s, e, t] of cuts.sort((a, b) => b[0] - a[0])) body = body.slice(0, s) + t + body.slice(e);
  return { body: body.replace(/^\s*\n/, ""), vendor, aliases, consts, exports };
}

function vendorLine(names) {
  const order = [...VENDOR_NAMES].filter(n => names.has(n));
  return order.length ? `import { ${order.join(", ")} } from "/cm-vendor.js";\n` : "";
}

/* ---------------- a shared module: several files, one web file ---------------- */
function combine(group, banner) {
  const files = GROUPS[group];
  const vendor = new Set();
  const cross = {};
  const sections = [];
  const exported = [];
  const seenAlias = new Map();
  for (const p of files) {
    const prep = prepare(p);
    if (prep.usesHtml) vendor.add("html");
    if (prep.usesFragment) vendor.add("Fragment");
    const a = analyse(p, prep.code);
    a.vendor.forEach(v => vendor.add(v));
    const pre = [];
    for (const [local, imported, g, target, ns] of a.aliases) {
      if (g !== group) {
        if (ns || local !== imported) throw new Error(p + ": cross-module import must use its own name: " + imported);
        (cross[GROUP_URL[g]] ||= new Set()).add(imported);
        continue;
      }
      if (local === imported && !ns) continue;
      const key = local;
      if (seenAlias.has(key)) { if (seenAlias.get(key) !== imported) throw new Error(p + ": alias clash " + key); continue; }
      seenAlias.set(key, imported);
      pre.push(`const ${local} = ${imported};`);
    }
    for (const [local, value] of a.consts) {
      if (seenAlias.has(local)) continue;
      seenAlias.set(local, value);
      pre.push(`const ${local} = ${JSON.stringify(value)};`);
    }
    let body = (pre.length ? pre.join("\n") + "\n\n" : "") + a.body.trimEnd();
    const label = `/* ================================================================
   ${ABOUT[p] || p}
   (from portal/src/${p})
   ================================================================ */`;
    if (NAMESPACE[p]) {
      body = `const ${NAMESPACE[p]} = (function () {\n${body}\n\nreturn { ${a.exports.join(", ")} };\n})();`;
      exported.push(NAMESPACE[p]);
    } else exported.push(...a.exports);
    sections.push(label + "\n\n" + body + "\n");
  }
  const imports = vendorLine(vendor) + Object.entries(cross).map(([u, s]) => `import { ${[...s].sort().join(", ")} } from "${u}";\n`).join("");
  const text = banner + "\n" + imports + "\n" + sections.join("\n") + `\nexport {\n  ${exported.join(",\n  ")}\n};\n`;
  return { text, exported };
}

/* ---------------- a page: one screen, as an inline classic script ---------------- */
function pageScript(p, { title, page, mount, exportsByUrl }) {
  const prep = prepare(p);
  const a = analyse(p, prep.code);
  const want = { "/cm-vendor.js": new Set(a.vendor) };
  if (prep.usesHtml) want["/cm-vendor.js"].add("html");
  if (prep.usesFragment) want["/cm-vendor.js"].add("Fragment");
  const pre = [];
  for (const [local, imported, g, , ns] of a.aliases) {
    if (ns) throw new Error(p + ": namespace import on a page");
    (want[GROUP_URL[g]] ||= new Set()).add(imported);
    if (local !== imported) pre.push(`const ${local} = ${imported};`);
  }
  for (const [local, value] of a.consts) pre.push(`const ${local} = ${JSON.stringify(value)};`);
  (want["/cm-ui.js"] ||= new Set()).add("mountPage");
  const order = ["/cm-vendor.js", "/cm-core.js", "/cm-ui.js"];
  const loads = order.filter(u => want[u] && want[u].size).map(u => {
    const names = u === "/cm-vendor.js" ? [...VENDOR_NAMES].filter(n => want[u].has(n)) : [...want[u]].sort();
    if (exportsByUrl[u]) names.forEach(n => { if (!exportsByUrl[u].includes(n)) throw new Error(p + ": " + u + " does not export " + n); });
    return `  const { ${names.join(", ")} } = await import("${u}");`;
  }).join("\n");
  const body = ((pre.length ? pre.join("\n") + "\n\n" : "") + a.body.trimEnd()).split("\n").map(l => (l ? "  " + l : l)).join("\n");
  /* Liquid-safe: Power Pages may run Liquid over a page's custom JavaScript,
     which would swallow "{{ ... }}" (htm's style=${{ ... }}) and "{% ... %}".
     A space between the braces means the same to JavaScript. */
  const liquidSafe = t => t.replace(/\{(?=[{%])/g, "{ ").replace(/\}(?=\})/g, "} ");
  return liquidSafe(`/* ${title}: the custom JavaScript of the Power Pages page "${page}".
   Paste into the page's Edit code > JavaScript (or the page's
   custom_javascript file in VS Code for the Web).

   Power Pages runs this as an inline script, so it cannot use import
   statements; it loads the shared web files with import() instead. The
   addresses (/cm-vendor.js, /cm-core.js, /cm-ui.js) are the web files'
   partial URLs; the header template's import map adds ?v= to them.
   (from portal/src/${p}) */

(async function () {
  "use strict";
${loads}

${body}

  ${mount}
})().catch(function (e) {
  var root = document.getElementById("cm-root");
  if (root) root.textContent = "The Compliance Matrix could not start: " + (e && e.message ? e.message : e);
  if (window.console) console.error(e);
});
`);
}

/* ---------------- vendor ---------------- */
async function vendor() {
  const r = await esbuild.build({
    entryPoints: [join(HERE, "vendor-entry.js")],
    bundle: true, format: "esm", minify: true, write: false, legalComments: "none", charset: "utf8",
    target: ["es2020"], define: { "process.env.NODE_ENV": '"production"' }, nodePaths: [join(PORTAL, "node_modules")]
  });
  const js = r.outputFiles[0].text.replace(/<(script)/gi, "\\x3C$1");
  if (/<script/i.test(js)) throw new Error("cm-vendor.js still contains <script");
  return `/* cm-vendor.js: React 18.3.1, ReactDOM 18.3.1 (production builds) and htm 3.1.1,
   as one ES module, served from this site (no CDN).
   React and ReactDOM (c) Meta Platforms, Inc. and affiliates, MIT licence.
   htm (c) Jason Miller, Apache 2.0 licence.
   Exports: React, ReactDOM, createRoot, createPortal, html, Fragment and
   React's hooks. React DOM's one script-tag string is written with \\x3C
   in place of its opening bracket, so Power Pages has nothing to add a
   nonce to. Made by portal/tools/make-manual-setup.mjs
   from the npm packages; there is no reason to edit it by hand. */
` + js;
}

/* ---------------- CSS ---------------- */
/* edits Ben made to the preview site's cm-matrix.css by hand, applied to the
   app layer here so a regenerated file keeps them. Each must match once. */
const CSS_PATCH = [
  [".util{background:var(--navy)}", ".util{background:var(--navy);font-family:var(--sans)}"],
  [".util a{color:var(--cm-blue-30);white-space:nowrap;font-size:12px;", ".util a{color:var(--cm-blue-30);white-space:nowrap;font-size:var(--text-xs);"],
  [".lockup .unit{display:block;white-space:nowrap;font-size:11px;letter-spacing:.12em;", ".lockup .unit{display:block;white-space:nowrap;font-family:var(--sans);font-size:11px;letter-spacing:.02em;"],
  /* the 701 to 900px bug: this rule hid every .tblwrap up to 900px, so the
     Compliance Functions list (cards only from 700px) and the Reporting
     table showed nothing there. Deadlines draws one or the other itself. */
  ["@media(max-width:900px){.tblwrap{display:none}.mobcards{display:grid;gap:var(--sp-3)}}", "@media(max-width:900px){.mobcards{display:grid;gap:var(--sp-3)}}"]
];
const patchCss = text => CSS_PATCH.reduce((t, [a, b]) => {
  if (t.split(a).length !== 2) throw new Error("CSS patch does not match once: " + a);
  return t.replace(a, b);
}, text);

async function css(contentFiles) {
  const STY = join(SRC, "styles");
  const [dds] = await new PurgeCSS().purge({
    content: contentFiles.map(raw => ({ raw, extension: "js" })),
    css: [{ raw: read(join(STY, "dds.css")) }],
    fontFace: false, keyframes: true, variables: false,
    safelist: {
      standard: ["html", "body", "on", "late", "ok", "warn", "due", "bad", "sm", "empty", "today", "out", "z", "rw", "gc", "quiet"],
      greedy: [/^risk/, /^pill/, /^t-/, /^osubpill/, /^button/, /^table/, /^cm-/]
    }
  });
  const fonts = read(join(STY, "fonts.css")).replace(/url\("fonts\/([^"]+)"\)/g, 'url("/$1")');
  const part = (name, about, text) => `/* ================================================================
   ${name}: ${about}
   ================================================================ */
${text.trim()}
`;
  return `/* cm-matrix.css: the Compliance Matrix stylesheet, for every page of the
   preview site (the Header template links it). In this order:
     1. fonts      Sherman Sans and Sherman Serif, from their own web files
     2. tokens     the brand tokens
     3. dds        the SU Digital Design System, the part the pages use
     4. app        the Claude design's app layer
     5. detail     Function Detail
     6. portal     Power Pages additions
     7. extras     quick search, Back bar, banners, the canvas app's extras
     8. pages      separate pages: the preview banner, the header and
                   footer as links, the page template around the screen
   The DDS part is a snapshot: a DDS class the pages start using later has
   to be copied in from the full DDS by hand. */

` + [
    part("1. fonts", "@font-face, files at /sherman-*.woff2", fonts),
    part("2. tokens", "brand tokens (portal/src/styles/tokens.css)", read(join(STY, "tokens.css"))),
    part("3. dds", "SU Digital Design System, purged to what the pages use", dds.css),
    part("4. app", "the design's app layer (app.css)", patchCss(read(join(STY, "app.css")))),
    part("5. detail", "Function Detail (detail.css)", read(join(STY, "detail.css"))),
    part("6. portal", "Power Pages additions (portal.css)", read(join(STY, "portal.css"))),
    part("7. extras", "this build's additions (extras.css)", read(join(STY, "extras.css"))),
    part("8. pages", "separate pages (manual-setup)", read(join(HERE, "pages.css")))
  ].join("\n");
}

/* ---------------- run ---------------- */
const banner = (name, about) => `/* ${name}: ${about}
   Plain browser JavaScript, an ES module served as a Power Pages web file
   (partial URL ${name}, parent page Home). Imports use the other web files'
   partial URLs. No build step: edit this file as it is. Never write the
   text "<" + "script" in it; the check script fails if it appears.
   First made from portal/src by portal/tools/make-manual-setup.mjs. */
`;

const exportsByUrl = {};
if (want("core") || want("ui") || want("pages")) {
  const core = combine("core", banner("cm-core.js", "data access, dates, risk, deadlines, exports. No React components."));
  const ui = combine("ui", banner("cm-ui.js", "shared UI (icons, dialogs, people picker, quick search) and the page shell."));
  exportsByUrl["/cm-core.js"] = core.exported;
  exportsByUrl["/cm-ui.js"] = ui.exported;
  exportsByUrl["/cm-vendor.js"] = [...VENDOR_NAMES];
  if (want("core")) write(join(WF, "cm-core.js"), core.text);
  if (want("ui")) write(join(WF, "cm-ui.js"), ui.text);
}
if (want("vendor")) write(join(WF, "cm-vendor.js"), await vendor());

/* the pages written so far: [source, folder, title, page name, mount call] */
const PAGE_LIST = [
  ["ui/Home.jsx", "home", "Compliance Matrix home", "Home", `mountPage({ screen: "Home", Body: Home, backbar: false });`]
];
if (want("pages")) {
  for (const [p, folder, title, page, mount] of PAGE_LIST) write(join(OUT, "pages", folder, "custom.js"), pageScript(p, { title, page, mount, exportsByUrl }));
}
if (want("css")) {
  const content = [...Object.values(GROUPS).flat().map(sourceOf), ...readdirSync(join(SRC, "ui")).map(f => read(join(SRC, "ui", f))),
    ...readdirSync(join(OUT, "web-templates")).map(f => read(join(OUT, "web-templates", f)))];
  write(join(WF, "cm-matrix.css"), await css(content));
  const fontDir = join(SRC, "styles", "fonts");
  for (const f of readdirSync(fontDir)) write(join(WF, f), readFileSync(join(fontDir, f)));
  for (const [from, to] of Object.entries(ASSETS)) write(join(WF, to.slice(1)), readFileSync(join(SRC, from)));
}
commit();
