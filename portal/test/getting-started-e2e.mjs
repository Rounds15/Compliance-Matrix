/* End-to-end checks of the Getting started page (a new feature):
   "Getting started" (/getting-started/, manual-setup/pages/getting-started)
   on the mock site, with the separate pages and the preview's settings.

   - the page draws with the site's shell (header, footer data line, Back),
     its sections in order, On this page linking to each, and no errors
   - each link on the page opens a page of the site, and the two outside
     links read the site settings
   - the shell works here: quick search opens, and finds Getting started
     from another page
   - Home's fifth card and the help box's button, and the footer's link,
     go to it
   - for an administrator, someone who is not one, and View as, the page is
     the same: it has no administrators' section
   - no em dashes in the wording; On this page highlights the section you
     scroll to; it reads on a phone
   Run: node test/getting-started-e2e.mjs */
import { chromium } from "playwright-core";
import assert from "node:assert/strict";
import { startPortal } from "./mock-portal.mjs";

const PREVIEW = {
  "ComplianceMatrix/Backend": "dataverse",
  "ComplianceMatrix/Flow/Read": "", "ComplianceMatrix/Flow/Write": "", "ComplianceMatrix/Flow/AdminWrite": "",
  "ComplianceMatrix/Flow/FindPerson": "", "ComplianceMatrix/Flow/Action": "", "ComplianceMatrix/Flow/Calendar": "",
  "ComplianceMatrix/CacheMinutes": "5", "ComplianceMatrix/AssetVersion": "test1"
};
const G = n => "00000000-0000-4000-8000-" + String(n).padStart(12, "0");
const SECTIONS = ["What the matrix is", "Your role", "Finding your functions", "Deadlines and reminders",
  "Flagging something or logging a gap", "What the risk ratings mean", "Printing a summary", "Who to contact"];

const browser = await chromium.launch();
let passed = 0, failed = 0;

async function session(name, opts, fn, { width = 1280 } = {}) {
  const portal = await startPortal({ backend: "dataverse", pages: true, governingBody: true, ...opts, settings: { ...PREVIEW, ...(opts.settings || {}) } });
  const ctx = await browser.newContext({ viewport: { width, height: 900 } });
  const page = await ctx.newPage();
  const errors = [];
  page.on("pageerror", e => errors.push("pageerror: " + e.message));
  page.on("console", m => { if (m.type() === "error") errors.push("console: " + m.text()); });
  page.on("response", r => { if (r.status() >= 400 && !/favicon/.test(r.url()) && !r.request().isNavigationRequest()) errors.push(r.status() + " " + r.url()); });
  try {
    await fn(page, portal, ctx);
    assert.deepEqual(errors, [], "no errors in the browser");
    console.log("PASS  " + name); passed++;
  } catch (e) {
    console.log("FAIL  " + name + "\n      " + String(e.stack || e).split("\n").slice(0, 8).join("\n      ")); failed++;
  } finally {
    await ctx.close(); await portal.close();
  }
}
/* the page, once the shell has loaded the data (the footer's data line) */
async function openGuide(page, portal) {
  await page.goto(portal.base + "/getting-started/");
  await page.waitForSelector(".gs-page h1");
  await page.waitForFunction(() => /\S/.test((document.getElementById("cm-footer-status") || {}).textContent || ""), null, { timeout: 20000 });
}
const guideText = page => page.locator("#cm-root").innerText();

await session("Page · the shell, the heading, the sections in order, On this page links to each", { admin: true }, async (page, portal) => {
  await openGuide(page, portal);
  assert.equal(await page.title().then(t => typeof t), "string");
  assert.equal((await page.locator(".gs-page h1").innerText()).trim(), "Getting started");
  assert.ok(await page.locator(".hdr").count() && await page.locator(".ftr").count(), "header and footer");
  assert.ok(await page.locator("[data-cm-back]").isVisible(), "Back");
  const heads = (await page.locator(".df-sect h2").allInnerTexts()).map(s => s.trim());
  assert.deepEqual(heads, SECTIONS);
  const nav = await page.locator(".df-nav a").evaluateAll(as => as.map(a => [a.textContent.trim(), a.getAttribute("href")]));
  assert.equal(nav.length, SECTIONS.length);
  for (const [i, [t, href]] of nav.entries()) {
    assert.equal(t, SECTIONS[i]);
    assert.equal(await page.locator(href + " h2").innerText().then(s => s.trim()), SECTIONS[i], href);
  }
  /* a picture is hidden from screen readers; no real buttons in it */
  for (const f of await page.locator(".gs-fig").all()) {
    assert.equal(await f.getAttribute("aria-hidden"), "true");
    assert.equal(await f.locator("button, a, input").count(), 0);
  }
  /* no Liquid left over */
  assert.ok(!/\{\{|\{%|%\}|\}\}/.test(await page.content()));
});

