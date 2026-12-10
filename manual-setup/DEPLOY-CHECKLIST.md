# Deploy checklist: the remaining pages of the preview site

For the **Compliance Matrix Preview** site only. Nothing here touches the
live site (Syracuse Compliance Matrix), any flow, any table or any record.

Create the pages in this order. Each section gives the page's name,
parent, menu placement, exact Partial URL, permissions, any Redirect,
which file goes where, and what to check. There is no No Access page:
the site's default Access Denied page and its Access Denied site marker
stay as they are.

**For each page, the same three steps:**

1. Design Studio (preview site) > Pages > **+ Page**, with the name and
   parent below. Straight away open **Page settings** and set **Partial
   URL**. If the address is still wrong, also set the Partial URL on the
   page's English localized content in Power Pages Management (Web Pages >
   the page > Localized Content).
2. Page settings > **Permissions**, as below.
3. The page > **Edit code** (VS Code for the Web). Replace each file's
   content, then save each (Ctrl S):
   - `<page>.en-US.webpage.copy.html` with `pages/<folder>/page-copy.html`
   - `<page>.en-US.customjs.js` with `pages/<folder>/custom.js`
   - `<page>.en-US.customcss.css` with `pages/<folder>/custom.css`

   Then clear the cache (`/_services/about` > Clear cache) and open the
   page on the preview site in a second window.

**Web files and the header, before the pages.** `cm-ui.js` drops the
unused `/no-access/` address from its page list and names the Reports
page (`/risk/reports/`). Replace the web file `cm-ui.js` (under Home) with
`web-files/cm-ui.js`, and the Header web template's Source with
`web-templates/header.liquid` (it gives `/risk/reports/` its menu icon and
description). Raise `ComplianceMatrix/AssetVersion` by one, and clear the
cache. The other web files and the Footer stay as they are. **No new site settings**,
no new table permissions: the pages read the tables the shared files
already read.

Sign in as an administrator for the checks unless a check says otherwise.
For the "not an administrator" checks, use a second account that is not
in the Administrators web role, or a private window signed in as one.

---

## 1. Directory

| | |
|---|---|
| Page name | **Directory** |
| Parent | **Browse** |
| Menu | Main navigation, under Browse (after Deadlines) |
| Partial URL | `directory` (address `/browse/directory/`) |
| Permissions | Inherit from Browse (Authenticated Users, Administrators) |
| Files | `pages/directory/` |
| Redirect | none |

**Checks:**

1. The heading "Compliance Directory", the people as a table with the
   first person's profile on the right, "n people" and "End of list".
2. Keywords, Unit, Role in chain and Sort by change the list and the
   count; the card view button shows cards. The address follows (for
   example `/browse/directory/?role=Executive+Owner&view=grid`).
3. Select a person, open a function from their Ownership portfolio, then
   Back: the same filters and the same person come back.
4. Viewing as Admin view: **Add person**, and Edit, Reassign and Remove
   on the profile. Edit > change a title > Save changes: "This is the
   preview site, so this change was not saved."
5. Narrow the window to 1080px or less: cards, and a person opens in a
   dialog.

---

## 2. Executive Team

| | |
|---|---|
| Page name | **Executive Team** |
| Parent | Home |
| Menu | Main navigation, top level. Once Risk and Reporting exists (section 4), drag Executive Team after it, as live's menu |
| Partial URL | `executive-team` (address `/executive-team/`) |
| Permissions | Restricted to **Authenticated Users** and **Administrators** |
| Files | `pages/executive-team/` |
| Redirect | none |

**Checks:**

1. "n executive owners" and a card for each, sorted by last name.
2. Sort by portfolio size: the order changes and the address ends
   `?sort=port`. Reload: still sorted by portfolio size.
3. A card opens the dialog: Assigned functions, Risk areas, Due in 90
   days, and the All functions and Due 90d tabs. "n upcoming" opens it on
   Due 90d.
4. A function in the dialog opens Function Detail; Back returns to the
   same sort.

---

## 3. Definitions

| | |
|---|---|
| Page name | **Definitions** |
| Parent | Home |
| Menu | **Other pages** (the header links it in the utility bar) |
| Partial URL | `definitions` (address `/definitions/`) |
| Permissions | Restricted to **Authenticated Users** and **Administrators** |
| Files | `pages/definitions/` |
| Redirect | none |

**Checks:**

1. The terms in four sections (Structure, People and ownership, The
   record, Risk, gaps and flags), and the High, Moderate, Low scale under
   Compliance Risk Rating.
