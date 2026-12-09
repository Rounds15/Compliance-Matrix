/* End-to-end checks for the separate-pages build (manual-setup/), against
   the mock site in its pages mode: the site's Header and Footer
   templates rendered with Liquid around each page's copy and custom
   JavaScript, the shared web files served at their partial URLs, and the
   Dataverse Web API. Settings are the preview site's: every
   ComplianceMatrix/Flow/* empty.

   Run: node test/pages-e2e.mjs   (needs Chromium) */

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

const browser = await chromium.launch();
let passed = 0, failed = 0;

async function session(name, opts, fn, { width = 1280 } = {}) {
  const portal = await startPortal({ backend: "dataverse", pages: true, ...opts, settings: { ...PREVIEW, ...(opts.settings || {}) } });
  const ctx = await browser.newContext({ viewport: { width, height: 900 } });
  const page = await ctx.newPage();
  const errors = [];
  page.on("pageerror", e => errors.push("pageerror: " + e.message));
  page.on("console", m => { if (m.type() === "error" && !/su_governingbody/.test(decodeURIComponent((m.location() || {}).url || ""))) errors.push("console: " + m.text()); });
  /* a page not written yet answers 404; going there is what some checks look for */
  /* the one expected refusal: su_governingbody is not in the preview's fields
     setting yet, so the page asks once with it and again without it */
  page.on("response", r => { if (r.status() >= 400 && !/favicon/.test(r.url()) && !r.request().isNavigationRequest() && !/su_governingbody/.test(decodeURIComponent(r.url()))) errors.push(r.status() + " " + r.url()); });
  try {
    await fn(page, portal, errors);
    assert.deepEqual(errors, [], "no errors in the browser");
    console.log("PASS  " + name); passed++;
  } catch (e) {
    console.log("FAIL  " + name + "\n      " + String(e.stack || e).split("\n").slice(0, 6).join("\n      ")); failed++;
  } finally {
    await ctx.close(); await portal.close();
  }
}
const ready = page => page.waitForSelector("#cm-main .hm-hero, #cm-main .ph, #cm-main .empty", { timeout: 15000 });

await session("Home · draws, preview banner, web files at their partial URLs with ?v=", { admin: true }, async (page, portal) => {
  const asked = [];
  page.on("request", r => asked.push(new URL(r.url()).pathname + new URL(r.url()).search));
  await page.goto(portal.base + "/");
  await ready(page);
  assert.equal(await page.locator(".cm-preview-banner").innerText(), "Preview site. Changes are not saved.");
  const pos = await page.locator(".cm-preview-banner").evaluate(e => getComputedStyle(e).position);
  assert.equal(pos, "fixed");
  for (const f of ["/cm-vendor.js?v=test1", "/cm-core.js?v=test1", "/cm-ui.js?v=test1", "/cm-assets/cm-matrix.css?v=test1", "/cm-site.js?v=test1"])
    assert.ok(asked.includes(f), "requested " + f + " (got " + asked.filter(a => a.startsWith("/cm-")).join(", ") + ")");
  assert.ok(asked.includes("/cm-block-s.png"), "Block S from its web file");
  assert.ok(asked.some(a => /^\/sherman-sans-\d+i?\.woff2$/.test(a)), "a font from its web file");
  /* the stylesheet once: from the header, not also from the head (where
     Power Pages puts a CSS web file whose parent page is Home) */
  assert.deepEqual(asked.filter(a => /cm-matrix\.css/.test(a)), ["/cm-assets/cm-matrix.css?v=test1"], "cm-matrix.css loaded once");
  assert.equal(await page.locator('head link[href*="cm-matrix.css"]').count(), 0, "no head copy of the stylesheet");
  /* each shared module loaded once, so there is one React */
  for (const f of ["/cm-vendor.js", "/cm-core.js", "/cm-ui.js"]) assert.equal(asked.filter(a => a.split("?")[0] === f).length, 1, f + " once");
  assert.match(await page.locator(".hm-h1").innerText(), /foundation of the University/);
  assert.match(await page.locator("#cm-footer-status").innerText(), /Live data from Dataverse/);
});

