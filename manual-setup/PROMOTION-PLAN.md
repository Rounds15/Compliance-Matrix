# Compliance Matrix: plan for replacing the live site with the preview

**Status:** draft for review with the CFO's office. Writing this plan
changes nothing on either site. Nothing in it happens until the decisions
in section 1 are made and the plan is approved.

**Sites**

| | Name | Address |
|---|---|---|
| Live today | Syracuse Compliance Matrix | syracuse-compliance-matrix.powerappsportals.com |
| Replacement | Compliance Matrix Preview | the preview site's own address |

Both sites are in the same Power Platform environment and read the same
Dataverse tables.

---

## 1. Decisions needed before anything happens

| # | Decision | Recommendation |
|---|---|---|
| D1 | Which option: rebuild the pages on the live site (Option A), or make the preview the live site (Option B). See section 3. | **Option B**, if IT can update the sign-in settings in time (section 3). Otherwise Option A. |
| D2 | **When the Matrix moves from SharePoint lists to Dataverse.** The new pages draw Compliance Functions and Function Detail straight from Dataverse, so they need Dataverse to be the system of record. Live reads the SharePoint lists today, and the preview reads a Dataverse copy that the dataflows refresh from SharePoint. | Do the Dataverse cutover (`docs/DATAVERSE-MIGRATION.md`, section 11) **one to two weeks before** the page switch, on the current live site, so the two changes are tested apart. |
| D3 | The launch date, against the January rollout date. | Section 6. |
| D4 | The sign-off items in section 2 (marked **Sign-off**). | Approve each, or ask for live's behavior to be kept. |
| D5 | Who signs off on launch day, and who can call a rollback. | One person from the CFO's office and Ben. |

---

## 2. What changes for users

Grouped by what a person notices. Items marked **Sign-off** need approval
before launch. The full list, page by page, is in `README.md` under
"Differences from live".

### 2.1 Addresses and navigation

- **Each screen has its own address.** Live is one page at
  `/compliance-matrix/` with screens after `#/`. The new site has one page
  per screen, with the Matrix home at the site's Home page (`/`):

  | Screen | Live | New |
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

  Old links keep working (section 5).
- **Reporting is renamed Reports** in the menu, heading and backbar. The
  menu heading stays "Risk and Reporting". **Sign-off.**
- **Filters stay in the address** on Compliance Functions, Deadlines,
  Directory, Executive Team, Gap Tracker and Reports. Back, a reload or a
  shared link opens the same view. Live forgets them when you leave the
  screen. **Sign-off** (Deadlines, Directory, Executive Team, Gap Tracker,
  Reports).
- Back and Forward in the browser move between screens, because each
  screen is its own page.

### 2.2 Access to the administrators' pages

- **Risk Dashboard, Reports and Flagged for Review are restricted pages.**
  People who are not administrators no longer see them in the menu, and
  opening one by its address shows Power Pages' standard Access Denied
  page, in Power Pages' own wording, in place of live's "Administrator
  access required" message. **Sign-off.**
- An administrator using View as still sees live's "Administrator access
  required" message on those pages.

### 2.3 Look and reading

- **Text sizes follow the Syracuse Digital Design System scale.** Body and
  table text is 14px at the smallest; some of live's text is 13px. Menu
  text is 14px (live 15px). A few cards are slightly taller, and long
  function names in the Deadlines calendar are cut off a little sooner.
  **Sign-off.**
- **Pages show their headings and filters while the data loads**, in
  place of live's full-page loading screen.
- Tablets between 701px and 900px wide show the function list. On live
  these widths show no rows (a live bug, fixed on the new site).
- On phones, the navy strip at the top wraps onto two lines in place of
  scrolling sideways.

### 2.4 Content details

- **Compliance Functions shows the first Compliance Owner in a set
  order** (the first Primary by name) when a function has more than one.
  Live's choice has no set order. **Sign-off.**
- Function Detail reloads after Save changes, Create function, Flag for
  review, Log a gap and Clear flag. The confirmation stays on screen.
