# Compliance Matrix Preview: manual setup

The Compliance Matrix rebuilt as separate Power Pages pages on the
**Compliance Matrix Preview** site, created by hand in Design Studio and
Power Pages Management. Plain browser JavaScript (htm instead of JSX), no
build step.

Everything here is for the preview site only. The live site
(syracuse-compliance-matrix.powerappsportals.com) is not touched. Both
sites share the same Dataverse tables, so on the preview every table
permission is Read only, every `ComplianceMatrix/Flow/*` setting is
empty, and registration is off.

Before you create anything, check that the website picker in Power Pages
Management (and the site name at the top of Design Studio) says
**Compliance Matrix Preview**.

```
manual-setup/
  web-files/        the shared web files (step 2)
  web-templates/    the site's Header and Footer templates (step 3)
  pages/<page>/     each page's page-copy.html, custom.js, custom.css
  Check-ManualSetup.ps1   run before you paste or upload anything
```

---

## Page list

| # | Page name | URL (partial URL) | Navigation | Parent page | Who can see it | Status |
|---|---|---|---|---|---|---|
| 1 | Home (the Matrix home) | `/` (the site's own Home page) | the site's root | none | unrestricted; signed-out visitors go to sign in | **ready** |
| 2 | Browse | `/browse/` (`browse`), sent on to `/browse/functions/` by a Redirect | Main navigation | Home | Authenticated Users, Administrators | **ready** (Redirect, plus one line of custom JavaScript: `pages/browse/custom.js`) |
| 3 | Compliance Functions | `/browse/functions/` (`functions`), `?q=&area=&domain=&risk=&status=&mine=1&lens=&page=` | Main navigation, under Browse | Browse | from Browse | **ready** (Liquid) |
| 4 | Deadlines | `/browse/deadlines/` (`deadlines`), `?scope=&view=&month=&q=&sort=&all=1` | Main navigation, under Browse | Browse | from Browse | **ready** (Liquid) |
| 5 | Directory | `/browse/directory/` (`directory`), `?q=&unit=&role=&sort=&view=&person=` | Main navigation, under Browse | Browse | from Browse | **ready** (Liquid) |
| 6 | Risk and Reporting | `/risk/` (`risk`) | Main navigation | Home | Authenticated Users, Administrators | **ready** (a Redirect to Gap Tracker, plus one line of custom JavaScript: `pages/risk-and-reporting/custom.js`) |
| 7 | Gap Tracker | `/risk/gaps/` (`gaps`), `?tab=closed&level=` | Main navigation, under Risk and Reporting | Risk and Reporting | from Risk and Reporting | **ready** (Liquid) |
| 8 | Compliance Risk Dashboard | `/risk/dashboard/` (`dashboard`) | Main navigation, under Risk and Reporting | Risk and Reporting | Administrators | **ready** (Liquid) |
| 9 | Reports | `/risk/reports/` (`reports`), `?tab=data` or `?tab=export` | Main navigation, under Risk and Reporting | Risk and Reporting | Administrators | **ready** (Liquid) |
| 10 | Flagged for Review | `/risk/flags/` (`flags`) | Main navigation, under Risk and Reporting | Risk and Reporting | Administrators | **ready** (Liquid); menu label Flagged Items |
| 11 | Executive Team | `/executive-team/` (`executive-team`), `?sort=port` | Main navigation | Home | Authenticated Users, Administrators | **ready** (Liquid) |
| 12 | Function Detail | `/function/?id=<function ID>` (`function`), `?new=1` for New function | Other pages | Home | Authenticated Users, Administrators | **ready** (Liquid) |
| 13 | Definitions | `/definitions/` (`definitions`) | Other pages | Home | Authenticated Users, Administrators | **ready** (Liquid) |
| 14 | Printable summary | `/print/` (`print`), `?fn=<function ID>`, `?person=<person ID>&details=1` or `?area=<risk area ID>` | Other pages | Home | Authenticated Users, Administrators | **ready** (new feature) |
| 15 | Getting started | `/getting-started/` (`getting-started`) | Other pages; linked from Home and the footer | Home | Authenticated Users, Administrators | **ready** (new feature) |

The addresses are also in `PAGES` at the top of the page shell in
`web-files/cm-ui.js`. Change both together.

There is no separate Compliance Matrix page: the Matrix home is the site's
own Home page. **When promoting to live:** the live Matrix home is still
`/compliance-matrix/`, so live needs a redirect from `/compliance-matrix/`
to `/` (Power Pages Management > Redirects), or bookmarks and the emails'
`/compliance-matrix/#/...` links stop working. The Home page forwards the
old `#/...` addresses once they arrive at `/`.

**Who can get in:** the site is private, so its access list (Design Studio
> Security > Site visibility) is what limits who can sign in. Pages use the
site's own Authenticated Users role, which Power Pages gives to each
signed-in contact; there is no separate testers role.

**Needs sign-off before live:** Risk Dashboard, Reports and Flagged for
Review are restricted pages here, so Power Pages leaves them out of the
menu for anyone who is not an administrator. Today's live menu shows all
four Risk and Reporting items to everyone (parity spec, open question 1).

---

## Design rules (Syracuse University Digital Design System)

These apply to the pages and files on the preview site.

- **Build with the DDS.** Use the Syracuse University Digital Design
  System's classes (`.button`, `.card`, `.table-simple`, `.eyebrow` and
  the like) and the tokens in section 2 of `cm-matrix.css`. Do not write
  colors, fonts or spacing as plain values: use `var(--su-blue)`,
  `var(--font-body)`, `var(--s-4)` and so on.
- **A DDS class that is not in the snapshot.** Section 3 of `cm-matrix.css`
  holds only the DDS rules the pages use today. If a page needs another
  one, copy its rule from the full DDS (`portal/src/styles/dds.css`,
  dds.min.css v1.10.0) into section 3 as is, and note it in the list
  below and in the change reply.
  Copied in from the full DDS so far: none.
- **Do not build pages with Design Studio's visual components.** Do not
  add sections, text, images, buttons, forms or lists from the Design
  Studio canvas. They bring the Power Pages theme's own markup and styles,
  not the DDS, and they land in the page copy next to `#cm-root`. Create
  each page with **+ Page**, then paste its three files in **Edit code**.
  The Design Studio theme settings (Styling) do not reach these pages
  either.
- **Checked before every upload.** `Check-ManualSetup.ps1` fails on a color
  value (`#hex`, `rgb()`, `rgba()`, `hsl()`) outside the token section of
  `cm-matrix.css`, or anywhere in the templates, the page files,
  `cm-core.js`, `cm-ui.js` or `cm-site.js`. It also fails when the
  separate-pages CSS sets a font or a margin, padding or gap without a
  token. The DDS snapshot (section 3) is copied as is, so it is not
  checked.

### Colors waiting for sign-off

The Matrix's own styles used these colors, which are not in the SU brand
palette. They are tokens now, with their old values, so nothing looks
different. Each has the closest brand or DDS color by value beside it, as a starting
point, not a recommendation for each row. Once you
approve, each `--cm-*` token can point at its brand color.

