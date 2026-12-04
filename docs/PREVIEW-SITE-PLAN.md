# Compliance Matrix Preview: no-build restructure plan

Status: PLAN ONLY. Nothing has been converted, uploaded or downloaded.
Waiting for approval and for the answers in "Questions before I start".

Target: the new site **Compliance Matrix Preview** only. The live site
(Syracuse Compliance Matrix, syracuse-compliance-matrix.powerappsportals.com)
is not touched by anything in this plan, and `portal/` (the live build) stays
exactly as it is so live hotfixes keep working during the transition.

---

## 1. Design decisions

### 1.1 Where things live in the repo

```
pages/
  compliance-matrix-preview/        the folder pac creates; directly holds website.yml
    website.yml
    sitesetting.yml                 (or site-settings/, whichever the real download uses)
    web-files/                      every .js, .css, font and image, each with its .webfile.yml
    web-templates/                  Compliance Matrix, CM Site Header, CM Site Footer, CM Sign In
    page-templates/                 Compliance Matrix
    web-pages/                      Home (as downloaded), compliance-matrix
    web-roles/                      as downloaded from the preview site
    table-permissions/              generated, Read only
    .portalconfig/                  pac's manifest, kept so upload only sends changes
    (everything else pac downloads, kept as downloaded)
scripts/
  cm-sites.json                     the two website IDs, names and URLs (preview + live)
  Check-CMSite.ps1                  the safety and content checks (PowerShell, no Node)
  Deploy-CMSite.ps1                 -Target preview|live, preview by default
  Pull-CMPreview.ps1                download preview back into pages/ and commit
tools/
  check_site.mjs                    the same checks in Node, run by the tests
  vendor_react.mjs                  one-time: makes the vendored React files (only for a React upgrade)
HANDOFF.md
```

The exact file and folder names under `pages/` come from a real
`pac pages download --modelVersion Enhanced` of the preview site (step 0),
not from memory. That download also gives the GUIDs I need and cannot invent
safely: the website ID, the Home page ID, publishing state IDs, the web role
IDs.

### 1.2 Web file URLs

Power Pages serves a web file whose parent page is Home at `/<partial URL>`.
A partial URL cannot contain a slash, so the files are flat, with a prefix
that says what they are. Every import uses that served URL, for example:

```js
import { fmtDate } from "/cm-lib-dates.js";
```

### 1.3 JavaScript without a build

- **ES modules**, one per source file, loaded with
  `<script type="module" src="/cm-matrix.js">`.
- **htm** instead of JSX: `html\`<${Icon} name="search" />\``. One small new
  module, `cm-ui-html.js`, binds htm to `React.createElement` and every UI
  file imports `html` from it.
- **React 18.3.1 and ReactDOM 18.3.1** (the versions in use today), vendored
  as ES module web files: `cm-react.js`, `cm-react-dom.js` (imports
  `/cm-react.js`), and `cm-htm.js` (htm 3.1.1). Production builds. Made
  once by `tools/vendor_react.mjs` from the npm packages and committed, so
  nothing is fetched from a CDN and nothing needs rebuilding unless React is
  upgraded.
- **Conversion method**: a one-time script I run here turns each `.jsx` into
  htm using the Babel parser (not hand edits), so props, spreads, fragments,
  keys and whitespace convert the same way every time. Then I read and tidy
  each file.
- **Cache busting**: today the build stamps a content hash into `?v=`. With
  no build, the Compliance Matrix template writes an import map that adds
  `?v={{ settings['ComplianceMatrix/AssetVersion'] }}` to every module and
  stylesheet. `Deploy-CMSite.ps1` sets that setting to the commit ID (or the
  time) on every deploy. After an edit in the browser editor, bump the
  setting by hand (HANDOFF.md says how), or wait for the cache to expire.
- **`<script` guard**: React DOM contains a `"<script>"` string. The vendor
  script writes it as `\x3Cscript`, the same escape the build uses today.
  `src/config.js` has `<script>` in a comment; the new file rewords it.
  `Check-CMSite.ps1` and `tools/check_site.mjs` fail if any `.js` web file
  contains `<script` (any case).

