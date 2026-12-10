/* Server time on the mock: the Liquid pages drawn for a matrix of 368 and
   of 736 functions (the size today, and twice it). Compliance Functions
   should not grow with the matrix: Liquid draws only the frame and the
   counts, and the rows come from the script. Function Detail reads every
   function's id once (for Previous and Next) and the functions of its own
   risk area. The figures are the mock's, not the site's; the page sizes are
   exact, the times are loose bounds so a slow machine does not fail them.

   Run: node --test test/server-scale.test.mjs */

import test from "node:test";
import assert from "node:assert/strict";
import { startPortal } from "./mock-portal.mjs";

const G = n => "00000000-0000-4000-8000-" + String(n).padStart(12, "0");

function addMatrix(dv, n) {
  /* the matrix alone, without the mock's own few rows */
  for (const t of ["su_compliancefunctions", "su_functionownerships", "su_functionlinks", "su_compliancegaps", "su_functionflags"]) dv[t].length = 0;
  for (let a = 0; a < 12; a++) dv.su_riskareas.push({ su_riskareaid: G(50000 + a), su_name: "Area " + a });
  for (let d = 0; d < 60; d++) dv.su_domains.push({ su_domainid: G(51000 + d), su_name: "Domain " + d, _su_riskarea_value: G(50000 + d % 12) });
  for (let p = 0; p < 250; p++) dv.su_compliancedirectorys.push({ su_compliancedirectoryid: G(52000 + p), su_name: "Person Number" + p, su_email: "p" + p + "@syr.edu", su_unit: "Unit " + (p % 30), su_active: true });
  let k = 0;
  for (let i = 0; i < n; i++) {
    const id = G(60000 + i);
    dv.su_compliancefunctions.push({ su_compliancefunctionid: id, su_name: "Function " + i, su_functioncode: "F-" + i, _su_riskarea_value: G(50000 + i % 12), _su_domain_value: G(51000 + i % 60),
      su_statute: "Statute " + (i % 40), su_citation: "Cite " + i, su_risk: [100000001, 100000002, 100000003, null][i % 4], su_governingbody: [100000150, 100000151, null][i % 3] });
    for (const [role, c] of [[100000030, 1], [100000031, 1], [100000032, 2], [100000033, 1]]) for (let j = 0; j < c; j++)
      dv.su_functionownerships.push({ su_functionownershipid: G(70000 + k++), _su_function_value: id, _su_person_value: G(52000 + (i * 7 + j * 13 + role) % 250), su_role: role, su_subrole: j ? 100000041 : 100000040 });
    dv.su_functionlinks.push({ su_functionlinkid: G(80000 + i), _su_function_value: id, su_name: "Link " + i, su_url: "https://example.edu/" + i });
    if (i % 6 === 0) dv.su_compliancegaps.push({ su_compliancegapid: G(81000 + i), _su_function_value: id, su_name: "Gap " + i, su_status: 100000020 });
    if (i % 15 === 0) dv.su_functionflags.push({ su_functionflagid: G(82000 + i), _su_function_value: id, su_name: "Flag", su_status: 100000050 });
  }
}

async function measure(n) {
  const portal = await startPortal({ backend: "dataverse", pages: true, governingBody: true, admin: true, settings: { "ComplianceMatrix/Backend": "dataverse", "ComplianceMatrix/AssetVersion": "t" } });
  try {
    addMatrix(portal.dv, n);
    const out = {};
    for (const [k, path] of [["functions", "/browse/functions/"], ["detail", "/function/?id=" + G(60005)]]) {
      let best = Infinity, body = "";
      for (let r = 0; r < 3; r++) {
        const t = performance.now();
        const res = await fetch(portal.base + path);
        body = await res.text();
        assert.equal(res.status, 200, path);
        best = Math.min(best, performance.now() - t);
      }
      out[k] = { ms: best, kb: body.length / 1024, body };
    }
    return out;
  } finally { await portal.close(); }
}

test("server time: Compliance Functions and Function Detail at 368 and 736 functions", async () => {
  const a = await measure(368), b = await measure(736);
  console.log("  368: functions " + Math.round(a.functions.ms) + " ms " + Math.round(a.functions.kb) + " KB, detail " + Math.round(a.detail.ms) + " ms " + Math.round(a.detail.kb) + " KB");
  console.log("  736: functions " + Math.round(b.functions.ms) + " ms " + Math.round(b.functions.kb) + " KB, detail " + Math.round(b.detail.ms) + " ms " + Math.round(b.detail.kb) + " KB");
  /* the counts are right at both sizes */
  assert.match(a.functions.body, /id="cm-fn-count">368 functions</);
  assert.match(b.functions.body, /id="cm-fn-count">736 functions</);
  assert.match(b.functions.body, /<span>Area 0<\/span><span class="n">62<\/span>/, "a risk area's count");
  /* Compliance Functions: the same page at both sizes (the counts change, nothing else) */
  assert.ok(Math.abs(b.functions.kb - a.functions.kb) < 1, "the page does not grow with the matrix: " + a.functions.kb.toFixed(1) + " KB, then " + b.functions.kb.toFixed(1) + " KB");
  assert.ok(a.functions.kb < 120, "Compliance Functions is " + a.functions.kb.toFixed(0) + " KB");
  /* Function Detail: nothing per function in the page, so twice the matrix is the same size */
  assert.ok(Math.abs(b.detail.kb - a.detail.kb) < 1, "Function Detail does not grow with the matrix: " + a.detail.kb.toFixed(1) + " KB, then " + b.detail.kb.toFixed(1) + " KB");
  assert.match(b.detail.body, /<h1 id="cm-fd-title">Function 5<\/h1>/, "the record");
  assert.ok(!/All 61 in Area 5/.test(b.detail.body), "the related functions come from the shell's data, not the server");
  /* loose bounds on the mock's time (before this change: about 220 and 440 ms for Compliance Functions) */
  assert.ok(b.functions.ms < 150, "Compliance Functions took " + Math.round(b.functions.ms) + " ms at 736");
  assert.ok(b.detail.ms < 60, "Function Detail took " + Math.round(b.detail.ms) + " ms at 736");
});