| Token | Value today | Nearest brand or DDS color |
|---|---|---|
| `--cm-amber-10` | `#FFF3E8` | DDS `#FFF4E6` |
| `--cm-amber-20` | `#FCF3DA` | DDS `#FFF4E6` |
| `--cm-amber-30` | `#F3D9C2` | DDS `#F8D7DA` |
| `--cm-amber-40` | `#E9C46A` | DDS `#B8BBC0` |
| `--cm-amber-50` | `#B34A00` | `--su-orange-dark` (`#D74100`) |
| `--cm-amber-60` | `#A93D06` | `--su-orange-dark` (`#D74100`) |
| `--cm-amber-70` | `#7C4008` | DDS `#721C24` |
| `--cm-blue-10` | `#C9D2E8` | DDS `#DFE1E3` |
| `--cm-blue-20` | `#C7D2EA` | DDS `#DFE1E3` |
| `--cm-blue-30` | `#C9D2E6` | DDS `#C6CACD` |
| `--cm-blue-40` | `#C5CEE4` | DDS `#C6CACD` |
| `--cm-blue-50` | `#AFC0E4` | DDS `#C6CACD` |
| `--cm-blue-60` | `#8FA0C6` | DDS `#A9ADB3` |
| `--cm-blue-70` | `#1F5FB8` | `--su-blue-light` (`#2B72D7`) |
| `--cm-blue-80` | `#173F9E` | `--su-blue-medium` (`#203299`) |
| `--cm-green-50` | `#14572C` | `--su-gray-dark` (`#404040`) |
| `--cm-neutral-10` | `#FAFBFD` | `--su-white` (`#FFFFFF`) |
| `--cm-neutral-100` | `#F4F6FA` | DDS `#F7F7F8` |
| `--cm-neutral-110` | `#FFF6EE` | DDS `#FFF4E6` |
| `--cm-neutral-120` | `#F2F4F8` | DDS `#F7F7F8` |
| `--cm-neutral-130` | `#EEF2FA` | DDS `#F7F7F8` |
| `--cm-neutral-140` | `#FDEFE7` | DDS `#FBECE6` |
| `--cm-neutral-150` | `#FBE9E9` | DDS `#FBECE6` |
| `--cm-neutral-160` | `#EEF1F6` | DDS `#F7F7F8` |
| `--cm-neutral-170` | `#EEF0F4` | DDS `#F7F7F8` |
| `--cm-neutral-180` | `#E6EEFB` | DDS `#E6E8EA` |
| `--cm-neutral-190` | `#E7EDF9` | DDS `#E6E8EA` |
| `--cm-neutral-20` | `#FFF7F7` | DDS `#F7F7F8` |
| `--cm-neutral-200` | `#E4F4E8` | DDS `#E6E8EA` |
| `--cm-neutral-210` | `#E3E6EC` | DDS `#E6E8EA` |
| `--cm-neutral-220` | `#E3E5EA` | DDS `#E2E4E6` |
| `--cm-neutral-230` | `#E2E5EA` | DDS `#E2E4E6` |
| `--cm-neutral-240` | `#D5D9E0` | DDS `#DFE1E3` |
| `--cm-neutral-250` | `#B7BDC7` | DDS `#B8BBC0` |
| `--cm-neutral-260` | `#A7ADB8` | DDS `#A9ADB3` |
| `--cm-neutral-270` | `#8A929E` | DDS `#7E858D` |
| `--cm-neutral-280` | `#5B6373` | `--su-gray-mid` (`#707780`) |
| `--cm-neutral-290` | `#2B3345` | `--su-gray-dark` (`#404040`) |
| `--cm-neutral-30` | `#FAFBFC` | DDS `#F7F7F8` |
| `--cm-neutral-300` | `#1D2433` | `--su-gray-dark` (`#404040`) |
| `--cm-neutral-40` | `#FFF5F5` | DDS `#F7F7F8` |
| `--cm-neutral-50` | `#F7F9FD` | DDS `#F7F7F8` |
| `--cm-neutral-60` | `#FDF4F4` | DDS `#F7F7F8` |
| `--cm-neutral-70` | `#F7F8FA` | DDS `#F7F7F8` |
| `--cm-neutral-80` | `#F5F7FB` | DDS `#F7F7F8` |
| `--cm-neutral-90` | `#F4F6FB` | DDS `#F7F7F8` |
| `--cm-red-10` | `#F3CBCB` | DDS `#F8D7DA` |
| `--cm-red-20` | `#B01919` | `--su-orange-dark` (`#D74100`) |
| `--cm-red-30` | `#991B1B` | DDS `#721C24` |
| `--cm-red-40` | `#8E1414` | DDS `#721C24` |
| `--cm-red-50` | `#3B0A0A` | `--su-black` (`#000000`) |
| `--cm-teal-50` | `#0F766E` | `--su-blue-medium` (`#203299`) |
| `--cm-violet-50` | `#7C3AED` | `--su-blue-light` (`#2B72D7`) |
| `--cm-blue-on-navy` | `#C3CCE4` | DDS `#C6CACD` |
| `--cm-blue-on-navy-muted` | `#7286B4` | DDS `#7E858D` |
| `--cm-rust-50` | `#9A3412` | DDS `#721C24` |
| `--cm-risk-moderate` | `#D97706` | `--su-orange` (`#F76900`) |
| `--cm-risk-low` | `#16A34A` | `--su-gray-dark` (`#404040`) |
| `--cm-neutral-heat-head` | `#F1F3F6` | DDS `#F7F7F8` |
| `--cm-ink-on-heat` | `#3D2B1F` | `--su-gray-dark` (`#404040`) |

### Spacing (design token pass 2, applied)

Spacing in each layer of `cm-matrix.css` and in the shared scripts' inline
styles comes from the `--s-*` scale (4, 8, 12, 16, 24, 32, 48, 64, 96). A
size the scale does not have is written as a `calc()` of tokens with its
pixel size in a comment, for example `calc(var(--s-4) + var(--s-1)) /* 20px */`.
These kept their size because the nearest token moved something on the
page by more than 2px; `design-token-audit.md` (section 3) lists each one
and why. `--sp-1` to `--sp-6` are the app's older names for the same scale
and point at their `--s-*` twins (`--sp-3` is `--s-4`, 16px). The check
covers each layer, each page's `custom.css`, and inline styles in page
copy, templates and scripts.

---

## Step 1. Web roles, table permissions, site settings (preview safety)

Do this first: without the Read permissions the pages have nothing to show,
and without the settings below the preview could try to write.

### Web roles

Power Pages Management > Web Roles, website **Compliance Matrix Preview**:

| Web role | Notes |
|---|---|
| Administrators | the site's own role; it exists on a new site. `ComplianceMatrix/AdminWebRole` names it |
| Authenticated Users | the site's own role; it exists on a new site, and Power Pages gives it to each signed-in contact. Nothing to create |

To let a person in: add them to the site's access list (Design Studio >
Security > Site visibility; the site stays **Private**). For a tester
that is enough: once they sign in, they have Authenticated Users.

To make a person an administrator as well: Contacts > open the person >
form **Portal Contact (Enhanced Form)** > Web Roles > Add Existing Web
Role > Administrators. A contact exists once the person has signed in to
the site with their Syracuse account.

### Table permissions (Read only)

Design Studio (preview site) > Set up > Table permissions > + New
permission. Tick **Read** and nothing else on every row: no Create, Write,
Delete, Append or Append to.

| Name | Table | Access type | Privileges | Roles |
|---|---|---|---|---|
| CM Preview Read | Risk Area (su_riskarea) | Global | Read | Authenticated Users, Administrators |
| CM Preview Read | Domain (su_domain) | Global | Read | Authenticated Users, Administrators |
| CM Preview Read | Compliance Function (su_compliancefunction) | Global | Read | Authenticated Users, Administrators |
| CM Preview Read | Compliance Directory (su_compliancedirectory) | Global | Read | Authenticated Users, Administrators |
| CM Preview Read | Function Ownership (su_functionownership) | Global | Read | Authenticated Users, Administrators |
| CM Preview Read | Counsel Assignment (su_counselassignment) | Global | Read | Authenticated Users, Administrators |
| CM Preview Read | Compliance Deadline (su_compliancedeadline) | Global | Read | Authenticated Users, Administrators |
| CM Preview Read | Function Flag (su_functionflag) | Global | Read | Authenticated Users, Administrators |
| CM Preview Read links | Function Link (su_functionlink) | Global | Read | Authenticated Users, Administrators |
| CM Preview Read gaps | Compliance Gap (su_compliancegap) | Parent: the CM Preview Read permission on Compliance Function, relationship su_compliancefunction_su_compliancegap | Read | Authenticated Users, Administrators |
| CM Preview Admin read gaps | Compliance Gap (su_compliancegap) | Global | Read | Administrators |
| CM Preview Self | Contact | Self | Read | Authenticated Users, Administrators |

Design Studio makes one permission per table, so "CM Preview Read" is
eight permissions with the same name (add a table suffix if you prefer).
Create CM Preview Read gaps as a child: open the Compliance Function one >
Add child permission. Nothing for su_portalaction, su_archive,
su_calendarinvite or the assessment tables.

### Site settings

Power Pages Management > Site Settings > New, website **Compliance Matrix
Preview**, one row each. Leave the `ComplianceMatrix/Flow/*` settings out
altogether; if one exists already, clear its value.