### 1.4 CSS, fonts, images

Matrix page, linked in this order by the template (same order as the build
today, so the cascade is unchanged):

| Web file | From |
|---|---|
| `cm-fonts.css` | `styles/fonts.css`, with `url("/sherman-sans-400.woff2")` etc. instead of embedded data |
| `cm-tokens.css` | `styles/tokens.css` |
| `cm-dds.css` | the PURGED DDS the build produces today, written out once, unminified, and frozen |
| `cm-app.css` | `styles/app.css`, then `styles/detail.css`, then `styles/portal.css` (three labelled sections) |
| `cm-extras.css` | `styles/extras.css` |

Site header and footer on every other page: `cm-fonts.css` + `cm-site.css`
(from `site/site.css`, with the Block S as `url("/cm-block-s.png")`).

Fonts: the eight `sherman-*.woff2` files as their own web files.
Images: `cm-block-s.png`, `cm-wordmark-knockout.svg`; the JS that imported
them as data URLs uses those URLs instead.

The full 278 KB `dds.css` stays in the repo (not uploaded) under
`pages-reference/`, so a class the DDS has but the snapshot dropped can be
copied in by hand later.

### 1.5 Preview-site safety

Both sites are in the same Dataverse environment and share the same tables,
and `pac pages upload` takes no website ID: it writes to whichever site the
folder's `website.yml` names. So the guard is on the folder:

1. **Fresh GUIDs only.** Every record I add gets a new GUID. Nothing is ever
   copied from a download of the live site, because a live record's ID in
   the preview folder would make an upload overwrite the live record.
2. **`Check-CMSite.ps1` refuses to pass** unless: `website.yml` is the
   preview website ID; every `.yml` that names a website names the preview
   one; no GUID in the folder equals the live website ID; every
   `ComplianceMatrix/Flow/*` setting exists and is empty; every table
   permission has Read only (no Create, Write, Delete, Append, Append To);
   no `.js` web file contains `<script`; no file contains an em dash; every
   `import` in a web file points at a web file that exists.
3. **`Deploy-CMSite.ps1 -Target preview`** runs the check, prints the site
   name, website ID and environment, shows `pac auth list`, and waits for you
   to type `PREVIEW` before it runs `pac pages upload`. It refuses if the
   folder's `website.yml` is not the preview ID.
4. **`-Target live`** needs `-Live` and `-ConfirmWebsiteId <live id>`, and
   then a typed `LIVE`. It never uploads `pages/compliance-matrix-preview`
   to live (those IDs are the preview's records). It downloads live into a
   NEW folder you name (never `C:\Users\bwrounds\PowerPages\ComplianceMatrix`),
   copies file content into the matching live records by name, adds missing
   web files with fresh GUIDs, leaves live site settings, web roles and table
   permissions alone, shows the list, and uploads only after confirmation.
   It is written in this work but not run.

**Preview table permissions** (generated, preview website, Read only). These
mirror the Read rows of `docs/DATAVERSE-MIGRATION.md` section 5:

| Name | Table | Scope | Privileges |
|---|---|---|---|
| CM Preview Read | su_riskarea, su_domain, su_compliancefunction, su_compliancedirectory, su_functionownership, su_counselassignment, su_compliancedeadline, su_functionflag | Global | Read |
| CM Preview Read gaps | su_compliancegap | Parent: CM Preview Read (su_compliancefunction), su_compliancefunction_su_compliancegap | Read |
| CM Preview Admin read gaps | su_compliancegap | Global | Read (Administrators only, as CM Administer gives today) |
| CM Preview Read links | su_functionlink | Global | Read |
| CM Preview Assessments | su_assessment, su_assessmentresponse, su_assessmentschedule | Global | Read (Administrators) |
| CM Preview Self | contact | Self | Read |

Nothing for su_portalaction, su_archive or su_calendarinvite. No Append To
anywhere (the live CM Self has Append To on contact; the preview does not
need it, because it cannot create a Portal Action).

**Preview site settings**: `ComplianceMatrix/Backend` = `dataverse`; every
`ComplianceMatrix/Flow/*` present and empty (Read, Write, AdminWrite,
FindPerson, Action, Calendar); `ComplianceMatrix/AssetVersion`; the twenty
`Webapi/<table>/enabled` and `/fields` settings copied from section 5 (the
values already in `WEBAPI_FIELDS`); no Web API setting for su_portalaction,
contact or su_archive. No CM Portal Action basic form on the preview site.

With that, on the preview: reads work; completing, closing, flagging and
deleting show the page's existing "cannot be saved" message (Flow/Action
empty, no basic form, no permission); Add to my calendar downloads a `.ics`
file instead of sending invitations (Flow/Calendar empty); admin edits are
refused by the Web API with 403, which the page shows as an error.

