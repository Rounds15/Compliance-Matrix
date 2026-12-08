# Deploy checklist: the remaining pages of the preview site

For the **Compliance Matrix Preview** site only. Nothing here touches the
live site (Syracuse Compliance Matrix), any flow, any table or any record.

Create the pages in this order. Each section gives the page's name,
parent, menu placement, exact Partial URL, permissions, any Redirect or
site marker, which file goes where, and what to check.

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

**Web files: no changes in this build.** `cm-core.js`, `cm-ui.js`,
`cm-vendor.js`, `cm-matrix.css` and the templates stay as they are, so
`ComplianceMatrix/AssetVersion` stays as it is. **No new site settings**,
no new table permissions: the pages read the tables the shared files
already read.

Sign in as an administrator for the checks unless a check says otherwise.
For the "not an administrator" checks, use a second account that is not
in the Administrators web role, or a private window signed in as one.

---

## 1. No Access, and the Access Denied site marker

Created first, so the administrators' pages (sections 7 to 9) have
somewhere to send everyone else.

| | |
|---|---|
| Page name | **No Access** |
| Parent | Home |
| Menu | **Other pages** (not in Main navigation) |
| Partial URL | `no-access` (address `/no-access/`) |
| Permissions | Restricted to **Authenticated Users** |
| Files | `pages/no-access/` |
| Redirect | none |

**Site marker** (Power Pages Management, website picker: **Compliance
Matrix Preview**) > Site Markers:

1. Open the marker named **Access Denied** whose Website is Compliance
   Matrix Preview. Check the Website column before you change it: the
   live site has its own Access Denied marker, which must stay as it is.
2. Set **Page** to **No Access**. Save. Leave the starter "Access
   Denied" page in place.
3. If the preview site has no Access Denied marker, + New: Name `Access
   Denied`, Website Compliance Matrix Preview, Page No Access.
4. Clear the cache.

Power Pages then sends anyone who opens a page their web roles do not
allow to `/no-access/?ReturnUrl=<the page>`.

**Checks:**

1. Open `/no-access/` as an administrator: "Administrator access
   required", the message that starts "You are previewing the matrix as
   someone without administrator rights", and **Switch to Admin view**.
2. Open `/no-access/?ReturnUrl=/risk/dashboard/`: the backbar reads
   "Risk and Reporting / No access".
3. Back to Home opens Home.
4. F12 > Console: no red errors.

(The redirect itself is checked in section 7, once a page is restricted.)

---

## 2. Directory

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

## 3. Executive Team

| | |
|---|---|
| Page name | **Executive Team** |
| Parent | Home |
| Menu | Main navigation, top level. Once Risk and Reporting exists (section 5), drag Executive Team after it, as live's menu |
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

## 4. Definitions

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

## 5. Risk and Reporting (menu heading), then 6. Gap Tracker, then its Redirect

### 5. Risk and Reporting

| | |
|---|---|
| Page name | **Risk and Reporting** |
| Parent | Home |
| Menu | Main navigation, top level (after Browse) |
| Partial URL | `risk` (address `/risk/`) |
| Permissions | Restricted to **Authenticated Users** and **Administrators** |
| Files | none: leave its content empty, as Browse |
| Redirect | to Gap Tracker, below, once Gap Tracker exists |

### 6. Gap Tracker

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
   once section 9 is done).
3. Closed, and the risk level list, change the cards; the address
   follows (`?tab=closed&level=High`). Reload: the same view.
4. A gap opens its dialog. Type a closure note > Mark as closed: "This
   is the preview site, so this change was not saved." On the Closed tab,
   Reopen gap with a reason: the same message.
5. As someone who is not an administrator: the subtitle "The compliance
   gaps on the functions you are in the Accountability Structure for.",
   and only their gaps.

---

## 7. Risk Dashboard

| | |
|---|---|
| Page name | **Risk Dashboard** |
| Parent | **Risk and Reporting** |
| Menu | Main navigation, under Risk and Reporting (second) |
| Partial URL | `dashboard` (address `/risk/dashboard/`) |
| Permissions | **Restricted to Administrators only** (turn off inheriting, then select only Administrators) |
| Files | `pages/risk-dashboard/` |
| Redirect | none (the Access Denied marker, section 1, handles everyone else) |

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
   menu, and opening `/risk/dashboard/` lands on `/no-access/` with
   "Risk and Reporting is limited to compliance office staff..." and Back
   to Home.

---

## 8. Reporting

| | |
|---|---|
| Page name | **Reporting** |
| Parent | **Risk and Reporting** |
| Menu | Main navigation, under Risk and Reporting (third) |
| Partial URL | `reporting` (address `/risk/reporting/`) |
| Permissions | **Restricted to Administrators only** |
| Files | `pages/reporting/` |
| Site settings | none new. It reads `ComplianceMatrix/PowerBIUrl` and `ComplianceMatrix/PowerBIEmbedUrl` if you set them later; until then Open in Power BI goes to `https://app.powerbi.com` and the frame shows how to set the embed link. |

**Checks:**

1. Embedded report, Datasets and connection, and Exports switch; the
   address follows (`?tab=data`, `?tab=export`).
2. Datasets and connection: a Rows figure beside each table.
3. Exports: each Download saves a file (compliance-matrix.csv,
   compliance-deadlines.ics, compliance-gaps.csv,
   compliance-ownership.csv).
4. As someone who is not an administrator: `/risk/reporting/` lands on
   `/no-access/`.

---

## 9. Flagged for Review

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
   `/no-access/`.

---

## After the last page

- Menu order under Risk and Reporting: Gap Tracker, Risk Dashboard,
  Reporting, Flagged Items. Top level: Browse, Risk and Reporting,
  Executive Team (Home is drawn by the header).
- Home's links: "Open gaps" opens the Gap Tracker, the Risk Dashboard
  card opens the dashboard, "Open the directory" opens Directory.
- Old links: `/#/directory`, `/#/executives`, `/#/gaps`, `/#/risk`,
  `/#/reporting`, `/#/flags` and `/#/definitions` open the new pages.
- F12 > Console on each page: no red errors.
