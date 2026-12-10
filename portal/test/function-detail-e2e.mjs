/* Function Detail as a Liquid page (manual-setup/pages/function-detail)
   against the React screen it replaces (src/ui/FunctionDetail.jsx, in the
   single-page build at /matrix/#/functions/<id>), in the same mock site
   with the same rows (functions-data.mjs). Each check compares what a
   person sees in the record: the breadcrumb, the head, the read view, the
   rail, and the edit form. Then the parts only the Liquid page has: the
   page before any script, Previous and Next, the not-found panel, New
   function, and the preview site's refused writes.

   Run: node test/function-detail-e2e.mjs   (needs Chromium) */

import { chromium } from "playwright-core";
import assert from "node:assert/strict";
import { startPortal } from "./mock-portal.mjs";
import { addFunctions } from "./functions-data.mjs";

const PREVIEW = {
  "ComplianceMatrix/Backend": "dataverse",
  "ComplianceMatrix/Flow/Read": "", "ComplianceMatrix/Flow/Write": "", "ComplianceMatrix/Flow/AdminWrite": "",
  "ComplianceMatrix/Flow/FindPerson": "", "ComplianceMatrix/Flow/Action": "", "ComplianceMatrix/Flow/Calendar": "",
  "ComplianceMatrix/CacheMinutes": "5", "ComplianceMatrix/AssetVersion": "test1",
  /* the single-page build's stylesheet, for the React screen at /matrix/ */
  "ComplianceMatrix/CssUrl": "/single-page/matrix.css"
};
const G = n => "00000000-0000-4000-8000-" + String(n).padStart(12, "0");
const NOT_SAVED = "This is the preview site, so this change was not saved.";
/* a spread of records: flagged, gaps open and closed, deadlines, no owners,
   two Compliance Owners, Support, links, no domain, legacy rating */
const IDS = [G(201), G(202), G(203), G(2000), G(2001), G(2002), G(2004), G(2005), G(2008), G(2011), G(2013)];

const browser = await chromium.launch();
let passed = 0, failed = 0;

