/* Flagged for Review: the custom JavaScript of the Power Pages page
   "Flagged for Review" (/risk/flags/). Paste into the page's Edit code >
   JavaScript.

   Liquid in the page copy draws the heading and the words. This script
   adds, as live (portal/src/ui/Flags.jsx):
   - Functions flagged, Open flags, Past 5 business days
   - the flagged functions, oldest flag first, and the selected function's
     flags, each with its age in business days (as the app's AgeBiz counts
     it, against a five business day target) and Resolve
   - No access, in place of the page, for an administrator using View as
     someone without administrator rights

   Power Pages runs this as an inline script and may run Liquid over it,
   so it has no import statements (it loads the shared web files with
   import()) and no Liquid markers. */

(async function () {
  "use strict";
  const { React, html, createPortal, useState, useEffect, useMemo } = await import("/cm-vendor.js");
  const { dayDiff, fmtDate } = await import("/cm-core.js");
  const { Icon, Stat, Empty, Busy, NoAccess, useApp, mountLiquidPage } = await import("/cm-ui.js");
  const Fragment = React.Fragment;

  const $ = id => document.getElementById(id);
  const LIVE_WORDS = { "empty-title": "No open flags", "empty-sub": "Anyone can flag a function for review from its detail page.", "list-head": "Flagged functions" };
  const word = k => {
    const el = document.querySelector('#cm-fl-words [data-word="' + k + '"]');
    const t = el ? el.textContent.trim() : "";
    return t || LIVE_WORDS[k];
  };

  /* business days open, as the app's AgeBiz computes it */
  function ageBiz(at, today) {
    if (!at) return 0;
    const d = dayDiff(today, at);
    const sunday = x => x.getDay() === 0;
    return (d + 1) - 2 * Math.floor(d / 7) - (sunday(at) ? 1 : 0) - (sunday(today) ? 1 : 0);
  }

  function useRestricted(denied) {
    useEffect(() => {
      document.querySelector("#cm-main > .page").hidden = denied;
      const t = $("cm-title");
      if (t.dataset.cmTitle == null) t.dataset.cmTitle = t.textContent;
      t.textContent = denied ? "No access" : t.dataset.cmTitle;
    });
  }

  function FlagsLive() {
    const { ds, today, actions, openFn, adminUi } = useApp();
    const denied = !!ds && !adminUi;
    useRestricted(denied);
    const open = useMemo(() => (ds ? ds.flags.map(x => ({ ...x, age: ageBiz(x.at, today) })) : []), [ds, today]);
    const byFn = useMemo(() => {
      if (!ds) return [];
      const m = new Map();
      open.forEach(x => {
        const k = String(x.functionId);
        if (!m.has(k)) m.set(k, { fn: ds.fnById.get(k), flags: [] });
        m.get(k).flags.push(x);
      });
      return [...m.values()].filter(g => g.fn).map(g => ({ ...g, oldest: Math.max(...g.flags.map(x => x.age)) }))
        .sort((a, b) => b.oldest - a.oldest);
    }, [open, ds]);
    const [selId, setSelId] = useState(null);
    const sel = byFn.find(g => String(g.fn.id) === selId) || byFn[0] || null;
    const entries = sel ? [...sel.flags].sort((a, b) => (a.at || 0) - (b.at || 0)) : [];
    const resolve = async x => { try { await actions.resolveFlag(x, sel.fn); } catch (e) { /* the toast says what failed */ } };
    const late = open.filter(x => x.age > 5).length;

    useEffect(() => {
      if (ds) document.querySelectorAll("#cm-fl-body > [data-cm-liquid]").forEach(n => n.remove());
    });

    if (!ds) return null;
    if (denied) return createPortal(html`<${NoAccess} />`, $("cm-noaccess"));
    return createPortal(html`<${Fragment}>
      <div className="cm-grid g-stat">
        <${Stat} n=${byFn.length} l="Functions flagged" />
        <${Stat} n=${open.length} l="Open flags" tone=${open.length ? "warn" : null} />
        <${Stat} n=${late} l="Past 5 business days" tone=${late ? "bad" : null} />
      </div>
      ${!byFn.length ? html`<div style=${ { marginTop: "calc(var(--s-1) * 5.5)" } }><${Empty} title=${word("empty-title")} sub=${word("empty-sub")} /></div>`
        : html`<div className="fl-split">
          <div className="cm-panel fl-list">
            <div className="fl-h">${word("list-head")}</div>
            ${byFn.map(g => html`<button key=${g.fn.id} className=${"srow" + (sel === g ? " on" : "") + (g.oldest > 5 ? " late" : "")} onClick=${() => setSelId(String(g.fn.id))} aria-pressed=${sel === g}>
              <div style=${ { flex: 1, minWidth: 0 } }><div className="fname">${g.fn.name}</div>
                <div className="sub">${g.fn.topic} · oldest ${g.oldest} ${g.oldest === 1 ? "business day" : "business days"}</div></div>
              <span className=${"gapbadge" + (g.oldest > 5 ? "" : " calm")}>${g.flags.length}</span>
            </button>`)}
          </div>
          <div className="cm-panel fl-detail">
            <div className="fl-dh">
              <div style=${ { flex: 1, minWidth: 0 } }><div className="eyebrow">${sel.fn.topic}</div>
                <h2>${sel.fn.name}</h2>
                <div className="sub">${sel.flags.length} ${sel.flags.length === 1 ? "open flag" : "open flags"}</div></div>
              <button className="button button-secondary-outline button-sm" onClick=${() => openFn(sel.fn)}>Open function <${Icon} n="arrow-right" s=${13} /></button>
            </div>
            ${entries.map(x => html`<div key=${x.id} className=${"fl-entry" + (x.age > 5 ? " late" : "")}>
              <${Icon} n="flag" s=${17} style=${ { color: x.age > 5 ? "var(--high)" : "var(--su-orange)", marginTop: "calc(var(--s-1) * 0.5)", flex: "none" } } />
              <div style=${ { flex: 1, minWidth: 0 } }>
                <p className="fl-r">${x.reason}</p>
                <div className="sub">Flagged by ${x.by}${x.at ? " on " + fmtDate(x.at) : ""} · <b className=${x.age > 5 ? "fl-late" : ""}>${x.age} ${x.age === 1 ? "business day open" : "business days open"}</b></div>
              </div>
              <${Busy} busyKey=${"flag-" + x.id} className="button button-primary button-sm" onClick=${() => resolve(x)}><${Icon} n="check" s=${13} />Resolve<//>
            </div>`)}
          </div>
        </div>`}
    <//>`, $("cm-fl-body"));
  }

  mountLiquidPage({ screen: "Flagged Items", Live: FlagsLive, parentUrl: "/risk/gaps/" });
})();
