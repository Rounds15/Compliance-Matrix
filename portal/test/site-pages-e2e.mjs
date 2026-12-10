/* The rest of the preview site's Liquid pages (manual-setup/pages:
   directory, executive-team, gap-tracker, risk-dashboard, reports,
   flagged-for-review, definitions) against the React screens
   they replace (the single-page build at /matrix/#/...), in the same mock
   site with the same rows (functions-data.mjs, deadlines-data.mjs). Each
   parity check does the same thing on both pages and compares what a
   person sees: the backbar, the page, its controls and buttons, and any
   dialog. Then the parts only the Liquid pages have: the filters in the
   address and Back, the page before any script, the Access Denied
   redirect, and the preview site's refused changes.

   Run: node test/site-pages-e2e.mjs   (needs Chromium) */

import { chromium } from "playwright-core";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { startPortal } from "./mock-portal.mjs";
import { addFunctions } from "./functions-data.mjs";
import { addDeadlines } from "./deadlines-data.mjs";

const PREVIEW = {
  "ComplianceMatrix/Backend": "dataverse",
  "ComplianceMatrix/Flow/Read": "", "ComplianceMatrix/Flow/Write": "", "ComplianceMatrix/Flow/AdminWrite": "",
  "ComplianceMatrix/Flow/FindPerson": "", "ComplianceMatrix/Flow/Action": "", "ComplianceMatrix/Flow/Calendar": "",
  "ComplianceMatrix/CacheMinutes": "5", "ComplianceMatrix/AssetVersion": "test1",
  "ComplianceMatrix/CssUrl": "/single-page/matrix.css"
};
const G = n => "00000000-0000-4000-8000-" + String(n).padStart(12, "0");
const NOT_SAVED = "This is the preview site, so this change was not saved.";
const only = process.argv[2] ? new RegExp(process.argv[2], "i") : null;

const browser = await chromium.launch();
let passed = 0, failed = 0;

async function session(name, opts, fn, { width = 1280, allow = null } = {}) {
  if (only && !only.test(name)) return;
  const portal = await startPortal({ backend: "dataverse", pages: true, ...opts, settings: { ...PREVIEW, ...(opts.settings || {}) } });
  addFunctions(portal.dv);
  addDeadlines(portal.dv);
  const ctx = await browser.newContext({ viewport: { width, height: 900 }, acceptDownloads: true });
  const errors = [];
  const fine = url => /favicon/.test(url) || /su_governingbody/.test(decodeURIComponent(url)) || (allow && allow.test(url));
  const watch = page => {
    page.on("pageerror", e => errors.push("pageerror: " + e.message));
    if (process.env.DBG) page.on("console", m => { if (m.type() === "error") console.log("CONSOLE@" + page.url(), m.text().slice(0, 100)); });
    page.on("console", m => { if (m.type() === "error" && !fine((m.location() || {}).url || "") && !(allow && /status of 403/.test(m.text()))) errors.push("console: " + m.text()); });
    page.on("response", r => { if (r.status() >= 400 && !fine(r.url())) errors.push(r.status() + " " + r.url()); });
    return page;
  };
  try {
    await fn({ portal, ctx, open: async () => watch(await ctx.newPage()) }, errors);
    assert.deepEqual(errors, [], "no errors in the browser");
    console.log("PASS  " + name); passed++;
  } catch (e) {
    if (process.env.DBG) console.log("ERRORS", errors);
    console.log("FAIL  " + name + "\n      " + String(e.stack || e).split("\n").slice(0, 400).join("\n      ")); failed++;
  } finally {
    await ctx.close(); await portal.close();
  }
}