async function session(name, opts, fn, { width = 1280, allow = null } = {}) {
  /* governingBody: the preview's Web API setting lists su_governingbody (README, step 1) */
  const portal = await startPortal({ backend: "dataverse", pages: true, governingBody: true, ...opts, settings: { ...PREVIEW, ...(opts.settings || {}) } });
  addFunctions(portal.dv);
  const ctx = await browser.newContext({ viewport: { width, height: 900 }, javaScriptEnabled: opts.noScript ? false : true });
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

/* the record is in once Take action has its buttons */
const loaded = page => page.waitForFunction(() => document.querySelector(".fd .rail-acts button") || document.querySelector(".cm-noaccess, .noaccess, .empty"), null, { timeout: 20000 });
async function openLiquid(open, portal, query) {
  const page = await open();
  await page.goto(portal.base + "/function/" + query);
  await loaded(page);
  await page.waitForTimeout(150);
  return page;
}
async function openReact(open, portal, id) {
  const page = await open();
  await page.goto(portal.base + "/matrix/#/functions/" + id);
  await loaded(page);
  await page.waitForTimeout(150);
  return page;
}

/* what a person sees in the record, line by line (an avatar's initials or
   photo depends on when the photo arrives, so it is left out) */
const seen = page => page.evaluate(() => {
  const root = document.querySelector(".fd");
  if (!root) return { lines: ["no .fd"] };
  const clone = root.cloneNode(true);
  const T = el => el.innerText.replace(/ /g, " ").split("\n").map(s => s.trim()).filter(Boolean);
  root.querySelectorAll(".av").forEach(a => { a.dataset.cmText = a.textContent; a.textContent = ""; });
  /* "Print summary" is the preview's alone (the printable summaries, a new
     feature; print-e2e.mjs checks it), so the comparison leaves it out */
  const prints = [...root.querySelectorAll('a[href^="/print/"]')];
  prints.forEach(a => { a.dataset.cmDisplay = a.style.display; a.style.display = "none"; });
  const lines = T(root);
  root.querySelectorAll(".av").forEach(a => { a.textContent = a.dataset.cmText; delete a.dataset.cmText; });
  const vis = el => !!(el.offsetWidth || el.offsetHeight || el.getClientRects().length);
  return {
    lines,
    buttons: [...root.querySelectorAll("button")].filter(vis).map(b => b.innerText.trim() + (b.disabled ? " [off]" : "")),
    links: [...root.querySelectorAll("a[href]")].filter(vis).map(a => a.getAttribute("href")),
    risk: [...root.querySelectorAll(".risk")].filter(vis).map(r => r.className + " " + r.innerText.trim()),
    clone: !!clone,
    restored: prints.forEach(a => { a.style.display = a.dataset.cmDisplay; delete a.dataset.cmDisplay; })
  };
});

async function both(pages, step, what) {
  for (const p of pages) { await step(p); await p.waitForTimeout(120); }
  const [a, b] = [await seen(pages[0]), await seen(pages[1])];
  delete a.clone; delete b.clone;
  assert.deepEqual(a, b, "Liquid page and React screen differ after: " + what);
  return a;
}
const toast = page => page.locator(".cm-toast").innerText();

await session("Parity · an administrator: each record matches the React screen", { admin: true }, async ({ portal, open }) => {
  for (const id of IDS) {
    const pages = [await openLiquid(open, portal, "?id=" + id), await openReact(open, portal, id)];
    const a = await both(pages, async () => {}, "loading " + id);
    assert.ok(a.buttons.includes("Edit this record") && a.buttons.includes("Delete this function"), "administrators' buttons on " + id);
    assert.ok(a.risk.length >= 2, "the rating shows in Admin view on " + id);
    for (const p of pages) await p.close();
  }
});

await session("Parity · someone who is not an administrator: their own functions show the rating, others do not", { admin: false }, async ({ portal, open }) => {
  let own = 0, other = 0;
  for (const id of IDS) {
    const pages = [await openLiquid(open, portal, "?id=" + id), await openReact(open, portal, id)];
    const a = await both(pages, async () => {}, "loading " + id);
    assert.ok(!a.buttons.some(b => /Edit this record|Delete this function|Manage people|Add deadline|Clear flag|Change|Manage/.test(b)), "no administrators' buttons on " + id + ": " + a.buttons);
    const rated = a.lines.includes("Risk rating");
    if (rated) own++; else other++;
    for (const p of pages) await p.close();
  }
  assert.ok(own > 0 && other > 0, "both kinds were checked (" + own + " own, " + other + " not)");
});

await session("Parity · View as another person, then back to Admin view", { admin: true }, async ({ portal, open }) => {
  /* Ben Okafor is an Executive Owner on 2005 and on nothing like 202 */
  const ben = "p:" + G(111);
  for (const id of [G(2005), G(202)]) {
    const pages = [await openLiquid(open, portal, "?id=" + id), await openReact(open, portal, id)];
    const a = await both(pages, p => p.locator(".util-role select").selectOption(ben), "View as Ben Okafor on " + id);
    assert.ok(!a.buttons.includes("Edit this record"), "no administrators' buttons while viewing as Ben");
    assert.equal(a.lines.includes("Risk rating"), id === G(2005), "the rating follows Ben's own functions");
    assert.match(await pages[0].locator("#cm-sim").innerText(), /Viewing as Ben Okafor/);
    await both(pages, p => p.locator(".util-role select").selectOption("Admin"), "back to Admin view");
    for (const p of pages) await p.close();
  }
});

await session("Parity · Edit this record, the flag and gap panels, the delete dialog, Cancel", { admin: true }, async ({ portal, open }) => {
  const pages = [await openLiquid(open, portal, "?id=" + G(201)), await openReact(open, portal, G(201))];
  const btn = name => p => p.locator(".fd button", { hasText: name }).first().click();
  const e = await both(pages, btn("Edit this record"), "Edit this record");
  assert.ok(e.lines.includes("Editing - Clery Act Annual Security Report"), "the title while editing");
  assert.ok(e.buttons.includes("Save changes"));
  await both(pages, p => p.locator("#fd-name").fill("Clery Act report, renamed"), "typing a name");
  await both(pages, p => p.locator("#fd-risk").selectOption("Low"), "a rating");
  await both(pages, p => p.locator("#fd-topic").selectOption({ index: 2 }), "another risk area");
  await both(pages, btn("Cancel"), "Cancel");
  await both(pages, btn("Flag for review"), "the flag panel");
  await both(pages, p => p.locator("#fd-flag").fill("Check the citation"), "a reason");
  await both(pages, btn("Log a gap"), "the gap panel");
  await both(pages, btn("Log a gap"), "closing the gap panel");
  for (const p of pages) await p.locator(".fd button", { hasText: "Delete this function" }).click();
  const dialog = await Promise.all(pages.map(p => p.locator(".mbd").innerText()));
  assert.equal(dialog[0], dialog[1], "the delete dialog");
  for (const p of pages) await p.locator(".mft button", { hasText: "Cancel" }).click();
  await both(pages, async () => {}, "after the dialog");
});

await session("Parity · phone width", { admin: true }, async ({ portal, open }) => {
  const pages = [await openLiquid(open, portal, "?id=" + G(202)), await openReact(open, portal, G(202))];
  await both(pages, async () => {}, "loading at 390px");
}, { width: 390 });

await session("Liquid · Previous and Next: each function by name, as live", { admin: true }, async ({ portal, open }) => {
  const page = await openLiquid(open, portal, "?id=" + G(202));
  const react = await openReact(open, portal, G(202));
  for (const dir of ["Next record", "Next record", "Previous", "Previous", "Previous"]) {
    for (const p of [page, react]) {
      await p.locator(".fd-step button", { hasText: dir }).click();
      await loaded(p);
      await p.waitForTimeout(150);
    }
    assert.equal(await page.locator(".fd-head h1").innerText(), await react.locator(".fd-head h1").innerText(), "after " + dir);
    assert.match(page.url(), /\/function\/\?id=[0-9a-f-]{36}$/, "the address names the record");
  }
  /* the first by name has no Previous; the last no Next */
  const names = portal.dv.su_compliancefunctions.map(f => ({ id: f.su_compliancefunctionid, name: f.su_name })).sort((a, b) => a.name.localeCompare(b.name));
  const first = await openLiquid(open, portal, "?id=" + names[0].id);
  assert.ok(await first.locator(".fd-step button", { hasText: "Previous" }).isDisabled());
  assert.ok(!(await first.locator(".fd-step button", { hasText: "Next record" }).isDisabled()));
  const last = await openLiquid(open, portal, "?id=" + names[names.length - 1].id);
  assert.ok(await last.locator(".fd-step button", { hasText: "Next record" }).isDisabled());
});

await session("Liquid · the breadcrumb, a person's name and a related function", { admin: false }, async ({ portal, open }) => {
  const page = await openLiquid(open, portal, "?id=" + G(201));
  await page.locator(".fd .operson-n").first().click();
  await page.waitForURL(/\/browse\/directory\/\?person=/);
  await page.goBack(); await loaded(page);
  await page.locator(".fd .rail-rel").first().click();
  await page.waitForURL(/\/function\/\?id=/);
  await loaded(page);
  assert.notEqual(await page.locator(".fd-head h1").innerText(), "Clery Act Annual Security Report");
  await page.locator(".fd .crumb-link").click();
  await page.waitForURL(/\/browse\/functions\/\?area=/);
  await page.goBack(); await loaded(page);
  await page.locator(".fd .crumb-back").click();
  await page.waitForURL(/\/browse\/functions\/$/);
});

await session("Liquid · a missing, unknown or malformed id shows live's not-found panel", { admin: true }, async ({ portal, open }) => {
  for (const q of ["?id=" + G(9999), "?id=not-an-id", "?id=" + G(201) + "x", "", "?id="]) {
    const page = await open();
    await page.goto(portal.base + "/function/" + q);
    await page.waitForFunction(() => /That function is not in the matrix/.test(document.querySelector("#cm-main").innerText) && document.getElementById("cm-live"), null, { timeout: 15000 });
    const text = await page.locator("#cm-main").innerText();
    assert.match(text, /That function is not in the matrix/, q);
    assert.match(text, /It may have been deleted, or the link is from another environment\./, q);
    await page.locator("#cm-main button", { hasText: "Browse functions" }).click();
    await page.waitForURL(/\/browse\/functions\/$/);
    await page.close();
  }
  /* braces and capitals, as Dataverse sometimes writes an id, still open the record */
  const page = await openLiquid(open, portal, "?id={" + G(201).toUpperCase() + "}");
  assert.equal(await page.locator(".fd-head h1").innerText(), "Clery Act Annual Security Report");
});

await session("Liquid · New function (?new=1) for an administrator matches the React screen", { admin: true }, async ({ portal, open }) => {
  const liquid = await open();
  await liquid.goto(portal.base + "/function/?new=1");
  await liquid.waitForSelector("#cm-fd-new .fd-head");
  const react = await open();
  await react.goto(portal.base + "/matrix/#/functions/new");
  await react.waitForSelector(".fd-head");
  const pages = [liquid, react];
  const a = await both(pages, async () => {}, "New function");
  assert.ok(a.lines.includes("New compliance function"));
  assert.ok(a.buttons.includes("Create function"));
  await both(pages, p => p.locator("#fd-name").fill("A new one"), "typing a name");
  await both(pages, p => p.locator("#fd-topic").selectOption({ index: 1 }), "a risk area");
});

await session("Liquid · New function (?new=1) for someone who is not an administrator: no access", { admin: false }, async ({ portal, open }) => {
  const page = await open();
  await page.goto(portal.base + "/function/?new=1");
  await page.waitForFunction(() => /Administrator access required/.test(document.querySelector("#cm-fd-new").innerText), null, { timeout: 15000 });
  assert.equal(await page.locator("#cm-fd-new #fd-name").count(), 0, "no form");
});

await session("Liquid · the page before any script: the record from one query, the loading message, nothing for administrators, no dates", { admin: true, noScript: true }, async ({ portal }) => {
  const before = portal.fetchxml.length;
  const res = await fetch(portal.base + "/function/?id=" + G(201));
  const text = await res.text();
  const body = text.split('id="cm-root"')[1].replace(/<script[\s\S]*?<\/script>/g, "");
  assert.match(body, /<h1 id="cm-fd-title">Clery Act Annual Security Report<\/h1>/);
  assert.match(body, /Jeanne Clery Act/);
  assert.match(body, /id="cm-fd-loading"[\s\S]*?Loading the Compliance Matrix/, "the loading message");
  /* the owners, gaps, flags, links and related functions come from the shell's data, not the server */
  const outside = body.replace(/<template[\s\S]*?<\/template>/g, "");
  assert.ok(!/Grace Whitfield/.test(outside), "no owner names from the server");
  assert.ok(/<template id="cm-fd-t-person">/.test(body) && /<template id="cm-fd-t-gap">/.test(body), "the templates the script copies");
  const qs = portal.fetchxml.slice(before).map(q => q.xml || q).filter(x => /su_compliancefunction|su_functionownership|su_compliancegap|su_functionflag|su_functionlink|su_counselassignment/.test(x));
  assert.equal(qs.length, 1, "one query for the page: " + qs.length);
  assert.match(qs[0], /<fetch count="1">/);
  assert.ok(!/link-entity/.test(qs[0]), "no joins");
  assert.ok(!/Edit this record|Delete this function|Manage people|Add deadline/.test(body), "no administrators' parts");
  assert.ok(!/\b20\d\d-\d\d-\d\d\b|\d{1,2}\/\d{1,2}\/20\d\d/.test(body.replace(/data-[a-z-]+="[^"]*"/g, "").replace(/href="[^"]*"/g, "")), "Liquid writes no dates");
  /* the rating is in the page source, hidden on screen until the script decides (as live) */
  assert.match(body, /data-cm-risk hidden/);
});

await session("Liquid · the long text: the shell's read leaves it out; an administrator's Edit reads the record's, someone else reads none", { admin: true }, async ({ portal, open }) => {
  const page = await openLiquid(open, portal, "?id=" + G(201));
  const gets = () => portal.log.map(l => decodeURIComponent(l.api || "")).filter(a => a.startsWith("GET /_api/su_compliancefunctions"));
  await page.waitForFunction(() => { const b = [...document.querySelectorAll(".fd button")].find(x => x.innerText.trim() === "Edit this record"); return b && !b.disabled; }, null, { timeout: 10000 });
  const shell = gets().filter(a => a.includes("?$select=su_compliancefunctionid,su_name"));
  assert.ok(shell.length && shell.every(a => !/su_description|su_reporting|su_deadlinenarrative/.test(a)), "the shell's read: " + shell[0]);
  assert.ok(gets().includes("GET /_api/su_compliancefunctions(" + G(201) + ")?$select=su_compliancefunctionid,su_description,su_reporting,su_deadlinenarrative"), "one record's text: " + gets().join(" | "));
  await page.locator(".fd button", { hasText: "Edit this record" }).click();
  const row = portal.dv.su_compliancefunctions.find(r => r.su_compliancefunctionid === G(201));
  assert.equal(await page.locator("#fd-description").inputValue(), row.su_description || "");
  assert.equal(await page.locator("#fd-reporting").inputValue(), row.su_reporting || "");
  assert.equal(await page.locator("#fd-deadline").inputValue(), row.su_deadlinenarrative || "");
});

await session("Liquid · the long text: someone who is not an administrator reads none of it", { admin: false }, async ({ portal, open }) => {
  await openLiquid(open, portal, "?id=" + G(201));
  assert.ok(!portal.log.some(l => /su_description/.test(decodeURIComponent(l.api || ""))), "no long text read");
});

await session("Header · early data: each of the shell's reads is made once (the header starts it, the page uses it); a fresh copy in the tab reads nothing; the tab icon", { admin: false }, async ({ portal, open }) => {
  const reads = () => portal.log.map(l => decodeURIComponent(l.api || "")).filter(a => /^GET \/_api\/su_[a-z]+\?\$select=/.test(a) && !/su_description|\$skiptoken/.test(a));
  const page = await openLiquid(open, portal, "?id=" + G(201));
  const first = reads();
  const tables = first.map(a => a.split("?")[0]);
  assert.equal(tables.length, 10, "ten reads: " + tables.join(", "));
  assert.equal(new Set(tables).size, 10, "each table once: " + tables.join(", "));
  assert.ok(await page.evaluate(() => !!window.cmEarly && Object.keys(window.cmEarly).length === 0), "the page used each early read");
  /* the next page in the same tab, within CacheMinutes: no reads at all */
  await page.goto(portal.base + "/function/?id=" + G(202));
  await loaded(page);
  await page.waitForTimeout(300);
  assert.equal(reads().length, 10, "no reads on the next page: " + reads().slice(10).join(", "));
  assert.equal(await page.evaluate(() => window.cmEarly), undefined, "nothing started early");
  /* the tab icon: in the head, and served */
  const icon = await page.evaluate(() => { const l = document.head.querySelector('link[rel="icon"]'); return l && l.getAttribute("href"); });
  assert.match(icon, /^\/cm-assets\/cm-favicon\.png\?v=test1$/);
  const res = await fetch(portal.base + "/cm-assets/cm-favicon.png");
  assert.equal(res.status, 200);
  assert.equal(res.headers.get("content-type"), "image/png");
});

await session("Liquid · the data cannot be loaded: the record stays, the message says so, with Try again", { admin: true, webApiOff: ["su_functionownership"] }, async ({ portal, open }) => {
  const page = await open();
  await page.goto(portal.base + "/function/?id=" + G(201));
  await page.waitForSelector("#cm-fd-loading [data-cm-error]", { timeout: 20000 });
  const text = await page.locator("#cm-fd-loading").innerText();
  assert.match(text, /The matrix could not be loaded/);
  assert.ok(!/Loading the Compliance Matrix/.test(text), "the loading message is replaced");
  assert.ok(await page.locator("#cm-fd-loading button", { hasText: "Try again" }).isVisible());
  assert.equal(await page.locator(".fd-head h1").innerText(), "Clery Act Annual Security Report", "Liquid's record is still there");
  assert.ok(await page.locator("#cm-fd-chain").isHidden(), "no half-drawn structure");
}, { allow: /su_functionownership|status of 404/ });

await session("Liquid · a saved change: the page loads again, Liquid draws the record as saved, the toast stays", { admin: true }, async ({ portal, open }) => {
  const page = await openLiquid(open, portal, "?id=" + G(202));
  await page.locator(".fd button", { hasText: "Edit this record" }).click();
  await page.locator("#fd-description").fill("Verify each new hire within three days.");
  await Promise.all([page.waitForEvent("load"), page.locator(".fd button", { hasText: "Save changes" }).click()]);
  await loaded(page);
  assert.match(page.url(), new RegExp("/function/\\?id=" + G(202) + "$"));
  assert.match(await page.locator("#cm-fd-read").innerText(), /Verify each new hire within three days\./);
  assert.ok(await page.locator(".cm-toast").count(), "the toast is kept across the reload");
  /* a gap, logged by an administrator */
  await page.locator(".fd button", { hasText: "Log a gap" }).click();
  await page.locator("#fd-gap-t").fill("Late forms in October");
  await Promise.all([page.waitForEvent("load"), page.locator(".fd-panel button", { hasText: "Log gap" }).click()]);
  await loaded(page);
  assert.match(await page.locator("#cm-fd-read").innerText(), /Late forms in October/);
});

/* the preview site: read-only table permissions and empty flow settings */
await session("Preview · each refused change says so and leaves the page as it was", { admin: true, readOnly: true }, async ({ portal, open }) => {
  const page = await openLiquid(open, portal, "?id=" + G(201));
  const url = page.url();
  const tryIt = async (what, steps) => {
    await steps();
    await page.waitForFunction(t => (document.querySelector(".cm-toast") || {}).innerText === t, NOT_SAVED, { timeout: 10000 })
      .catch(async () => { throw new Error(what + ": the toast says " + JSON.stringify(await page.locator(".cm-toast").innerText().catch(() => null))); });
    assert.equal(page.url(), url, what + ": still on the record");
    assert.equal(await page.locator(".fd-head h1").count(), 1, what + ": the record is still there");
    /* an error toast stays 7 seconds; wait for it to go, so the next one is new */
    await page.locator(".cm-toast").waitFor({ state: "detached", timeout: 10000 });
  };
  const click = name => page.locator(".fd button", { hasText: name }).first().click();
  await tryIt("Flag for review", async () => { await click("Flag for review"); await page.locator("#fd-flag").fill("Check"); await click("Submit flag"); });
  await click("Cancel");
  await tryIt("Log a gap", async () => { await click("Log a gap"); await page.locator("#fd-gap-t").fill("A gap"); await page.locator(".fd-panel button", { hasText: "Log gap" }).click(); });
  await click("Cancel");
  await tryIt("Clear flag", () => click("Clear flag"));
  await tryIt("Edit this record", async () => { await click("Edit this record"); await page.locator("#fd-description").fill("Changed"); await click("Save changes"); });
  await click("Cancel");
  await tryIt("Complete?", async () => { await click("Complete?"); await page.locator("#cm-reason").fill("Done"); await page.locator(".mft button", { hasText: "Confirm" }).click(); });
  await page.locator(".mft button", { hasText: "Cancel" }).click();
  await tryIt("Delete this function", async () => { await click("Delete this function"); await page.locator(".mft button", { hasText: "Delete permanently" }).click(); });
  await page.locator(".mft button", { hasText: "Cancel" }).click();
  /* New function */
  await page.goto(portal.base + "/function/?new=1");
  await page.waitForSelector("#cm-fd-new #fd-name");
  await page.locator("#fd-name").fill("A new one");
  await page.locator("#fd-topic").selectOption({ label: "Safety and Security" });
  await page.locator("#fd-area").selectOption({ index: 1 });
  await page.locator(".fd button", { hasText: "Create function" }).click();
  await page.waitForFunction(t => (document.querySelector(".cm-toast") || {}).innerText === t, NOT_SAVED, { timeout: 10000 });
  assert.match(page.url(), /\?new=1$/);
}, { allow: /\/_api\// });

/* ================= New feature: the governing body ================= */

/* functions-data.mjs: G(2000) is Federal, G(2001) State, G(2002) none recorded */
await session("New feature · governing body: Liquid draws the badge and the row, with Not recorded when blank", { admin: true }, async ({ portal }) => {
  const body = async id => (await (await fetch(portal.base + "/function/?id=" + id)).text()).split('id="cm-root"')[1].replace(/<script[\s\S]*?<\/script>/g, "");
  const fed = await body(G(2000));
  assert.match(fed, /<span class="fd-chip fd-gov" id="cm-fd-govchip">Federal<\/span>/);
  assert.match(fed, /<dt id="cm-fd-govdt">Governing body<\/dt><dd id="cm-fd-govdd">Federal<\/dd>/);
  const blank = await body(G(2002));
  assert.match(blank, /<span class="fd-chip fd-gov" id="cm-fd-govchip" hidden><\/span>/);
  assert.match(blank, /<dd id="cm-fd-govdd"><span class="sub">Not recorded<\/span><\/dd>/);
});

await session("New feature · governing body: with the script, the badge and row stay; Edit offers Not recorded, Federal, State, Other", { admin: true, readOnly: true }, async ({ portal, open }) => {
  const page = await openLiquid(open, portal, "?id=" + G(2001));
  const chip = page.locator("#cm-fd-govchip");
  assert.equal(await chip.innerText(), "State");
  assert.equal(await page.locator("#cm-fd-govdd").innerText(), "State");
  await page.locator(".fd button", { hasText: "Edit this record" }).first().click();
  const sel = page.locator("#fd-governingbody");
  assert.deepEqual(await sel.locator("option").allInnerTexts(), ["Not recorded", "Federal", "State", "Other"]);
  assert.equal(await sel.inputValue(), "State");
  await sel.selectOption("Other");
  /* the header follows the edit before it is saved */
  assert.equal(await page.locator(".fd-head .fd-gov").first().innerText(), "Other");
  await page.locator(".fd button", { hasText: "Save changes" }).first().click();
  await page.waitForFunction(t => (document.querySelector(".cm-toast") || {}).innerText === t, NOT_SAVED, { timeout: 10000 });
  await page.locator(".fd button", { hasText: "Cancel" }).first().click();
  await page.waitForTimeout(100);
  assert.equal(await chip.innerText(), "State", "a refused save leaves the record as it was");
  /* Not recorded hides the badge */
  const blank = await openLiquid(open, portal, "?id=" + G(2002));
  assert.equal(await blank.locator("#cm-fd-govchip").isHidden(), true);
  assert.equal(await blank.locator("#cm-fd-govdd").innerText(), "Not recorded");
}, { allow: /\/_api\// });

await session("New feature · governing body: a site whose Web API setting leaves the column out keeps what Liquid drew", { admin: true, governingBody: false }, async ({ portal, open }) => {
  const page = await openLiquid(open, portal, "?id=" + G(2000));
  assert.equal(await page.locator("#cm-fd-govchip").innerText(), "Federal");
  assert.equal(await page.locator("#cm-fd-govdd").innerText(), "Federal");
  await page.locator(".fd button", { hasText: "Edit this record" }).first().click();
  assert.equal(await page.locator("#fd-governingbody").count(), 0, "no dropdown when the column cannot be saved");
});

await browser.close();
console.log(`\n${passed} passed, ${failed} failed`);
if (failed) process.exit(1);
