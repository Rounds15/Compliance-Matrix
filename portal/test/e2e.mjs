/* End-to-end: the built page against a mock Power Pages site, on both
   backends, as an administrator and as an ordinary owner. Every write the
   canvas app makes is driven through the UI and then checked in the backend
   store: column names, values, and which flow or permission carried it.
   The header, view modes and access rules of the parity spec are checked on
   the way.

   Run: node test/e2e.mjs   (needs dist/ built and Chromium) */

import { chromium } from "playwright-core";
import { existsSync } from "node:fs";
import assert from "node:assert/strict";
import { startPortal } from "./mock-portal.mjs";
import { setClock } from "./flow-runner.mjs";
import { DV_IDS as G } from "./fixtures.mjs";

/* the container's Chromium: its stable path, or the versioned one older images had */
const EXE = process.env.CHROMIUM || ["/opt/pw-browsers/chromium", "/opt/pw-browsers/chromium-1194/chrome-linux/chrome"].find(f => existsSync(f));
const browser = await chromium.launch({ executablePath: EXE });
/* Every session runs on the same day, so date-based checks (this month's
   deadlines, overdue, days open, a target's end) read the same whenever the
   suite runs: noon Eastern on Oct 15, 2026, in the page and in the flows. */
const NOW = "2026-10-15T16:00:00Z";
setClock(NOW);
let passed = 0;
const results = [];

async function session(name, opts, body) {
  const portal = await startPortal(opts);
  const page = await browser.newPage({ viewport: { width: 1366, height: 900 }, acceptDownloads: true });
  await page.clock.setFixedTime(new Date(NOW));
  const problems = [];
  page.on("pageerror", e => problems.push("pageerror: " + e.message));
  page.on("console", m => { if (m.type() === "error") problems.push("console: " + m.text()); });
  const h = helpers(page);
  try {
    await page.goto(portal.url);
    await page.waitForSelector(".hm-band", { timeout: 20000 });
    await body({ page, portal, ...h });
    /* a session can name the console error it causes on purpose */
    assert.deepEqual(problems.filter(p => !/status of 40[03]/.test(p) && !(opts.expectConsole && opts.expectConsole.test(p))), [], "no page errors");
    results.push("PASS  " + name);
    passed++;
  } catch (e) {
    await page.screenshot({ path: "/tmp/cm-e2e-failure.png", fullPage: true }).catch(() => { });
    results.push("FAIL  " + name + "\n      " + String(e.message).split("\n").slice(0, 6).join("\n      ") + (problems.length ? "\n      page: " + problems.join(" | ") : ""));
  } finally {
    await page.close();
    await portal.close();
  }
}

function helpers(page) {
  const go = async hash => { await page.evaluate(h => { window.location.hash = h; }, hash); await page.waitForTimeout(250); };
  /* wait for the toast this action raises (the previous one can still be on
     screen), then for every write to settle; fail with whatever did appear */
  const toast = async re => {
    const t = page.locator(".cm-toast", { hasText: re });
    try { await t.waitFor({ timeout: 15000 }); }
    catch (e) { const shown = await page.locator(".cm-toast").allInnerTexts(); throw new Error("expected toast " + re + ", saw: " + JSON.stringify(shown)); }
    const text = await t.innerText();
    await page.waitForFunction(() => !document.querySelector("button[aria-busy=true]"), null, { timeout: 15000 });
    return text;
  };
  const btn = (text, scope = page) => scope.locator("button", { hasText: text }).first();
  const modal = () => page.locator(".cm-modal").last();
  /* the "Viewing as" select: "Admin", "User", or "p:<person id>" */
  const view = async value => { await page.selectOption(".util-role select", value); await page.waitForTimeout(150); };
  const fig = async i => page.locator(".hm-fig .hm-n").nth(i).textContent();
  const text = loc => loc.textContent().then(t => t.trim());
  /* pick someone in the ownership or directory person picker */
  const pick = async (scope, q, name) => {
    await scope.locator(".opick-s input").fill(q);
    await scope.locator(".opick-row", { hasText: name }).first().click();
  };
  return { go, toast, btn, modal, view, fig, text, pick };
}

const grab = async (page, click) => {
  const [dl] = await Promise.all([page.waitForEvent("download"), click()]);
  const chunks = []; for await (const c of await dl.createReadStream()) chunks.push(c);
  return { name: dl.suggestedFilename(), text: Buffer.concat(chunks).toString("utf8") };
};