await session("Header · menus from Main navigation, current page, dropdowns open and close", { admin: true }, async (page, portal) => {
  await page.goto(portal.base + "/");
  await ready(page);
  const tops = await page.locator(".cm-nav > a.navbtn, .cm-nav > .cmh-dd > button.navbtn").allInnerTexts();
  assert.deepEqual(tops.map(t => t.trim()), ["Home", "Browse", "Risk and Reporting", "Executive Team"]);
  assert.match(await page.locator(".cm-nav a.navbtn.on").innerText(), /Home/);
  const browse = page.locator("button.navbtn", { hasText: "Browse" });
  await browse.click();
  const items = await page.locator("#" + await browse.getAttribute("aria-controls") + " .mi-t").allInnerTexts();
  assert.deepEqual(items, ["Compliance Functions", "Deadlines", "Directory"]);
  assert.match(await page.locator(".menu:not([hidden]) .mi-sub").first().innerText(), /Every obligation/);
  await page.keyboard.press("Escape");
  assert.equal(await page.locator(".menu:not([hidden])").count(), 0);
  await page.locator("button.navbtn", { hasText: "Risk and Reporting" }).click();
  assert.deepEqual(await page.locator(".menu:not([hidden]) .mi-t").allInnerTexts(), ["Gap Tracker", "Risk Dashboard", "Reports", "Flagged Items"]);
  await page.mouse.click(5, 600);
  assert.equal(await page.locator(".menu:not([hidden])").count(), 0);
});

await session("Header · a non-administrator's menu leaves out the administrator pages; no View as", { admin: false, user: { email: "jsmith@syr.edu", name: "Jordan Smith" } }, async (page, portal) => {
  await page.goto(portal.base + "/");
  await ready(page);
  await page.locator("button.navbtn", { hasText: "Risk and Reporting" }).click();
  assert.deepEqual(await page.locator(".menu:not([hidden]) .mi-t").allInnerTexts(), ["Gap Tracker"]);
  assert.equal(await page.locator("#cm-viewas").count(), 0);
  assert.equal(await page.locator(".util-role").count(), 0);
});

await session("Phone · the menu button opens the drawer from the same links", { admin: true }, async (page, portal) => {
  await page.goto(portal.base + "/");
  await ready(page);
  assert.equal(await page.locator(".cm-nav").isVisible(), false);
  await page.locator("#cmh-hamb").click();
  assert.ok(await page.locator("#cmh-drawer").isVisible());
  const t = await page.locator("#cmh-drawer").innerText();
  for (const s of ["Home", "Browse", "Compliance Functions", "Risk and Reporting", "Gap Tracker", "Executive Team", "Definitions"]) assert.ok(t.toLowerCase().includes(s.toLowerCase()), s);
  /* as on live: Home first, the two groups, then More with Executive Team and Definitions */
  const order = await page.locator("#cmh-drawer > .di, #cmh-drawer > .dgrp").evaluateAll(es => es.map(e => e.textContent.trim().replace(/\s+/g, " ")));
  assert.equal(order[0], "Home");
  const more = order.findIndex(x => /^More$/i.test(x));
  assert.ok(more > 0, "a More group: " + order.join(" | "));
  assert.deepEqual(order.slice(more + 1), ["Executive Team", "Definitions"]);
  assert.equal(await page.locator('#cmh-drawer > a.di[href="/"] svg').count(), 1, "Home has its icon");
  await page.keyboard.press("Escape");
  assert.equal(await page.locator("#cmh-drawer").isVisible(), false);
}, { width: 390 });

await session("View as · kept from page to page in the tab, banner and Home follow it", { admin: true }, async (page, portal) => {
  await page.goto(portal.base + "/");
  await ready(page);
  const sel = page.locator(".util-role select");
  const other = await sel.locator("optgroup option").evaluateAll(os => os.map(o => ({ v: o.value, t: o.textContent })).find(o => o.t !== "Camila Ruiz"));
  await sel.selectOption(other.v);
  await page.waitForSelector(".sim-banner");
  assert.match(await page.locator(".sim-banner").innerText(), new RegExp("Viewing as " + other.t));
  await page.reload();
  await ready(page);
  assert.equal(await page.locator(".util-role select").inputValue(), other.v);
  assert.match(await page.locator(".sim-banner").innerText(), new RegExp("Viewing as " + other.t));
  await page.locator(".util-role select").selectOption("Admin");
  await page.reload();
  await ready(page);
  assert.equal(await page.locator(".util-role select").inputValue(), "Admin");
  assert.equal(await page.locator(".sim-banner").count(), 0);
});