| Name | Value |
|---|---|
| `ComplianceMatrix/Backend` | `dataverse` |
| `ComplianceMatrix/Flow/Read` | (empty) |
| `ComplianceMatrix/Flow/Write` | (empty) |
| `ComplianceMatrix/Flow/AdminWrite` | (empty) |
| `ComplianceMatrix/Flow/FindPerson` | (empty) |
| `ComplianceMatrix/Flow/Action` | (empty) |
| `ComplianceMatrix/Flow/Calendar` | (empty) |
| `ComplianceMatrix/AdminWebRole` | `Administrators` |
| `ComplianceMatrix/AssetVersion` | `1` (raise it by one after each web file change) |
| `ComplianceMatrix/CacheMinutes` | `5` |
| `ComplianceMatrix/PreviewBanner` | `on` |
| `Authentication/Registration/Enabled` | `false` |
| `Authentication/Registration/LoginButtonAuthenticationType` | the Entra ID provider's Authority: copy the value of the preview's existing `Authentication/OpenIdConnect/<provider>/Authority` setting |
| `Webapi/su_riskarea/enabled` | `true` |
| `Webapi/su_riskarea/fields` | `su_riskareaid,su_name,su_colorhex,su_sortorder` |
| `Webapi/su_domain/enabled` | `true` |
| `Webapi/su_domain/fields` | `su_domainid,su_name,_su_riskarea_value` |
| `Webapi/su_compliancedirectory/enabled` | `true` |
| `Webapi/su_compliancedirectory/fields` | `su_compliancedirectoryid,su_name,su_email,su_jobtitle,su_unit,su_phone,su_location,su_netid,su_active,_su_contact_value,su_photo` |
| `Webapi/su_compliancefunction/enabled` | `true` |
| `Webapi/su_compliancefunction/fields` | `su_compliancefunctionid,su_name,su_functioncode,su_riskarea,_su_riskarea_value,su_domain,_su_domain_value,su_statute,su_citation,su_statuteurl,su_description,su_reporting,su_deadlinenarrative,su_resourcelabel,su_resourceurl,su_risk,su_assessedrisk,su_lastreviewed,su_executiveowner,_su_executiveowner_value,su_unitowner,_su_unitowner_value,su_complianceowner,_su_complianceowner_value,su_governingbody` |
| `Webapi/su_functionownership/enabled` | `true` |
| `Webapi/su_functionownership/fields` | `su_functionownershipid,_su_function_value,_su_person_value,su_role,su_subrole,su_name` |
| `Webapi/su_compliancedeadline/enabled` | `true` |
| `Webapi/su_compliancedeadline/fields` | `su_compliancedeadlineid,su_name,_su_function_value,su_duedate,su_cadence,su_cadencetext,su_complete,su_completeddate,su_completedreason,su_notes,su_deadlinetype,su_narrative,su_reportingrequirement,_su_owner_value,_su_changedby_value,su_changedon` |
| `Webapi/su_compliancegap/enabled` | `true` |
| `Webapi/su_compliancegap/fields` | `su_compliancegapid,su_name,su_gapcode,_su_function_value,su_severity,su_status,su_openeddate,su_closeddate,su_targetquarter,su_targetfy,su_note,su_closenote,_su_owner_value,su_responsibleunit,su_gapsource` |
| `Webapi/su_functionflag/enabled` | `true` |
| `Webapi/su_functionflag/fields` | `su_functionflagid,_su_function_value,su_reason,su_status,_su_flaggedby_value,su_flaggedon,su_respondentemail` |
| `Webapi/su_counselassignment/enabled` | `true` |
| `Webapi/su_counselassignment/fields` | `su_counselassignmentid,_su_riskarea_value,_su_attorney_value,su_isdefault` |
| `Webapi/su_functionlink/enabled` | `true` |
| `Webapi/su_functionlink/fields` | `su_functionlinkid,su_name,_su_function_value,su_url,su_linktype,su_sortorder,su_source` |

No Web API setting for su_portalaction, contact or su_archive. No CM
Portal Action basic form on this site.

The Access Denied site marker stays as the starter site set it, on the
site's default Access Denied page: there is no No Access page.

**How to check step 1:** Site Settings, filtered to `ComplianceMatrix/Flow`:
no row has a value. Table permissions: open each one; only Read is ticked.

---

### Governing body (su_governingbody)

The column exists on Compliance Function (a Choice, choice
`su_governingbody`). The pages read these values, not the labels:

| Label | Value |
|---|---|
| Federal | `100000150` |
| State | `100000151` |
| Other | `100000152` |

Its spec, for reference: Display name `Governing Body`, schema name
`su_GoverningBody` (logical name `su_governingbody`), optional, no default.

**On the preview:** `Webapi/su_compliancefunction/fields` ends in
`,su_governingbody` (the table above):
`su_compliancefunctionid,su_name,su_functioncode,su_riskarea,_su_riskarea_value,su_domain,_su_domain_value,su_statute,su_citation,su_statuteurl,su_description,su_reporting,su_deadlinenarrative,su_resourcelabel,su_resourceurl,su_risk,su_assessedrisk,su_lastreviewed,su_executiveowner,_su_executiveowner_value,su_unitowner,_su_unitowner_value,su_complianceowner,_su_complianceowner_value,su_governingbody`.
Without it the pages still show what Liquid drew, but Edit has no
Governing body dropdown, and a refused `su_governingbody` request shows
in F12 > Network.

**Where it shows (a new feature):** Compliance Functions' Governing body
filter, Function Detail's badge and Governing body row, Edit and New
function, and the Full matrix download's last column. A function with no
governing body reads "Not recorded".

**Filling it in for the functions** (a change to the shared data, made by
you, not by the site): make.powerapps.com > Tables > Compliance Function >
**Edit data in Excel**. Fill the Governing Body column and select
Publish. This updates the rows in place, and the add-in accepts only the
three choices. A proposed value from each citation (U.S.C. or C.F.R.:
Federal; N.Y., NYCRR or New York: State; anything else left blank for a
person) saves time: send an export of Function ID, name, statute and
citation. Edit on Function Detail stays the way to correct one function
later. Live does not read the column, so filling it in changes nothing on
live.

---

## Step 2. The shared web files

### 2a. The CM Assets page (holds the stylesheet)

Power Pages adds each CSS web file whose parent page is **Home** to the head
of every page, with its own cache stamp. The Header template links
`cm-matrix.css` itself, with `?v=` from `ComplianceMatrix/AssetVersion`, so a
stylesheet under Home loads twice, and the head copy can be a stale version.
So the stylesheet sits under its own page instead.

Power Pages Management > Web Pages > New:

| Field | Value |
|---|---|
| Name | `CM Assets` |
| Website | Compliance Matrix Preview |
| Parent Page | Home |
| Partial URL | `cm-assets` |
| Page Template | the one your other pages use (for example Default studio template) |
| Publishing State | Published |
| Hidden From Sitemap | Yes |

Give it no page permissions (Design Studio > the page > Page settings >
Permissions: Anyone can see this page). Its web files inherit its access,
and the stylesheet has to load on the sign-in, Access Denied and not-found
pages too. The page has no content; opening `/cm-assets/` shows an empty
page.

### 2b. The web files

Power Pages Management > Web Files > New, once per file. For each:
Website **Compliance Matrix Preview**, Parent Page as in the table below,
Partial URL exactly as below, Publishing State **Published**. Put the file
in the record's **File Content** field (on this site it goes there, not in
Notes) and save. A file is then served at `/<partial URL>` under Home, or
`/cm-assets/<partial URL>` under CM Assets.

| Name and partial URL | File | Parent page | What it is |
|---|---|---|---|
| `cm-vendor.js` | `web-files/cm-vendor.js` | Home | React 18.3.1, ReactDOM, htm. Not edited by hand. |
| `cm-core.js` | `web-files/cm-core.js` | Home | data access (Dataverse, SharePoint, sample), dates, risk, deadlines, the data model, exports. No React components. |
| `cm-ui.js` | `web-files/cm-ui.js` | Home | shared UI: icons, dialogs, the people picker, quick search, complete and reverse, editors, the "Administrator access required" message, and the page shell (`mountPage`, page addresses, Back, View as) |
| `cm-site.js` | `web-files/cm-site.js` | Home | the header's menus, phone menu and Search keys, on every page |
| `cm-matrix.css` | `web-files/cm-matrix.css` | CM Assets | the stylesheet, every page, served at `/cm-assets/cm-matrix.css` |
| `cm-block-s.png` | `web-files/cm-block-s.png` | Home | Block S |
| `cm-favicon.png` | `web-files/cm-favicon.png` | CM Assets | the tab icon (the Block S, 64 pixels square), served at `/cm-assets/cm-favicon.png` |
| `cm-wordmark-knockout.svg` | `web-files/cm-wordmark-knockout.svg` | Home | footer wordmark |
| `sherman-sans-400.woff2`, `sherman-sans-400i.woff2`, `sherman-sans-700.woff2`, `sherman-sans-700i.woff2`, `sherman-serif-400.woff2`, `sherman-serif-400i.woff2`, `sherman-serif-700.woff2`, `sherman-serif-700i.woff2` | `web-files/` (same names) | Home | the brand fonts, eight web files |

That is five code files plus eleven font and image files. Only CSS web files
under Home are added to the head, so the scripts, fonts and images stay
under Home at the site root.

**How to check step 2**, in a browser signed in to the preview site:

1. Open `https://<preview site>/cm-core.js`. You see JavaScript text, not
   a sign-in page or "not found".
2. DevTools (F12) > Network > reload that address > the row's
   **Content-Type** is `text/javascript` or `application/javascript`.
   Browsers refuse to run a module served as anything else. Check
   `cm-vendor.js`, `cm-ui.js` and `/cm-assets/cm-matrix.css` (`text/css`) too.
3. `/sherman-sans-400.woff2`, `/cm-block-s.png` and
   `/cm-assets/cm-favicon.png` download (not 404).
4. On any page, DevTools > Network, filter `cm-matrix`, reload: one row,
   `/cm-assets/cm-matrix.css?v=<AssetVersion>`. In Elements, the page
   head has no `cm-matrix.css` link of its own.

---

## Step 3. Header and footer