---

## 2. File-by-file inventory

Every web file has partial URL = file name, parent page Home, Published.

### JavaScript (ES modules)

| Today (`portal/src`) | Web file |
|---|---|
| `main.jsx` | `cm-matrix.js` (entry) |
| `config.js` | `cm-config.js` |
| `lib/dates.js` | `cm-lib-dates.js` |
| `lib/deadlines.js` | `cm-lib-deadlines.js` |
| `lib/risk.js` | `cm-lib-risk.js` |
| `data/model.js` | `cm-data-model.js` |
| `data/store.js` | `cm-data-store.js` |
| `data/transport.js` | `cm-data-transport.js` |
| `data/actionform.js` | `cm-data-actionform.js` |
| `data/links.js` | `cm-data-links.js` |
| `data/ownership.js` | `cm-data-ownership.js` |
| `data/adapters/sample.js` | `cm-adapter-sample.js` |
| `data/adapters/sample-data.js` | `cm-adapter-sample-data.js` |
| `data/adapters/sharepoint.js` | `cm-adapter-sharepoint.js` |
| `data/adapters/dataverse.js` | `cm-adapter-dataverse.js` |
| (new) | `cm-ui-html.js` (htm bound to React) |
| `ui/parts.jsx` | `cm-ui-parts.js` |
| `ui/App.jsx` | `cm-ui-app.js` |
| `ui/Header.jsx` | `cm-ui-header.js` |
| `ui/Home.jsx` | `cm-ui-home.js` |
| `ui/Definitions.jsx` | `cm-ui-definitions.js` |
| `ui/Functions.jsx` | `cm-ui-functions.js` |
| `ui/FunctionDetail.jsx` | `cm-ui-function-detail.js` |
| `ui/Ownership.jsx` | `cm-ui-ownership.js` |
| `ui/Links.jsx` | `cm-ui-links.js` |
| `ui/Deadlines.jsx` | `cm-ui-deadlines.js` |
| `ui/DeadlineEditor.jsx` | `cm-ui-deadline-editor.js` |
| `ui/Completion.jsx` | `cm-ui-completion.js` |
| `ui/Directory.jsx` | `cm-ui-directory.js` |
| `ui/ExecutiveTeam.jsx` | `cm-ui-executive-team.js` |
| `ui/GapTracker.jsx` | `cm-ui-gap-tracker.js` |
| `ui/RiskDashboard.jsx` | `cm-ui-risk-dashboard.js` |
| `ui/Reporting.jsx` | `cm-ui-reporting.js` |
| `ui/Flags.jsx` | `cm-ui-flags.js` |
| `ui/Taxonomy.jsx` | `cm-ui-taxonomy.js` |
| `ui/Palette.jsx` | `cm-ui-palette.js` |
| `ui/NoAccess.jsx` | `cm-ui-no-access.js` |
| `ui/calendar.js` | `cm-ui-calendar.js` |
| `ui/exports.js` | `cm-ui-exports.js` |
| `site/site.js` | `cm-site.js` (classic script, not a module, as today) |
| npm `react` 18.3.1 | `cm-react.js` (vendored) |
| npm `react-dom` 18.3.1 | `cm-react-dom.js` (vendored, `<script` escaped) |
| npm `htm` 3.1.1 | `cm-htm.js` (vendored) |