/* ======================= SharePoint, administrator ======================= */
await session("SharePoint · administrator · header, view modes, every write", { backend: "sharepoint", admin: true }, async ({ page, portal, go, toast, btn, modal, view, fig, text, pick }) => {
  const sp = portal.sp;
  const reads = portal.log.filter(x => x.flow === "read").map(x => x.request.list);
  assert.deepEqual([...new Set(reads)].sort(), ["Accountability Structure", "Compliance Directory", "Compliance Functions", "Deadlines", "Domains", "Flags List", "Gap List", "Risk Areas"]);
  assert.equal(reads.filter(l => l === "Accountability Structure").length, 4, "follows `next` through 7 rows at 2 a page");

  // header (spec 1): utility links, the admin-only view select, four nav items
  assert.deepEqual(await page.locator(".util-in > a").allTextContents(), ["Portal Home", "Compliance Home Page", "Policies", "Definitions", "Report a Concern"]);
  assert.equal(await page.locator(".util-in a", { hasText: "Compliance Home Page" }).getAttribute("href"), "https://finance.syr.edu/office-of-compliance/");
  assert.equal(await page.locator(".util-role select").inputValue(), "User", "default mode is User");
  assert.deepEqual(await page.locator(".cm-nav .navbtn").allTextContents(), ["Home", "Browse", "Risk and Reporting", "Executive Team"]);
  assert.equal(await page.locator(".backbtn").count(), 0, "no Back on Home");

  // Home figures are the viewer's own (Camila: function 201 only)
  assert.equal(await fig(0), "1"); assert.equal(await fig(1), "1");
  assert.match(await page.locator(".hm-asof").innerText(), /^As of [A-Z][a-z]+ \d{1,2}, \d{4}\nFY\d\d Q[1-4]$/);
  assert.equal(await text(page.locator(".hm-card .hm-cm").nth(3)), "Administrator", "an administrator in User view");

  // Risk Dashboard opens for an administrator in User view and Admin view;
  // View as specific user previews that person, who cannot open it
  await go("#/risk");
  await page.locator("h1", { hasText: "Compliance Risk Dashboard" }).waitFor();
  await view("p:103");
  await page.locator("text=Administrator access required").waitFor();
  await view("Admin");
  await page.locator("h1", { hasText: "Compliance Risk Dashboard" }).waitFor();
  assert.equal(await text(page.locator(".stat .n").first()), "1", "one High function, computed");
  assert.equal(await text(page.locator(".stat .s").first()), "33% of the matrix");
  await go("#/");
  assert.equal(await fig(0), "1", "Home stays the viewer's own in Admin view");
  assert.equal(await text(page.locator(".hm-card .hm-cm").nth(3)), "Administrator");

  // Browse menu and outside click
  await page.locator(".navbtn", { hasText: "Browse" }).click();
  assert.deepEqual(await page.locator(".menu .mi-t").allTextContents(), ["Compliance Functions", "Deadlines", "Directory"]);
  await page.mouse.click(40, 700);
  assert.equal(await page.locator(".menu").count(), 0, "outside click closes the menu");
  await page.locator(".navbtn", { hasText: "Risk and Reporting" }).click();
  assert.equal(await text(page.locator(".menu .mi", { hasText: "Gap Tracker" }).locator(".gapbadge")), "2", "Admin view: every open gap");
  await page.mouse.click(40, 700);

  // a link into a filtered list, as the site header's search makes
  await go("#/functions?q=HIPAA");
  await page.locator(".mx-chips .count", { hasText: "1 of 3 functions" }).waitFor();
  await page.locator(".mx-chip").click();

  // navigation extras: quick jump, the breadcrumb, facets, the footer
  await page.keyboard.press("Control+k");
  await page.locator(".pal input").fill("I-9");
  assert.equal(await text(page.locator(".pal-i.on b")), "Form I-9 Employment Verification");
  await page.keyboard.press("Enter");
  await page.waitForSelector("h1:has-text('Form I-9')");
  assert.deepEqual(await page.locator(".fd-crumb-in > button, .fd-crumb-in > .crumb-here").allTextContents(), ["All functions", "Human Resources", "Form I-9 Employment Verification"]);
  await page.locator(".crumb-link", { hasText: "Human Resources" }).click();
  await page.locator(".mx-chips .count", { hasText: "1 of 3 functions" }).waitFor();
  await page.locator(".mx-chip", { hasText: "Risk area: Human Resources" }).click();
  await page.locator(".mx-facet", { hasText: /^High/ }).click();
  assert.equal(await text(page.locator(".mx-chips .count")), "1 of 3 functions");
  await page.locator(".mx-chip").click();
  assert.equal(await text(page.locator(".mx-chips .count")), "3 functions");
  await page.locator(".ftr a", { hasText: "Executive Team" }).click();
  await page.locator("h1", { hasText: "Executive Team" }).waitFor();
  assert.equal(await text(page.locator(".backbar .sub").last()), "Executive Team");
  await page.keyboard.press("/");
  await page.locator(".pal input").fill("whitaker");
  await page.keyboard.press("Enter");
  await page.locator(".dir-rail h2", { hasText: "Andrea Whitaker" }).waitFor();

  // flag
  await go("#/functions/202");
  await page.waitForSelector("h1:has-text('Form I-9')");
  assert.equal(await page.locator(".crumb-back").count(), 1);
  await btn("Flag for review").click();
  const longUrl = "https://syr.sharepoint.com/sites/compliance/Shared%20Documents/Forms/AllItems.aspx?id=" + "AAkALgAAAAAAHYQDEapmEc2byACqAC".repeat(6);
  await page.locator(".fd-panel textarea").fill("Citation changed in the 2026 rule. See " + longUrl);
  await btn("Submit flag").click();
  await toast(/Flag submitted to the compliance office/);
  const flag = sp["Flags List"].at(-1);
  assert.equal(flag.FunctionId, 202); assert.equal(flag.field_1, "Citation changed in the 2026 rule. See " + longUrl);
  // a long URL in the comment wraps inside the note instead of running past it
  await page.waitForSelector(".fd-flagnote");
  assert.ok(await page.locator(".fd-flagnote").evaluate(e => e.scrollWidth <= e.clientWidth + 1), "the flag comment fits its box");
  assert.equal(flag.field_2, "Manual"); assert.equal(flag.field_3, false); assert.equal(flag.FlaggedById, 101);
  assert.equal(flag.RespondentEmail, "CRuiz@syr.edu", "the directory's email for the signed-in user");

  // gap
  await go("#/functions/201");
  await page.waitForSelector("h1:has-text('Clery Act')");
  assert.match(await page.locator(".rail-card").first().innerText(), /Last reviewed\s+May 1, 2026/, "LastAssessedDate, not today");
  await btn("Log a gap").click();
  await page.locator(".fd-panel input").fill("Fire log not retained for 2025");
  await page.locator(".fd-panel textarea").fill("Retain the log for three years.");
  await btn("Log gap").click();
  await toast(/Gap logged and routed/);
  const gap = sp["Gap List"].at(-1);
  assert.equal(gap.Title, "Fire log not retained for 2025"); assert.equal(gap.FunctionId, 201);
  assert.equal(gap.field_2, "Open"); assert.equal(gap.field_3, "Manual"); assert.equal(gap.field_6, "Retain the log for three years.");

  // complete, then reverse, the function's deadline (spec 2.13)
  await btn("Mark complete for this cycle").click();
  assert.equal(await text(modal().locator(".mhd .eyebrow")), "Mark deadline complete");
  assert.equal(await btn("Confirm", modal()).isDisabled(), true, "a reason is required");
  await modal().locator("textarea").fill("ASR published Oct 1; link on file.");
  await btn("Confirm", modal()).click();
  await toast(/Deadline marked complete/);
  let dl = sp.Deadlines.find(r => r.Id === 401);
  assert.ok(dl.field_4 && dl.field_7, "completion date and time written"); assert.equal(dl.field_5, "ASR published Oct 1; link on file.");
  assert.equal(dl.field_6, "Camila Ruiz");
  const arch = sp.Archive.at(-1);
  assert.equal(arch.field_1, "Deadline Completion"); assert.equal(arch.field_2, "Completed"); assert.equal(arch.field_4, 201);
  await btn("Mark complete for this cycle").click();
  assert.equal(await text(modal().locator(".mhd .eyebrow")), "Reverse completion");
  await modal().locator("textarea").fill("Filed the wrong year.");
  await btn(/^Reverse$/, modal()).click();
  await toast(/Completion reversed/);
  dl = sp.Deadlines.find(r => r.Id === 401);
  assert.equal(dl.field_4, null); assert.equal(dl.field_5, null);
  assert.equal(sp.Archive.at(-1).field_2, "Reversed");

  // calendar file for this function's deadlines
  const ics = await grab(page, () => btn("Add to my calendar").click());
  assert.match(ics.text, /^BEGIN:VCALENDAR\r\n/); assert.match(ics.text, /SUMMARY:Compliance deadline: Clery Act/);
  assert.match(ics.text, /DTSTART;VALUE=DATE:\d{8}/); assert.match(ics.text, /END:VCALENDAR$/);

  // edit the record
  await btn("Edit this record").click();
  await page.locator("h1", { hasText: "Editing - Clery Act" }).waitFor();
  await page.locator("#fd-statute").fill("Jeanne Clery Disclosure Act");
  await btn("Save changes").click();
  await toast(/Changes saved to the matrix/);
  await page.locator("h1", { hasText: /^Clery Act Annual Security Report$/ }).waitFor();
  const fn = sp["Compliance Functions"].find(r => r.Id === 201);
  assert.equal(fn.field_3, "Jeanne Clery Disclosure Act");
  assert.deepEqual(fn.field_5, { Description: "https://www.ed.gov/campus-safety", Url: "https://www.ed.gov/campus-safety" });
  assert.equal(fn.RiskAreaId, 1); assert.equal(fn.DomainId, 10); assert.equal(fn.field_11, "High");

  // and its Accountability Structure, with Manage people
  await btn("Manage people").click();
  assert.equal(await btn("Save chain").isDisabled(), true, "nothing to save yet");
  await page.locator(".orole.unit .oadd").click();
  await page.locator(".orole.unit .opick-r select").selectOption("Advisory");
  await pick(page.locator(".orole.unit"), "Andrea", "Andrea Whitaker");
  assert.equal(await page.locator(".orole.support").count(), 0, "Support is not a tier; it has its own rail card");
  await btn("Save chain").click();
  await toast(/Ownership chain saved/);
  // Support, from its rail card under General Counsel; the chain is carried through
  const sup = page.locator(".rail-card.support");
  assert.equal(await sup.locator(".oempty").count(), 1, "no Support yet");
  await sup.locator(".gc-edit").click();
  await sup.locator(".oadd").click();
  await pick(sup, "Marcus", "Marcus Delgado");
  await btn("Save Support", sup).click();
  await toast(/Support saved/);
  assert.equal(await text(sup.locator(".operson-r")), "Support \u00b7 Primary");
  const chain = sp["Accountability Structure"].filter(r => r.FunctionId === 201);
  assert.equal(chain.length, 6);
  const unit = chain.find(r => r.field_3 === "Unit Owner");
  assert.equal(unit.PersonId, 102); assert.equal(unit.field_4, "Advisory");
  assert.equal(chain.find(r => r.field_3 === "Support").PersonId, 100);
  assert.equal(chain.find(r => r.PersonId === 103).field_4, "Support", "a legacy sub-role is kept as it was");
  assert.equal(chain.find(r => r.field_3 === "General Counsel").PersonId, 104, "General Counsel kept");
  assert.equal(chain.find(r => r.field_3 === "General Counsel").field_4, null, "counsel has no sub-role");
  assert.deepEqual([301, 302, 303, 304].filter(id => chain.some(r => r.Id === id)), [301, 302, 303, 304], "unchanged rows are kept, not deleted and recreated");
  const writes = portal.log.filter(x => x.flow === "admin").slice(-2).map(x => x.request.ops.map(o => o.op + " " + o.list));
  assert.deepEqual(writes, [["create Accountability Structure"], ["create Accountability Structure"]], "each save only adds its new row");
  await page.locator(".orole.unit .operson", { hasText: "Andrea Whitaker" }).waitFor();
  assert.equal(await page.locator(".orole.counsel").count(), 0, "General Counsel is not a tier; it has the rail card");
  assert.equal(await page.locator(".tier-n").count(), 0, "the tiers carry no numbers");
  assert.deepEqual(await page.locator(".orole.tier .tier-ttl").allTextContents(), ["Executive Owner 1 person", "Unit Owner 1 person", "Compliance Owner 2 people"], "Executive, Unit, then Compliance; a space before the count");
  // a person card: the name, then the role and sub-role, then the email, each on its own line
  const pcard = page.locator(".orole.unit .operson", { hasText: "Andrea Whitaker" });
  assert.equal(await text(pcard.locator(".operson-r")), "Unit Owner \u00b7 Advisory");
  const [nameBox, emailBox] = [await pcard.locator(".operson-n").boundingBox(), await pcard.locator(".operson-e").boundingBox()];
  assert.ok(emailBox.y >= nameBox.y + nameBox.height, "the email sits below the name, not beside it");

  // General Counsel, changed and removed from its rail card; the chain is carried through
  await page.locator(".rail-card.gc .gc-edit").click();
  await pick(page.locator(".rail-card.gc"), "Andrea", "Andrea Whitaker");
  await toast(/General Counsel saved/);
  const gcRows = () => sp["Accountability Structure"].filter(r => r.FunctionId === 201 && r.field_3 === "General Counsel");
  assert.deepEqual(gcRows().map(r => r.PersonId), [102]);
  assert.equal(sp["Accountability Structure"].filter(r => r.FunctionId === 201).length, 6, "the other five rows are kept");
  assert.match(await page.locator(".rail-card.gc").innerText(), /Andrea Whitaker/);
  await page.locator(".rail-card.gc .gc-edit").click();
  await btn("Remove General Counsel").click();
  await toast(/General Counsel saved/);
  assert.equal(gcRows().length, 0);
  assert.equal(sp["Accountability Structure"].filter(r => r.FunctionId === 201).length, 5);

  // close a gap from the tracker (Admin view shows every gap): one card per
  // function, the function's rating on the card, none on the gap
  await go("#/gaps");
  assert.deepEqual(await page.locator(".stat .l").allInnerTexts().then(a => a.map(x => x.toLowerCase())), ["open", "closed", "functions with open gaps", "avg days open"]);
  assert.equal(await text(page.locator(".stat .s")), "The average age of the gaps open now");
  assert.deepEqual(await page.locator("select[aria-label='Function risk level'] option").allInnerTexts(), ["All risk levels", "High", "Moderate", "Low", "Not rated"]);
  assert.equal(await page.locator("select[aria-label=Severity]").count(), 0, "no severity filter");
  const card = page.locator(".gt-card", { hasText: "Form I-9" });
  assert.equal(await text(card.locator(".gt-meta .risk")), "Not rated", "the function's rating, unrated");
  assert.equal(await card.locator(".gt-rows .risk").count(), 0, "no rating on a gap");
  assert.equal(await text(card.locator(".gt-n")), "1 open gap");
  const row = card.locator(".gt-row", { hasText: "I-9 Section 2 completed late" });
  assert.equal(await text(row.locator(".gt-code")), "Late");
  assert.match(await text(row.locator(".sub")), /^\d+d open$/);
  assert.equal(await text(row.locator(".gt-target")), "Q2 FY27");
  const fire = page.locator(".gt-row", { hasText: "Fire log not retained" }).first();
  assert.equal(await text(fire.locator(".gt-target")), "No target");
  assert.equal(await fire.locator(".gt-target.warn").count(), 1, "amber when blank");
  assert.match(await text(card.locator(".gt-foot")), /^Oldest \d+d\s*0 past target\s*View function$/);
  await row.click();
  const detail = await modal().locator(".gt-dl").innerText();
  assert.match(detail, /Responsible unit\s+Human Resources/i); assert.match(detail, /Source\s+Manual/i);
  assert.match(detail, /Target\s+Q2 FY27 Ends Dec 31, 2026/i);
  assert.equal(await btn("Mark as closed", modal()).isDisabled(), true, "a closure note is required");
  await modal().locator("textarea").fill("Late forms re-verified.");
  await btn("Mark as closed", modal()).click();
  await toast(/Gap closed/);
  const closed = sp["Gap List"].find(r => r.Id === 601);
  assert.equal(closed.field_2, "Closed"); assert.ok(closed.field_13); assert.equal(closed.ClosedById, 101);

  // resolve a flag
  await go("#/flags");
  await page.locator(".fl-list .srow", { hasText: "Clery Act" }).click();
  const entry = page.locator(".fl-entry", { hasText: "Citation may be superseded." });
  assert.match(await entry.innerText(), /Flagged by Dwight Ferrell on Sep 18, 2026/);
  await entry.locator("button", { hasText: "Resolve" }).click();
  await toast(/Flag resolved/);
  assert.equal(sp["Flags List"].find(r => r.Id === 501).field_3, true);
  const ar = sp.Archive.at(-1);
  assert.equal(ar.field_1, "Flag Resolution"); assert.equal(ar.field_7, 501); assert.equal(ar.field_11, "Dwight Ferrell");

  // directory: add from Entra through the find-person flow
  await go("#/directory");
  await btn("Add person").click();
  await modal().locator(".opick-s input").fill("Priya");
  await btn("Search the university directory", modal()).click();
  await modal().locator(".opick-row.static", { hasText: "Priya Raghavan" }).locator("button", { hasText: "Add" }).click();
  await toast(/added to the Compliance Directory/);
  const added = sp["Compliance Directory"].at(-1);
  assert.equal(added.Title, "Priya Raghavan"); assert.equal(added.field_1, "praghavan@syr.edu");
  assert.equal(await page.locator(".cm-modal").count(), 0, "the dialog closes once they are added");
  await page.locator(".dir-table tr", { hasText: "Priya Raghavan" }).waitFor();

  // taxonomy
  await go("#/functions");
  await page.locator(".mx-railadd").click();
  await modal().locator("#tax-kind").selectOption("Domain");
  await modal().locator("#tax-parent").selectOption({ label: "Privacy" });
  await modal().locator("#tax-name").fill("Consumer Privacy");
  await btn("Add domain", modal()).click();
  await toast(/Domain created: Consumer Privacy/);
  assert.deepEqual(sp.Domains.at(-1), { ...sp.Domains.at(-1), Title: "Consumer Privacy", RiskAreaId: 3 });
  await modal().locator("#tax-name").fill("consumer privacy");
  assert.match(await modal().innerText(), /That domain already exists under Privacy\./);
  await btn("Done", modal()).click();

  // new function
  await btn("Add new function").click();
  await page.waitForSelector(".crumb-here:has-text('New function')");
  assert.equal(await text(page.locator(".fd-head .eyebrow")), "Administrator · New record");
  await btn("Create function").click();
  await toast(/Function name, risk area, and domain are all required/);
  await page.locator("#fd-name").fill("Drug-Free Workplace Certification");
  await page.locator("#fd-topic").selectOption({ label: "Human Resources" });
  await page.locator("#fd-area").selectOption({ label: "Employment Eligibility" });
  await btn("Create function").click();
  await toast(/New function created and added to the matrix/);
  const nf = sp["Compliance Functions"].at(-1);
  assert.equal(nf.Title, "Drug-Free Workplace Certification"); assert.equal(nf.RiskAreaId, 2); assert.equal(nf.DomainId, 11);
  assert.equal(nf.field_11, null, "Not Scored stays blank"); assert.equal(nf.field_5, null);
  await page.waitForFunction(id => window.location.hash === "#/functions/" + id, nf.Id);

  // delete a function: every child archived first, then removed
  await go("#/functions/203");
  await page.waitForSelector("h1:has-text('HIPAA')");
  await btn("Delete this function").click();
  const said = await modal().innerText();
  assert.match(said, /0 deadline\(s\)\s+1 gap\(s\)\s+0 flag\(s\)/);
  assert.match(said, /A copy of each is written to the archive first\. This cannot be undone\./);
  const archBefore = sp.Archive.length;
  await btn("Delete permanently", modal()).click();
  await toast(/Function deleted and archived/);
  assert.equal(sp["Compliance Functions"].some(r => r.Id === 203), false);
  assert.equal(sp["Gap List"].some(r => r.FunctionId === 203), false);
  const copies = sp.Archive.slice(archBefore);
  assert.deepEqual(copies.map(a => [a.field_1, a.field_4, a.field_7, a.field_8]), [
    ["Function Deleted", 203, 603, "Gap: Old gap"],
    ["Function Deleted", 203, 203, "Function record deleted"]], "the app's Archive copies, children first");

  assert.ok(portal.log.filter(x => x.flow).every(x => x.flow !== "write"), "an administrator's writes all go through the admin flow");
});

/* ======================= SharePoint, owner ======================= */
await session("SharePoint · owner · own scope, member flow only, admin UI absent", { backend: "sharepoint", admin: false, user: { email: "dferrell@syr.edu", name: "Dwight Ferrell" } }, async ({ page, portal, go, toast, btn, modal, fig, text }) => {
  assert.equal(await page.locator(".util-role select").count(), 0, "the view select is for administrators only");
  assert.equal(await fig(0), "2", "Dwight appears on 201 and 202");
  assert.match(await page.locator(".hm-acts").innerText(), /Open gaps \(2\)/);

  await page.locator(".navbtn", { hasText: "Risk and Reporting" }).click();
  assert.equal(await text(page.locator(".menu .mi", { hasText: "Gap Tracker" }).locator(".gapbadge")), "2");
  await page.locator(".menu .mi", { hasText: "Flagged Items" }).click();
  await page.locator("text=Administrator access required").waitFor();
  await go("#/risk");
  await page.locator("text=Administrator access required").waitFor();
  await go("#/reporting");
  await page.locator("text=Administrator access required").waitFor();

  await go("#/functions/203");
  await page.waitForSelector("h1:has-text('HIPAA')");
  assert.equal(await page.locator(".fd-tags .risk").count(), 0, "not Dwight's function: no rating");
  await go("#/functions/201");
  await page.waitForSelector("h1:has-text('Clery Act')");
  assert.equal(await page.locator(".fd-tags .risk").count(), 1, "his own function: the rating");
  assert.equal(await btn("Edit this record").count(), 0);
  assert.equal(await btn("Delete this function").count(), 0);
  assert.equal(await btn("Manage people").count(), 0);
  assert.equal(await page.locator(".rail-card.gc .gc-edit").count(), 0, "owners cannot change counsel");
  assert.equal(await page.locator(".rail-card.support .gc-edit").count(), 0, "owners cannot manage Support");
  assert.equal(await text(page.locator(".fd-tags .risk")), "High", "owners see the rating");
  await go("#/functions");
  assert.equal(await btn("Add new function").count(), 0);
  assert.equal(await page.locator(".mx-railadd").count(), 0);
  await go("#/directory");
  assert.equal(await btn("Add person").count(), 0);
  assert.equal(await page.locator(".dir-rail button", { hasText: "Reassign" }).count(), 0);

  await go("#/functions/202");
  await page.waitForSelector("h1:has-text('Form I-9')");
  await btn("Flag for review").click();
  await page.locator(".fd-panel textarea").fill("Owner needs updating.");
  await btn("Submit flag").click();
  await toast(/Flag submitted/);
  assert.equal(portal.sp["Flags List"].at(-1).FlaggedById, 103);

  await go("#/functions/201");
  await page.waitForSelector("h1:has-text('Clery Act')");
  await btn("Mark complete for this cycle").click();
  await modal().locator("textarea").fill("Done by the unit.");
  await btn("Confirm", modal()).click();
  await toast(/Deadline marked complete/);

  // an owner closes a gap on their own function through the member flow
  await go("#/gaps");
  assert.equal(await page.locator(".gt-card").count(), 2, "a card each for 202 (the open gap) and 201 (the one in progress)");
  await page.locator(".gt-row", { hasText: "Fire log" }).click();
  assert.match(await modal().locator(".gt-dl").innerText(), /Status\s+In Progress/i);
  await page.keyboard.press("Escape");
  await page.locator(".gt-row", { hasText: "I-9 Section 2" }).click();
  await modal().locator("textarea").fill("Re-verified.");
  await btn("Mark as closed", modal()).click();
  await toast(/Gap closed/);
  assert.equal(portal.sp["Gap List"].find(r => r.Id === 601).field_2, "Closed");
  assert.equal(portal.sp["Gap List"].find(r => r.Id === 601).ClosedById, 103);

  const flows = portal.log.filter(x => x.flow && x.flow !== "read").map(x => x.flow);
  assert.deepEqual([...new Set(flows)], ["write"], "an owner's writes go through the member flow");

  // deadlines: only Dwight's functions (201 and 202), and no all-deadlines switch for an owner
  await go("#/deadlines");
  assert.equal(await page.locator(".dl-all").count(), 0, "not an administrator: no switch");
  await btn(/^List$/).click();
  await page.selectOption(".fbar select[aria-label=Scope]", "all");
  assert.equal(await page.locator(".dl-table tbody tr").count(), 2);
  assert.match(await page.locator(".dl-table tbody tr").first().locator("td").first().innerText(), /^[A-Z][a-z]{2} \d{1,2}, \d{4}\nFY\d\d Q[1-4]$/);
});

