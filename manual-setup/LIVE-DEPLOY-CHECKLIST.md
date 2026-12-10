# Live deploy checklist (Option A)

Follow in order, by hand. Tick each box; note the date and anything
unexpected. Reasons are in `PROMOTION-PLAN.md` (section numbers in
brackets).

**Sites.** Live = **Syracuse Compliance Matrix**
(syracuse-compliance-matrix.powerappsportals.com). Preview = **Compliance
Matrix Preview**. In Power Pages Management, check the **Website** column
before each save. If unsure which site a record belongs to, stop.

**Ground rules**

- Copy page code, web files and template Source **from the preview site
  itself** (Edit code, or download the web file), so your hand edits come
  along.
- No Dataverse table, column or record is created or changed, and no flow
  is edited, turned off or re-pointed.
- Do not run `deploy-cm.ps1` against live from step S1 onward [5.2].
- Staged pages on live write real data. Test changes only on the agreed
  test function (D4): ______________________

**What live is today** (from Ben's checks):

- Home (`/`) is the old app: page template `Compliance Matrix`, Use
  Website Header and Footer unticked, so people using the app do not see
  the shared Header and Footer.
- `/compliance-matrix/` is also a web page showing the old app.
- A web template named `Home` holds only
  `<script>window.location.replace('/Compliance-Matrix/');</script>`: any
  page drawn with it sends the visitor to the old page. B7 finds where it
  is used. It is not edited or deleted by this checklist.

---

## P. Prepare (week of December 14)

- [ ] **P1.** Send any preview files you have edited by hand. Known: the
  merged rules in `cm-matrix.css`; the `#cm-fn-rail` rule in Compliance
  Functions' custom CSS; the Getting started contact line.
  Others: ______________________
- [ ] **P2.** Freeze the preview from S1 to launch (fixes only, copied to
  live the same day).
- [ ] **P3.** SharePoint dataflows are off (Power Apps > Dataflows).
- [ ] **P4.** Decisions D1 to D4 made [1].

---

## B. Back up and look (week of January 4, before any change) [4]

New folder: `C:\Users\bwrounds\PowerPages\LiveBackup-<date>`. Never the
existing `ComplianceMatrix` folder.

- [ ] **B1. Website ID.** Websites > Syracuse Compliance Matrix: copy the
  record's ID: ______________________
- [ ] **B2. Full download (read-only on the site).**

  ```powershell
  pac auth list
  pac pages list
  ```

  Check the ID from B1 is listed against "Syracuse Compliance Matrix".

  ```powershell
  cd C:\Users\bwrounds\PowerPages\LiveBackup-<date>
  pac pages download --path . --webSiteId <live ID> --modelVersion Enhanced
  ```

  **Never run `pac pages upload` from this folder.**
- [ ] **B3. Site settings.** Site Settings, filter Website = live > Export
  to Excel, save in the folder. Note:

  | Setting | Live | Preview |
  |---|---|---|
  | `Header/OutputCache/Enabled` | | |
  | `Footer/OutputCache/Enabled` | | |
  | `ComplianceMatrix/SiteNavigation` | | |
  | `ComplianceMatrix/AdminWebRole` | | |

- [ ] **B4. Header, footer and old template.** Websites > Syracuse
  Compliance Matrix: **Header Template** = ____________, **Footer
  Template** = ____________. Paste the Source of those two, and of
  `Compliance Matrix`, `CM Sign In` and `Home`, into text files. Check:
  - [ ] `Compliance Matrix` contains `ComplianceMatrix/CssUrl`
  - [ ] the header contains `ComplianceMatrix/SiteCssUrl` and
    `ComplianceMatrix/SiteJsUrl`

  If either is not true, stop and ask.
- [ ] **B5. Home.** Note its page template (`Compliance Matrix`) and
  permissions. Edit code: copy the page copy, custom JavaScript and custom
  CSS into `home-copy.html`, `home.js`, `home.css` (some may be empty).
  Screenshot it signed in and signed out.
- [ ] **B6. Web files.** Web Files, filter Website = live. For each `cm-*`,
  `sherman-*` and CSS file: download it, and note its parent page, partial
  URL and publishing state in `web-files.txt`. Note whether any of these
  already exist: `cm-vendor.js`, `cm-core.js`, `cm-ui.js`, `cm-block-s.png`,
  `cm-wordmark-knockout.svg`, `cm-favicon.png`, `sherman-*.woff2`.
- [ ] **B7. Pages, page templates, redirects, menu.**
  - [ ] Export Web Pages (name, partial URL, parent, page template,
    publishing state), Redirects, Web Links (the B3 navigation set), Web
    Roles with members, and Table Permissions. Screenshot Design Studio >
    Pages.
  - [ ] **The `/compliance-matrix/` page** (Web Pages, partial URL
    `compliance-matrix`; there is a root page and an English content
    page). Note for each:

    | | Root page | English content page |
    |---|---|---|
    | Name | | |
    | Parent | | |
    | Page template | | |
    | Publishing state | | |
    | Permissions | | |

    Also confirm Redirects has nothing for `compliance-matrix` yet.
  - [ ] **Where the `Home` web template is used.** Page Templates, add the
    **Web Template** column (or open each): list each page template whose
    Web Template is `Home`. Then, in the Web Pages export, list each page
    using one of those page templates.

    | Page template using `Home` | Pages using it (name, partial URL, published?) |
    |---|---|
    | | |

    If `/` or `/compliance-matrix/` is in the right-hand column, stop
    and ask (B5 and the table above say they use `Compliance Matrix`).
  - [ ] **New addresses free:** no page under Home with partial URL
    `browse`, `risk`, `function`, `executive-team`, `definitions`,
    `print`, `getting-started`, `cm-assets`, `cm-legacy`,
    `cm-home-staging`. If one exists, stop and ask.
  - [ ] **Page templates:** on the preview, list the page template each
    new page uses (including Home and CM Assets), with its Web Template
    and Use Website Header and Footer. On live, Page Templates: confirm
    each name exists **with the same Web Template and the same tick**. If
    one is missing or differs, stop and ask. In particular, the page
    template Home moves to at L3 must **not** use the `Home` web template:
    Home would then send people to `/Compliance-Matrix/`, which L4
    redirects back to `/`, over and over.

    | Preview page template | Web template | Header and footer ticked? | Used by | Same on live? |
    |---|---|---|---|---|
    | | | | | |
    | | | | | |

  - [ ] **Pages that will show the new header from S4:** live pages whose
    page template has Use Website Header and Footer ticked. Expected:
    Sign in, Profile, Access Denied, Page Not Found, Search, `/cm-action/`,
    `/cm-action-done/`. Others: ______________________
- [ ] **B8. Site agent.** Design Studio > Set up > AI Assistance: live has
  one? ______ On? ______
- [ ] **B9. Measure before.** Signed in, F12 > Network > Disable cache:
  load time of `/`: ______

---

## S. Stage on live (weeks of January 4 and 11) [5]

Run each check before the next step. If a check fails, undo that step
from the backup and stop.

### S1. Settings [7]

- [ ] Create (Website = live), **PreviewBanner first**:

  | Name | Value |
  |---|---|
  | `ComplianceMatrix/PreviewBanner` | `off` |
  | `ComplianceMatrix/AssetVersion` | `1` |
  | `ComplianceMatrix/CacheMinutes` | `5` |

- [ ] Each `Webapi/<table>/fields`: add any column the preview's value has
  that live's lacks (for example `su_governingbody`, `su_photo`). Remove
  none.
- [ ] Table Permissions: for a table the new pages read that live has no
  permission for, add one with **Read** only, same web roles. Change no
  existing permission.
- [ ] Confirm, changing nothing: `ComplianceMatrix/Backend` = `dataverse`;
  `Flow/Action`, `Flow/Calendar`, `Flow/DirectoryCreate` set; `/cm-action/`
  has the CM Portal Action form.

  **Check:** the old app at `/` works as before.

### S2. CM Legacy [6.1]

- [ ] New web page **CM Legacy**: partial URL `cm-legacy`, parent Home,
  published, hidden from navigation, permissions as Home.
- [ ] Under CM Legacy, three web files from the B6 downloads:
  `cm-matrix.css`, `cm-site.css`, `cm-site.js` (same names as partial
  URLs). Check each opens at `/cm-legacy/<name>`.
- [ ] Site settings:

  | Name | Value |
  |---|---|
  | `ComplianceMatrix/CssUrl` | `/cm-legacy/cm-matrix.css` |
  | `ComplianceMatrix/SiteCssUrl` | `/cm-legacy/cm-site.css` |
  | `ComplianceMatrix/SiteJsUrl` | `/cm-legacy/cm-site.js` |

- [ ] Clear the cache (`/_services/about` > Clear cache).
- [ ] Set the Home-level `cm-matrix.css` and `cm-site.css` to **Draft**
  (keep the records). Clear the cache.

  **Check:** `/` looks and works as before; F12 > Network shows
  `cm-matrix.css` loading from `/cm-legacy/`. Sign in page looks as
  before.

### S3. New web files [6.1]

Download each from the preview and upload to live. If B6 found it already
on live, compare: keep live's if identical, otherwise ask.

- [ ] New web page **CM Assets**: partial URL `cm-assets`, as on the
  preview (hidden from navigation).
- [ ] Under **Home**: `cm-vendor.js`, `cm-core.js`, `cm-ui.js`,
  `cm-block-s.png`, `cm-wordmark-knockout.svg`, the eight
  `sherman-*.woff2`.
- [ ] Under **CM Assets**: `cm-matrix.css`, `cm-favicon.png`.
- [ ] **`cm-site.js`:** upload the preview's file into live's existing
  Home-level `cm-site.js` record.
- [ ] Clear the cache.

  **Check:** `/` works as before. Each new file opens at its address.

### S4. New header and footer [5.1, 5.2]

- [ ] If B3 shows different output cache values on the two sites, set
  live's `Header/OutputCache/Enabled` and `Footer/OutputCache/Enabled` to
  the preview's.
- [ ] Web Templates > the B4 header template (live): replace its Source
  with the preview's `Header` Source. Keep the name.
- [ ] The B4 footer template (live): replace its Source with the preview's
  `Footer` Source. Keep the name.
- [ ] Clear the cache.

  **Check:**
  - [ ] `/` (the old app) looks and works as before.
  - [ ] Each B7 page shows the new header and footer, no preview banner:
    - Sign in (signed out): header, Sign in link, footer
    - Profile: header with your name and Sign out
    - Access Denied (open a restricted page as a non-admin, after S5)
    - Page Not Found (open `/no-such-page/`), Search if live has it
  - [ ] Expected until launch: the header's Definitions link and the
    footer's Getting started link give non-admins Access Denied.

  If the old app is affected, paste the B4 Source back and stop.

### S5. Pages, Administrators only [5.1, 6.3]

For each page, match the preview: name, partial URL, parent, page
template, page copy, custom JavaScript, custom CSS. **Permissions:
Administrators only** until launch day.

- [ ] Browse (`browse`), with Compliance Functions (`functions`),
  Deadlines (`deadlines`), Directory (`directory`)
- [ ] Risk and Reporting (`risk`), with Gap Tracker (`gaps`), Risk
  Dashboard (`dashboard`), Reports (`reports`), Flagged for Review
  (`flags`)
- [ ] Executive Team (`executive-team`)
- [ ] Function Detail (`function`)
- [ ] Definitions (`definitions`)
- [ ] Printable summary (`print`)
- [ ] Getting started (`getting-started`)
- [ ] **CM Home Staging** (`cm-home-staging`), hidden from navigation,
  with the preview Home's page template, page copy, JavaScript and CSS.
- [ ] **Partial URL check, for each page above:** in Power Pages
  Management > Web Pages, the page appears twice (the root page and its
  English localized content page). Both have the same partial URL and
  parent, and the content page is published. Open the address to confirm.
- [ ] Redirects (Website = live): `/browse/` to `/browse/functions/`,
  `/risk/` to `/risk/gaps/`.
- [ ] Menu: add the pages to the B3 navigation set in the preview's
  order. Leave existing links.
- [ ] Clear the cache.

  **Check as a non-admin:** `/` and the menu as before;
  `/browse/functions/` shows Access Denied with the new header.

### S6. Test on live as an administrator

- [ ] No preview banner. Each new page loads with data; F12 > Console has
  no errors.
- [ ] `/cm-home-staging/` shows the new Home (its Home links go to the old
  app until launch: expected).
- [ ] Test function only: complete and reverse a deadline, flag and clear,
  log a gap and close it, edit a field and put it back, Add to my
  calendar. Power Automate shows the runs succeeded.
- [ ] From the old app at `/`: one action on the test function still saves
  (the action form now shows the new header). In F12 > Network, the save
  makes no `_api/su_` reads from the `cm-action` frame (the header skips
  its early reads there).
- [ ] A printable summary, the Full matrix download, Open in Power BI.
- [ ] Measure with the cache off: `/browse/functions/` ____,
  `/function/?id=<test id>` ____, `/cm-home-staging/` ____.

---

## G. Go or no-go (Thursday, January 14)

- [ ] S6 passed. Open issues: ______________________
- [ ] Launch: Tuesday, January 19, ______ am. Sign-off and rollback caller
  (D3): ______________________
- [ ] Announcement drafted.

---

## L. Launch day [5.3, 8.1]

Note the time against each step.

- [ ] **L1.** Fresh backup: repeat B2, B3, B5 into a new dated folder.
- [ ] **L2.** Site agent off (if B8 found one).
- [ ] **L3. Home.** Web Pages > Home (root and English content page):
  Page Template = the preview Home's (from B7, checked not to use the
  `Home` web template). Edit code: paste in the page copy, JavaScript and
  CSS from live's CM Home Staging. Keep Home's permissions.