### CSS, fonts, images

| Today | Web file |
|---|---|
| `styles/fonts.css` | `cm-fonts.css` |
| `styles/tokens.css` | `cm-tokens.css` |
| `styles/dds.css` (purged by the build) | `cm-dds.css` (frozen snapshot) |
| `styles/app.css` + `detail.css` + `portal.css` | `cm-app.css` |
| `styles/extras.css` | `cm-extras.css` |
| `site/site.css` | `cm-site.css` |
| `styles/fonts/sherman-*.woff2` (8) | `sherman-sans-400.woff2` ... `sherman-serif-700i.woff2` (8 web files) |
| `assets/block-s.png` | `cm-block-s.png` |
| `assets/wordmark-knockout.svg` | `cm-wordmark-knockout.svg` |

### Web templates, page template, web page

| Today (`portal/power-pages`) | Preview record | Change |
|---|---|---|
| `compliance-matrix.webtemplate.liquid` | Web template "Compliance Matrix" | links the five stylesheets; import map with `AssetVersion`; `<link rel="modulepreload">` for the entry; `<script type="module">`; data- attributes unchanged |
| `site-header.webtemplate.liquid` | Web template "CM Site Header" | links `cm-fonts.css` + `cm-site.css`; `AssetVersion` instead of the hash |
| `site-footer.webtemplate.liquid` | Web template "CM Site Footer" | none |
| `cm-sign-in.webtemplate.liquid` | Web template "CM Sign In" | none |
| (Portal Management, by hand today) | Page template "Compliance Matrix" | Web Template type, website header and footer off |
| (Design Studio, by hand today) | Web page "Compliance Matrix", `/compliance-matrix/` | page permission for the roles in question 3 |
| (website record) | `website.yml` header/footer template | CM Site Header / CM Site Footer |

Not moved: `webpages/home/` (Home page metrics) unless you want it on the
preview (question 6). `portal/` stays as the live build until promotion.

---

## 3. Behaviour that cannot stay identical without a build

1. **`portal/dist/preview.html` opened from disk.** Browsers do not run ES
   modules from `file://`. The preview site takes its place; the tests and
   screenshots use the mock portal over http.
2. **Cache busting** moves from an automatic content hash to the
   `ComplianceMatrix/AssetVersion` setting: automatic through
   `Deploy-CMSite.ps1`, by hand after a browser-editor edit.
3. **First load** is about 45 smaller requests instead of 2 large ones.
   Modulepreload and HTTP/2 keep it close; I will measure it on the preview.
4. **Fonts and images are fetched, not embedded**, so a brief font swap is
   possible on a cold cache. The template preloads the two faces used above
   the fold.
5. **The DDS is frozen.** The build re-purges it from the source on every
   build; with no build, a DDS class used for the first time later has to be
   copied into `cm-dds.css` from the reference copy.
6. **Browser floor.** Import maps need Chrome/Edge 89, Firefox 108,
   Safari 16.4. Older browsers still run the modules but without `?v=`. The
   build today targets Safari 14. Source syntax is otherwise unchanged.
7. **Not minified.** Larger transfer (Power Pages compresses it), readable
   in the editor and in DevTools.
8. **The admin list in View as.** The template's fetchxml finds the web role
   by name. Both sites have a role named "Administrators" in the same
   environment, so on the preview it can list live administrators too.
   Display only. I propose filtering on `website.id` in the preview copy
   (question 5).
9. **Signing in to the preview can write to Dataverse.** Someone who has
   never signed in to the live site gets a new Contact and sign-in record,
   and the existing flow "CM - Link directory to contact" fires on a new
   sign-in record and updates su_compliancedirectory. I will not touch the
   flow. The preview-side mitigation is to turn off registration on the
   preview, so only people who already have a sign-in can get in
   (question 4).

