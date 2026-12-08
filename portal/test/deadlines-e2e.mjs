/* Deadlines as a Liquid page (manual-setup/pages/deadlines) against the
   React screen it replaces (src/ui/Deadlines.jsx, in the single-page build
   at /matrix/#/deadlines), in the same mock site with the same rows
   (functions-data.mjs, deadlines-data.mjs). Each check does the same thing
   on both pages and compares what a person sees: the head, the pills, the
   filter bar, the calendar or the list, the side panel. Then the parts only
   the Liquid page has: the filters in the address and Back, the links in
   from Home and old #/deadlines addresses, the page before any script, and
   the preview site's refused Complete and Reverse.

   Run: node test/deadlines-e2e.mjs   (needs Chromium) */

import { chromium } from "playwright-core";
import assert from "node:assert/strict";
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

const browser = await chromium.launch();
let passed = 0, failed = 0;

async function session(name, opts, fn, { width = 1280, allow = null } = {}) {
  const portal = await startPortal({ backend: "dataverse", pages: true, ...opts, settings: { ...PREVIEW, ...(opts.settings || {}) } });
  addFunctions(portal.dv);
  addDeadlines(portal.dv);
  const ctx = await browser.newContext({ viewport: { width, height: 900 }, acceptDownloads: true });
  const errors = [];
  const fine = url => /favicon/.test(url) || /su_governingbody/.test(decodeURIComponent(url)) || (allow && allow.test(url));
  const watch = page => {
    page.on("pageerror", e => errors.push("pageerror: " + e.message));
    page.on("console", m => { if (m.type() === "error" && !fine((m.location() || {}).url || "") && !(allow && /status of 403/.test(m.text()))) errors.push("console: " + m.text()); });
    page.on("response", r => { if (r.status() >= 400 && !fine(r.url())) errors.push(r.status() + " " + r.url()); });
    return page;
  };
  try {
    await fn({ portal, ctx, open: async () => watch(await ctx.newPage()) }, errors);
    assert.deepEqual(errors, [], "no errors in the browser");
    console.log("PASS  " + name); passed++;
  } catch (e) {
    console.log("FAIL  " + name + "\n      " + String(e.stack || e).split("\n").slice(0, 400).join("\n      ")); failed++;
  } finally {
    await ctx.close(); await portal.close();
  }
}

/* loaded: the pills are in */
const loaded = page => page.waitForFunction(() => document.querySelector(".ph .pill.late"), null, { timeout: 20000 });
async function openLiquid(open, portal, query = "") {
  const page = await open();
  await page.goto(portal.base + "/browse/deadlines/" + query);
  await loaded(page);
  await page.waitForTimeout(150);
  return page;
}
async function openReact(open, portal) {
  const page = await open();
  await page.goto(portal.base + "/matrix/#/deadlines");
  await loaded(page);
  await page.waitForTimeout(150);
  return page;
}

/* what a person sees on the page (an avatar's initials or photo depends on
   when the photo arrives, so it is left out) */
const seen = page => page.evaluate(() => {
  const root = document.querySelector(".fbar").closest(".page");
  const vis = el => !!(el.offsetWidth || el.offsetHeight || el.getClientRects().length);
  root.querySelectorAll(".av").forEach(a => { a.dataset.cmText = a.textContent; a.textContent = ""; });
  const lines = root.innerText.replace(/ /g, " ").split("\n").map(s => s.trim()).filter(Boolean);
  root.querySelectorAll(".av").forEach(a => { a.textContent = a.dataset.cmText; delete a.dataset.cmText; });
  return {
    lines,
    controls: [...root.querySelectorAll(".fbar input, .fbar select")].filter(vis).map(c => (c.getAttribute("aria-label") || "") + "=" + c.value),
    buttons: [...root.querySelectorAll("button")].filter(vis).map(b => b.innerText.trim() + (b.disabled ? " [off]" : "") + (b.getAttribute("aria-pressed") === "true" || b.getAttribute("aria-selected") === "true" ? " [on]" : "")),
    cells: [...root.querySelectorAll(".calcell")].map(c => c.className),
    rows: [...root.querySelectorAll(".dl-row, .fcard")].filter(vis).map(r => r.className + " " + (r.getAttribute("style") || "")),
    pills: [...root.querySelectorAll(".pill")].filter(vis).map(p => p.className + " " + p.innerText.trim())
  };
});
async function both(pages, step, what) {
  for (const p of pages) { await step(p); await p.waitForTimeout(100); }
  const [a, b] = [await seen(pages[0]), await seen(pages[1])];
  assert.deepEqual(a, b, "Liquid page and React screen differ after: " + what);
  return a;
}
const btn = name => p => p.locator(".page button", { hasText: name }).first().click();
const scope = v => p => p.locator("select[aria-label=Scope]").selectOption(v);
const sort = v => p => p.locator("select[aria-label=Sort]").selectOption(v);
const type = t => p => p.locator("input[aria-label='Search deadlines']").fill(t);
const tab = t => p => p.locator(".vt button", { hasText: t }).click();