- [ ] **L4. Old page `/compliance-matrix/`.**
  1. Web Pages > the `/compliance-matrix/` page: Publishing State =
     **Draft**, on the English content page and on the root page. Do not
     delete it.
  2. Redirects > New (Website = live, Status Code 302, Inbound URL as
     shown, Redirect URL `/`):
     - `/compliance-matrix/`
     - `/compliance-matrix`
  3. Clear the cache.
  4. Check in a private window, signed in as **N** (an administrator may
     still see a Draft page, if their role can preview unpublished
     content):
     - [ ] `/compliance-matrix/` lands on `/` with the new Home.
     - [ ] `/Compliance-Matrix/` (capital letters, where the `Home` web
       template sends people) lands on `/`. If it shows Page Not Found or
       the old app, add a third redirect with Inbound URL
       `/Compliance-Matrix/` and check again.
     - [ ] `/compliance-matrix/#/functions/<test id>` opens
       `/function/?id=<test id>` for the test function.
     - [ ] `/compliance-matrix/#/deadlines` opens Deadlines;
       `/compliance-matrix#/directory` opens Directory.
     - [ ] Each page in the B7 `Home` table (if any are published): it
       lands on `/` with the new Home, not the old app.

  The `Home` web template stays as it is: with the old page in Draft and
  the redirects in place, its script now ends on the new Home.