/* each page: its address, the live route, and what shows once it has loaded */
const PAGES = {
  directory: ["/browse/directory/", "directory", ".dir-end, .dir-page .empty"],
  executives: ["/executive-team/", "executives", ".et-card, .page .empty"],
  gaps: ["/risk/gaps/", "gaps", ".page .g-stat"],
  risk: ["/risk/dashboard/", "risk", ".heat, .cm-panel h2"],
  reports: ["/risk/reports/", "reporting", ".page .tabs"],
  flags: ["/risk/flags/", "flags", ".page .g-stat, .cm-panel h2"],
  definitions: ["/definitions/", "definitions", ".df-stat .n:not(:empty)"]
};
const ready = (page, key) => page.waitForFunction(sel => {
  const el = document.querySelector(sel);
  return el && document.querySelector(".backbar") && !document.querySelector("[data-cm-liquid]");
}, PAGES[key][2], { timeout: 20000 });
async function openLiquid(open, portal, key, query = "") {
  const page = await open();
  await page.goto(portal.base + PAGES[key][0] + query);
  await ready(page, key);
  await page.waitForTimeout(150);
  return page;
}
async function openReact(open, portal, key) {
  const page = await open();
  await page.goto(portal.base + "/matrix/#/" + PAGES[key][1]);
  await ready(page, key);
  await page.waitForTimeout(150);
  return page;
}

/* what a person sees (an avatar's initials or photo depends on when the
   photo arrives, so it is left out) */
const seen = page => page.evaluate(() => {
  const vis = el => !!(el.offsetWidth || el.offsetHeight || el.getClientRects().length);
  const root = [...document.querySelectorAll(".page")].find(vis);
  const dialogs = [...document.querySelectorAll("#cm-layer [role=dialog], #cm-layer .modal")].filter(vis);
  const parts = [document.querySelector(".backbar"), root, ...dialogs].filter(Boolean);
  /* hidden with a style for the moment, not emptied: React owns those nodes */
  const hide = document.createElement("style");
  /* and the links to the printable summaries, the preview's alone (a new
     feature; print-e2e.mjs checks them) */
  hide.textContent = '.av, a[href^="/print/"] { display: none !important }';
  document.head.appendChild(hide);
  const lines = parts.map(el => el.innerText.replace(/\u00a0/g, " ").split("\n").map(s => s.trim()).filter(Boolean));
  const buttons = parts.flatMap(p => [...p.querySelectorAll("button, a.button")]).filter(vis);
  hide.remove();
  return {
    lines,
    controls: parts.flatMap(p => [...p.querySelectorAll("input, select, textarea")]).filter(vis).map(c => (c.getAttribute("aria-label") || c.placeholder || "") + "=" + c.value
      + (c.tagName === "SELECT" ? " [" + [...c.options].map(o => o.value + ":" + o.textContent).join("|") + "]" : "")),
    buttons: buttons.map(b => (b.innerText.trim() || b.getAttribute("aria-label") || "") + (b.disabled ? " [off]" : "")
      + (b.getAttribute("aria-pressed") === "true" || b.getAttribute("aria-selected") === "true" || b.classList.contains("on") ? " [on]" : "")),
    pills: root ? [...root.querySelectorAll(".pill, .chip, .stat")].filter(vis).map(p => p.className + " " + p.innerText.trim()) : []
  };
});
/* pages the preview renamed on purpose (README, Differences from live):
   live's line, then the preview's */
const RENAMED = new Map([["Reporting", "Reports"]]);
async function both(pages, step, what) {
  for (const p of pages) { await step(p); await p.waitForTimeout(120); }
  const [a, b] = [await seen(pages[0]), await seen(pages[1])];
  b.lines = b.lines.map(ls => ls.map(l => RENAMED.get(l) || l));
  if (process.env.DBG && JSON.stringify(a) !== JSON.stringify(b)) console.log("URLS", pages.map(p => p.url()), await pages[1].evaluate(() => document.body.innerText.slice(0, 500)));
  assert.deepEqual(a, b, "Liquid page and React screen differ after: " + what);
  return a;
}
const viewAs = v => p => p.locator(".util-role select").selectOption(v);
const click = (sel, text) => p => (text ? p.locator(sel, { hasText: text }) : p.locator(sel)).first().click();
const pickIn = (label, v) => p => p.locator("select[aria-label='" + label + "']").selectOption(v);
const closeDialog = p => p.locator("#cm-layer button", { hasText: /^(Cancel|Close)$/ }).first().click();
const nothing = async () => {};
const toast = (page, t) => page.waitForFunction(x => (document.querySelector(".cm-toast") || {}).innerText === x, t, { timeout: 10000 });
const params = page => Object.fromEntries(new URL(page.url()).searchParams);

