/* Deadlines: the custom JavaScript of the Power Pages page "Deadlines"
   (/browse/deadlines/). Paste into the page's Edit code > JavaScript.

   Liquid in the page copy draws the frame: the heading and subtitles, the
   search box, Scope, Sort, My deadlines / All deadlines, the Calendar and
   List tabs, and the words for empty views. This script adds what depends
   on dates or on the viewer, as live (portal/src/ui/Deadlines.jsx):
   - whose deadlines: Admin view sees each deadline in the matrix; User
     view and View as see the viewer's own; an administrator in User view
     gets My deadlines / All deadlines
   - the "n overdue" pill (opens Overdue only, as a list) and "n due in 30
     days", the "n items" count
   - the month calendar (Previous, Today, Next, a day's deadlines in the
     side panel, Coming up, Add this month to my calendar)
   - the list (a table, or cards at 900px and narrower; the list is the
     first view at 700px and narrower), due pills, Complete? and Reverse,
     Add these deadlines to my calendar
   - the filters in the address (?scope=, view=, month=, q=, sort=, all=1),
     so Back from a function opens the page as it was. Live keeps them
     only while the screen is open.

   Power Pages runs this as an inline script and may run Liquid over it,
   so it has no import statements (it loads the shared web files with
   import()) and no Liquid markers. */

