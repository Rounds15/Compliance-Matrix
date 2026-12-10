/* End-to-end checks of the printable summaries (a new feature): the page
   "Printable summary" (/print/, manual-setup/pages/print) on the mock site,
   with the separate pages and the preview's settings.

   - each summary on screen and on paper (print media, and a PDF from the
     browser): the record, the Syracuse University heading, the date printed
     and by whom, the footer and page numbers; no navigation or buttons
   - who sees what, against the screens: the rating and the deadlines as
     Function Detail shows them to the same viewer, someone who is not an
     administrator, and View as; a risk area's rating counts for
     administrators only; a person's figures as Home shows them
   - "Include each function's details", a wrong or missing ID
   - the buttons that open it: Function Detail, Directory, Home, Compliance
     Functions and the Risk Dashboard
   Run: node test/print-e2e.mjs */
import { chromium } from "playwright-core";
import assert from "node:assert/strict";
import { startPortal } from "./mock-portal.mjs";
import { addFunctions } from "./functions-data.mjs";

const PREVIEW = {
  "ComplianceMatrix/Backend": "dataverse",
  "ComplianceMatrix/Flow/Read": "", "ComplianceMatrix/Flow/Write": "", "ComplianceMatrix/Flow/AdminWrite": "",
  "ComplianceMatrix/Flow/FindPerson": "", "ComplianceMatrix/Flow/Action": "", "ComplianceMatrix/Flow/Calendar": "",
  "ComplianceMatrix/CacheMinutes": "5", "ComplianceMatrix/AssetVersion": "test1"
};
const G = n => "00000000-0000-4000-8000-" + String(n).padStart(12, "0");
const FOOTER = "Syracuse University Office of Compliance and Enterprise Risk Management. Internal use. Printed copies may be out of date; see the Compliance Matrix for current information.";
/* Camila Ruiz, the signed-in user; Ben Okafor, for View as */
const CAMILA = G(101), BEN = G(111);
/* a spread of records: some Camila's, some not, with and without deadlines */
const IDS = [G(201), G(202), G(203), G(2000), G(2001), G(2002), G(2004), G(2005), G(2008), G(2011), G(2013)];

const browser = await chromium.launch();
let passed = 0, failed = 0;

async function session(name, opts, fn, { width = 1280 } = {}) {
  const portal = await startPortal({ backend: "dataverse", pages: true, governingBody: true, ...opts, settings: { ...PREVIEW, ...(opts.settings || {}) } });
  addFunctions(portal.dv);
  const ctx = await browser.newContext({ viewport: { width, height: 900 } });
  const errors = [];
  const open = async () => {
    const page = await ctx.newPage();
    page.on("pageerror", e => errors.push("pageerror: " + e.message));
    page.on("console", m => { if (m.type() === "error") errors.push("console: " + m.text()); });
    page.on("response", r => { if (r.status() >= 400 && !/favicon/.test(r.url()) && !r.request().isNavigationRequest()) errors.push(r.status() + " " + r.url()); });
    return page;
  };
  try {
    await fn({ portal, open, ctx });
    assert.deepEqual(errors, [], "no errors in the browser");
    console.log("PASS  " + name); passed++;
  } catch (e) {
    console.log("FAIL  " + name + "\n      " + String(e.stack || e).split("\n").slice(0, 8).join("\n      ")); failed++;
  } finally {
    await ctx.close(); await portal.close();
  }
}