/* The member flow's allow-list, called directly as a crafted request would be */
await session("SharePoint · member flow refuses administrator operations", { backend: "sharepoint", admin: false, user: { email: "dferrell@syr.edu", name: "Dwight Ferrell" } }, async ({ page, portal }) => {
  const r = await page.evaluate(async () => {
    const tok = (await (await fetch("/_layout/tokenhtml")).text()).match(/value="([^"]+)"/)[1];
    const call = async ops => (await fetch("/_api/cloudflow/v1.0/trigger/write", { method: "POST", headers: { "Content-Type": "application/json", __RequestVerificationToken: tok },
      body: JSON.stringify({ eventData: JSON.stringify({ request: JSON.stringify({ ops }) }) }) })).json();
    const del = await call([{ op: "delete", list: "Compliance Functions", id: 201 }]);
    const dueDate = await call([{ op: "update", list: "Deadlines", id: 401, fields: { field_1: "2030-01-01T00:00:00Z" } }]);
    const retitle = await call([{ op: "update", list: "Gap List", id: 602, fields: { Title: "Nothing to see", field_2: "Open" } }]);
    const admin = await fetch("/_api/cloudflow/v1.0/trigger/admin", { method: "POST", headers: { "Content-Type": "application/json", __RequestVerificationToken: tok }, body: JSON.stringify({ eventData: JSON.stringify({ request: "{}" }) }) });
    const noToken = await fetch("/_api/cloudflow/v1.0/trigger/write", { method: "POST", headers: { "Content-Type": "application/json" }, body: "{}" });
    return { del: JSON.parse(del.result), dueDate: JSON.parse(dueDate.result), retitle: JSON.parse(retitle.result), admin: admin.status, noToken: noToken.status };
  });
  assert.equal(r.del.ok, false); assert.match(r.del.error, /Not allowed/);
  assert.equal(r.dueDate.ok, true, "the op runs, stripped to the completion columns");
  assert.equal(portal.sp.Deadlines.find(d => d.Id === 401).field_1, "2025-10-01T04:00:00.000Z", "the due date is untouched");
  const g = portal.sp["Gap List"].find(x => x.Id === 602);
  assert.equal(g.Title, "Fire log not retained", "a gap update cannot retitle"); assert.equal(g.field_2, "Closed", "it can only close");
  assert.equal(r.admin, 403); assert.equal(r.noToken, 403);
});

/* ======================= directory upkeep, view as ======================= */
await session("SharePoint · directory edit, reassign, remove; view as a user", { backend: "sharepoint", admin: true }, async ({ page, portal, go, toast, btn, modal, view, fig, text, pick }) => {
  const sp = portal.sp;

  // View as a specific person: the "me" figures follow them
  await view("p:103");
  assert.equal(await fig(0), "2");
  assert.match(await page.locator(".sec-h", { hasText: "Assigned to you" }).innerText(), /Dwight Ferrell/);
  await go("#/functions/203");
  await page.waitForSelector("h1:has-text('HIPAA')");
  assert.equal(await page.locator(".fd-tags .risk").count(), 0, "not Dwight's function, not Admin view: no rating");
  await view("User");

  await go("#/directory");
  // the person panel stays below the sticky header, fits the window, and scrolls on its own
  const railBox = await page.evaluate(() => { const r = document.querySelector(".dir-rail"), s = getComputedStyle(r);
    return { overflow: s.overflowY, position: s.position, max: r.getBoundingClientRect().height, vh: innerHeight, hdr: document.querySelector(".hdr").getBoundingClientRect().height }; });
  assert.equal(railBox.position, "sticky"); assert.equal(railBox.overflow, "auto");
  assert.ok(railBox.max <= railBox.vh - railBox.hdr - 31, `panel ${railBox.max}px fits a ${railBox.vh}px window below the header`);
  assert.equal(await text(page.locator(".dir-toolbar .count")), "5 people");
  await page.locator(".dir-table tr", { hasText: "Dwight Ferrell" }).click();
  assert.equal(await page.locator(".dir-rail .dir-role").count(), 0, "not on the Executive Team: no tag under the title");
  await page.locator(".dir-table tr", { hasText: "Marcus Delgado" }).click();
  assert.equal(await text(page.locator(".dir-rail .dir-role")), "Executive Team", "an executive owner is on the Executive Team");
  await page.locator(".dir-table tr", { hasText: "Dwight Ferrell" }).click();
  await page.locator(".dir-rail button", { hasText: "Edit" }).click();
  await modal().locator("#pe-name").fill("Dwight A. Ferrell");
  assert.match(await modal().innerText(), /This person owns 2 function\(s\)\. Renaming is safe now, because ownership is by reference\./);
  await btn("Save changes", modal()).click();
  await toast(/^Saved\.$/);
  assert.equal(sp["Compliance Directory"].find(r => r.Id === 103).Title, "Dwight A. Ferrell");

  // a person who still owns functions cannot be removed; the dialog offers Reassign
  await page.locator(".dir-rail button", { hasText: "Remove" }).click();
  assert.match(await modal().innerText(), /Cannot remove Dwight A\. Ferrell\. They still own 2 function\(s\)\. Reassign their ownership first\./);
  await btn("Reassign ownership", modal()).click();
  assert.match(await modal().innerText(), /2 of 2 selected/);
  await pick(modal(), "Andrea", "Andrea Whitaker");
  assert.match(await modal().innerText(), /Move 2 function\(s\) from Dwight A\. Ferrell to Andrea Whitaker\. Where Andrea Whitaker already holds a role, it will not be duplicated\./);
  await btn(/^Reassign$/, modal()).click();
  await toast(/Dwight A\. Ferrell no longer owns any functions\./);
  assert.equal(sp["Accountability Structure"].find(r => r.Id === 303).PersonId, 102);
  assert.equal(sp["Accountability Structure"].find(r => r.Id === 306).PersonId, 102);
  assert.equal(sp["Accountability Structure"].some(r => r.PersonId === 103), false);

  // now he can be removed
  await page.locator(".dir-rail button", { hasText: "Remove" }).click();
  assert.match(await modal().innerText(), /owns no functions/);
  await btn(/^Remove$/, modal()).click();
  await toast(/removed from the directory/);
  assert.equal(sp["Compliance Directory"].some(r => r.Id === 103), false);

  // taxonomy: a risk area with functions cannot be deleted; an empty domain can
  await go("#/functions");
  await page.locator(".mx-railadd").click();
  const privacy = modal().locator(".tax-area", { hasText: "Privacy" }).first().locator("button", { hasText: "Delete" }).first();
  assert.equal(await privacy.isDisabled(), true);
  assert.equal(await privacy.getAttribute("title"), "Cannot delete Privacy. 1 function(s). 1 domain(s). Reassign the children first.");
  await modal().locator("button[aria-label='Delete Health Information']").click();
  await btn(/^Delete$/, modal()).click();
  await toast(/Domain deleted/);
  assert.equal(sp.Domains.some(r => r.Id === 12), false);
});

/* ======================= Dataverse, administrator ======================= */
await session("Dataverse · su_governingbody not created yet: the page asks again without it, leaves it out, and saves without it", { backend: "dataverse", admin: true, governingBody: false }, async ({ page, portal, go, toast, btn }) => {
  const dv = portal.dv;
  const served = () => portal.log.filter(x => x.api && /^GET \/_api\/su_compliancefunctions/.test(x.api)).map(x => decodeURIComponent(x.api));
  assert.ok(served().length && served().every(a => !/su_governingbody/.test(a)), "loaded without the column");
  assert.deepEqual(await page.evaluate(() => JSON.parse(window.sessionStorage.getItem("cm-dv-missing-columns"))), ["su_compliancefunction.su_governingbody"], "the tab remembers it is missing");
  const withIt = [];
  page.on("request", r => { if (/su_compliancefunctions/.test(r.url()) && /su_governingbody/.test(decodeURIComponent(r.url()))) withIt.push(r.url()); });
  await go("#/functions/" + G(201));
  await page.waitForSelector("h1:has-text('Clery Act')");
  assert.doesNotMatch(await page.locator(".fd-main").innerText(), /Governing body/);
  assert.equal(await page.locator(".fd-head .fd-gov").count(), 0);
  await btn("Edit this record").click();
  assert.equal(await page.locator("#fd-governingbody").count(), 0, "no dropdown for a column the site does not have");
  await page.locator("#fd-risk").selectOption("Moderate");
  await btn("Save changes", page.locator(".rail-acts")).click();
  await toast(/Changes saved/);
  const fn = dv.su_compliancefunctions.find(r => r.su_compliancefunctionid === G(201));
  assert.equal(fn.su_risk, 100000002);
  assert.ok(!("su_governingbody" in fn), "the save leaves the column out");
  /* the tab remembers: loading the page again does not ask for it */
  await page.evaluate(() => window.sessionStorage.removeItem("cm-matrix-cache-v1"));
  await page.goto(portal.url);
  await page.waitForSelector(".hm-band", { timeout: 20000 });
  assert.deepEqual(withIt, [], "not asked again in this tab");
  assert.ok(served().length >= 2, "loaded again");
});

