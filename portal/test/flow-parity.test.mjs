/* The preview's flow calls are live's, so promotion needs only the site
   settings filled in. Compares the code that calls each flow in the
   preview's shared web file (manual-setup/web-files/cm-core.js) with live's
   source (portal/src), the flow settings the preview header passes with
   the ones live's template passes, and checks that no page script calls a
   flow by itself. */
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync, readdirSync } from "node:fs";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";

const PORTAL = join(dirname(fileURLToPath(import.meta.url)), "..");
const MS = join(PORTAL, "..", "manual-setup");
const read = f => readFileSync(f, "utf8");
const core = read(join(MS, "web-files", "cm-core.js"));
const SRC = {
  transport: read(join(PORTAL, "src", "data", "transport.js")),
  actionform: read(join(PORTAL, "src", "data", "actionform.js")),
  sharepoint: read(join(PORTAL, "src", "data", "adapters", "sharepoint.js")),
  dataverse: read(join(PORTAL, "src", "data", "adapters", "dataverse.js")),
  config: read(join(PORTAL, "src", "config.js"))
};

/* the text from a line that starts with start to the first line after it
   that is exactly end (indentation included), without "export " */
function block(text, start, end) {
  const lines = text.split("\n");
  const i = lines.findIndex(l => l.replace(/^export /, "").startsWith(start));
  assert.ok(i >= 0, "found: " + start);
  const j = lines.findIndex((l, k) => k > i && l === end);
  assert.ok(j > i, "end of: " + start);
  return lines.slice(i, j + 1).map(l => l.replace(/^export /, "").trimEnd()).join("\n");
}
/* within one adapter: from its factory to the end of the file or the next factory */
const adapter = (text, name) => {
  const i = text.search(new RegExp("(export )?function " + name + "\\("));
  assert.ok(i >= 0, name);
  const rest = text.slice(i);
  const next = rest.slice(1).search(/\n(export )?function create[A-Z]\w*Adapter\(/);
  return next < 0 ? rest : rest.slice(0, next + 1);
};

test("callFlow and flowUrl (how every flow is called: request body, headers, the answer) are live's", () => {
  for (const name of ["function flowUrl(", "async function callFlow(", "function parseFlowResult("])
    assert.equal(block(core, name, "}"), block(SRC.transport, name, "}"), name);
});

test("the Portal Action form submit (CM - Process portal action and CM - Add to calendar read its row) is live's", () => {
  for (const name of ["function submitActionForm(", "function fillActionForm(", "function afterSubmit(", "function recordId("])
    assert.equal(block(core, name, "}"), block(SRC.actionform, name, "}"), name);
});

test("the flow settings the page reads (cfg.flows) are live's", () => {
  assert.equal(block(core, "    flows: {", "    },"), block(SRC.config, "    flows: {", "    },"));
});

test("the SharePoint backend's flows (Read, Write, AdminWrite, FindPerson) are called as live calls them", () => {
  const a = adapter(core, "createSharePointAdapter"), b = adapter(SRC.sharepoint, "createSharePointAdapter");
  for (const name of ["  const readUrl", "  const writeUrl", "  const adminUrl", "  const findUrl"])
    assert.equal(a.split("\n").find(l => l.startsWith(name)), b.split("\n").find(l => l.startsWith(name)), name);
  for (const [start, end] of [["  async function readList(", "  }"], ["  async function write(", "  }"], ["    async searchPeople(q) {", "    },"]])
    assert.equal(block(a, start, end), block(b, start, end), start);
  assert.match(a, /canSearchPeople: !!findUrl,/);
});

test("the Dataverse backend's flows (Action, Calendar) are called as live calls them, and it does not use FindPerson", () => {
  const a = adapter(core, "createDataverseAdapter"), b = adapter(SRC.dataverse, "createDataverseAdapter");
  for (const [start, end] of [["  async function runAction(", "  }"]])
    assert.equal(block(a, start, end), block(b, start, end), start);
  const cal = t => block(t, "  async function addToCalendar(", "  }");
  assert.equal(cal(a), cal(b));
  for (const t of [a, b]) {
    assert.match(t, /canSearchPeople: false,/);
    assert.ok(!/findPerson|findUrl/.test(t), "no FindPerson call on Dataverse");
  }
});

test("the preview header passes the same ComplianceMatrix/Flow/* settings as live's template", () => {
  const flows = t => [...t.matchAll(/data-flow-[a-z-]+="\{\{ settings\['(ComplianceMatrix\/Flow\/[A-Za-z]+)'\] \| escape \}\}"/g)].map(m => m[0]).sort();
  const live = flows(read(join(PORTAL, "power-pages", "compliance-matrix.webtemplate.liquid")));
  assert.equal(live.length, 6);
  assert.deepEqual(flows(read(join(MS, "web-templates", "header.liquid"))), live);
});

test("no page script calls a flow by itself, and no browser code calls Directory Auto-Create (the link flows do, in Dataverse)", () => {
  for (const d of readdirSync(join(MS, "pages"))) {
    const js = read(join(MS, "pages", d, "custom.js"));
    assert.ok(!/callFlow|cloudflow|logic\.azure|ComplianceMatrix\/Flow|fetch\(/.test(js), d + "/custom.js calls a flow or fetches by itself");
  }
  for (const t of [core, read(join(MS, "web-files", "cm-ui.js")), read(join(MS, "web-templates", "header.liquid"))])
    assert.ok(!/DirectoryCreate/.test(t));
});
