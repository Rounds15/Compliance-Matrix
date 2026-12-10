/* Printable summary: the custom JavaScript of the Power Pages page
   "Printable summary" (/print/). Paste into the page's Edit code >
   JavaScript. A new feature: live has no printable summaries.

   It draws one of three summaries, picked by the address:
   - ?fn=<function ID>: one function, as Function Detail shows it
   - ?person=<person ID>: that person's functions, by role, with the
     figures Home shows ("Include each function's details" adds each
     function's summary, each on a new page)
   - ?area=<risk area ID>: one risk area, by domain
   On screen it shows the paper version, with Back and "Print or save as
   PDF" (the browser's own print dialog). On paper: the Syracuse University
   heading, the date printed and by whom, the footer and page numbers; no
   navigation and no buttons.

   Who sees what follows the screens: a risk rating shows in Admin view or
   to the function's own people (View as follows it, as on Function
   Detail), deadlines are the ones the viewer's screens show (every one for
   an administrator, otherwise those of the viewer's own functions), and
   the rating counts of a risk area show only to administrators.

   The fixed wording is in the page copy (#cm-print-words). Power Pages
   runs this as an inline script and may run Liquid over it, so it has no
   import statements (it loads the shared web files with import()) and no
   Liquid markers. */

(async function () {
  "use strict";
  const { html, Fragment, useState, useEffect, useMemo } = await import("/cm-vendor.js");
  const { functionsFor, allRows, samePerson, fmtDate, addDays, riskRank, ROLE_EXEC, ROLE_UNIT, ROLE_COMPLIANCE, ROLE_COUNSEL, ROLE_SUPPORT } = await import("/cm-core.js");
  const { Icon, Risk, useApp, useVisibleDeadlines, mountPage } = await import("/cm-ui.js");

  const lc = v => String(v == null ? "" : v).toLowerCase();
  const same = (a, b) => lc(a) === lc(b);
  const byName = (a, b) => a.name.localeCompare(b.name);
  /* the roles, in the Directory's order */
  const ROLES = [ROLE_EXEC, ROLE_COMPLIANCE, ROLE_UNIT, ROLE_COUNSEL, ROLE_SUPPORT];
  const RATINGS = [["High", "High"], ["Moderate", "Moderate"], ["Low", "Low"], ["Unrated", "Not rated"]];
  const bare = u => String(u || "").replace(/^https?:\/\//i, "");

  /* the words in the page copy, with these as the fallback */
  const WORDS = {
    "title-fn": "Function summary", "title-person": "Compliance functions", "title-area": "Risk area summary",
    printed: "Printed", by: "by", print: "Print or save as PDF", back: "Back", details: "Include each function's details",
    footer: "Syracuse University Office of Compliance and Enterprise Risk Management. Internal use. Printed copies may be out of date; see the Compliance Matrix for current information.",
    page: "Page", of: "of",
    choose: "Choose a summary to print from a function, a person in the Directory, or a risk area.",
    "no-fn": "That function is not in the matrix", "no-fn-sub": "It may have been deleted, or the link is from another environment.",
    "no-person": "That person is not in the directory", "no-area": "That risk area is not in the matrix",
    "no-functions": "No functions currently assigned.", "no-deadlines": "No deadlines in the next 12 months.",
    "no-gaps": "No gaps recorded", "not-recorded": "Not recorded", "not-assigned": "Not assigned"
  };
  const word = k => {
    const el = document.querySelector('#cm-print-words [data-word="' + k + '"]');
    const t = el ? el.textContent.trim() : "";
    return t || WORDS[k];
  };

  /* the footer and page numbers on each printed page (the page's margin
     boxes, which Chrome and Edge print); the wording comes from the page copy */
  function pageMargins() {
    const q = s => '"' + String(s).replace(/\\/g, "\\\\").replace(/"/g, '\\"') + '"';
    let st = document.getElementById("cm-print-page");
    if (!st) { st = document.createElement("style"); st.id = "cm-print-page"; document.head.append(st); }
    const look = " font-family: var(--sans); font-size: var(--text-xs); color: var(--muted); vertical-align: top; padding-top: var(--s-2);";
    st.textContent = "@page { @bottom-left { content: " + q(word("footer")) + ";" + look + " width: 82%; } @bottom-right { content: " +
      q(word("page") + " ") + " counter(page) " + q(" " + word("of") + " ") + " counter(pages);" + look + " white-space: nowrap; text-align: right; } }";
  }

  /* ---- what the viewer may see: the screens' rules ---- */
  function useRules() {
    const { ds, fullAccess, actingPerson, today } = useApp();
    const visible = useVisibleDeadlines();
    return useMemo(() => {
      const mine = new Set(functionsFor(actingPerson, ds.fns).map(f => String(f.id)));
      /* Function Detail: every deadline for an administrator, else the ones its screens show */
      const dls = fullAccess ? ds.allDeadlines : visible;
      const deadlines = f => dls.filter(d => same(d.functionId, f.id) && d.due).sort((a, b) => a.due - b.due);
      const ahead = (f, days) => {
        const end = addDays(today, days);
        return deadlines(f).filter(d => d.status === "Overdue" || (d.status === "Upcoming" && d.due <= end));
      };
      return {
        fullAccess,
        showRisk: f => fullAccess || mine.has(String(f.id)),
        deadlines,
        ahead,
        next: f => deadlines(f).find(d => d.status !== "Completed") || null,
        gaps: f => ds.gaps.filter(g => same(g.functionId, f.id)),
        openGaps: f => ds.gaps.filter(g => g.open && same(g.functionId, f.id)).length,
        flag: f => ds.flags.find(x => same(x.functionId, f.id)) || null
      };
    }, [ds, fullAccess, actingPerson, visible, today]);
  }

  /* ---- the parts of a summary ---- */
  const Sec = ({ t, children }) => html`<section className="pr-sec"><h3 className="pr-h">${t}</h3>${children}</section>`;
  const Empty = ({ t }) => html`<span className="sub">${t}</span>`;
  const Fig = ({ n, l }) => html`<div className="pr-fig"><span className="pr-n">${n}</span><span className="pr-fl">${l}</span></div>`;
  const Due = ({ d }) => (d ? html`<span>${fmtDate(d.due)}${d.status === "Overdue" ? html` <b className="pr-over">Overdue</b>` : null}</span>` : html`<span className="sub">None</span>`);

  function Sheet({ kind, children }) {
    const { ds, today, simulating } = useApp();
    return html`<article className="pr-sheet">
      <header className="pr-head">
        <img className="pr-s" src="/cm-block-s.png" alt="" aria-hidden="true" />
        <div className="pr-lock"><div className="pr-su">Syracuse University</div><div className="pr-app">Compliance Matrix</div></div>
        <div className="pr-meta">
          <div className="pr-kind">${word("title-" + kind)}</div>
          <div className="pr-when">${word("printed")} ${fmtDate(today)} ${word("by")} ${ds.me.n || ds.me.e}</div>
          ${simulating && html`<div className="pr-when">Viewing as ${simulating.person.n}</div>`}
        </div>
      </header>
      ${children}
      <footer className="pr-foot">${word("footer")}</footer>
    </article>`;
  }

  /* one function: what Function Detail shows */
  function FnSummary({ f, rules, nested }) {
    const H = nested ? "h2" : "h1";
    const flag = rules.flag(f);
    const gaps = rules.gaps(f).sort((a, b) => (b.opened || 0) - (a.opened || 0));
    const open = gaps.filter(g => g.open);
    const closed = gaps.filter(g => !g.open).slice(0, 3);
    const dls = rules.ahead(f, 365);
    const people = [
      ...[ROLE_EXEC, ROLE_UNIT, ROLE_COMPLIANCE, ROLE_SUPPORT].flatMap(role => {
        const rows = allRows(f).filter(r => r.role === role);
        return rows.length ? rows.map(r => ({ role, sub: r.sub, p: r.person })) : role === ROLE_SUPPORT ? [] : [{ role, sub: "", p: null }];
      }),
      { role: ROLE_COUNSEL, sub: "", p: f.counsel }
    ];
    return html`<div className=${"pr-fn" + (nested ? " pr-break" : "")} data-pr-fn=${f.id}>
      <${H} className="pr-title">${f.name}<//>
      <div className="pr-where">${f.topic} · ${f.area}</div>
      <div className="pr-tags">
        ${rules.showRisk(f) && html`<${Risk} r=${f.displayRisk} />`}
        ${f.governingBody && html`<span className="pr-tag">${f.governingBody}</span>`}
        ${f.statute && html`<span className="pr-tag">${f.statute}</span>`}
        ${flag && html`<span className="flagb">Flagged for review</span>`}
      </div>
      ${flag && html`<p className="pr-note"><b>Flagged for review</b> by ${flag.by}${flag.at ? " on " + fmtDate(flag.at) : ""}: ${flag.reason}</p>`}

      <${Sec} t="Governing statute"><dl className="pr-kv">
        <dt>Governing body</dt><dd>${f.governingBody || html`<${Empty} t=${word("not-recorded")} />`}</dd>
        <dt>Statute</dt><dd>${f.statute || html`<${Empty} t=${word("not-recorded")} />`}</dd>
        <dt>Citation</dt><dd>${f.citation || html`<${Empty} t=${word("not-recorded")} />`}</dd>
        <dt>Reference</dt><dd>${f.statuteUrl ? bare(f.statuteUrl) : html`<${Empty} t=${word("not-recorded")} />`}</dd>
      </dl><//>
      <${Sec} t="What the obligation is"><p>${f.description || html`<${Empty} t="No description recorded." />`}</p><//>
      <${Sec} t="Reporting requirement"><p>${f.reporting || html`<${Empty} t="No reporting requirement recorded." />`}</p><//>
      <${Sec} t="Deadline and cadence">
        <p>${f.deadline || html`<${Empty} t="No deadline narrative recorded." />`}</p>
        ${dls.length ? html`<table className="pr-table"><thead><tr><th>Deadline</th><th>Due</th><th>Cadence</th></tr></thead>
          <tbody>${dls.map(d => html`<tr key=${d.id}><td>${d.title}</td><td><${Due} d=${d} /></td><td>${d.cadence}</td></tr>`)}</tbody></table>`
          : html`<p><${Empty} t=${word("no-deadlines")} /></p>`}
      <//>
      <${Sec} t="Accountability structure">
        <table className="pr-table"><thead><tr><th>Role</th><th>Name</th><th>Title</th><th>Email</th></tr></thead>
          <tbody>${people.map((x, i) => html`<tr key=${i}>
            <td>${x.role}${x.sub ? " · " + x.sub : ""}</td>
            <td>${x.p && !x.p.none ? x.p.n : html`<${Empty} t=${word("not-assigned")} />`}</td>
            <td>${x.p && x.p.t || ""}</td><td>${x.p && x.p.e || ""}</td></tr>`)}</tbody></table>
      <//>
      <${Sec} t="Record status"><dl className="pr-kv">
        <dt>Open gaps</dt><dd>${open.length || "None"}</dd>
        <dt>Under review</dt><dd>${flag ? "Yes" : "No"}</dd>
        <dt>Last reviewed</dt><dd>${f.lastReviewed ? fmtDate(f.lastReviewed) : word("not-recorded")}</dd>
      </dl><//>
      <${Sec} t=${"Gap history (" + gaps.length + ")"}>
        ${open.length || closed.length ? html`<table className="pr-table"><thead><tr><th>Gap</th><th>Status</th><th>Opened</th><th>Closed</th></tr></thead>
          <tbody>${[...open, ...closed].map(g => html`<tr key=${g.id}><td>${g.title}</td><td>${g.open ? "Open" : "Closed"}</td>
            <td>${g.opened ? fmtDate(g.opened) : ""}</td><td>${g.closed ? fmtDate(g.closed) : ""}</td></tr>`)}</tbody></table>`
          : html`<p><${Empty} t=${word("no-gaps")} /></p>`}
      <//>
      <${Sec} t="Syracuse University resource">
        <p>${f.resourceUrl || f.resourceLabel ? html`${f.resourceLabel || bare(f.resourceUrl)}${f.resourceUrl && f.resourceLabel ? html`<br /><span className="sub">${bare(f.resourceUrl)}</span>` : null}`
          : html`<${Empty} t="No university resource recorded." />`}</p>
      <//>
      ${!!f.links.length && html`<${Sec} t="Additional links"><ul className="pr-links">
        ${f.links.map(l => html`<li key=${l.id}>${l.label}${l.url && l.url !== l.label ? html` <span className="sub">${bare(l.url)}</span>` : null}</li>`)}</ul><//>`}
    </div>`;
  }

  /* a table of functions: one person's, or one domain's */
  function FnTable({ fns, rules, owner }) {
    return html`<table className="pr-table pr-fns"><thead><tr><th>Function</th>${owner ? html`<th>Compliance Owner</th>` : html`<th>Risk area / Domain</th>`}
      <th>Rating</th><th>Next deadline</th><th>Open gaps</th><th>Flagged</th></tr></thead>
      <tbody>${fns.map(f => html`<tr key=${f.id} data-pr-row=${f.id}>
        <td className="pr-fname">${f.name}</td>
        <td>${owner ? (f.owner && !f.owner.none ? f.owner.n : html`<${Empty} t=${word("not-assigned")} />`) : f.topic + " / " + f.area}</td>
        <td className="pr-rate">${rules.showRisk(f) ? html`<${Risk} r=${f.displayRisk} />` : ""}</td>
        <td><${Due} d=${rules.next(f)} /></td>
        <td>${rules.openGaps(f) || ""}</td>
        <td>${rules.flag(f) ? "Yes" : ""}</td></tr>`)}</tbody></table>`;
  }

  /* one person's functions: Home's figures, then the functions by role */
  function PersonSummary({ p, rules, details }) {
    const { ds, today } = useApp();
    const fns = useMemo(() => functionsFor(p, ds.fns).sort(byName), [p, ds]);
    const in90 = addDays(today, 90);
    const dls = fns.flatMap(f => rules.deadlines(f));
    const groups = ROLES.map(role => ({ role, fns: fns.filter(f => allRows(f).some(r => r.role === role && samePerson(r.person, p))) })).filter(g => g.fns.length);
    return html`<${Fragment}>
      <h1 className="pr-title">${p.n}</h1>
      <div className="pr-where">${[p.t, p.u, p.e].filter(Boolean).join(" · ")}</div>
      <div className="pr-figs">
        <${Fig} n=${fns.length} l="Compliance functions" />
        <${Fig} n=${new Set(fns.map(f => String(f.topicId))).size} l="Risk areas" />
        <${Fig} n=${dls.filter(d => d.status === "Upcoming" && d.due <= in90).length} l="Due within 90 days" />
        <${Fig} n=${dls.filter(d => d.status === "Overdue").length} l="Past due today" />
        <${Fig} n=${fns.reduce((n, f) => n + rules.openGaps(f), 0)} l="Open gaps" />
      </div>
      ${groups.length ? groups.map(g => html`<${Sec} key=${g.role} t=${g.role + " (" + g.fns.length + ")"}><${FnTable} fns=${g.fns} rules=${rules} /><//>`)
        : html`<p><${Empty} t=${word("no-functions")} /></p>`}
      ${details && fns.map(f => html`<${FnSummary} key=${f.id} f=${f} rules=${rules} nested=${true} />`)}
    <//>`;
  }

  /* one risk area: its figures, then its functions by domain */
  function AreaSummary({ t, rules }) {
    const { ds } = useApp();
    const fns = ds.fns.filter(f => same(f.topicId, t.id)).sort(byName);
    const doms = ds.domains.filter(d => same(d.topicId, t.id)).sort(byName)
      .map(d => ({ k: String(d.id), name: d.name, fns: fns.filter(f => same(f.areaId, d.id)) }));
    const known = new Set(doms.map(d => d.k.toLowerCase()));
    const loose = fns.filter(f => f.areaId == null || !known.has(lc(f.areaId)));
    if (loose.length) doms.push({ k: "none", name: "No domain", fns: loose });
    return html`<${Fragment}>
      <h1 className="pr-title">${t.name}</h1>
      <div className="pr-figs">
        <${Fig} n=${fns.length} l="Compliance functions" />
        ${rules.fullAccess && RATINGS.map(([k, l]) => html`<${Fig} key=${k} n=${fns.filter(f => f.displayRisk === k).length} l=${l} />`)}
        <${Fig} n=${fns.reduce((n, f) => n + rules.openGaps(f), 0)} l="Open gaps" />
        <${Fig} n=${fns.filter(f => rules.flag(f)).length} l="Flagged for review" />
      </div>
      ${doms.filter(d => d.fns.length).map(d => html`<${Sec} key=${d.k} t=${d.name + " (" + d.fns.length + ")"}>
        <${FnTable} fns=${[...d.fns].sort((a, b) => (rules.fullAccess ? riskRank(a.displayRisk) - riskRank(b.displayRisk) : 0) || byName(a, b))} rules=${rules} owner=${true} /><//>`)}
      ${!fns.length && html`<p><${Empty} t=${word("no-functions")} /></p>`}
    <//>`;
  }

  function Missing({ t, sub }) {
    return html`<div className="pr-missing"><h2>${t}</h2>${sub && html`<p className="sub">${sub}</p>`}</div>`;
  }

  function PrintPage() {
    const { ds, back, ensureText, flash } = useApp();
    const rules = useRules();
    const qs = new URLSearchParams(window.location.search);
    const fnId = qs.get("fn"), personId = qs.get("person"), areaId = qs.get("area");
    const [details, setDetails] = useState(qs.get("details") === "1");
    /* a summary's description, reporting requirement and deadline narrative:
       the matrix loads without them, so they are read before it is drawn */
    const needText = useMemo(() => {
      let list = [];
      if (fnId) list = ds.fns.filter(x => same(x.id, fnId));
      else if (personId && details) { const p = ds.people.find(x => same(x.id, personId)); list = p ? functionsFor(p, ds.fns) : []; }
      return list.filter(f => !f.hasText).map(f => String(f.id));
    }, [ds, fnId, personId, details]);
    const [textFailed, setTextFailed] = useState(false);
    const waitingText = !!ensureText && needText.length > 0 && !textFailed;
    const needKey = needText.join(",");
    useEffect(() => {
      if (!waitingText) return;
      ensureText(needText.length === 1 ? needText : null).catch(e => { setTextFailed(true); flash(e.message, "error"); });
      // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [needKey, waitingText]);
    useEffect(pageMargins, []);
    /* the tick box travels in the address, so a reload keeps it */
    useEffect(() => {
      if (!personId) return;
      const q = new URLSearchParams(window.location.search);
      if (details) q.set("details", "1"); else q.delete("details");
      window.history.replaceState(window.history.state, "", window.location.pathname + "?" + q.toString());
    }, [details, personId]);

    let kind = "fn", body;
    if (fnId) {
      const f = ds.fns.find(x => same(x.id, fnId));
      body = f ? html`<${FnSummary} f=${f} rules=${rules} />` : html`<${Missing} t=${word("no-fn")} sub=${word("no-fn-sub")} />`;
      if (f) document.title = f.name + " · " + word("title-fn");
    } else if (personId) {
      kind = "person";
      const p = ds.people.find(x => same(x.id, personId));
      body = p ? html`<${PersonSummary} p=${p} rules=${rules} details=${details} />` : html`<${Missing} t=${word("no-person")} />`;
      if (p) document.title = p.n + " · " + word("title-person");
    } else if (areaId) {
      kind = "area";
      const t = ds.topics.find(x => same(x.id, areaId));
      body = t ? html`<${AreaSummary} t=${t} rules=${rules} />` : html`<${Missing} t=${word("no-area")} />`;
      if (t) document.title = t.name + " · " + word("title-area");
    } else body = html`<${Missing} t=${word("choose")} />`;
    if (waitingText) body = null;

    return html`<div className="pr-page">
      <div className="pr-bar">
        <button className="button button-secondary-outline button-sm" onClick=${back}>${word("back")}</button>
        <span className="pr-sp"></span>
        ${personId && html`<label className="pr-tick"><input type="checkbox" checked=${details} onChange=${e => setDetails(e.target.checked)} />${word("details")}</label>`}
        <button className="button button-primary button-sm" disabled=${waitingText} onClick=${() => window.print()}><${Icon} n="print" s=${15} />${word("print")}</button>
      </div>
      <${Sheet} kind=${kind}>${body}<//>
    </div>`;
  }

  mountPage({ screen: "Print", Body: PrintPage, backbar: false, parentUrl: "/" });
})();