await session("Search · Ctrl K, \"/\" and the buttons open the quick search; a function opens /function/?id=", { admin: true }, async (page, portal) => {
  await page.goto(portal.base + "/");
  await ready(page);
  await page.keyboard.press("Control+k");
  await page.waitForSelector(".pal");
  await page.keyboard.press("Escape");
  await page.waitForSelector(".pal", { state: "detached" });
  await page.keyboard.press("/");
  await page.waitForSelector(".pal");
  await page.keyboard.press("Escape");
  await page.locator(".hdr-find").click();
  await page.waitForSelector(".pal");
  await page.keyboard.press("Escape");
  await page.locator(".ftr-find").click();
  await page.waitForSelector(".pal");
  await page.locator(".pal input").fill("clery");
  const hit = page.locator(".pal-i", { hasText: "Clery" }).first();
  await hit.waitFor();
  const [req] = await Promise.all([page.waitForRequest(r => new URL(r.url()).pathname === "/function/"), hit.dispatchEvent("mousedown")]);
  assert.match(new URL(req.url()).search, /^\?id=[0-9a-f-]{36}$/);
});

await session("Search · on a page that is not a Matrix page, the same search loads on its own", { admin: true }, async (page, portal) => {
  await page.goto(portal.base + "/profile");
  await page.waitForSelector(".hdr");
  assert.equal(await page.locator("#cm-root").count(), 0);
  await page.keyboard.press("Control+k");
  await page.waitForSelector(".pal", { timeout: 15000 });
  await page.locator(".pal input").fill("Deadlines");
  assert.ok(await page.locator(".pal-i", { hasText: "Deadlines" }).count() > 0);
});

await session("Home · figures and buttons go to the other pages' addresses", { admin: true }, async (page, portal) => {
  await page.goto(portal.base + "/");
  await ready(page);
  const target = async click => {
    const [req] = await Promise.all([page.waitForRequest(r => r.isNavigationRequest()), click()]);
    const u = new URL(req.url());
    await page.goto(portal.base + "/"); await ready(page);
    return u.pathname + u.search;
  };
  assert.equal(await target(() => page.locator(".hm-fig").nth(0).click()), "/browse/functions/?mine=1");
  assert.equal(await target(() => page.locator(".hm-fig").nth(1).click()), "/browse/functions/?mine=1&lens=topic");
  assert.equal(await target(() => page.locator(".hm-fig").nth(2).click()), "/browse/deadlines/");
  await page.locator(".hm-search input").fill("title ix");
  assert.equal(await target(() => page.locator(".hm-search button").click()), "/browse/functions/?q=title+ix");
  assert.equal(await target(() => page.locator(".hm-link", { hasText: "Open gaps" }).click()), "/risk/gaps/");
  assert.equal(await target(() => page.locator(".hm-card", { hasText: "Risk Dashboard" }).click()), "/risk/dashboard/");
  assert.equal(await target(() => page.locator(".hm-card", { hasText: "Getting started" }).click()), "/getting-started/");
  assert.equal(await target(() => page.locator(".hm-help button", { hasText: "Open Getting started" }).click()), "/getting-started/");
  const row = page.locator(".hm-assigned .srow").first();
  assert.match(await target(() => row.click()), /^\/function\/\?id=[0-9a-f-]{36}$/);
});

await session("Old addresses · /#/... (the old /compliance-matrix/#/... once live redirects it) goes to the new page", { admin: true }, async (page, portal) => {
  for (const [from, to] of [["#/deadlines", "/browse/deadlines/"], ["#/functions?q=clery", "/browse/functions/?q=clery"], ["#/gaps", "/risk/gaps/"],
    ["#/functions/00000000-0000-4000-8000-000000000101", "/function/?id=00000000-0000-4000-8000-000000000101"], ["#/executives", "/executive-team/"],
    ["#/directory?person=42", "/browse/directory/?person=42"], ["#/definitions", "/definitions/"]]) {
    await page.goto("about:blank");
    await page.goto(portal.base + "/" + from).catch(e => { if (!/interrupted/.test(e.message)) throw e; });
    await page.waitForURL(u => u.pathname !== "/", { timeout: 15000 });
    const u = new URL(page.url());
    assert.equal(u.pathname + u.search, to, from);
  }
});

