/* Directory: the custom JavaScript of the Power Pages page "Directory"
   (/browse/directory/). Paste into the page's Edit code > JavaScript.

   Liquid in the page copy draws the frame: the heading, Keywords, Unit,
   Role in chain, Sort by, the list and card view buttons, and the words
   for an empty list and the profile. This script adds what comes from the
   data or the viewer, as live (portal/src/ui/Directory.jsx):
   - the people, as a table or as cards (cards at 1080px and narrower),
     with the count and "End of list"
   - the units in the Unit list, and only the roles someone holds in Role
     in chain; Unit and its sort are left out when no one has a unit
   - the profile of the selected person: in the rail on wide screens, in a
     dialog on narrow ones (contact, assigned functions, risk areas, the
     ownership portfolio, Email, and Print functions, which opens that
     person's printable summary: a new feature)
   - for administrators in Admin view: Add person, and Edit, Reassign and
     Remove on the profile
   - the filters in the address (?q=, unit=, role=, sort=, view=, person=),
     so Back from a function opens the page as it was. Live keeps them
     only while the screen is open.

   Power Pages runs this as an inline script and may run Liquid over it,
   so it has no import statements (it loads the shared web files with
   import()) and no Liquid markers. */

(async function () {
  "use strict";
  const { React, html, createPortal, useState, useEffect, useMemo } = await import("/cm-vendor.js");
  const { allRows, functionsFor, roleOn, samePerson, ROLE_EXEC, ROLE_UNIT, ROLE_COMPLIANCE, ROLE_COUNSEL, ROLE_SUPPORT } = await import("/cm-core.js");
  const { Icon, Avatar, Risk, Empty, Modal, ModalHead, Busy, useMedia, useApp, PersonPicker, mountLiquidPage, printUrl } = await import("/cm-ui.js");
  const Fragment = React.Fragment;

  const $ = id => document.getElementById(id);
  const ROLE_ORDER = [[ROLE_EXEC, "exec"], [ROLE_COMPLIANCE, "own"], [ROLE_UNIT, "unit"], [ROLE_COUNSEL, "gc"], [ROLE_SUPPORT, "sup"]];
  const CONTACT = "Directory Contact";
  const EMAIL = /^[^@\s]+@[^@\s]+\.[^@\s]+$/;
  const SORTS = ["az", "za", "unit", "load"];

  /* the words in the page copy (#cm-dir-words), with live's as the fallback */
  const LIVE_WORDS = {
    "empty-title": "No people match", "empty-sub": "Clear the search, or check that the Compliance Directory list is connected.",
    end: "End of list", "rail-empty": "Select a person to see contact details, unit, and their ownership portfolio.",
    contact: "Contact information", portfolio: "Ownership portfolio", "no-functions": "No functions currently assigned.", "not-recorded": "Not recorded"
  };
  const word = k => {
    const el = document.querySelector('#cm-dir-words [data-word="' + k + '"]');
    const t = el ? el.textContent.trim() : "";
    return t || LIVE_WORDS[k];
  };

  /* the first role the person holds, in the canvas app's order */
  function chainRole(p, fns) {
    for (const [role] of ROLE_ORDER) if (fns.some(f => allRows(f).some(r => r.role === role && samePerson(r.person, p)))) return role;
    return CONTACT;
  }
  const TONE = Object.fromEntries([...ROLE_ORDER.map(([r, t]) => [r, t]), [CONTACT, "none"]]);
  const RoleTag = ({ role }) => html`<span className=${"dir-role t-" + TONE[role]}><span className="dot"></span>${role}</span>`;
  /* the functions a person owns in the chain proper (the app's "assigned functions" figure) */
  const chainFns = (p, fns) => fns.filter(f => [...f.chain.exec, ...f.chain.unit, ...f.chain.compliance].some(r => samePerson(r.person, p)));

  /* the filters, from the address */
  function fromUrl() {
    const qs = new URLSearchParams(window.location.search);
    const sort = qs.get("sort"), view = qs.get("view");
    return {
      q: qs.get("q") || "",
      unit: qs.get("unit") || "All",
      role: qs.get("role") || "All",
      sort: SORTS.includes(sort) ? sort : "az",
      view: view === "grid" ? "grid" : "list",
      person: qs.get("person") || null
    };
  }
  /* ... and back into it, leaving out what is as the page opens without it */
  function toUrl(f) {
    const qs = new URLSearchParams();
    if (f.q) qs.set("q", f.q);
    if (f.unit !== "All") qs.set("unit", f.unit);
    if (f.role !== "All") qs.set("role", f.role);
    if (f.sort !== "az") qs.set("sort", f.sort);
    if (f.view !== "list") qs.set("view", f.view);
    if (f.person) qs.set("person", f.person);
    const s = qs.toString();
    return window.location.pathname + (s ? "?" + s : "") + window.location.hash;
  }

  /* set a list Liquid drew to these values, in this order, keeping
     Liquid's wording for each value it has an option for */
  function keepOptions(sel, values) {
    if (!sel.cmAll) sel.cmAll = [...sel.options].map(o => o.cloneNode(true));
    const have = new Map(sel.cmAll.map(o => [o.value, o]));
    const next = values.map(String).map(v => { if (have.has(v)) return have.get(v); const o = document.createElement("option"); o.value = v; o.textContent = v; return o; });
    const cur = [...sel.options].map(o => o.value).join("\n");
    if (cur !== next.map(o => o.value).join("\n")) sel.replaceChildren(...next.map(o => o.cloneNode(true)));
  }

  function EditPerson({ person, onClose }) {
    const { ds, actions, adapter } = useApp();
    const rich = adapter.name !== "sharepoint"; // the SharePoint directory holds name and email only
    const [d, setD] = useState({ name: person.n, email: person.e || "", title: person.t, unit: person.u, phone: person.ph, location: person.l });
    const n = functionsFor(person, ds.fns).length;
    const dup = ds.people.some(x => x.id !== person.id && x.e && x.e.trim().toLowerCase() === d.email.trim().toLowerCase());
    const renamed = d.name.trim() !== person.n.trim();
    const ok = d.name.trim() && EMAIL.test(d.email.trim()) && !dup;
    const save = async () => {
      try { await actions.updatePerson({ id: person.id, ...d, name: d.name.trim(), email: d.email.trim() }); onClose(); } catch (e) { /* the toast says what failed */ }
    };
    const input = (k, label, ph) => html`<div><label className="flab" htmlFor=${"pe-" + k}>${label}</label>
      <input id=${"pe-" + k} className="ti" value=${d[k] || ""} placeholder=${ph} onChange=${e => setD({ ...d, [k]: e.target.value })} /></div>`;
    return html`<${Modal} onClose=${onClose} size="sm" label="Edit directory record">
      <${ModalHead} onClose=${onClose} eyebrow="Manage Directory" title="Edit directory record" sub=${person.n} />
      <div className="mbd">
        <div className="frow">${input("name", "Display name")}${input("email", "Email", "name@syr.edu")}</div>
        ${rich && html`<${Fragment}><div className="frow">${input("title", "Title")}${input("unit", "Unit")}</div>
          <div className="frow">${input("phone", "Phone")}${input("location", "Location")}</div><//>`}
        ${dup ? html`<p className="sub" style=${ { color: "var(--crit)" } }>Another person already uses that email.</p>`
          : renamed && n > 0 ? html`<p className="sub">This person owns ${n} function(s). Renaming is safe now, because ownership is by reference.</p>`
            : html`<p className="sub">Ownership assignments point at this record, so they follow the change.</p>`}
      </div>
      <div className="mft"><${Busy} busyKey="person" className="button button-primary" disabled=${!ok} onClick=${save}><${Icon} n="check" s=${15} />Save changes<//>
        <button className="button button-secondary-outline" onClick=${onClose}>Cancel</button></div>
    <//>`;
  }

  function Reassign({ person, onClose }) {
    const { ds, actions } = useApp();
    const fns = useMemo(() => functionsFor(person, ds.fns).sort((a, b) => a.name.localeCompare(b.name)), [person, ds]);
    const [pick, setPick] = useState(() => fns.map(f => String(f.id)));
    const [to, setTo] = useState(null);
    const rolesOn = f => [[f.chain.exec, ROLE_EXEC], [f.chain.unit, ROLE_UNIT], [f.chain.compliance, ROLE_COMPLIANCE], [f.chain.counsel, ROLE_COUNSEL], [f.chain.support, ROLE_SUPPORT]]
      .filter(([rows]) => rows.some(r => samePerson(r.person, person))).map(([, l]) => l).join(", ");
    const allOn = pick.length === fns.length && fns.length > 0;
    const toggle = id => setPick(p => p.includes(id) ? p.filter(x => x !== id) : [...p, id]);
    const run = async () => { try { await actions.reassign(person, to, pick); onClose(); } catch (e) { /* the toast says what failed */ } };
    return html`<${Modal} onClose=${onClose} label="Reassign ownership">
      <${ModalHead} onClose=${onClose} eyebrow="Manage Directory" title=${"Reassign ownership from " + person.n} sub=${fns.length + " function(s)"} />
      <div className="mbd">
        <div style=${ { display: "flex", alignItems: "center", gap: "var(--s-3)", marginBottom: "var(--s-2)" } }>
          <span className="sub" style=${ { flex: 1 } }>${pick.length} of ${fns.length} selected</span>
          <button className="button button-ghost button-sm" onClick=${() => setPick(allOn ? [] : fns.map(f => String(f.id)))}>${allOn ? "Clear all" : "Select all"}</button>
        </div>
        <div className="rs-list">${fns.map(f => {
          const on = pick.includes(String(f.id));
          return html`<label key=${f.id} className=${"rs-row" + (on ? " on" : "")}>
            <input type="checkbox" checked=${on} onChange=${() => toggle(String(f.id))} />
            <span style=${ { minWidth: 0, flex: 1 } }><span className="fname">${f.name}</span>
              <span className="sub" style=${ { display: "block" } }>${rolesOn(f)} · ${f.topic}</span></span>
          </label>`;
        })}</div>
        <div className="fldg" style=${ { marginTop: "calc(var(--s-1) * 4.5)" } }><div className="lb">Who is taking over<span className="rule"></span></div>
          ${to ? html`<div className="opick-row static" style=${ { border: "1px solid var(--cm-neutral-230)", padding: "calc(var(--s-1) * 2.5)" } }>
            <${Avatar} person=${to} size=${32} /><div style=${ { flex: 1, minWidth: 0 } }><div className="operson-n">${to.n}</div><div className="operson-t">${to.e}</div></div>
            <button className="button button-ghost button-sm" onClick=${() => setTo(null)}>Change</button></div>`
            : html`<${PersonPicker} exclude=${new Set([String(person.id)])} subPicker=${false} actionLabel="Select" onCancel=${onClose} onPick=${p => setTo(p)} />`}
        </div>
        ${to && html`<p className="sub" style=${ { marginTop: "calc(var(--s-1) * 2.5)" } }>Move ${pick.length} function(s) from ${person.n} to ${to.n}. Where ${to.n} already holds a role, it will not be duplicated.</p>`}
      </div>
      <div className="mft"><${Busy} busyKey="person-swap" className="button button-primary" disabled=${!to || !pick.length} onClick=${run}><${Icon} n="swap" s=${15} />Reassign<//>
        <button className="button button-secondary-outline" onClick=${onClose}>Cancel</button></div>
    <//>`;
  }

  function RemovePerson({ person, onClose, onReassign }) {
    const { ds, actions, adapter } = useApp();
    const n = functionsFor(person, ds.fns).length;
    const go = async () => { try { await actions.deletePerson(person); onClose(true); } catch (e) { /* the toast says what failed */ } };
    return html`<${Modal} onClose=${() => onClose(false)} size="sm" label=${"Remove " + person.n}>
      <${ModalHead} onClose=${() => onClose(false)} eyebrow="Manage Directory" title=${"Remove " + person.n + "?"} />
      <div className="mbd">
        ${n > 0
          ? html`<p>Cannot remove ${person.n}. They still own ${n} function(s). Reassign their ownership first.</p>`
          : html`<p>${person.n} owns no functions. Removing them takes them out of the Compliance Directory.</p>`}
        ${n === 0 && adapter.name === "dataverse" && html`<p className="sub" style=${ { marginTop: "calc(var(--s-1) * 2.5)" } }>The directory record is deactivated rather than deleted, so closed gaps and cleared flags still show who acted on them.</p>`}
      </div>
      <div className="mft">${n > 0
        ? html`<button className="button button-primary" onClick=${onReassign}><${Icon} n="swap" s=${15} />Reassign ownership</button>`
        : html`<${Busy} busyKey="person-del" className="button button-danger" onClick=${go}><${Icon} n="trash" s=${15} />Remove<//>`}
        <button className="button button-secondary-outline" onClick=${() => onClose(false)}>Cancel</button></div>
    <//>`;
  }

  function AddPerson({ onClose }) {
    const { ds } = useApp();
    return html`<${Modal} onClose=${onClose} size="sm" label="Add a person">
      <${ModalHead} onClose=${onClose} eyebrow="Manage Directory" title="Add a person" sub="Creates a Compliance Directory record" />
      <div className="mbd">
        <${PersonPicker} exclude=${new Set()} subPicker=${false} actionLabel="Already listed" onCancel=${onClose} onPick=${() => onClose()} />
        <p className="sub" style=${ { marginTop: "calc(var(--s-1) * 2.5)" } }>${ds.people.length} people are in the directory.</p>
      </div>
    <//>`;
  }

  /* the profile: contact, work, and the ownership portfolio */
  function Profile({ p, onDialog }) {
    const { ds, adminUi, openFn } = useApp();
    const owned = useMemo(() => functionsFor(p, ds.fns).sort((a, b) => a.name.localeCompare(b.name)), [p, ds]);
    const areas = new Set(owned.map(f => String(f.topicId))).size;
    /* only Executive Team members (the Executive Team page's people) carry a
       tag under their title; everyone else shows name and title alone */
    const onExecTeam = ds.executives.some(x => samePerson(x, p));
    return html`<${Fragment}>
      <div className="dir-rail-hd">
        <${Avatar} person=${p} size=${92} />
        <div><h2>${p.n}</h2>${p.t && html`<div className="ti">${p.t}</div>`}
          ${onExecTeam && html`<span className="dir-role t-exec dir-exec"><span className="dot"></span>Executive Team</span>`}</div>
      </div>
      <div className="dir-stats">
        <div className="stat"><div className="n">${chainFns(p, ds.fns).length}</div><div className="l">Assigned functions</div></div>
        <div className="stat"><div className="n">${areas}</div><div className="l">Risk areas</div></div>
      </div>
      <div className="dir-sect"><h3>${word("contact")}</h3><dl className="dir-kv">
        <dt>Email</dt><dd>${p.e ? html`<a href=${"mailto:" + p.e}>${p.e}</a>` : html`<span className="sub">${word("not-recorded")}</span>`}</dd>
        ${p.ph && html`<${Fragment}><dt>Phone</dt><dd>${p.ph}</dd><//>`}
        ${p.l && html`<${Fragment}><dt>Location</dt><dd>${p.l}</dd><//>`}
        ${p.u && html`<${Fragment}><dt>Unit</dt><dd>${p.u}</dd><//>`}
      </dl></div>
      <div className="dir-sect"><h3>${word("portfolio")}</h3>
        ${owned.length ? html`<div className="dir-portlist">${owned.map(f =>
          html`<button key=${f.id} className="dir-port" onClick=${() => openFn(f)}>
            <div><div className="fname">${f.name}</div>
              <div className="sub">${f.topic} · ${roleOn(f, p)}</div></div>
            <${Risk} r=${f.displayRisk} /></button>`)}</div>`
          : html`<p className="sub">${word("no-functions")}</p>`}
      </div>
      <div className="dir-rail-ft" style=${ { display: "flex", gap: "var(--s-2)", flexWrap: "wrap" } }>
        ${p.e && html`<a className="button button-primary" href=${"mailto:" + p.e}><${Icon} n="mail" s=${15} />Email ${p.n.split(" ")[0]}</a>`}
        <a className="button button-secondary-outline button-sm" href=${printUrl("person", p.id)}><${Icon} n="print" s=${13} />Print functions</a>
        ${adminUi && html`<${Fragment}>
          <button className="button button-secondary-outline button-sm" onClick=${() => onDialog("edit")}><${Icon} n="edit" s=${13} />Edit</button>
          <button className="button button-secondary-outline button-sm" disabled=${!owned.length} onClick=${() => onDialog("reassign")}><${Icon} n="swap" s=${13} />Reassign</button>
          <button className="button button-ghost button-sm" onClick=${() => onDialog("remove")}><${Icon} n="trash" s=${13} />Remove</button>
        <//>`}
      </div>
    <//>`;
  }

  function DirectoryLive() {
    const { ds, adminUi } = useApp();
    const start = useMemo(fromUrl, []);
    const [kw, setKw] = useState(start.q);
    const [unit, setUnit] = useState(start.unit);
    const [role, setRole] = useState(start.role);
    const [sort, setSort] = useState(start.sort);
    const [view, setView] = useState(start.view);
    const [selId, setSelId] = useState(start.person);
    const [dialog, setDialog] = useState(null); // add | edit | reassign | remove
    const narrow = useMedia("(max-width:1080px)");
    const people = ds ? ds.people : [], fns = ds ? ds.fns : [];

    const portfolio = useMemo(() => new Map(people.map(p => [String(p.id), functionsFor(p, fns).length])), [people, fns]);
    const roleOf = useMemo(() => new Map(people.map(p => [String(p.id), chainRole(p, fns)])), [people, fns]);
    const dirRole = p => roleOf.get(String(p.id)) || CONTACT;
    const count = p => portfolio.get(String(p.id)) || 0;
    const units = useMemo(() => ["All", ...[...new Set(people.map(p => p.u).filter(Boolean))].sort()], [people]);
    const hasUnits = units.length > 1;
    const roles = ["All", ...ROLE_ORDER.map(([r]) => r).filter(r => people.some(p => dirRole(p) === r)), CONTACT];
    const byName = (a, b) => a.n.localeCompare(b.n);

    const rows = useMemo(() => {
      const k = kw.trim().toLowerCase();
      const r = people.filter(p => (!k || [p.n, p.t, p.u, p.e].join(" ").toLowerCase().includes(k))
        && (unit === "All" || p.u === unit) && (role === "All" || dirRole(p) === role));
      const cmp = {
        az: byName,
        za: (a, b) => byName(b, a),
        unit: (a, b) => (a.u || "").localeCompare(b.u || "") || byName(a, b),
        load: (a, b) => count(b) - count(a) || byName(a, b)
      }[sort];
      return r.sort(cmp);
    }, [people, kw, unit, role, sort, portfolio, roleOf]); // eslint-disable-line react-hooks/exhaustive-deps

    const active = (selId && people.find(p => String(p.id) === selId)) || (narrow ? null : rows[0] || null);
    const isOn = p => active && String(active.id) === String(p.id);
    const pick = p => setSelId(String(p.id));

    /* the controls Liquid drew */
    useEffect(() => {
      const qIn = $("cm-dir-q"), un = $("cm-dir-unit"), ro = $("cm-dir-role"), so = $("cm-dir-sort");
      const onQ = e => setKw(e.target.value);
      const onUnit = e => setUnit(e.target.value);
      const onRole = e => setRole(e.target.value);
      const onSort = e => setSort(e.target.value);
      const vt = document.querySelector(".dir-vt");
      const onView = e => { const b = e.target.closest("[data-view]"); if (b) setView(b.dataset.view); };
      qIn.addEventListener("input", onQ); un.addEventListener("change", onUnit); ro.addEventListener("change", onRole); so.addEventListener("change", onSort);
      vt.addEventListener("click", onView);
      return () => {
        qIn.removeEventListener("input", onQ); un.removeEventListener("change", onUnit); ro.removeEventListener("change", onRole); so.removeEventListener("change", onSort);
        vt.removeEventListener("click", onView);
      };
    }, []);
    useEffect(() => {
      if ($("cm-dir-q").value !== kw) $("cm-dir-q").value = kw;
      document.querySelectorAll(".dir-vt [data-view]").forEach(b => {
        const on = b.dataset.view === view;
        b.className = on ? "on" : "";
        b.setAttribute("aria-pressed", String(on));
      });
      if (ds) {
        keepOptions($("cm-dir-unit"), units);
        keepOptions($("cm-dir-role"), roles);
        keepOptions($("cm-dir-sort"), SORTS.filter(s => s !== "unit" || hasUnits));
        $("cm-dir-unit-box").hidden = !hasUnits;
        $("cm-dir-count").textContent = rows.length + " " + (rows.length === 1 ? "person" : "people");
        $("cm-dir-add").hidden = !adminUi;
        $("cm-dir-rail").hidden = narrow;
        document.querySelectorAll("#cm-dir-list > [data-cm-liquid]").forEach(n => n.remove());
      }
      $("cm-dir-unit").value = unit;
      $("cm-dir-role").value = role;
      $("cm-dir-sort").value = sort;
      const url = toUrl({ q: kw, unit, role, sort, view, person: selId });
      if (url !== window.location.pathname + window.location.search + window.location.hash) window.history.replaceState(window.history.state, "", url);
    });

    if (!ds) return null;
    const list = html`<${Fragment}>
      ${view === "list" && !narrow ? html`<table className="dir-table"><thead><tr>
        <th>Name</th><th>${hasUnits ? "Unit" : "Email"}</th><th>Phone</th><th className="dir-cnt">Functions</th></tr></thead>
        <tbody>${rows.map(p =>
          html`<tr key=${p.id} className=${isOn(p) ? "on" : ""} onClick=${() => pick(p)} tabIndex=${0} onKeyDown=${e => { if (e.key === "Enter") pick(p); } }>
            <td><div className="dir-who"><${Avatar} person=${p} size=${40} />
              <div><div className="nm">${p.n}</div><div className="ti">${p.t || (hasUnits ? p.e : "")}</div></div></div></td>
            <td className="dir-cell">${hasUnits ? p.u : p.e}</td>
            <td className="dir-cell dir-num">${p.ph}</td>
            <td className="dir-cnt">${count(p)}</td></tr>`)}
        </tbody></table>`
        : html`<div className="dir-cards">${rows.map(p =>
          html`<button key=${p.id} className=${"dir-card" + (isOn(p) ? " on" : "")} onClick=${() => pick(p)}>
            <${Avatar} person=${p} size=${56} />
            <div className="nm">${p.n}</div><div className="ti">${p.t || p.e}</div>
            <${RoleTag} role=${dirRole(p)} />
            <div className="sub">${count(p)} function${count(p) === 1 ? "" : "s"}</div></button>`)}
        </div>`}
      ${!rows.length && html`<${Empty} title=${word("empty-title")} sub=${word("empty-sub")} />`}
      ${!!rows.length && html`<div className="dir-end">${word("end")} · ${rows.length} ${rows.length === 1 ? "person" : "people"}</div>`}
    <//>`;
    return html`<${Fragment}>
      ${adminUi && createPortal(html`<button className="button button-secondary-outline button-sm" onClick=${() => setDialog("add")}><${Icon} n="plus" s=${14} />Add person</button>`, $("cm-dir-add"))}
      ${createPortal(list, $("cm-dir-list"))}
      ${!narrow && createPortal(active
        ? html`<${Profile} p=${active} onDialog=${setDialog} />`
        : html`<div className="dir-rail-empty"><p>${word("rail-empty")}</p></div>`, $("cm-dir-rail"))}
      ${narrow && active && !dialog && html`<${Modal} onClose=${() => setSelId(null)} label=${active.n}>
        <div className="mhd"><div><div className="eyebrow" style=${ { color: "var(--su-orange-light)" } }>Compliance Directory</div></div>
          <button className="cl" onClick=${() => setSelId(null)} aria-label="Close">✕</button></div>
        <div className="mbd dir-rail dir-rail-m"><${Profile} p=${active} onDialog=${setDialog} /></div>
      <//>`}
      ${dialog === "add" && html`<${AddPerson} onClose=${() => setDialog(null)} />`}
      ${dialog === "edit" && active && html`<${EditPerson} person=${active} onClose=${() => setDialog(null)} />`}
      ${dialog === "reassign" && active && html`<${Reassign} person=${active} onClose=${() => setDialog(null)} />`}
      ${dialog === "remove" && active && html`<${RemovePerson} person=${active} onReassign=${() => setDialog("reassign")} onClose=${gone => { setDialog(null); if (gone) setSelId(null); } } />`}
    <//>`;
  }

  mountLiquidPage({ screen: "Directory", Live: DirectoryLive, parentUrl: "/browse/functions/" });
})();