async function openPrint(open, portal, query, page) {
  page = page || await open();
  await page.goto(portal.base + "/print/" + query);
  await page.waitForSelector(".pr-sheet", { timeout: 20000 });
  await page.evaluate(() => document.fonts.ready);
  return page;
}
const text = (page, sel) => page.locator(sel).first().innerText().then(t => t.replace(/\s+/g, " ").trim());
/* what Function Detail shows the same viewer: the rating, and whether it lists deadlines */
async function detail(page, portal, id) {
  await page.goto(portal.base + "/function/?id=" + id);
  await page.waitForFunction(() => document.querySelector(".fd .rail-acts button"), null, { timeout: 20000 });
  await page.waitForTimeout(150);
  return page.evaluate(() => ({
    rated: !document.querySelector("#cm-fd-tags [data-cm-risk]").hidden,
    deadlines: !document.getElementById("cm-fd-deadlines").hidden,
    people: [...document.querySelectorAll("#cm-fd-chain .operson-n")].map(e => e.textContent.trim())
  }));
}
const printed = page => page.evaluate(() => ({
  rated: !!document.querySelector(".pr-tags .risk"),
  deadlines: [...document.querySelectorAll(".pr-sec")].find(s => /Deadline and cadence/i.test(s.querySelector(".pr-h").textContent)).querySelectorAll("tbody tr").length,
  text: document.querySelector(".pr-sheet").innerText
}));
const figs = page => page.evaluate(() => Object.fromEntries([...document.querySelectorAll(".pr-fig")].map(f => [f.querySelector(".pr-fl").textContent.trim(), Number(f.querySelector(".pr-n").textContent)])));
const rowRated = page => page.evaluate(() => Object.fromEntries([...document.querySelectorAll("tr[data-pr-row]")].map(r => [r.dataset.prRow.toLowerCase(), !!r.querySelector(".pr-rate .risk")])));
const pdfPages = buf => (buf.toString("latin1").match(/\/Type\s*\/Page(?![s\w])/g) || []).length;

await session("Function summary · the record, the heading, the footer; on paper no navigation or buttons", { admin: true }, async ({ portal, open }) => {
  const fd = await detail(await open(), portal, G(201));
  const page = await openPrint(open, portal, "?fn=" + G(201));
  const s = await printed(page);
  assert.match((await text(page, ".pr-head")).replace("COMPLIANCE MATRIX", "Compliance Matrix"), /Syracuse University Compliance Matrix Function summary Printed [A-Z][a-z]{2} \d{1,2}, \d{4} by Camila Ruiz/);
  assert.equal(await text(page, ".pr-title"), "Clery Act Annual Security Report");
  for (const h of ["Governing statute", "What the obligation is", "Reporting requirement", "Deadline and cadence", "Accountability structure", "Record status", "Syracuse University resource"])
    assert.match(s.text, new RegExp(h, "i"), h);
  for (const n of fd.people) assert.ok(s.text.includes(n), "the Accountability Structure lists " + n);
  /* the description: the matrix loads without it, so the summary reads it first */
  assert.ok(s.text.includes("Publish an annual security report."), "the description");
  assert.equal(await text(page, ".pr-foot"), FOOTER);
  assert.equal(await page.locator(".pr-bar button", { hasText: "Print or save as PDF" }).count(), 1);
  assert.equal(await page.title(), "Clery Act Annual Security Report · Function summary");

  /* on paper */
  await page.emulateMedia({ media: "print" });
  const paper = await page.evaluate(() => {
    const shown = el => !!el && getComputedStyle(el).display !== "none" && !!(el.offsetWidth || el.offsetHeight || el.getClientRects().length);
    return {
      site: [".cm-preview-banner", ".util", ".hdr", ".ftr", ".pr-bar", ".pr-foot"].filter(s => shown(document.querySelector(s))),
      buttons: [...document.querySelectorAll("button, a.button, select, input")].filter(shown).map(b => b.outerHTML.slice(0, 80)),
      sheet: shown(document.querySelector(".pr-sheet")),
      margins: (document.getElementById("cm-print-page") || {}).textContent || ""
    };
  });
  assert.deepEqual(paper.site, [], "the site's parts and the screen's buttons are left off paper");
  assert.deepEqual(paper.buttons, [], "no buttons or controls on paper");
  assert.ok(paper.sheet, "the summary prints");
  assert.ok(paper.margins.includes('"' + FOOTER + '"') && /counter\(page\).*counter\(pages\)/.test(paper.margins), "the footer and page numbers are in each page's margin");
  const pdf = await page.pdf({ format: "Letter" });
  const raw = pdf.toString("latin1");
  assert.ok(/ShermanSans/.test(raw), "Sherman Sans is in the PDF");
  assert.ok(!/LiberationSans|Arial|Helvetica/.test(raw), "no fallback font in the PDF");
  assert.ok(pdfPages(pdf) >= 1 && pdfPages(pdf) <= 3, "one function prints on a few pages: " + pdfPages(pdf));
});

