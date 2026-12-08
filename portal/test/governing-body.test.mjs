/* The governing body (a new feature on the preview): the filter's values in
   the Compliance Functions address, and the Full matrix download's last
   column. Loads the shared web files as the site serves them, with their
   "/cm-vendor.js" and "/cm-core.js" imports pointed at the files here. */
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync, writeFileSync, mkdtempSync } from "node:fs";
import { join, dirname } from "node:path";
import { tmpdir } from "node:os";
import { fileURLToPath, pathToFileURL } from "node:url";

const WF = join(dirname(fileURLToPath(import.meta.url)), "..", "..", "manual-setup", "web-files");
const dir = mkdtempSync(join(tmpdir(), "cm-gov-"));
const copy = (name, map) => {
  let text = readFileSync(join(WF, name), "utf8");
  for (const [from, to] of map) text = text.split('from "' + from + '"').join('from "' + to + '"');
  writeFileSync(join(dir, name), text);
  return pathToFileURL(join(dir, name)).href;
};
const vendor = pathToFileURL(join(WF, "cm-vendor.js")).href;
const coreUrl = copy("cm-core.js", [["/cm-vendor.js", vendor]]);
const uiUrl = copy("cm-ui.js", [["/cm-vendor.js", vendor], ["/cm-core.js", coreUrl]]);
const core = await import(coreUrl);
const ui = await import(uiUrl);

test("governing body in the address: gov= Federal, State, Other or none, and nothing else", () => {
  for (const v of ["Federal", "State", "Other", "none"]) {
    const f = ui.filterFromUrl("?gov=" + v);
    assert.equal(f.gov, v);
    assert.equal(ui.filterQuery(f), "?gov=" + v);
  }
  for (const v of ["federal", "STATE", "Local", ""]) assert.equal(ui.filterFromUrl("?gov=" + v).gov, "", v);
  assert.equal(ui.filterFromUrl("").gov, "");
  assert.equal(ui.filterQuery({ ...ui.blankFilter, risk: "High", gov: "State" }), "?risk=High&gov=State");
  assert.deepEqual(ui.GOV_VALUES, ["Federal", "State", "Other", "none"]);
});

test("the Full matrix download ends with Governing Body, Not recorded when blank", () => {
  const fn = (id, governingBody) => ({ id, code: id, name: "F " + id, topic: "", area: "", risk: "High", statute: "", citation: "", statuteUrl: "",
    chain: { exec: [], unit: [], compliance: [] }, counsel: null, description: "", reporting: "", deadline: "", resourceLabel: "", resourceUrl: "", links: [], governingBody });
  const csv = core.matrixCsv({ fns: [fn("A", "Federal"), fn("B", "")], gaps: [], flags: [] });
  const lines = csv.split("\r\n");
  assert.match(lines[0], /,Additional Links,Governing Body$/);
  assert.match(lines[1], /,Federal$/);
  assert.match(lines[2], /,Not recorded$/);
});
