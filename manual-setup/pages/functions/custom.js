/* Compliance Functions: the custom JavaScript of the Power Pages page
   "Compliance Functions" (/browse/functions/). Paste into the page's
   Edit code > JavaScript.

   Liquid in the page copy draws the frame: the rail with its counts (from
   count queries) and a row template. This script draws one table row per
   function from the data the shell loads, copying that template, and adds
   the behavior:
   - search, the rail's filters and their counts, the filter chips and
     Clear all, the lens tabs, paging 15 at a time
   - the filters kept in the address (?q=&area=&domain=&risk=&gov=
     &status=&mine=1&lens=&page=), so Back and Home's figures open the
     same list. gov is the governing body: Federal, State, Other, or none
     for functions with none recorded (a new feature; live has no such
     filter)
   - the Risk Areas, Domains and Statutes lenses (their groups are drawn
     here, since they change with each filter)
   - "Assigned to" (?mine=1) and View as, from the data the shell loads
   - administrators: "Risk areas and domains", "Add new function" and the
     rail's + button
   - photos in the avatars, and a click on a row opening the function
   - "Print this risk area" beside the chips while a risk area is picked
     (the printable summaries, a new feature)
   - the rail's sections folding open and closed (a new feature): each
     viewer's choice is kept in this browser, a section opens when its
     filter is set, and a closed heading shows its active filter

   Power Pages runs this as an inline script and may run Liquid over it,
   so it has no import statements (it loads the shared web files with
   import()) and no Liquid markers. */

