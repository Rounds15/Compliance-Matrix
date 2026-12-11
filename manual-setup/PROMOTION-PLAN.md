# Compliance Matrix: plan for launching the new pages on the live site (Option A)

**Status: launched on live on Friday, December 11, 2026**, by Ben, by
hand, from `LIVE-DEPLOY-CHECKLIST.md`. Sections 1 to 9 are the plan as
written before launch; the checklist's "Launch record" says what was
actually done and learned, and section 10 is the workflow from now on.
Nothing is changed on the live site by any automated tool.

**What launch day changed from this plan** (details in the checklist's
Launch record):

- Live runs on the **older Power Pages data model**, so live's Header is
  `web-templates/header-live.liquid` (the administrators query uses
  `adx_webrole` and `adx_webrole_contact`), not the preview's Header.
- Only `cm-matrix.css` moved to CM Legacy (live had no `cm-site.*`).
- The new pages were created in Power Pages Management on page template
  CM Page; live's Default studio template now uses the standard web
  template.
- `/browse/` and `/risk/` also need one line of custom JavaScript each,
  because the Redirects catch only the form without the slash.
- The old page was renamed to `compliance-matrix-retired` (Draft), and
  the `/compliance-matrix` redirects use Web Page = Home.
- Launch was on December 11, before the planned January date.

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

**What live is today** (checked by Ben on live):

- The old app **is the Home page** (`/`): Home uses the page template
  `Compliance Matrix`, which draws the whole page itself, with its own
  header, and moves between screens after `#/`.
- **`/compliance-matrix/` is a second web page** showing the same old app.
- A web template named **`Home`** holds only a script that sends the
  visitor to `/Compliance-Matrix/`. Which page template and pages use it
  is checked in checklist step B7 (section 6.2).
- That page template has **Use Website Header and Footer** unticked, so
  people using the app do not see the site's shared Header and Footer
  templates today. Only Power Pages' own pages (sign-in, profile, Access
  Denied and similar) show them.

The work happens in three stages. The checklist has the exact steps.

1. **Backup** (section 4). Before anything changes, a full read-only copy
   of the live site's records is saved to a new folder, plus a copy of
   each record the launch touches.
2. **Staging** (section 5), the weeks of January 4 and January 11. The
   preview's Header and Footer go into live's shared header and footer
   templates. The new pages are built on live at their final addresses,
   open to administrators only, and the new Home is built at
   `/cm-home-staging/`. The old app at `/` keeps working unchanged for
   everyone. Administrators test the new pages on live, with live's real
   settings, flows and permissions.
3. **Launch day** (section 8). Home gets the new content and the preview
   Home's page template; the old `/compliance-matrix/` page goes to Draft
   and its address is redirected to `/`; the page permissions open; the menu is updated. Then a
   warm-up, the checks and the announcement.

Rollback (section 9) puts Home's page template and content back from the
backup and reverses the other launch steps. The new pages stay in place,
restricted to administrators again, so a second attempt does not mean
rebuilding them.

---

## 3. What changes for users

The full list, page by page, is in `README.md` under "Differences from
live".

### 3.1 Addresses and navigation

- **Each screen has its own address.** Live is one app at the Home page
  (`/`) with screens after `#/`. The new pages have one
  page per screen, with the Matrix home at the site's Home page (`/`):

  | Screen | Live today | New |
  |---|---|---|
  | Matrix home | `/` | `/` |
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
| Home page (page template, page copy, custom JavaScript, custom CSS, permissions) | Write down the page template (`Compliance Matrix`); copy each part into a text file; note the permissions. Screenshot the page. | Set the page template back to `Compliance Matrix`, paste each part back with Edit code (or Power Pages Management > Web Pages > Home), set the permissions back. |
| The shared Header and Footer templates (the two named on the website record) | Copy each template's Source into a text file. Note the website record's Header Template and Footer Template fields. | Paste the Source back into the template. |
| Web files (live has `cm-matrix.css` and `cm-matrix.js`, both under Home; no `cm-site.*`) | Open each record > download the file in File Content (or Notes); note its parent page, partial URL and publishing state. | Upload the backup file into the record's File Content; set the parent page, partial URL and publishing state back. |
| Page templates | Note each one's name, type, web template and "Use Website Header and Footer". | Not changed by this plan; the copy is for comparison. |
| Site settings | Power Pages Management > Site Settings, filtered to this website > Export to Excel. | Retype the value from the export. |
| Web link set (the menu) | Screenshot Design Studio > Pages, and export Web Links filtered to the set. | Re-add or reorder the links. |
| Redirects, web roles (members of Administrators), table permissions, site visibility | Export or screenshot each list. | Not changed by this plan, other than new redirects; the copy is for comparison. |