(async function () {
  "use strict";
  const { React, html, createPortal, useState, useEffect, useMemo } = await import("/cm-vendor.js");
  const { fmtDate, dayDiff, fiscalQ, MONTHS, deadlinesIcs, download } = await import("/cm-core.js");
  const { Icon, Avatar, Risk, Empty, DuePill, Busy, useMedia, useApp, CompleteButton, useVisibleDeadlines, useAddToCalendar,
    mountLiquidPage } = await import("/cm-ui.js");

  const $ = id => document.getElementById(id);
  const SCOPES = ["open", "late", "done", "all"];
  const SORTS = ["due", "owner", "cadence"];
  const byDue = (a, b) => a.due - b.due;
  const late = d => d.status === "Overdue";
  const DAYK = d => d.getFullYear() + "-" + (d.getMonth() + 1) + "-" + d.getDate();
  const monthKey = d => d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0");
  const phoneFirst = () => window.matchMedia("(max-width:700px)").matches ? "list" : "calendar";

  /* the words in the page copy (#cm-dl-words), with live's as the fallback */
  const LIVE_WORDS = {
    "list-empty-title": "Nothing here", "list-empty-sub": "No deadlines match this filter.",
    "cal-empty-title": "Nothing scheduled", "cal-empty-sub": "No deadlines match this filter.",
    "coming-up": "Coming up", "nothing-ahead": "Nothing ahead", "nothing-ahead-sub": "No upcoming deadlines in this view",
    "no-day": "No deadlines on the selected day.", "add-list": "Add these deadlines to my calendar", "add-month": "Add this month to my calendar"
  };
  const word = k => {
    const el = document.querySelector('#cm-dl-words [data-word="' + k + '"]');
    const t = el ? el.textContent.trim() : "";
    return t || LIVE_WORDS[k];
  };

  /* the filters, from the address */
  function fromUrl() {
    const qs = new URLSearchParams(window.location.search);
    const scope = qs.get("scope"), sort = qs.get("sort"), view = qs.get("view"), month = qs.get("month") || "";
    return {
      scope: SCOPES.includes(scope) ? scope : "open",
      sort: SORTS.includes(sort) ? sort : "due",
      view: view === "list" || view === "calendar" ? view : phoneFirst(),
      q: qs.get("q") || "",
      all: qs.get("all") === "1",
      month: /^\d{4}-\d{2}$/.test(month) ? month : ""
    };
  }
  /* ... and back into it, leaving out what is as the page opens without it */
  function toUrl(f, today) {
    const qs = new URLSearchParams();
    if (f.scope !== "open") qs.set("scope", f.scope);
    if (f.view !== phoneFirst()) qs.set("view", f.view);
    if (f.cursor && monthKey(f.cursor) !== monthKey(today)) qs.set("month", monthKey(f.cursor));
    if (f.q) qs.set("q", f.q);
    if (f.sort !== "due") qs.set("sort", f.sort);
    if (f.all) qs.set("all", "1");
    const s = qs.toString();
    return window.location.pathname + (s ? "?" + s : "") + window.location.hash;
  }

  function DeadlinesLive() {
    const { ds, adminView, fullAccess, today, openFn } = useApp();
    const mine = useVisibleDeadlines();
    const start = useMemo(fromUrl, []);
    const [allOn, setAllOn] = useState(start.all);
    const offerAll = fullAccess && !adminView;
    const everything = adminView || (offerAll && allOn);
    const visible = everything && ds ? ds.allDeadlines : mine;
    const [sort, setSort] = useState(start.sort);
    const [scope, setScope] = useState(start.scope);
    const [q, setQ] = useState(start.q);
    const [view, setView] = useState(start.view);
    /* the calendar's month, here so it can go in the address */
    const [cursor, setCursor] = useState(() => {
      const m = start.month.match(/^(\d{4})-(\d{2})$/);
      return m ? new Date(Number(m[1]), Number(m[2]) - 1, 1) : new Date(today.getFullYear(), today.getMonth(), 1);
    });
    const narrowDl = useMedia("(max-width:900px)");
    const dated = useMemo(() => visible.filter(d => d.due), [visible]);
    const rows = useMemo(() => {
      let r = dated.filter(d => scope === "all" || (scope === "open" && d.status !== "Completed") || (scope === "late" && late(d)) || (scope === "done" && d.status === "Completed"));
      const t = q.trim().toLowerCase();
      if (t) r = r.filter(d => (d.title + " " + d.functionName + " " + d.owner.n + " " + d.topic).toLowerCase().includes(t));
      return r.slice().sort((a, b) => sort === "due" ? byDue(a, b) : sort === "owner" ? a.owner.n.localeCompare(b.owner.n) || byDue(a, b) : a.cadence.localeCompare(b.cadence) || byDue(a, b));
    }, [dated, sort, scope, q]);
    const nLate = dated.filter(late).length;
    const n30 = dated.filter(d => d.status !== "Completed" && dayDiff(d.due, today) >= 0 && dayDiff(d.due, today) <= 30).length;
    const open = d => { const x = ds.fnById.get(String(d.functionId)); if (x) openFn(x); };
    const toCal = list => download("compliance-deadlines.ics", deadlinesIcs(list.filter(d => d.status !== "Completed"), window.location.hostname || "syr.edu"), "text/calendar");

    /* the controls Liquid drew */
    useEffect(() => {
      const qIn = $("cm-dl-q"), sc = $("cm-dl-scope"), so = $("cm-dl-sort");
      const onQ = e => setQ(e.target.value);
      const onScope = e => setScope(e.target.value);
      const onSort = e => setSort(e.target.value);
      const onClick = e => {
        const v = e.target.closest("[data-view]"), a = e.target.closest("[data-all]");
        if (v) setView(v.dataset.view);
        if (a) setAllOn(a.dataset.all === "1");
      };
      qIn.addEventListener("input", onQ); sc.addEventListener("change", onScope); so.addEventListener("change", onSort);
      const bar = qIn.closest(".fbar");
      bar.addEventListener("click", onClick);
      return () => {
        qIn.removeEventListener("input", onQ); sc.removeEventListener("change", onScope); so.removeEventListener("change", onSort);
        bar.removeEventListener("click", onClick);
      };
    }, []);
    useEffect(() => {
      document.querySelectorAll("[data-cm-sub]").forEach(s => { s.hidden = (s.dataset.cmSub === "all") !== everything; });
      if ($("cm-dl-q").value !== q) $("cm-dl-q").value = q;
      $("cm-dl-scope").value = scope;
      $("cm-dl-sort").value = sort;
      $("cm-dl-sort").hidden = view !== "list";
      $("cm-dl-all").hidden = !offerAll;
      document.querySelectorAll("#cm-dl-all [data-all]").forEach(b => {
        const on = (b.dataset.all === "1") === allOn;
        b.className = "button button-sm " + (on ? "button-secondary" : "button-ghost");
        b.setAttribute("aria-pressed", String(on));
      });
      document.querySelectorAll(".fbar [data-view]").forEach(b => {
        const on = b.dataset.view === view;
        b.className = "button button-sm " + (on ? "button-secondary" : "button-ghost");
        b.setAttribute("aria-selected", String(on));
      });
      $("cm-dl-count").textContent = ds ? rows.length + " " + (rows.length === 1 ? "item" : "items") : "";
      if (ds) document.querySelectorAll("#cm-dl-body > [data-cm-liquid]").forEach(n => n.remove());
      const url = toUrl({ scope, view, cursor, q, sort, all: offerAll && allOn }, today);
      if (url !== window.location.pathname + window.location.search + window.location.hash) window.history.replaceState(window.history.state, "", url);
    });

    if (!ds) return null;
    const pills = html`<${React.Fragment}>
      <button className="pill late pillbtn" onClick=${() => { setScope("late"); setView("list"); } }>${nLate} overdue</button>
      <span className="pill warn">${n30} due in 30 days</span>
    <//>`;
    const listView = html`<${React.Fragment}>
      ${!rows.length && html`<${Empty} title=${word("list-empty-title")} sub=${word("list-empty-sub")} />`}
      ${!!rows.length && html`<${React.Fragment}>
        <div className="dl-acts"><button className="button button-ghost button-sm" onClick=${() => toCal(rows)} disabled=${!rows.some(d => d.status !== "Completed")}>
          <${Icon} n="plus" s=${14} />${word("add-list")}</button></div>
        ${!narrowDl ? html`<div className="tblwrap">
          <table className="table-simple dl-table"><thead><tr>
            <th style=${ { width: 150 } }>Due date</th><th>Deadline</th><th style=${ { width: 120 } }>Cadence</th><th>Owner</th><th style=${ { width: 130 } }>Status</th><th style=${ { width: 120 } }></th></tr></thead>
            <tbody>${rows.map(d => html`<tr key=${d.id} className=${"dl-row" + (late(d) ? " late" : "")} onClick=${() => open(d)}>
              <td><div style=${ { fontWeight: 600, color: "var(--su-blue)", fontSize: "var(--text-sm)" } }>${fmtDate(d.due)}</div><div className="sub">${fiscalQ(d.due)}</div></td>
              <td><div className="fname" style=${ { fontSize: "var(--text-sm)" } }>${d.functionName}</div><div className="sub">${d.title !== d.functionName ? d.title + " · " : ""}${d.topic}</div></td>
              <td><span className="chip">${d.cadence}</span></td>
              <td><div className="owner"><${Avatar} person=${d.owner} size=${28} /><div style=${ { minWidth: 0 } }>
                <div className="nm">${d.owner.n}</div><div className="ti">${d.owner.u}</div></div></div></td>
              <td><${DuePill} dl=${d} today=${today} /></td>
              <td><${CompleteButton} dl=${d} /></td></tr>`)}
            </tbody></table></div>`
          : html`<div className="mobcards">${rows.map(d => html`<div key=${d.id} className="fcard" role="button" tabIndex=${0} onClick=${() => open(d)} style=${late(d) ? { borderLeft: "3px solid var(--high)" } : null}>
            <div style=${ { display: "flex", gap: "calc(var(--s-1) * 2.5)", alignItems: "flex-start" } }>
              <div style=${ { flex: 1, minWidth: 0 } }><div className="t" style=${ { fontSize: "var(--text-sm)" } }>${d.functionName}</div>
                <div className="sub" style=${ { marginTop: "calc(var(--s-1) * 0.75)" } }>${d.topic}</div></div><${DuePill} dl=${d} today=${today} /></div>
            <div className="m"><span className="chip"><${Icon} n="calendar" s=${12} />${fmtDate(d.due)}</span><span className="chip">${d.cadence}</span><span className="chip">${fiscalQ(d.due)}</span></div>
            <div style=${ { display: "flex", alignItems: "center", gap: "var(--s-2)", marginTop: "calc(var(--s-1) * 2.75)", paddingTop: "calc(var(--s-1) * 2.75)", borderTop: "1px solid var(--cm-neutral-170)" } }>
              <${Avatar} person=${d.owner} size=${26} /><div className="nm" style=${ { fontSize: "var(--text-xs)", flex: 1 } }>${d.owner.n}</div><${CompleteButton} dl=${d} /></div></div>`)}
          </div>`}
      <//>`}
    <//>`;
    return html`<${React.Fragment}>
      ${createPortal(pills, $("cm-dl-pills"))}
      ${createPortal(view === "calendar" ? html`<${DeadlineCalendar} rows=${rows} open=${open} cursor=${cursor} setCursor=${setCursor} />` : listView, $("cm-dl-body"))}
    <//>`;
  }

  /* month calendar: day cells list function names; click a day to open its list */
  function DeadlineCalendar({ rows, open, cursor, setCursor }) {
    const { today } = useApp();
    const calendar = useAddToCalendar();
    const todayK = DAYK(today);
    /* today is picked when the calendar opens on this month, as live; a
       month from the address opens with no day picked, as after paging */
    const [sel, setSel] = useState(() => monthKey(cursor) === monthKey(today) ? todayK : null);
    const byDay = useMemo(() => { const m = {}; rows.forEach(d => { const k = DAYK(d.due); (m[k] = m[k] || []).push(d); }); return m; }, [rows]);
    const y = cursor.getFullYear(), mo = cursor.getMonth();
    const lead = new Date(y, mo, 1).getDay();
    const days = new Date(y, mo + 1, 0).getDate();
    const cells = [];
    for (let i = 0; i < lead; i++) cells.push(null);
    for (let i = 1; i <= days; i++) cells.push(new Date(y, mo, i));
    while (cells.length % 7) cells.push(null);
    const monthRows = rows.filter(d => d.due.getFullYear() === y && d.due.getMonth() === mo);
    const selList = sel ? (byDay[sel] || []) : [];
    const step = n => { setCursor(new Date(y, mo + n, 1)); setSel(null); };
    const goTo = d => { setCursor(new Date(d.due.getFullYear(), d.due.getMonth(), 1)); setSel(DAYK(d.due)); };
    const next = rows.filter(d => d.due >= today).slice(0, 5);
    return html`<div className=${"cal-split" + (rows.length ? "" : " solo")}>
      <div className="cal-main">
        <div className="calbar">
          <button className="button button-secondary-outline button-sm" onClick=${() => step(-1)} aria-label="Previous month">Previous</button>
          <div className="calmo">${MONTHS[mo]} ${y}<span className="sub">${monthRows.length} deadline${monthRows.length === 1 ? "" : "s"} this month</span></div>
          <button className="button button-ghost button-sm" onClick=${() => { setCursor(new Date(today.getFullYear(), today.getMonth(), 1)); setSel(todayK); } }>Today</button>
          <button className="button button-secondary-outline button-sm" onClick=${() => step(1)} aria-label="Next month">Next</button>
          ${monthRows.some(d => d.status !== "Completed") && html`<${Busy} busyKey="cal" className="button button-ghost button-sm" onClick=${() => calendar.add(monthRows)}><${Icon} n="plus" s=${14} />${word("add-month")}<//>`}
        </div>
        <div className="calgrid" style=${ { "--rows": cells.length / 7 } }>
          ${["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"].map(d => html`<div key=${d} className="caldow">${d}</div>`)}
          ${cells.map((d, i) => {
            if (!d) return html`<div key=${"e" + i} className="calcell out"></div>`;
            const k = DAYK(d), items = byDay[k] || [];
            const anyLate = items.some(late);
            if (!items.length) return html`<div key=${k} className=${"calcell empty" + (k === todayK ? " today" : "")}><span className="cald">${d.getDate()}</span></div>`;
            return html`<button key=${k} className=${"calcell" + (sel === k ? " on" : "") + (k === todayK ? " today" : "")}
              onClick=${() => setSel(sel === k ? null : k)} aria-pressed=${sel === k} aria-label=${fmtDate(d) + ", " + items.length + " due"}>
              <span className="cald">${d.getDate()}${anyLate && html`<span className="caldot"></span>`}</span>
              ${items.slice(0, 3).map(x => html`<span key=${x.id} className=${"calfn" + (late(x) ? " late" : "")}>${x.functionName}</span>`)}
              ${items.length > 3 && html`<span className="calmore">+${items.length - 3} more</span>`}
            </button>`;
          })}
        </div>
        ${!rows.length && html`<${Empty} title=${word("cal-empty-title")} sub=${word("cal-empty-sub")} />`}
      </div>
      ${rows.length > 0 && html`<aside className="cal-side">
        ${sel && !!selList.length && html`<div className="caldetail">
          <div className="caldetail-h">${fmtDate(selList[0].due)}<span className="sub">${fiscalQ(selList[0].due)} · ${selList.length} due</span></div>
          ${selList.map(d => html`<div key=${d.id} className="caldrow" role="button" tabIndex=${0} onClick=${() => open(d)} onKeyDown=${e => { if (e.key === "Enter") open(d); } }>
            <div style=${ { flex: 1, minWidth: 0 } }>
              <div className="fname" style=${ { fontSize: "var(--text-sm)" } }>${d.functionName}</div>
              <div className="sub" style=${ { marginTop: "calc(var(--s-1) / 2)" } }>${d.title !== d.functionName ? d.title + " · " : ""}${d.topic}</div>
              <div style=${ { display: "flex", gap: "calc(var(--s-1) * 1.5)", marginTop: "calc(var(--s-1) * 1.75)", flexWrap: "wrap" } }>
                <span className="chip">${d.cadence}</span><${Risk} r=${d.risk} /></div>
            </div>
            <div className="owner" style=${ { width: 190 } }><${Avatar} person=${d.owner} size=${30} /><div style=${ { minWidth: 0 } }>
              <div className="nm">${d.owner.n}</div><div className="ti">${d.owner.u}</div></div></div>
            <${DuePill} dl=${d} today=${today} />
            <${CompleteButton} dl=${d} />
          </div>`)}
        </div>`}
        ${!selList.length && html`<div className="caldetail">
          <div className="caldetail-h">${next.length ? word("coming-up") : word("nothing-ahead")}<span className="sub">${sel ? word("no-day") + " " : ""}${next.length ? "The next " + next.length + " in this view" : word("nothing-ahead-sub")}</span></div>
          ${next.map(d => html`<div key=${d.id} className="caldrow" role="button" tabIndex=${0} onClick=${() => goTo(d)} onKeyDown=${e => { if (e.key === "Enter") goTo(d); } }>
            <div style=${ { flex: 1, minWidth: 0 } }>
              <div className="fname" style=${ { fontSize: "var(--text-sm)" } }>${d.functionName}</div>
              <div className="sub" style=${ { marginTop: "calc(var(--s-1) / 2)" } }>${fmtDate(d.due)} · ${d.cadence} · ${d.owner.n}</div>
            </div>
            <${DuePill} dl=${d} today=${today} />
            <${CompleteButton} dl=${d} />
          </div>`)}
        </div>`}
      </aside>`}
    </div>`;
  }

  mountLiquidPage({ screen: "Deadlines", Live: DeadlinesLive, parentUrl: "/browse/functions/" });
})();
