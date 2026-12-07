/* Compliance Functions: the custom JavaScript of the Power Pages page
   "Compliance Functions" (/browse/functions/). Paste into the page's
   Edit code > JavaScript.

   Liquid in the page copy draws the page: the rail with its counts and one
   table row per function. This script adds the behavior to that markup,
   without drawing its own copy of the rows:
   - search, the rail's filters and their counts, the filter chips and
     Clear all, the lens tabs, paging 15 at a time
   - the filters kept in the address (?q=&area=&domain=&risk=&status=
     &mine=1&lens=&page=), so Back and Home's figures open the same list
   - the Risk Areas, Domains and Statutes lenses (their groups are drawn
     here, since they change with each filter)
   - "Assigned to" (?mine=1) and View as, from the data the shell loads
   - administrators: "Risk areas and domains", "Add new function" and the
     rail's + button
   - photos in the avatars, and a click on a row opening the function

   Power Pages runs this as an inline script and may run Liquid over it,
   so it has no import statements (it loads the shared web files with
   import()) and no Liquid markers. */

(async function () {
  "use strict";
  /* ---- the values Liquid wrote as text, put back as data- attributes ----
     Design Studio's canvas draws the page copy only if no tag has Liquid
     inside it, so Liquid writes each value the script reads as the text of
     a hidden span, <span data-k="name" hidden>value</span>: in each row's
     span.cm-data (for the row, and data-person for its avatar), and in the
     rail (data-area-block, data-value). This copies each one onto its row
     or button as data-name, as the page had them before, and removes the
     span, so the rest of this script reads the same markup as before. */
  (function hydrate() {
    document.querySelectorAll("#cm-fn-rows > tr").forEach(tr => {
      const box = tr.querySelector(":scope > td > .cm-data");
      if (!box) return;
      const v = {};
      box.querySelectorAll("[data-k]").forEach(x => { v[x.dataset.k] = x.textContent; });
      box.remove();
      ["id", "area", "domain", "risk", "gaps", "flagged", "owner", "statute-url", "search"].forEach(k => tr.setAttribute("data-" + k, v[k] || ""));
      const av = tr.querySelector("[data-cm-av]");
      if (av) { av.setAttribute("data-person", v.person || ""); av.title = v.owner || "Not assigned"; }
      const g = Number(v.gaps) || 0, badge = tr.querySelector(".mx-rowmeta .gapbadge");
      if (badge) badge.title = g + (g === 1 ? " open gap" : " open gaps");
      const risk = tr.querySelector(".mx-td-risk .risk");
      if (risk) risk.className = "risk " + (v.risk || "");
    });
    document.querySelectorAll("#cm-fn-rail span[data-k][hidden]").forEach(x => {
      x.parentElement.setAttribute("data-" + x.dataset.k, x.textContent);
      x.remove();
    });
  })();

  const { React, html, createPortal, useState, useEffect, useMemo, useRef, useCallback } = await import("/cm-vendor.js");
  const { functionsFor } = await import("/cm-core.js");
  const { Icon, Risk, TaxonomyManager, filterFromUrl, filterQuery, initials, mountLiquidPage, useApp } = await import("/cm-ui.js");

  const PER = 15;
  const RATINGS = [["High", "High"], ["Moderate", "Moderate"], ["Low", "Low"], ["Unrated", "Not rated"]];
  const RISK_COLOR = { High: "var(--high)", Moderate: "var(--cm-risk-moderate)", Low: "var(--cm-risk-low)", Unrated: "var(--cm-neutral-270)" };
  /* the avatar colours, as cm-ui.js picks them */
  const AV_BG = ["var(--su-blue)", "var(--su-blue-medium)", "var(--su-blue-light)", "var(--su-orange-dark)", "var(--su-gray-dark)", "var(--cm-violet-50)", "var(--cm-teal-50)", "var(--cm-rust-50)"];
  const byName = (a, b) => a.name.localeCompare(b.name);
  const $ = id => document.getElementById(id);
  const lc = v => String(v == null ? "" : v).toLowerCase();

  /* ---- what Liquid drew ---- */
  const text = (el, sel) => { const x = el && el.querySelector(sel); return x ? x.textContent.trim() : ""; };
  function readRows() {
    return [...document.querySelectorAll("#cm-fn-rows > tr[data-id]")].map(el => {
      const d = el.dataset, td = el.children;
      return {
        el, id: lc(d.id), name: text(td[0], ".fname"),
        topicId: lc(d.area), areaId: lc(d.domain), topic: text(td[1], ".mx-cell"), area: text(td[1], ".sub"),
        statute: text(td[2], ".mx-cell"), citation: text(td[2], ".sub"), statuteUrl: d.statuteUrl || "",
        risk: d.risk || "Unrated", gaps: Number(d.gaps) || 0, flagged: d.flagged === "1",
        owner: d.owner || "", search: lc(d.search)
      };
    });
  }
  function readTaxonomy() {
    return [...document.querySelectorAll("#cm-fn-rail [data-area-block]")].map(b => ({
      id: lc(b.dataset.areaBlock), name: text(b, ".mx-facet > span"), el: b,
      domains: [...b.querySelectorAll(".mx-subf[data-value]")].filter(x => x.dataset.value).map(x => ({ id: lc(x.dataset.value), name: text(x, "span"), el: x }))
    }));
  }

  /* the rail's risk area blocks, drawn again from the data when they differ
     from what Liquid drew (after the taxonomy manager saves, or a page from
     the site cache), in the same markup */
  function facetButton(cls, facet, value, label) {
    const b = document.createElement("button");
    b.type = "button"; b.className = cls; b.dataset.facet = facet; b.dataset.value = value;
    const s = document.createElement("span"); s.textContent = label;
    const n = document.createElement("span"); n.className = "n";
    b.append(s, n);
    return b;
  }
  function drawTaxonomy(ds) {
    const sec = document.querySelector("#cm-fn-rail .mx-rail-sec");
    if (!sec) return;
    sec.querySelectorAll("[data-area-block]").forEach(b => b.remove());
    for (const t of [...ds.topics].sort(byName)) {
      const block = document.createElement("div");
      block.dataset.areaBlock = t.id;
      const f = facetButton("mx-facet", "area", t.id, t.name);
      f.setAttribute("aria-expanded", "false");
      const sub = document.createElement("div");
      sub.className = "mx-sub"; sub.hidden = true;
      const h = document.createElement("div"); h.className = "mx-sub-h"; h.textContent = "Domains";
      sub.append(h);
      const ds2 = ds.domains.filter(d => lc(d.topicId) === lc(t.id)).sort(byName);
      if (ds2.length) {
        sub.append(facetButton("mx-subf on", "domain", "", "All domains"));
        ds2.forEach(d => sub.append(facetButton("mx-subf", "domain", d.id, d.name)));
      } else {
        const none = document.createElement("div");
        none.className = "sub"; none.style.padding = "var(--sp-1) var(--s-3)"; none.textContent = "No domains yet";
        sub.append(none);
      }
      block.append(f, sub);
      sec.append(block);
    }
  }
  const taxonomyKey = list => list.map(t => t.id + ":" + t.name + "[" + t.domains.map(d => d.id + ":" + d.name).sort().join(",") + "]").sort().join(";");
  const dsTaxonomyKey = ds => taxonomyKey(ds.topics.map(t => ({ id: lc(t.id), name: t.name,
    domains: ds.domains.filter(d => lc(d.topicId) === lc(t.id)).map(d => ({ id: lc(d.id), name: d.name })) })));

  /* the avatar of each row: initials and colour as cm-ui.js draws them, and
     the person's photo once the row comes into view */
  function paintAvatar(av, name) {
    if (!name) return;
    av.textContent = initials(name);
    av.style.background = AV_BG[(name.charCodeAt(0) + name.length) % AV_BG.length];
  }
  function watchPhotos(rows, adapter) {
    if (!adapter || !adapter.photo || typeof IntersectionObserver === "undefined") return () => {};
    const io = new IntersectionObserver(entries => entries.forEach(e => {
      if (!e.isIntersecting) return;
      io.unobserve(e.target);
      const av = e.target, id = av.dataset.person;
      const p = id && adapter.photo({ id });
      if (p) p.then(url => {
        if (!url) return;
        const img = document.createElement("img");
        img.src = url; img.alt = "";
        img.onerror = () => { img.remove(); av.classList.remove("photo"); paintAvatar(av, av.title); };
        av.textContent = ""; av.append(img); av.classList.add("photo"); av.style.background = "var(--cm-neutral-230)";
      });
    }), { rootMargin: "200px" });
    rows.forEach(r => { const av = r.el.querySelector("[data-cm-av]"); if (av && av.dataset.person) io.observe(av); });
    return () => io.disconnect();
  }

  function FunctionsLive() {
    const { ds, status: loadStatus, adminUi, actingPerson, adapter, openFn, newFn } = useApp();
    const [rows] = useState(readRows);
    const [filter, setFilter] = useState(() => filterFromUrl());
    const [open, setOpen] = useState({});
    const [railOpen, setRailOpen] = useState(false);
    const [tax, setTax] = useState(false);
    const [taxVersion, setTaxVersion] = useState(0);
    const set = useCallback(patch => setFilter(f => ({ ...f, page: 0, ...(typeof patch === "function" ? patch(f) : patch) })), []);
    const { q, area, domain, risk, status, lens, page } = filter;

    /* the rail from the data, when it differs from what Liquid drew */
    useEffect(() => {
      if (!ds) return;
      if (taxonomyKey(readTaxonomy()) !== dsTaxonomyKey(ds)) { drawTaxonomy(ds); setTaxVersion(v => v + 1); }
    }, [ds]);
    const taxonomy = useMemo(() => {
      const list = readTaxonomy().sort(byName);
      list.forEach(t => t.domains.sort(byName));
      return list;
    }, [taxVersion]); // eslint-disable-line react-hooks/exhaustive-deps

    /* "Assigned to": waits for the data */
    const mineSet = useMemo(() => (filter.mine && ds ? new Set(functionsFor(actingPerson, ds.fns).map(f => lc(f.id))) : null), [filter.mine, ds, actingPerson]);
    const waiting = filter.mine && !ds && loadStatus !== "error";

    const searched = useMemo(() => {
      const t = q.trim().toLowerCase();
      return rows.filter(f => (!t || f.search.includes(t)) && (!mineSet || mineSet.has(f.id)));
    }, [rows, q, mineSet]);
    const inArea = f => (!area || f.topicId === lc(area)) && (!domain || f.areaId === lc(domain));
    const list = useMemo(() => searched.filter(f => inArea(f) && (!risk || f.risk === risk) &&
      (!status || (status === "gaps" ? f.gaps > 0 : f.flagged))).sort(byName), [searched, area, domain, risk, status]); // eslint-disable-line react-hooks/exhaustive-deps

    const groups = useMemo(() => {
      if (lens === "flat") return null;
      const key = lens === "topic" ? (f => f.topic) : lens === "area" ? (f => f.area) : (f => f.statute || "No statute recorded");
      const m = new Map();
      list.forEach(f => {
        const k = key(f); if (!m.has(k)) m.set(k, { k, fns: [], meta: new Set() });
        const g = m.get(k); g.fns.push(f); g.meta.add(lens === "topic" ? f.area : lens === "area" ? f.topic : (f.citation || ""));
      });
      return [...m.values()].sort((a, b) => b.fns.length - a.fns.length || a.k.localeCompare(b.k));
    }, [list, lens]);

    const pages = Math.max(1, Math.ceil(list.length / PER));
    const cur = Math.min(page, pages - 1);
    const shown = useMemo(() => new Set(lens === "flat" ? list.slice(cur * PER, cur * PER + PER) : []), [list, lens, cur]);

    const nameOf = (l, id) => (l.find(x => x.id === lc(id)) || {}).name || "";
    const domainsAll = taxonomy.flatMap(t => t.domains);
    const chips = [
      filter.mine && actingPerson && ["Assigned to " + actingPerson.n, () => set({ mine: false })],
      area && ["Risk area: " + nameOf(taxonomy, area), () => set({ area: "", domain: "" })],
      domain && ["Domain: " + nameOf(domainsAll, domain), () => set({ domain: "" })],
      risk && ["Risk: " + (RATINGS.find(r => r[0] === risk) || [0, risk])[1], () => set({ risk: "" })],
      status && [status === "gaps" ? "Has an open gap" : "Flagged for review", () => set({ status: "" })],
      q.trim() && ['Search: "' + q.trim() + '"', () => set({ q: "" })]
    ].filter(Boolean);
    const clearAll = useCallback(() => set({ q: "", area: "", domain: "", risk: "", status: "", mine: false }), [set]);

    /* ---- the markup follows the filter ---- */
    const order = useRef("");
    useEffect(() => {
      if (waiting) return;
      const body = $("cm-fn-rows");
      const key = list.map(f => f.id).join(",");
      if (body && key !== order.current) { list.forEach(f => body.appendChild(f.el)); order.current = key; }
      rows.forEach(f => { f.el.hidden = !shown.has(f); });
      const flat = lens === "flat";
      $("cm-fn-table").hidden = !list.length || !flat;
      const pager = $("cm-fn-pager");
      pager.hidden = !(flat && list.length > PER);
      $("cm-fn-pagecount").textContent = "Page " + (cur + 1) + " of " + pages + " · " + list.length + " functions";
      pager.querySelector("[data-page=prev]").disabled = cur === 0;
      pager.querySelector("[data-page=next]").disabled = cur >= pages - 1;
      $("cm-fn-empty").hidden = !!list.length;
      $("cm-fn-clear2").hidden = !chips.length;
      const end = $("cm-fn-end");
      end.hidden = !list.length;
      end.textContent = "End of list · " + list.length + " function" + (list.length === 1 ? "" : "s");
      $("cm-fn-count").textContent = list.length === rows.length ? rows.length + " functions" : list.length + " of " + rows.length + " functions";
      $("cm-fn-groups").hidden = !(list.length && groups);
      const input = $("cm-fn-q");
      if (input.value !== q) input.value = q;
      document.querySelectorAll(".mx-lens [data-lens]").forEach(b => {
        const on = b.dataset.lens === lens;
        b.classList.toggle("on", on); b.setAttribute("aria-selected", on ? "true" : "false");
      });

      /* the rail: counts follow the search box and "Assigned to", not the facet itself */
      const rail = $("cm-fn-rail");
      const facet = (f, v) => rail.querySelector('[data-facet="' + f + '"][data-value="' + v + '"]');
      const allAreas = facet("area", "");
      allAreas.classList.toggle("on", !area);
      allAreas.querySelector(".n").textContent = searched.length;
      taxonomy.forEach(t => {
        const on = lc(area) === t.id;
        const n = searched.filter(f => f.topicId === t.id).length;
        const b = t.el.querySelector(".mx-facet");
        b.classList.toggle("on", on && !domain);
        b.setAttribute("aria-expanded", on ? "true" : "false");
        b.querySelector(".n").textContent = n;
        t.el.querySelector(".mx-sub").hidden = !on;
        const all = t.el.querySelector('.mx-subf[data-value=""]');
        if (all) { all.classList.toggle("on", !domain); all.querySelector(".n").textContent = n; }
        t.domains.forEach(d => {
          d.el.classList.toggle("on", lc(domain) === d.id);
          d.el.querySelector(".n").textContent = searched.filter(f => f.areaId === d.id).length;
        });
      });
      const anyRisk = facet("risk", "");
      anyRisk.classList.toggle("on", !risk);
      anyRisk.querySelector(".n").textContent = searched.filter(inArea).length;
      RATINGS.forEach(([k]) => {
        const b = facet("risk", k);
        b.classList.toggle("on", risk === k);
        b.querySelector(".n").textContent = searched.filter(f => inArea(f) && f.risk === k).length;
      });
      ["", "gaps", "flagged"].forEach(k => facet("status", k).classList.toggle("on", status === k));
      rail.classList.toggle("open", railOpen);
      const tog = $("cm-fn-railtog");
      tog.setAttribute("aria-expanded", railOpen ? "true" : "false");
      tog.querySelector("span").textContent = railOpen ? "Hide filters" : "Risk areas, domains and filters";
      $("cm-fn-results").classList.remove("cm-pending");
    });

    /* the address */
    useEffect(() => {
      if (waiting) return;
      const url = window.location.pathname + filterQuery({ ...filter, page: cur }) + window.location.hash;
      if (url !== window.location.pathname + window.location.search + window.location.hash) window.history.replaceState(window.history.state, "", url);
    }, [filter, cur, waiting]);

    /* ---- the markup's controls ---- */
    const top = useRef(null);
    const curRef = useRef(cur);
    curRef.current = cur;
    useEffect(() => {
      top.current = $("cm-fn-chips");
      const input = $("cm-fn-q");
      const onInput = () => set({ q: input.value });
      input.addEventListener("input", onInput);
      const lensBar = document.querySelector(".mx-lens");
      const onLens = e => { const b = e.target.closest("[data-lens]"); if (b) { set({ lens: b.dataset.lens }); setOpen({}); } };
      lensBar.addEventListener("click", onLens);
      const rail = $("cm-fn-rail");
      const onRail = e => {
        const b = e.target.closest("[data-facet]");
        if (!b) return;
        const v = b.dataset.value;
        if (b.dataset.facet === "area") set(f => (v ? { area: lc(f.area) === lc(v) && !f.domain ? "" : v, domain: "" } : { area: "", domain: "" }));
        else if (b.dataset.facet === "domain") set(f => ({ domain: v && lc(f.domain) !== lc(v) ? v : "" }));
        else if (b.dataset.facet === "risk") set(f => ({ risk: v && f.risk !== v ? v : "" }));
        else set({ status: v });
      };
      rail.addEventListener("click", onRail);
      const pager = $("cm-fn-pager");
      const onPage = e => {
        const b = e.target.closest("[data-page]");
        if (!b || b.disabled) return;
        setFilter(f => ({ ...f, page: curRef.current + (b.dataset.page === "next" ? 1 : -1) }));
        if (top.current && top.current.getBoundingClientRect().top < 0) top.current.scrollIntoView({ behavior: "smooth", block: "start" });
      };
      pager.addEventListener("click", onPage);
      const body = $("cm-fn-rows");
      const rowOf = e => { const tr = e.target.closest("tr[data-id]"); return tr && { id: tr.dataset.id }; };
      const onRow = e => { const f = rowOf(e); if (f) openFn(f); };
      const onKey = e => { if (e.key === "Enter") { const f = rowOf(e); if (f) openFn(f); } };
      body.addEventListener("click", onRow);
      body.addEventListener("keydown", onKey);
      const tog = $("cm-fn-railtog");
      const onTog = () => setRailOpen(o => !o);
      tog.addEventListener("click", onTog);
      const clear2 = $("cm-fn-clear2");
      clear2.addEventListener("click", clearAll);
      return () => {
        input.removeEventListener("input", onInput); lensBar.removeEventListener("click", onLens); rail.removeEventListener("click", onRail);
        pager.removeEventListener("click", onPage); body.removeEventListener("click", onRow); body.removeEventListener("keydown", onKey);
        tog.removeEventListener("click", onTog); clear2.removeEventListener("click", clearAll);
      };
    }, [set, openFn, clearAll]);

    /* avatars: initials and colour, then photos */
    useEffect(() => { rows.forEach(r => { const av = r.el.querySelector("[data-cm-av]"); if (av) paintAvatar(av, r.owner); }); }, [rows]);
    useEffect(() => (ds ? watchPhotos(rows, adapter) : undefined), [ds, rows, adapter]);

    /* ---- what this script draws: chips, lens groups, administrators' buttons ---- */
    const chipHost = useMemo(() => {
      const s = document.createElement("span");
      s.style.display = "contents";
      $("cm-fn-chips").append(s);
      return s;
    }, []);
    const groupsHost = $("cm-fn-groups"), actions = $("cm-fn-actions"), railAdd = $("cm-fn-railadd");

    const Groups = groups && !!list.length && html`<${React.Fragment}>
      <div className="mx-groups-h">${groups.length + " " + (lens === "topic" ? "risk area" : lens === "area" ? "domain" : "statute") + (groups.length === 1 ? "" : "s") + " · " + list.length + " function" + (list.length === 1 ? "" : "s")}
        <button className="mx-expand" onClick=${() => setOpen(Object.keys(open).length ? {} : Object.fromEntries(groups.map(g => [g.k, true])))}>
          ${Object.keys(open).length ? "Collapse all" : "Expand all"}</button></div>
      ${groups.map(g => {
        const isOpen = !!open[g.k]; const max = groups[0].fns.length;
        const meta = [...g.meta].filter(Boolean);
        return html`<div key=${g.k} className=${"mx-group" + (isOpen ? " on" : "")}>
          <button className="mx-group-hd" onClick=${() => setOpen({ ...open, [g.k]: !isOpen })} aria-expanded=${isOpen}>
            <span className="mx-meter"><i style=${ { width: Math.max(6, Math.round(g.fns.length / max * 100)) + "%" } }></i></span>
            <span className="mx-group-t">
              <span className="t">${g.k}</span>
              <span className="sub">${lens === "topic" ? meta.length + " domain" + (meta.length === 1 ? "" : "s") : meta.join(" · ")}</span>
            </span>
            <span className="mx-mix">${RATINGS.map(([r, l]) => { const n = g.fns.filter(f => f.risk === r).length; return n ? html`<span key=${r} title=${n + " " + l} style=${ { background: RISK_COLOR[r] } }>${n}</span>` : null; })}</span>
            <span className="mx-group-n">${g.fns.length}</span>
            <${Icon} n="chev" s=${16} style=${ { color: "var(--muted)", transform: isOpen ? "rotate(180deg)" : "", flex: "none" } } />
          </button>
          ${isOpen && html`<div className="mx-group-bd">
            ${lens === "statute" && g.fns[0].statuteUrl && html`<a className="mx-statlink" href=${g.fns[0].statuteUrl} target="_blank" rel="noopener">Open the statute <${Icon} n="ext" s=${11} /></a>`}
            ${g.fns.map(f => html`<button key=${f.id} className="mx-grow" onClick=${() => openFn(f)}>
              <span className="mx-grow-t"><span className="fname">${f.name}</span>
                <span className="sub">${lens === "area" ? f.topic : lens === "statute" ? f.topic + " · " + f.area : f.area} · ${f.owner || "Not assigned"}</span></span>
              ${f.gaps > 0 && html`<span className="gapbadge">${f.gaps}</span>`}
              ${f.flagged && html`<span className="flagb"><${Icon} n="flag" s=${10} sw=${2.4} />Flagged</span>`}
              <${Risk} r=${f.risk} /></button>`)}
          </div>`}
        </div>`;
      })}
    <//>`;

    return html`<${React.Fragment}>
      ${createPortal(html`<${React.Fragment}>
        ${chips.map(([l, clear]) => html`<button key=${l} className="mx-chip" onClick=${clear} aria-label=${"Clear " + l}>${l}<span aria-hidden="true">✕</span></button>`)}
        ${chips.length > 1 && html`<button className="mx-clear" onClick=${clearAll}>Clear all</button>`}
      <//>`, chipHost)}
      ${groupsHost && createPortal(Groups || null, groupsHost)}
      ${actions && adminUi && createPortal(html`<${React.Fragment}>
        <button className="button button-secondary-outline button-sm" onClick=${() => setTax(true)}><${Icon} n="layers" s=${14} />Risk areas and domains</button>
        <button className="button button-primary button-sm" onClick=${newFn}><${Icon} n="plus" s=${14} />Add new function</button>
      <//>`, actions)}
      ${railAdd && adminUi && createPortal(html`<button className="mx-railadd" onClick=${() => setTax(true)} aria-label="Add or manage risk areas and domains" title="Add or manage risk areas and domains"><${Icon} n="plus" s=${13} sw=${2.2} /></button>`, railAdd)}
      ${tax && html`<${TaxonomyManager} onClose=${() => setTax(false)} />`}
    <//>`;
  }

  mountLiquidPage({ screen: "Functions", Live: FunctionsLive, parentUrl: "/" });
})();