---

## 5. Staging without breaking today's live page

### 5.1 The approach

Because the old app at `/` does not use the shared Header and Footer,
the preview's Header and Footer Source can go straight into live's shared
header and footer templates during staging, without changing what people
see in the app:

1. Create `ComplianceMatrix/PreviewBanner` = `off` on live **first**. The
   new header shows the preview banner when that setting is missing.
2. Move the old app's stylesheet out of the way (CM Legacy, section 6.1)
   and upload the new web files, so the new header finds its files.
3. Paste the preview's `Header` Source into the template live's website
   record names as its Header Template, and the preview's `Footer` Source
   into its Footer Template. Keep the template names as they are.
4. Build the new pages at their final addresses (`/browse/...`,
   `/risk/...`, `/function/`, `/executive-team/`, `/definitions/`,
   `/print/`, `/getting-started/`), restricted to **Administrators**.
5. The new Home cannot be built at `/` while the old app is there, so it
   is staged at **`/cm-home-staging/`** (administrators only) and copied
   into the real Home page on launch day.

### 5.2 Pages that show the new header before launch

Every live page whose page template has **Use Website Header and Footer**
ticked shows the new header and footer from step 3. Checklist step B7
lists them on live. Expected:

| Page | Who sees it | What to look at |
|---|---|---|
| Sign in (`/SignIn`) | people not yet signed in | the header, the Sign in link, the footer |
| Profile (`/profile/`) | anyone who opens it | the header with your name and Sign out |
| Access Denied, Page Not Found, Default Offline Page | not until launch day: today they use live's Default studio template, which forwards to the old app (section 6.5) | from launch day (checklist L5): the message and the header |
| Page Not Found, Search (if live has them) | anyone | the header |
| `/cm-action/`, `/cm-action-done/` (the CM Portal Action form) | nobody: they load in a hidden frame | an action still saves from the old app (checklist S6) |
| CM Legacy, CM Assets | nobody: they hold files only | nothing |

During staging, the new header's Definitions link and the footer's
Getting started link point at pages that are still restricted, so people
who are not administrators get Access Denied from those two links. They
can only meet them on the pages in the table above, so this is expected
until launch.

