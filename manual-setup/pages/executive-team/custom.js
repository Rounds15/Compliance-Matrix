/* Executive Team: the custom JavaScript of the Power Pages page
   "Executive Team" (/executive-team/). Paste into the page's Edit code >
   JavaScript.

   Liquid in the page copy draws the frame: the heading, Sort, and the
   words for an empty page and the dialog. This script adds what comes from
   the data, as live (portal/src/ui/ExecutiveTeam.jsx):
   - the count of executive owners, and a card for each (anyone holding the
     Executive Owner role on a function), sorted by last name or by
     portfolio size, with their functions and the deadlines due in the next
     90 days
   - the portfolio dialog: Assigned functions, Risk areas, Due in 90 days,
     the All functions and Due 90d tabs, Email
   - the sort in the address (?sort=port), so Back from a function opens
     the page as it was. Live keeps it only while the screen is open.

   Power Pages runs this as an inline script and may run Liquid over it,
   so it has no import statements (it loads the shared web files with
   import()) and no Liquid markers. */

(async function () {
  "use strict";
  const { React, html, createPortal, useState, useEffect, useMemo } = await import("/cm-vendor.js");
  const { samePerson, addDays, fmtDate } = await import("/cm-core.js");
  const { Icon, Avatar, Risk, Field, Stat, Modal, Empty, DuePill, useApp, mountLiquidPage } = await import("/cm-ui.js");
  const Fragment = React.Fragment;

  const $ = id => document.getElementById(id);
  const LIVE_WORDS = {
    "empty-title": "No executive owners found",
    "empty-sub": "Executive owners come from the Accountability Structure list. Assign an Executive Owner on a function and they appear here.",
    "nothing-due": "Nothing due in the next 90 days."
  };
  const word = k => {
    const el = document.querySelector('#cm-et-words [data-word="' + k + '"]');
    const t = el ? el.textContent.trim() : "";
    return t || LIVE_WORDS[k];
  };
  const lastName = p => p.n.trim().split(/\s+/).slice(-1)[0] || "";
  const sortFromUrl = () => (new URLSearchParams(window.location.search).get("sort") === "port" ? "port" : "az");

  function ExecutiveTeamLive() {
    const { ds, today, openFn } = useApp();
    const [sort, setSort] = useState(sortFromUrl);
    const [sel, setSel] = useState(null); // { id, tab: "all" | "due" }
    const in90 = addDays(today, 90);
    const rows = useMemo(() => !ds ? [] : ds.executives.map(p => {
      const fns = ds.fns.filter(f => f.chain.exec.some(r => samePerson(r.person, p))).sort((a, b) => a.name.localeCompare(b.name));
      const ids = new Set(fns.map(f => String(f.id)));
      const due = ds.allDeadlines.filter(d => ids.has(String(d.functionId)) && d.status !== "Completed" && d.due && d.due >= today && d.due <= in90).sort((a, b) => a.due - b.due);
      return { p, fns, due, areas: new Set(fns.map(f => String(f.topicId))).size };
    }), [ds, today]); // eslint-disable-line react-hooks/exhaustive-deps
    const list = [...rows].sort(sort === "port"
      ? (a, b) => b.fns.length - a.fns.length || lastName(a.p).localeCompare(lastName(b.p))
      : (a, b) => lastName(a.p).localeCompare(lastName(b.p)));
    const cur = sel && rows.find(r => String(r.p.id) === String(sel.id));
    const open = f => { setSel(null); openFn(f); };

    /* Sort, as Liquid drew it */
    useEffect(() => {
      const so = $("cm-et-sort");
      const onSort = e => setSort(e.target.value);
      so.addEventListener("change", onSort);
      return () => so.removeEventListener("change", onSort);
    }, []);
    useEffect(() => {
      $("cm-et-sort").value = sort;
      $("cm-et-count").textContent = ds ? rows.length + " executive owners" : "";
      if (ds) document.querySelectorAll("#cm-et-body > [data-cm-liquid]").forEach(n => n.remove());
      const url = window.location.pathname + (sort === "port" ? "?sort=port" : "") + window.location.hash;
      if (url !== window.location.pathname + window.location.search + window.location.hash) window.history.replaceState(window.history.state, "", url);
    });

    if (!ds) return null;
    return createPortal(html`<${Fragment}>
      ${!list.length && html`<${Empty} title=${word("empty-title")} sub=${word("empty-sub")} />`}
      <div className="cm-grid g-card">${list.map(r =>
        html`<div key=${r.p.id} className="tcard et-card">
          <div className="bar"></div>
          <button className="bd et-open" onClick=${() => setSel({ id: r.p.id, tab: "all" })}>
            <div style=${ { display: "flex", gap: "var(--s-3)", alignItems: "center" } }>
              <${Avatar} person=${r.p} size=${54} />
              <div style=${ { minWidth: 0 } }><h3>${r.p.n}</h3>
                ${r.p.t && html`<div className="et-t">${r.p.t}</div>`}
                ${r.p.u && html`<div className="sub" style=${ { fontSize: "var(--text-xs)", marginTop: "calc(var(--s-1) * 0.5)" } }>${r.p.u}</div>`}</div></div>
          </button>
          <div className="ft">
            <button className="chip et-chip" onClick=${() => setSel({ id: r.p.id, tab: "all" })}>${r.fns.length} functions</button>
            <button className=${"pill et-chip " + (r.due.length ? "due" : "")} onClick=${() => setSel({ id: r.p.id, tab: "due" })}>${r.due.length} upcoming</button>
          </div>
        </div>`)}
      </div>
      ${cur && html`<${Modal} onClose=${() => setSel(null)} label=${cur.p.n}>
        <div className="mhd"><${Avatar} person=${cur.p} size=${52} />
          <div style=${ { flex: 1, minWidth: 0 } }><div className="eyebrow" style=${ { color: "var(--su-orange-light)" } }>Executive Owner</div>
            <h2 style=${ { marginTop: "var(--s-1)" } }>${cur.p.n}</h2>
            <div style=${ { fontSize: "var(--text-sm)", color: "var(--cm-blue-on-navy)", marginTop: "var(--s-1)" } }>${[cur.p.t, cur.p.u].filter(Boolean).join(" · ") || cur.p.e}</div></div>
          <button className="cl" onClick=${() => setSel(null)} aria-label="Close">✕</button></div>
        <div className="mbd">
          <div className="cm-grid g-stat" style=${ { marginBottom: "calc(var(--s-1) * 5)" } }>
            <${Stat} n=${cur.fns.length} l="Assigned functions" s="Executive Owner" />
            <${Stat} n=${cur.areas} l="Risk areas" />
            <${Stat} n=${cur.due.length} l="Due in 90 days" tone=${cur.due.length ? "warn" : ""} />
          </div>
          <div className="tabs" role="tablist" style=${ { marginBottom: "calc(var(--s-1) * 3.5)" } }>
            <button role="tab" aria-selected=${sel.tab === "all"} className=${"tab" + (sel.tab === "all" ? " on" : "")} onClick=${() => setSel({ ...sel, tab: "all" })}>All functions</button>
            <button role="tab" aria-selected=${sel.tab === "due"} className=${"tab" + (sel.tab === "due" ? " on" : "")} onClick=${() => setSel({ ...sel, tab: "due" })}>Due 90d</button>
          </div>
          ${sel.tab === "all" ? html`<${Field} label="Portfolio">
            ${cur.fns.map(f => html`<button key=${f.id} className="srow et-row" onClick=${() => open(f)}>
              <div style=${ { flex: 1, minWidth: 0 } }><div className="fname" style=${ { fontSize: "var(--text-sm)" } }>${f.name}</div>
                <div className="sub">${f.topic} · ${f.area}</div></div><${Risk} r=${f.displayRisk} /></button>`)}
          <//>` : html`<${Field} label="Due in the next 90 days">
            ${cur.due.length ? cur.due.map(d => { const f = ds.fnById.get(String(d.functionId)); return html`<button key=${d.id} className="srow et-row" onClick=${() => f && open(f)}>
              <div style=${ { flex: 1, minWidth: 0 } }><div className="fname" style=${ { fontSize: "var(--text-sm)" } }>${d.functionName}</div>
                <div className="sub">Due ${fmtDate(d.due)} · ${d.cadence}</div></div><${DuePill} dl=${d} today=${today} /></button>`; })
              : html`<p className="sub">${word("nothing-due")}</p>`}
          <//>`}
        </div>
        <div className="mft">${cur.p.e && html`<a className="button button-primary" href=${"mailto:" + cur.p.e}><${Icon} n="mail" s=${15} />Email</a>`}
          <button className="button button-secondary-outline" onClick=${() => setSel(null)}>Close</button></div>
      <//>`}
    <//>`, $("cm-et-body"));
  }

  mountLiquidPage({ screen: "Executive Team", Live: ExecutiveTeamLive, parentUrl: "/" });
})();
