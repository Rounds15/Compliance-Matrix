# Live deploy checklist: launching the new pages on the live site (Option A)

Follow this by hand, in order. Tick each box as you go and write the date
and anything unexpected in the margin. The reasons behind each step are in
`PROMOTION-PLAN.md` (section numbers in brackets).

**Sites.** Live = **Syracuse Compliance Matrix**
(syracuse-compliance-matrix.powerappsportals.com). Preview = **Compliance
Matrix Preview**. In Power Pages Management, check the **Website** column
on each record before you save it. If you are ever unsure which site a
record belongs to, stop.

**Ground rules**

- Copy page code, web files and template Source **from the preview site
  itself** (Edit code, or download the web file), not from email or the
  repo. That way your hand edits on the preview come along.
- No Dataverse table, column or record is created or changed by this
  checklist, and no flow is edited, turned off or re-pointed.
- Do not run `deploy-cm.ps1` against live from step S4 onward
  (plan section 5.2). Leave the script and its folder as they are.
- Staged pages on live write real data. Test changes only on the agreed
  test function (plan D4): ______________________

---

## P. Prepare (week of December 14)

- [ ] **P1. Hand edits.** List each file you have edited by hand on the
  preview and send them, so the repo matches. Known so far:
  - `cm-matrix.css` (CM Assets): the merged `.util`, `.lockup .unit` and
    font rules
  - Compliance Functions custom CSS: the `#cm-fn-rail` rule at the end
  - Getting started page copy: the contact line

  Others: ______________________
- [ ] **P2. Freeze the preview** from step S4 to launch: only fixes that are
  then copied to live the same day.
- [ ] **P3. SharePoint dataflows are off** (Power Apps > Dataflows).
- [ ] **P4. Decisions D1 to D4 made** (plan section 1).

---

## B. Back up live (week of January 4, before anything changes) [4]

Make a new folder: `C:\Users\bwrounds\PowerPages\LiveBackup-<date>`. Never
use the existing `ComplianceMatrix` folder.

- [ ] **B1. Note the website ID.** Power Pages Management > Websites >
  Syracuse Compliance Matrix: copy the record's ID. Live ID:
  ______________________
- [ ] **B2. Full download (read-only on the site).** In PowerShell:

  ```powershell
  pac auth list
  pac pages list
  ```

  Check the active environment and that the ID from B1 is listed against
  "Syracuse Compliance Matrix". Then:

  ```powershell
  cd C:\Users\bwrounds\PowerPages\LiveBackup-<date>
  pac pages download --path . --webSiteId <live ID> --modelVersion Enhanced
  ```

  Check: the folder now holds `web-templates`, `web-files`, `web-pages`
  and `sitesetting.yml`. **Never run `pac pages upload` from this folder.**
- [ ] **B3. Site settings.** Power Pages Management > Site Settings, filter
  Website = Syracuse Compliance Matrix > Export to Excel. Save in the
  folder. Write down these values (both sites):

  | Setting | Live | Preview |
  |---|---|---|
  | `Header/OutputCache/Enabled` | | |
  | `Footer/OutputCache/Enabled` | | |
  | `ComplianceMatrix/SiteNavigation` | | |
  | `ComplianceMatrix/AdminWebRole` | | |

- [ ] **B4. Website record and templates.** Websites > Syracuse Compliance
  Matrix: write down **Header Template**: ____________ and **Footer
  Template**: ____________. For each, and for the `Compliance Matrix` and
  `CM Sign In` templates, open Web Templates and paste the Source into a
  text file named after it. Then check (search the Source):
  - [ ] the header template contains `ComplianceMatrix/SiteCssUrl` and
    `ComplianceMatrix/SiteJsUrl`
  - [ ] `Compliance Matrix` contains `ComplianceMatrix/CssUrl`
  - [ ] Page Templates > `Compliance Matrix`: **Use Website Header and
    Footer** is unticked (so `/compliance-matrix/` does not use the site
    header)

  If any box is not true, stop and ask before going on.
- [ ] **B5. Home page.** Edit code on Home: copy the page copy, custom
  JavaScript and custom CSS into `home-copy.html`, `home.js`,
  `home.css`. Note its page template: ____________ and its permissions.
  Screenshot the page, signed in and signed out.
- [ ] **B6. Web files.** Web Files, filter Website = live. For each record
  whose name starts with `cm-` or `sherman-`, and each CSS file: open it,
  download the file (Notes or File Content), and note its parent page,
  partial URL and publishing state in `web-files.txt`.