await session("Links · each one opens a page of the site; the outside links read the site settings", {
  admin: true, settings: { "ComplianceMatrix/ComplianceHomeUrl": "https://example.test/compliance-home/", "ComplianceMatrix/ReportConcernUrl": "https://example.test/concern/" }
}, async (page, portal) => {
  await openGuide(page, portal);
  const hrefs = await page.locator(".df-body a").evaluateAll(as => as.map(a => a.getAttribute("href")));
  const inside = [...new Set(hrefs.filter(h => h.startsWith("/")).map(h => h.split("#")[0]))];
  assert.ok(inside.length >= 6, inside.join(" "));
  for (const h of inside) {
    const r = await page.request.get(portal.base + h, { maxRedirects: 0 });
    assert.equal(r.status(), 200, h + " opens");
  }
  assert.ok(hrefs.includes("https://example.test/compliance-home/"), "Compliance Home Page from the setting");
  assert.ok(hrefs.includes("https://example.test/concern/"), "Report a Concern from the setting");
  assert.ok(hrefs.some(h => /^mailto:[^@\s]+@[^@\s]+$/.test(h)), "the office email");
  for (const a of await page.locator('.df-body a[href^="http"]').all()) assert.equal(await a.getAttribute("target"), "_blank");
});

await session("Shell · quick search works here and finds Getting started from another page", { admin: true }, async (page, portal) => {
  await openGuide(page, portal);
  await page.keyboard.press("Control+k");
  await page.waitForSelector(".pal");
  await page.keyboard.press("Escape");
  await page.goto(portal.base + "/browse/deadlines/");
  await page.waitForSelector(".hdr-find");
  await page.locator(".hdr-find").click();
  await page.waitForSelector(".pal");
  await page.locator(".pal input").fill("getting");
  const hit = page.locator(".pal-i", { hasText: "Getting started" }).first();
  await hit.waitFor();
  const [req] = await Promise.all([page.waitForRequest(r => r.isNavigationRequest()), hit.dispatchEvent("mousedown")]);
  assert.equal(new URL(req.url()).pathname, "/getting-started/");
});

await session("Entry points · Home's fifth card, the help box's button and the footer's link", { admin: false }, async (page, portal) => {
  await page.goto(portal.base + "/");
  await page.waitForSelector(".hm-card");
  assert.equal(await page.locator(".hm-card").count(), 5);
  assert.match(await page.locator(".sec-h", { hasText: "Start here" }).innerText(), /Five ways into the matrix/);
  const go = async click => {
    const [req] = await Promise.all([page.waitForRequest(r => r.isNavigationRequest()), click()]);
    const u = new URL(req.url()); await page.goto(portal.base + "/"); await page.waitForSelector(".hm-card");
    return u.pathname;
  };
  assert.equal(await go(() => page.locator(".hm-card", { hasText: "Getting started" }).click()), "/getting-started/");
  assert.equal(await go(() => page.locator(".hm-help button", { hasText: "Open Getting started" }).click()), "/getting-started/");
  const foot = page.locator(".ftr a", { hasText: "Getting started" });
  assert.equal(await foot.count(), 1, "one footer link");
  assert.equal(await foot.getAttribute("href"), "/getting-started/");
});

await session("Viewers · the same page for an administrator, someone who is not one, and View as; no administrators' section", { admin: true }, async (page, portal) => {
  await openGuide(page, portal);
  const admin = await guideText(page);
  assert.ok(!/For administrators/i.test(admin));
  await page.evaluate(id => sessionStorage.setItem("cm-matrix-viewas-v1", JSON.stringify({ mode: "AsUser", personId: id })), G(111));
  await openGuide(page, portal);
  await page.waitForSelector(".cm-sim, #cm-sim *", { timeout: 10000 }).catch(() => {});
  assert.equal(await guideText(page).then(t => t.replace(/^[\s\S]*?Getting started\n/, "")), admin.replace(/^[\s\S]*?Getting started\n/, ""), "View as");
  const portal2 = await startPortal({ backend: "dataverse", pages: true, governingBody: true, admin: false, settings: PREVIEW });
  try {
    await page.goto(portal2.base + "/getting-started/");
    await page.waitForSelector(".gs-page h1");
    assert.deepEqual((await page.locator(".df-sect h2").allInnerTexts()).map(s => s.trim()), SECTIONS, "not an administrator");
  } finally { await portal2.close(); }
});

await session("Wording · no em dashes; On this page follows the scroll; it reads on a phone", { admin: true }, async (page, portal) => {
  await openGuide(page, portal);
  assert.ok(!(await guideText(page)).includes("—"));
  await page.locator("#gs-print").scrollIntoViewIfNeeded();
  await page.evaluate(() => document.getElementById("gs-print").scrollIntoView());
  await page.waitForTimeout(200);
  assert.equal(await page.locator(".df-nav-i.on").getAttribute("data-section"), "print");
  assert.equal(await page.locator(".df-nav-i[aria-current]").count(), 1);
  await page.setViewportSize({ width: 390, height: 800 });
  await page.waitForTimeout(100);
  const over = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
  assert.ok(over <= 0, "no sideways scroll on a phone: " + over);
});

await browser.close();
console.log(`\n${passed} passed, ${failed} failed`);
process.exit(failed ? 1 : 0);