await session("Dataverse · administrator · every write", { backend: "dataverse", admin: true }, async ({ page, portal, go, toast, btn, modal, view, fig, text, pick }) => {
  const dv = portal.dv;
  assert.equal(await fig(0), "1");
  assert.ok(portal.log.some(x => x.api && /skiptoken/.test(x.api)), "follows @odata.nextLink");

  await go("#/functions/" + G(201));
  await page.waitForSelector("h1:has-text('Clery Act')");
  // Add to my calendar: an Outlook invitation for the function's next open deadline, through the flow
  await btn("Add to my calendar").click();
  await toast(/^Calendar invite sent to your email\.$/);
  assert.equal(portal.events.length, 1);
  assert.equal(portal.events[0].subject, "Clery Act Annual Security Report: Publish Annual Security Report");
  assert.equal(portal.events[0].requiredAttendees, "cruiz@syr.edu;", "the signed-in person, from the server-set requester");
  assert.equal(portal.events[0].responseRequested, false);
  assert.match(portal.events[0].start, /^\d{4}-10-01T00:00:00$/);
  const calRow = dv.su_portalactions.at(-1);
  assert.deepEqual([calRow.su_action, calRow.su_status], [100000126, 100000131], "recorded through the CM Portal Action form, then done");
  assert.doesNotMatch(await page.locator(".fd").innerText(), /\bID\b|\b201\b|GAP-/, "no SharePoint IDs, function codes or gap numbers on the page");
  assert.match(await page.locator(".rail-card.gc").innerText(), /Grace Whitfield/);

  // a deadline title stored as "202 | name | date" shows without the record number
  await view("Admin");
  await go("#/deadlines");
  // Add this month to my calendar: October's open deadlines; the one already sent is not sent again
  await btn("Add this month to my calendar").click();
  await toast(/^Already on your Outlook calendar\.$/);
  assert.equal(portal.events.length, 1, "no duplicate");
  // the calendar on the left (about 75%), Coming up in a sticky rail on the right (about 25%)
  const [calMain, calSide] = [await page.locator(".cal-main").boundingBox(), await page.locator(".cal-side").boundingBox()];
  assert.ok(calSide.x >= calMain.x + calMain.width, "the rail is beside the calendar");
  assert.ok(Math.abs(calMain.width / (calMain.width + calSide.width) - 0.75) < 0.03, "a 75/25 split, got " + calMain.width + " / " + calSide.width);
  const cell = await page.locator(".calcell:not(.out)").first().boundingBox();
  assert.ok(cell.height >= 120 && cell.height >= cell.width * 0.7 - 1, "day cells at least 120px and 70% of their width, got " + cell.width + " x " + cell.height);
  assert.equal(await page.locator(".cal-side").evaluate(e => getComputedStyle(e).position), "sticky");
  assert.doesNotMatch(await page.locator("body").innerText(), /\b202 \|/, "the deadline calendar shows no record numbers");
  await btn(/^List$/).click();
  await page.selectOption(".fbar select[aria-label=Scope]", "all");
  assert.match(await page.locator(".dl-table").innerText(), /I-9 internal audit sample \| 3\/15\/2026/);
  assert.doesNotMatch(await page.locator("body").innerText(), /\b202 \|/, "the deadline list shows no record numbers");
  await go("#/functions/" + G(202));
  await page.waitForSelector("h1:has-text('Form I-9')");
  assert.match(await page.locator(".dlrow").first().innerText(), /^I-9 internal audit sample \| 3\/15\/2026/);
  assert.doesNotMatch(await page.locator(".fd").innerText(), /\b202 \|/, "the function's deadline cards show no record numbers");
  await view("User");
  await go("#/functions/" + G(202));
  await page.waitForSelector("h1:has-text('Form I-9')");
  await btn("Flag for review").click();
  await page.locator(".fd-panel textarea").fill("Check the 2026 amendment.");
  await btn("Submit flag").click();
  await toast(/Flag submitted/);
  const flag = dv.su_functionflags.at(-1);
  assert.equal(flag._su_function_value, G(202)); assert.equal(flag._su_flaggedby_value, G(101), "Flagged By set by the flow, from the contact link");
  assert.equal(flag.su_status, 100000050); assert.equal(flag.su_source, 100000110);
  const act = dv.su_portalactions.at(-1);
  assert.equal(act.su_action, 100000124); assert.equal(act._su_requestedby_value, G(901)); assert.equal(act.su_status, 100000131, "the action row records the outcome");
  assert.ok(portal.log.some(x => x.flow === "action" && x.request.actionId === act.su_portalactionid), "the browser sends only the action's ID");
  const posted = portal.log.filter(x => x.form === "cm-action").at(-1);
  assert.deepEqual(posted.fields, ["su_action", "su_function", "su_function_entityname", "su_name", "su_reason"], "the page fills only the form's own fields");
  assert.equal(portal.log.some(x => x.api && /su_portalactions/.test(x.api)), false, "no portal action goes through the Web API");

  await go("#/functions/" + G(201));
  await page.waitForSelector("h1:has-text('Clery Act')");
  await btn("Log a gap").click();
  await page.locator(".fd-panel input").fill("Timely warning not issued");
  await btn("Log gap").click();
  await toast(/Gap logged/);
  const gap = dv.su_compliancegaps.at(-1);
  assert.equal(gap.su_status, 100000020); assert.equal(gap._su_owner_value, G(101)); assert.equal(gap.su_gapsource, "Manual");
  assert.equal(gap.su_severity, undefined, "the function's rating is not copied onto the gap");

  await btn("Mark complete for this cycle").click();
  await modal().locator("textarea").fill("Published.");
  await btn("Confirm", modal()).click();
  await toast(/Deadline marked complete/);
  const dl = dv.su_compliancedeadlines.find(r => r.su_compliancedeadlineid === G(401));
  assert.match(dl.su_completeddate, /^\d{4}-\d{2}-\d{2}$/); assert.equal(dl.su_completedreason, "Published.");
  assert.equal(dl._su_completedby_value, G(101)); assert.equal(dl.su_completedbydisplayname, "Camila Ruiz");
  const ar = dv.su_archives.at(-1);
  assert.deepEqual([ar.su_recordtype, ar.su_eventtype, ar.su_resolvedby, ar.su_reason, ar.su_functionnumber], ["Deadline Completion", "Completed", "Camila Ruiz", "Published.", 201]);

  // governing body: not set yet, so the detail says so and the header has no tag
  assert.match(await page.locator(".fd-main").innerText(), /Governing body\s+Not recorded/);
  assert.equal(await page.locator(".fd-head .fd-gov").count(), 0);
  // edit mode: every field, the ownership chain and General Counsel, saved together
  await btn("Edit this record").click();
  assert.deepEqual(await page.locator("#fd-governingbody option").allInnerTexts(), ["Not recorded", "Federal", "State", "Other"]);
  await page.locator("#fd-governingbody").selectOption("Federal");
  const rail = page.locator(".rail-acts .button");
  assert.deepEqual((await rail.allTextContents()).slice(0, 2), ["Save changes", "Cancel"], "Save changes and Cancel lead Take action");
  assert.equal(await btn("Delete this function").count(), 0, "no delete while editing");
  assert.equal(await page.locator(".fd-head .fd-actions").count(), 0, "the save buttons are in the rail");
  assert.match(await page.locator("#fd-gc option").first().textContent(), /Risk area default \(Grace Whitfield\)/);
  await page.locator("#fd-risk").selectOption("Moderate");
  await page.locator("#fd-deadline").fill("Annually by October 1.\nPublished on the safety site.");
  await page.locator("#fd-own-person").selectOption({ label: "Marcus Delgado" });
  await page.locator("#fd-own-role").selectOption("Support");
  await btn("Add owner").click();
  await page.locator(".own-row", { hasText: "Dwight Ferrell" }).locator("button", { hasText: "Remove" }).click();
  await page.locator("#fd-gc").selectOption({ label: "Grace Whitfield" });
  const writesBefore = portal.log.length;
  await btn("Save changes", page.locator(".rail-acts")).click();
  await toast(/Changes saved/);
  assert.equal(await page.locator(".cm-toast").count(), 1, "one save, one message");
  const fn = dv.su_compliancefunctions.find(r => r.su_compliancefunctionid === G(201));
  assert.equal(fn.su_risk, 100000002);
  assert.equal(fn.su_governingbody, 100000150, "Federal");
  assert.equal(await page.locator(".fd-head .fd-gov").innerText(), "Federal", "a tag in the header");
  assert.match(await page.locator(".fd-main").innerText(), /Governing body\s+Federal/);
  assert.equal(fn.su_deadlinenarrative, "Annually by October 1.\nPublished on the safety site.");
  assert.deepEqual(dv.su_functionownerships.filter(r => r._su_function_value === G(201)).map(r => [r._su_person_value, r.su_role, r.su_subrole]).sort(), [
    [G(100), 100000030, 100000040], [G(101), 100000032, 100000040], [G(100), 100000034, 100000040], [G(104), 100000033, 100000041]].sort(),
    "the chain, Support and General Counsel are written with the record");
  assert.ok(portal.log.length > writesBefore);
  await page.locator(".rail-card.support .operson", { hasText: "Marcus Delgado" }).waitFor();
  // the person cards show the directory's title and unit
  const mcard = page.locator(".orole.exec .operson", { hasText: "Marcus Delgado" });
  assert.equal(await text(mcard.locator(".operson-t")), "SVP for Safety");
  assert.equal(await text(mcard.locator(".operson-u").first()), "Campus Safety");
  // the photo from su_photo when there is one, the initials when there is not
  await mcard.locator(".av.photo img").waitFor();
  assert.equal(await mcard.locator(".av.photo img").evaluate(img => img.complete && img.naturalWidth), 2, "the su_photo thumbnail is shown");
  const ccard = page.locator(".orole.compliance .operson", { hasText: "Camila Ruiz" });
  const asked = () => portal.log.some(x => x.api === "GET /_api/su_compliancedirectorys(" + G(101) + ")/su_photo/$value");
  for (let i = 0; i < 100 && !asked(); i++) await page.waitForTimeout(100);
  assert.equal(await ccard.locator(".av.photo").count(), 0);
  assert.equal(await text(ccard.locator(".av")), "CR", "no photo: the initials circle");
  assert.ok(portal.log.some(x => x.api === "GET /_api/su_compliancedirectorys(" + G(101) + ")/su_photo/$value"), "asked once, answered 204");

  await btn("Manage people").click();
  assert.equal(await page.locator(".orole.counsel").count(), 0, "General Counsel has the rail card, not a tier");
  assert.equal(await page.locator(".rail-card.gc .gc-edit").count(), 1, "General Counsel is per function on Dataverse too");
  assert.deepEqual(await page.locator(".orole .orole-t").allTextContents(), ["Executive Owner", "Unit Owner", "Compliance Owner"]);
  assert.equal(await page.locator(".rail-card.support .gc-edit").count(), 1, "Support is managed from its rail card");
  await page.locator(".orole.unit .oadd").click();
  await page.locator(".orole.unit .opick-r select").selectOption("Advisory");
  await pick(page.locator(".orole.unit"), "Andrea", "Andrea Whitaker");
  await btn("Save chain").click();
  await toast(/Ownership chain saved/);
  const rows = dv.su_functionownerships.filter(r => r._su_function_value === G(201));
  assert.deepEqual(rows.map(r => [r._su_person_value, r.su_role, r.su_subrole]).sort(), [
    [G(100), 100000030, 100000040], [G(101), 100000032, 100000040], [G(102), 100000031, 100000041],
    [G(100), 100000034, 100000040], [G(104), 100000033, 100000041]].sort(), "Support and General Counsel carried through");
  assert.equal(dv.su_compliancefunctions.find(r => r.su_compliancefunctionid === G(201))._su_unitowner_value, G(102), "fixed lookup follows the role's person");

  await view("Admin");
  await go("#/gaps");
  await page.locator(".gt-row", { hasText: "I-9 Section 2 completed late" }).click();
  await modal().locator("textarea").fill("Re-verified.");
  await btn("Mark as closed", modal()).click();
  await toast(/Gap closed/);
  const g = dv.su_compliancegaps.find(r => r.su_compliancegapid === G(601));
  assert.equal(g.su_status, 100000021); assert.equal(g._su_closedby_value, G(101));

  /* a gap with no function: listed for the administrator in the last card, with no rating and no
     View function; closing it is allowed */
  const loose = page.locator(".gt-card", { hasText: "Records retention schedule not adopted" });
  await loose.waitFor();
  assert.equal(await text(loose.locator(".gt-fn")), "Not linked to a function");
  assert.equal(await text(page.locator(".gt-card").last().locator(".gt-fn")), "Not linked to a function", "the unlinked card is last");
  assert.equal(await loose.locator("button", { hasText: "View function" }).count(), 0);
  assert.equal(await loose.locator(".gt-meta .risk").count(), 0);
  await page.selectOption("select[aria-label='Function risk level']", "Unrated");
  assert.equal(await page.locator(".gt-card .gt-fn", { hasText: "Not linked to a function" }).count(), 0, "a risk level filters by function, so the unlinked card shows only under All risk levels");
  await page.selectOption("select[aria-label='Function risk level']", "");
  await loose.locator(".gt-row").click();
  await modal().locator("textarea").fill("Schedule adopted.");
  await btn("Mark as closed", modal()).click();
  await toast(/Gap closed/);
  const lg = dv.su_compliancegaps.find(r => r.su_compliancegapid === G(604));
  assert.equal(lg.su_status, 100000021); assert.equal(lg._su_closedby_value, G(101));

  await go("#/flags");
  await page.locator(".fl-list .srow", { hasText: "Clery Act" }).click();
  await page.locator(".fl-entry", { hasText: "Citation may be superseded." }).locator("button", { hasText: "Resolve" }).click();
  await toast(/Flag resolved/);
  assert.equal(dv.su_functionflags.find(r => r.su_functionflagid === G(501)).su_status, 100000051);

  await go("#/reporting");
  assert.match(await page.locator(".ph p").innerText(), /connect straight to the Dataverse tables/);

  await go("#/directory");
  await btn("Add person").click();
  await modal().locator(".opick-s input").fill("Jordan Lee");
  assert.equal(await btn("Search the university directory", modal()).count(), 0, "no Entra lookup on Dataverse");
  await btn("Enter name and email", modal()).click();
  assert.equal(await modal().locator("#op-name").inputValue(), "Jordan Lee");
  await modal().locator("#op-email").fill("jlee@syr.edu");
  await btn("Add to Compliance Directory", modal()).click();
  await toast(/added to the Compliance Directory/);
  const p = dv.su_compliancedirectorys.at(-1);
  assert.equal(p.su_name, "Jordan Lee"); assert.equal(p.su_email, "jlee@syr.edu"); assert.equal(p.su_active, true);

  await go("#/functions/" + G(203));
  await page.waitForSelector("h1:has-text('HIPAA')");
  await btn("Delete this function").click();
  await btn("Delete permanently", modal()).click();
  await toast(/Function deleted/);
  assert.equal(dv.su_compliancefunctions.some(r => r.su_compliancefunctionid === G(203)), false);
  assert.equal(dv.su_compliancegaps.some(r => r._su_function_value === G(203)), false, "cascade");
  const del = dv.su_archives.filter(a => a.su_recordtype === "Function Deleted" && a.su_functionnumber === 203);
  assert.deepEqual(del.map(a => a.su_reason), ["Gap: Old gap", "Function record deleted"], "children archived first, server-side");
  assert.equal(portal.log.some(x => x.api && /^DELETE \/_api\/su_compliancefunctions\([^)]*\)$/.test(x.api)), false, "the browser did not delete the function itself (clearing a lookup is a /$ref)");
});

/* ======================= Dataverse: who-did-it is server-side ======================= */
await session("Dataverse · the browser cannot write the archive or who did something", { backend: "dataverse", admin: false, user: { email: "dferrell@syr.edu", name: "Dwight Ferrell" } }, async ({ page, portal }) => {
  /* a deadline on HIPAA (203), where Dwight holds no role */
  portal.dv.su_compliancedeadlines.push({ su_compliancedeadlineid: G(403), su_name: "Risk analysis refresh", _su_function_value: G(203), su_duedate: "2026-12-01", su_cadence: 100000010, su_complete: false });
  const r = await page.evaluate(async ([dl, fnOther, me, other, mine, fnMine, dlOther]) => {
    const tok = (await (await fetch("/_layout/tokenhtml")).text()).match(/value="([^"]+)"/)[1];
    const api = (m, path, body) => fetch("/_api/" + path, { method: m, headers: { "Content-Type": "application/json", __RequestVerificationToken: tok }, body: body && JSON.stringify(body) })
      .then(async x => ({ status: x.status, id: (x.headers.get("OData-EntityId") || "").match(/\(([0-9a-f-]{36})\)/)?.[1] }));
    /* the action flow at the URL the page is given: anyone who can read the page can
       call it directly, with no cookies, so its checks must hold on their own */
    const flowAt = document.getElementById("cm-root").dataset.flowAction;
    const flow = id => (/^https?:/.test(flowAt)
      ? fetch(flowAt, { method: "POST", credentials: "omit", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ actionId: id }) })
      : fetch(flowAt, { method: "POST", headers: { "Content-Type": "application/json", __RequestVerificationToken: tok },
        body: JSON.stringify({ eventData: JSON.stringify({ request: JSON.stringify({ actionId: id }) }) }) })).then(x => x.json()).then(j => JSON.parse(j.result));
    /* a hand-made postback to the basic form, as a crafted request would send it:
       control names for the form's fields, plus anything extra the attacker adds */
    const P = "ctl00$ContentContainer$EntityFormControl$EntityFormView$";
    const form = async (fields, extra = {}) => {
      const b = new URLSearchParams({ __RequestVerificationToken: tok, [P + "InsertButton"]: "Submit", ...extra });
      for (const [k, v] of Object.entries(fields)) b.set(P + k, v);
      const res = await fetch("/cm-action/", { method: "POST", body: b });
      return new URL(res.url).searchParams.get("id");
    };
    const lk = (col, table, id) => ({ [col]: id, [col + "_entityname"]: table });
    const patchDeadline = await api("PATCH", `su_compliancedeadlines(${dl})`, { su_completeddate: "2026-10-01" });
    const archive = await api("POST", "su_archives", { su_name: "Forged" });
    const viaWebApi = await api("POST", "su_portalactions", { su_name: "x", su_action: 100000120, "su_requestedby@odata.bind": `/contacts(${mine})`, "su_deadline@odata.bind": `/su_compliancedeadlines(${dl})` });
    const viaWebApiOther = await api("POST", "su_portalactions", { su_name: "x", su_action: 100000120, "su_requestedby@odata.bind": `/contacts(${other})`, "su_deadline@odata.bind": `/su_compliancedeadlines(${dl})` });
    const forgedBy = await api("POST", "su_compliancegaps", { su_name: "x", su_status: 100000020, "su_function@odata.bind": `/su_compliancefunctions(${fnOther})`, "su_closedby@odata.bind": `/su_compliancedirectorys(${me})` });
    /* Requested By added to the postback, both as a control name and as a bare field: ignored */
    const spoofed = await form({ su_name: "spoof test", su_action: "100000124", su_reason: "x", ...lk("su_function", "su_compliancefunction", fnMine) },
      { [P + "su_requestedby"]: other, [P + "su_requestedby_entityname"]: "contact", su_requestedby: other, "su_requestedby@odata.bind": `/contacts(${other})` });
    const notMine = await form({ su_name: "x", su_action: "100000122", ...lk("su_function", "su_compliancefunction", fnOther) });
    /* a deadline on someone else's function, labelled with one of Dwight's: the flow
       takes the function from the deadline itself and refuses */
    const relabelled = await form({ su_name: "x", su_action: "100000120", su_reason: "x", ...lk("su_function", "su_compliancefunction", fnMine), ...lk("su_deadline", "su_compliancedeadline", dlOther) });
    const unlabelled = await form({ su_name: "x", su_action: "100000120", su_reason: "x", ...lk("su_deadline", "su_compliancedeadline", dlOther) });
    const gapIds = (await (await fetch("/_api/su_compliancegaps?$select=su_compliancegapid")).json()).value.map(g => g.su_compliancegapid);
    const loose = await flow(await form({ su_name: "x", su_action: "100000122", ...lk("su_gap", "su_compliancegap", "00000000-0000-4000-8000-000000000604") }));
    const own = await form({ su_name: "x", su_action: "100000120", su_reason: "Filed.", ...lk("su_deadline", "su_compliancedeadline", dl) });
    const ownResult = await flow(own);
    return { patchDeadline: patchDeadline.status, archive: archive.status, viaWebApi: viaWebApi.status, viaWebApiOther: viaWebApiOther.status, forgedBy: forgedBy.status,
      spoofed, gapIds, loose, notMine: await flow(notMine), relabelled: await flow(relabelled), unlabelled: await flow(unlabelled), own: ownResult, replay: await flow(own) };
  }, [G(401), G(203), G(103), G(901), G(903), G(202), G(403)]);
  assert.equal(r.gapIds.includes(G(604)), false, "a gap with no function is not readable by an owner");
  assert.equal(r.loose.ok, false, "an owner cannot close a gap that has no function");
  assert.equal(portal.dv.su_compliancegaps.find(g => g.su_compliancegapid === G(604)).su_status, 100000020);
  assert.equal(r.patchDeadline, 403, "owners have no direct Write on deadlines");
  assert.equal(r.archive, 403, "nobody writes the archive from the browser");
  assert.equal(r.viaWebApi, 403, "the Web API cannot create a portal action, even naming yourself");
  assert.equal(r.viaWebApiOther, 403, "or naming someone else");
  assert.equal(r.forgedBy, 403, "Closed By is written by the flow only");
  const spoof = portal.dv.su_portalactions.find(a => a.su_portalactionid === r.spoofed);
  assert.ok(spoof, "the spoof attempt still creates a row");
  assert.equal(spoof._su_requestedby_value, G(903), "Requested By is the signed-in contact, whatever the request says");
  assert.equal(r.notMine.ok, false, "the flow refuses an owner acting on a function that is not theirs");
  assert.equal(r.relabelled.ok, false, "naming one of their own functions does not let them act on another's deadline");
  assert.equal(r.unlabelled.ok, false, "the ownership check uses the deadline's own function");
  assert.equal(r.own.ok, true, "their own deadline goes through");
  assert.ok(portal.log.some(x => x.flow === "action" && x.http), "the action flow is called at its HTTP URL");
  assert.equal(r.replay.ok, false, "an action runs once");
  const dl = portal.dv.su_compliancedeadlines.find(d => d.su_compliancedeadlineid === G(401));
  assert.equal(dl._su_completedby_value, G(103), "Completed By is the person behind the signed-in contact");
  assert.equal(portal.dv.su_compliancedeadlines.find(d => d.su_compliancedeadlineid === G(403)).su_completeddate ?? null, null, "the other deadline is untouched");
  assert.equal(portal.dv.su_archives.length, 1, "one archive entry, for the one action that ran");
});