- Reports names the Dataverse tables in its subtitle and in Datasets and
  connection.

### 2.5 What does not change

- Sign-in with your Syracuse account, the data, who owns what, and what
  each role can change.
- The flows behind the pages: the new site calls them the same way as live
  (checked by an automated test on each build).

---

## 3. Options

### Option A: rebuild the pages on the live site

Create the new pages, web files and templates on the live site, following
`DEPLOY-CHECKLIST.md`, while they are open to administrators only. On
launch day, open them to everyone and turn `/compliance-matrix/` into a
redirect.

| Pros | Cons and risks |
|---|---|
| Same address, sign-in, web roles, table permissions, registered flows and site settings. No change for IT. | About 13 pages and their files pasted by hand onto the production site, over several sessions. A paste mistake is a production mistake. |
| No site restart. | Live's Header, Footer and Home page are replaced. Live's own web files (`cm-matrix.css` and others) share names with the new ones, so the deploy script and the new files need care to avoid overwriting each other. |
| | The new pages cannot be tested under real load until launch. |
| | Rollback means pasting live's old Home, Header and Footer back and removing the redirect, from a backup taken first. |

### Option B: make the preview the live site (recommended)

Keep both sites as they are, and swap their addresses in the Power
Platform admin center: live moves to a new address (for example
`syracuse-compliance-matrix-previous`), and the preview takes
`syracuse-compliance-matrix`. Before the swap, the preview is switched from
its read-only test settings to live's settings (section 4).

| Pros | Cons and risks |
|---|---|
| The site that goes live is the one already built and tested, unchanged. | **Sign-in must be updated by IT:** each site's Microsoft Entra sign-in settings list the site's address, so both sites' redirect addresses change. Ask IT early; sign-in fails until this is done. |
| The old site stays intact at its new address, so **rollback is the same swap in reverse**, with no pasting. | **Short outage:** each address change restarts that site. Plan a one-hour window outside working hours. |
| No pasting on the production site. | When live's address is released, it is free for a few minutes until the preview takes it. Do the two changes back to back. |
| | **The preview must be a production site, not a trial.** Power Pages trial sites in a production environment expire after 90 days. Check its type in the admin center and convert it before launch (needs a Power Platform administrator and Power Pages capacity). |
| | The preview's website ID differs from live's, so anything tied to live's site record moves: web role members, the cloud flows registered on the site, site settings, the access list, and the deploy script's target. Section 4 lists each one. |

**Why B:** it puts the tested site in front of people unchanged, and it
gives the shortest and safest rollback. Choose A if IT cannot update the
sign-in settings, or convert the preview to production, before the launch
date.

---

## 4. Settings to fill in

### 4.1 Flows

From the README's promotion notes. The code calls each flow the same way
as live, so each needs only its site setting filled in and, for flows
called through the site, the flow added to the site (Design Studio > Set
up > Cloud flows) with live's web roles.

With the Dataverse backend (decision D2):

| Flow | Site setting | Value |
|---|---|---|
| CM - Process portal action | `ComplianceMatrix/Flow/Action` | the flow's address, as on the site that uses it today |
| CM - Add to calendar | `ComplianceMatrix/Flow/Calendar` | the flow's address |
| CM - Read list, CM - Write (members), CM - Write (administrators), CM - Find person | `Flow/Read`, `Flow/Write`, `Flow/AdminWrite`, `Flow/FindPerson` | leave empty: SharePoint backend only |

Flows no page calls, which run in Dataverse:

| Flow | What to do |
|---|---|
| CM - Directory Auto-Create (via CM - Link directory to contact, and CM - Link existing sign-ins) | `ComplianceMatrix/Flow/DirectoryCreate` holds its address. The link flows read the first setting with that name, on any site, so **keep exactly one copy**, on the site that is live. With Option B, create it on the preview and delete it from the old site in the same sitting. |
| CM - Link contact to directory, CM - Directory profile sync, CM - Sync directory from M365 | Nothing: no site setting. |
| Deadline Reminders (live, not in this repo) | Check its email links (section 5) and, with the Dataverse cutover, rebuild it on Dataverse. |