await session("Calendar invites · #/functions/<id> after any Matrix page's address opens the function", { admin: true }, async (page, portal) => {
  const id = "00000000-0000-4000-8000-000000000201";
  const go = async from => {
    await page.goto("about:blank");
    await page.goto(portal.base + from).catch(e => { if (!/interrupted/.test(e.message)) throw e; });
    await page.waitForURL(u => u.pathname === "/function/", { timeout: 15000 });
    await page.waitForSelector(".fd-head h1");
    const u = new URL(page.url());
    return u.pathname + u.search + u.hash;
  };
  /* the CM - Add to calendar flow links to the page it was sent from plus #/functions/<id> */
  assert.equal(await go("/browse/deadlines/?scope=open&view=list#/functions/" + id), "/function/?id=" + id);
  assert.equal(await go("/browse/functions/?risk=High#/functions/" + id), "/function/?id=" + id);
  /* from Function Detail itself: the same record, the #/... part dropped without a second load */
  assert.equal(await go("/function/?id=" + id + "#/functions/" + id), "/function/?id=" + id);
  /* an ordinary #anchor stays where it is */
  await page.goto(portal.base + "/definitions/#df-structure");
  await page.waitForSelector("#df-structure");
  await page.waitForTimeout(400);
  const u = new URL(page.url());
  assert.equal(u.pathname + u.hash, "/definitions/#df-structure");
});

await session("Promotion · /compliance-matrix/#/... (live's old links and calendar invites) reach the new page through the redirect", { admin: true, promoted: true }, async (page, portal) => {
  const id = "00000000-0000-4000-8000-000000000101";
  for (const [from, to] of [["/compliance-matrix/#/functions/" + id, "/function/?id=" + id], ["/compliance-matrix#/deadlines", "/browse/deadlines/"],
    ["/compliance-matrix/#/reporting", "/risk/reports/"], ["/compliance-matrix/", "/"]]) {
    await page.goto("about:blank");
    await page.goto(portal.base + from).catch(e => { if (!/interrupted/.test(e.message)) throw e; });
    await page.waitForURL(u => !u.pathname.startsWith("/compliance-matrix") && (to === "/" || u.pathname !== "/"), { timeout: 15000 });
    const u = new URL(page.url());
    assert.equal(u.pathname + u.search, to, from);
  }
});

await session("Signed out · Home sends the visitor to sign in, keeping the address (old #/... included)", { user: null }, async (page, portal) => {
  await page.goto(portal.base + "/#/deadlines");
  await page.waitForURL(u => u.pathname === "/SignIn", { timeout: 15000 });
  assert.equal(new URL(page.url()).searchParams.get("returnUrl"), "/#/deadlines");
  /* a restricted page: Power Pages itself sends the visitor to sign in */
  await page.goto(portal.base + "/browse/deadlines/");
  assert.equal(new URL(page.url()).pathname, "/SignIn");
  assert.equal(new URL(page.url()).searchParams.get("returnUrl"), "/browse/deadlines/");
});

await session("Footer · the live Matrix's columns, Home at /", { admin: true }, async (page, portal) => {
  await page.goto(portal.base + "/");
  await ready(page);
  const cols = await page.locator(".ftr .cols > div").evaluateAll(ds => ds.filter(d => d.querySelector(":scope > .fh")).map(d => [d.querySelector(".fh").textContent.trim(), [...d.querySelectorAll(":scope > a")].map(a => a.textContent.trim() + " " + a.getAttribute("href"))]));
  assert.deepEqual(cols.slice(1), [
    ["Browse", ["Compliance Functions /browse/functions/", "Deadlines /browse/deadlines/", "Directory /browse/directory/", "Executive Team /executive-team/", "Definitions /definitions/"]],
    ["Risk and Reporting", ["Gap Tracker /risk/gaps/", "Risk Dashboard /risk/dashboard/", "Reports /risk/reports/", "Flagged Items /risk/flags/"]],
    ["This site", ["Home /", "Getting started /getting-started/"]],
    ["Resources", ["Compliance Home Page https://finance.syr.edu/office-of-compliance/", "University Policies https://policies.syr.edu/policies/", "Report a Concern https://finance.syr.edu/office-of-compliance/confidential-hotline/", "Power BI Reports https://app.powerbi.com"]]
  ]);
  assert.equal(await page.locator(".hdr .lockup").getAttribute("href"), "/");
});