2. The four figures appear under the heading once the data loads.
   "Risk areas" opens Compliance Functions with the Risk Areas lens.
3. On this page: selecting "The record" scrolls to it and highlights it;
   scrolling moves the highlight.
4. The header's Definitions link opens this page.

---

## 4. Risk and Reporting (menu heading), then 5. Gap Tracker, then its Redirect

### 4. Risk and Reporting

| | |
|---|---|
| Page name | **Risk and Reporting** |
| Parent | Home |
| Menu | Main navigation, top level (after Browse) |
| Partial URL | `risk` (address `/risk/`) |
| Permissions | Restricted to **Authenticated Users** and **Administrators** |
| Files | none: leave its content empty, as Browse |
| Redirect | to Gap Tracker, below, once Gap Tracker exists |

### 5. Gap Tracker

| | |
|---|---|
| Page name | **Gap Tracker** |
| Parent | **Risk and Reporting** |
| Menu | Main navigation, under Risk and Reporting (first) |
| Partial URL | `gaps` (address `/risk/gaps/`) |
| Permissions | Inherit from Risk and Reporting |
| Files | `pages/gap-tracker/` |

**Redirect** (Power Pages Management, website picker: **Compliance
Matrix Preview**) > Redirects > **+ New**:

| Field | Value |
|---|---|
| Name | `CM Preview Risk and Reporting to Gap Tracker` |
| Website | Compliance Matrix Preview |
| Inbound URL | `/risk/` |
| Status Code | 302 (Temporary Redirect) |
| URL | leave empty |
| Web Page | Gap Tracker |
| Site Marker | leave empty |

Save, clear the cache, then open `/risk/` and `/risk` (without the
slash). If one of them still shows the empty page, add a second Redirect
with that form as its Inbound URL, as for Browse.

**Checks:**

1. `/risk/` opens the Gap Tracker.
2. Viewing as Admin view: the subtitle "Every open compliance gap across
   the institution...", the four figures, Open gaps by risk area, and
   "n flagged for review" at the top right (it opens Flagged for Review
   once section 8 is done).
3. Closed, and the risk level list, change the cards; the address
   follows (`?tab=closed&level=High`). Reload: the same view.
4. A gap opens its dialog. Type a closure note > Mark as closed: "This
   is the preview site, so this change was not saved." On the Closed tab,
   Reopen gap with a reason: the same message.
5. As someone who is not an administrator: the subtitle "The compliance
   gaps on the functions you are in the Accountability Structure for.",
   and only their gaps.

---

## 6. Risk Dashboard

| | |
|---|---|
| Page name | **Risk Dashboard** |
| Parent | **Risk and Reporting** |
| Menu | Main navigation, under Risk and Reporting (second) |
| Partial URL | `dashboard` (address `/risk/dashboard/`) |
| Permissions | **Restricted to Administrators only** (turn off inheriting, then select only Administrators) |
| Files | `pages/risk-dashboard/` |
| Redirect | none. Leave the Access Denied site marker as it is: it sends everyone else to the site's default Access Denied page |

**Checks:**

1. The heading "Compliance Risk Dashboard", High risk, Moderate risk,
   Low risk and Unrated with their percentages, the heat map, High risk
   by risk area, and a number beside each risk exposure signal.
2. A heat map cell opens the list of its functions; a function opens
   Function Detail.
3. View as a person who is not an administrator: the page shows
   "Administrator access required" and the backbar reads "Risk and
   Reporting / No access". Switch to Admin view: the dashboard comes back.