### 4.2 Site settings and site records (Option B: on the preview)

| Item | Preview today | At launch |
|---|---|---|
| `ComplianceMatrix/Backend` | `dataverse` | `dataverse` |
| `ComplianceMatrix/PreviewBanner` | `on` | `off` (removes the banner, and the "preview site" message on refused changes) |
| `ComplianceMatrix/Flow/Action`, `Flow/Calendar` | empty | section 4.1 |
| `ComplianceMatrix/Flow/DirectoryCreate` | not present | section 4.1 |
| `ComplianceMatrix/PowerBIUrl`, `PowerBIEmbedUrl`, `ReportConcernUrl`, `ComplianceHomeUrl`, `PoliciesUrl` | defaults | live's values |
| `ComplianceMatrix/AdminWebRole`, `AssetVersion`, `CacheMinutes` | as set | keep |
| Table permissions | Read only | live's permissions, including the write access the CM Portal Action form needs (`docs/DATAVERSE-MIGRATION.md`, section 5) |
| CM Portal Action basic form | none | as live has it (section 8 of the migration guide) |
| Web roles | Administrators | the same people as live's Administrators role |
| Site visibility (access list) | private, testers | as live |
| Sign-in (Entra ID) redirect address | the preview's address | `syracuse-compliance-matrix.powerappsportals.com` (IT) |
| Site type | check: trial or production | production |
| Redirects | `/browse/`, `/risk/` | add those in section 5 |

With Option A, the same settings are already on live; add only the
redirects in section 5.

---

## 5. Old links

| Old link | Where it comes from | How it keeps working |
|---|---|---|
| `/compliance-matrix/` and `/compliance-matrix` | bookmarks, Teams and SharePoint links, emails | **New Redirects** on the live site (Power Pages Management > Redirects): each to the Home page, status 302 during the rollback window, then 301. |
| `/compliance-matrix/#/functions/<id>`, `#/deadlines`, `#/directory?person=`, `#/functions?q=` and the other screens in section 2.1 | bookmarks, Deadline Reminders emails, shared links | The redirect keeps the `#/...` part, and the Home page then opens the matching new page. Covered by automated tests. |
| Calendar invites sent from live | the CM - Add to calendar flow (Dataverse only) | They link to `<page>#/functions/<id>`. Those from live's `/compliance-matrix/` open the function through the redirect above. Live reads SharePoint today, so few or none are expected. Downloaded calendar files (ICS) carry no links. |
| **Calendar invites sent from the new site** | the same flow, from Function Detail or Deadlines | **Fix before launch.** The link is the page's address plus `#/functions/<id>`. From Function Detail it opens the right function. From Deadlines it opens Deadlines, because only the Home page forwards `#/` links today. The fix is a small change to `cm-ui.js` so each Matrix page forwards them. No flow change is needed. |
| The canvas app's own links | Compliance Matrix 2.0 | Not affected: they open the canvas app. |
| The preview's address | testers | Option B: it stops working once the preview takes live's address. Tell the testers. |

---

## 6. Timeline (proposed: confirm against the January rollout date)

| When | What |
|---|---|
| Weeks of Dec 7 and Dec 14 | Review this plan with the CFO's office. Decide D1 to D5. Ask IT about the Entra sign-in change and the preview's site type, and check Power Pages capacity. Fix the calendar link forwarding (section 5) and test it on the preview. |
| Winter break | No changes on either site. |
| Week of Jan 4 | Dataverse cutover rehearsal (migration guide, section 11, "Before"). Collect live's site settings, web role members and registered flows. Draft the launch-day announcement. |
| Week of Jan 11 | **Dataverse cutover** on the current live site (migration guide, "Cutover day"). Watch it for a week. |
| Week of Jan 18 | Prepare the preview's settings (section 4.2) while it stays private. Run the launch-day checks on the preview as far as they apply. Go or no-go meeting two working days before launch. |
| **Launch: week of Jan 25**, early morning | Option B swap, or Option A switch-over, then the launch-day checklist (section 8). Announce. |
| Launch to mid-February | Hypercare: daily checks of flow runs and reported issues. Rollback possible. Old site kept intact. |
| Mid-February | Rollback window closes. Redirects move to 301. |
| Late February to end of March | **Freeze for the March assessment cycle:** no site changes except urgent fixes agreed with the CFO's office. |
| April | Retire the old site (after a final backup), and retire the canvas app or leave it read-only with a banner. |