The Matrix's header and footer live in the site's built-in **Header** and
**Footer** web templates, so Design Studio's canvas shows them.

1. Power Pages Management > Web Templates > **Header** (website Compliance
   Matrix Preview): replace Source with the whole of
   `web-templates/header.liquid`. Save.
2. Web Templates > **Footer**: replace Source with
   `web-templates/footer.liquid`. Save.
   (Preview site only. Live's Header is `web-templates/header-live.liquid`;
   see "The live site" in the handoff guide.)
3. Websites > Compliance Matrix Preview: **Header Template** = Header,
   **Footer Template** = Footer. Save.
4. Design Studio > **Sync**, or `/_services/about` > Clear cache.

Edit these two templates only here, in Power Pages Management. Design
Studio's **Edit site header** and **Edit site footer** rewrite them.

The menu comes from Main navigation. Until pages 2 to 11 exist it shows
only what is there. Home comes first from the header itself, so it shows
whether or not Main navigation has a link to `/` (a Home link there is
skipped, not shown twice).

**How to check step 3:** open the preview site's home page (`/`):

- the orange bar at the top reads "Preview site. Changes are not saved." and
  stays put when you scroll
- the navy strip (Portal Home, Compliance Home Page, Policies, Definitions,
  Report a Concern, your name), the white masthead with the Block S, and
  the navy footer
- your name opens Profile and Sign out
- Ctrl K opens the search (once the home page below exists; before that it
  can show nothing)

To go back: paste the site's original Header and Footer source back into
those two templates. Keep a copy of the original source before step 1.

---

## Step 4. Page 1: Home (the Matrix home, on the site's Home page)

The Matrix home goes on the site's own Home page (`/`), replacing the
starter content. Do not create a Compliance Matrix page. If you created
one earlier, delete it (Design Studio > Pages > the page > ... > Delete).

1. Design Studio (preview site) > Pages > **Home** > ... > **Page
   settings** > Permissions: leave it **unrestricted**. The shared web
   files and sign-in sit under Home and inherit its permissions, so
   restricting Home would break them. A signed-out visitor is sent to
   sign in by the page itself.
2. Home > **Edit code** (opens VS Code for the Web). It shows the page's
   three files:
   - `Home.en-US.webpage.copy.html`: replace everything (the starter
     content) with `pages/home/page-copy.html`
   - `Home.en-US.customjs.js`: replace with `pages/home/custom.js`
   - `Home.en-US.customcss.css`: replace with `pages/home/custom.css`
   Save each file (Ctrl S); VS Code for the Web saves to the site.
3. Design Studio > **Sync**, then **Preview**.

From here on, edit Home only with Edit code. The visual editor can
rewrite the page copy.

**How to check page 1:** open `/` on the preview site, signed in as
someone on the site's access list.

- The navy hero, the orange figures band, Assigned to you, Your next
  deadlines, Start here, and the help panels, looking as the live Matrix's
  Home does. The footer's last column says "Live data from Dataverse
  tables. Loaded just now."
- F12 > Console: no red errors. (If the page shows "The Compliance Matrix
  could not start: ...", that message names what failed: usually a web
  file's partial URL, its Content-Type, or the import map.)
- As an administrator: the **Viewing as** select is in the navy strip.
  Pick a person: the "Viewing as <name>" banner appears and the figures
  change. Reload: the choice is still there. Close the tab and open it
  again: back to User view.
- Ctrl K, "/" and the Search button open the quick search. Type a
  function's name; Enter goes to `/function/?id=...` (that page comes
  later, so it shows "Page not found" for now).
- The figures go to `/browse/functions/?mine=1`, `/browse/deadlines/` and
  so on (also later pages).
- `/#/deadlines` goes to `/browse/deadlines/`.
- In the menu, **Home** is highlighted on `/`.
- Signed out, `/#/deadlines` goes to sign in, and after signing in you
  land back on `/#/deadlines` (which then goes to `/browse/deadlines/`).
- **Preview safety**, F12 > Console, paste and press Enter:
  `Object.entries(document.getElementById("cm-config").dataset).filter(([k]) => k.startsWith("flow"))`
  Every value shown is `""`.
- Someone not on the site's access list: Power Pages refuses to sign them in.

---

## Step 5. Pages 2 and 3: Browse and Compliance Functions