4. As someone who is not an administrator: Risk Dashboard is not in the
   menu, and opening `/risk/dashboard/` lands on the site's default
   Access Denied page (Power Pages' own wording), with `?ReturnUrl=` in
   the address.

---

## 7. Reports

| | |
|---|---|
| Page name | **Reports** |
| Parent | **Risk and Reporting** |
| Menu | Main navigation, under Risk and Reporting (third) |
| Partial URL | `reports` (address `/risk/reports/`) |
| Permissions | **Restricted to Administrators only** |
| Files | `pages/reports/` |
| Site settings | none new. It reads `ComplianceMatrix/PowerBIUrl` and `ComplianceMatrix/PowerBIEmbedUrl` if you set them later; until then Open in Power BI goes to `https://app.powerbi.com` and the frame shows how to set the embed link. |

**If you already created this page as Reporting:** in Design Studio,
rename it **Reports**, and in Page settings set Partial URL to `reports`
(and on its English localized content too, if the address stays
`/risk/reporting/`). Check that the menu under Risk and Reporting now
says Reports; if it still says Reporting, rename that link in Design
Studio > Pages > Main navigation. Then paste the three files from
`pages/reports/` again: the page copy's heading and backbar, and the
script's page name, changed.

**Checks:**

1. The heading and the backbar say Reports, and the address is
   `/risk/reports/`. `/#/reporting` opens this page.
2. Embedded report, Datasets and connection, and Exports switch; the
   address follows (`?tab=data`, `?tab=export`).
3. Datasets and connection: a Rows figure beside each table.
4. Exports: each Download saves a file (compliance-matrix.csv,
   compliance-deadlines.ics, compliance-gaps.csv,
   compliance-ownership.csv).
5. As someone who is not an administrator: `/risk/reports/` lands on
   the default Access Denied page.

---

## 8. Flagged for Review

| | |
|---|---|
| Page name | **Flagged Items** (this is the menu label; live's menu says "Flagged Items", and the page's heading says "Flagged for Review", as live). See the decision at the top of the reply. |
| Parent | **Risk and Reporting** |
| Menu | Main navigation, under Risk and Reporting (fourth) |
| Partial URL | `flags` (address `/risk/flags/`) |
| Permissions | **Restricted to Administrators only** |
| Files | `pages/flagged-for-review/` |
| Redirect | none |

**Checks:**

1. Functions flagged, Open flags, Past 5 business days; the flagged
   functions, oldest first, and the first one's flags on the right.
2. Another function in the list shows its flags.
3. Resolve: "This is the preview site, so this change was not saved."
   The flag stays.
4. The Gap Tracker's "n flagged for review" opens this page.
5. As someone who is not an administrator: `/risk/flags/` lands on
   the default Access Denied page.

---

## 9. Printable summary (a new feature)

| | |
|---|---|
| Page name | **Printable summary** |
| Parent | Home |
| Menu | **Other pages** (no menu link: the summaries open from buttons on other pages) |
| Partial URL | `print` (address `/print/`) |
| Permissions | Restricted to **Authenticated Users** and **Administrators** |
| Files | `pages/print/` |
| Redirect | none |

**Before the page:** replace the web files `cm-ui.js` (under Home) and
`cm-matrix.css` (under CM Assets) with the ones in `web-files/`, and the
custom JavaScript of Function Detail, Directory, Home, Compliance
Functions and the Risk Dashboard with their `custom.js`, and Compliance
Functions' custom CSS with its `custom.css`. Raise
`ComplianceMatrix/AssetVersion` by one and clear the cache.

**Checks:**

1. Function Detail > Take action > **Print summary** opens
   `/print/?fn=<ID>`: the Syracuse University heading, "Function summary",
   "Printed <date> by <your name>", then the record, and the footer.
2. **Print or save as PDF** opens the browser's print dialog. In the
   preview: no header, menus, footer or buttons; the footer and "Page n of
   m" at the foot of each page (Chrome and Edge). Save as PDF works.
3. Directory > a person > **Print functions**, and Home > Assigned to you
   > **Print my functions**: the figures match Home's for that person;
   **Include each function's details** adds each function, each on a new
   page.
4. Compliance Functions with a risk area picked > **Print this risk
   area**, and Risk Dashboard > a heat map row's total > **Print this risk
   area**: the risk area by domain, with its rating counts.
5. As someone who is not an administrator (or with View as someone who is
   not): a function they are not on shows no rating, as on Function
   Detail; a risk area shows no rating counts.
6. `/print/?fn=nonsense` says "That function is not in the matrix".
7. Ctrl P on any other Matrix page prints without the header, menus and
   footer.

## 10. Getting started (a new feature)

| | |
|---|---|
| Page name | **Getting started** |
| Parent | Home |
| Menu | **Other pages** (no menu link: Home and the footer link to it) |
| Partial URL | `getting-started` (address `/getting-started/`) |
| Permissions | Restricted to **Authenticated Users** and **Administrators** |
| Files | `pages/getting-started/` |
| Redirect | none |

**Before the page:** replace the web file `cm-ui.js` (under Home) with
the one in `web-files/` (it adds the page to quick search), Home's custom
JavaScript with `pages/home/custom.js`, and the built-in **Footer** web
template's Source with `web-templates/footer.liquid`. Raise
`ComplianceMatrix/AssetVersion` by one and clear the cache.

**Checks:**

1. `/getting-started/` shows the heading, On this page and eight
   sections; each On this page link jumps to its section.
2. The links in the page open their pages; Compliance Home Page and
   Report a Concern open the same addresses as the footer's.
3. Home shows five Start here cards ("Five ways into the matrix"); the
   Getting started card and **Open Getting started** open the page.
4. The footer's This site column lists Getting started.
5. Ctrl K, then "getting": Getting started is in the list.

---

## 11. Compliance Functions and Function Detail load time

Both pages exist already; this replaces three of their files. No new
page, site setting, table permission or web file, and no AssetVersion
change (no web file changed).

| Page | File | Replace with |
|---|---|---|
| Compliance Functions | `.webpage.copy.html` | `pages/functions/page-copy.html` |
| Compliance Functions | `customjs.js` | `pages/functions/custom.js` |
| Function Detail | `.webpage.copy.html` | `pages/function-detail/page-copy.html` |

Compliance Functions' `customcss.css` and Function Detail's script and CSS
stay as they are.

**Measure before and after**, the same way each time:

1. Before replacing anything: open the page, F12 > Network, tick
   **Disable cache**, reload three times. Click the page's own request
   (the first row, `functions/` or `function/?id=...`) > **Timing**, and
   note **Waiting for server response** from the middle reload. Do this
   for Compliance Functions, one Function Detail record (note its address)
   and Directory (the control: it does not change).
2. Replace the files, save, and clear the cache (`/_services/about` >
   Clear cache).
3. Open each page once (the first load after a cache clear is slower), then
   repeat step 1 on the same three pages.

**Checks:**

1. Compliance Functions: the title, search box and rail with its counts
   show at once; the table area shows "Loading the Compliance Matrix",
   then the first 15 rows.
2. The rail's counts match the ones before the change (All risk areas,
   each risk area, each rating, each governing body).