/* ======================= Dataverse, owner ======================= */
await session("Dataverse · owner · permitted writes succeed, admin UI absent", { backend: "dataverse", admin: false, user: { email: "dferrell@syr.edu", name: "Dwight Ferrell" } }, async ({ page, portal, go, toast, btn, modal }) => {
  assert.equal(await page.locator(".util-role select").count(), 0);
  await go("#/functions/" + G(202));
  await page.waitForSelector("h1:has-text('Form I-9')");
  await btn("Flag for review").click();
  await page.locator(".fd-panel textarea").fill("Unit owner changed.");
  await btn("Submit flag").click();
  await toast(/Flag submitted/);
  assert.equal(portal.dv.su_functionflags.at(-1)._su_flaggedby_value, G(103));
  await go("#/gaps");
  await page.locator("h1", { hasText: "Gap Tracker" }).waitFor();
  assert.equal(await page.locator(".gt-row", { hasText: "Records retention schedule not adopted" }).count(), 0, "an owner does not see a gap with no function");
  // deadlines are read-only for an owner: no Add button, rows do not open an editor
  await go("#/functions/" + G(202));
  await page.waitForSelector("h1:has-text('Form I-9')");
  assert.equal(await btn("Add deadline").count(), 0);
  assert.equal(await page.locator(".dlrow.editable, .dlrow[role=button]").count(), 0);
  await page.locator(".dlrow").first().click({ position: { x: 30, y: 12 } });
  assert.equal(await page.locator(".cm-modal").count(), 0);
  await go("#/gaps");
  // a closed gap on his function: read-only, no Reopen (administrators only)
  portal.dv.su_compliancegaps.push({ su_compliancegapid: G(605), su_name: "Old I-9 finding", _su_function_value: G(202), su_status: 100000021, su_closeddate: "2026-09-01", su_closenote: "Fixed." });
  await page.reload();
  await page.locator("h1", { hasText: "Gap Tracker" }).waitFor();
  await btn(/^Closed \(/).click();
  await page.locator(".gt-row", { hasText: "Old I-9 finding" }).click();
  assert.equal(await modal().locator("button", { hasText: "Reopen gap" }).count(), 0);
  assert.equal(await modal().locator("textarea").count(), 0);
});

/* a contact with no email: the page finds the person through the directory's Portal Contact link */
await session("Dataverse · a contact with no email is matched by the Portal Contact link", { backend: "dataverse", admin: false, user: { email: "", name: "Dwight Ferrell", contactId: G(903) } }, async ({ page, portal, go, toast, btn, fig }) => {
  assert.match(await page.locator(".sec-h", { hasText: "Assigned to you" }).innerText(), /Dwight Ferrell/);
  assert.ok(await page.locator(".hm-assigned .srow").count() > 0, "his functions are listed as his");
  assert.notEqual(await fig(0), "0");
  await go("#/functions/" + G(202));
  await page.waitForSelector("h1:has-text('Form I-9')");
  await btn("Flag for review").click();
  await page.locator(".fd-panel textarea").fill("Unit owner changed.");
  await btn("Submit flag").click();
  await toast(/Flag submitted/);
  assert.equal(portal.dv.su_functionflags.at(-1)._su_flaggedby_value, G(103));
});

/* ======================= failure is visible, not silent ======================= */
await session("A write the backend rejects is reported, and nothing changes", { backend: "sharepoint", admin: true }, async ({ page, portal, go, toast, btn }) => {
  await go("#/functions/201");
  await page.waitForSelector("h1:has-text('Clery Act')");
  const before = portal.sp["Compliance Functions"].find(r => r.Id === 201).Title;
  delete portal.sp["Risk Areas"][0].Id; // the risk-area lookup now points at nothing
  await btn("Edit this record").click();
  await page.locator("#fd-name").fill("Renamed");
  await btn("Save changes").click();
  const t = await toast(/points at missing Risk Areas item/);
  assert.ok(t);
  assert.equal(portal.sp["Compliance Functions"].find(r => r.Id === 201).Title, before);
  assert.equal(await page.locator(".cm-toast.err").count(), 1);
});

/* the Deadlines page: an administrator in User view sees My deadlines until
   they pick All deadlines; Admin view shows them all anyway, and View as
   specific user shows what that person sees */
await session("Dataverse · an administrator can switch the Deadlines page to every deadline", { backend: "dataverse", admin: true }, async ({ page, go, btn, view }) => {
  await go("#/deadlines");
  await btn(/^List$/).click();
  await page.selectOption(".fbar select[aria-label=Scope]", "all");
  const names = async () => (await page.locator(".dl-table tbody tr .fname").allTextContents()).sort();
  const mine = page.locator(".dl-all button", { hasText: "My deadlines" });
  const all = page.locator(".dl-all button", { hasText: "All deadlines" });
  assert.equal(await mine.getAttribute("aria-pressed"), "true", "My deadlines by default");
  assert.equal(await all.getAttribute("aria-pressed"), "false");
  assert.deepEqual(await names(), ["Clery Act Annual Security Report"], "Camila's own function only");
  assert.match(await page.locator(".ph").innerText(), /functions you are in the Accountability Structure for/);
  await all.click();
  assert.equal(await all.getAttribute("aria-pressed"), "true");
  assert.deepEqual(await names(), ["Clery Act Annual Security Report", "Form I-9 Employment Verification"], "every deadline in the matrix");
  assert.match(await page.locator(".ph").innerText(), /Every recurring and one-off due date in the matrix/);
  await btn(/^Calendar$/).click();
  assert.ok(await page.locator(".calgrid").isVisible(), "the calendar follows the same switch");
  await mine.click();
  await btn(/^List$/).click();
  assert.deepEqual(await names(), ["Clery Act Annual Security Report"], "back to My deadlines");
  await view("Admin");
  assert.equal(await page.locator(".dl-all").count(), 0, "Admin view already shows every deadline");
  await view("p:" + G(103));
  assert.equal(await page.locator(".dl-all").count(), 0, "View as specific user previews that person");
  await view("User");
  await go("#/");
  await go("#/deadlines");
  assert.equal(await page.locator(".dl-all button", { hasText: "My deadlines" }).getAttribute("aria-pressed"), "true", "My deadlines again on the next visit");
});

/* the Mark deadline complete dialog sits above the page: opened from the
   calendar rail, nothing on the page (search bar, calendar, header) shows
   through, and typing in it does not reach the row behind it */
await session("Dataverse · the completion dialog sits above the calendar and the page", { backend: "dataverse", admin: true }, async ({ page, go, btn, modal }) => {
  await go("#/deadlines");
  await btn(/^Calendar$/).click();
  await page.locator(".calgrid button.calcell").first().click();
  await page.locator(".cal-side button", { hasText: "Complete?" }).first().click();
  await modal().waitFor();
  assert.equal(await page.evaluate(() => !!document.querySelector("#cm-layer > .scrim") && !document.querySelector("#cm-root .scrim")), true, "rendered in the layer at the end of the body");
  const topAt = async sel => page.evaluate(s => {
    const r = document.querySelector(s).getBoundingClientRect();
    const hit = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2);
    return !!(hit && hit.closest(".scrim"));
  }, sel);
  for (const sel of [".fbar .srch input", ".calgrid", ".cal-side", ".hdr"]) assert.equal(await topAt(sel), true, sel + " is under the dialog's backdrop");
  assert.equal(await topAt(".cm-modal textarea"), true);
  await modal().locator("textarea").fill("Line one");
  await modal().locator("textarea").press("Enter");
  assert.match(await page.locator("h1").first().innerText(), /Deadlines/, "Enter in the reason stays in the dialog");
  await page.keyboard.press("Escape");
  assert.equal(await page.locator(".cm-modal").count(), 0, "Escape still closes it");
});

/* closing a gap of an assessment rates its function from the recount;
   an administrator reopens it with a reason, and the archive keeps both */