**Header output caching:** Power Pages can cache the header's output
(site setting `Header/OutputCache/Enabled`). The new header marks the
current page and shows your name. Checklist B3 found the setting unset
on both sites (Power Pages' default on each), so they already match.

**During staging:**

- People who are not administrators see no difference in the app: the new
  pages are restricted, and Power Pages leaves restricted pages out of
  their menu.
- Administrators see the new pages in the menu and can open them.
- **Changes made on the staged pages are real changes to the matrix**
  (live's flows and write permissions apply). Test changes only on the
  function agreed in D4.
- **Do not run `deploy-cm.ps1` against live from the start of staging.**
  It matches web files by partial URL, so it could write old files over
  new ones with the same name (`cm-site.js`, `cm-matrix.css`). Leave the script and its folder as they are; they are
  retired at launch.

### 5.3 What changes on launch day, in order

1. Fresh backup (section 4).
2. Site agent off (live has it on, with an unused bot; section 7).
3. Home page: page template changed to CM Page (section 6.5, or the
   preview Home's own template if it is not Default studio template);
   the staged Home's page copy, custom JavaScript and custom CSS pasted
   in.
4. The old `/compliance-matrix/` page set to Draft, then redirects from
   `/compliance-matrix/` and `/compliance-matrix` to `/` (302), so old
   bookmarks and deep links land on the new Home.
5. Live's Default studio template pointed at CM Page's web template, so
   Access Denied and Page Not Found show their content (section 6.5).
6. Page permissions: the new pages to Authenticated Users and
   Administrators; Risk Dashboard, Reports and Flagged for Review stay
   Administrators.
7. Menu: the order as on the preview; any old link to the app removed.
8. Raise `ComplianceMatrix/AssetVersion` by one; clear the cache
   (`/_services/about` > Clear cache).
9. Warm-up, then the launch-day checks (section 8).
10. Go or roll back; announce.

---

## 6. Name clashes

Live's records below are from the December 10 backup (checklist B4):
the only old web files are `cm-matrix.css` and `cm-matrix.js`, both under
Home; there is no `cm-site.css` or `cm-site.js`. Anything else found later
with a `cm-` name, or the same partial URL as a new record, is handled
the same way.

### 6.1 Web files

| Name and address | Live today | New pages | Handling |
|---|---|---|---|
| `cm-site.js` at `/cm-site.js` | none (checked in B4) | the new header's script, under Home | Create. No clash. |
| `cm-matrix.css` at `/cm-matrix.css` | the old app's stylesheet, under Home. Power Pages adds CSS web files under Home to the head of each page that uses the website header, so it would load on each new page and clash with the new stylesheet. | the new stylesheet lives under **CM Assets** at `/cm-assets/cm-matrix.css`: different address, same partial URL | Copy the old file to `/cm-legacy/cm-matrix.css`, set `ComplianceMatrix/CssUrl` to it, check the old app at `/`, then set the Home-level record to Draft. Create the new record under CM Assets. |
| `cm-matrix.js` at `/cm-matrix.js` | the old app's script, under Home (read by the `Compliance Matrix` web template, line 81) | none | No clash. Leave where it is until the old app is retired. |
| `cm-vendor.js`, `cm-core.js`, `cm-ui.js` | expected not to exist | new, under Home | Create. If one exists, compare and ask before replacing. |
| `cm-block-s.png`, `cm-wordmark-knockout.svg`, the eight `sherman-*.woff2` fonts | expected not to exist (the old styles embed the fonts and Block S) | new, under Home | Create. If one exists with the same name, compare the files; keep it if identical, otherwise ask. |
| `cm-favicon.png` | expected not to exist | new, under CM Assets | Create. |
| any other CSS web file under Home | check | none | Each one is added to the new pages' heads. Move `cm-*` ones to CM Legacy the same way; leave Power Pages' own theme files. |

**Checked (B4):** the web template `Compliance Matrix` is the only one
that loads the old files: line 40 reads the stylesheet from
`ComplianceMatrix/CssUrl` (default `/cm-matrix.css`), line 81 the script
from `ComplianceMatrix/JsUrl` (default `/cm-matrix.js`). Neither setting
exists on live yet. Live's Header and Footer are the stock templates and
load no old files.

### 6.2 Web templates

| Name | Handling |
|---|---|
| The stock `Header` and `Footer` templates, which live's website record names (checklist B4) | Source replaced with the preview's `Header` and `Footer` Source during staging. Names kept. |
| `Compliance Matrix` (and `CM Sign In`, if live has it) | Not edited. Home moves off `Compliance Matrix` on launch day; kept for rollback; retired in April. |
| `Home` (a script sending visitors to `/Compliance-Matrix/`) | Not edited or deleted. Live's Default studio template uses it (section 6.5); on launch day that page template is pointed elsewhere, and back in a rollback. Two rules: the page template Home moves to on launch day must not use it (Home would send people to `/Compliance-Matrix/`, which redirects back to `/`, over and over); and after launch its script ends on the new Home, because the old page is in Draft and its address redirects to `/` (checked in L4, including the capitalized `/Compliance-Matrix/`). In a rollback it needs nothing: the address reaches the old page again. Retired in April with the old app. |
| Built-in `Header` and `Footer`, if not the ones named on the website record | Not used. Leave unchanged. |

### 6.3 Pages and page templates

| Page | Handling |
|---|---|
| Home (`/`) | Page template and content replaced on launch day, from `/cm-home-staging/`. Backed up first. |
| `/compliance-matrix/` (a web page with the old app) | Kept until April. On launch day: set to Draft, then redirected to `/`. Rollback: the redirects deleted, the page back to Published. |
| `/cm-action/`, `/cm-action-done/` (CM Portal Action form) | Kept as they are: the new pages use the same form. |
| `/browse/`, `/risk/`, `/function/`, `/executive-team/`, `/definitions/`, `/print/`, `/getting-started/`, `/cm-assets/`, `/cm-legacy/`, `/cm-home-staging/` | Create. If live already has a page at one of these addresses, stop and ask. On the enhanced data model each page has a root record and an English content record; the partial URL must be right on both (checklist S5). |
| Page templates the new pages use | Where the preview uses Default studio template, live uses CM Page (section 6.5). Any other preview page template must exist on live with the same name and web template (checklist B7). If one is missing, stop and ask. |
| Access Denied, Page Not Found, Default Offline Page | Use live's Default studio template, which today forwards to the old app. They show their content from launch day (section 6.5). |
| Profile, sign-in pages | Not changed, but they show the new header from staging (section 5.2). Check the Access Denied site marker points at a page that exists. |

### 6.4 Site settings, redirects, menu

- **Shared setting names** (both the old app and the new pages read them):
  `ComplianceMatrix/Backend`, `AdminWebRole`, `Administrators`,
  `SiteNavigation`, `Flow/*`, `PowerBIUrl`, `PowerBIEmbedUrl`,
  `ComplianceHomeUrl`, `PoliciesUrl`, `ReportConcernUrl`, `ProfileUrl`,
  `TimeZone`, `Dataverse/EntitySets`. Keep live's values (section 7).
- **Redirects:** the preview has `/browse/` to `/browse/functions/` and
  `/risk/` to `/risk/gaps/`. Create both on live during staging (their
  targets are restricted, so nobody else is affected).
- **Menu:** the new header reads the web link set named by
  `ComplianceMatrix/SiteNavigation`. The new pages are added to it during
  staging (people who are not administrators do not see restricted
  pages); any old link to the app is removed on launch day.

---

### 6.5 Live's Default studio template

**Finding:** on live, the page template **Default studio template** uses
the `Home` web template (the redirect script), with Use Website Header
and Footer ticked. Access Denied, Default Offline Page and Page Not Found
use it, so today they forward to the old app. A new page given that
template would do the same.

| | A. New page template CM Page | B. Repoint Default studio template |
|---|---|---|
| What | A new page template on live, pointing at a normal web template. The preview's Default studio template uses the standard **Default studio template** web template ("Blank Template"); checklist B7 found live's own copy has the same Source, so CM Page uses live's copy (no new web template). Each new page uses CM Page. | Live's Default studio template's Web Template changed from `Home` to the same web template CM Page uses. With live's own copy, this is the standard setup again. |
| Staging | Safe: only the new pages use it; the system pages keep forwarding, as today. | Not before launch: it changes Access Denied and Page Not Found for everyone while the new pages are still hidden. |
| Launch | Alone, it leaves Access Denied and Page Not Found forwarding to `/Compliance-Matrix/`, which now redirects to `/`. Non-admins opening a restricted page would land on Home, not Access Denied (C4 fails), and broken links would land on Home. | Access Denied and Page Not Found show their content. A page added later in Design Studio with the blank layout also draws normally. |
| Rollback | Nothing to undo. | One field: Web Template back to `Home`. |

**Recommendation: both.** A from staging (checklist S1b; each new page,
Home and CM Home Staging use CM Page), and B on launch day (checklist L5),
reversed in rollback (R2b). The new pages stay on CM Page after launch,
so they do not depend on what Default studio template points at.

**Design Studio:** a page added with + Page takes the layout picked;
the blank layout is Default studio template, the redirect, until L5.
Custom page templates may be offered as layouts too. The reliable place
to set the template is Power Pages Management > Web Pages > Page
Template, on the root page and its English content page; checklist S5
creates the pages there.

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
| `ComplianceMatrix/CssUrl` | not on live (default `/cm-matrix.css`) | Create with `/cm-legacy/cm-matrix.css` (section 6.1). Read by the old app only. `JsUrl` stays unset. |
| `Header/OutputCache/Enabled`, `Footer/OutputCache/Enabled` | not set on either site (defaults) | Nothing to do; the two sites already match. |
| Site agent (Design Studio > Set up > AI Assistance > Agents) | on, with one agent, "Syracuse Compliance Matrix bot" (no roles, never set up) | Off on launch day (checklist L2), and stays off after a rollback. The bot stays in Copilot Studio as it is. Off on the preview already. |

---

## 8. Launch day

### 8.1 Order of steps

Early morning, Tuesday, January 19 (D1). Allow two hours, including the
checks. The checklist's section L has each click.

1. Go or no-go confirmed (D3).
2. Fresh backup.
3. Site agent off.
4. Home: page template changed, new content pasted in.
5. Old `/compliance-matrix/` page to Draft; redirects added.
6. Default studio template pointed at CM Page's web template (Access
   Denied and Page Not Found show their content).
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
| `/#/functions/<id>`, `/#/deadlines`, `/#/directory?person=`, `/#/functions?q=` and the other old screens | They already open Home. The new Home reads the `#/...` part and opens the matching new page. Covered by automated tests. |
| `/compliance-matrix/` and `/compliance-matrix`, with or without `#/...` (and `/Compliance-Matrix/`, where the `Home` web template sends people) | The old page is set to Draft, and redirects send the address to `/`, status 302 until the rollback window closes, then 301. The browser keeps the `#/...` part. |
| Calendar invites already sent from live | They link to the old app's address plus `#/functions/<id>`: covered by the two rows above. |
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

1. Home page: page template back to `Compliance Matrix`; paste back the
   backed-up page copy, JavaScript and CSS; permissions back.
2. Delete the launch-day `/compliance-matrix` redirects, then set the
   `/compliance-matrix/` page back to Published (root and English content
   page).
3. Live's Default studio template back to the `Home` web template, so
   Access Denied, Page Not Found and Default Offline Page forward to the
   old app as before launch.
4. The new pages back to Administrators only.
5. Menu: put back the links as they were.
6. Clear the cache; check `/` and an old deep link (`/#/functions/<id>`),
   signed in as someone who is not an administrator.
6. Tell users.

The shared header and footer keep the new Source after a rollback: the
old app at `/` does not use them, and the pages that do (sign-in, profile,
Access Denied) work with it. To restore the stock Header and Footer as
well, paste back their Source from the backup's `web-templates` folder.

CM Legacy and `ComplianceMatrix/CssUrl` stay (the old app reads its
stylesheet from there), and the Home-level `cm-matrix.css` stays in
Draft. The new pages stay built, so a
second launch repeats only section 5.3.

**One page broken:** set that page to Administrators only, and tell users
to use Home for that screen until it is fixed, or roll back fully.

**Data:** both the old app and the new pages read and write the same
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
   **Except the Header:** live runs on the older Power Pages data model,
   so a Header change is made in both `web-templates/header.liquid`
   (preview) and `web-templates/header-live.liquid` (live), and live gets
   `header-live.liquid`. Never paste the preview Header into live
   unchanged: its administrators query reads tables live does not have.
   A test fails if the two files differ anywhere but that query.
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
| Power Pages data model | enhanced (`powerpagecomponent`) | older (`adx_` tables) |
| Header template Source | `web-templates/header.liquid` | `web-templates/header-live.liquid` (same, except the administrators query) |
| Footer template Source | `web-templates/footer.liquid` | the same |
| Page template of the new pages | Default studio template | CM Page (live's Default studio template web template) |
| Old app records | none | `compliance-matrix-retired` (Draft), CM Legacy, `ComplianceMatrix/CssUrl`, `cm-matrix.js` (until April) |
| Default sign-in provider | as set on the preview | Microsoft Entra ID |
| `ComplianceMatrix/AssetVersion` | its own number | its own number |
| Power BI and link settings | defaults | live's |
| Site agent | off | off |

Everything else (page code, web files, the Footer Source, page
addresses, page permissions, Web API settings, `CacheMinutes`) is kept
the same. That includes the one-line custom JavaScript on Browse and Risk
and Reporting, if the preview needs it too (section 12).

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
| December 10 | Live backup (`LiveBackup-2026-12-10`) and checks B1 to B8. |
| **Launch: Friday, December 11** (done) | Staging and launch on live; see the checklist's Launch record. The plan had January 19. |
| Launch to mid-January (proposed) | Hypercare: daily check of flow runs and reported issues, including over winter break. Rollback possible (checklist section R). |
| Mid-January (proposed) | Rollback window closes. Redirects to 301. |
| Late February to end of March | **Freeze for the March assessment cycle:** no site changes except urgent fixes agreed with the CFO's office. |
| April | Retire the old app's records (after a final backup): the old page (now `compliance-matrix-retired`), CM Legacy and its `cm-matrix.css`, the setting `ComplianceMatrix/CssUrl`, the Draft Home-level `cm-matrix.css`, `cm-matrix.js` (under Home), the `Compliance Matrix` page template and web template, `CM Sign In` if live has it, the `Home` web template (once nothing uses it), and `deploy-cm.ps1`. Retire the old canvas app (Compliance Matrix 2.0), or leave it read-only with a banner. |

---

## 12. Open items for Ben

1. **Hand edits on the preview.** Known: the merged `.util`, `.lockup
   .unit` and font rules in `cm-matrix.css`; the `#cm-fn-rail` rule in
   Compliance Functions' custom CSS; the contact line in Getting
   started's page copy. Any others? Live is copied from the preview, so
   they carry over, but the repo needs them too.
2. **Browse and Risk and Reporting on the preview:** open `/browse/` and
   `/risk/` (with the slash) on the preview. If either shows its empty
   page instead of moving on, add the same one line of custom JavaScript
   as live (Browse `window.location.replace("/browse/functions/");`, Risk
   and Reporting `window.location.replace("/risk/gaps/");`), so the two
   sites stay the same.
3. **Hypercare end date:** confirm mid-January for closing the rollback
   window and changing the redirects to 301.

Settled before launch: live had the site agent on, with an unused bot (off on launch
day; the bot left as it is). The preview's Default studio template page template uses the
standard Default studio template web template, and live's copy of that
web template has the same Source, so CM Page uses it. Live's Default studio
template page template uses the `Home` web template
(section 6.5: CM Page from staging, repointed on launch day).
`/compliance-matrix/` is a web page (Draft plus redirects on
launch day). The action form pages skip the header's early data reads
(header batch 13, deployed to the preview before staging).