3. Search, a risk area and a domain, a rating, the governing body,
   "Has an open gap", "Flagged for review", the lenses, Next and Previous
   page, "Assigned to" from Home's first figure, and View as work as
   before.
4. Each row shows the same name, gaps, Flagged, risk area / domain,
   statute / citation, first Compliance Owner with "+n", unit, avatar or
   photo and rating as before.
5. A filtered address (for example `?risk=High`) opens filtered.
6. Function Detail: Previous and Next record, and "Related in <risk
   area>" with its "All n in <risk area>" link, are the same as before.
7. F12 > Console on both pages: no red errors.

If the rail's counts before the rows load show 0 while the rows show
functions, the site handed back the counts in a shape the page does not
read; the rows and the counts after the data loads are still right. Send
the page source's rail section (View page source, search for
`All risk areas`).

---

## 12. Site speed, batch 2: Function Detail, the data load, the tab icon

**Before you replace anything, measure** (keep the numbers):

1. Function Detail, one record (note its address): F12 > Network, tick
   **Disable cache**, reload three times. From the middle reload note:
   the page's own request (`function/?id=...`) > Timing > **Waiting for
   server response**; DOMContentLoaded (the blue figure at the bottom of
   the panel); and for `su_compliancefunctions`, `su_functionownerships`
   and `su_functionlinks`: Size, and Timing > **Queueing**, **Stalled**
   and **Waiting for server response** (screenshot the Timing tab of
   each).
2. Home: the same three figures, plus Timing for two of the eight faster
   `_api` reads.
3. Untick **Disable cache**, then open `/cm-core.js?v=<AssetVersion>` in
   the Network list (from any Matrix page) > Headers > Response Headers:
   note **Cache-Control**, **Content-Encoding**, **ETag** or
   **Last-Modified**. Reload the page normally (F5, not Ctrl F5): note
   what the **Size** column says for `cm-core.js`, `cm-ui.js`,
   `cm-vendor.js` and `cm-matrix.css` ("disk cache", "memory cache", or
   a size in kB).
4. Home's server time: Power Pages Management > Web Pages > Home > note
   its **Page Template**, then do the same for Getting started. Send both
   names with the Home and `/getting-started/` server times.

**Replace, in this order:**

| What | Where | Replace with |
|---|---|---|
| Web file `cm-core.js` | Power Pages Management > Web Files | `web-files/cm-core.js` |
| **New** web file `cm-favicon.png` | Web Files > New: Website Compliance Matrix Preview, Parent Page **CM Assets**, Partial URL `cm-favicon.png`, Published | `web-files/cm-favicon.png` |
| Web template **Header** | Web Templates > Header > Source | `web-templates/header.liquid` |
| Function Detail | Edit code > `.webpage.copy.html` | `pages/function-detail/page-copy.html` |
| Function Detail | Edit code > `customjs.js` | `pages/function-detail/custom.js` |
| Printable summary | Edit code > `customjs.js` | `pages/print/custom.js` |
| Reports | Edit code > `customjs.js` | `pages/reports/custom.js` |