/* the preview's Main navigation had no Home link after its test pages were
   deleted: the header draws Home itself, first, once */
await session("Header · Home is first in both menus when Main navigation has no Home link", { admin: true, navWithoutHome: true }, async (page, portal) => {
  await page.goto(portal.base + "/browse/functions/");
  await page.waitForSelector(".hdr");
  const tops = await page.locator(".cm-nav > a.navbtn, .cm-nav > .cmh-dd > button.navbtn").allInnerTexts();
  assert.deepEqual(tops.map(t => t.trim()), ["Home", "Browse", "Risk and Reporting", "Executive Team"]);
  assert.equal(await page.locator('.cm-nav > a.navbtn[href="/"]').count(), 1);
  assert.equal((await page.locator(".cm-nav .navbtn.on").innerText()).trim(), "Browse");
  await page.setViewportSize({ width: 390, height: 900 });
  await page.locator("#cmh-hamb").click();
  const order = await page.locator("#cmh-drawer > .di, #cmh-drawer > .dgrp").evaluateAll(es => es.map(e => e.textContent.trim().replace(/\s+/g, " ")));
  assert.equal(order[0], "Home");
  assert.equal(order.filter(x => x === "Home").length, 1);
});

/* the utility strip (View as and your name) wraps instead of pushing the
   page wider, and the Profile menu opens inside the window */
await session("Header · no sideways scroll from 1000px down to a phone, with View as", { admin: true }, async (page, portal) => {
  for (const width of [1000, 960, 900, 850, 820, 800, 730, 701, 700, 600, 390, 320]) {
    await page.setViewportSize({ width, height: 900 });
    await page.goto(portal.base + "/browse/functions/");
    await page.waitForSelector("#cm-viewas select, #cm-viewas .util-role", { timeout: 15000 });
    const m = await page.evaluate(() => ({ doc: document.documentElement.scrollWidth, util: document.querySelector(".util-in").scrollWidth, cut: document.querySelector(".util-in").clientWidth }));
    assert.ok(m.doc <= width, width + "px: page is " + m.doc + "px wide");
    assert.ok(m.util <= m.cut, width + "px: the strip scrolls (" + m.util + " in " + m.cut + ")");
    await page.locator(".cmh-me").click();
    const box = await page.locator("#cmh-user-menu").boundingBox();
    assert.ok(box && box.x >= 0 && box.x + box.width <= width + 1, width + "px: the Profile menu is outside the window " + JSON.stringify(box));
    await page.keyboard.press("Escape");
  }
});

await session("Header · Home is highlighted only on /", { admin: true }, async (page, portal) => {
  await page.goto(portal.base + "/profile");
  await page.waitForSelector(".hdr");
  assert.equal(await page.locator(".cm-nav a.navbtn.on").count(), 0);
});

await session("Preview safety · the page is given no flow, and nothing is written while browsing", { admin: true }, async (page, portal) => {
  await page.goto(portal.base + "/");
  await ready(page);
  const flows = await page.locator("#cm-config").evaluate(e => Object.entries(e.dataset).filter(([k]) => k.startsWith("flow")).map(([, v]) => v));
  assert.equal(flows.length, 6);
  assert.ok(flows.every(v => v === ""), "every flow setting empty");
  const writes = portal.log.filter(l => l.flow || l.form || (l.api && !/^GET /.test(l.api)));
  assert.deepEqual(writes, []);
});