- [ ] **L5. Permissions:** Browse, Compliance Functions, Deadlines,
  Directory, Risk and Reporting, Gap Tracker, Executive Team, Function
  Detail, Definitions, Printable summary, Getting started: as on the
  preview. Risk Dashboard, Reports, Flagged for Review: stay
  Administrators.
- [ ] **L6. Menu:** order as on the preview; remove any old link to the
  app.
- [ ] **L7.** Raise `ComplianceMatrix/AssetVersion` by one. Clear the
  cache.
- [ ] **L8. Warm-up** [8.2]. As an admin, then a non-admin, open once:
  Home, Compliance Functions, a Function Detail, Deadlines, Directory,
  Executive Team, Gap Tracker, Risk Dashboard, Reports, Flagged for
  Review, Definitions, Getting started, a printable summary. Reopen three
  and check they are quick.

---

## C. Launch-day checks [8.4]

A = administrator, N = not. Note the time and result.

| # | Check | A | N |
|---|---|---|---|
| C1 | Sign in and sign out | | |
| C2 | No preview banner; tab shows the Block S | | |
| C3 | Each page loads with data, no console errors | | |
| C4 | N does not see Risk Dashboard, Reports, Flagged for Review; by address, Access Denied | | |
| C5 | Quick search finds a function and a page | | |
| C6 | Test function: complete and reverse a deadline | | |
| C7 | Test function: flag for review and clear | | |
| C8 | Test function: log a gap, close and reopen it | | |
| C9 | Test function: edit a field, save, put it back | | |
| C10 | Add to my calendar | | |
| C11 | A printable summary; the Full matrix download | | |
| C12 | Open in Power BI | | |
| C13 | Old links: `/#/functions/<id>`, `/#/deadlines`, `/compliance-matrix/#/functions/<id>`, `/Compliance-Matrix/`, an old calendar invite | | |
| C14 | A new person in Directory (DirectoryCreate) | | |
| C15 | Power Automate: no failed runs since L1 | | |
| C16 | A recent Deadline Reminders email link | | |