- [ ] **B7. Menu, pages, redirects.** Screenshot Design Studio > Pages.
  Export Web Links (filter Web Link Set = the B3 navigation set),
  Redirects, Web Pages (name, partial URL, parent, page template,
  publishing state), Web Roles with their contacts, and Table Permissions.
- [ ] **B8. Name check** [6.3]. In the Web Pages export, look for these
  partial URLs under Home: `browse`, `risk`, `function`, `executive-team`,
  `definitions`, `print`, `getting-started`, `cm-assets`, `cm-legacy`,
  `cm-home-staging`. Any found: stop and ask. Also note whether
  `cm-vendor.js`, `cm-core.js`, `cm-ui.js`, `cm-block-s.png`,
  `cm-wordmark-knockout.svg`, `cm-favicon.png` or a `sherman-*.woff2`
  already exists on live.
- [ ] **B9. Site agent.** Design Studio > Set up > AI Assistance (Agents):
  live has one? ______ Turned on? ______
- [ ] **B10. Measure before.** Signed in, browser cache off (F12 >
  Network > Disable cache), note load times of `/` and
  `/compliance-matrix/`.

---

## S. Stage on live (weeks of January 4 and 11) [5]

After each step, run its check. If a check fails, undo that step from the
backup and stop.

### S1. Settings and permissions [7]

- [ ] Create these site settings on live (Website = Syracuse Compliance
  Matrix). **Create PreviewBanner first.**

  | Name | Value |
  |---|---|
  | `ComplianceMatrix/PreviewBanner` | `off` |
  | `ComplianceMatrix/AssetVersion` | `1` |
  | `ComplianceMatrix/CacheMinutes` | `5` |

- [ ] Compare each `Webapi/<table>/fields` on live with the preview's
  (README "Site settings"). Add to live's value any column it lacks (for
  example `su_governingbody`, `su_photo`). Do not remove any.
- [ ] Compare live's Table Permissions with the preview's list (README
  "Table permissions"). For a table the new pages read that live has no
  permission for, add one with **Read** only, for the same web roles.
  Do not change live's existing permissions.
- [ ] Check live has `ComplianceMatrix/Backend` = `dataverse`, the
  `Flow/Action`, `Flow/Calendar` and `Flow/DirectoryCreate` settings, and
  the page `/cm-action/` with the CM Portal Action form. Change nothing.

  **Check:** `/compliance-matrix/` and Home look and work as before.

### S2. CM Legacy: move the old styles and script out of the way [6.1]

- [ ] Create a web page **CM Legacy**, partial URL `cm-legacy`, parent
  Home, page template as the preview's CM Assets page, published, **Hide
  from navigation**, permissions as live's Home.
- [ ] Create three web files under CM Legacy, uploading the files saved in
  B6:

  | Name and partial URL | File |
  |---|---|
  | `cm-matrix.css` | live's old `cm-matrix.css` |
  | `cm-site.css` | live's old `cm-site.css` |
  | `cm-site.js` | live's old `cm-site.js` |

  Check each opens: `/cm-legacy/cm-matrix.css`, `/cm-legacy/cm-site.css`,
  `/cm-legacy/cm-site.js`.
- [ ] Set (create or edit) these site settings:

  | Name | Value |
  |---|---|
  | `ComplianceMatrix/CssUrl` | `/cm-legacy/cm-matrix.css` |
  | `ComplianceMatrix/SiteCssUrl` | `/cm-legacy/cm-site.css` |
  | `ComplianceMatrix/SiteJsUrl` | `/cm-legacy/cm-site.js` |

- [ ] Clear the cache (`/_services/about` > Clear cache).

  **Check:** `/compliance-matrix/` and Home look as before. F12 > Network:
  the three files load from `/cm-legacy/`.
- [ ] Set the Home-level `cm-matrix.css` and `cm-site.css` records to
  **Draft** (keep them). Clear the cache.

  **Check:** again as above, and View source on Home shows no
  `/cm-matrix.css` or `/cm-site.css` link.

### S3. Header and footer router [5.2]

- [ ] If B3 shows `Header/OutputCache/Enabled` or
  `Footer/OutputCache/Enabled` not `false` on live, set both to `false`
  for staging.