await session("Compliance Function · su_governingbody not created yet: asked for once per tab, then left out", { admin: true }, async (page, portal) => {
  const withIt = [];
  page.on("response", r => { if (/su_compliancefunctions/.test(r.url())) withIt.push([/su_governingbody/.test(decodeURIComponent(r.url())), r.status()]); });
  await page.goto(portal.base + "/");
  await ready(page);
  assert.deepEqual(withIt, [[true, 403], [false, 200]], "refused with the column, then loaded without it");
  await page.evaluate(() => window.sessionStorage.removeItem("cm-matrix-cache-v1"));
  await page.reload();
  await ready(page);
  assert.deepEqual(withIt.slice(2), [[false, 200]], "not asked for again in this tab");
});

/* rows exactly as the Power Pages Web API returns them: every selected
   column present, null when empty, an etag, formatted-value annotations on
   lookups and choices, su_governingbody's choice values (and null), and
   risk area colours in each shape a person might type */
await session("Home · data shaped exactly like the Dataverse responses draws, with no errors", { admin: true, governingBody: true }, async (page, portal) => {
  const { WEBAPI_FIELDS_WITH_OPTIONAL, DEFAULT_SETS } = await import("../src/data/adapters/dataverse.js");
  const dv = portal.dv;
  for (const [table, set] of Object.entries(DEFAULT_SETS)) for (const r of dv[set] || []) {
    for (const c of WEBAPI_FIELDS_WITH_OPTIONAL[table].split(",")) if (!(c in r)) r[c] = null;
    r["@odata.etag"] = 'W/"1234567"';
    for (const c of Object.keys(r)) if (r[c] !== null && (/^_.*_value$/.test(c) || typeof r[c] === "number"))
      r[c + "@OData.Community.Display.V1.FormattedValue"] = String(r[c]);
  }
  dv.su_compliancefunctions.forEach((r, i) => { r.su_governingbody = [100000150, 100000151, 100000152, null][i % 4]; });
  dv.su_riskareas.forEach((r, i) => { r.su_colorhex = [null, "", "F76900", "#F76900", "orange", "  #000E54  "][i % 6]; });
  await page.goto(portal.base + "/");
  await ready(page);
  assert.ok(await page.locator(".hm-hero").count(), "Home drew");
  assert.match(await page.locator("#cm-footer-status").innerText(), /Live data from Dataverse/);
  assert.equal(await page.locator("[role=alert]").count(), 0, "no screen error");
});

await session("Error boundary · a screen that throws shows a message, not a blank page", { admin: true }, async (page, portal, errors) => {
  await page.route(u => new URL(u).pathname === "/", async route => {
    const res = await route.fetch();
    const body = (await res.text()).replace('screen: "Home", Body: Home', 'screen: "Home", Body: function () { throw new Error("a bad value for the test"); }');
    await route.fulfill({ response: res, body });
  });
  await page.goto(portal.base + "/");
  await page.waitForSelector("#cm-main [role=alert]", { timeout: 15000 });
  assert.match(await page.locator("#cm-main [role=alert]").innerText(), /This screen could not be shown[\s\S]*a bad value for the test/);
  assert.ok(await page.locator(".hdr").isVisible(), "the header is still there");
  /* React reports the error it caught; that is the expected console line */
  errors.splice(0, errors.length, ...errors.filter(e => !/a bad value for the test|Compliance Matrix screen error/.test(e)));
});

