/* Gap Tracker: the custom JavaScript of the Power Pages page "Gap Tracker"
   (/risk/gaps/). Paste into the page's Edit code > JavaScript.

   Liquid in the page copy draws the frame: the heading and subtitles, the
   Open and Closed tabs, the risk level list, and the words for an empty
   tab. This script adds what comes from the data or the viewer, as live
   (portal/src/ui/GapTracker.jsx):
   - whose gaps: administrators see each gap in the matrix, everyone else
     the gaps on their own functions (View as follows the person viewed)
   - the figures (Open, Closed, Functions with open gaps, Avg days open),
     open gaps by risk area, and the counts on the tabs
   - a card for each function with its gaps, by the function's risk rating
     and then the oldest gap; gaps with no function share a last card
   - the gap dialog: Mark as closed with a closure note, and for
     administrators Reopen gap with a reason
   - for administrators, "n flagged for review", to Flagged for Review
   - the filters in the address (?tab=closed, level=), so Back from a
     function opens the page as it was. Live keeps them only while the
     screen is open.

   Power Pages runs this as an inline script and may run Liquid over it,
   so it has no import statements (it loads the shared web files with
   import()) and no Liquid markers. */

(async function () {
  "use strict";
  const { React, html, createPortal, useState, useEffect, useMemo } = await import("/cm-vendor.js");
  const { fmtDate, dayDiff, fiscalTarget } = await import("/cm-core.js");
  const { Icon, Risk, Modal, ModalHead, Stat, Empty, Busy, useApp, useVisibleGaps, mountLiquidPage } = await import("/cm-ui.js");
  const Fragment = React.Fragment;

  const $ = id => document.getElementById(id);
  const LEVELS = ["", "High", "Moderate", "Low", "Unrated"];
  const RANK = { High: 0, Moderate: 1, Low: 2, Unrated: 3 };
  const LIVE_WORDS = {
    "empty-open": "No open gaps", "empty-closed": "No closed gaps",
    "empty-level": "No function at this risk level has gaps here.", "empty-sub": "Nothing has been logged here yet.",
    "by-area": "Open gaps by risk area", "no-function": "Not linked to a function"
  };
  const word = k => {
    const el = document.querySelector('#cm-gt-words [data-word="' + k + '"]');
    const t = el ? el.textContent.trim() : "";
    return t || LIVE_WORDS[k];
  };
  /* the function's rating on the four-level scale (the design's Critical and
     Medium read as High and Moderate) */
  const levelOf = r => (r === "Critical" || r === "High" ? "High" : r === "Moderate" || r === "Medium" ? "Moderate" : r === "Low" ? "Low" : "Unrated");
  const plural = (n, one, many) => n + " " + (n === 1 ? one : many);
  /* the gap's control code ("6c", "7e"), from GapCode; the load fills a blank
     GapCode with "GAP-" and the SharePoint ID, which is not a control */
  const controlOf = g => (/^GAP-\d+$/i.test(String(g.gapCode || "").trim()) ? "" : String(g.gapCode || "").trim());

  /* the target chip: red once an open gap is past its quarter's end, amber
     when no target is set, neutral otherwise */
  function targetOf(g, today) {
    const t = fiscalTarget(g.targetQuarter, g.targetFY);
    if (!t) return { label: "No target", cls: "warn", end: null, late: false };
    const late = !!(g.open && t.end && dayDiff(today, t.end) > 0);
    return { label: t.label, cls: late ? "late" : "", end: t.end, late };
  }
  function TargetChip({ t }) {
    return html`<span className=${"pill gt-target" + (t.cls ? " " + t.cls : "")} title=${t.end ? (t.late ? "Past its target, which ended " : "Target ends ") + fmtDate(t.end) : undefined}>${t.label}</span>`;
  }

  /* the filters, from the address, and back into it */
  function fromUrl() {
    const qs = new URLSearchParams(window.location.search);
    const level = qs.get("level") || "";
    return { tab: qs.get("tab") === "closed" ? "closed" : "open", level: LEVELS.includes(level) ? level : "" };
  }
  function toUrl(f) {
    const qs = new URLSearchParams();
    if (f.tab !== "open") qs.set("tab", f.tab);
    if (f.level) qs.set("level", f.level);
    const s = qs.toString();
    return window.location.pathname + (s ? "?" + s : "") + window.location.hash;
  }

  function GapTrackerLive() {
    const { ds, adapter, today, actions, openFn, fullAccess, adminUi, go } = useApp();
    const gaps = useVisibleGaps();
    const start = useMemo(fromUrl, []);
    const [tab, setTab] = useState(start.tab);
    const [level, setLevel] = useState(start.level);
    const [sel, setSel] = useState(null);
    const [note, setNote] = useState("");
    /* days open: to today for an open gap, to its closed date for a closed one */
    const days = g => (g.opened ? Math.max(0, dayDiff(!g.open && g.closed ? g.closed : today, g.opened)) : 0);
    const open = gaps.filter(g => g.open);
    const closed = gaps.filter(g => !g.open);
    const avg = open.length ? Math.floor(open.reduce((n, g) => n + days(g), 0) / open.length) : 0;
    const fnsWithOpen = new Set(open.filter(g => g.functionId != null && g.functionId !== "").map(g => String(g.functionId))).size;
    const byTopic = useMemo(() => {
      const m = {};
      open.filter(g => g.topic).forEach(g => { m[g.topic] = (m[g.topic] || 0) + 1; });
      return Object.entries(m).sort((a, b) => b[1] - a[1]);
    }, [gaps]); // eslint-disable-line react-hooks/exhaustive-deps

    /* the current tab's gaps, one card per function, the unlinked ones last */
    const cards = useMemo(() => {
      if (!ds) return [];
      const inTab = tab === "open" ? open : closed;
      const groups = new Map();
      for (const g of inTab) {
        const f = g.functionId ? ds.fnById.get(String(g.functionId)) : null;
        const key = f ? "f:" + f.id : "none";
        if (!groups.has(key)) groups.set(key, { key, f, gaps: [] });
        groups.get(key).gaps.push(g);
      }
      const list = [...groups.values()]
        .filter(c => !level || (c.f && levelOf(c.f.displayRisk) === level))
        .map(c => {
          const rows = c.gaps.map(g => ({ g, age: days(g), t: targetOf(g, today) })).sort((a, b) => b.age - a.age);
          return { ...c, rows, oldest: rows.length ? rows[0].age : 0, late: rows.filter(r => r.t.late).length };
        });
      return list.sort((a, b) => (!a.f) - (!b.f)
        || (a.f && b.f ? RANK[levelOf(a.f.displayRisk)] - RANK[levelOf(b.f.displayRisk)] : 0)
        || b.oldest - a.oldest
        || (a.f && b.f ? a.f.name.localeCompare(b.f.name) : 0));
    }, [gaps, tab, level, ds, today]); // eslint-disable-line react-hooks/exhaustive-deps
    const shown = cards.reduce((n, c) => n + c.rows.length, 0);

    const pick = g => { setSel(g); setNote(""); };
    const close = async () => { try { await actions.closeGap(sel, note.trim()); setSel(null); } catch (e) { /* the toast says what failed */ } };
    /* reopening is for administrators, where the backend has it */
    const canReopen = adminUi && adapter && typeof adapter.reopenGap === "function";
    const reopen = async () => { try { await actions.reopenGap(sel, note.trim()); setSel(null); } catch (e) { /* the toast says what failed */ } };
    const selFn = sel && sel.functionId ? ds.fnById.get(String(sel.functionId)) : null;
    const selT = sel ? targetOf(sel, today) : null;

    /* the controls Liquid drew */
    useEffect(() => {
      const tabs = document.querySelector("#cm-main .tabs"), lv = $("cm-gt-level");
      const onTab = e => { const b = e.target.closest("[data-tab]"); if (b) setTab(b.dataset.tab); };
      const onLevel = e => setLevel(e.target.value);
      tabs.addEventListener("click", onTab); lv.addEventListener("change", onLevel);
      return () => { tabs.removeEventListener("click", onTab); lv.removeEventListener("change", onLevel); };
    }, []);
    useEffect(() => {
      document.querySelectorAll("[data-cm-sub]").forEach(s => { s.hidden = (s.dataset.cmSub === "all") !== fullAccess; });
      document.querySelectorAll("#cm-main .tabs [data-tab]").forEach(b => {
        const on = b.dataset.tab === tab;
        b.className = "tab" + (on ? " on" : "");
        b.setAttribute("aria-selected", String(on));
      });
      $("cm-gt-level").value = level;
      if (ds) {
        document.querySelector('[data-n="open"]').textContent = " (" + open.length + ")";
        document.querySelector('[data-n="closed"]').textContent = " (" + closed.length + ")";
        $("cm-gt-count").textContent = shown + " shown";
        $("cm-gt-flags").hidden = !(adminUi && ds.flags.length > 0);
        document.querySelectorAll("#cm-gt-top > [data-cm-liquid]").forEach(n => n.remove());
      }
      const url = toUrl({ tab, level });
      if (url !== window.location.pathname + window.location.search + window.location.hash) window.history.replaceState(window.history.state, "", url);
    });

    if (!ds) return null;
    const top = html`<${Fragment}>
      <div className="cm-grid g-stat" style=${ { marginBottom: "var(--s-2)" } }>
        <${Stat} n=${open.length} l="Open" tone=${open.length ? "bad" : null} onClick=${() => setTab("open")} />
        <${Stat} n=${closed.length} l="Closed" onClick=${() => setTab("closed")} />
        <${Stat} n=${fnsWithOpen} l="Functions with open gaps" onClick=${() => setTab("open")} />
        <${Stat} n=${avg} l="Avg days open" s="The average age of the gaps open now" />
      </div>
      ${byTopic.length > 0 && html`<${Fragment}>
        <div className="sec-h"><span className="lbl">${word("by-area")}</span><span className="rule"></span></div>
        <div className="cm-panel" style=${ { padding: "var(--s-4)", marginBottom: "var(--s-2)" } }>
          <div className="bars">${byTopic.map(([t, n]) =>
            html`<div className="bar" key=${t}><span style=${ { color: "var(--cm-neutral-290)", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" } } title=${t}>${t}</span>
              <span className="tr"><span className="fl" style=${ { width: (n / byTopic[0][1] * 100) + "%", background: "var(--su-orange)" } }></span></span>
              <span style=${ { fontWeight: 700, color: "var(--su-blue)", textAlign: "right" } }>${n}</span></div>`)}
          </div></div><//>`}
    <//>`;
    const body = html`<${Fragment}>
      ${!cards.length && html`<${Empty} title=${tab === "open" ? word("empty-open") : word("empty-closed")} sub=${level ? word("empty-level") : word("empty-sub")} />`}
      <div className="gt-grid">
        ${cards.map(c => html`<section key=${c.key} className=${"cm-panel gt-card" + (c.f ? "" : " none")} aria-label=${c.f ? c.f.name : word("no-function")}>
          <header className="gt-head">
            <div style=${ { minWidth: 0, flex: 1 } }>
              ${c.f ? html`<button className="gt-fn" onClick=${() => openFn(c.f)}>${c.f.name}</button>`
                : html`<div className="gt-fn">${word("no-function")}</div>`}
              ${c.f && html`<div className="sub">${c.f.topic} · ${c.f.area}</div>`}
            </div>
            <div className="gt-meta">${c.f && html`<${Risk} r=${c.f.displayRisk} />`}
              <span className="gt-n">${plural(c.rows.length, tab === "open" ? "open gap" : "closed gap", tab === "open" ? "open gaps" : "closed gaps")}</span></div>
          </header>
          <ul className="gt-rows">${c.rows.map(({ g, age, t }) => html`<li key=${g.id}>
            <button className="gt-row" onClick=${() => pick(g)} aria-haspopup="dialog">
              <span className="gt-title">${g.title}</span>
              <span className="gt-facts">${controlOf(g) && html`<span className="gt-code" title="Control">${controlOf(g)}</span>`}
                <span className="sub">${age}d open</span>
                <${TargetChip} t=${t} /></span>
            </button></li>`)}</ul>
          <footer className="gt-foot">
            <span className="sub">Oldest ${c.oldest}d</span>
            ${tab === "open" && html`<span className=${"sub" + (c.late ? " gt-late" : "")}>${c.late} past target</span>`}
            ${c.f && html`<button className="button button-secondary-outline button-sm" style=${ { marginLeft: "auto" } } onClick=${() => openFn(c.f)}>View function</button>`}
          </footer>
        </section>`)}
      </div>

      ${sel && html`<${Modal} onClose=${() => setSel(null)} size="sm" label=${sel.open ? "Close gap" : "Closed gap"}>
        <${ModalHead} onClose=${() => setSel(null)} eyebrow=${sel.open ? "Compliance gap" : "Closed gap"} title=${sel.title} sub=${selFn ? selFn.name + " · " + selFn.topic : word("no-function")} />
        <div className="mbd">
          <dl className="gt-dl">
            ${controlOf(sel) && html`<${Fragment}><dt>Control</dt><dd>${controlOf(sel)}</dd><//>`}
            <dt>Status</dt><dd>${sel.status}</dd>
            <dt>Days open</dt><dd>${days(sel)}${sel.opened ? " (opened " + fmtDate(sel.opened) + ")" : ""}</dd>
            <dt>Corrective measure</dt><dd>${sel.note || "None recorded"}</dd>
            <dt>Responsible unit</dt><dd>${sel.unit || "None recorded"}</dd>
            <dt>Target</dt><dd><${TargetChip} t=${selT} />${selT.end ? " Ends " + fmtDate(selT.end) : ""}</dd>
            <dt>Source</dt><dd>${sel.source || "None recorded"}</dd>
            ${!sel.open && html`<${Fragment}><dt>Closed</dt><dd>${sel.closed ? fmtDate(sel.closed) : "No date recorded"}</dd>
              <dt>Closure note</dt><dd>${sel.closeNote || "None recorded"}</dd><//>`}
          </dl>
          ${sel.open && html`<${Fragment}>
            <label className="flab" htmlFor="gap-note" style=${ { marginTop: "calc(var(--s-1) * 3.5)" } }>Closure note</label>
            <textarea id="gap-note" className="ti" autoFocus value=${note} onChange=${e => setNote(e.target.value)} placeholder="What was remediated, and what prevents recurrence?" />
            <p className="sub" style=${ { marginTop: "calc(var(--s-1) * 2.5)" } }>Closing records the date and this note on the gap. The open-gap count updates everywhere it appears.</p>
          <//>`}
          ${!sel.open && canReopen && html`<${Fragment}>
            <label className="flab" htmlFor="gap-reopen" style=${ { marginTop: "calc(var(--s-1) * 3.5)" } }>Why are you reopening this?</label>
            <textarea id="gap-reopen" className="ti" value=${note} onChange=${e => setNote(e.target.value)} placeholder="Enter a brief reason..." />
            <p className="sub" style=${ { marginTop: "calc(var(--s-1) * 2.5)" } }>Reopening clears the closed date and closure note. The archive keeps the closure note with this reason.</p>
          <//>`}
        </div>
        <div className="mft">
          ${sel.open && html`<${Busy} busyKey=${"gap-" + sel.id} className="button button-primary" disabled=${!note.trim()} onClick=${close}><${Icon} n="check" s=${15} />Mark as closed<//>`}
          ${!sel.open && canReopen && html`<${Busy} busyKey=${"gap-" + sel.id} className="button button-primary" disabled=${!note.trim()} onClick=${reopen}><${Icon} n="undo" s=${15} />Reopen gap<//>`}
          <button className="button button-secondary-outline" onClick=${() => setSel(null)}>${sel.open ? "Cancel" : canReopen ? "Cancel" : "Close"}</button>
        </div>
      <//>`}
    <//>`;
    return html`<${Fragment}>
      ${adminUi && ds.flags.length > 0 && createPortal(html`<button className="button button-secondary-outline button-sm" onClick=${() => go("Flagged Items")}><${Icon} n="flag" s=${14} />${ds.flags.length} flagged for review</button>`, $("cm-gt-flags"))}
      ${createPortal(top, $("cm-gt-top"))}
      ${createPortal(body, $("cm-gt-body"))}
    <//>`;
  }

  mountLiquidPage({ screen: "Gap Tracker", Live: GapTrackerLive, parentUrl: "/" });
})();