await session("Parity · Admin view: calendar, paging, days, Coming up, list, scopes, sorts, search", { admin: true }, async ({ portal, open }) => {
  const pages = [await openLiquid(open, portal), await openReact(open, portal)];
  await both(pages, async () => {}, "loading (administrators start in User view)");
  const a = await both(pages, p => p.locator(".util-role select").selectOption("Admin"), "Admin view");
  assert.ok(a.lines.includes("Every recurring and one-off due date in the matrix. Reminder emails go out automatically at 90, 30, and 0 days, then weekly once overdue."), "the Admin view subtitle");
  assert.ok(a.cells.length >= 28);
  await both(pages, btn("Next"), "next month");
  await both(pages, btn("Next"), "the month after");
  await both(pages, btn("Previous"), "back a month");
  await both(pages, btn("Today"), "Today");
  await both(pages, p => p.locator(".calcell:not(.empty):not(.out)").first().click(), "picking a day");
  await both(pages, p => p.locator(".calcell:not(.empty):not(.out)").first().click(), "the same day again");
  await both(pages, p => p.locator(".cal-side .caldrow").first().click(), "a Coming up row");
  for (const s of ["late", "done", "all", "open"]) await both(pages, scope(s), "scope " + s);
  await both(pages, type("report"), "a search");
  await both(pages, type("zzzz"), "a search with no match (calendar)");
  await both(pages, tab("List"), "the list, empty");
  await both(pages, type(""), "clearing the search");
  for (const s of ["owner", "cadence", "due"]) await both(pages, sort(s), "sort " + s);
  for (const s of ["late", "done", "all", "open"]) await both(pages, scope(s), "list scope " + s);
  await both(pages, tab("Calendar"), "back to the calendar");
  await both(pages, p => p.locator(".ph .pill.late").click(), "the overdue pill");
});

await session("Parity · an administrator in User view: My deadlines and All deadlines", { admin: true }, async ({ portal, open }) => {
  const pages = [await openLiquid(open, portal), await openReact(open, portal)];
  const a = await both(pages, p => p.locator(".util-role select").selectOption("User"), "User view");
  assert.ok(a.buttons.includes("My deadlines [on]") && a.buttons.includes("All deadlines"), a.buttons.join(", "));
  assert.ok(a.lines.some(l => l.startsWith("Due dates for the functions you are in the Accountability Structure for.")));
  const b = await both(pages, btn("All deadlines"), "All deadlines");
  assert.ok(b.lines.some(l => l.startsWith("Every recurring and one-off due date in the matrix.")));
  await both(pages, tab("List"), "the list");
  await both(pages, btn("My deadlines"), "My deadlines");
  await both(pages, p => p.locator(".util-role select").selectOption("p:" + G(111)), "View as Ben Okafor");
  await both(pages, p => p.locator(".util-role select").selectOption("Admin"), "back to Admin view");
});

await session("Parity · someone who is not an administrator", { admin: false }, async ({ portal, open }) => {
  const pages = [await openLiquid(open, portal), await openReact(open, portal)];
  const a = await both(pages, async () => {}, "loading");
  assert.ok(!a.buttons.some(b => /My deadlines|All deadlines/.test(b)));
  await both(pages, tab("List"), "the list");
  await both(pages, scope("all"), "All");
});

for (const width of [900, 700, 390]) await session("Parity · " + width + "px: cards, and the list first on a phone", { admin: true }, async ({ portal, open }) => {
  const pages = [await openLiquid(open, portal), await openReact(open, portal)];
  await both(pages, async () => {}, "loading at " + width + "px");
  await both(pages, tab("List"), "the list");
  await both(pages, tab("Calendar"), "the calendar");
}, { width });

await session("Liquid · the filters stay in the address, and Back from a function restores them", { admin: true }, async ({ portal, open }) => {
  const page = await openLiquid(open, portal);
  await btn("Next")(page);
  await tab("List")(page);
  await scope("all")(page);
  await sort("owner")(page);
  await type("report")(page);
  await page.waitForTimeout(100);
  const u = new URL(page.url());
  assert.equal(u.pathname, "/browse/deadlines/");
  assert.equal(u.searchParams.get("scope"), "all");
  assert.equal(u.searchParams.get("view"), "list");
  assert.equal(u.searchParams.get("sort"), "owner");
  assert.equal(u.searchParams.get("q"), "report");
  assert.match(u.searchParams.get("month"), /^\d{4}-\d{2}$/);
  const before = await seen(page);
  await page.locator(".dl-row").first().click();
  await page.waitForURL(/\/function\/\?id=/);
  await page.goBack();
  await loaded(page);
  await page.waitForTimeout(150);
  assert.deepEqual(await seen(page), before, "the same view after Back");
  /* the month comes back too */
  await tab("Calendar")(page);
  const month = await page.locator(".calmo").innerText();
  await page.reload(); await loaded(page);
  assert.equal(await page.locator(".calmo").innerText(), month);
  /* All deadlines, for an administrator in User view */
  await page.locator(".util-role select").selectOption("User");
  await btn("All deadlines")(page);
  await page.waitForTimeout(100);
  assert.equal(new URL(page.url()).searchParams.get("all"), "1");
  await page.reload(); await loaded(page);
  assert.equal(await page.locator(".dl-all button[aria-pressed=true]").innerText(), "All deadlines");
  /* a plain address opens as live does */
  await page.locator(".util-role select").selectOption("Admin");
  const plain = await openLiquid(open, portal);
  assert.equal(new URL(plain.url()).search, "");
  assert.equal(await plain.locator(".vt button[aria-selected=true]").innerText(), "Calendar");
});

