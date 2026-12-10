# Compliance Matrix: plan for launching the new pages on the live site (Option A)

**Status:** draft for review with the CFO's office. Writing this plan
changes nothing on either site. Ben carries out each step by hand, from
`LIVE-DEPLOY-CHECKLIST.md`; nothing is changed on the live site by any
automated tool.

**Decision made:** Option A. The new pages are rebuilt on the live site.
The preview site stays as the permanent testing ground: read-only,
private, with its banner on. There is no address swap, no site rename and
no change to the sign-in (Microsoft Entra) settings, so IT has nothing to
do.

**Sites**

| | Name | Address | Role after launch |
|---|---|---|---|
| Live | Syracuse Compliance Matrix | syracuse-compliance-matrix.powerappsportals.com | the site people use |
| Preview | Compliance Matrix Preview | the preview site's own address | testing ground: changes are tried here first |

Both sites are in the same Power Platform environment, run on the
Dataverse backend (`ComplianceMatrix/Backend` = `dataverse`), and read the
same Dataverse tables. There is no data move: launch changes the pages
only.

**Before launch:** confirm the SharePoint dataflows are off. A dataflow
that runs again would overwrite Dataverse with SharePoint's older copy.

---

## 1. Decisions still needed

| # | Decision | Recommendation |
|---|---|---|
| D1 | Launch day. The week of January 18 starts with Martin Luther King Jr. Day (Monday, January 18, 2027). | **Tuesday, January 19**, early morning, with Wednesday as the fallback. |
| D2 | The sign-off items in section 3 (marked **Sign-off**). | Approve each, or ask for live's behavior to be kept. |
| D3 | Who signs off on launch day, and who can call a rollback. | One person from the CFO's office and Ben. |
| D4 | A test function that administrators may change on live during staging and on launch day (staging on live writes real data). | One agreed function, with its owners told. |

---

## 2. How Option A works

The work happens in three stages. The checklist has the exact steps.

1. **Backup** (section 4). Before anything changes, a full read-only copy
   of the live site's records is saved to a new folder, plus a copy of
   each record the launch touches.
2. **Staging** (section 5), the weeks of January 4 and January 11. The new
   pages are built on the live site at their final addresses, open to
   administrators only. Today's `/compliance-matrix/` page keeps working
   unchanged for everyone. Administrators test the new pages on live, with
   live's real settings, flows and permissions.
3. **Launch day** (section 8). A short, ordered set of switches: the
   site's header and footer, the Home page, the page permissions, the
   menu and the `/compliance-matrix/` redirects. Then a warm-up, the
   checks and the announcement.

Rollback (section 9) reverses the launch-day switches from the backup.
The new pages stay in place, restricted to administrators again, so a
second attempt does not mean rebuilding them.

---

## 3. What changes for users

The full list, page by page, is in `README.md` under "Differences from
live".

### 3.1 Addresses and navigation

- **Each screen has its own address.** Live is one page at
  `/compliance-matrix/` with screens after `#/`. The new pages have one
  page per screen, with the Matrix home at the site's Home page (`/`):

  | Screen | Live today | New |
  |---|---|---|
  | Matrix home | `/compliance-matrix/` | `/` |
  | Compliance Functions | `#/functions` | `/browse/functions/` |
  | Function Detail | `#/functions/<id>` | `/function/?id=<id>` |
  | Deadlines | `#/deadlines` | `/browse/deadlines/` |
  | Directory | `#/directory` | `/browse/directory/` |
  | Executive Team | `#/executives` | `/executive-team/` |
  | Gap Tracker | `#/gaps` | `/risk/gaps/` |
  | Risk Dashboard | `#/risk` | `/risk/dashboard/` |
  | Reports (live: Reporting) | `#/reporting` | `/risk/reports/` |
  | Flagged for Review | `#/flags` | `/risk/flags/` |
  | Definitions | `#/definitions` | `/definitions/` |
  | Printable summary (new) | none | `/print/` |
  | Getting started (new) | none | `/getting-started/` |

  Old links keep working (section 8.3).