Liquid draws the frame of Compliance Functions on the server: the title,
search bar, lens tabs and the rail with its counts. The counts come from
four small count queries (aggregate fetchxml), so the server does not read
or draw each function. The custom JavaScript draws the table rows from the
data the shell loads (the same data the other pages use), then adds the
behavior (search, filters, paging, lenses, "Assigned to", View as, the
administrators' buttons). Until the data is in, the table area shows
"Loading the Compliance Matrix".

### 5a. Browse (`/browse/`)

Live has no Browse screen; Browse is only the menu heading. The page
exists so the other pages sit under `/browse/`, and a Redirect sends
anyone who opens `/browse/` to Compliance Functions.

1. Design Studio (preview site) > Pages > + Page: name **Browse**, partial
   URL `browse`, under Home, in Main navigation. Page settings >
   Permissions: restricted to **Authenticated Users** and
   **Administrators**. Leave its content empty.
2. Power Pages Management (website picker: **Compliance Matrix Preview**)
   > Redirects > **+ New**:

   | Field | Value |
   |---|---|
   | Name | `CM Preview Browse to Compliance Functions` |
   | Website | Compliance Matrix Preview |
   | Inbound URL | `/browse/` |
   | Status Code | 302 (Temporary Redirect), so browsers do not keep it |
   | URL | leave empty |
   | Web Page | Compliance Functions (create it first, 5b) |
   | Site Marker | leave empty |

   Save, then clear the cache (`/_services/about` > Clear cache).
3. Open `/browse/` and `/browse` (without the slash). Microsoft notes that
   a redirect may match only one of the two. If one still shows the empty
   Browse page, add a second Redirect with that form as its Inbound URL.
   If neither redirects while the Browse page exists, use the fallback:
   one line in the Browse page's custom JavaScript,
   `window.location.replace("/browse/functions/");` (and for Risk and
   Reporting, `window.location.replace("/risk/gaps/");`). **On live, the
   Redirects caught only the form without the slash, so both pages have
   this line there** (LIVE-DEPLOY-CHECKLIST, Launch record 4), **and since
   December 11 the preview does too.** The two lines are in
   `pages/browse/custom.js` and `pages/risk-and-reporting/custom.js`.

### 5b. Compliance Functions (`/browse/functions/`)

1. Design Studio > Pages > + Page: name **Compliance Functions**, partial
   URL `functions`, parent **Browse**, in Main navigation under Browse.
   Page settings > Permissions: leave it inheriting from Browse
   (Authenticated Users, Administrators).
2. Compliance Functions > **Edit code**. Replace each file's content:
   - the page's `.webpage.copy.html`: `pages/functions/page-copy.html`
   - the page's `customjs.js`: `pages/functions/custom.js`
   - the page's `customcss.css`: `pages/functions/custom.css`
   Save each file (Ctrl S).
3. Open `/browse/functions/` on the preview site in a second window and
   refresh it. Design Studio's canvas shows only the header and footer for
   this page; that is expected.

From here on, edit this page only with Edit code. You can change the
wording in the page copy (title, intro, column headings, rail headings,
and the words in the row template near the end: "Not assigned", "Not
rated", "gap" and "gaps", "open gap" and "open gaps", "Flagged"). Keep the
ids, class names and `data-` attributes: the script reads them. Four lines
are also written by the script after each filter change, so an edit to
them in the page copy shows only until the page loads: the count line
("368 functions"), the pager's "Page 1 of ...", "End of list ...", and the
rail toggle's label.

The page reads three tables with fetchxml: Compliance Function (counts
only), Risk Area and Domain. The rows come from the Web API, as on the
other pages. The table permissions and Web API settings in step 1 cover
them; no new permission or site setting is needed.

**How to check pages 2 and 3, on the preview site**, signed in as an
administrator:

- The title, intro, search box and lens tabs, the count line with the
  number of functions, and the rail with each risk area's count and the
  four ratings' counts, at once. "Loading the Compliance Matrix" shows in
  the table area for a moment, then the first 15 rows, in name order.
- Each row: name, the red open gaps count, Flagged, risk area / domain,
  statute / citation, the first Compliance Owner with "+n", their unit,
  their photo or initials in a coloured circle, and the rating badge.
- `/browse/` lands on `/browse/functions/`.
- Type in the search box: the rows, the count ("12 of 368 functions"),
  the rail counts and a "Search:" chip follow at once.
- Click a risk area: its domains open under it; click a domain, a rating,
  "Has an open gap", "Flagged for review". Each adds a chip; "Clear all"
  appears with two or more. The address shows the filter (for example
  `?area=...&risk=High`); reload and the same filter is back.
- Next and Previous page 15 at a time.
- Risk Areas, Domains, Statutes: grouped lists with counts and the rating
  mix; Expand all and Collapse all.
- A row opens `/function/?id=...` (Function Detail, step 6).
- "Risk areas and domains", "Add new function" and the rail's + button are
  there. Viewing as a person who is not an administrator: they go.
- Home's first figure opens `/browse/functions/?mine=1` with an
  "Assigned to <you>" chip. With Viewing as set to someone else, the list
  and chip follow that person.
- Narrow the window below 1000px: the rail hides behind "Risk areas,
  domains and filters". Below 700px (or a phone): each row becomes a card.
- F12 > Console: no red errors.
- Signed in as someone who is not an administrator: no administrators'
  buttons; the rest works the same.

## Step 6. Page 12: Function Detail (`/function/?id=<function ID>`)

1. **Replace one web file first.** `cm-core.js` changed: on the preview
   site, a change the read-only permissions refuse now says "This is the
   preview site, so this change was not saved." Power Pages Management >
   Web Files > `cm-core.js` > replace File Content with
   `web-files/cm-core.js` > Save. Then raise
   `ComplianceMatrix/AssetVersion` by one and clear the cache
   (`/_services/about` > Clear cache).
2. Design Studio > Pages > + Page: name **Function Detail**, partial URL
   `function`, parent **Home**, under **Other pages** (not in the menu).
   Page settings > Permissions: **Restrict** to Authenticated Users and
   Administrators, as Browse.
3. Function Detail > **Edit code**. Replace each file's content:
   - the page's `.webpage.copy.html`: `pages/function-detail/page-copy.html`
   - the page's `customjs.js`: `pages/function-detail/custom.js`
   - the page's `customcss.css`: `pages/function-detail/custom.css`
   Save each file (Ctrl S).
4. Open a row of Compliance Functions in a second window and refresh it.

From here on, edit this page only with Edit code. You can change the
wording in the page copy (section headings, the "not recorded" lines, the
rail's labels). Keep the ids, class names and `data-` attributes: the
script reads them.

Liquid draws the record: the breadcrumb, the navy header, the governing
statute, the obligation, the reporting requirement, the deadline
narrative and the record's own university resource. The script fills
the rest from the data the shell loads, using the page copy's
`<template>` elements and hidden parts for the markup and wording:
Previous and Next record, the open gap and flag badges, the flag note,
the additional links, the accountability structure, the gap history, the
rail's Open gaps and Under review, General Counsel, Support and the
related functions. It also adds what depends on the viewer or on dates,
and what you click: the rating, the deadlines and Next deadline, the
dates on the flag, the gaps and Last reviewed, Take action, Complete?
and Reverse, the administrators' controls, Edit, and New function
(`?new=1`). Until the data arrives, "Loading the Compliance Matrix"
shows in place of the accountability structure.

The page reads one table with fetchxml: Compliance Function, the one
record (no joins). The table permissions in step 1 cover it; **no new
permission or site setting is needed.**

**How to check page 12, on the preview site**, signed in as an
administrator:

- Click a row of Compliance Functions: `/function/?id=...` opens with the
  breadcrumb (All functions / risk area / name), Previous and Next
  record, the navy header with the rating, statute and open gaps, and the
  record below. The rail shows Record status, Take action, Legal
  questions, Support (when it has people) and Related functions.
- Previous and Next step through the functions by name, as live.
- The rating shows in Admin view. Set Viewing as to someone: it shows only
  on functions they are an owner of, and Edit, Delete, Manage people and
  Add deadline go.
- Edit this record: the title reads "Editing - <name>", the form opens.
  Cancel puts the record back.
- Flag for review, Log a gap, Clear flag, Save changes, Delete, Complete?:
  each shows "This is the preview site, so this change was not saved."
  and the page stays as it was.
- `/function/?new=1`: the New function form. Signed in as someone who is
  not an administrator: "Administrator access required".
- `/function/?id=nonsense` and `/function/`: "That function is not in
  the matrix" with Browse functions.
- F12 > Console: no red errors.

## Step 7. Page 4: Deadlines (`/browse/deadlines/`)

1. Design Studio > Pages > + Page: name **Deadlines**, parent **Browse**,
   in Main navigation under Browse. Straight away, open its **Page
   settings** and set **Partial URL** to `deadlines` (Design Studio names
   it after the title otherwise). If the address still is not
   `/browse/deadlines/`, also set the Partial URL on the page's English
   localized content in Power Pages Management (see the handoff guide).
   Page settings > Permissions: leave it inheriting from Browse
   (Authenticated Users, Administrators).
2. Deadlines > **Edit code**. Replace each file's content:
   - the page's `.webpage.copy.html`: `pages/deadlines/page-copy.html`
   - the page's `customjs.js`: `pages/deadlines/custom.js`
   - the page's `customcss.css`: `pages/deadlines/custom.css`
   Save each file (Ctrl S).
3. Open `/browse/deadlines/` on the preview site in a second window and
   refresh it.

No web file changes, so `ComplianceMatrix/AssetVersion` stays as it is.
The deadlines come from the Web API (Compliance Deadline, with the
functions and people the page shell already reads); the table permissions
in step 1 cover them. **No new permission or site setting is needed.**

**How to check page 4, on the preview site**, signed in as an
administrator:

- The page opens on this month's calendar with today picked, the
  subtitle, "n overdue" and "n due in 30 days", and "n items".
- Previous, Today and Next change the month; a day with deadlines lists
  them on the right; with no day picked, Coming up shows the next five.
- List: the table, with due pills and Complete?. Narrow the window to
  900px or less: cards. On a phone the page opens on the list.
- Scope, Sort and the search box change the rows and the count. "n
  overdue" opens Overdue only, as a list.
- Viewing as: in User view, My deadlines and All deadlines appear; in
  Admin view each deadline in the matrix shows; View as a person shows
  theirs.
- The address follows the filters (for example
  `/browse/deadlines/?scope=all&view=list&sort=owner`). Open a deadline,
  then Back: the same view comes back.
- Home's "Due within 90 days" and "Past due today", the menu, Function
  Detail's "See all deadlines" and an old `/#/deadlines` link open this
  page.
- Complete? or Reverse with a reason: "This is the preview site, so this
  change was not saved." The page stays as it was.
- Add this month to my calendar: a calendar file downloads, and
  administrators see live's note that no Outlook invite was sent because
  `ComplianceMatrix/Flow/Calendar` is empty.
- F12 > Console: no red errors.

## Step 8. Pages 5 to 11, 13 to 15: the rest of the site

Follow `DEPLOY-CHECKLIST.md`, one section per page, in its order:
Directory, Executive Team, Definitions, Risk and Reporting with Gap Tracker and its
Redirect, then the administrators' pages (Risk Dashboard, Reports,
Flagged for Review), then the Printable summary and Getting started (new features). Each section gives the page's name, parent, menu
placement, Partial URL, permissions, files, and what to check.

First, `cm-ui.js` (it drops the unused `/no-access/` address and names
the Reports page) and the Header template (the Reports menu icon and
description), so raise `ComplianceMatrix/AssetVersion` by one.
No new site settings or table permissions. Leave the Access Denied site
marker and the site's default Access Denied page as they are.

---

## Promotion notes: flows and their site settings

**The new pages launched on live on December 11, 2026** (Option A).
`LIVE-DEPLOY-CHECKLIST.md` starts with the Launch record: what was done on
live and what was learned. `PROMOTION-PLAN.md` holds the plan, the
rollback, the differences between the two sites and the workflow from now
on (its section 10).

The preview's code calls each flow exactly as live does: the same site
setting, the same request and the same answer. `portal/test/flow-parity.test.mjs`
checks this on every build (it compares `web-files/cm-core.js` with live's
source and `web-templates/header.liquid` with live's template). So at
promotion the flows need only their site settings filled in on the site
that becomes live. No flow needs editing.

**Flows the browser calls.** The header passes each setting to the page as
a `data-flow-*` attribute, as live's template does. No page's custom.js
calls a flow by itself: only the shared `cm-core.js` does.

| Flow | Site setting | Called when | Request | Answer | Same as live |
|---|---|---|---|---|---|
| CM - Read list | `ComplianceMatrix/Flow/Read` | Backend `sharepoint` only: loading each list | `{ list, next }` | the list's rows | yes |
| CM - Write (members) | `ComplianceMatrix/Flow/Write` | Backend `sharepoint` only: a member's change | `{ ops }` | `{ results }` | yes |
| CM - Write (administrators) | `ComplianceMatrix/Flow/AdminWrite` | Backend `sharepoint` only: an administrator's change | `{ ops }` | `{ results }` | yes |
| CM - Find person | `ComplianceMatrix/Flow/FindPerson` | Backend `sharepoint` only: "Search the university directory" in the people picker (the shared picker, used by Directory's Add person and Reassign) | `{ q }` | `{ users }` or `{ value }`, each with displayName, mail, jobTitle, department, businessPhones, officeLocation | yes |
| CM - Process portal action | `ComplianceMatrix/Flow/Action` | Backend `dataverse`: after the CM Portal Action form saves a request (complete or reverse a deadline, close or reopen a gap, raise or resolve a flag, delete a function) | `{ actionId }` | `{ ok, error }` | yes |
| CM - Add to calendar | `ComplianceMatrix/Flow/Calendar` | Backend `dataverse`: Add to calendar (at most 50 deadlines a request) | `{ actionId }` | `{ ok, error }` | yes |

On the `dataverse` backend the people picker searches the Compliance
Directory only and hides "Search the university directory", in live and
the preview alike, so Find person is not called there. Edit on the
Directory page saves through the backend and does not call Find person.

**Flows no page calls.** These run in Dataverse, so the site's code does
not reach them, in live or the preview:

| Flow | Trigger | Site setting |
|---|---|---|
| CM - Directory Auto-Create | HTTP, `{ contactId }`, called by the two link flows below | its URL goes in `ComplianceMatrix/Flow/DirectoryCreate` |
| CM - Link directory to contact | a new sign-in (external identity created), Entra ID provider | reads `ComplianceMatrix/Flow/DirectoryCreate` |
| CM - Link existing sign-ins | run by hand | reads `ComplianceMatrix/Flow/DirectoryCreate` |
| CM - Link contact to directory | Compliance Directory row changed | none |
| CM - Directory profile sync | Compliance Directory row changed | none |
| CM - Sync directory from M365 | a schedule | none |

When someone signs in with no Directory entry, Link directory to contact
looks up `ComplianceMatrix/Flow/DirectoryCreate` and posts the contact to
Directory Auto-Create. If the setting is empty, it sends a "not linked"
notice instead.

**Cautions for Directory Auto-Create:**

- The link flows find the setting by name only (the first row named
  `ComplianceMatrix/Flow/DirectoryCreate`, with no website filter). So
  only one site should hold it. Do not add it to the preview. At
  promotion, keep it on the site that becomes live and remove any second
  copy.
- The trigger is a sign-in on any site in the environment. Someone whose
  first sign-in is on the preview can therefore get a Directory entry from
  live's flow, in the shared data. This happens on live today too, and the
  preview's code plays no part in it.

**At promotion, on the site that becomes live:**

1. Keep `ComplianceMatrix/Backend` at the value live uses now, and fill in
   the flow settings for that backend from live's current values: Read,
   Write, AdminWrite and FindPerson for `sharepoint`; Action and Calendar
   for `dataverse`.
2. On `dataverse`, the site also needs the CM Portal Action basic form
   and its table permission, as live has them. The preview has none, by design.
3. Each flow the page calls through `/_api/cloudflow/` must be added to the site (Design Studio
   > Set up > Cloud flows) with the web roles live gives it, or its call is
   refused.
4. `ComplianceMatrix/Flow/DirectoryCreate`: one copy, on the live site.

---

## Differences from live

What the preview pages do differently from the live single-page Matrix,
page by page. Each was decided or is a limit of the approach; changes
that need sign-off before live are marked.

### Site-wide

- **New feature: printable summaries.** A new page, Printable summary
  (`/print/`), lays out one of three summaries for paper or PDF with the
  browser's own print (no extra libraries): one function
  (`?fn=<ID>`), one person's functions (`?person=<ID>`, with "Include each
  function's details", `&details=1`, adding each function on a new page)
  and one risk area (`?area=<ID>`). Each has the Syracuse University
  heading, the date printed and by whom ("Viewing as" too while an
  administrator uses View as), and on each printed page the footer
  ("Syracuse University Office of Compliance and Enterprise Risk
  Management. Internal use. Printed copies may be out of date; see the
  Compliance Matrix for current information.") and "Page n of m" (page
  margin text, which Chrome and Edge print; other browsers may leave it
  off). On screen it shows the paper version with Back and "Print or save
  as PDF"; the dialog does not open by itself. Who sees what follows the
  screens: the rating in Admin view or to the function's own people (View
  as follows it, as Function Detail), the deadlines Function Detail shows
  the same viewer (one function: overdue and the next 12 months; a
  person: Home's 90-day figures), and a risk area's rating counts for
  administrators only. The fixed wording is in the page copy. Live has no
  printable summaries. **New feature.**
- **New feature: Getting started.** A new page, Getting started
  (`/getting-started/`), explains the matrix for owners and other
  signed-in staff: what the matrix is, the roles, finding your functions,
  deadlines and reminders, flags and gaps, the risk ratings, printing a
  summary, and who to contact. Its wording is plain HTML in the page copy
  (no wording in its script), and its pictures are drawn from the site's
  own styles, not images. It appears in quick search, on a fifth Home
  card and in the footer's This site column. Live has no such page.
  **New feature.**
- **New feature: printing any page.** Ctrl P on any Matrix page leaves the
  preview banner, the navy strip, the header and its menus, the footer,
  the Back bar and Back to top off paper. **New feature.**
- **An old `#/...` link after any Matrix page's address** opens the page it
  names: a calendar invite links to the page it was sent from plus
  `#/functions/<id>`, so one sent from Deadlines opens the function.
  Earlier, only Home forwarded these links. Live's single page reads its
  own `#/...` part. An ordinary `#anchor`, such as a Definitions section,
  stays where it is.
- The Matrix home is the site's Home page (`/`), not `/compliance-matrix/`.
  Live needs a redirect when this goes there (Page list, above).
- Risk Dashboard, Reports and Flagged for Review are restricted pages,
  so the menu leaves them out for people who are not administrators.
  **Needs sign-off before live.**
- **Home in the menu** comes from the header, not from Main navigation,
  so deleting or hiding the Home page's link there does not remove it.
- **Type on the DDS scale: a deliberate improvement.** Every font size on
  the preview is a DDS type token (`--text-xs` 12px, `--text-sm` 14px,
  `--text-base` 16px, `--text-md` 18px, `--text-lg` 22px and up), where
  live's stylesheet has many sizes between them (11.5px, 13px, 13.5px,
  14.5px, 15px, 19px and others). Body and table text is no smaller than
  14px; labels and eyebrows use 12px. A size between two tokens went to
  the smaller one, so for example the main menu is 14px (live 15px) and
  table text that was 13px is now 14px. The DDS reset keeps its relative
  sizes for `h1`, `small`, `sub`, `sup`, `code` and `kbd`. The DDS
  stylesheet's own colors are tokens too (`--dds-gray-10` to
  `--dds-gray-70` and `--dds-highlight` hold its greys), with the same
  values, so colors look the same. `Check-ManualSetup.ps1` and the tests
  fail on a font size that is not a token. The rule by rule list is in
  `design-token-audit.md`. Spacing (pass 2) is on the `--s-*` scale too,
  with no element moving more than 2px against live's sizes; a size the
  scale does not have keeps its exact value as a `calc()` of tokens.
  **Needs sign-off before live.**
- **Load time: the matrix loads without the long text.** The shell's read
  of the functions leaves out each one's description, reporting
  requirement and deadline narrative (about two thirds of that read).
  Function Detail draws them with Liquid; its edit form, the printable
  summary of one function or of a person with details, and Reports' Full
  matrix download read them when needed. Live reads them for every
  function on every load.
- **Load time: the data starts loading with the page.** The header starts
  the shell's Web API reads as soon as it arrives, while the page's
  scripts download, and the page uses those reads in place of its own.
  It skips this when the browser tab already has a fresh copy of the data
  (`ComplianceMatrix/CacheMinutes`), when
  `ComplianceMatrix/Dataverse/EntitySets` is set, and on the CM Portal
  Action form's pages (`/cm-action/`, `/cm-action-done/`), which load in
  a hidden frame when an action is saved. Live starts reading once its
  script has loaded.
- **New feature: the tab icon** is the Block S (web file `cm-favicon.png`
  under CM Assets). Live's site has none, so browsers ask for
  `/favicon.ico` and get "not found". **New feature.**
- **The navy strip at 1000px and narrower** wraps onto a second line when
  View as and your name do not fit, and your name's menu opens from the
  strip's right edge. Live's strip scrolls sideways inside itself at
  about 820px and narrower instead.

### Home

- Drawn by JavaScript, as live.
- **New feature: "Print my functions"** at the end of Assigned to you
  opens the viewer's printable summary (the person View as shows, while
  an administrator uses it). **New feature.**
- **New feature: a fifth Start here card, Getting started** ("Five ways
  into the matrix"), and the "New to the matrix?" box's button, now **Open
  Getting started** (live: Open the directory). **New feature.**

### Compliance Functions

- **New feature: Governing body filter.** The side panel has a Governing
  body section after Risk rating (Any governing body, Federal, State,
  Other, Not recorded, each with its count), a chip ("Governing body:
  State"), and `gov=` in the address (`Federal`, `State`, `Other`, or
  `none` for Not recorded). Its counts follow the search, "Assigned to"
  and the risk area, as the ratings' do, and the lenses keep it. Live has
  no such filter. The intro above the search box keeps live's wording.
  **New feature.**
- **New feature: "Print this risk area"** at the end of the chips row,
  while a risk area is picked, opens its printable summary. **New
  feature.**
- **New feature: the side panel's sections fold.** Risk Areas / Domains,
  Risk rating, Governing body and Record status each open and close from
  their heading (a chevron that turns; Enter or Space from the keyboard).
  Risk Areas / Domains starts open and the others closed. A section opens
  when its filter is set, on load from the address or after a click, and
  a closed heading shows its active filter, for example "Risk rating ·
  High". Each viewer's choice is kept in this browser (localStorage, under
  the viewer's contact id); a browser that blocks storage keeps the
  defaults. The + button on the Risk Areas heading opens the manager
  without folding the section. The same applies inside the rail toggle on
  a narrow screen. Live's sections do not fold. **New feature.**
- **First Compliance Owner:** when a function has more than one, the row
  shows the first Primary by name, else the first by name, then "+n".
  Live shows whichever the Web API returns first, which has no set order.
  **Needs sign-off before live.**
- **Lens groups** (Risk Areas, Domains, Statutes) are drawn by the script,
  so an edit to their markup in the page copy has no effect.
- **Load time:** the server sends the frame and the rail's counts only (four
  count queries), and the script draws the rows once the data is in, so
  the server's wait no longer grows with the number of functions. The
  table area shows "Loading the Compliance Matrix" until then, about as
  long as live's loading screen; the title, search box and rail show at
  once. A filtered address (from a Home figure, Back, or a shared link)
  opens filtered once the rows are drawn. The rail's counts before the data
  is in are for the whole matrix; they then follow the search and filters.
- **If the data cannot load**, the table area shows "The matrix could not
  be loaded", the error and Try again, in place of live's error screen;
  the title, search box and rail stay.
- **Risk areas and domains changed after the page was drawn** (the
  manager dialog, or a cached page): the script draws the rail again from
  the data.
- **Search across two owners' names:** the search text lists Compliance
  Owners by name, live in Web API order. Only a search phrase that runs
  from one owner's name into the next could match on one and not the
  other.
- **Two functions with exactly the same name** may swap places.
- **"No domains yet"** is indented 12px, not 10px (the nearest token).
- **Phone cards (700px and narrower):** one set of rows, restyled as cards
  with CSS. Measured against live at 390px and 700px wide: same parts in
  the same places (name, risk area · domain, rating, statute chip, gap
  count, Flagged, owner, unit, avatar), same width and left edge, same
  colours. What does not match exactly:
  - The type is on the DDS scale (see Site-wide): the owner's name and
    unit are 14px (live 12.5px and 13px), so a card can be up to about
    12px taller than live's.
  - The spacing under the title and around the owner line uses tokens
    (4px and 12px) where live has 3px and 11px. The gap between the title
    and the rating badge is 8px, live 10px.
  - A card whose statute chip and badges wrap onto two lines can differ by
    up to 4px more.
  - On a phone narrower than about 392px, live's cards (360px at least)
    run past the screen's edge; these stay inside it.
- **701px to 900px wide: fixed on preview, needs fixing on live.** Live's
  Compliance Functions shows no rows at these widths: cm-matrix.css hides
  the table up to 900px, but the cards only start at 700px. The same rule
  hides live's Reporting table at 900px and narrower. The preview's
  cm-matrix.css drops the hiding, so the rows show (as the design system's
  stacked table rows below about 760px, and on tablets). The change for
  live's stylesheet (`portal/src/styles/app.css`, then rebuild):

  ```
  @media(max-width:900px){.mobcards{display:grid;gap:var(--sp-3)}}
  ```

  in place of
  `@media(max-width:900px){.tblwrap{display:none}.mobcards{display:grid;gap:var(--sp-3)}}`.
  Deadlines is not affected: it draws either its table or its cards
  itself. **Needs fixing on live.**

### Function Detail

- **New feature: "Print summary"** in Take action opens the function's
  printable summary. Hidden while editing. **New feature.**
- **New feature: governing body.** Liquid draws the badge in the navy
  header (Federal, State or Other; none when blank) and the Governing body
  row under Governing statute ("Not recorded" when blank). Administrators
  set it in Edit and New function. Live's page does not read the column.
  **New feature.**
- **Load time:** the server reads the one record (one query, no joins)
  and draws its header, statute, obligation, reporting requirement,
  deadline narrative and own resource link. The script fills the rest
  from the data the shell already loads, with the markup and wording in
  the page copy (its `<template>` elements and hidden parts): Previous
  and Next, the open gap and flag badges, the flag note, the additional
  links, the accountability structure, the gap history, the rail's Open
  gaps and Under review, General Counsel, Support and the related
  functions. Until the data arrives, "Loading the Compliance Matrix"
  shows in place of the accountability structure; if it cannot be
  loaded, "The matrix could not be loaded" with Try again. Live draws
  the whole page at once from its data. What the page shows once loaded
  is unchanged.
- **Edit this record waits for the record's text.** The matrix loads
  without each function's description, reporting requirement and
  deadline narrative (see Site-wide), so for an administrator the page
  reads this record's three fields, and Edit this record is unavailable
  for the moment that takes.
- **Previous and Next record** step through the functions in name order, as
  live does (live sorts all functions by name; the canvas app has only
  Back). They do not follow the filtered list on Compliance Functions.
- **The rating is in the page source** for anyone who can read the
  function, and only hidden on screen (shown in Admin view and to the
  function's own people). Live works the same way: its data includes each
  function's rating for everyone who can read it.
- **After a change is saved** (Save changes, Create function, Flag for
  review, Log a gap, Clear flag), the page loads again so Liquid draws the
  record as saved, and the message stays on screen. Live redraws in
  place. Complete?, Reverse, the deadline editor, Manage people, General
  Counsel and Support still update in place.
- **Dates come from the script.** Liquid writes no dates (Power Pages
  prints them in its own format), so the deadlines, Next deadline and the
  dates on the flag, the gaps and Last reviewed appear when the script
  runs.
- **On the preview, a refused change** says "This is the preview site, so
  this change was not saved." Live shows the error it gets. This needs
  the preview banner on (`ComplianceMatrix/PreviewBanner`); with it off,
  the error itself shows.
- **Spacing** in the page copy uses tokens; where live's value falls
  between two, it is a `calc()` of a token (for example 6px is
  `calc(var(--s-1) * 1.5)`), so it matches. The General Counsel card's gap
  between photo and name is 8px (live 10px), the nearest token.
- **Type on the DDS scale** (see Site-wide): an owner's "Role · Primary"
  line can wrap onto two lines in a narrow card where live's fits on one.

### Directory

- **New feature: "Print functions"** on a person's profile opens their
  printable summary. **New feature.**
- **The filters and the selected person are in the address** (`q`,
  `unit`, `role`, `sort`, `view`, `person`), so Back from a function, a
  reload or a shared link opens the same view and profile. Live keeps
  them only while the screen is open (its `?person=` link already opened
  a profile). **Needs sign-off before live.**
- **While the data loads**, the heading, Keywords, Role in chain and Sort
  by are already on the page; Unit appears once the data shows someone
  has a unit, and Role in chain then keeps only the roles someone holds,
  as live.

### Executive Team

- **The sort is in the address** (`?sort=port`). Live keeps it only while
  the screen is open. **Needs sign-off before live.**

### Gap Tracker

- **The tab and the risk level are in the address** (`?tab=closed`,
  `level=`). Live keeps them only while the screen is open. **Needs
  sign-off before live.**
- **While the data loads**, the Open and Closed tabs and the risk level
  list are already on the page, without their counts.

### Risk Dashboard

- **New feature: "Print this risk area"** in the dialog a heat map cell
  opens (not for "No risk area") opens that risk area's printable summary.
  **New feature.**
- **The heading, section names, legend and signal names are on the page
  before the data loads**, with the figures added once it has. Live shows
  its loading screen in place of the whole page.
- The note under the signals and the percentages say "the matrix". Live
  says "the sample" when it runs on sample data, which the preview site
  never does.

### Reports

- **New feature: the Full matrix download ends with a Governing Body
  column** (Federal, State, Other, or Not recorded). Live's file ends at
  Additional Links. **New feature.**
- **The page is Reports, not Reporting**: the menu label, the heading and
  the backbar say Reports, and its address is `/risk/reports/` (Partial
  URL `reports`). Live's screen is Reporting (`#/reporting`). Live's old
  address `#/reporting` opens `/risk/reports/`. The menu heading stays
  Risk and Reporting, as live.
- **The tab is in the address** (`?tab=data`, `?tab=export`). Live keeps
  it only while the screen is open. **Needs sign-off before live.**
- The Download buttons show as unavailable for a moment while the data
  loads. Full matrix also reads each function's description, reporting
  requirement and deadline narrative when clicked (the matrix loads
  without them), so it is unavailable for the moment that takes.

### Flagged for Review

- **The menu label is Flagged Items**, as live's menu; the page heading
  and backbar say Flagged for Review, as live.

### Restricted pages and Access Denied

- **Someone who is not an administrator** never sees Risk Dashboard,
  Reports or Flagged for Review: Power Pages leaves them out of the
  menu and sends a typed address to the site's default Access Denied
  page (`?ReturnUrl=` in the address). **The access-denied message there
  is Power Pages' default wording**, not live's "Administrator access
  required" and "Risk and Reporting is limited to compliance office
  staff..." text, and the page has the site's header and footer but no
  Matrix backbar. Live draws its message in place of the screen. **Needs
  sign-off before live** (see Site-wide).
- **An administrator using View as** someone without administrator
  rights sees live's "Administrator access required" in place of the
  page, as live, and Switch to Admin view brings it back.

### Definitions

- **The terms are in the page copy**, so they show before the script
  runs; the four figures appear once the data loads. Live shows its
  loading screen until then.

### Deadlines

- **The filters are in the address** (`scope`, `view`, `month`, `q`,
  `sort`, `all=1` for All deadlines), as on Compliance Functions, so Back
  from a function, a reload or a shared link opens the same view. Live
  keeps them only while the screen is open, so it starts again from Open,
  this month and the calendar. A month from the address opens with no day
  picked (as after Previous or Next); this month opens with today picked,
  as live. **Needs sign-off before live.**
- **While the data loads**, the heading, filters and tabs are already on
  the page, with "Loading the Compliance Matrix" where the calendar goes.
  Live shows its loading screen in place of the whole page.
- **Type on the DDS scale** (see Site-wide): function names in the
  calendar's day cells are larger than live's, so a long name is cut off
  sooner (for example "Gainful Employment..." where live fits "Gainful
  Employment Disclosure").
- Spacing in the script uses tokens, with a `calc()` of a token where
  live's value falls between two, so it matches.

---

## Handoff guide: rules for this site

- **How to edit:** open the page's **Edit code** (VS Code for the Web), open
  the page on the preview site in a second window, save, refresh. The
  Design Studio canvas shows only the header and footer for Matrix pages;
  that is expected. Do not use the canvas to edit, and do not use **Edit
  site header** or **Edit site footer**: they rewrite the Header and Footer
  web templates, which hold the Matrix's header and footer. Edit those
  templates in Power Pages Management.
- **Set a new page's Partial URL straight away.** When you create a page
  in Design Studio, open its **Page settings** and set **Partial URL**
  (for example `deadlines`) before anything else: Design Studio names it
  after the title otherwise. If the address is still wrong, open Power
  Pages Management > Web Pages > the page > its English **localized
  content** record, and set the same Partial URL there too. This has
  happened on each page so far.
- **Deadlines: what to edit where.** In the page copy: the heading
  ("Deadlines"), the eyebrow, both subtitles and the reminder line, the
  search box's placeholder, the Scope and Sort options, My deadlines and
  All deadlines, the Calendar and List tabs, and the words in
  `#cm-dl-words` (the empty views, Coming up, Nothing ahead, the two Add
  to my calendar buttons). In `custom.js`: the rows and cards, the
  calendar, the side panel, the pills, the count, and the wording with
  numbers in it ("n overdue", "n deadlines this month", "The next n in
  this view").
- **The other pages: what to edit where.** In each page copy: the
  heading, eyebrow and subtitle, the filter labels and their options'
  wording (keep each `value`), the tabs' names, fixed text such as
  Reports' report list, model notes and exports, Definitions' terms,
  the Risk Dashboard's section and signal names,
  and the words in each `#cm-...-words` list (empty lists and similar).
  In `custom.js`: anything with a number or a name from the data in it
  (rows, cards, figures, counts, the heat map, the profile, dialogs, "n
  flagged for review", "n upcoming").
- **Write page copies to read easily by hand.** Put Liquid where it reads
  naturally, including inside tags: `data-id="{{ cm_id }}"`,
  `class="risk {{ cm_risk | escape }}"`, `<tr ...{% if forloop.index > 15 %}
  hidden{% endif %}>`. Give the script its values in `data-` attributes.
  Escape names and other text with `| escape`. In a Liquid string used as
  a marker, use square brackets (`"[High]"`), and use `remove: "|"` rather
  than `replace: "|", ""` (Power Pages reads `replace` as a pattern). Keep
  `{{`, `{%` and `}}` out of `custom.js`.
- Never use the font settings in Design Studio's **Styling** workspace on
  this site. They write `portalbasictheme.css`, whose font rules (for
  example `a, .a { font-family: Arial }`, and Arial on paragraphs)
  override the brand fonts. `cm-matrix.css` gives links, form controls and
  text elements (`p`, `li`, `td`, `th`, `label`, `dd`, `dt`) the brand font
  back. The text-element rule uses `:where()` so it stays weaker than the
  Matrix's serif rules (a wider `:is()` version turns Home's serif lede
  into Sherman Sans).
- **Page-level CSS overrides need an ID selector.** `cm-matrix.css` loads
  after a page's custom CSS, so a page rule that uses only a class (for
  example `.mx-rail { ... }`) loses to the same rule in `cm-matrix.css`.
  Use the element's ID, for example
  `#cm-fn-rail { position: static; max-height: none; overflow: visible }`.
  `position: sticky` does not work on Power Pages, so do not rely on it.
- **Spacing comes from the `--s-*` tokens.** Write `var(--s-3)`, not
  `12px`. For a size between two tokens, write a `calc()` of tokens with
  the pixel size in a comment, for example
  `calc(var(--s-4) + var(--s-1)) /* 20px */`. `Check-ManualSetup.ps1`
  flags any other spacing value.
- **Hand edits on the site:** if you change a page's code or a web file on
  the site, say so (or send the edited file) before the next change to
  that file, so it is merged rather than overwritten.
- After editing a web file, raise `ComplianceMatrix/AssetVersion` by one
  and clear the cache (`/_services/about` > Clear cache), so browsers and
  the site fetch the new file.
- Risk Dashboard, Reports and Flagged for Review are restricted to
  Administrators, on the preview and (since December 11) on live. The
  other new pages' rules include Authenticated Users.

### The live site (since December 11, 2026)

- **Change the preview first.** Make the change on the preview, check it
  there, then copy the same file to live (Edit code for page code;
  download and upload for web files; the template Source). Raise
  `ComplianceMatrix/AssetVersion` on live too if a web file changed, and
  clear live's cache.
- **Never paste the preview Header into live unchanged.** Live runs on the
  older Power Pages data model, so its Header is
  `web-templates/header-live.liquid`: the same as `header.liquid` except
  the administrators query, which joins `adx_webrole_contact` (on
  `contactid`) to `adx_webrole` (on `adx_webroleid`), filtered on
  `adx_name` and `adx_websiteid = website.id`. A Header change goes into
  both files; paste `header-live.liquid` into live's Header.
  `portal/test/header-live.test.mjs` fails if the two drift apart. The
  Footer is the same on both sites.
- **New pages on live:** create them in Power Pages Management, on page
  template **CM Page** (web template: live's Default studio template), and
  set the Partial URL on the page and its English localized content
  record. Live's Default studio template page template now uses the
  standard web template too (it pointed at `Home`, a redirect script to
  the old app).
- **Live's settings differ on purpose:** `ComplianceMatrix/PreviewBanner`
  is `off`; the flow settings, write permissions and the CM Portal Action
  form are live's; Microsoft Entra ID is the default sign-in provider; the
  site agent is off. The full list is in `PROMOTION-PLAN.md`, section
  10.2.
- **The old app's records stay until April:** the old page (partial URL
  `compliance-matrix-retired`, Draft), CM Legacy with `cm-matrix.css`
  (read through `ComplianceMatrix/CssUrl`), `cm-matrix.js`, and the
  `Compliance Matrix` page template. Do not run `deploy-cm.ps1` against
  live.

## Changing a file later

The files in this folder are the source of truth. Edit them here (and on
the site); do not regenerate them. `portal/tools/make-manual-setup.mjs`
made the first versions, and it refuses to overwrite a file that was
edited since it wrote it, even with `--force`.

1. Edit it: for a web file, replace the file in the record's **File
   Content** field in Power Pages Management (or edit it in VS Code for the
   Web); for a page's code, use Edit code.
2. If a web file changed, raise `ComplianceMatrix/AssetVersion` by one and
   clear the cache (`/_services/about` > Clear cache), so browsers and the
   site fetch the new file.
3. Run `Check-ManualSetup.ps1` on the repo copy before pasting, and copy
   the edited file back into this folder so the repo stays the record.

Two rules for any `.js` file here, both checked by `Check-ManualSetup.ps1`:
no `<script` text anywhere in it (Power Pages would add a nonce to it), and
no em dashes.
