/* Compliance Functions as a Liquid page (manual-setup/pages/functions)
   against the React screen it replaces (src/ui/Functions.jsx, in the
   single-page build at /matrix/#/functions), in the same mock site with
   the same rows (functions-data.mjs). Each check does the same thing on
   both pages (type in the search box, click a facet, a lens, a chip, the
   pager) and compares what a person sees: the count line, the chips, each
   facet's label, count and state, the rows on the page, the pager, the
   groups and the end of the list. Then the parts only the Liquid page has:
   the page as Liquid draws it before any script (what Design Studio's
   canvas shows), the address, phone cards, and the first Compliance Owner.

   Run: node test/functions-e2e.mjs   (needs Chromium) */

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

const browser = await chromium.launch();
let passed = 0, failed = 0;

async function session(name, opts, fn, { width = 1280, data = addFunctions } = {}) {
  const portal = await startPortal({ backend: "dataverse", pages: true, ...opts, settings: { ...PREVIEW, ...(opts.settings || {}) } });
  if (data) data(portal.dv);
  const ctx = await browser.newContext({ viewport: { width, height: 900 } });
  const errors = [];
  const watch = page => {
    page.on("pageerror", e => errors.push("pageerror: " + e.message));
    page.on("console", m => { if (m.type() === "error" && !/su_governingbody/.test(decodeURIComponent((m.location() || {}).url || ""))) errors.push("console: " + m.text()); });
    page.on("response", r => { if (r.status() >= 400 && !/favicon/.test(r.url()) && !/su_governingbody/.test(decodeURIComponent(r.url()))) errors.push(r.status() + " " + r.url()); });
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

/* both pages, loaded, with the data in (the footer's data line comes with it) */
/* the Liquid page: its footer line comes with the data; the React screen
   draws only once the data is in */
const loaded = page => page.waitForFunction(() => document.querySelector(".mx-page") && !document.querySelector(".cm-pending") &&
  (!document.getElementById("cm-live") || /Live data/.test((document.querySelector("#cm-footer-status") || {}).innerText || "")), null, { timeout: 20000 });
/* the rail's sections fold (the preview's alone), so the comparisons with
   the React screen open each one first */
const openFolds = page => page.evaluate(() => document.querySelectorAll("#cm-fn-rail details").forEach(d => { d.open = true; }));
async function openLiquid(open, portal, query = "", { folds = true } = {}) {
  const page = await open();
  await page.goto(portal.base + "/browse/functions/" + query);
  await loaded(page);
  if (folds) { await openFolds(page); await page.waitForTimeout(30); }
  return page;
}
async function openReact(open, portal) {
  const page = await open();
  await page.goto(portal.base + "/matrix/#/functions");
  await loaded(page);
  return page;
}

/* what a person sees on the screen */
const seen = page => page.evaluate(() => {
  const root = document.querySelector(".mx-page");
  const vis = el => !!(el.offsetWidth || el.offsetHeight || el.getClientRects().length) && getComputedStyle(el).visibility !== "hidden";
  const T = el => (el ? el.innerText.replace(/ /g, " ").replace(/\s+/g, " ").trim() : null);
  const q = s => [...root.querySelectorAll(s)].filter(vis);
  return {
    head: q(".ph > div:first-child").map(T),
    actions: q(".ph-r button").map(T),
    search: root.querySelector(".mx-bar input").value,
    lens: q(".mx-lens button").map(b => T(b) + (b.classList.contains("on") ? " [on]" : "") + " " + b.getAttribute("aria-selected")),
    count: q(".mx-chips .count").map(T),
    chips: q(".mx-chip, .mx-clear").map(T),
    railtog: q(".mx-railtog").map(T),
    railadd: q(".mx-railadd").length,
    /* the governing body section is the preview's alone (a new feature), so the comparison leaves it out */
    rail: q(".mx-rail-h, .mx-facet, .mx-subf, .mx-sub-h, .mx-rail .sub").filter(e => !(e.closest(".mx-rail-sec") || { querySelector: () => null }).querySelector('[data-facet="gov"]')).map(e => T(e) + (e.classList.contains("on") ? " [on]" : "") + (e.hasAttribute("aria-expanded") ? " " + e.getAttribute("aria-expanded") : "")),
    rows: q(".mx-table tbody tr").map(tr => [...tr.children].map(T).join(" | ")),
    pager: q(".pager").map(p => T(p) + " " + [...p.querySelectorAll("button")].map(b => b.disabled).join(",")),
    empty: q(".mx-results .empty").map(T),
    groups: q(".mx-groups-h, .mx-group-hd, .mx-grow, .mx-statlink").map(T),
    mix: q(".mx-mix span").map(s => s.getAttribute("title") + " " + s.style.background),
    meter: q(".mx-meter i").map(i => i.style.width),
    end: q(".endlist").map(T)
  };
});

/* do the same on both pages, then compare */
async function both(pages, step, what) {
  for (const p of pages) { await step(p); await p.waitForTimeout(60); }
  const [a, b] = [await seen(pages[0]), await seen(pages[1])];
  assert.deepEqual(a, b, "Liquid page and React screen differ after: " + what);
  return a;
}
const facet = label => p => p.locator(".mx-rail").getByRole("button", { name: new RegExp("^" + label.replace(/[()]/g, "\\$&") + "\\s*\\d*$") }).first().click();
const type = text => p => p.locator(".mx-bar input").fill(text);
const lens = label => p => p.locator(".mx-lens button", { hasText: label }).click();
const chip = text => p => p.locator(".mx-chip", { hasText: text }).click();

await session("Parity · search, facets, chips, paging and lenses match the React screen", { admin: true }, async ({ portal, open }) => {
  const pages = [await openLiquid(open, portal), await openReact(open, portal)];
  const first = await both(pages, async () => {}, "loading");
  assert.equal(first.count[0], "35 functions");
  assert.equal(first.rows.length, 15, "15 to a page");
  assert.deepEqual(first.actions, ["Risk areas and domains", "Add new function"]);
  assert.equal(first.railadd, 1);
  await both(pages, type("clery"), "a search");
  await both(pages, type("CLERY "), "a search with capitals and a space");
  await both(pages, type("zanzibar"), "a search only a link label matches");
  await both(pages, type("camila"), "a search on a Compliance Owner");
  await both(pages, chip("Search"), "clearing the search chip");
  await both(pages, facet("Safety and Security"), "a risk area");
  await both(pages, facet("Workplace Safety"), "a domain");
  await both(pages, facet("All domains"), "All domains");
  await both(pages, facet("Moderate"), "a rating within a risk area");
  await both(pages, facet("Safety and Security"), "the risk area again (closes it)");
  await both(pages, facet("academic Affairs"), "a risk area with no domains");
  await both(pages, p => p.locator(".mx-clear").click(), "Clear all");
  await both(pages, facet("Not rated"), "Not rated");
  await both(pages, facet("Has an open gap"), "Has an open gap");
  await both(pages, facet("Flagged for review"), "Flagged for review");
  await both(pages, facet("Any status"), "Any status");
  await both(pages, chip("Risk"), "clearing the rating chip");
  await both(pages, p => p.locator(".pager button", { hasText: "Next" }).click(), "page 2");
  await both(pages, p => p.locator(".pager button", { hasText: "Next" }).click(), "page 3");
  await both(pages, p => p.locator(".pager button", { hasText: "Previous" }).click(), "back to page 2");
  await both(pages, type("re"), "a search resets the page");
  await both(pages, type(""), "an empty search");
  for (const [l, key] of [["Risk Areas", "topic"], ["Domains", "area"], ["Statutes", "statute"]]) {
    await both(pages, lens(l), "the " + l + " lens");
    await both(pages, p => p.locator(".mx-expand").click(), l + ": Expand all");
    await both(pages, p => p.locator(".mx-group-hd").first().click(), l + ": close the first group");
    await both(pages, p => p.locator(".mx-expand").click(), l + ": Collapse all");
    await both(pages, p => p.locator(".mx-group-hd").nth(1).click(), l + ": open the second group");
    await both(pages, facet("High"), l + ": with a rating");
    await both(pages, chip("Risk"), l + ": rating cleared");
    void key;
  }
  await both(pages, lens("Functions"), "back to the list");
  await both(pages, type("no such function"), "no match");
  await both(pages, p => p.locator(".mx-results .empty button").click(), "Clear the filters");
});

await session("Parity · Assigned to (?mine=1), and View as another person", { admin: true }, async ({ portal, open }) => {
  const liquid = await openLiquid(open, portal, "?mine=1");
  const react = await open();
  await react.goto(portal.base + "/matrix/#/");
  await react.waitForSelector(".hm-fig");
  await react.locator(".hm-fig").first().click();
  await loaded(react);
  const a = await both([liquid, react], async () => {}, "Assigned to Camila Ruiz");
  assert.ok(a.chips.includes("Assigned to Camila Ruiz ✕"), "chip: " + a.chips);
  assert.ok(a.count[0].endsWith(" of 35 functions"), a.count[0]);
  /* View as Ben Okafor: the list follows, and the administrators' buttons go */
  const ben = "p:" + G(111);
  const b = await both([liquid, react], p => p.locator(".util-role select").selectOption(ben), "View as Ben Okafor");
  assert.ok(b.chips.includes("Assigned to Ben Okafor ✕"), "chip: " + b.chips);
  assert.deepEqual(b.actions, [], "no administrators' buttons while viewing as Ben");
  assert.equal(b.railadd, 0);
  assert.match(await liquid.locator("#cm-sim").innerText(), /Viewing as Ben Okafor/);
  await both([liquid, react], chip("Assigned to"), "clearing Assigned to");
  await both([liquid, react], p => p.locator(".util-role select").selectOption("Admin"), "back to Admin view");
});

await session("Parity · someone who is not an administrator", { admin: false }, async ({ portal, open }) => {
  const pages = [await openLiquid(open, portal), await openReact(open, portal)];
  const a = await both(pages, async () => {}, "loading");
  assert.deepEqual(a.actions, []);
  assert.equal(a.railadd, 0);
  await both(pages, facet("Research Integrity"), "a risk area");
  await both(pages, lens("Statutes"), "the Statutes lens");
});

await session("Parity · narrow screen: the rail behind its toggle", { admin: true }, async ({ portal, open }) => {
  const pages = [await openLiquid(open, portal), await openReact(open, portal)];
  const a = await both(pages, async () => {}, "loading at 960px");
  assert.deepEqual(a.railtog, ["Risk areas, domains and filters"]);
  assert.equal(a.rail.length, 0, "rail hidden");
  await both(pages, p => p.locator(".mx-railtog").click(), "opening the rail");
  await both(pages, facet("Privacy"), "a risk area");
  await both(pages, p => p.locator(".mx-railtog").click(), "closing the rail");
}, { width: 960 });

/* live's cm-matrix.css hid every .tblwrap up to 900px, and its cards start
   at 700px, so live shows no rows between the two. Fixed on the preview's
   stylesheet; the React screen here uses live's stylesheet, so it still
   shows the bug until live gets the same one-line change. */
for (const width of [730, 800, 900]) await session("701 to 900px (" + width + "px) · the preview shows the rows; live's stylesheet still hides them", { admin: true }, async ({ portal, open }) => {
  const [liquid, react] = [await openLiquid(open, portal), await openReact(open, portal)];
  const [a, b] = [await seen(liquid), await seen(react)];
  assert.equal(a.rows.length, 15, "preview: page 1 showing");
  assert.equal(b.rows.length, 0, "live's stylesheet: no rows (the bug, still on live)");
  const { rows: ra, ...restA } = a, { rows: rb, ...restB } = b;
  assert.deepEqual(restA, restB, "the rest of the screen is the same");
  void ra; void rb;
  /* the fix as given for live: the same rows once .tblwrap is no longer hidden */
  await react.addStyleTag({ content: "@media(max-width:900px){.tblwrap{display:block}}" });
  assert.deepEqual((await seen(react)).rows, a.rows, "with the fix, live shows the same rows");
}, { width });

/* a phone: the same rows as cards. Each card's parts, read the way each page draws them */
const cards = page => page.evaluate(() => {
  const T = el => (el ? el.innerText.replace(/ /g, " ").replace(/\s+/g, " ").trim() : "");
  const box = el => { const r = el.getBoundingClientRect(); return { w: Math.round(r.width), h: Math.round(r.height), x: Math.round(r.left) }; };
  const react = [...document.querySelectorAll(".fcard")];
  if (react.length) return react.map(c => ({
    name: T(c.querySelector(".t")), where: T(c.querySelector(".sub")), risk: T(c.querySelector(".risk")),
    statute: T(c.querySelector(".m .chip")), badges: [...c.querySelectorAll(".m .gapbadge, .m .flagb")].map(T),
    owner: T(c.querySelector(".nm")), unit: T(c.querySelector(".ti")), av: T(c.querySelector(".av")), box: box(c)
  }));
  return [...document.querySelectorAll("#cm-fn-rows > tr")].filter(tr => !tr.hidden).map(c => ({
    name: T(c.querySelector(".fname")), where: T(c.querySelector(".mx-td-area .mx-cell")) + " · " + T(c.querySelector(".mx-td-area .sub")),
    risk: T(c.querySelector(".risk")), statute: T(c.querySelector(".mx-statchip")), badges: [...c.querySelectorAll(".mx-rowmeta .gapbadge, .mx-rowmeta .flagb")].map(T),
    owner: T(c.querySelector(".nm")), unit: T(c.querySelector(".ti")), av: T(c.querySelector(".av")), box: box(c)
  }));
});
await session("Parity · phone: the rows as cards, with the same parts", { admin: true }, async ({ portal, open }) => {
  const pages = [await openLiquid(open, portal), await openReact(open, portal)];
  for (const step of ["loading", "a search"]) {
    if (step === "a search") for (const p of pages) { await type("safety")(p); await p.waitForTimeout(60); }
    const [a, b] = [await cards(pages[0]), await cards(pages[1])];
    assert.equal(a.length, b.length, step + ": as many cards");
    a.forEach((c, i) => {
      const { box: ba, ...pa } = c, { box: bb, ...pb } = b[i];
      assert.deepEqual(pa, pb, step + ": card " + i);
      /* live's card is at least 360px wide, so it runs past a phone narrower
         than about 392px; this one stays inside (min(360px, 100%)) */
      assert.ok(Math.abs(ba.w - bb.w) <= 2, step + ": card " + i + " width " + ba.w + " vs " + bb.w);
      assert.equal(ba.x, bb.x, step + ": card " + i + " left edge");
      /* the preview's type is on the DDS scale (body and table text 14px,
         labels 12px), so a card can be a little taller than live's */
      assert.ok(ba.h - bb.h >= -5 && ba.h - bb.h <= 12, step + ": card " + i + " height " + ba.h + " vs " + bb.h);
    });
  }
  /* every text size in the preview's cards is a DDS type size, and no body
     or table text is under 14px (labels and eyebrows may be 12px) */
  const sizes = await pages[0].evaluate(() => [...document.querySelectorAll("#cm-fn-rows > tr:not([hidden]) *")]
    .filter(el => [...el.childNodes].some(n => n.nodeType === 3 && n.textContent.trim()))
    .map(el => ({ cls: el.className && el.className.baseVal === undefined ? String(el.className) : "", px: parseFloat(getComputedStyle(el).fontSize) })));
  const SCALE = [12, 14, 16, 18, 22, 28, 36, 48, 64];
  for (const { cls, px } of sizes) assert.ok(SCALE.includes(px), "card text ." + cls + " is " + px + "px, not a DDS size");
  for (const { cls, px } of sizes.filter(s => /\b(fname|nm|ti)\b/.test(s.cls))) assert.ok(px >= 14, "." + cls + " is " + px + "px");
}, { width: 390 });

/* the page as the server sends it: the frame and the rail's counts from the
   count queries, no rows (the script draws them from the data). Both shapes
   a grouped value might come back in are tried. */
for (const aggregateShape of ["record", "bare"]) await session("Liquid · the page before any script: the frame and the counts, no rows (grouped values as " + aggregateShape + ")", { admin: true, aggregateShape }, async ({ portal }) => {
  const res = await fetch(portal.base + "/browse/functions/");
  const htmlText = await res.text();
  const body = htmlText.split('id="cm-root"')[1].replace(/<template[\s\S]*?<\/template>/g, "");
  assert.equal([...body.matchAll(/<tr data-id=/g)].length, 0, "no rows from the server");
  assert.match(htmlText, /<template id="cm-fn-row"><tr tabindex="0">/, "the row template");
  assert.match(htmlText, /id="cm-fn-loading"[\s\S]*?Loading the Compliance Matrix/, "the loading message");
  assert.match(htmlText, /<span class="count" id="cm-fn-count">35 functions<\/span>/);
  assert.match(htmlText, /Page 1 of 3 · 35 functions/);
  assert.match(htmlText, /End of list · 35 functions/);
  assert.match(htmlText, /data-facet="area" data-value=""><span>All risk areas<\/span><span class="n">35<\/span>/, "the total");
  assert.match(htmlText, /<span>Research Integrity<\/span><span class="n">9<\/span>/, "a risk area's count");
  assert.match(htmlText, /data-value="Unrated"><span><i class="mx-dot" style="background:var\(--cm-neutral-270\)"><\/i>Not rated<\/span><span class="n">8<\/span>/, "a rating's count");
  /* each count as the data has it */
  const fns = portal.dv.su_compliancefunctions;
  const shown = f => ({ 100000001: "High", 100000002: "Moderate", 100000003: "Low" })[f.su_assessedrisk || f.su_risk] || "Unrated";
  for (const r of ["High", "Moderate", "Low"]) assert.match(htmlText, new RegExp('data-value="' + r + '"><span><i[^>]*></i>' + r + '</span><span class="n">' + fns.filter(f => shown(f) === r).length + "<"), r);
  for (const d of portal.dv.su_domains) {
    const n = fns.filter(f => f._su_domain_value === d.su_domainid).length;
    assert.match(htmlText, new RegExp('data-value="' + d.su_domainid + '"><span>[^<]*</span><span class="n">' + n + "<"), d.su_name);
  }
  assert.ok(!/cm-pending/.test(htmlText.split("<template")[0].split('id="cm-root"')[1]), "nothing held back: the rows wait for the data anyway");
  /* the count queries only: no query reads the functions' rows, owners, gaps, flags or links */
  const qs = portal.fetchxml.map(q => q.xml || q).join("\n");
  assert.ok(!/<entity name="su_(functionownership|compliancegap|functionflag|functionlink)"/.test(qs), "no per-function lookups on the server");
  /* nothing personal or for administrators only */
  assert.ok(!/Add new function|Risk areas and domains|Assigned to/.test(body.replace(/<script[\s\S]*?<\/script>/g, "")), "no personal or administrators' parts");
});

await session("Liquid · the address: filters kept in it, and a filtered address opens filtered", { admin: true }, async ({ portal, open }) => {
  const page = await openLiquid(open, portal);
  await facet("Research Integrity")(page);
  await facet("Human Subjects")(page);
  await lens("Domains")(page);
  await page.waitForTimeout(60);
  const url = new URL(page.url());
  assert.equal(url.pathname, "/browse/functions/");
  assert.deepEqual(Object.fromEntries(url.searchParams), { area: G(4), domain: G(13), lens: "area" });
  await page.locator(".mx-lens button", { hasText: "Functions" }).click();
  await type("review")(page);
  await page.waitForTimeout(60);
  assert.equal(new URL(page.url()).search, "?q=review&area=" + G(4) + "&domain=" + G(13));
  const again = await openLiquid(open, portal, "?risk=High&page=1");
  const s = await seen(again);
  assert.ok(s.chips.includes("Risk: High ✕"), s.chips);
  assert.match(s.pager[0] || "", /^Previous Page 1 of 1|^$/);
  assert.equal(s.count[0], "12 of 35 functions");
  /* the page number past the end shows the last page, as live does */
  assert.equal(s.rows.length, 12);
  /* a row opens the function */
  await again.locator(".mx-table tbody tr:not([hidden])").first().click();
  await again.waitForURL(/\/function\/\?id=/);
});

await session("Liquid · the first Compliance Owner: the first Primary by name, else the first by name", { admin: true }, async ({ portal, open }) => {
  const page = await openLiquid(open, portal);
  const row = name => page.locator(".mx-table tbody tr", { hasText: name }).locator(".nm").innerText();
  await type("Owner order")(page);
  assert.equal(await row("Owner order: Primary listed second"), "Zoe Abernathy +1");
  /* names and units keep their spaces (Power Pages' replace is a regular expression) */
  const tr = page.locator(".mx-table tbody tr", { hasText: "Owner order: Primary listed second" });
  assert.equal(await tr.locator(".ti").innerText(), "Office of Research");
  assert.match(await tr.getAttribute("data-owner"), /^Zoe Abernathy\b/);
  assert.equal(await tr.locator(".av").first().innerText(), "ZA");
  assert.equal(await row("Owner order: no Primary"), "Ben Okafor +1");
  assert.equal(await row("Owner order: fixed lookup only"), "Grace Whitfield");
}, { data: dv => {
  addFunctions(dv);
  const add = (n, name, owners, fixed = null) => {
    dv.su_compliancefunctions.push({ su_compliancefunctionid: G(n), su_name: name, _su_riskarea_value: G(1), _su_complianceowner_value: fixed });
    owners.forEach(([p, sub], i) => dv.su_functionownerships.push({ su_functionownershipid: G(n * 10 + i), _su_function_value: G(n), _su_person_value: p, su_role: 100000032, su_subrole: sub }));
  };
  add(2901, "Owner order: Primary listed second", [[G(113), 100000042], [G(110), 100000040]]);
  add(2902, "Owner order: no Primary", [[G(110), 100000042], [G(111), 100000041]]);
  add(2903, "Owner order: fixed lookup only", [], G(104));
} });

await session("Liquid · the rail is drawn again when the risk areas change after the page was drawn", { admin: true }, async ({ portal, open }) => {
  const page = await openLiquid(open, portal);
  portal.dv.su_riskareas.push({ su_riskareaid: G(6), su_name: "Brand New Area" });
  portal.dv.su_domains.push({ su_domainid: G(17), su_name: "First Domain", _su_riskarea_value: G(6) });
  await page.locator("#cm-footer-status a", { hasText: "Refresh" }).click();
  await page.waitForSelector('#cm-fn-rail [data-area-block="' + G(6) + '"]');
  await facet("Brand New Area")(page);
  const s = await seen(page);
  assert.ok(s.rail.includes("Brand New Area 0 [on] true"), s.rail.join(" / "));
  assert.ok(s.rail.includes("First Domain 0"), s.rail.join(" / "));
  assert.ok(s.chips.includes("Risk area: Brand New Area ✕"), s.chips);
  assert.equal(s.empty.length, 1, "no functions there yet");
});

/* ================= New feature: the governing body facet ================= */

const GOV_LABEL = { 100000150: "Federal", 100000151: "State", 100000152: "Other" };
const govOf = f => GOV_LABEL[f.su_governingbody] || "";
/* the governing body section, which seen() leaves out */
const govRail = page => page.locator('.mx-facet[data-facet="gov"]').evaluateAll(bs => bs.map(b => b.innerText.replace(/\s+/g, " ").trim() + (b.classList.contains("on") ? " [on]" : "")));
/* governingBody: the preview's Web API setting lists su_governingbody (README, step 1) */
await session("New feature · governing body: Liquid's counts, the facet, its chip, and the address", { admin: true, governingBody: true }, async ({ portal, open }) => {
  const fns = portal.dv.su_compliancefunctions;
  const n = g => fns.filter(f => govOf(f) === g).length;
  assert.ok(n("Federal") && n("State") && n("Other") && n(""), "the test data has each value");
  /* before any script: Liquid draws the section after Risk rating, with its counts */
  const htmlText = await (await fetch(portal.base + "/browse/functions/")).text();
  const heads = [...htmlText.matchAll(/<summary class="mx-rail-h"><span class="mx-rail-t">([^<]+)/g)].map(m => m[1]);
  assert.deepEqual(heads.slice(-3), ["Risk rating", "Governing body", "Record status"]);
  for (const [v, label, count] of [["", "Any governing body", fns.length], ["Federal", "Federal", n("Federal")], ["State", "State", n("State")], ["Other", "Other", n("Other")], ["none", "Not recorded", n("")]])
    assert.match(htmlText, new RegExp('data-facet="gov" data-value="' + v + '"><span>' + label + '</span><span class="n">' + count + "</span>"), label);

  const page = await openLiquid(open, portal);
  await facet("State")(page);
  let s = await seen(page);
  assert.equal(s.count[0], n("State") + " of " + fns.length + " functions");
  assert.deepEqual(s.chips, ["Governing body: State ✕"]);
  assert.ok((await govRail(page)).includes("State " + n("State") + " [on]"), await govRail(page));
  assert.equal(new URL(page.url()).search, "?gov=State");
  assert.deepEqual([...new Set(await page.locator(".mx-table tbody tr:not([hidden])").evaluateAll(trs => trs.map(t => t.dataset.gov)))], ["State"]);
  /* the facet again clears it */
  await facet("State")(page);
  assert.equal((await seen(page)).count[0], fns.length + " functions");
  await facet("Not recorded")(page);
  s = await seen(page);
  assert.equal(s.count[0], n("") + " of " + fns.length + " functions");
  assert.deepEqual(s.chips, ["Governing body: Not recorded ✕"]);
  assert.equal(new URL(page.url()).search, "?gov=none");
  /* with a rating too, then Clear all */
  await facet("High")(page);
  assert.deepEqual((await seen(page)).chips, ["Risk: High ✕", "Governing body: Not recorded ✕", "Clear all"]);
  await page.locator(".mx-clear").click();
  await page.waitForTimeout(60);
  assert.equal(new URL(page.url()).search, "");
  /* the counts follow the risk area, as the ratings do */
  await facet("Research Integrity")(page);
  s = await seen(page);
  const inArea = fns.filter(f => f._su_riskarea_value === G(4));
  const g = await govRail(page);
  assert.ok(g.includes("Any governing body " + inArea.length + " [on]"), g);
  assert.ok(g.includes("Federal " + inArea.filter(f => govOf(f) === "Federal").length), g);
  /* the lenses keep it */
  await page.locator(".mx-chip").first().click();
  await page.waitForTimeout(60);
  await facet("Other")(page);
  await page.waitForTimeout(60);
  const flat = (await seen(page)).count[0];
  await lens("Statutes")(page);
  await page.waitForTimeout(60);
  s = await seen(page);
  assert.equal(flat, n("Other") + " of " + fns.length + " functions");
  assert.match(s.groups[0], new RegExp("· " + n("Other") + " functions? "), s.groups[0] + " / " + flat + " / " + s.chips);
});

await session("New feature · governing body: a filtered address, a wrong value, and Back from a function", { admin: true, governingBody: true }, async ({ portal, open }) => {
  const fns = portal.dv.su_compliancefunctions;
  const page = await openLiquid(open, portal, "?gov=Other");
  let s = await seen(page);
  assert.deepEqual(s.chips, ["Governing body: Other ✕"]);
  assert.equal(s.count[0], fns.filter(f => govOf(f) === "Other").length + " of " + fns.length + " functions");
  await page.locator(".mx-table tbody tr:not([hidden])").first().click();
  await page.waitForURL(/\/function\/\?id=/);
  await page.goBack();
  await loaded(page);
  assert.deepEqual((await seen(page)).chips, ["Governing body: Other ✕"]);
  assert.equal(new URL(page.url()).search, "?gov=Other");
  /* a value that is not one of the four is left out */
  const wrong = await openLiquid(open, portal, "?gov=federal&risk=High");
  s = await seen(wrong);
  assert.deepEqual(s.chips, ["Risk: High ✕"]);
  /* the address is rewritten once the data is in */
  await wrong.waitForFunction(() => window.location.search === "?risk=High", null, { timeout: 5000 }).catch(() => {});
  assert.equal(new URL(wrong.url()).search, "?risk=High");
});

/* ---- New feature · the rail's sections fold open and closed ---- */
const folds = page => page.evaluate(() => Object.fromEntries([...document.querySelectorAll("#cm-fn-rail details")].map(d => [d.dataset.sec, d.open])));
const head = (page, k) => page.locator('#cm-fn-rail details[data-sec="' + k + '"] > summary');
const headText = (page, k) => head(page, k).evaluate(e => e.textContent.replace(/\s+/g, " ").trim());
const valShown = (page, k) => page.locator('#cm-fn-rail details[data-sec="' + k + '"] .mx-rail-val').isVisible();
const CLOSED = { areas: true, risk: false, gov: false, status: false };

await session("New feature · folding rail: Liquid's defaults, a filtered address, the keyboard, and the + button", { admin: true }, async ({ portal, open }) => {
  /* before any script: Risk Areas / Domains open, the others closed, a filter in the address opens its section */
  const opens = async q => [...(await (await fetch(portal.base + "/browse/functions/" + q)).text()).matchAll(/<details class="mx-rail-sec" data-sec="(\w+)"( open)?>/g)].map(m => m[1] + (m[2] ? " open" : ""));
  assert.deepEqual(await opens(""), ["areas open", "risk", "gov", "status"]);
  assert.deepEqual(await opens("?risk=High&gov=none"), ["areas open", "risk open", "gov open", "status"]);
  assert.deepEqual(await opens("?status=gaps"), ["areas open", "risk", "gov", "status open"]);

  const page = await openLiquid(open, portal, "", { folds: false });
  assert.deepEqual(await folds(page), CLOSED);
  assert.equal(await page.locator('.mx-facet[data-facet="risk"]').first().isVisible(), false, "a closed section hides its filters");
  assert.equal(await page.locator('.mx-facet[data-facet="area"]').first().isVisible(), true);
  assert.equal(await page.locator("#cm-fn-rail details > summary .mx-rail-chev").count(), 4, "a chevron on each heading");

  /* the keyboard: Tab reaches a heading, Enter and Space fold it */
  await head(page, "risk").focus();
  await page.keyboard.press("Enter");
  await page.waitForTimeout(30);
  assert.equal((await folds(page)).risk, true, "Enter opens");
  assert.equal(await page.locator('.mx-facet[data-facet="risk"]').first().isVisible(), true);
  await page.keyboard.press(" ");
  await page.waitForTimeout(30);
  assert.equal((await folds(page)).risk, false, "Space closes");
  const rot = await page.evaluate(() => [...document.querySelectorAll("#cm-fn-rail .mx-rail-chev")].map(c => getComputedStyle(c).transform));
  assert.notEqual(rot[0], rot[1], "the chevron turns on an open section");

  /* the + button opens the manager and leaves the section as it was */
  await page.locator(".mx-railadd").click();
  await page.getByRole("dialog").waitFor();
  assert.equal((await folds(page)).areas, true, "the + button does not fold the section");
  await page.keyboard.press("Escape");
  await page.getByRole("dialog").waitFor({ state: "detached" });
  await head(page, "areas").click();
  await page.waitForTimeout(30);
  assert.equal((await folds(page)).areas, false);
  assert.equal(await page.locator(".mx-railadd").isVisible(), true, "the + button stays on a closed heading");
  await page.locator(".mx-railadd").click();
  await page.getByRole("dialog").waitFor();
  assert.equal((await folds(page)).areas, false, "and still does not fold it");
  await page.keyboard.press("Escape");
});

await session("New feature · folding rail: a section with a filter opens, and a closed heading shows the filter", { admin: true }, async ({ portal, open }) => {
  const page = await openLiquid(open, portal, "", { folds: false });
  /* a filter set: its section stays open; closed, the heading shows it */
  await head(page, "risk").click();
  await facet("High")(page);
  await page.waitForTimeout(30);
  assert.equal(await valShown(page, "risk"), false, "an open heading leaves the value out");
  await head(page, "risk").click();
  await page.waitForTimeout(30);
  assert.equal(await headText(page, "risk"), "Risk rating · High");
  assert.equal(await valShown(page, "risk"), true);
  await chip("Risk: High")(page);
  await page.waitForTimeout(30);
  assert.equal(await headText(page, "risk"), "Risk rating", "no filter, no value");
  assert.equal((await folds(page)).risk, false, "clearing the filter leaves the section as the viewer left it");

  /* an address with filters: each one's section opens, whatever the viewer chose before */
  await page.evaluate(() => { const k = Object.keys(localStorage).find(x => x.startsWith("cm.fn.rail:")); localStorage.setItem(k, JSON.stringify({ areas: false, risk: false, gov: false, status: false })); });
  const filtered = await openLiquid(open, portal, "?area=" + G(4) + "&domain=" + G(13) + "&gov=none&status=flagged", { folds: false });
  assert.deepEqual(await folds(filtered), { areas: true, risk: false, gov: true, status: true });
  for (const k of ["areas", "gov", "status"]) { await head(filtered, k).click(); await filtered.waitForTimeout(30); }
  assert.equal(await headText(filtered, "areas"), "Risk Areas / Domains · Research Integrity / Human Subjects");
  assert.equal(await headText(filtered, "gov"), "Governing body · Not recorded");
  assert.equal(await headText(filtered, "status"), "Record status · Flagged for review");
  assert.equal(await headText(filtered, "risk"), "Risk rating");
  /* opening a section for a filter is not kept as the viewer's choice */
  assert.equal((await folds(await openLiquid(open, portal, "?risk=Low", { folds: false }))).risk, true);
  const plain = await openLiquid(open, portal, "", { folds: false });
  assert.deepEqual(await folds(plain), { areas: false, risk: false, gov: false, status: false });
});

await session("New feature · folding rail: each viewer's choice is kept in this browser", { admin: true }, async ({ portal, open }) => {
  const page = await openLiquid(open, portal, "", { folds: false });
  await head(page, "gov").click();
  await head(page, "areas").click();
  await page.waitForTimeout(60);
  const { key, id, stored } = await page.evaluate(() => {
    const k = Object.keys(localStorage).find(x => x.startsWith("cm.fn.rail:"));
    return { key: k, id: document.getElementById("cm-config").dataset.userId, stored: JSON.parse(localStorage.getItem(k)) };
  });
  assert.ok(id, "the signed-in contact's id");
  assert.equal(key, "cm.fn.rail:" + id, "kept under the viewer's contact id");
  assert.deepEqual(stored, { gov: true, areas: false });
  const again = await openLiquid(open, portal, "", { folds: false });
  assert.deepEqual(await folds(again), { areas: false, risk: false, gov: true, status: false });
  /* another viewer's choice in the same browser does not apply */
  await again.evaluate(k => { localStorage.removeItem(k); localStorage.setItem("cm.fn.rail:someone-else", JSON.stringify({ areas: false, risk: true })); }, key);
  assert.deepEqual(await folds(await openLiquid(open, portal, "", { folds: false })), CLOSED);
});

await session("New feature · folding rail: a browser that blocks storage keeps the defaults", { admin: true }, async ({ portal, ctx, open }) => {
  await ctx.addInitScript(() => { const no = () => { throw new Error("blocked"); }; Storage.prototype.getItem = no; Storage.prototype.setItem = no; });
  const page = await openLiquid(open, portal, "", { folds: false });
  assert.deepEqual(await folds(page), CLOSED);
  await head(page, "status").click();
  await page.waitForTimeout(30);
  assert.equal((await folds(page)).status, true, "the sections still fold");
});

await session("New feature · folding rail: the narrow layout, inside the rail toggle", { admin: true }, async ({ portal, open }) => {
  const page = await openLiquid(open, portal, "", { folds: false });
  assert.equal(await head(page, "risk").isVisible(), false, "the rail is behind its toggle");
  await page.locator(".mx-railtog").click();
  await page.waitForTimeout(30);
  assert.deepEqual(await folds(page), CLOSED);
  assert.equal(await head(page, "risk").isVisible(), true);
  await head(page, "risk").click();
  await facet("Low")(page);
  await head(page, "risk").click();
  await page.waitForTimeout(30);
  assert.equal(await headText(page, "risk"), "Risk rating · Low");
  assert.deepEqual((await seen(page)).chips, ["Risk: Low ✕"]);
  assert.equal(await page.locator("#cm-fn-rail").evaluate(e => e.classList.contains("open")), true, "a fold leaves the rail open");
}, { width: 800 });

await browser.close();
console.log(`\n${passed} of ${passed + failed} Compliance Functions sessions passed.`);
if (failed) process.exit(1);