- **Reporting is renamed Reports** in the menu, heading and backbar. The
  menu heading stays "Risk and Reporting". **Sign-off.**
- **Filters stay in the address** on Compliance Functions, Deadlines,
  Directory, Executive Team, Gap Tracker and Reports, so Back, a reload or
  a shared link opens the same view. **Sign-off** (Deadlines, Directory,
  Executive Team, Gap Tracker, Reports).
- Back and Forward in the browser move between screens.

### 3.2 Access to the administrators' pages

- **Risk Dashboard, Reports and Flagged for Review are restricted pages.**
  People who are not administrators do not see them in the menu, and
  opening one by its address shows Power Pages' Access Denied page.
  **Sign-off.**
- An administrator using View as still sees "Administrator access
  required" on those pages.

### 3.3 Look and reading

- **Text sizes and spacing follow the Syracuse University Digital Design
  System.** Font sizes are on the design system's type scale (body and
  table text 14px at the smallest; menu text 14px, live 15px). Spacing is
  on its spacing scale, with no element moving more than 2px against
  live. **Sign-off.**
- **Pages show their headings and filters while the data loads**, in
  place of live's full-page loading screen.
- Tablets between 701px and 900px wide show the function list (a live
  bug, fixed).
- On phones, the navy strip wraps onto two lines in place of scrolling
  sideways.
- The browser tab shows the Block S icon.

### 3.4 Speed

Measured on the preview with the browser cache off:

| Page | Before | After |
|---|---|---|
| Compliance Functions | about 9 s | about 1.8 s |
| Function Detail | about 3.7 s | about 1.7 s |
| Home, first visit | about 9.6 s | under 3 s |

How: the server sends each page's frame and counts without per-function
queries; Function Detail makes one query for its record; the matrix data
loads without the long text fields, starts loading with the page, and is
kept for the browser tab for `ComplianceMatrix/CacheMinutes`; the site
agent (a Microsoft add-on that loads about 2.5 MB) is off. Live's numbers
may differ: live has more traffic, and the first loads after a cache
clear or a settings change are slower (section 8.2, warm-up).

### 3.5 Content details

- **Compliance Functions shows the first Compliance Owner in a set order**
  (the first Primary by name) when a function has more than one.
  **Sign-off.**
- Function Detail reloads after Save changes, Create function, Flag for
  review, Log a gap and Clear flag. The confirmation stays on screen.
- Function Detail shows the record's text first, then the owners, gaps and
  rail a moment later.

### 3.6 New features

Not on live today.