await session("Visibility · not an administrator: the rating and the deadlines as Function Detail shows them", { admin: false }, async ({ portal, open }) => {
  const fdPage = await open(), page = await open();
  let own = 0, other = 0;
  for (const id of IDS) {
    const fd = await detail(fdPage, portal, id);
    await openPrint(open, portal, "?fn=" + id, page);
    const s = await printed(page);
    assert.equal(s.rated, fd.rated, "the rating on " + id + " as Function Detail shows it");
    if (!fd.deadlines) assert.equal(s.deadlines, 0, "no deadlines on " + id + ", as Function Detail");
    if (fd.rated) own++; else other++;
  }
  assert.ok(own && other, "both kinds were checked (" + own + " own, " + other + " not)");
  /* a risk area: no rating counts, and a rating only on the viewer's own functions */
  await openPrint(open, portal, "?area=" + G(4), page);
  const f = await figs(page);
  assert.ok(!("High" in f) && !("Not rated" in f), "no rating counts: " + Object.keys(f));
  assert.ok("Compliance functions" in f && "Open gaps" in f);
  const rows = await rowRated(page);
  for (const [id, rated] of Object.entries(rows)) assert.equal(rated, (await detail(fdPage, portal, id)).rated, "the risk area's row for " + id);
  assert.ok(Object.values(rows).includes(false), "some rows without a rating");
});

await session("Visibility · View as: the rating follows the person; Admin view brings the counts back", { admin: true }, async ({ portal, open }) => {
  const page = await openPrint(open, portal, "?area=" + G(4));
  assert.ok("High" in await figs(page), "an administrator sees the rating counts");
  assert.ok(Object.values(await rowRated(page)).every(Boolean), "and each rating");
  await page.locator(".util-role select").selectOption("p:" + BEN);
  await page.waitForFunction(() => /Viewing as Ben Okafor/.test(document.querySelector(".pr-head").innerText));
  assert.ok(!("High" in await figs(page)), "viewing as Ben: no rating counts");
  /* Ben Okafor is an Executive Owner on 2005 and on nothing like 202 */
  await openPrint(open, portal, "?fn=" + G(2005), page);
  assert.equal((await printed(page)).rated, true, "Ben's own function shows its rating");
  assert.match(await text(page, ".pr-head"), /Viewing as Ben Okafor/);
  await openPrint(open, portal, "?fn=" + G(202), page);
  assert.equal((await printed(page)).rated, false, "a function Ben is not on hides it");
  await openPrint(open, portal, "?person=" + BEN, page);
  assert.ok(Object.values(await rowRated(page)).every(Boolean), "Ben's own summary: each of his functions rated");
  await page.locator(".util-role select").selectOption("Admin");
  await openPrint(open, portal, "?fn=" + G(202), page);
  assert.equal((await printed(page)).rated, true, "Admin view: rated again");
  assert.ok(!/Viewing as/.test(await text(page, ".pr-head")));
});

await session("Person summary · Home's figures, the functions by role, and Include each function's details", { admin: true }, async ({ portal, open }) => {
  const home = await open();
  await home.goto(portal.base + "/");
  await home.waitForSelector(".hm-band .hm-fig", { timeout: 20000 });
  const want = await home.evaluate(() => Object.fromEntries([...document.querySelectorAll(".hm-fig")].map(f => [f.querySelector(".hm-fl").textContent.trim(), Number(f.querySelector(".hm-n").textContent)])));
  const page = await openPrint(open, portal, "?person=" + CAMILA);
  assert.equal(await text(page, ".pr-title"), "Camila Ruiz");
  const got = await figs(page);
  for (const k of ["Compliance functions", "Risk areas", "Due within 90 days", "Past due today"]) assert.equal(got[k], want[k], k + " as Home shows it");
  const heads = await page.locator(".pr-sec .pr-h").allInnerTexts();
  assert.ok(heads.some(h => /^EXECUTIVE OWNER \(\d+\)$/i.test(h.trim())) && heads.some(h => /^COMPLIANCE OWNER \(\d+\)$/i.test(h.trim())), heads.join(" | "));
  assert.equal(await page.locator(".pr-fn").count(), 0, "no details until asked");
  const short = pdfPages(await page.pdf({ format: "Letter" }));
  await page.getByLabel("Include each function's details").check();
  await page.waitForTimeout(100);
  assert.equal(await page.locator(".pr-fn.pr-break").count(), got["Compliance functions"], "one summary per function");
  assert.equal(new URL(page.url()).searchParams.get("details"), "1", "the tick box is in the address");
  await page.emulateMedia({ media: "print" });
  assert.equal(await page.locator(".pr-fn.pr-break").first().evaluate(e => getComputedStyle(e).breakBefore), "page", "each starts a new page");
  const long = pdfPages(await page.pdf({ format: "Letter" }));
  assert.ok(long >= short + got["Compliance functions"], "a page or more each: " + short + " then " + long);
  const again = await openPrint(open, portal, "?person=" + CAMILA + "&details=1");
  assert.equal(await again.getByLabel("Include each function's details").isChecked(), true, "a reload keeps it");
});