- [ ] Create web template **CM Pages Header**: Source = the preview's
  `Header` template Source (copy from the preview's Web Templates).
- [ ] Create web template **CM Pages Footer**: Source = the preview's
  `Footer` template Source.
- [ ] Create web template **CM Header Router** with this Source, replacing
  `CM Site Header` with the B4 header name if it differs:

  ```liquid
  {% assign p = request.path | downcase %}
  {% if p contains '/browse/' or p contains '/risk/' or p contains '/function/' or p contains '/executive-team/' %}{% include 'CM Pages Header' %}
  {% elsif p contains '/definitions/' or p contains '/print/' or p contains '/getting-started/' or p contains '/cm-home-staging/' %}{% include 'CM Pages Header' %}
  {% else %}{% include 'CM Site Header' %}{% endif %}
  ```

- [ ] Create web template **CM Footer Router**: the same, with `CM Pages
  Footer` and `CM Site Footer` (or the B4 footer name).
- [ ] Websites > Syracuse Compliance Matrix: Header Template = `CM Header
  Router`, Footer Template = `CM Footer Router`. Clear the cache.

  **Check:** Home, Profile and `/compliance-matrix/` look exactly as
  before, signed in and signed out. If not, set the two fields back to
  the B4 values and stop.

### S4. Web files [6.1]

Download each from the preview (open the record > Notes or File Content)
and upload to live. If B8 found one already on live, compare first; keep
live's if identical, otherwise ask.

- [ ] Create a web page **CM Assets**, partial URL `cm-assets`, settings
  as on the preview (hidden from navigation).
- [ ] Under **Home**: `cm-vendor.js`, `cm-core.js`, `cm-ui.js`,
  `cm-block-s.png`, `cm-wordmark-knockout.svg`, and the eight
  `sherman-*.woff2` files.
- [ ] Under **CM Assets**: `cm-matrix.css`, `cm-favicon.png`.
- [ ] **`cm-site.js`:** open live's existing Home-level `cm-site.js`
  record (the old one, now also saved under CM Legacy) and upload the
  preview's `cm-site.js` into it. Keep it published.
- [ ] Clear the cache.

  **Check:** `/compliance-matrix/` and Home still look and work as before
  (they now read `/cm-legacy/`). Each new file opens at its address.

### S5. Pages, restricted to administrators [5.2, 6.3]

For each page, match the preview's page: name, partial URL, parent, page
template, page copy, custom JavaScript and custom CSS (Edit code on the
preview, copy each part across). **Permissions: Administrators only**,
for each, until launch day.

- [ ] Browse (`/browse/`) and its pages: Compliance Functions
  (`functions`), Deadlines (`deadlines`), Directory (`directory`)
- [ ] Risk and Reporting (`/risk/`) and its pages: Gap Tracker (`gaps`),
  Risk Dashboard (`dashboard`), Reports (`reports`), Flagged for Review
  (`flags`)
- [ ] Executive Team (`/executive-team/`)
- [ ] Function Detail (`/function/`)
- [ ] Definitions (`/definitions/`)
- [ ] Printable summary (`/print/`)
- [ ] Getting started (`/getting-started/`)
- [ ] **Staged Home:** a page **CM Home Staging**, partial URL
  `cm-home-staging`, hidden from navigation, with the preview Home's page
  template, page copy, JavaScript and CSS.
- [ ] Redirects (Power Pages Management > Redirects, Website = live), as
  on the preview: `/browse/` to `/browse/functions/`, `/risk/` to
  `/risk/gaps/`.
- [ ] Menu: in the navigation set from B3, add the pages in the preview's
  order. Leave the old Compliance Matrix link.
- [ ] Clear the cache.

  **Check as someone who is not an administrator:** the menu, Home and
  `/compliance-matrix/` look as before; `/browse/functions/` shows Access
  Denied.

### S6. Test on live as an administrator

- [ ] No preview banner on any new page.
- [ ] Each new page loads with data, and F12 > Console shows no errors.
- [ ] `/cm-home-staging/` shows the Matrix home (its Home links go to the
  old Home until launch: expected).
- [ ] On the test function only: complete and reverse a deadline, flag and
  clear, log a gap and close it, edit a field and put it back, Add to my
  calendar. Check the flow runs in Power Automate succeeded.
- [ ] A printable summary, the Full matrix download, Open in Power BI.
- [ ] `/compliance-matrix/` still works for you and for a non-admin.
- [ ] Measure: `/browse/functions/`, `/function/?id=<test id>` and
  `/cm-home-staging/` with the cache off. Note the times.

---

## G. Go or no-go (Thursday, January 14)

- [ ] S6 passed. Open issues: ______________________
- [ ] Launch time confirmed: Tuesday, January 19, ______ am
- [ ] Sign-off person and rollback caller (D3): ______________________
- [ ] Announcement email drafted.

---

## L. Launch day [5.3, 8.1]

Write the time against each step.

- [ ] **L1.** Fresh backup: repeat B2, B3, B5 into a new dated folder.
- [ ] **L2.** Site agent off (if B9 found one).
- [ ] **L3.** Web Pages > Compliance Matrix (`/compliance-matrix/`):
  Publishing State = **Draft**. Then Redirects > New, twice:
  `/compliance-matrix/` to `/` and `/compliance-matrix` to `/`, status
  302, Website = live.
- [ ] **L4.** Home: Edit code, paste in the page copy, JavaScript and CSS
  from CM Home Staging (copy from live's CM Home Staging, not the
  preview). Set Home's page template to match CM Home Staging. Keep
  Home's permissions.
- [ ] **L5.** Websites > Syracuse Compliance Matrix: Header Template =
  `CM Pages Header`, Footer Template = `CM Pages Footer`.
- [ ] **L6.** If B3 showed different output cache values on the preview,
  set live's `Header/OutputCache/Enabled` and
  `Footer/OutputCache/Enabled` to the preview's.
- [ ] **L7.** Permissions: Browse, Compliance Functions, Deadlines,
  Directory, Risk and Reporting, Gap Tracker, Executive Team, Function
  Detail, Definitions, Printable summary, Getting started: as on the
  preview (Authenticated Users and Administrators). Risk Dashboard,
  Reports, Flagged for Review: stay Administrators.
- [ ] **L8.** Menu: remove the old Compliance Matrix link; check the order
  matches the preview.
- [ ] **L9.** Raise `ComplianceMatrix/AssetVersion` by one. Clear the
  cache.
- [ ] **L10. Warm-up** [8.2]. As an administrator, then as someone who is
  not, open once each: Home, Compliance Functions, a Function Detail,
  Deadlines, Directory, Executive Team, Gap Tracker, Risk Dashboard,
  Reports, Flagged for Review, Definitions, Getting started, a printable
  summary. Then reopen three and check they are quick.

---

## C. Launch-day checks [8.4]

Two accounts: A = administrator, N = not. Write the time and result.

| # | Check | A | N |
|---|---|---|---|
| C1 | Sign in and sign out | | |
| C2 | No preview banner; tab shows the Block S | | |
| C3 | Each page loads with data, no console errors | | |
| C4 | Menu: N does not see Risk Dashboard, Reports, Flagged for Review; opening one by address shows Access Denied | | |
| C5 | Quick search finds a function and a page | | |
| C6 | Test function: complete and reverse a deadline | | |
| C7 | Test function: flag for review and clear | | |
| C8 | Test function: log a gap, close and reopen it | | |
| C9 | Test function: edit a field, save, put it back | | |
| C10 | Add to my calendar | | |
| C11 | A printable summary; the Full matrix download | | |
| C12 | Open in Power BI | | |
| C13 | Old links: `/compliance-matrix/`, `/compliance-matrix/#/functions/<id>`, `/compliance-matrix/#/deadlines`, an old calendar invite | | |
| C14 | A new person in Directory (DirectoryCreate) | | |
| C15 | Power Automate: no failed runs since L1 | | |
| C16 | A recent Deadline Reminders email link opens the right page | | |

- [ ] **Go:** send the announcement. **Rollback:** section R.

---

## R. Rollback (about 15 minutes) [9]

- [ ] **R1.** Websites > Syracuse Compliance Matrix: Header Template and
  Footer Template back to the B4 values.
- [ ] **R2.** Home: paste back `home-copy.html`, `home.js`, `home.css`
  from the L1 backup; page template and permissions back.
- [ ] **R3.** Delete the two `/compliance-matrix` redirects; Compliance
  Matrix page back to **Published**.
- [ ] **R4.** The new pages back to Administrators only.
- [ ] **R5.** Menu: put the old Compliance Matrix link back.
- [ ] **R6.** Output cache settings back to the L1 values; clear the cache.
- [ ] **R7.** Check as N: Home, `/compliance-matrix/`,
  `/compliance-matrix/#/functions/<id>`.
- [ ] **R8.** Tell users. Leave CM Legacy, the new web files and the new
  pages in place.

---

## A. After launch [10]

- [ ] Daily to mid-February: Power Automate run history and reported
  issues.
- [ ] Mid-February: change the two `/compliance-matrix` redirects to 301.
- [ ] Each later change: preview first, then copy from the preview to live,
  raise AssetVersion if a web file changed, clear the cache, warm up the
  changed pages, run the batch's checks, add a deploy log line.
- [ ] Monthly: download both sites into dated folders and compare (plan
  10.3).
- [ ] Late February to end of March: freeze.
- [ ] April: final backup, then retire `/compliance-matrix/`, CM Legacy,
  the old templates, the routers, the Draft Home-level `cm-matrix.css`
  and `cm-site.css`, `cm-matrix.js` and `deploy-cm.ps1`. Retire the canvas
  app (or leave it read-only with a banner).