/* ================= Directory ================= */

const dirSelect = (n, v) => p => p.locator(".dir-filters select").nth(n).selectOption(v);
const dirType = t => p => p.locator(".dir-filters input").fill(t);

await session("Directory · parity, Admin view: filters, sorts, cards, a profile and its dialogs", { admin: true }, async ({ portal, open }) => {
  const pages = [await openLiquid(open, portal, "directory"), await openReact(open, portal, "directory")];
  await both(pages, nothing, "loading");
  const a = await both(pages, viewAs("Admin"), "Admin view");
  assert.ok(a.buttons.includes("Add person"), a.buttons.join(", "));
  await both(pages, dirType("ruiz"), "a search");
  await both(pages, dirType(""), "clearing the search");
  await both(pages, dirSelect(-1, "Executive Owner"), "Role in chain: Executive Owner");
  await both(pages, dirSelect(-1, "Directory Contact"), "Role in chain: Directory Contact");
  await both(pages, dirSelect(-1, "All"), "Role in chain: All");
  for (const s of ["za", "load", "az"]) await both(pages, pickIn("Sort", s), "sort " + s);
  await both(pages, click(".dir-vt button[aria-label='Card view']"), "cards");
  await both(pages, click(".dir-card", null), "picking a card");
  await both(pages, click(".dir-vt button[aria-label='List view']"), "the list");
  await both(pages, p => p.locator(".dir-table tbody tr").nth(2).click(), "picking a row");
  await both(pages, click(".dir-rail button", "Edit"), "Edit");
  await both(pages, closeDialog, "closing Edit");
  await both(pages, click(".dir-rail button", "Remove"), "Remove");
  await both(pages, closeDialog, "closing Remove");
  await both(pages, click(".ph-r button", "Add person"), "Add person");
  await both(pages, p => p.keyboard.press("Escape"), "closing Add person");
  await both(pages, dirType("zzzz"), "no match");
});

await session("Directory · parity, not an administrator, and narrow screens", { admin: false }, async ({ portal, open }) => {
  const pages = [await openLiquid(open, portal, "directory"), await openReact(open, portal, "directory")];
  const a = await both(pages, nothing, "loading");
  assert.ok(!a.buttons.some(b => /Add person|^Edit|^Remove/.test(b)));
  await both(pages, p => p.locator(".dir-table tbody tr").nth(1).click(), "picking a row");
});

await session("Directory · parity at 900px: cards and the profile dialog", { admin: true }, async ({ portal, open }) => {
  const pages = [await openLiquid(open, portal, "directory"), await openReact(open, portal, "directory")];
  await both(pages, nothing, "loading at 900px");
  await both(pages, click(".dir-card"), "a card opens the profile dialog");
  await both(pages, click("#cm-layer button[aria-label=Close]"), "closing it");
}, { width: 900 });