(async function () {
  "use strict";
  const { React, html, createPortal, useState, useEffect, useMemo, useRef, useCallback } = await import("/cm-vendor.js");
  const { functionsFor } = await import("/cm-core.js");
  const { Icon, Risk, TaxonomyManager, filterFromUrl, filterQuery, initials, mountLiquidPage, printUrl, useApp } = await import("/cm-ui.js");

  const PER = 15;
  const RATINGS = [["High", "High"], ["Moderate", "Moderate"], ["Low", "Low"], ["Unrated", "Not rated"]];
  /* the governing body facets: su_governingbody's labels, then none recorded */
  const GOVS = ["Federal", "State", "Other", "none"];
  const RISK_COLOR = { High: "var(--high)", Moderate: "var(--cm-risk-moderate)", Low: "var(--cm-risk-low)", Unrated: "var(--cm-neutral-270)" };
  /* the avatar colours, as cm-ui.js picks them */
  const AV_BG = ["var(--su-blue)", "var(--su-blue-medium)", "var(--su-blue-light)", "var(--su-orange-dark)", "var(--su-gray-dark)", "var(--cm-violet-50)", "var(--cm-teal-50)", "var(--cm-rust-50)"];
  const byName = (a, b) => a.name.localeCompare(b.name);
  const $ = id => document.getElementById(id);
  const lc = v => String(v == null ? "" : v).toLowerCase();

  const text = (el, sel) => { const x = el && el.querySelector(sel); return x ? x.textContent.trim() : ""; };

  /* ---- the rows, from the data, in the page copy's row template ---- */
  /* the first Compliance Owner: the first Primary by name, else the first by
     name; +n for the others */
  function ownersOf(f) {
    const co = [...((f.chain && f.chain.compliance) || [])].filter(r => r.person).sort((a, b) => a.person.n.localeCompare(b.person.n));
    const pick = co.find(r => r.sub === "Primary") || co[0];
    return { p: pick ? pick.person : null, more: Math.max(0, co.length - 1), names: co.map(r => r.person.n) };
  }
  function fillRow(tpl, r) {
    const tr = tpl.content.firstElementChild.cloneNode(true);
    const f = k => tr.querySelector('[data-f="' + k + '"]');
    const many = (el, n) => (n === 1 ? el.dataset.one : el.dataset.many) || "";
    const d = tr.dataset;
    d.id = r.id; d.area = r.topicId; d.domain = r.areaId; d.risk = r.risk; d.gov = r.gov; d.owner = r.owner;
    f("name").textContent = r.name;
    const g = f("gaps");
    if (r.gaps > 0) { g.title = r.gaps + " " + many(g, r.gaps); f("gapn").textContent = r.gaps; const w = f("gapword"); w.textContent = many(w, r.gaps); } else g.remove();
    if (!r.flagged) f("flag").remove();
    f("topic").textContent = r.topic;
    f("area").textContent = r.area;
    if (r.statute) f("statutetext").textContent = r.statute; else f("statute").remove();
    f("citation").textContent = r.citation;
    const nm = f("owner"), av = f("av");
    nm.textContent = r.owner ? r.owner + (r.more > 0 ? " +" + r.more : "") : nm.dataset.none || "";
    f("unit").textContent = r.unit;
    av.title = r.owner || nm.dataset.none || "";
    if (r.personId) av.dataset.person = r.personId;
    paintAvatar(av, r.owner);
    const rk = f("risk");
    rk.className = "risk " + r.risk;
    rk.textContent = r.risk === "Unrated" ? rk.dataset.unrated || r.risk : r.risk;
    return tr;
  }
  function buildRows(ds) {
    const tpl = $("cm-fn-row");
    const gapsBy = new Map();
    (ds.gaps || []).forEach(g => { if (g.open) gapsBy.set(lc(g.functionId), (gapsBy.get(lc(g.functionId)) || 0) + 1); });
    const flagged = new Set((ds.flags || []).map(x => lc(x.functionId)));
    return ds.fns.map(fn => {
      const o = ownersOf(fn), id = lc(fn.id);
      const r = {
        id, name: fn.name, topicId: lc(fn.topicId), areaId: lc(fn.areaId), topic: fn.topic, area: fn.area,
        statute: fn.statute, citation: fn.citation, statuteUrl: fn.statuteUrl || "",
        risk: fn.displayRisk || "Unrated", gov: fn.governingBody || "", gaps: gapsBy.get(id) || 0, flagged: flagged.has(id),
        owner: o.p ? o.p.n : "", unit: o.p ? o.p.u || "" : "", personId: o.p ? String(o.p.id) : "", more: o.more,
        search: lc([fn.name, fn.code, fn.statute, fn.citation, fn.topic, fn.area, ...o.names, ...(fn.links || []).map(l => l.label)].join(" "))
      };
      r.el = fillRow(tpl, r);
      return r;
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
  /* the rail's folding sections: each viewer's choice, kept in this browser
     under the viewer's contact id. A browser that blocks storage keeps the
     page's defaults. */
  const SECS = ["areas", "risk", "gov", "status"];
  const foldKey = () => { const c = $("cm-config"); return "cm.fn.rail:" + ((c && c.dataset.userId) || "guest"); };
  function readFolds() {
    try { const v = JSON.parse(window.localStorage.getItem(foldKey()) || "{}"); return v && typeof v === "object" ? v : {}; } catch (e) { return {}; }
  }
  function saveFold(sec, isOpen) {
    try { const v = readFolds(); v[sec] = isOpen; window.localStorage.setItem(foldKey(), JSON.stringify(v)); } catch (e) { /* storage blocked: nothing kept */ }
  }
  const secEl = k => document.querySelector('#cm-fn-rail details[data-sec="' + k + '"]');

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
    const { ds, status: loadStatus, error: loadError, retry, adminUi, actingPerson, adapter, openFn, newFn } = useApp();
    /* the rows wait for the data */
    const rows = useMemo(() => (ds ? buildRows(ds) : []), [ds]);
    const ready = !!ds;
    const [filter, setFilter] = useState(() => filterFromUrl());
    const [open, setOpen] = useState({});
    const [railOpen, setRailOpen] = useState(false);
    const [tax, setTax] = useState(false);
    const [taxVersion, setTaxVersion] = useState(0);
    const set = useCallback(patch => setFilter(f => ({ ...f, page: 0, ...(typeof patch === "function" ? patch(f) : patch) })), []);
    const { q, area, domain, risk, gov, status, lens, page } = filter;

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
    const waiting = !ds && loadStatus !== "error";

    const searched = useMemo(() => {
      const t = q.trim().toLowerCase();
      return rows.filter(f => (!t || f.search.includes(t)) && (!mineSet || mineSet.has(f.id)));
    }, [rows, q, mineSet]);
    const inArea = f => (!area || f.topicId === lc(area)) && (!domain || f.areaId === lc(domain));
    const ofGov = (f, g) => (g === "none" ? !f.gov : f.gov === g);
    const list = useMemo(() => searched.filter(f => inArea(f) && (!risk || f.risk === risk) && (!gov || ofGov(f, gov)) &&
      (!status || (status === "gaps" ? f.gaps > 0 : f.flagged))).sort(byName), [searched, area, domain, risk, gov, status]); // eslint-disable-line react-hooks/exhaustive-deps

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
      gov && ["Governing body: " + (gov === "none" ? "Not recorded" : gov), () => set({ gov: "" })],
      status && [status === "gaps" ? "Has an open gap" : "Flagged for review", () => set({ status: "" })],
      q.trim() && ['Search: "' + q.trim() + '"', () => set({ q: "" })]
    ].filter(Boolean);
    const clearAll = useCallback(() => set({ q: "", area: "", domain: "", risk: "", gov: "", status: "", mine: false }), [set]);

    /* ---- the markup follows the filter ---- */
    /* Until the data is in, Liquid's counts and the loading message stay, and
       only the controls follow a click. The counts then follow the data. */
    const order = useRef("");
    const drawn = useRef(null);
    useEffect(() => {
      const flat = lens === "flat";
      const n = (el, v) => { if (ready) el.querySelector(".n").textContent = v; };
      if (ready) {
        const body = $("cm-fn-rows");
        if (drawn.current !== rows) { body.replaceChildren(); order.current = ""; drawn.current = rows; }
        const key = list.map(f => f.id).join(",");
        if (key !== order.current) { list.forEach(f => body.appendChild(f.el)); order.current = key; }
        rows.forEach(f => { f.el.hidden = !shown.has(f); });
        const loading = $("cm-fn-loading");
        if (loading) loading.remove();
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
      }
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
      n(allAreas, searched.length);
      taxonomy.forEach(t => {
        const on = lc(area) === t.id;
        const tn = searched.filter(f => f.topicId === t.id).length;
        const b = t.el.querySelector(".mx-facet");
        b.classList.toggle("on", on && !domain);
        b.setAttribute("aria-expanded", on ? "true" : "false");
        n(b, tn);
        t.el.querySelector(".mx-sub").hidden = !on;
        const all = t.el.querySelector('.mx-subf[data-value=""]');
        if (all) { all.classList.toggle("on", !domain); n(all, tn); }
        t.domains.forEach(d => {
          d.el.classList.toggle("on", lc(domain) === d.id);
          n(d.el, searched.filter(f => f.areaId === d.id).length);
        });
      });
      const anyRisk = facet("risk", "");
      anyRisk.classList.toggle("on", !risk);
      n(anyRisk, searched.filter(inArea).length);
      RATINGS.forEach(([k]) => {
        const b = facet("risk", k);
        b.classList.toggle("on", risk === k);
        n(b, searched.filter(f => inArea(f) && f.risk === k).length);
      });
      /* the governing body: counts follow the search, "Assigned to" and the risk area, as the ratings do */
      const anyGov = facet("gov", "");
      anyGov.classList.toggle("on", !gov);
      n(anyGov, searched.filter(inArea).length);
      GOVS.forEach(k => {
        const b = facet("gov", k);
        b.classList.toggle("on", gov === k);
        n(b, searched.filter(f => inArea(f) && ofGov(f, k)).length);
      });
      ["", "gaps", "flagged"].forEach(k => facet("status", k).classList.toggle("on", status === k));
      /* a closed heading shows its active filter, e.g. "Risk rating · High" */
      const vals = {
        areas: area ? nameOf(taxonomy, area) + (domain ? " / " + nameOf(domainsAll, domain) : "") : "",
        risk: risk ? (RATINGS.find(r => r[0] === risk) || [0, risk])[1] : "",
        gov: gov ? (gov === "none" ? "Not recorded" : gov) : "",
        status: status ? (status === "gaps" ? "Has an open gap" : "Flagged for review") : ""
      };
      SECS.forEach(k => { const el = secEl(k), v = el && el.querySelector(".mx-rail-val"); if (v) v.textContent = vals[k] ? " · " + vals[k] : ""; });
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
        else if (b.dataset.facet === "gov") set(f => ({ gov: v && f.gov !== v ? v : "" }));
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

    /* the rail's sections: the viewer's choice on load, then a section opens
       when its filter is set. Opening one for a filter is not kept as the
       viewer's choice. */
    const active = { areas: area || domain ? lc(area) + "/" + lc(domain) : "", risk, gov, status };
    const auto = useRef(new Set());
    const shownActive = useRef({});
    useEffect(() => {
      const folds = readFolds();
      const onToggle = e => {
        const el = e.currentTarget, k = el.dataset.sec;
        if (auto.current.has(k)) { auto.current.delete(k); return; }
        saveFold(k, el.open);
      };
      const els = SECS.map(secEl).filter(Boolean);
      els.forEach(el => {
        const k = el.dataset.sec;
        if (typeof folds[k] === "boolean" && !active[k] && el.open !== folds[k]) { auto.current.add(k); el.open = folds[k]; }
        el.addEventListener("toggle", onToggle);
      });
      return () => els.forEach(el => el.removeEventListener("toggle", onToggle));
    }, []); // eslint-disable-line react-hooks/exhaustive-deps
    useEffect(() => {
      SECS.forEach(k => {
        const v = active[k], el = secEl(k);
        if (v && v !== shownActive.current[k] && el && !el.open) { auto.current.add(k); el.open = true; }
        shownActive.current[k] = v;
      });
    }, [active.areas, risk, gov, status]); // eslint-disable-line react-hooks/exhaustive-deps

    /* avatars: photos (the initials and colour are drawn with each row) */
    useEffect(() => (ds ? watchPhotos(rows, adapter) : undefined), [ds, rows, adapter]);

    /* ---- what this script draws: chips, lens groups, administrators' buttons ---- */
    const chipHost = useMemo(() => {
      const s = document.createElement("span");
      s.style.display = "contents";
      $("cm-fn-chips").append(s);
      return s;
    }, []);
    const groupsHost = $("cm-fn-groups"), actions = $("cm-fn-actions"), railAdd = $("cm-fn-railadd");
    /* the data could not be loaded: the message in place of the loading one */
    const loadingHost = loadStatus === "error" ? $("cm-fn-loading") : null;
    useEffect(() => {
      const el = $("cm-fn-loading");
      if (el) el.querySelectorAll(":scope > :not([data-cm-error])").forEach(x => { x.hidden = loadStatus === "error"; });
    }, [loadStatus]);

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
        ${area && nameOf(taxonomy, area) && html`<a className="button button-secondary-outline button-sm mx-print" href=${printUrl("area", area)}><${Icon} n="print" s=${13} />Print this risk area</a>`}
      <//>`, chipHost)}
      ${groupsHost && createPortal(Groups || null, groupsHost)}
      ${loadingHost && createPortal(html`<div data-cm-error>
        <${Icon} n="alert" s=${34} style=${ { color: "var(--high)" } } />
        <h2 style=${ { margin: "var(--s-3) 0 var(--s-1)" } }>The matrix could not be loaded</h2>
        <p>${(loadError && loadError.message) || String(loadError || "")}</p>
        ${retry && html`<button className="button button-primary" style=${ { margin: "var(--s-4) auto 0" } } onClick=${retry}>Try again</button>`}
      </div>`, loadingHost)}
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
