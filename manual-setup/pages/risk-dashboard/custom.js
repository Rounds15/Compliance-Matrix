/* Risk Dashboard: the custom JavaScript of the Power Pages page
   "Risk Dashboard" (/risk/dashboard/). Paste into the page's Edit code >
   JavaScript.

   Liquid in the page copy draws the frame: the heading, the section names,
   the legend, the names of the signals and the note. This script adds the
   figures, as live (portal/src/ui/RiskDashboard.jsx):
   - High risk, Moderate risk, Low risk and Unrated, each with its share of
     the matrix
   - the heat map, risk area by risk rating, shaded by count; a cell lists
     its functions in a dialog, with "Print this risk area" (the risk
     area's printable summary: a new feature)
   - high risk by risk area, and the number beside each risk exposure signal
   - No access, in place of the page, for an administrator using View as
     someone without administrator rights (Switch to Admin view brings the
     page back)

   Power Pages runs this as an inline script and may run Liquid over it,
   so it has no import statements (it loads the shared web files with
   import()) and no Liquid markers. */

(async function () {
  "use strict";
  const { React, html, createPortal, useState, useEffect, useMemo } = await import("/cm-vendor.js");
  const { RISK_COLOR } = await import("/cm-core.js");
  const { Icon, Risk, Modal, ModalHead, Stat, NoAccess, useApp, mountLiquidPage, printUrl } = await import("/cm-ui.js");
  const Fragment = React.Fragment;

  const $ = id => document.getElementById(id);
  const LEVELS = [["High", "High risk", "bad"], ["Moderate", "Moderate risk", "warn"], ["Low", "Low risk", null], ["Unrated", "Unrated", null]];
  const LIVE_WORDS = { "no-high": "No functions are rated high yet.", "no-area": "No risk area" };
  const word = k => {
    const el = document.querySelector('#cm-rd-words [data-word="' + k + '"]');
    const t = el ? el.textContent.trim() : "";
    return t || LIVE_WORDS[k];
  };

  /* No access in place of the page, as live shows for View as */
  function useRestricted(denied) {
    useEffect(() => {
      document.querySelector("#cm-main > .page").hidden = denied;
      const t = $("cm-title");
      if (t.dataset.cmTitle == null) t.dataset.cmTitle = t.textContent;
      t.textContent = denied ? "No access" : t.dataset.cmTitle;
    });
  }

  function RiskDashboardLive() {
    const { ds, fullAccess, openFn } = useApp();
    const [cell, setCell] = useState(null); // { id, risk | null }
    const denied = !!ds && !fullAccess;
    useRestricted(denied);

    const m = useMemo(() => {
      if (!ds) return null;
      const fns = ds.fns;
      const areaIds = new Set(ds.topics.map(t => String(t.id)));
      const domainIds = new Set(ds.domains.map(d => String(d.id)));
      const noArea = f => f.topicId == null || !areaIds.has(String(f.topicId));
      const openGapFns = new Set(ds.gaps.filter(g => g.open).map(g => String(g.functionId)));
      const rows = [...ds.topics].sort((a, b) => a.name.localeCompare(b.name))
        .map(t => ({ id: String(t.id), name: t.name, fns: fns.filter(f => String(f.topicId) === String(t.id)) }));
      const orphans = fns.filter(noArea);
      if (orphans.length) rows.push({ id: "none", name: word("no-area"), fns: orphans });
      const max = Math.max(1, ...rows.flatMap(r => LEVELS.map(([k]) => r.fns.filter(f => f.displayRisk === k).length)));
      const high = rows.map(r => ({ t: r.name, n: r.fns.filter(f => f.displayRisk === "High").length })).filter(x => x.n).sort((a, b) => b.n - a.n);
      return {
        total: fns.length, max, rows, high,
        count: r => fns.filter(f => f.displayRisk === r).length,
        signals: {
          gap: fns.filter(f => openGapFns.has(String(f.id))).length,
          "high-gap": fns.filter(f => f.displayRisk === "High" && openGapFns.has(String(f.id))).length,
          overdue: ds.allDeadlines.filter(d => d.status === "Overdue").length,
          "no-unit": fns.filter(f => !f.chain.unit.length).length,
          unrated: fns.filter(f => f.displayRisk === "Unrated").length,
          "no-area": orphans.length,
          "no-domain": fns.filter(f => f.areaId == null || !domainIds.has(String(f.areaId))).length,
          total: fns.length
        }
      };
    }, [ds]);

    useEffect(() => {
      if (!m) return;
      document.querySelectorAll("[data-signal]").forEach(d => { d.textContent = String(m.signals[d.dataset.signal]); });
      document.querySelectorAll("#cm-rd-stats > [data-cm-liquid]").forEach(n => n.remove());
    });

    if (!ds) return null;
    if (denied) return createPortal(html`<${NoAccess} />`, $("cm-noaccess"));
    const pct = n => (m.total ? Math.round(n / m.total * 100) : 0) + "% of the matrix";
    const shade = (l, n) => {
      if (!n) return null;
      const a = .32 + .68 * (n / m.max);
      return { background: RISK_COLOR[l], boxShadow: "inset 0 0 0 999px color-mix(in srgb, var(--su-white) " + Math.round((1 - a) * 100) + "%, transparent)", color: a > .55 ? "var(--su-white)" : "var(--cm-ink-on-heat)" };
    };
    const picked = cell && m.rows.find(r => r.id === cell.id);
    const pickedFns = picked ? picked.fns.filter(f => !cell.risk || f.displayRisk === cell.risk).sort((a, b) => a.name.localeCompare(b.name)) : [];
    const highMax = Math.max(1, ...m.high.map(x => x.n));

    return html`<${Fragment}>
      ${createPortal(html`<div className="cm-grid g-stat">
        ${LEVELS.map(([l, label, tone]) => html`<${Stat} key=${l} n=${m.count(l)} l=${label} s=${pct(m.count(l))} tone=${tone} />`)}
      </div>`, $("cm-rd-stats"))}
      ${createPortal(html`<table className="heat"><thead><tr><th className="rw"><span className="sr">Risk area</span></th>${LEVELS.map(([l]) => html`<th key=${l}>${l}</th>`)}<th>Total</th></tr></thead>
        <tbody>${m.rows.map(r => html`<tr key=${r.id}><th className="rw">${r.name}</th>
          ${LEVELS.map(([l]) => {
            const n = r.fns.filter(f => f.displayRisk === l).length;
            return html`<td key=${l} className=${n ? "" : "z"} style=${shade(l, n)}>${n
              ? html`<button className="heat-b" aria-label=${r.name + ", " + l + ": " + n} onClick=${() => setCell({ id: r.id, risk: l })}>${n}</button>` : "·"}</td>`;
          })}
          <td style=${ { background: "var(--cm-neutral-heat-head)", color: "var(--su-blue)" } }>${r.fns.length
            ? html`<button className="heat-b" aria-label=${r.name + ", total: " + r.fns.length} onClick=${() => setCell({ id: r.id, risk: null })}>${r.fns.length}</button>` : 0}</td></tr>`)}
        </tbody></table>`, $("cm-rd-heat"))}
      ${createPortal(m.high.length ? html`<div className="bars">${m.high.map(({ t, n }) =>
          html`<div className="bar" key=${t}><span style=${ { overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" } } title=${t}>${t}</span>
            <span className="tr"><span className="fl" style=${ { width: (n / highMax * 100) + "%", background: "var(--high)" } }></span></span>
            <span style=${ { fontWeight: 700, color: "var(--su-blue)", textAlign: "right" } }>${n}</span></div>`)}
        </div>` : html`<p className="sub">${word("no-high")}</p>`, $("cm-rd-high"))}
      ${picked && html`<${Modal} onClose=${() => setCell(null)} label=${picked.name}>
        <${ModalHead} onClose=${() => setCell(null)} eyebrow=${cell.risk ? (cell.risk === "Unrated" ? "Unrated" : cell.risk + " risk") : "All ratings"} title=${picked.name} sub=${pickedFns.length + " function" + (pickedFns.length === 1 ? "" : "s")} />
        <div className="mbd">${pickedFns.map(f => html`<button key=${f.id} className="srow et-row" onClick=${() => { setCell(null); openFn(f); } }>
          <div style=${ { flex: 1, minWidth: 0 } }><div className="fname" style=${ { fontSize: "var(--text-sm)" } }>${f.name}</div>
            <div className="sub">${f.area} · ${f.owner.n}</div></div><${Risk} r=${f.displayRisk} /></button>`)}</div>
        <div className="mft">
          ${picked.id !== "none" && html`<a className="button button-secondary-outline" href=${printUrl("area", picked.id)}><${Icon} n="print" s=${14} />Print this risk area</a>`}
          <button className="button button-secondary-outline" style=${ { marginLeft: "auto" } } onClick=${() => setCell(null)}>Close</button></div>
      <//>`}
    <//>`;
  }

  mountLiquidPage({ screen: "Risk Dashboard", Live: RiskDashboardLive, parentUrl: "/risk/gaps/" });
})();