await session("Admin list · the View as query is limited to this website", { admin: true }, async (page, portal) => {
  await page.goto(portal.base + "/");
  await ready(page);
  assert.ok(portal.fetchxml.some(x => /powerpagesiteid" operator="eq" value="11111111-2222-4333-8444-555555555555"/.test(x)));
});

/* the fonts an element's own text is drawn in, as Chromium reports them (not
   the CSS font-family list), from CSS.getPlatformFontsForNode: main is the
   one that draws the most glyphs */
async function renderedFonts(page, selector) {
  const cdp = await page.context().newCDPSession(page);
  await cdp.send("DOM.enable"); await cdp.send("CSS.enable");
  const { root } = await cdp.send("DOM.getDocument", { depth: -1 });
  const { nodeIds } = await cdp.send("DOM.querySelectorAll", { nodeId: root.nodeId, selector });
  const out = [];
  for (const nodeId of nodeIds) {
    const { fonts } = await cdp.send("CSS.getPlatformFontsForNode", { nodeId });
    const el = await cdp.send("DOM.describeNode", { nodeId });
    const { object } = await cdp.send("DOM.resolveNode", { nodeId });
    const { result } = await cdp.send("Runtime.callFunctionOn", { objectId: object.objectId, functionDeclaration: "function () { return [...this.childNodes].filter(n => n.nodeType === 3).map(n => n.data).join('') }", returnByValue: true });
    out.push({ text: result.value, main: fonts.slice().sort((a, b) => b.glyphCount - a.glyphCount).map(f => f.familyName)[0] || "", all: fonts.map(f => f.familyName + " x" + f.glyphCount).join(", "), node: el.node.localName + "." + (el.node.attributes || []).join(" ") });
  }
  await cdp.detach();
  return out;
}

await session("Fonts · Sherman Sans in the header subtitle, header links, menus and footer, serif text still Sherman Serif, with the Power Pages theme and its a, .a { font-family: Arial } rule loaded", { admin: true }, async (page, portal) => {
  await page.goto(portal.base + "/");
  await ready(page);
  await page.evaluate(() => document.fonts.ready);
  /* the theme is there and would give Arial: to body, and (portalbasictheme.css,
     the Design Studio Styling theme) to links themselves */
  assert.match(await page.evaluate(() => getComputedStyle(document.body).fontFamily), /^Arial/);
  assert.ok(await page.evaluate(() => [...document.styleSheets].some(s => /portalbasictheme\.css/.test(s.href || "") && [...s.cssRules].some(r => r.selectorText === "a, .a" && /Arial/.test(r.style.fontFamily)))), "portalbasictheme.css sets a, .a { font-family: Arial }");
  const checks = {
    "header subtitle": ".hdr .lockup .unit",
    "header title": ".hdr .lockup .app",
    "menu links": ".hdr .cm-nav .navbtn",
    "navy strip links": ".util .util-in > a",
    "your name": ".util .cmh-me",
    "preview banner": ".cm-preview-banner",
    "footer links": ".ftr a",
    "Matrix headline": "#cm-root .hm-h1"
  };
  /* the dropdown and phone menu are hidden until opened */
  await page.locator(".hdr .cm-nav [data-cmh-toggle]").first().click();
  checks["dropdown items"] = ".hdr .menu:not([hidden]) .mi-t";
  for (const [what, sel] of Object.entries(checks)) {
    const fonts = await renderedFonts(page, sel);
    assert.ok(fonts.length, what + ": found " + sel);
    for (const f of fonts) assert.match(f.main, /^Sherman ?Sans/i, what + " (" + sel + ") drawn in " + f.all);
  }
  await page.keyboard.press("Escape");
  /* the serif text stays serif: no font-family: inherit rule (there for the
     theme's a, .a { font-family: Arial }) overrides the Matrix's own serif
     rules. Each rule in cm-matrix.css that sets the serif token, and each
     element on this page it matches. */
  const serif = await page.evaluate(() => {
    const css = [...document.styleSheets].find(s => /\/cm-matrix\.css/.test(s.href || ""));
    const rules = [];
    const walk = list => { for (const r of list) { if (r.cssRules && !r.selectorText) walk(r.cssRules); else if (r.selectorText && /var\(--(?:font-)?serif\)/.test(r.style.fontFamily)) rules.push(r.selectorText); } };
    walk(css.cssRules);
    return rules.flatMap(sel => [...document.querySelectorAll(sel)].filter(e => e.closest(".cm-app, .hdr, .util, .ftr, .drawer")).map((e, i) => ({ sel, i, family: getComputedStyle(e).fontFamily, mark: (e.dataset.serifCheck = sel + "#" + i) })));
  });
  assert.ok(serif.some(x => x.sel === ".hm-lede") && serif.some(x => x.sel === ".hm-asof"), "the home lede and date are on the page: " + serif.map(x => x.sel));
  for (const x of serif) {
    assert.match(x.family, /^ShermanSerif/, x.sel + " computed font-family " + x.family);
    const [f] = await renderedFonts(page, `[data-serif-check="${x.mark}"]`);
    if (f && f.main) assert.match(f.main, /^Sherman ?Serif/i, x.sel + " drawn in " + f.all);
  }
  /* the search dialog is drawn at the end of body, outside #cm-root */
  await page.keyboard.press("Control+k");
  await page.waitForSelector(".pal-scrim");
  await page.locator(".pal-scrim input").fill("title");
  await page.waitForTimeout(200);
  const pal = (await renderedFonts(page, ".pal-scrim *")).filter(f => f.main);
  assert.ok(pal.length, "search dialog has text");
  /* a symbol Sherman Sans does not have (the arrow and return keys in the
     hints) is drawn from a system font; the words are Sherman Sans */
  for (const f of pal) if (/\p{L}/u.test(f.text)) assert.match(f.main, /^Sherman ?Sans/i, "search dialog text \"" + f.text + "\" drawn in " + f.all);
  await page.keyboard.press("Escape");
  await page.setViewportSize({ width: 390, height: 800 });
  await page.locator("#cmh-hamb").click();
  for (const f of await renderedFonts(page, ".drawer .di")) assert.match(f.main, /^Sherman ?Sans/i, "phone menu drawn in " + f.all);
});

/* the theme's Arial on paragraphs and other text elements: Function Detail
   and Definitions draw them in Sherman Sans, and their serif text stays
   Sherman Serif */
await session("Fonts · paragraphs on Function Detail and Definitions in Sherman Sans, with the theme's p { font-family: Arial } rule loaded; serif text still Sherman Serif", { admin: true }, async (page, portal) => {
  addFunctions(portal.dv);
  const TEXT = "#cm-root :is(p, li, td, th, label, dd, dt)";
  for (const [path, wait, must] of [
    ["/function/?id=00000000-0000-4000-8000-000000000201", ".fd .rail-acts button", ".fldg p"],
    ["/definitions/", ".df-stat .n:not(:empty)", "#cm-root p"]
  ]) {
    await page.goto(portal.base + path);
    await page.waitForSelector(wait, { timeout: 20000 });
    await page.evaluate(() => document.fonts.ready);
    assert.ok(await page.evaluate(() => [...document.styleSheets].some(s => /portalbasictheme\.css/.test(s.href || "") && [...s.cssRules].some(r => /(^|, )p(,|$)/.test(r.selectorText) && /Arial/.test(r.style.fontFamily)))), "the theme's paragraph rule is loaded");
    assert.ok(await page.locator(must).count(), path + ": " + must + " is on the page");
    /* each text element: Sherman Sans unless a Matrix serif rule says otherwise */
    const els = await page.evaluate(sel => [...document.querySelectorAll(sel)].map((e, i) => ({ i, family: getComputedStyle(e).fontFamily, mark: (e.dataset.fontCheck = String(i)), text: (e.textContent || "").trim().slice(0, 40) })), TEXT);
    assert.ok(els.length > 5, path + ": text elements found");
    for (const x of els) assert.match(x.family, /^Sherman(Sans|Serif)/, path + ": \"" + x.text + "\" computed " + x.family);
    const [para] = await renderedFonts(page, must);
    assert.match(para.main, /^Sherman ?Sans/i, path + ": " + must + " drawn in " + para.all);
    /* the serif rules in cm-matrix.css still win on this page */
    const serif = await page.evaluate(() => {
      const css = [...document.styleSheets].find(s => /\/cm-matrix\.css/.test(s.href || ""));
      const rules = [];
      const walk = list => { for (const r of list) { if (r.cssRules && !r.selectorText) walk(r.cssRules); else if (r.selectorText && /var\(--(?:font-)?serif\)/.test(r.style.fontFamily)) rules.push(r.selectorText); } };
      walk(css.cssRules);
      return rules.flatMap(sel => [...document.querySelectorAll(sel)].filter(e => e.closest(".cm-app")).map(e => sel + " " + getComputedStyle(e).fontFamily));
    });
    if (path.startsWith("/function/")) assert.ok(serif.length, path + ": serif text on the page");
    for (const x of serif) assert.match(x, / ShermanSerif/, path + ": " + x);
  }
});

await browser.close();
console.log(`\n${passed} of ${passed + failed} page sessions passed.`);
if (failed) process.exit(1);