await session("Liquid · links in: Home's figure, the menu, Function Detail, and old #/deadlines addresses", { admin: true }, async ({ portal, open }) => {
  const page = await open();
  await page.goto(portal.base + "/");
  await page.waitForSelector(".hm-fig");
  await page.locator(".hm-fig", { hasText: "Due within 90 days" }).click();
  await page.waitForURL(/\/browse\/deadlines\/$/);
  await loaded(page);
  for (const old of ["/#/deadlines", "/#deadlines", "/?x=1#/deadlines"]) {
    await page.goto(portal.base + old);
    await page.waitForURL(/\/browse\/deadlines\/$/);
    await loaded(page);
  }
  await page.goto(portal.base + "/function/?id=" + G(2000));
  await page.locator(".fd button", { hasText: "See all deadlines" }).click();
  await page.waitForURL(/\/browse\/deadlines\/$/);
  await loaded(page);
  assert.equal(await page.locator(".ph h1").innerText(), "Deadlines");
});

await session("Liquid · the page before any script: the frame, the filters from the address, no dates", { admin: true }, async ({ portal }) => {
  const text = await (await fetch(portal.base + "/browse/deadlines/?scope=late&view=list&sort=owner&q=a%22b")).text();
  const body = text.split('id="cm-root"')[1].replace(/<script[\s\S]*?<\/script>/g, "");
  assert.match(body, /<h1>Deadlines<\/h1>/);
  assert.match(body, /<option value="late" selected>Overdue only<\/option>/);
  assert.match(body, /<option value="owner" selected>Sort by owner<\/option>/);
  assert.match(body, /id="cm-dl-sort" aria-label="Sort">/, "Sort shows in the list view");
  assert.match(body, /value="a(&quot;|&#34;)b"/, "the search, escaped");
  assert.match(body, /data-view="list" aria-selected="true"/);
  assert.match(body, /Loading the Compliance Matrix/);
  assert.ok(!/\b20\d\d-\d\d-\d\d\b/.test(body.replace(/data-[a-z-]+="[^"]*"/g, "")), "Liquid writes no dates");
  const plain = (await (await fetch(portal.base + "/browse/deadlines/")).text()).split('id="cm-root"')[1];
  assert.match(plain, /id="cm-dl-sort" aria-label="Sort" hidden>/, "Sort hidden in the calendar");
});

await session("Liquid · Add to my calendar downloads the file; administrators get live's message", { admin: true }, async ({ portal, open }) => {
  const page = await openLiquid(open, portal);
  const [dl] = await Promise.all([page.waitForEvent("download"), btn("Add this month to my calendar")(page)]);
  assert.match(dl.suggestedFilename(), /\.ics$/);
  assert.match(await page.locator(".cm-toast").innerText(), /No Outlook invite was sent because the site setting ComplianceMatrix\/Flow\/Calendar is empty\./);
  await tab("List")(page);
  const [dl2] = await Promise.all([page.waitForEvent("download"), btn("Add these deadlines to my calendar")(page)]);
  assert.equal(dl2.suggestedFilename(), "compliance-deadlines.ics");
});

await session("Preview · Complete? and Reverse are refused with the preview message, the page stays", { admin: true, readOnly: true }, async ({ portal, open }) => {
  const page = await openLiquid(open, portal, "?view=list&scope=all");
  const url = page.url();
  for (const name of ["Complete?", "Reverse"]) {
    await page.locator(".dl-row button", { hasText: name }).first().click();
    await page.locator("#cm-reason").fill("Because");
    await page.locator(".mft button", { hasText: name === "Reverse" ? "Reverse" : "Confirm" }).click();
    await page.waitForFunction(t => (document.querySelector(".cm-toast") || {}).innerText === t, NOT_SAVED, { timeout: 10000 });
    assert.equal(page.url(), url);
    assert.ok(await page.locator(".dl-row").count() > 0, "the list is still there");
    await page.locator(".mft button", { hasText: "Cancel" }).click();
    await page.locator(".cm-toast").waitFor({ state: "detached", timeout: 10000 });
  }
}, { allow: /\/_api\// });

await browser.close();
console.log(`\n${passed} passed, ${failed} failed`);
if (failed) process.exit(1);