If the January rollout needs the new site earlier, the Dataverse cutover
and the launch can be one week apart at the least. Doing both on the same
day is possible but harder to roll back, so it is not recommended.

---

## 7. Rollback plan

**When to roll back:** sign-in fails for more than a few people, a page
does not load, changes fail to save, or data looks wrong, and it cannot be
fixed within two hours. The person named in D5 decides.

**Option B:**

1. Swap the addresses back in the admin center (the preview to its own
   address, the old site to `syracuse-compliance-matrix`). IT puts the
   Entra redirect addresses back.
2. Move `ComplianceMatrix/Flow/DirectoryCreate` back to the old site
   (one copy).
3. Clear the cache on both sites. Check sign-in and one page on the old
   site.
4. Tell users.

**Option A:**

1. Restore live's Home page, Header and Footer from the backup taken
   before launch, and delete the `/compliance-matrix/` redirects.
2. Set the new pages back to Administrators only.
3. Clear the cache and check the old page.

**Data:** both sites read and write the same Dataverse tables, so changes
made on the new site stay after a rollback and need no clean-up.

**The Dataverse cutover** has its own rollback (turn the SharePoint side
back on), covered in the migration guide. Rolling back the page switch
does not undo it.

---

## 8. Launch-day checklist

Run with two accounts: one administrator, and one person who is not an
administrator. Note the time and result of each.

**Site and sign-in**

1. `syracuse-compliance-matrix.powerappsportals.com` opens the new Home.
   No preview banner.
2. Sign in and sign out work for both accounts.
3. F12 > Console on each page: no red errors.

**Pages**

4. Each page in section 2.1 loads with data: Home, Compliance Functions,
   Function Detail, Deadlines, Directory, Executive Team, Gap Tracker,
   Risk Dashboard, Reports, Flagged for Review, Definitions.
5. The menu and the footer list the pages; the person who is not an
   administrator does not see Risk Dashboard, Reports or Flagged for
   Review, and their addresses show Access Denied.
6. Search (Ctrl K) finds a function and a page.

**Changes (agree a test function with the CFO's office first)**

7. Complete a deadline, then Reverse it.
8. Raise a flag, then resolve it.
9. Close a test gap, then reopen it.
10. Edit a function's description, then put it back.
11. Add to my calendar from Function Detail and from Deadlines: the
    invite arrives, and its link opens the function.

**Old links**

12. `/compliance-matrix/` and `/compliance-matrix` open the Home page.
13. `/compliance-matrix/#/functions/<a real id>` opens that function.
14. `/compliance-matrix/#/deadlines`, `#/directory`, `#/gaps` and
    `#/reporting` open the matching pages.
15. A link from a recent Deadline Reminders email opens its function.

**People and flows**

16. A test account with no Directory entry signs in: a Directory entry
    appears (CM - Directory Auto-Create), and only one site holds
    `ComplianceMatrix/Flow/DirectoryCreate`.
17. Power Automate run history for the flows in section 4.1: no failures
    since launch.
18. Reports: Open in Power BI opens the report; the Exports download.

**Close**

19. Go or roll back, decided by the person named in D5, with the results
    above recorded.

---

## 9. What this plan does not cover

- The design token pass 2 (spacing), which is separate and can follow
  after the March freeze.
- Rebuilding the Deadline Reminders flow, Power BI reports and intake
  flows on Dataverse: these are part of the Dataverse cutover.