await session("Directory · the filters and the person stay in the address, and Back restores them; ?person= opens a profile", { admin: true }, async ({ portal, open }) => {
  const page = await openLiquid(open, portal, "directory");
  await dirType("o")(page);
  await dirSelect(-1, "Compliance Owner")(page);
  await pickIn("Sort", "za")(page);
  await click(".dir-vt button[aria-label='Card view']")(page);
  await page.locator(".dir-card").nth(1).click();
  await page.waitForTimeout(150);
  const q = params(page);
  assert.equal(q.q, "o"); assert.equal(q.role, "Compliance Owner"); assert.equal(q.sort, "za"); assert.equal(q.view, "grid"); assert.ok(q.person);
  const before = await seen(page);
  await page.locator(".dir-port").first().click();
  await page.waitForURL(/\/function\/\?id=/);
  await page.goBack();
  await ready(page, "directory");
  await page.waitForTimeout(150);
  assert.deepEqual(await seen(page), before, "the same view after Back");
  const linked = await openLiquid(open, portal, "directory", "?person=" + encodeURIComponent(q.person));
  assert.equal(await linked.locator(".dir-rail h2").innerText(), await page.locator(".dir-rail h2").innerText());
  const plain = await openLiquid(open, portal, "directory");
  assert.equal(new URL(plain.url()).search, "");
});