Then raise `ComplianceMatrix/AssetVersion` by one and clear the cache
(`/_services/about` > Clear cache). Open each page once before measuring
again (the first load after a cache clear is slower).

No new page, site setting, table permission or flow change.

**After: measure steps 1 to 3 again**, the same way. What to expect:

- Function Detail: lower server time (it makes one query, no joins). The
  record's text shows at once; the owners, gaps and rail fill in when the
  data arrives.
- `su_compliancefunctions`: a smaller Size (no descriptions, reporting
  requirements or deadline narratives).
- On a page opened in a new tab: the ten `_api` reads start earlier in the
  waterfall (before `cm-core.js` finishes), and each appears once. On the
  next page in the same tab, within `ComplianceMatrix/CacheMinutes`, no
  `_api` reads at all.
- No `favicon.ico` 404; the tab shows the Block S.

**Checks:**

1. Function Detail, as an administrator: the breadcrumb, header, statute,
   obligation, reporting requirement and deadline narrative show at once;
   "Loading the Compliance Matrix" shows briefly where the accountability
   structure goes, then the structure, gap history, Legal questions,
   Support and Related appear as before.
2. Previous and Next record, the open gap and flag badges, the flag note,
   Additional links, Guidance and SU Resource links, Open gaps and Under
   review in the rail: the same as before the change.
3. Edit this record (unavailable for a moment while the text loads): the
   description, reporting requirement and deadline narrative are filled
   in. Cancel.
4. Signed in as someone who is not an administrator: the same page; F12 >
   Network shows no `su_compliancefunctions(...)` request.
5. Print summary on a function: the description is on the sheet.
   Reports > Exports > Full matrix: the file has the Description,
   Reporting Requirement and Deadline columns filled in.
6. F12 > Console on Function Detail, Home and Reports: no red errors.

**About the cache headers:** Power Pages sets Cache-Control on its own;
it cannot be changed with a site setting. Microsoft documents that
static files anonymous users can open are sent as `public` with a
max-age of about one hour. Our scripts' `?v=` (AssetVersion) means a new
upload is picked up at once despite that. If step 3 shows `private`,
`no-cache` or no max-age, send the headers: it would mean the browser
asks the server each time, and the next step would be to check the web
files' access (they need to be open to anonymous users to be cached).

---

## 13. Header: no early data reads on the action form's pages

The header's early data reads now skip `/cm-action/` and
`/cm-action-done/`. On live, those pages load in a hidden frame each time
an action is saved, and would otherwise start the ten data reads again.
The preview has no action form, so this changes nothing visible here.

**Before:** in Web Templates > Header (website Compliance Matrix Preview),
search the Source for `cm_early`. It should not be there (your Header is
as sent in batch 12). If it is, or the Source differs from batch 12 in
another way, stop and send it.

**Replace:**

| What | Where | Replace with |
|---|---|---|
| Web template **Header** | Web Templates > Header > Source | `web-templates/header.liquid` |

Clear the cache (`/_services/about` > Clear cache). No web file changed,
so AssetVersion stays as it is. No new page, site setting, table
permission or flow change.

**Checks** (open each address in a **new tab**, so the tab has no copy of
the data yet; F12 > Console):

1. `/browse/functions/`: type `window.cmEarly` and press Enter. It shows
   an object (the reads started early), and Network shows each `_api`
   read once, as before.
2. `/cm-actions/` (an address with no page): `window.cmEarly` shows an
   object. This tells you the Page Not Found page renders the header for
   the address you typed.
3. `/cm-action/` and then `/cm-action-done/` (also no page on the
   preview): `window.cmEarly` shows `undefined`, and Network shows no
   `_api` reads.

If check 2 also shows `undefined`, the preview cannot test the change
(its Page Not Found page does not see the address); it is then checked on
live, in LIVE-DEPLOY-CHECKLIST step S6.

---

## After the last page

- Menu order under Risk and Reporting: Gap Tracker, Risk Dashboard,
  Reports, Flagged Items. Top level: Browse, Risk and Reporting,
  Executive Team (Home is drawn by the header).
- Home's links: "Open gaps" opens the Gap Tracker, the Risk Dashboard
  card opens the dashboard, "Open the directory" opens Directory.
- Old links: `/#/directory`, `/#/executives`, `/#/gaps`, `/#/risk`,
  `/#/reporting`, `/#/flags` and `/#/definitions` open the new pages.
- F12 > Console on each page: no red errors.