---

## 4. Tests against the new layout

| Test | Plan |
|---|---|
| `test/data.test.mjs` | Imports move to `pages/.../web-files/cm-*.js`. A small Node resolve hook (`test/webfiles-loader.mjs`, `node --import`) maps `/cm-*.js` to that folder. The template checks read the new template files. |
| `test/e2e.mjs` + `mock-portal.mjs` | The mock serves any `/cm-*`, `/sherman-*` file from `web-files/` and renders the templates from `web-templates/`. The test steps stay the same. |
| `test/shots.mjs` | Moves from `file://preview.html` to the mock portal. I also take before (current build) and after shots of each screen, Admin and User view, desktop and 390 px, and diff them. |
| `test/flows.test.mjs`, `linkcheck.test.mjs` | Unaffected (they test the solution's flows and links). |
| `npm run check` (dist is current) | No dist for the preview. Replaced by `tools/check_site.mjs`, the Node twin of `Check-CMSite.ps1`. |

If a test turns out to depend on the bundle itself (for example a check on
the version hash), I will say which one and why, rather than drop it.

---

## 5. Steps after approval (one area at a time)

Each step ends with how to verify it. Nothing is uploaded before step 7.

0. **Baseline download (you, after I print the target).** Download the
   preview site into a new, empty folder, e.g.
   `C:\Users\bwrounds\PowerPages\CMPreview`, and get it to me (question 2).
   I commit it under `pages/` unchanged. *Verify:* the commit is the
   untouched download; `website.yml` shows the preview ID.
1. **Checks and site config file.** `scripts/cm-sites.json`,
   `Check-CMSite.ps1`, `tools/check_site.mjs`. *Verify:* run
   `Check-CMSite.ps1`; it passes on the baseline except the checks that need
   files from later steps, and fails when pointed at a copy with a fake live ID.
2. **Vendored React, htm, and the non-UI modules** (`lib`, `data`,
   adapters, config). *Verify:* `data.test.mjs` passes against the new files
   (I run it and paste the result).
3. **UI modules and the entry** (htm conversion). *Verify:* e2e passes;
   screenshot diff, old build against new, for every screen.
4. **CSS, fonts, images.** *Verify:* screenshot diff again, site header
   preview included; a check that no CSS `url()` points at a missing file.
5. **Templates, page template, web page, site settings, table permissions.**
   *Verify:* the check script shows Flow settings empty and every permission
   Read only; I list every new record with its GUID.
6. **Deploy and pull scripts.** *Verify:* `Deploy-CMSite.ps1 -WhatIf` and
   `Pull-CMPreview.ps1 -WhatIf` print the target and the pac command and run
   nothing.
7. **First upload to the preview (you, after confirming the target).**
   *Verify on the preview:* `/cm-matrix.js` is served as JavaScript (DevTools
   Network, Content-Type); no console errors; each screen loads data; a write
   (Mark complete) shows the "cannot be saved" message; Add to my calendar
   downloads a file; with the live CSP setting copied to the preview, the
   modules still load (proves the nonce handling).
8. **HANDOFF.md.**

---

## 6. Questions before I start

1. **Preview website ID** (and environment URL). Also the **live website
   ID**, so the scripts can refuse it explicitly.
2. **How the baseline download reaches me.** Can you zip
   `C:\Users\bwrounds\PowerPages\CMPreview` and upload it to this branch on
   GitHub (Add file > Upload files)? Is git installed on your machine (the
   pull script's commit step needs it; otherwise it stops after the download
   and you upload the changed files)?
3. **Who can open the preview**: Administrators and a Testers role (as live
   before cutover), or Administrators only?
4. **Turn off registration on the preview** (item 9 above)? Recommended.
5. **Filter the admin fetchxml by website** in the preview template (item 8)?
   Recommended.
6. **Home page metrics** (`webpages/home`) on the preview too, or matrix,
   header, footer and sign-in only?