await session("Directory · Edit is refused with the preview message", { admin: true, readOnly: true }, async ({ portal, open }) => {
  const page = await openLiquid(open, portal, "directory");
  await viewAs("Admin")(page);
  await page.locator(".dir-table tbody tr").first().click();
  await click(".dir-rail button", "Edit")(page);
  await page.locator("#pe-title").fill("Changed title");
  await page.locator("#cm-layer button", { hasText: "Save changes" }).click();
  await toast(page, NOT_SAVED);
  assert.equal(await page.locator("#cm-layer [role=dialog], #cm-layer .modal").count() > 0, true, "the dialog stays open");
}, { allow: /\/_api\// });

/* ================= Executive Team ================= */

await session("Executive Team · parity: cards, sort, the portfolio dialog and its tabs", { admin: true }, async ({ portal, open }) => {
  const pages = [await openLiquid(open, portal, "executives"), await openReact(open, portal, "executives")];
  const a = await both(pages, nothing, "loading");
  assert.ok(a.lines[1].some(l => /^\d+ executive owners$/.test(l)), a.lines[1].join(" | "));
  await both(pages, pickIn("Sort", "port"), "sort by portfolio size");
  await both(pages, click(".et-open"), "a card");
  await both(pages, click("#cm-layer .tab", "Due 90d"), "Due 90d");
  await both(pages, click("#cm-layer .tab", "All functions"), "All functions");
  await both(pages, closeDialog, "Close");
  await both(pages, click(".et-chip.pill"), "the upcoming chip");
});

await session("Executive Team · the sort stays in the address, and Back restores it", { admin: false }, async ({ portal, open }) => {
  const page = await openLiquid(open, portal, "executives");
  await pickIn("Sort", "port")(page);
  await page.waitForTimeout(100);
  assert.equal(params(page).sort, "port");
  const before = await seen(page);
  await click(".et-open")(page);
  await page.locator("#cm-layer .et-row").first().click();
  await page.waitForURL(/\/function\/\?id=/);
  await page.goBack();
  await ready(page, "executives");
  await page.waitForTimeout(150);
  assert.deepEqual(await seen(page), before);
  const body = (await (await fetch(portal.base + "/executive-team/?sort=port")).text()).split('id="cm-root"')[1];
  assert.match(body, /<option value="port" selected>Sort by portfolio size<\/option>/);
});

/* ================= Gap Tracker ================= */

await session("Gap Tracker · parity, Admin view: figures, tabs, levels, a gap's dialog, flagged for review", { admin: true }, async ({ portal, open }) => {
  const pages = [await openLiquid(open, portal, "gaps"), await openReact(open, portal, "gaps")];
  await both(pages, nothing, "loading");
  const a = await both(pages, viewAs("Admin"), "Admin view");
  assert.ok(a.buttons.some(b => /flagged for review/.test(b)), a.buttons.join(", "));
  assert.ok(a.lines[1].some(l => l.startsWith("Every open compliance gap across the institution")));
  for (const l of ["High", "Moderate", "Low", "Unrated", ""]) await both(pages, pickIn("Function risk level", l), "level " + (l || "all"));
  await both(pages, click(".tabs .tab", "Closed"), "Closed");
  await both(pages, click(".gt-row"), "a closed gap");
  await both(pages, closeDialog, "Cancel");
  await both(pages, click(".stat", "Open"), "the Open figure");
  await both(pages, click(".gt-row"), "an open gap");
  await both(pages, p => p.locator("#gap-note").fill("Fixed"), "a closure note");
  await both(pages, closeDialog, "Cancel");
  await both(pages, viewAs("p:" + G(111)), "View as Ben Okafor");
});

await session("Gap Tracker · parity, not an administrator", { admin: false }, async ({ portal, open }) => {
  const pages = [await openLiquid(open, portal, "gaps"), await openReact(open, portal, "gaps")];
  const a = await both(pages, nothing, "loading");
  assert.ok(a.lines[1].some(l => l.startsWith("The compliance gaps on the functions you are in the Accountability Structure for.")));
  assert.ok(!a.buttons.some(b => /flagged for review/.test(b)));
  await both(pages, click(".tabs .tab", "Closed"), "Closed");
});

await session("Gap Tracker · tab and level stay in the address; the page before any script", { admin: true }, async ({ portal, open }) => {
  const page = await openLiquid(open, portal, "gaps");
  await click(".tabs .tab", "Closed")(page);
  await pickIn("Function risk level", "High")(page);
  await page.waitForTimeout(100);
  assert.deepEqual(params(page), { tab: "closed", level: "High" });
  await page.reload(); await ready(page, "gaps");
  assert.equal(await page.locator(".tabs .tab.on").innerText(), (await page.locator(".tabs .tab", { hasText: "Closed" }).innerText()));
  const body = (await (await fetch(portal.base + "/risk/gaps/?tab=closed&level=Low")).text()).split('id="cm-root"')[1].replace(/<script[\s\S]*?<\/script>/g, "");
  assert.match(body, /<h1>Gap Tracker<\/h1>/);
  assert.match(body, /data-tab="closed" aria-selected="true" class="tab on"/);
  assert.match(body, /<option value="Low" selected>Low<\/option>/);
});

await session("Gap Tracker · Mark as closed and Reopen gap are refused with the preview message", { admin: true, readOnly: true }, async ({ portal, open }) => {
  const page = await openLiquid(open, portal, "gaps");
  await viewAs("Admin")(page);
  await click(".gt-row")(page);
  await page.locator("#gap-note").fill("Fixed");
  await page.locator("#cm-layer button", { hasText: "Mark as closed" }).click();
  await toast(page, NOT_SAVED);
  await closeDialog(page);
  await page.locator(".cm-toast").waitFor({ state: "detached", timeout: 10000 });
  await click(".tabs .tab", "Closed")(page);
  await click(".gt-row")(page);
  await page.locator("#gap-reopen").fill("Not fixed");
  await page.locator("#cm-layer button", { hasText: "Reopen gap" }).click();
  await toast(page, NOT_SAVED);
}, { allow: /\/_api\// });

/* ================= Risk Dashboard, Reports, Flagged for Review ================= */

await session("Risk Dashboard · parity: figures, heat map, a cell's functions", { admin: true }, async ({ portal, open }) => {
  const pages = [await openLiquid(open, portal, "risk"), await openReact(open, portal, "risk")];
  await both(pages, nothing, "loading");
  await both(pages, click(".heat-b"), "a heat map cell");
  await both(pages, closeDialog, "Close");
  await both(pages, p => p.locator(".heat td:last-child .heat-b").first().click(), "a total");
});

await session("Restricted pages · View as someone without administrator rights shows No access; Switch to Admin view brings the page back", { admin: true }, async ({ portal, open }) => {
  for (const key of ["risk", "reports", "flags"]) {
    const pages = [await openLiquid(open, portal, key), await openReact(open, portal, key)];
    const a = await both(pages, viewAs("p:" + G(111)), key + ": View as Ben Okafor");
    assert.deepEqual(a.lines[0].slice(-2), ["Risk and Reporting /", "No access"], a.lines[0].join(" | "));
    assert.ok(a.buttons.includes("Switch to Admin view"));
    await both(pages, click(".page button", "Switch to Admin view"), key + ": Switch to Admin view");
    for (const p of pages) await p.close();
  }
});

await session("Restricted pages · someone who is not an administrator goes to the default Access Denied page, as the Access Denied site marker sends them", { admin: false }, async ({ portal, open }) => {
  for (const key of ["risk", "reports", "flags"]) {
    const page = await open();
    await page.goto(portal.base + PAGES[key][0] + "?tab=data");
    await page.waitForURL(/\/access-denied\/\?ReturnUrl=/);
    assert.equal(new URL(page.url()).searchParams.get("ReturnUrl"), PAGES[key][0] + "?tab=data");
    assert.equal(await page.locator("#mainContent h1").innerText(), "Access denied");
    await page.close();
  }
  /* the menu leaves the administrators' pages out */
  const home = await open();
  await home.goto(portal.base + "/browse/functions/");
  const links = await home.locator("a[href='/risk/dashboard/'], a[href='/risk/reports/'], a[href='/risk/flags/']").count();
  assert.equal(links, 0);
  /* and no Matrix page links to a No Access page */
  assert.equal(await home.locator("a[href*='no-access']").count(), 0);
});

await session("Reports · parity: the three tabs, and the tab in the address", { admin: true }, async ({ portal, open }) => {
  const pages = [await openLiquid(open, portal, "reports"), await openReact(open, portal, "reports")];
  const first = await both(pages, nothing, "loading");
  /* the page is Reports (live: Reporting), in the heading and the backbar */
  assert.deepEqual(first.lines[0].slice(-2), ["Risk and Reporting /", "Reports"]);
  assert.equal(await pages[0].locator(".page h1").innerText(), "Reports");
  await both(pages, click(".tabs .tab", "Datasets and connection"), "Datasets and connection");
  await both(pages, click(".tabs .tab", "Exports"), "Exports");
  assert.equal(params(pages[0]).tab, "export");
  const [dl] = await Promise.all([pages[0].waitForEvent("download"), pages[0].locator(".page button", { hasText: "Download" }).first().click()]);
  assert.equal(dl.suggestedFilename(), "compliance-matrix.csv");
  /* the matrix loads without the long text; the file reads it, so it matches the React screen's file */
  const [rdl] = await Promise.all([pages[1].waitForEvent("download"), pages[1].locator(".page button", { hasText: "Download" }).first().click()]);
  const csv = readFileSync(await dl.path(), "utf8");
  assert.match(csv, /Publish an annual security report\./, "a description in the file");
  /* each description, reporting requirement and deadline narrative is in it, as in the React screen's file (which has no Governing Body column) */
  const reactCsv = readFileSync(await rdl.path(), "utf8");
  for (const f of portal.dv.su_compliancefunctions) for (const c of ["su_description", "su_reporting", "su_deadlinenarrative"]) {
    if (!f[c]) continue;
    const cell = f[c].includes(",") || f[c].includes('"') || f[c].includes("\n") ? '"' + f[c].replace(/"/g, '""') + '"' : f[c];
    assert.ok(csv.includes(cell) && reactCsv.includes(cell), c + " of " + f.su_name);
  }
  assert.ok(portal.log.some(l => /^GET \/_api\/su_compliancefunctions\?\$select=su_compliancefunctionid,su_description,su_reporting,su_deadlinenarrative$/.test(l.api || "")), "the file's read of the long text");
  const [ics] = await Promise.all([pages[0].waitForEvent("download"), pages[0].locator(".page button", { hasText: "Download" }).nth(1).click()]);
  assert.equal(ics.suggestedFilename(), "compliance-deadlines.ics");
  await both(pages, click(".tabs .tab", "Embedded report"), "Embedded report");
  const reopened = await openLiquid(open, portal, "reports", "?tab=data");
  assert.equal(await reopened.locator(".tabs .tab.on").innerText(), "Datasets and connection");
});

await session("Reports · with the embed setting, the report shows in the frame and Open in Power BI uses the report address", { admin: true, settings: { "ComplianceMatrix/PowerBIUrl": "https://app.powerbi.com/groups/x", "ComplianceMatrix/PowerBIEmbedUrl": "about:blank#embed" } }, async ({ portal, open }) => {
  const pages = [await openLiquid(open, portal, "reports"), await openReact(open, portal, "reports")];
  await both(pages, nothing, "loading");
  for (const p of pages) {
    assert.equal(await p.locator("iframe.pbi-live").getAttribute("src"), "about:blank#embed");
    assert.equal(await p.locator(".ph-r a").getAttribute("href"), "https://app.powerbi.com/groups/x");
  }
});

await session("Flagged for Review · parity: figures, the list, a function's flags", { admin: true }, async ({ portal, open }) => {
  const pages = [await openLiquid(open, portal, "flags"), await openReact(open, portal, "flags")];
  await both(pages, nothing, "loading");
  await both(pages, p => p.locator(".fl-list .srow").nth(1).click(), "another function");
});

await session("Flagged for Review · Resolve is refused with the preview message", { admin: true, readOnly: true }, async ({ portal, open }) => {
  const page = await openLiquid(open, portal, "flags");
  const n = await page.locator(".fl-entry").count();
  await page.locator(".fl-entry button", { hasText: "Resolve" }).first().click();
  await toast(page, NOT_SAVED);
  assert.equal(await page.locator(".fl-entry").count(), n, "the flag is still there");
}, { allow: /\/_api\// });

/* ================= Definitions ================= */

await session("Definitions · parity, the figures open Compliance Functions, and On this page follows the scroll", { admin: false }, async ({ portal, open }) => {
  const pages = [await openLiquid(open, portal, "definitions"), await openReact(open, portal, "definitions")];
  const a = await both(pages, nothing, "loading");
  assert.ok(a.lines[1].includes("Compliance Risk Rating"));
  for (const p of pages) await click(".df-nav-i", "The record")(p);
  await pages[0].waitForTimeout(900); await pages[1].waitForTimeout(900);
  const b = await both(pages, nothing, "On this page: The record, after the scroll");
  assert.ok(b.buttons.includes("The record [on]"), b.buttons.join(", "));
  const page = pages[0];
  await page.locator(".df-stat", { hasText: "Risk areas" }).click();
  await page.waitForURL(/\/browse\/functions\/\?lens=topic$/);
  const body = (await (await fetch(portal.base + "/definitions/")).text()).split('id="cm-root"')[1].replace(/<script[\s\S]*?<\/script>/g, "");
  assert.match(body, /<dt>Flag<\/dt>/, "the terms are in the page copy");
});

/* ================= the menu headings ================= */

await session("Risk and Reporting · the Redirect sends /risk/ to the Gap Tracker", { admin: false }, async ({ portal, open }) => {
  const page = await open();
  await page.goto(portal.base + "/risk/");
  await page.waitForURL(/\/risk\/gaps\/$/);
  await ready(page, "gaps");
});

await session("Reports · live's old address #/reporting opens /risk/reports/", { admin: true }, async ({ portal, open }) => {
  const page = await open();
  await page.goto(portal.base + "/#/reporting");
  await page.waitForURL(/\/risk\/reports\/$/);
  await ready(page, "reports");
  assert.equal(await page.locator(".page h1").innerText(), "Reports");
});

await browser.close();
console.log(`\n${passed} passed, ${failed} failed`);
if (failed) process.exit(1);