await session("Dataverse · a gap closed and reopened recounts its assessment and rates the function", { backend: "dataverse", admin: true, assessments: true }, async ({ page, portal, go, toast, btn, modal }) => {
  const dv = portal.dv;
  await go("#/gaps");
  const card = page.locator(".gt-card", { hasText: "Form I-9" });
  assert.equal(await page.locator(".gt-card .gt-fn").first().count(), 1);
  assert.equal(await card.locator(".gt-meta .risk").innerText().then(t => t.trim().toLowerCase()), "not rated", "no assessed risk yet, no rating by hand");
  await card.locator(".gt-row", { hasText: "I-9 Section 2" }).click();
  assert.match(await modal().locator(".gt-dl").innerText(), /^(?![\s\S]*Gap ID)/, "no Gap ID label");
  assert.equal(await modal().locator(".gt-dl dt", { hasText: "Control" }).count(), 0, "GAP-1 is the load's stand-in, not a control");
  await modal().locator("textarea").fill("Late forms re-verified.");
  await btn("Mark as closed", modal()).click();
  await toast(/Gap closed/);
  const a9 = dv.su_assessments.find(a => a.su_name === "Revenue Share Program Assessment");
  assert.deepEqual([a9.su_opencontrolgaps, a9.su_internalriskcurrent, a9.su_universityriskcurrent], [2, 3, "Moderate"]);
  assert.equal(dv.su_compliancefunctions.find(f => f.su_compliancefunctionid === G(202)).su_assessedrisk, 100000002);
  assert.equal(dv.su_archives.at(-1).su_eventtype, "Closed");
  // the page shows the function's assessed risk now
  await btn(/^Closed \(/).click();
  const closedCard = page.locator(".gt-card", { hasText: "Form I-9" });
  assert.equal(await closedCard.locator(".gt-meta .risk").innerText().then(t => t.trim().toLowerCase()), "moderate");
  await closedCard.locator(".gt-row", { hasText: "I-9 Section 2" }).click();
  const reopen = btn("Reopen gap", modal());
  assert.equal(await reopen.isDisabled(), true, "a reason is required");
  await modal().locator("#gap-reopen").fill("Two forms were missed.");
  await reopen.click();
  await toast(/Gap reopened/);
  const g = dv.su_compliancegaps.find(x => x.su_compliancegapid === G(601));
  assert.deepEqual([g.su_status, g.su_closeddate ?? null, g.su_closenote ?? null], [100000020, null, null]);
  assert.equal(dv.su_archives.at(-1).su_eventtype, "Reversed");
  assert.equal(dv.su_archives.at(-1).su_reason, "Two forms were missed.\n\nPrior closure note: Late forms re-verified.");
  assert.equal(a9.su_opencontrolgaps, 3, "recounted on reopen");
  assert.equal(dv.su_portalactions.at(-1).su_action, 100000127);
  await go("#/functions/" + G(202));
  await page.waitForSelector("h1:has-text('Form I-9')");
  assert.equal(await page.locator(".fd-tags .risk").innerText().then(t => t.trim().toLowerCase()), "moderate", "Function Detail shows the assessed risk");
  await btn("Edit this record").click();
  assert.match(await page.locator("#fd-risk").locator("xpath=..").innerText(), /Shown as Moderate, from the latest accepted assessment/);
});

/* additional links: shown under their section, edited by an administrator
   (add, change, reorder, remove, https:// only), found by search, exported */
await session("Dataverse · an administrator edits a function's additional links", { backend: "dataverse", admin: true }, async ({ page, portal, go, toast, btn, view }) => {
  const dv = portal.dv;
  const rows = () => dv.su_functionlinks.filter(l => l._su_function_value === G(201)).sort((a, b) => a.su_sortorder - b.su_sortorder);
  await go("#/functions/" + G(201));
  await page.waitForSelector("h1:has-text('Clery Act')");
  const statuteLinks = () => page.locator("dl.kv .fd-links a").allInnerTexts().then(a => a.map(x => x.trim()));
  assert.deepEqual(await statuteLinks(), ["34 C.F.R. § 668.46", "20 U.S.C. § 1092(f)"], "Statute and Regulation links, by sort order");
  const a = page.locator("dl.kv .fd-links a").first();
  assert.equal(await a.getAttribute("target"), "_blank");
  assert.match(await a.getAttribute("href"), /^https:\/\/www\.ecfr\.gov\//);
  assert.equal(await page.locator(".fd-links a", { hasText: "Campus Safety and Security handbook" }).count(), 1, "Guidance under the SU resource section");
  assert.equal(await page.locator("dl.kv .fd-links a", { hasText: "Campus Safety" }).count(), 0, "not under Governing statute");

  await btn("Edit this record").click();
  const editors = page.locator(".lk-edit");
  assert.equal(await editors.count(), 2, "one editor per section");
  // add a statute link with a bad address: refused, and nothing is written
  await editors.first().locator("button", { hasText: "Add link" }).click();
  const added = editors.first().locator(".lk-row").last();
  await added.locator("input").nth(0).fill("Jeanne Clery Act");
  await added.locator("input").nth(1).fill("http://www.law.cornell.edu/uscode/text/20/1092");
  const before = dv.su_functionlinks.length;
  await btn("Save changes").click();
  await toast(/Each link needs a label and an address that starts with https:\/\//);
  assert.equal(await added.locator(".lk-problem").innerText(), "The address must start with https://.");
  assert.equal(dv.su_functionlinks.length, before);
  await added.locator("input").nth(1).fill("https://www.law.cornell.edu/uscode/text/20/1092#f");
  // move it to the top of its section, rename the statute, remove the guidance link
  await added.locator("button[aria-label='Move Jeanne Clery Act up']").click();
  await editors.first().locator("button[aria-label='Move Jeanne Clery Act up']").click();
  assert.equal(await editors.first().locator("button[aria-label='Move Jeanne Clery Act up']").isDisabled(), true, "first in its section");
  assert.equal(await editors.first().locator(".lk-row").first().locator("input").first().inputValue(), "Jeanne Clery Act");
  await editors.first().locator(".lk-row", { has: page.locator("input[value='20 U.S.C. § 1092(f)']") }).locator("input").first().fill("20 U.S.C. § 1092(f) (Clery Act)");
  await editors.nth(1).locator("button", { hasText: "Remove" }).click();
  await btn("Save changes").click();
  await toast(/Changes saved to the matrix/);
  assert.deepEqual(rows().map(l => [l.su_name, l.su_linktype, l.su_sortorder]), [
    ["Jeanne Clery Act", 100000140, 1], ["34 C.F.R. § 668.46", 100000141, 2], ["20 U.S.C. § 1092(f) (Clery Act)", 100000140, 3]]);
  assert.equal(rows()[0]._su_function_value, G(201));
  assert.equal(dv.su_functionlinks.some(l => l.su_functionlinkid === G(1203)), false, "the removed link is deleted");
  assert.equal(rows().find(l => l.su_functionlinkid === G(1201)).su_source, "HECA Regulation 1", "an edit keeps the source");
  assert.deepEqual(await statuteLinks(), ["Jeanne Clery Act", "34 C.F.R. § 668.46", "20 U.S.C. § 1092(f) (Clery Act)"]);
  // saving again with no change writes nothing
  const writes = () => portal.log.filter(x => x.api && /su_functionlinks/.test(x.api) && !/^GET/.test(x.api)).length;
  const n = writes();
  await btn("Edit this record").click();
  await btn("Save changes").click();
  await toast(/Changes saved to the matrix/);
  assert.equal(writes(), n, "no link written when nothing changed");

  // search finds a function by a link's label
  await go("#/functions");
  await page.locator("input[aria-label='Search compliance functions']").fill("668.46");
  await page.waitForTimeout(250);
  assert.ok(await page.locator("text=Clery Act").count() > 0, "found by a link label");

  // the matrix CSV carries them
  await view("Admin");
  await go("#/reporting");
  await btn("Exports").click();
  const [dl] = await Promise.all([page.waitForEvent("download"), page.locator(".cm-panel", { hasText: "Full matrix (CSV)" }).locator("button").click()]);
  const chunks = []; for await (const c of await dl.createReadStream()) chunks.push(c);
  const csv = Buffer.concat(chunks).toString("utf8");
  assert.match(csv, /Additional Links\r\n/);
  assert.match(csv, /"Statute: Jeanne Clery Act <https:\/\/www\.law\.cornell\.edu\/uscode\/text\/20\/1092#f>\nRegulation: 34 C\.F\.R\. § 668\.46 </);
});

/* a link the Web API refuses: the record is saved, the links are not, and nothing is lost */
await session("Dataverse · a link save that fails is reported and loses nothing", { backend: "dataverse", admin: true, refuse: ["POST su_functionlinks"] }, async ({ page, portal, go, toast, btn }) => {
  const before = JSON.stringify(portal.dv.su_functionlinks);
  await go("#/functions/" + G(201));
  await page.waitForSelector("h1:has-text('Clery Act')");
  await btn("Edit this record").click();
  const ed = page.locator(".lk-edit").first();
  await ed.locator("button", { hasText: "Add link" }).click();
  await ed.locator(".lk-row").last().locator("input").nth(0).fill("New statute");
  await ed.locator(".lk-row").last().locator("input").nth(1).fill("https://www.law.cornell.edu/uscode/text/20/1094");
  await btn("Save changes").click();
  const t = await toast(/The record was saved\. The links were not saved\. Step 1 of 3 \(adding "New statute"\) failed/);
  assert.ok(t);
  assert.equal(JSON.stringify(portal.dv.su_functionlinks), before, "the existing links are untouched");
});

/* deadline management: an administrator edits a deadline (with the cadence
   preview), adds one and deletes it, through the Web API */
await session("Dataverse · an administrator edits, adds and deletes deadlines", { backend: "dataverse", admin: true }, async ({ page, portal, go, toast, btn, modal }) => {
  const dv = portal.dv;
  const row = id => dv.su_compliancedeadlines.find(r => r.su_compliancedeadlineid === id);
  await go("#/functions/" + G(202));
  await page.waitForSelector("h1:has-text('Form I-9')");
  // the Complete button on a row still completes, and does not open the editor
  assert.equal(await page.locator(".dlrow.editable").count(), 1);
  await page.locator(".dlrow", { hasText: "I-9 internal audit sample" }).click({ position: { x: 30, y: 12 } });
  await modal().waitFor();
  assert.equal(await modal().locator("#dle-fn").isDisabled(), true, "the function is fixed");
  assert.equal(await modal().locator("#dle-name").inputValue(), "I-9 internal audit sample | 3/15/2026", "the shown name, without the record number");
  assert.equal(await modal().locator("#dle-cadence").inputValue(), "Quarterly");
  assert.deepEqual(await modal().locator("#dle-cadence option").allInnerTexts(), ["Annual", "Semi-Annual", "Quarterly", "Monthly",
    "Every 2 years", "Every 3 years", "Every 4 years", "Every 5 years", "Every 6 years", "Every 7 years", "Every 8 years", "Every 9 years", "Every 10 years",
    "One-Time", "As Needed"]);
  assert.match(await modal().locator(".dle-changed").innerText(), /Not changed on the portal yet/);
  // completed Sep 10, 2026: Quarterly to Annual counts a year from the completion
  await modal().locator("#dle-cadence").selectOption("Annually");
  assert.equal(await modal().locator(".dle-preview").innerText().then(t => t.split(".")[0] + "."), "Next due date will change from Sep 15, 2026 to Sep 10, 2027.");
  assert.equal(await modal().locator("#dle-due").inputValue(), "2027-09-10");
  await modal().locator("#dle-owner").selectOption(G(103));
  await modal().locator("#dle-desc").fill("Sample 25 new-hire forms.");
  await modal().locator("#dle-reporting").fill("Results to HR leadership.");
  await btn("Save changes", modal()).click();
  await toast(/Deadline saved/);
  const r = row(G(402));
  assert.deepEqual([r.su_duedate, r.su_cadence, r.su_cadencetext, r.su_deadlinetype, r.su_narrative, r.su_reportingrequirement, r._su_owner_value, r._su_changedby_value],
    ["2027-09-10", 100000010, "Annually", 100000070, "Sample 25 new-hire forms.", "Results to HR leadership.", G(103), G(101)]);
  assert.ok(r.su_changedon, "the change is stamped");
  assert.equal(r.su_name, "202 | I-9 internal audit sample | 3/15/2026", "an unchanged name keeps its stored form");
  assert.equal(r.su_completeddate, "2026-09-10", "the completion is untouched");
  // reopening shows who changed it; Cancel discards
  await page.locator(".dlrow", { hasText: "I-9 internal audit sample" }).click({ position: { x: 30, y: 12 } });
  assert.match(await modal().locator(".dle-changed").innerText(), /^Last changed [A-Z][a-z]{2} \d{1,2}, \d{4} by Camila Ruiz\.$/);
  await modal().locator("#dle-name").fill("Changed and cancelled");
  await btn("Cancel", modal()).click();
  assert.equal(row(G(402)).su_name, "202 | I-9 internal audit sample | 3/15/2026", "Cancel writes nothing");
  // a multi-year cadence: five years from the last completion, saved as its own option
  await page.locator(".dlrow", { hasText: "I-9 internal audit sample" }).click({ position: { x: 30, y: 12 } });
  await modal().locator("#dle-cadence").selectOption("Every 5 years");
  assert.equal(await modal().locator(".dle-preview").innerText().then(t => t.split(".")[0] + "."), "Next due date will change from Sep 10, 2027 to Sep 10, 2031.");
  await btn("Save changes", modal()).click();
  await toast(/Deadline saved/);
  assert.deepEqual([row(G(402)).su_duedate, row(G(402)).su_cadence, row(G(402)).su_cadencetext, row(G(402)).su_deadlinetype],
    ["2031-09-10", 111230004, "Every 5 years", 100000070]);
  // a Biennial row opens on Every 2 years, the same interval, and saving it leaves Biennial stored
  row(G(402)).su_cadence = 100000014; row(G(402)).su_cadencetext = "Biennial";
  await page.reload();
  await page.waitForSelector("h1:has-text('Form I-9')");
  await page.locator(".dlrow", { hasText: "I-9 internal audit sample" }).click({ position: { x: 30, y: 12 } });
  assert.equal(await modal().locator("#dle-cadence").inputValue(), "Every 2 years");
  assert.doesNotMatch((await modal().locator("#dle-cadence option").allInnerTexts()).join("|"), /as entered/);
  await modal().locator("#dle-desc").fill("Sample 30 new-hire forms.");
  await btn("Save changes", modal()).click();
  await toast(/Deadline saved/);
  assert.deepEqual([row(G(402)).su_cadence, row(G(402)).su_narrative], [100000014, "Sample 30 new-hire forms."], "the cadence is not rewritten");

  // add: name and due date are required
  await btn("Add deadline").click();
  await btn("Add deadline", modal()).click();
  await toast(/A deadline needs a name and a due date/);
  await modal().locator("#dle-name").fill("E-Verify MOU review");
  await modal().locator("#dle-due").fill("2026-12-01");
  await modal().locator("#dle-cadence").selectOption("One-time");
  await btn("Add deadline", modal()).click();
  await toast(/Deadline added/);
  const added = dv.su_compliancedeadlines.find(x => x.su_name === "E-Verify MOU review");
  assert.deepEqual([added._su_function_value, added.su_duedate, added.su_cadence, added.su_deadlinetype, added.su_complete],
    [G(202), "2026-12-01", 100000016, 100000074, false]);
  assert.equal(await page.locator(".dlrow", { hasText: "E-Verify MOU review" }).count(), 1);

  // delete, with a confirmation step
  await page.locator(".dlrow", { hasText: "E-Verify MOU review" }).click({ position: { x: 30, y: 12 } });
  await btn("Delete deadline", modal()).click();
  assert.equal(await modal().locator(".mbd p").innerText(), "Delete E-Verify MOU review? This removes the deadline and its completion history. This cannot be undone.");
  await btn("Delete deadline", modal()).click();
  await toast(/Deadline deleted/);
  assert.equal(dv.su_compliancedeadlines.some(x => x.su_name === "E-Verify MOU review"), false);
  assert.equal(await page.locator(".dlrow", { hasText: "E-Verify MOU review" }).count(), 0);
});

/* View as specific user previews that person's role: no admin controls,
   a banner naming them, their own actions still there and still saved as
   the administrator; viewing as yourself, or User view, brings them back */
await session("Dataverse · viewing as someone hides the admin controls, display only", { backend: "dataverse", admin: true }, async ({ page, portal, go, toast, btn, modal, view }) => {
  const adminControls = async () => ({
    edit: await btn("Edit this record").count(), del: await btn("Delete this function").count(),
    addDl: await btn("Add deadline").count(), rows: await page.locator(".dlrow.editable").count(),
    manage: await page.locator("button", { hasText: "Manage" }).count() + await page.locator("button.gc-edit").count()
  });
  const none = { edit: 0, del: 0, addDl: 0, rows: 0, manage: 0 };
  await go("#/functions/" + G(202));
  await page.waitForSelector("h1:has-text('Form I-9')");
  assert.notDeepEqual(await adminControls(), none, "an administrator sees them");
  assert.equal(await page.locator(".sim-banner").count(), 0);

  await view("p:" + G(103));
  assert.equal(await page.locator(".sim-banner").innerText(), "Viewing as Dwight Ferrell (Owner)");
  assert.deepEqual(await adminControls(), none, "Dwight is not an administrator: no Edit, Delete, Add deadline, editable rows or Manage");
  await page.locator(".dlrow").first().click({ position: { x: 30, y: 12 } });
  assert.equal(await page.locator(".cm-modal").count(), 0, "a deadline row opens nothing");
  // what Dwight can do is still there
  assert.equal(await btn("Flag for review").count(), 1);
  assert.equal(await btn("Log a gap").count(), 1);
  assert.equal(await btn("Mark complete for this cycle").count(), 1);
  // and other screens: no Add new function, no Add person, no Flagged Items
  await go("#/functions");
  assert.equal(await btn("Add new function").count(), 0);
  await go("#/directory");
  assert.equal(await btn("Add person").count(), 0);
  await go("#/flags");
  await page.locator("text=Administrator access required").waitFor();
  // display only: an action is still made, and saved as the administrator
  await go("#/functions/" + G(202));
  await page.waitForSelector("h1:has-text('Form I-9')");
  await btn("Mark complete for this cycle").click();
  await modal().locator("textarea").fill("Done while previewing.");
  await btn("Confirm", modal()).click();
  await toast(/Deadline marked complete/);
  assert.equal(portal.dv.su_compliancedeadlines.find(r => r.su_compliancedeadlineid === G(402))._su_completedby_value, G(101), "recorded as Camila");

  // someone in no function's Accountability Structure is a Tester
  await view("p:" + G(104));
  assert.equal(await page.locator(".sim-banner").innerText(), "Viewing as Grace Whitfield (Tester)");
  // viewing as yourself, or User view: the controls are back
  await view("p:" + G(101));
  assert.equal(await page.locator(".sim-banner").count(), 0, "viewing as yourself is not a preview");
  await go("#/functions/" + G(202));
  await page.waitForSelector("h1:has-text('Form I-9')");
  assert.equal(await btn("Edit this record").count(), 1);
  await view("p:" + G(103));
  await view("User");
  assert.equal(await page.locator(".sim-banner").count(), 0);
  assert.equal(await btn("Edit this record").count(), 1);
  assert.equal(await btn("Add deadline").count(), 1);
});

/* who else is an administrator, for the View as preview: the web role's
   members as the template's fetchxml reads them, plus the site setting
   ComplianceMatrix/Administrators; a listed person keeps the admin
   controls, and the list goes to administrators only */
const asAdministrator = async ({ page, go, btn, view }) => {
  await go("#/functions/" + G(202));
  await page.waitForSelector("h1:has-text('Form I-9')");
  await view("p:" + G(103));
  assert.equal(await page.locator(".sim-banner").innerText(), "Viewing as Dwight Ferrell (Administrator)");
  assert.equal(await btn("Edit this record").count(), 1);
  assert.equal(await btn("Add deadline").count(), 1);
  assert.equal(await page.locator(".dlrow.editable").count(), 1);
  await go("#/flags");
  await page.locator("h1", { hasText: "Flagged for Review" }).waitFor();
  // someone not listed is still previewed as an Owner or Tester
  await view("p:" + G(104));
  assert.equal(await page.locator(".sim-banner").innerText(), "Viewing as Grace Whitfield (Tester)");
  await page.locator("text=Administrator access required").waitFor();
};

await session("Dataverse · the Administrators web role's members, from the template's fetchxml, are previewed as Administrators",
  { backend: "dataverse", admin: true, webRoleMembers: ["cruiz@syr.edu", "DFerrell@syr.edu"] }, async (h) => {
  const q = h.portal.fetchxml.at(-1);
  assert.match(q, /<entity name="contact">[\s\S]*name="powerpagecomponent_mspp_webrole_contact"[\s\S]*<condition attribute="name" operator="eq" value="Administrators" \/>/);
  assert.equal(await h.page.locator("#cm-root").getAttribute("data-admin-emails"), '["cruiz@syr.edu","DFerrell@syr.edu"]', "a JSON array");
  await asAdministrator(h);
});

await session("Dataverse · where fetchxml can read only the signed-in contact, the site setting lists the others",
  { backend: "dataverse", admin: true, settings: { "ComplianceMatrix/Administrators": "bwrounds@syr.edu,  DFerrell@syr.edu ; gmrauch@syr.edu" } }, async (h) => {
  assert.equal(await h.page.locator("#cm-root").getAttribute("data-admin-emails"), '["cruiz@syr.edu"]', "CM Self: only her own row");
  await asAdministrator(h);
});

await session("Dataverse · the administrators list is not sent to a non-administrator", { backend: "dataverse", admin: false, user: { email: "dferrell@syr.edu", name: "Dwight Ferrell" },
  webRoleMembers: ["cruiz@syr.edu", "gmrauch@syr.edu"], settings: { "ComplianceMatrix/Administrators": "bwrounds@syr.edu, gmrauch@syr.edu" } }, async ({ page, portal }) => {
  assert.equal(await page.locator("#cm-root").getAttribute("data-administrators"), "");
  assert.equal(await page.locator("#cm-root").getAttribute("data-admin-emails"), "");
  assert.equal(portal.fetchxml.length, 0, "the query is not run for a non-administrator");
  assert.doesNotMatch(await page.content(), /gmrauch/);
});

/* Add to my calendar when the invitation cannot be sent: the error says
   so, and the calendar file is downloaded instead */
await session("Dataverse · a calendar invite that cannot be sent falls back to the calendar file", { backend: "dataverse", admin: true,
  settings: { "ComplianceMatrix/Flow/Calendar": "http://127.0.0.1:59999/unreachable" }, expectConsole: /ERR_CONNECTION_REFUSED/ }, async ({ page, go, toast, btn }) => {
  await go("#/functions/" + G(201));
  await page.waitForSelector("h1:has-text('Clery Act')");
  const [dl] = await Promise.all([page.waitForEvent("download"), btn("Add to my calendar").click()]);
  assert.match(dl.suggestedFilename(), /\.ics$/);
  const chunks = []; for await (const c of await dl.createReadStream()) chunks.push(c);
  assert.match(Buffer.concat(chunks).toString("utf8"), /BEGIN:VCALENDAR[\s\S]*BEGIN:VEVENT/);
  await toast(/^The calendar invite could not be sent: The flow could not be reached at its HTTP URL\. Check that the flow is on and that the site setting holds its HTTP POST URL\. A calendar file was downloaded instead\.$/);
});

/* without the calendar flow set up, an administrator is told why a file was downloaded */
await session("Dataverse · without ComplianceMatrix/Flow/Calendar an administrator is told why a file downloaded", { backend: "dataverse", admin: true,
  settings: { "ComplianceMatrix/Flow/Calendar": "" } }, async ({ page, go, toast, btn }) => {
  await go("#/functions/" + G(201));
  await page.waitForSelector("h1:has-text('Clery Act')");
  const [dl] = await Promise.all([page.waitForEvent("download"), btn("Add to my calendar").click()]);
  assert.match(dl.suggestedFilename(), /\.ics$/);
  await toast(/^Downloaded a calendar file\. No Outlook invite was sent because the site setting ComplianceMatrix\/Flow\/Calendar is empty\.$/);
});

/* the admin audit: an administrator in the default User view, on functions
   they are not in the Accountability Structure for, sees and does what
   Admin view allows; View as specific user still previews that person */
await session("Dataverse · an administrator has full access in User view", { backend: "dataverse", admin: true }, async ({ page, portal, go, toast, btn, modal, view }) => {
  assert.equal(await page.locator(".util-role select").inputValue(), "User");
  await go("#/functions/" + G(202));
  await page.waitForSelector("h1:has-text('Form I-9')");
  assert.equal(await page.locator(".fd-tags .risk").count(), 1, "the risk rating on a function Camila does not own");
  assert.equal(await btn("Edit this record").count(), 1);
  assert.equal(await btn("Delete this function").count(), 1);

  // every gap, on any function, and close one on a function she does not own
  await go("#/gaps");
  await page.locator("h1", { hasText: "Gap Tracker" }).waitFor();
  assert.match(await page.locator(".ph").innerText(), /Every open compliance gap across the institution/);
  const total = portal.dv.su_compliancegaps.length;
  await btn(/^Closed \(/).click();
  const closedN = await page.locator(".gt-row").count();
  await btn(/^Open \(/).click();
  assert.equal(await page.locator(".gt-row").count() + closedN, total, "every gap in the matrix");
  await page.locator(".gt-row", { hasText: "I-9 Section 2" }).click();
  await modal().locator("textarea").fill("Closed by the compliance office.");
  await btn("Mark as closed", modal()).click();
  await toast(/Gap closed/);

  // Risk Dashboard, Reporting and Flagged Items open
  await go("#/risk");
  await page.locator("h1", { hasText: "Compliance Risk Dashboard" }).waitFor();
  await go("#/reporting");
  await page.locator("h1", { hasText: "Reporting" }).waitFor();
  await go("#/flags");
  await page.locator("h1", { hasText: "Flagged for Review" }).waitFor();
  assert.equal(await page.locator(".ftr a", { hasText: "Risk Dashboard" }).count(), 1, "the footer links to it");

  // View as specific user previews that person's scope
  await view("p:" + G(103));
  await go("#/functions/" + G(203));
  await page.waitForSelector("h1:has-text('HIPAA')");
  assert.equal(await page.locator(".fd-tags .risk").count(), 0, "not Dwight's function: no rating in the preview");
  await go("#/gaps");
  assert.match(await page.locator(".ph").innerText(), /functions you are in the Accountability Structure for/);
  await go("#/risk");
  await page.locator("text=Administrator access required").waitFor();
  await view("User");
});

/* an administrator marks complete a deadline on a function they are not an
   owner of, in the page's default User view */
await session("Dataverse · an administrator completes any function's deadline", { backend: "dataverse", admin: true }, async ({ page, portal, go, toast, btn, modal }) => {
  await go("#/functions/" + G(202));
  await page.waitForSelector("h1:has-text('Form I-9')");
  assert.equal(await page.locator(".util-role select").inputValue(), "User", "the default view");
  const mark = btn("Mark complete for this cycle");
  assert.equal(await mark.isDisabled(), false, "not greyed out on a function Camila does not own");
  assert.equal(await page.locator(".dlrow", { hasText: "I-9 internal audit sample" }).locator("button", { hasText: "Complete?" }).count(), 1);
  await mark.click();
  await modal().locator("textarea").fill("Checked by the compliance office.");
  await btn("Confirm", modal()).click();
  await toast(/Deadline marked complete/);
  const dl = portal.dv.su_compliancedeadlines.find(r => r.su_compliancedeadlineid === G(402));
  assert.equal(dl.su_completedreason, "Checked by the compliance office.");
  assert.equal(dl._su_completedby_value, G(101), "recorded as Camila, by the flow");
  const calls = portal.log.filter(x => x.flow === "action");
  const call = calls.at(-1);
  assert.deepEqual([call.http, call.contentType, call.cookie, call.token], [true, "application/json", false, false],
    "the page calls the flow's own HTTP URL, as application/json, with no cookie and no site token");
  assert.deepEqual(call.request, { actionId: call.request.actionId }, "the body is {actionId}");
  assert.match(String(call.request.actionId), /^[0-9a-f-]{36}$/);
  assert.ok(portal.log.some(x => x.preflight === "action" && /content-type/i.test(x.headers)), "the browser checked with the flow first (CORS preflight)");
});

/* a Support save whose create Dataverse refuses: the error is shown and
   every existing ownership row is still there (creates run before deletes) */
await session("Dataverse · an ownership save that fails part way loses no rows", { backend: "dataverse", admin: true, refuse: ["POST su_functionownerships"] }, async ({ page, portal, go, toast, btn, pick }) => {
  const rowsOf = () => portal.dv.su_functionownerships.filter(r => r._su_function_value === G(201)).map(r => r.su_functionownershipid).sort();
  const before = rowsOf();
  assert.equal(before.length, 2, "Camila and Dwight");
  await go("#/functions/" + G(201));
  await page.waitForSelector("h1:has-text('Clery Act')");
  const sup = page.locator(".rail-card.support");
  await sup.locator(".gc-edit").click();
  await sup.locator(".oadd").click();
  await pick(sup, "Andrea", "Andrea Whitaker");
  await btn("Save Support", sup).click();
  await toast(/^The people were not saved\. Step 1 of 3 \(adding [A-Za-z ]+ as [A-Za-z ]+\) failed: .*Refused for the test: POST su_functionownerships/);
  assert.deepEqual(rowsOf(), before, "no row deleted");
  assert.ok(!portal.log.some(x => x.api && x.api.startsWith("DELETE /_api/su_functionownerships")), "the delete step never ran");
  // the same in the edit form: remove one person and add another; the create fails first
  await sup.locator("button", { hasText: "Cancel" }).click();
  await btn("Edit this record").click();
  await page.locator(".own-row", { hasText: "Dwight Ferrell" }).locator("button", { hasText: "Remove" }).click();
  await page.locator("#fd-own-person").selectOption({ label: "Andrea Whitaker" });
  await btn("Add owner").click();
  await btn("Save changes", page.locator(".rail-acts")).click();
  await toast(/^The record was saved\. The people were not saved\. Step 1 of 3 \(adding [A-Za-z ]+ as [A-Za-z ]+\) failed/);
  assert.deepEqual(rowsOf(), before, "Dwight's row is still there");
});

/* a row the page cannot show (its person is inactive in the directory) is
   never deleted by a save; only the row the person removed is */
await session("Dataverse · a save deletes only what was removed, never rows the page cannot show", { backend: "dataverse", admin: true }, async ({ page, portal, go, toast, btn }) => {
  portal.dv.su_functionownerships.push({ su_functionownershipid: G(399), _su_function_value: G(201), _su_person_value: G(105), su_role: 100000031, su_subrole: 100000040 });
  await page.reload();
  await page.waitForSelector(".hm-band", { timeout: 20000 });
  await go("#/functions/" + G(201));
  await page.waitForSelector("h1:has-text('Clery Act')");
  assert.equal(await page.locator(".operson", { hasText: "Left Already" }).count(), 0, "the inactive person is not shown");
  await btn("Manage people").click();
  await page.locator(".orole.compliance .operson", { hasText: "Dwight Ferrell" }).locator(".orm").click();
  await btn("Save chain").click();
  await toast(/Ownership chain saved/);
  const ids = portal.dv.su_functionownerships.filter(r => r._su_function_value === G(201)).map(r => r.su_functionownershipid);
  assert.ok(ids.includes(G(302)) && ids.includes(G(399)), "Camila's row and the hidden row are kept");
  assert.ok(!ids.includes(G(303)), "Dwight's row, which was removed, is gone");
  assert.deepEqual(portal.log.filter(x => x.api && x.api.startsWith("DELETE /_api/su_functionownerships")).map(x => x.api),
    ["DELETE /_api/su_functionownerships(" + G(303) + ")"], "the only delete is the removal");
});

/* the site's basic form is missing a field: the page says which, and saves nothing */
await session("Dataverse · a mis-built action form is reported, and nothing is saved", { backend: "dataverse", admin: true, formWithout: "su_reason" }, async ({ page, portal, go, toast, btn }) => {
  await go("#/functions/" + G(202));
  await page.waitForSelector("h1:has-text('Form I-9')");
  await btn("Flag for review").click();
  await page.locator(".fd-panel textarea").fill("Check the 2026 amendment.");
  await btn("Submit flag").click();
  await toast(/action form has no field su_reason/);
  assert.equal(portal.dv.su_portalactions.length, 0, "no action row");
  assert.equal(portal.log.some(x => x.flow === "action"), false, "the flow is not called");
});

/* the site adds the form's fields with script after the page loads: the
   page waits for them, and the flag is saved */
await session("Dataverse · an action form whose fields appear after load still saves", { backend: "dataverse", admin: true, formWithout: "late" }, async ({ page, portal, go, toast, btn }) => {
  await go("#/functions/" + G(202));
  await page.waitForSelector("h1:has-text('Form I-9')");
  await btn("Flag for review").click();
  await page.locator(".fd-panel textarea").fill("Check the 2026 amendment.");
  await btn("Submit flag").click();
  await toast(/Flag submitted/);
  assert.equal(portal.dv.su_portalactions.length, 1, "one action row");
  assert.equal(portal.log.some(x => x.flow === "action"), true, "the flow is called");
});

/* after submit: an ID in braces is read; a redirect without the ID, or a
   refusal that stays on the form, says what to set */
for (const [done, want] of [
  ["braces", /Flag submitted/],
  ["noid", /The action was saved, but the form did not pass back its ID.*Append Record ID To Query String to Yes/],
  ["stay", /The action form did not save: "Permission denied for the Compliance Function\."/]]) {
  await session("Dataverse · after the action form submits: " + done, { backend: "dataverse", admin: true, formDone: done }, async ({ page, portal, go, toast, btn }) => {
    await go("#/functions/" + G(202));
    await page.waitForSelector("h1:has-text('Form I-9')");
    await btn("Flag for review").click();
    await page.locator(".fd-panel textarea").fill("Check the 2026 amendment.");
    await btn("Submit flag").click();
    await toast(want);
    assert.equal(portal.log.some(x => x.flow === "action"), done === "braces", "the flow is called only with an ID");
  });
}

/* the Action column is not on the site's form (for example, it is in the
   form header), or the page shows a permissions notice instead of the form:
   the message says which, and nothing is saved */
for (const [without, want] of [
  ["su_name", /action form has no field su_name\. Its fields are: su_action, su_reason\. Add su_name to a section in the body/],
  ["signin", /The CM Action page sent you to sign in, although you are signed in on this page\./],
  ["form", /shows no form to fill in \(page "CM Action"\)\. It says: "You don't have the appropriate permissions\."/]]) {
  await session("Dataverse · an action form without " + without + " says why", { backend: "dataverse", admin: true, formWithout: without, expectConsole: without === "signin" ? /status of 404/ : null }, async ({ page, portal, go, toast, btn }) => {
    await go("#/functions/" + G(202));
    await page.waitForSelector("h1:has-text('Form I-9')");
    await btn("Flag for review").click();
    await page.locator(".fd-panel textarea").fill("Check the 2026 amendment.");
    await btn("Submit flag").click();
    await toast(want);
    assert.equal(portal.dv.su_portalactions.length, 0, "no action row");
  });
}

/* a table whose Web API is off: the page names the two site settings it needs */
{
  const portal = await startPortal({ backend: "dataverse", admin: true, webApiOff: ["su_riskarea"] });
  const page = await browser.newPage({ viewport: { width: 1366, height: 900 } });
  try {
    await page.goto(portal.url);
    await page.locator("h2", { hasText: "The matrix could not be loaded" }).waitFor({ timeout: 20000 });
    const text = await page.locator(".cm-panel").first().innerText();
    assert.match(text, /Resource not found for the segment 'su_riskareas'/);
    assert.match(text, /Webapi\/su_riskarea\/enabled = true and Webapi\/su_riskarea\/fields = su_riskareaid,su_name,su_colorhex,su_sortorder,/);
    assert.doesNotMatch(text, /EntitySets/, "no rename hint without an override");
    results.push("PASS  Dataverse · a table without the Web API names its site settings"); passed++;
  } catch (e) {
    results.push("FAIL  Dataverse · a table without the Web API names its site settings\n      " + String(e.message).split("\n")[0]);
  } finally { await page.close(); await portal.close(); }
}

/* ======================= phone width: no sideways scroll ======================= */
await session("Phone width · every screen fits, the drawer and profile open", { backend: "sharepoint", admin: true }, async ({ page, go, view }) => {
  await page.setViewportSize({ width: 390, height: 800 });
  await view("Admin");
  for (const h of ["#/", "#/definitions", "#/functions", "#/functions/201", "#/deadlines", "#/directory", "#/executives", "#/gaps", "#/risk", "#/reporting", "#/flags"]) {
    await go(h);
    assert.equal(await page.evaluate(() => document.documentElement.scrollWidth), 390, "no sideways scroll on " + h);
  }
  await page.locator(".hamb").click();
  await page.locator(".drawer .di", { hasText: "Deadlines" }).click();
  await page.locator("h1", { hasText: "Deadlines" }).waitFor();
  await go("#/directory");
  await page.locator(".dir-card", { hasText: "Andrea Whitaker" }).click();
  await page.locator(".cm-modal .dir-rail-hd h2", { hasText: "Andrea Whitaker" }).waitFor();
});

/* ======================= the site header and footer, on every other page ======================= */
async function sitePage(name, opts, body) {
  const portal = await startPortal(opts);
  const page = await browser.newPage({ viewport: { width: 1366, height: 900 } });
  await page.clock.setFixedTime(new Date(NOW));
  const problems = [];
  page.on("pageerror", e => problems.push("pageerror: " + e.message));
  page.on("console", m => { if (m.type() === "error") problems.push("console: " + m.text()); });
  try {
    await body({ page, portal });
    /* a session can name the failed loads it causes on purpose */
    assert.deepEqual(problems.filter(p => !(opts.expectStatus && p.includes("status of " + opts.expectStatus))), [], "no page errors");
    results.push("PASS  " + name); passed++;
  } catch (e) {
    await page.screenshot({ path: "/tmp/cm-e2e-failure.png", fullPage: true }).catch(() => { });
    results.push("FAIL  " + name + "\n      " + String(e.message).split("\n").slice(0, 6).join("\n      ") + (problems.length ? "\n      page: " + problems.join(" | ") : ""));
  } finally { await page.close(); await portal.close(); }
}

await sitePage("Site header · web links, active page, menus, search into the matrix", { backend: "sharepoint", admin: false, user: { email: "dferrell@syr.edu", name: "Dwight Ferrell" } }, async ({ page, portal }) => {
  await page.goto(portal.base + "/policies/annual/");
  await page.waitForSelector("#cmh[data-ready]");
  // the web link set drives the nav; Home and the matrix are not repeated
  assert.deepEqual(await page.locator(".cmh-nav > .cmh-item > .cmh-top").allInnerTexts(), ["Home", "Compliance Matrix", "Policies and Training", "Resources", "Contact"]);
  assert.equal(await page.locator(".cmh-top.is-here").innerText(), "Policies and Training", "the section of the current page");
  // the signed-in user, with initials
  assert.equal(await page.locator(".cmh-me i").innerText(), "DF");
  // child links and child pages become dropdowns
  await page.locator(".cmh-top", { hasText: "Policies and Training" }).click();
  assert.deepEqual(await page.locator("#cmh-p-3 .cmh-link b").allInnerTexts(), ["Policies and Training", "Annual training", "Conflict of interest"]);
  assert.equal(await page.locator("#cmh-p-3 .cmh-link.is-here b").innerText(), "Annual training");
  await page.mouse.click(40, 600);
  assert.equal(await page.locator("#cmh-p-3").isHidden(), true, "outside click closes");
  await page.locator(".cmh-top", { hasText: "Resources" }).click();
  assert.equal(await page.locator("#cmh-p-4 .cmh-link", { hasText: "Forms" }).locator("span").innerText(), "Every form the office uses");
  await page.keyboard.press("Escape");
  assert.equal(await page.locator("#cmh-p-4").isHidden(), true, "Escape closes");
  // the matrix menu hides the administrator screens from a non-administrator
  await page.locator(".cmh-top", { hasText: "Compliance Matrix" }).click();
  assert.deepEqual(await page.locator("#cmh-p-matrix .cmh-link b").allInnerTexts(), ["Compliance Functions", "Deadlines", "Directory", "Executive Team", "Gap Tracker", "Definitions"]);
  assert.equal(await page.locator("#cmh-p-matrix .cmh-link", { hasText: "Deadlines" }).getAttribute("href"), "/matrix/#/deadlines");
  await page.keyboard.press("Escape");
  // search lands on a filtered Compliance Functions
  await page.keyboard.press("Control+k");
  await page.locator("#cmh-find-q").fill("I-9");
  assert.match(await page.locator("#cmh-find-list li.is-on").innerText(), /Search the Compliance Matrix for .I-9./);
  await page.keyboard.press("Enter");
  await page.waitForSelector(".mx-chips .count");
  assert.equal((await page.locator(".mx-chips .count").textContent()).trim(), "1 of 3 functions");
  assert.equal(await page.locator(".mx-bar .srch input").inputValue(), "I-9");
  // and the matrix links back out to the site
  assert.equal(await page.locator(".util-in a", { hasText: "Portal Home" }).getAttribute("href"), "/");
  assert.deepEqual(await page.locator(".ftr .cols > div", { has: page.locator(".fh", { hasText: "This site" }) }).locator("a").allTextContents(), ["Home", "Policies and Training", "Resources", "Contact"]);
  await page.keyboard.press("Control+k");
  await page.locator(".pal input").fill("contact");
  assert.ok((await page.locator(".pal-i b").allInnerTexts()).includes("Contact"), "site pages are in the quick jump");
});

await sitePage("Site header · administrator links, signed-out Sign in, home active", { backend: "sharepoint", admin: true }, async ({ page, portal }) => {
  await page.goto(portal.base + "/");
  await page.waitForSelector("#cmh[data-ready]");
  assert.equal(await page.locator(".cmh-top.is-here").innerText(), "Home");
  await page.locator(".cmh-top", { hasText: "Compliance Matrix" }).click();
  assert.equal(await page.locator("#cmh-p-matrix .cmh-link", { hasText: "Flagged Items" }).count(), 1, "administrators see the admin screens");
  await page.keyboard.press("Escape");
  // narrow window: the menu button opens the nav
  await page.setViewportSize({ width: 390, height: 800 });
  await page.locator("#cmh-hamb").click();
  assert.equal(await page.locator("#cmh-nav").isVisible(), true);
  assert.equal(await page.evaluate(() => document.documentElement.scrollWidth), 390, "no sideways scroll");
});

/* signed out, the matrix page is the branded sign-in card: one button, which
   waits for the anti-forgery token and posts the provider and the page's own
   address, hash included, to the built-in external sign-in */
await sitePage("Sign-in card · signed out, one button to Microsoft, back to the same function", { backend: "sharepoint", admin: false, user: null }, async ({ page, portal }) => {
  await page.goto(portal.url + "#/functions/201");
  await page.locator(".cmsi-card").waitFor();
  assert.equal(await page.locator("#cm-root").count(), 0, "no matrix for a signed-out visitor");
  assert.equal(await page.locator(".cmh, header, nav, footer").count(), 0, "no header, footer or navigation");
  assert.equal(await page.locator(".cmsi-eyebrow").innerText().then(t => t.toLowerCase()), "office of compliance");
  assert.equal(await page.locator(".cmsi h1").innerText(), "Syracuse University Compliance Matrix");
  assert.equal(await page.locator(".cmsi-lede").innerText(), "Sign in with your Syracuse University NetID to see the compliance functions, deadlines, and gaps you are responsible for.");
  assert.equal(await page.locator(".cmsi-help").innerText(), "Need access or having trouble signing in? Contact the Office of Compliance at finance.syr.edu/office-of-compliance");
  assert.equal(await page.locator(".cmsi-help a").getAttribute("href"), "https://finance.syr.edu/office-of-compliance/");
  assert.equal(await page.locator("button").count(), 1, "one button");
  const go = page.locator("#cmsi-go");
  assert.equal(await go.innerText(), "Sign in with your SU NetID");
  await page.waitForFunction(() => !document.getElementById("cmsi-go").disabled);
  assert.equal(await page.locator("#cmsi-error").isVisible(), false);
  assert.equal(await page.evaluate(() => getComputedStyle(document.querySelector(".cmsi")).backgroundColor), "rgb(0, 14, 84)", "SU navy");
  assert.match(await page.evaluate(() => getComputedStyle(document.querySelector(".cmsi h1")).fontFamily), /^ShermanSans/);
  await Promise.all([page.waitForURL(/\/Account\/Login\/ExternalLogin/), go.click()]);
  const s = portal.log.find(x => x.signIn).signIn;
  assert.deepEqual([s.provider, s.ReturnUrl, s.queryReturnUrl, s.tokenOk], ["https://login.windows.net/4278a402-1a9e-4eb9-8414-ffb55a5fcf1e/", "/matrix/#/functions/201", "/matrix/#/functions/201", true]);
});

await sitePage("Sign-in card · a failed token fetch says so and keeps the button off", { backend: "sharepoint", admin: false, user: null, tokenFail: true, expectStatus: 500 }, async ({ page, portal }) => {
  await page.goto(portal.url);
  await page.locator("#cmsi-error").waitFor({ state: "visible" });
  assert.equal(await page.locator("#cmsi-error").innerText(), "Sign-in could not start. Refresh the page and try again.");
  assert.equal(await page.locator("#cmsi-go").isDisabled(), true);
});

/* a phone: the card fits, with no sideways scroll */
await sitePage("Sign-in card · phone width", { backend: "sharepoint", admin: false, user: null }, async ({ page, portal }) => {
  await page.setViewportSize({ width: 360, height: 740 });
  await page.goto(portal.url);
  await page.locator(".cmsi-card").waitFor();
  assert.equal(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth), true);
  const box = await page.locator(".cmsi-card").boundingBox();
  assert.ok(box.x >= 15 && box.x + box.width <= 345, "16px side gutter, got " + JSON.stringify(box));
});

await sitePage("Site header · signed out", { backend: "sharepoint", admin: false, user: null }, async ({ page, portal }) => {
  await page.goto(portal.base + "/contact/");
  await page.waitForSelector("#cmh[data-ready]");
  assert.equal(await page.locator(".cmh-me").count(), 0);
  assert.equal(await page.locator(".cmh-util a", { hasText: "Sign in" }).getAttribute("href"), "/SignIn?returnUrl=%2Fcontact%2F");
  assert.equal(await page.locator(".cmh-top.is-here").innerText(), "Contact");
});

await browser.close();
console.log(results.join("\n"));
console.log(`\n${passed} of ${results.length} end-to-end sessions passed.`);
process.exit(passed === results.length ? 0 : 1);