- **Printable summaries** (`/print/`): one function, one person's
  functions (optionally with each function's details), or one risk area,
  laid out for paper or PDF with the Syracuse University heading, the date
  printed and by whom, and a footer on each page. Opened from Print summary
  on Function Detail, Directory and Compliance Functions. **New feature.**
- **Getting started** (`/getting-started/`): a plain-language guide for
  owners and staff, linked from Home, the footer and quick search.
  **New feature.**
- **Governing body (Federal, State or Other)**: a filter on Compliance
  Functions, a badge and a row on Function Detail, set by administrators
  in Edit and New function, and a column at the end of the Full matrix
  download. Functions read "Not recorded" until the values are filled in.
  **New feature.**
- **Printing any page** with Ctrl P leaves the header, menus and footer
  off paper. **New feature.**

### 3.7 What does not change

- Sign-in with your Syracuse account, the data, who owns what, and what
  each role can change.
- The flows behind the pages: the new pages call them the same way as
  live (checked by an automated test on each build).
- The site's address.

---

## 4. Backup first

Done twice: once before staging starts, and again on launch morning.
Each backup goes to a new dated folder, for example
`C:\Users\bwrounds\PowerPages\LiveBackup-2027-01-05`. It does not go into
the existing `ComplianceMatrix` folder that `deploy-cm.ps1` uses.

| What | How to back it up | How to restore it |
|---|---|---|
| The whole site's records | `pac pages download` of the live site into the new folder (read-only on the site). Checklist step B2. | Restore single records by hand from this copy (below). Do not upload the whole folder back: that could overwrite more than intended. |
| Home page (page copy, custom JavaScript, custom CSS, page template, permissions) | Copy each into a text file; note the page template and permissions. Screenshot the page. | Paste each back with Edit code (or Power Pages Management > Web Pages > Home), set the page template and permissions back. |
| Header and Footer templates, and the website record's Header Template and Footer Template fields | Copy the Source of each template live uses (likely `CM Site Header`, `CM Site Footer`) into text files. Note the two fields on Websites > Syracuse Compliance Matrix. | Set the two fields back. The templates themselves are not edited by this plan, so their Source should need no restore. |
| Web files (`cm-matrix.js`, `cm-matrix.css`, `cm-site.js`, `cm-site.css`, and any other `cm-*` file or font) | Open each record > download the file in File Content (or Notes); note its parent page, partial URL and publishing state. | Upload the backup file into the record's File Content; set the parent page, partial URL and publishing state back. |
| Page templates (`Compliance Matrix` and the one Home uses) | Note each one's name, type, web template and "Use Website Header and Footer". | Set the fields back. |
| Site settings | Power Pages Management > Site Settings, filtered to this website > Export to Excel. | Retype the value from the export. |
| Web link set `Default` (the menu) | Screenshot Design Studio > Pages, and export Web Links filtered to the set. | Re-add or reorder the links. |
| Redirects, web roles (members of Administrators), table permissions, site visibility | Export or screenshot each list. | Not changed by this plan; the copy is for comparison. |

---

## 5. Staging without breaking today's live page

### 5.1 What is shared, and what is not

- Today's `/compliance-matrix/` page uses the page template `Compliance
  Matrix`, which has **Use Website Header and Footer** unticked: it
  renders its own whole page, with its own header. **It does not use the
  site's Header or Footer template.** Checklist step B4 confirms this on
  live before anything is relied on.
- Live's other pages (Home, Profile and the like) use the website's Header
  and Footer templates (from the repo's setup: `CM Site Header` and `CM
  Site Footer`).
- **CSS web files under the Home page are added to the head of each page
  that uses the website header.** Live's `cm-matrix.css` and `cm-site.css`
  are under Home, so without a change they would load on the new pages
  too, and their rules clash with the new stylesheet (the same class
  names). Section 6 handles this.

### 5.2 The approach: a small header and footer router

A page template that skips the website header and footer would have to
render the whole page itself, including the Power Pages head and the page
code. That is how the old single page works, but the new pages rely on
Power Pages' own page rendering, so this plan does not use it.

Instead:

1. Create the new header and footer on live under new names:
   **`CM Pages Header`** and **`CM Pages Footer`**, with the preview's
   Header and Footer Source.
2. Create two small router templates, **`CM Header Router`** and **`CM
   Footer Router`**. Each checks the page address: the new pages' addresses
   get the new header or footer; other addresses get today's `CM Site
   Header` or `CM Site Footer`, unchanged.
3. Point the website record's Header Template and Footer Template at the
   two routers. Today's live pages look exactly as before (checked straight
   after, checklist S3).
4. Build the new pages at their final addresses (`/browse/...`,
   `/risk/...`, `/function/`, `/executive-team/`, `/definitions/`,
   `/print/`, `/getting-started/`), restricted to **Administrators**.
5. The new Home cannot be built at `/` while the old Home is there, so it
   is staged at **`/cm-home-staging/`** (administrators only) and copied
   into the real Home page on launch day.

**Header output caching:** Power Pages can cache the header's output
(site setting `Header/OutputCache/Enabled`). A router that looks at the
page address needs the header to be rendered for each request. Checklist
step B3 notes this setting on both sites; live's must match the preview's
for the new header (it marks the current page and shows your name), and
must be off for the router during staging.

**During staging:**

- People who are not administrators see no difference: the new pages are
  restricted, and Power Pages leaves restricted pages out of their menu.
- Administrators see the new pages in live's menu and can open them.
- **Changes made on the staged pages are real changes to the matrix**
  (live's flows and write permissions apply). Test changes only on the
  function agreed in D4.
- **Do not run `deploy-cm.ps1` against live from the start of staging.**
  It matches web files by partial URL, so it would write the old
  `cm-site.js` over the new one (section 6). Leave the script and its
  folder as they are; they are retired at launch.

### 5.3 What changes on launch day, in order

1. Fresh backup (section 4).
2. Site agent off, if live has one.
3. Old page `/compliance-matrix/`: set to Draft (unpublished), then add
   the redirects `/compliance-matrix/` and `/compliance-matrix` to `/`
   (302).
4. Home page: paste in the staged Home's page copy, custom JavaScript and
   custom CSS; set its page template to match the preview's Home.
5. Website record: Header Template = `CM Pages Header`, Footer Template =
   `CM Pages Footer` (the routers are no longer needed; keep them for
   rollback).
6. Page permissions: the new pages to Authenticated Users and
   Administrators; Risk Dashboard, Reports and Flagged for Review stay
   Administrators.
7. Menu (web link set `Default`): remove the old Compliance Matrix link
   and set the order as on the preview.
8. Raise `ComplianceMatrix/AssetVersion` by one; clear the cache
   (`/_services/about` > Clear cache).
9. Warm-up, then the launch-day checks (section 8).
10. Go or roll back; announce.

---

## 6. Name clashes

Live's current records in the left column come from the repo's setup
instructions for the old single page. Checklist step B4 lists what live
really has; anything else with a `cm-` name, or the same partial URL as a
new record, is handled the same way.

### 6.1 Web files

| Name and address | Live today | New pages | Handling |
|---|---|---|---|
| `cm-site.js` at `/cm-site.js` | the old site header's script (under Home) | the new header's script, **same address** | During staging: upload a copy of the old file under a new hidden page **CM Legacy** (`/cm-legacy/cm-site.js`), set `ComplianceMatrix/SiteJsUrl` to that address, check live, then put the new file into the existing `/cm-site.js` record. |
| `cm-matrix.css` at `/cm-matrix.css` | the old page's stylesheet (under Home, so also added to the head of each page that uses the website header) | the new stylesheet lives under **CM Assets** at `/cm-assets/cm-matrix.css`: different address, same partial URL | Copy the old file to `/cm-legacy/cm-matrix.css`, set `ComplianceMatrix/CssUrl` to it, check `/compliance-matrix/`, then set the Home-level record to Draft so it is no longer added to page heads. Create the new record under CM Assets. |
| `cm-site.css` at `/cm-site.css` | the old site header's styles, under Home | none | Copy to `/cm-legacy/cm-site.css`, set `ComplianceMatrix/SiteCssUrl`, check live Home, then set the Home-level record to Draft. |
| `cm-matrix.js` at `/cm-matrix.js` | the old page's script | none | No clash. Leave until the old page is retired. |
| `cm-vendor.js`, `cm-core.js`, `cm-ui.js` | expected not to exist | new, under Home | Create. If one exists, compare and ask before replacing. |
| `cm-block-s.png`, `cm-wordmark-knockout.svg`, the eight `sherman-*.woff2` fonts | expected not to exist (the old styles embed the fonts and Block S) | new, under Home | Create. If one exists with the same name, compare the files; keep it if identical, otherwise ask. |
| `cm-favicon.png` | expected not to exist | new, under CM Assets | Create. |
| any other CSS web file under Home | check | none | Each one is added to the new pages' heads. Move `cm-*` ones to CM Legacy the same way; leave Power Pages' own theme files. |

**Before relying on the three settings above**, checklist step B4 checks
that live's `CM Site Header` Source reads `ComplianceMatrix/SiteCssUrl` and
`ComplianceMatrix/SiteJsUrl`, and that live's `Compliance Matrix` template
reads `ComplianceMatrix/CssUrl`. If one does not, stop and ask: the fix
would be a one-line edit to an old template, which this plan avoids.

### 6.2 Web templates

| Name | Live today | Handling |
|---|---|---|
| `Header`, `Footer` (built-in) | exist, likely unused | Not used for the new pages (the preview's Header and Footer Source goes into new templates instead). Leave unchanged. |
| `CM Site Header`, `CM Site Footer`, `Compliance Matrix`, `CM Sign In` | the old page and header | Not edited. Kept for rollback; retired in April. |
| `CM Pages Header`, `CM Pages Footer`, `CM Header Router`, `CM Footer Router` | new | Create. |

### 6.3 Pages

| Page | Handling |
|---|---|
| Home (`/`) | Content replaced on launch day, from `/cm-home-staging/`. Backed up first. |
| `/compliance-matrix/` | Kept until April; set to Draft on launch day, replaced by a redirect. |
| `/cm-action/` (CM Portal Action form) | Kept as it is: the new pages use the same form. |
| `/browse/`, `/risk/`, `/function/`, `/executive-team/`, `/definitions/`, `/print/`, `/getting-started/`, `/cm-assets/`, `/cm-legacy/`, `/cm-home-staging/` | Create. If live already has a page at one of these addresses, stop and ask. |
| Access Denied, Profile, sign-in pages | Not changed. Check the Access Denied site marker points at a page that exists. |

### 6.4 Site settings, redirects, menu

- **Shared setting names** (both the old page and the new pages read them):
  `ComplianceMatrix/Backend`, `AdminWebRole`, `Administrators`,
  `SiteNavigation`, `Flow/*`, `PowerBIUrl`, `PowerBIEmbedUrl`,
  `ComplianceHomeUrl`, `PoliciesUrl`, `ReportConcernUrl`, `ProfileUrl`,
  `TimeZone`, `Dataverse/EntitySets`. Keep live's values (section 7).
- **Redirects:** the preview has `/browse/` to `/browse/functions/` and
  `/risk/` to `/risk/gaps/`. Create both on live during staging (their
  targets are restricted, so nobody else is affected).
- **Menu:** both headers read the web link set named by
  `ComplianceMatrix/SiteNavigation`. The new pages are added to it during
  staging (non-administrators do not see restricted pages); the old
  Compliance Matrix link is removed on launch day.

---

## 7. Settings to keep on live

| Item | Live | Handling |
|---|---|---|
| `ComplianceMatrix/Flow/Action`, `Flow/Calendar` | live's values | Keep. The new pages call CM - Process portal action and CM - Add to calendar the same way. |
| `ComplianceMatrix/Flow/Read`, `Write`, `AdminWrite`, `FindPerson` | as live has them (SharePoint backend only) | Keep. Not called on the Dataverse backend. |
| `ComplianceMatrix/Flow/DirectoryCreate` | on live | Keep: exactly one copy, on live. Do not add it to the preview. |
| Cloud flows registered on the site (Design Studio > Set up > Cloud flows) | live's | Keep, with live's web roles. |
| Web roles (Administrators, Authenticated Users) and their members | live's | Keep. |
| Table permissions | live's, with write access | Keep. Add any table or read access the new pages need that live lacks, as Read only, from the preview's list (checklist S1). |
| `Webapi/<table>/enabled`, `Webapi/<table>/fields` | live's | Keep, and add any column from the preview's lists that live's lack (for example `su_governingbody`, `su_photo`). Adding a column does not affect the old page. |
| CM Portal Action basic form, page `/cm-action/` | live's | Keep, unchanged. |
| `ComplianceMatrix/PowerBIUrl`, `PowerBIEmbedUrl`, `ComplianceHomeUrl`, `PoliciesUrl`, `ReportConcernUrl` | live's | Keep. |
| Site visibility (access list), sign-in settings, `Authentication/*` | live's | Keep. |
| `ComplianceMatrix/PreviewBanner` | not on live | **Create with `off` at the start of staging.** The new header shows the preview banner when the setting is missing. |
| `ComplianceMatrix/AssetVersion` | not on live | Create with `1`; raise by one after each web file change. |
| `ComplianceMatrix/CacheMinutes` | not on live | Create with `5`. |
| `ComplianceMatrix/CssUrl`, `SiteCssUrl`, `SiteJsUrl` | defaults | Set to the CM Legacy addresses (section 6.1). Old page only. |
| `Header/OutputCache/Enabled`, `Footer/OutputCache/Enabled` | check | Match the preview's values (section 5.2). |
| Site agent (Design Studio > Set up > AI Assistance > Agents) | check | Off on launch day. Off on the preview already. |

---

## 8. Launch day

### 8.1 Order of steps

Early morning, Tuesday, January 19 (D1). Allow two hours, including the
checks. The checklist's section L has each click.

1. Go or no-go confirmed (D3).
2. Fresh backup.
3. Site agent off.
4. `/compliance-matrix/` to Draft; redirects added.
5. Home page content replaced.
6. Header Template and Footer Template switched.
7. Page permissions opened.
8. Menu updated.
9. AssetVersion raised; cache cleared.
10. Warm-up (8.2).
11. Launch-day checks (8.4).
12. Go or roll back (D3); announce.

### 8.2 Warm-up

The first loads after a cache clear or a settings change are slow (on the
preview, up to 10 to 11 seconds for the data). Before announcing, open
each page once as an administrator and once as someone who is not, in
this order: Home, Compliance Functions, a Function Detail record,
Deadlines, Directory, Executive Team, Gap Tracker, Risk Dashboard,
Reports, Flagged for Review, Definitions, Getting started, a printable
summary. Then open three of them again and check they are quick.

### 8.3 Old links

| Old link | How it keeps working |
|---|---|
| `/compliance-matrix/` and `/compliance-matrix` | Redirects to `/`, status 302 until the rollback window closes, then 301. |
| `/compliance-matrix/#/functions/<id>`, `#/deadlines`, `#/directory?person=`, `#/functions?q=` and the other screens | The browser keeps the `#/...` part through the redirect, and Home opens the matching new page. Covered by automated tests. |
| Calendar invites already sent from live | They link to `/compliance-matrix/#/functions/<id>`: covered by the redirect. |
| Calendar invites sent from the new pages | They link to the page plus `#/functions/<id>`; each page opens the function. |
| Deadline Reminders emails | Check a recent one's link on launch day. |
| The canvas app's links | Not affected. |

### 8.4 Launch-day checks

Run with two accounts: one administrator and one person who is not. Note
the time and result of each. The checklist's section C lists them; in
short: sign-in and sign-out, each page loads with data and no console
errors, no preview banner, the menu and Access Denied for restricted
pages, search, the tab icon, a deadline completed and reversed, a flag
raised and resolved, a test gap closed and reopened, a function edited and
put back, Add to my calendar, a printable summary, the Full matrix
download, Open in Power BI, the old links, a new person's Directory entry,
and no failed flow runs.

---

## 9. Rollback

**When:** sign-in fails for more than a few people, a page does not load,
changes fail to save, or data looks wrong, and it cannot be fixed within
two hours. The person named in D3 decides.

**Steps (about 15 minutes):**

1. Website record: Header Template and Footer Template back to `CM Site
   Header` and `CM Site Footer`.
2. Home page: paste back the backed-up page copy, JavaScript and CSS; set
   its page template and permissions back.
3. Delete the two `/compliance-matrix/` redirects; set the old page back
   to Published.
4. The new pages back to Administrators only.
5. Menu: put the old Compliance Matrix link back.
6. Clear the cache; check `/compliance-matrix/`, a deep link
   (`/compliance-matrix/#/functions/<id>`) and Home, signed in as someone
   who is not an administrator.
7. Tell users.

The CM Legacy files and settings stay: the old page keeps reading its
styles and script from there. The new pages stay built, so a second
launch repeats only section 5.3.

**One page broken:** set that page to Administrators only, and tell users
to use the old page for that screen until it is fixed, or roll back fully.

**Data:** both the old page and the new pages read and write the same
Dataverse tables, so changes made after launch stay after a rollback and
need no clean-up.

---

## 10. After launch: how a change moves from the preview to live

This section is the basis for the handoff guide.

### 10.1 The workflow

1. **Change:** made in the repo, built and tested (automated tests), then
   sent as a numbered batch with a measuring and checking sheet.
2. **Preview:** deployed to the preview by hand and checked there.
   Wording edits are made on the preview first, not directly on live.
3. **Live:** the same files, copied **from the preview** (Edit code for
   page code; download and upload for web files; the template Source),
   so live gets exactly what was tested, including any hand edits.
4. **Live finish:** raise `ComplianceMatrix/AssetVersion` by one if a web
   file changed, clear the cache, open the changed pages once (warm-up),
   run the batch's checks.
5. **Record:** add a line to the deploy log (date, batch, files, checked
   on the preview by, deployed to live by).

If an urgent fix is made on live directly, copy it back to the preview the
same day and send it for the repo, so the three stay the same.

### 10.2 What differs between the two sites (on purpose)

| | Preview | Live |
|---|---|---|
| Purpose | testing | daily use |
| Banner (`ComplianceMatrix/PreviewBanner`) | `on` | `off` |
| Table permissions | Read only | live's, with write access |
| Flow settings (`ComplianceMatrix/Flow/*`) | empty | live's |
| `ComplianceMatrix/Flow/DirectoryCreate` | absent | present (one copy) |
| CM Portal Action form, cloud flows on the site | none | live's |
| Access list | testers | live's |
| Header and Footer template names | `Header`, `Footer` (built-in) | `CM Pages Header`, `CM Pages Footer` (same Source) |
| `ComplianceMatrix/AssetVersion` | its own number | its own number |
| Power BI and link settings | defaults | live's |
| Site agent | off | off |

Everything else (page code, web files, template Source, page addresses,
page permissions, Web API settings, `CacheMinutes`) is kept the same.

### 10.3 Keeping them in step

- **Monthly:** `pac pages download` of both sites into new dated folders
  (read-only), and compare page code, web files and template Source. Any
  difference not in the table above is fixed on the preview first.
- **Settings:** when a setting is added for a new feature, add it to both
  sites in the same sitting, and note the value per site in the deploy
  log.
- **Writes:** the preview cannot test saving changes (read-only).
  Changes that save are covered by the automated tests, then checked on
  live with the agreed test function.
- **Freeze periods:** no live changes during the March assessment freeze,
  except urgent fixes agreed with the CFO's office.

---

## 11. Timeline

| When | What |
|---|---|
| Weeks of Dec 7 and Dec 14 | Review this plan with the CFO's office. Decide D1 to D4. Confirm the SharePoint dataflows are off. Ben sends the preview files he has edited by hand, so the repo matches the preview. |
| Winter break | No changes on either site. |
| Week of Jan 4 | Backup (section 4). Staging part 1: settings, CM Legacy, routers, web files, the new header and footer. Check live is unchanged for everyone. |
| Week of Jan 11 | Staging part 2: the pages. Administrators test on live (D4 function). Go or no-go meeting on Thursday, January 14. |
| **Launch: Tuesday, January 19**, early morning | Section 8. Announce. |
| Launch to mid-February | Hypercare: daily check of flow runs and reported issues. Rollback possible. |
| Mid-February | Rollback window closes. Redirects to 301. |
| Late February to end of March | **Freeze for the March assessment cycle:** no site changes except urgent fixes agreed with the CFO's office. |
| April | Retire the old page and its files (after a final backup): `/compliance-matrix/`, CM Legacy, `CM Site Header`, `CM Site Footer`, `Compliance Matrix`, `CM Sign In`, the routers, `deploy-cm.ps1`. Retire the old canvas app (Compliance Matrix 2.0), or leave it read-only with a banner. |

---

## 12. Open items for Ben

1. **Hand edits on the preview.** Known: the merged `.util`, `.lockup
   .unit` and font rules in `cm-matrix.css`; the `#cm-fn-rail` rule in
   Compliance Functions' custom CSS; the contact line in Getting
   started's page copy. Any others? Live is copied from the preview, so
   they carry over, but the repo needs them too.
2. Live's website record: which Header Template and Footer Template it
   uses today.
3. Whether live has a site agent.
4. Whether live already has a page at any address in section 6.3.