- [ ] **Go:** send the announcement. **Rollback:** section R.

---

## R. Rollback (about 15 minutes) [9]

- [ ] **R1. Home:** Page Template back to `Compliance Matrix`; paste back
  `home-copy.html`, `home.js`, `home.css` from the L1 backup;
  permissions as in B5.
- [ ] **R2. Old page `/compliance-matrix/`.**
  1. Redirects: delete the ones L4 added (`/compliance-matrix/`,
     `/compliance-matrix`, and `/Compliance-Matrix/` if added). Do this
     first, so the address reaches the page again.
  2. Web Pages > the `/compliance-matrix/` page: Publishing State back to
     the B7 value (Published), on the root page and the English content
     page.
  3. The `Home` web template and the pages in the B7 `Home` table need
     nothing: their script sends people to `/Compliance-Matrix/`, which
     is the old page again, as before launch.
- [ ] **R3.** The new pages back to Administrators only.
- [ ] **R4. Menu:** links back as in B7.
- [ ] **R5.** Clear the cache. Check as N in a private window: `/`,
  `/#/functions/<id>`, `/compliance-matrix/` and
  `/compliance-matrix/#/functions/<id>` open the old app.
- [ ] **R6.** Tell users.

The new header and footer can stay (the old app does not use them). To
put the old ones back too, paste the B4 Source into both templates. Leave
CM Legacy, the new web files and the new pages in place.

---

## A. After launch [10]

- [ ] Daily to mid-February: flow run history and reported issues.
- [ ] Mid-February: the `/compliance-matrix` redirects to 301.
- [ ] Each change: preview first, then copy from the preview to live;
  raise AssetVersion if a web file changed; clear the cache; warm up the
  changed pages; run the batch's checks; add a deploy log line.
- [ ] Monthly: download both sites into dated folders and compare [10.3].
- [ ] Late February to end of March: freeze.
- [ ] April: final backup, then retire any `/compliance-matrix/` page, CM
  Legacy, the `Compliance Matrix` page template and web template, `CM
  Sign In`, `cm-matrix.js`, the Draft Home-level `cm-matrix.css` and
  `cm-site.css`, and `deploy-cm.ps1`. Retire the canvas app (or leave it
  read-only with a banner).
