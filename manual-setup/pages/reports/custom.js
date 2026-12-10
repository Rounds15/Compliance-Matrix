/* Reports: the custom JavaScript of the Power Pages page "Reports"
   (/risk/reports/). Paste into the page's Edit code > JavaScript.

   Liquid in the page copy draws nearly all of the page (the heading, Open
   in Power BI, the tabs, the embedded report, the report list, the
   datasets, the model notes, the exports). This script adds, as live
   (portal/src/ui/Reporting.jsx):
   - the row count of each dataset, from the data as loaded
   - the Download buttons: Full matrix (CSV), Deadline calendar (ICS), Gap
     register (CSV), Ownership chains (CSV)
   - the tabs' switching, with the tab in the address (?tab=data,
     tab=export). Live keeps the tab only while the screen is open.
   - No access, in place of the page, for an administrator using View as
     someone without administrator rights

   Power Pages runs this as an inline script and may run Liquid over it,
   so it has no import statements (it loads the shared web files with
   import()) and no Liquid markers. */

(async function () {
  "use strict";
  const { html, createPortal, useState, useEffect } = await import("/cm-vendor.js");
  const { matrixCsv, gapsCsv, ownershipCsv, deadlinesIcs, download } = await import("/cm-core.js");
  const { NoAccess, useApp, mountLiquidPage } = await import("/cm-ui.js");

  const $ = id => document.getElementById(id);
  const TABS = ["embed", "data", "export"];
  const tabFromUrl = () => { const t = new URLSearchParams(window.location.search).get("tab"); return TABS.includes(t) ? t : "embed"; };

  function useRestricted(denied) {
    useEffect(() => {
      document.querySelector("#cm-main > .page").hidden = denied;
      const t = $("cm-title");
      if (t.dataset.cmTitle == null) t.dataset.cmTitle = t.textContent;
      t.textContent = denied ? "No access" : t.dataset.cmTitle;
    });
  }

  function ReportsLive() {
    const { ds, today, fullAccess, ensureText, flash } = useApp();
    const [tab, setTab] = useState(tabFromUrl);
    const denied = !!ds && !fullAccess;
    useRestricted(denied);

    /* the tabs and the Download buttons, as Liquid drew them */
    useEffect(() => {
      const tabs = document.querySelector("#cm-main .tabs");
      const onTab = e => { const b = e.target.closest("[data-tab]"); if (b) setTab(b.dataset.tab); };
      tabs.addEventListener("click", onTab);
      return () => tabs.removeEventListener("click", onTab);
    }, []);
    useEffect(() => {
      if (!ds) return undefined;
      const host = window.location.hostname || "syr.edu";
      const RUN = {
        /* the descriptions, reporting requirements and deadline narratives
           are read for the file: the matrix loads without them */
        matrix: async b => {
          b.disabled = true;
          try { download("compliance-matrix.csv", matrixCsv(ds, ensureText ? await ensureText(null) : null), "text/csv;charset=utf-8"); }
          catch (e) { flash("The matrix could not be exported: " + e.message, "error"); }
          finally { b.disabled = false; }
        },
        /* Reports opens only for administrators, who get every deadline */
        calendar: () => download("compliance-deadlines.ics", deadlinesIcs(ds.allDeadlines.filter(d => d.due && d.status !== "Completed"), host), "text/calendar;charset=utf-8"),
        gaps: () => download("compliance-gaps.csv", gapsCsv(ds, today), "text/csv;charset=utf-8"),
        ownership: () => download("compliance-ownership.csv", ownershipCsv(ds), "text/csv;charset=utf-8")
      };
      const buttons = [...document.querySelectorAll("[data-export]")];
      const onClick = e => RUN[e.currentTarget.dataset.export](e.currentTarget);
      buttons.forEach(b => { b.disabled = false; b.addEventListener("click", onClick); });
      return () => buttons.forEach(b => b.removeEventListener("click", onClick));
    }, [ds, today, ensureText, flash]);
    useEffect(() => {
      document.querySelectorAll("#cm-main .tabs [data-tab]").forEach(b => {
        const on = b.dataset.tab === tab;
        b.className = "tab" + (on ? " on" : "");
        b.setAttribute("aria-selected", String(on));
      });
      document.querySelectorAll("[data-panel]").forEach(p => { p.hidden = p.dataset.panel !== tab; });
      if (ds) {
        const COUNT = { functions: ds.fns.length, ownership: (ds.raw.ownership || []).length, deadlines: ds.allDeadlines.length,
          gaps: ds.gaps.length, flags: ds.allFlags.length, people: ds.people.length };
        document.querySelectorAll("[data-count]").forEach(td => { td.textContent = String(COUNT[td.dataset.count]); });
      }
      const url = window.location.pathname + (tab !== "embed" ? "?tab=" + tab : "") + window.location.hash;
      if (url !== window.location.pathname + window.location.search + window.location.hash) window.history.replaceState(window.history.state, "", url);
    });

    if (denied) return createPortal(html`<${NoAccess} />`, $("cm-noaccess"));
    return null;
  }

  mountLiquidPage({ screen: "Reports", Live: ReportsLive, parentUrl: "/risk/gaps/" });
})();