await session("Missing · a wrong or missing ID says so", { admin: true }, async ({ portal, open }) => {
  const page = await open();
  for (const [q, msg] of [["?fn=" + G(9999), "That function is not in the matrix"], ["?fn=nonsense", "That function is not in the matrix"],
    ["?person=" + G(9999), "That person is not in the directory"], ["?area=" + G(9999), "That risk area is not in the matrix"],
    ["", "Choose a summary to print from a function, a person in the Directory, or a risk area."]]) {
    await openPrint(open, portal, q, page);
    assert.equal(await text(page, ".pr-missing h2"), msg, q || "no ID");
    assert.equal(await text(page, ".pr-foot"), FOOTER);
  }
});

await session("The buttons that open it · Function Detail, Directory, Home, Compliance Functions, Risk Dashboard", { admin: true }, async ({ portal, open }) => {
  const page = await open();
  const href = async (sel, name) => page.locator(sel, { hasText: name }).first().getAttribute("href");
  await detail(page, portal, G(201));
  assert.equal(await href("#cm-fd-acts a", "Print summary"), "/print/?fn=" + G(201));
  await page.goto(portal.base + "/browse/directory/?person=" + BEN);
  await page.waitForSelector(".dir-rail-ft a", { timeout: 20000 });
  assert.equal(await href(".dir-rail-ft a", "Print functions"), "/print/?person=" + BEN);
  await page.goto(portal.base + "/");
  await page.waitForSelector(".hm-assigned", { timeout: 20000 });
  assert.equal(await href(".hm-assigned a", "Print my functions"), "/print/?person=" + CAMILA);
  await page.goto(portal.base + "/browse/functions/");
  await page.waitForFunction(() => !document.querySelector(".cm-pending") && /Live data/.test((document.querySelector("#cm-footer-status") || {}).innerText || ""), null, { timeout: 20000 });
  assert.equal(await page.locator("#cm-fn-chips a.mx-print").count(), 0, "no risk area picked, no button");
  await page.goto(portal.base + "/browse/functions/?area=" + G(4));
  await page.waitForSelector("#cm-fn-chips a.mx-print", { timeout: 20000 });
  assert.equal(await href("#cm-fn-chips a", "Print this risk area"), "/print/?area=" + G(4));
  await page.locator("#cm-fn-chips a.mx-print").click();
  await page.waitForSelector(".pr-sheet");
  assert.equal(await text(page, ".pr-title"), "Research Integrity");
  await page.goto(portal.base + "/risk/dashboard/");
  await page.waitForSelector(".heat-b", { timeout: 20000 });
  await page.getByRole("button", { name: /^Research Integrity, total/ }).click();
  assert.equal(await href(".mft a", "Print this risk area"), "/print/?area=" + G(4));
});

await session("Any page on paper · the site's header, menus and footer are left off", { admin: true }, async ({ portal, open }) => {
  const page = await open();
  await page.goto(portal.base + "/");
  await page.waitForSelector(".hm-hero", { timeout: 20000 });
  await page.emulateMedia({ media: "print" });
  const shown = await page.evaluate(() => [".cm-preview-banner", ".util", ".hdr", ".ftr"].filter(s => { const e = document.querySelector(s); return e && getComputedStyle(e).display !== "none"; }));
  assert.deepEqual(shown, []);
  assert.ok(await page.locator(".hm-hero").isVisible(), "the page itself prints");
});

await browser.close();
console.log(`\n${passed} of ${passed + failed} printable summary sessions passed.`);
if (failed) process.exit(1);
