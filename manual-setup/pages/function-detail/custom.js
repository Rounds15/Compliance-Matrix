/* Function Detail: the custom JavaScript of the Power Pages page "Function
   Detail" (/function/?id=<function ID>, /function/?new=1). Paste into the
   page's Edit code > JavaScript.

   Liquid in the page copy reads the one record and draws its header and
   text. This script fills the rest from the data the shell loads, with
   the markup and wording in the page copy (its <template> elements and
   hidden parts):
   - what comes from other tables: Previous and Next record, the open gap
     and flag badges, the flag note, the additional links, the
     accountability structure, the gap history, the rail's open gaps and
     under review, General Counsel, Support and the related functions
   - what depends on the viewer, as live: the risk rating (Admin view, or the
     function's own people; View as follows it), the administrators'
     controls (Edit, Delete, Manage people, Manage Support, Clear flag, Add
     deadline)
   - what depends on dates: the deadlines (the viewer's own, or every one in
     Admin view), their dates, due pills and roll-forward, Next deadline,
     and the dates on the flag, the gaps and Last reviewed
   - what you click: Take action (Flag for review, Log a gap, See all
     deadlines, Add to my calendar, Mark complete for this cycle, and Print
     summary, which opens the printable summary: a new feature), Complete?
     and Reverse, Previous and Next record, the breadcrumb, a person's name
     (their Directory entry) and the related functions
   - Edit this record, and the whole New function form (?new=1)
   Until the data arrives the page copy's loading message shows; if it
   cannot be loaded, the message says so with Try again.
   After a change is saved the page loads again, so Liquid draws the record
   as saved. On the preview site the read-only table permissions refuse
   each change, and the page says so.

   Power Pages runs this as an inline script and may run Liquid over it,
   so it has no import statements (it loads the shared web files with
   import()) and no Liquid markers. */

(async function () {
  "use strict";
  const { React, html, createPortal, useState, useEffect, useMemo } = await import("/cm-vendor.js");
  const { functionsFor, allRows, fmtDate, fiscalQ, riskRank, RISK_CHOICES, STATUTE_TYPES, RESOURCE_TYPES, linkProblem, linksKey } = await import("/cm-core.js");
  const { Icon, Risk, Field, Busy, Modal, ModalHead, DuePill, dueState, initials, NoAccess, useApp, useVisibleDeadlines,
    CompletionDialog, CompleteButton, DeadlineEditor, ownersOf, ownerRows, ownerKey, OwnersEditor, OwnershipChain, CounselCard, SupportCard,
    LinksEditor, editableLinks, useAddToCalendar, mountLiquidPage, printUrl } = await import("/cm-ui.js");

  /* su_governingbody's options */
  const GOVERNING_BODIES = ["Federal", "State", "Other"];
  /* the avatar colours, as cm-ui.js picks them */
  const AV_BG = ["var(--su-blue)", "var(--su-blue-medium)", "var(--su-blue-light)", "var(--su-orange-dark)", "var(--su-gray-dark)", "var(--cm-violet-50)", "var(--cm-teal-50)", "var(--cm-rust-50)"];
  const $ = id => document.getElementById(id);
  const lc = v => String(v == null ? "" : v).toLowerCase();
  const byName = (a, b) => a.name.localeCompare(b.name);
  const root = $("cm-root");
  const FN_ID = lc(root && root.dataset.id);
  const IS_NEW = !!root && root.dataset.new === "1";

  /* after a save, let React draw its toast before the page loads again, so
     the shell carries the toast over to the new page */
  const toastDrawn = () => new Promise(r => setTimeout(r, 60));

  const draftOf = f => f ? { ...f } : {
    id: null, code: "", name: "", topicId: null, topic: "", areaId: null, area: "", statute: "", citation: "",
    statuteUrl: "", governingBody: "", description: "", reporting: "", deadline: "", resourceLabel: "", resourceUrl: "", risk: "Unrated"
  };

  /* ---- the edit form: every field of the record, the ownership chain and
     General Counsel, saved together (as live, from portal/src/ui/FunctionDetail.jsx) ---- */
  function EditForm({ f, d, set, own, setOwn, links, setLinks, tried }) {
    const { ds, adapter } = useApp();
    const areas = [...ds.topics].sort(byName);
    const domains = ds.domains.filter(x => String(x.topicId) === String(d.topicId));
    const text = (k, label, ph) => html`<div><label className="flab" htmlFor=${"fd-" + k}>${label}</label>
      <input id=${"fd-" + k} className="ti" value=${d[k] || ""} onChange=${e => set({ [k]: e.target.value })} placeholder=${ph} /></div>`;
    return html`<${React.Fragment}>
      <${Field} label="Identification">
        <div className="frow">
          ${text("name", "Function name", "Compliance function")}
          <div style=${ { flex: "0 0 200px" } }><label className="flab" htmlFor="fd-risk">Risk rating</label>
            <select id="fd-risk" className="ti" value=${d.risk === "Unrated" ? "" : d.risk} onChange=${e => set({ risk: e.target.value || "Unrated" })}>
              ${RISK_CHOICES.map(([v, l]) => html`<option key=${v} value=${v}>${l}</option>`)}
              ${d.risk && d.risk !== "Unrated" && !RISK_CHOICES.some(([v]) => v === d.risk) && html`<option value=${d.risk}>${d.risk} (legacy)</option>`}
            </select>
            ${f && f.assessedRisk && html`<p className="sub" style=${ { marginTop: "calc(var(--s-1) * 1.5)" } }>Shown as ${f.assessedRisk}, from the latest accepted assessment. This rating applies when there is none.</p>`}</div>
        </div>
        <div className="frow">
          <div><label className="flab" htmlFor="fd-topic">Risk area</label>
            <select id="fd-topic" className="ti" value=${d.topicId ?? ""} onChange=${e => { const t = areas.find(x => String(x.id) === e.target.value); set({ topicId: t ? t.id : null, topic: t ? t.name : "", areaId: null, area: "" }); } }>
              <option value="">Select a risk area</option>
              ${areas.map(t => html`<option key=${t.id} value=${t.id}>${t.name}</option>`)}</select></div>
          <div><label className="flab" htmlFor="fd-area">Compliance domain</label>
            <select id="fd-area" className="ti" value=${d.areaId ?? ""} disabled=${d.topicId == null} onChange=${e => { const x = domains.find(y => String(y.id) === e.target.value); set({ areaId: x ? x.id : null, area: x ? x.name : "" }); } }>
              <option value="">${d.topicId != null ? (domains.length ? "Select a domain" : "No domains in this risk area") : "Select a risk area first"}</option>
              ${domains.map(x => html`<option key=${x.id} value=${x.id}>${x.name}</option>`)}</select></div>
        </div>
      <//>
      <${OwnersEditor} value=${own} onChange=${setOwn} fallback=${f && !f.chain.counsel.length ? f.counsel : null} />
      <${Field} label="Governing statute">
        ${adapter.governingBody && html`<div style=${ { maxWidth: 260 } }><label className="flab" htmlFor="fd-governingbody">Governing body</label>
          <select id="fd-governingbody" className="ti" value=${d.governingBody || ""} onChange=${e => set({ governingBody: e.target.value })}>
            <option value="">Not recorded</option>
            ${GOVERNING_BODIES.map(g => html`<option key=${g} value=${g}>${g}</option>`)}
          </select></div>`}
        <div className="frow">${text("statute", "Statute", "Statute")}${text("citation", "Statute citation", "Citation")}</div>
        ${text("statuteUrl", "Statute URL", "https://")}
        ${links && html`<${LinksEditor} all=${links} onChange=${setLinks} types=${STATUTE_TYPES} tried=${tried} idPrefix="lk-statute" />`}
      <//>
      <${Field} label="What the obligation is"><textarea id="fd-description" className="ti" aria-label="Description" value=${d.description || ""} onChange=${e => set({ description: e.target.value })} placeholder="Description" /><//>
      <${Field} label="Reporting requirement"><textarea id="fd-reporting" className="ti" aria-label="Reporting requirement" value=${d.reporting || ""} onChange=${e => set({ reporting: e.target.value })} placeholder="Reporting requirement" /><//>
      <${Field} label="Deadline and cadence"><textarea id="fd-deadline" className="ti" aria-label="Deadline" value=${d.deadline || ""} onChange=${e => set({ deadline: e.target.value })} placeholder="Deadline" /><//>
      <${Field} label="Syracuse University resource">
        <div className="frow">${text("resourceLabel", "SU resource label", "Resource label")}${text("resourceUrl", "SU resource URL", "https://")}</div>
        ${links && html`<${LinksEditor} all=${links} onChange=${setLinks} types=${RESOURCE_TYPES} tried=${tried} idPrefix="lk-resource" />`}
      <//>
    <//>`;
  }

  /* the record's edit state and its save, shared by Edit and New function */
  function useEditor(f, isNew) {
    const { adapter, actions, flash, openFn } = useApp();
    const [mode, setMode] = useState(isNew ? "edit" : "read");
    const [d, setD] = useState(() => draftOf(f));
    const [own, setOwn] = useState(() => ownersOf(f));
    const canLinks = typeof adapter.setLinks === "function";
    const [lk, setLk] = useState(() => editableLinks(f ? f.links : []));
    const [tried, setTried] = useState(false);
    const set = patch => setD(x => ({ ...x, ...patch }));
    const reset = () => { setD(draftOf(f)); setOwn(ownersOf(f)); setLk(editableLinks(f ? f.links : [])); setTried(false); };
    const save = async () => {
      if (!d.name.trim() || d.topicId == null || d.areaId == null) { flash("Function name, risk area, and domain are all required.", "error"); return; }
      if (canLinks && lk.some(l => linkProblem(l))) { setTried(true); flash("Each link needs a label and an address that starts with https://.", "error"); return; }
      try {
        const changed = isNew ? own.owners.length > 0 || !!own.gc : ownerKey(own) !== ownerKey(ownersOf(f));
        /* statute links first, then resource links, numbered in that order */
        const bySection = list => [...list.filter(l => STATUTE_TYPES.includes(l.type)), ...list.filter(l => !STATUTE_TYPES.includes(l.type))];
        const ordered = bySection(lk);
        const linksChanged = canLinks && linksKey(ordered) !== linksKey(bySection(f ? f.links : []));
        const r = await actions.saveFunction({ ...d, name: d.name.trim() }, !!isNew, changed ? ownerRows(own) : null, linksChanged ? ordered : null);
        /* the page loads again, so Liquid draws the record as saved */
        await toastDrawn();
        openFn({ id: isNew ? r.id : f.id });
      } catch (e) { /* the toast says what failed */ }
    };
    const editor = html`<${EditForm} f=${f} d=${d} set=${set} own=${own} setOwn=${setOwn} links=${canLinks ? lk : null} setLinks=${setLk} tried=${tried} />`;
    return { mode, setMode, d, reset, save, editor };
  }

  /* ---- New function (?new=1): administrators only, as live ---- */
  function NewFunction() {
    const { ds, adminUi } = useApp();
    const host = $("cm-fd-new");
    if (!ds || !host) return null;
    if (!adminUi) return createPortal(html`<${NoAccess} />`, host);
    return createPortal(html`<${NewForm} />`, host);
  }
  function NewForm() {
    const { adapter, go } = useApp();
    const ed = useEditor(null, true);
    const { d } = ed;
    useEffect(() => { window.scrollTo(0, 0); }, []);
    return html`<div className="fd">
      <div className="fd-crumb">
        <div className="wrap fd-crumb-in">
          <button className="crumb-back" onClick=${() => go("Functions")}><${Icon} n="arrow-right" s=${14} style=${ { transform: "rotate(180deg)" } } />All functions</button>
          <span className="crumb-sep">/</span>
          <span className="crumb-here">New function</span>
        </div>
      </div>
      <div className="fd-head">
        <div className="wrap">
          <div className="eyebrow" style=${ { color: "var(--su-orange-light)" } }>Administrator · New record</div>
          <h1>${d.name || "New compliance function"}</h1>
          <div className="fd-tags">
            <${Risk} r=${d.risk} />
            ${adapter.governingBody && d.governingBody && html`<span className="fd-chip fd-gov">${d.governingBody}</span>`}
            ${d.statute && html`<span className="fd-chip">${d.statute}</span>`}
          </div>
          <div className="fd-actions">
            <${Busy} busyKey="fn" className="button button-primary" onClick=${ed.save}><${Icon} n="check" s=${15} />Create function<//>
            <button className="button button-secondary-outline fd-onnavy" onClick=${() => go("Functions")}>Cancel</button>
          </div>
        </div>
      </div>
      <div className="fd-rule"></div>
      <div className="wrap fd-body">
        <main className="fd-main">
          <div className="note" style=${ { marginBottom: "var(--s-4)" } }><b>New function.</b> Fill in the record and its ownership chain, then create it.</div>
          ${ed.editor}
        </main>
      </div>
    </div>`;
  }

  /* ---- the record ---- */

  /* initials and colour as cm-ui.js draws them, then the person's photo */
  function paintAvatar(av) {
    const name = av.title;
    if (!name || av.classList.contains("photo")) return;
    av.textContent = initials(name);
    av.style.background = AV_BG[(name.charCodeAt(0) + name.length) % AV_BG.length];
  }
  function watchPhotos(adapter) {
    const avs = [...document.querySelectorAll(".fd [data-cm-av]")];
    avs.forEach(paintAvatar);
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
        img.onerror = () => { img.remove(); av.classList.remove("photo"); paintAvatar(av); };
        av.textContent = ""; av.append(img); av.classList.add("photo"); av.style.background = "var(--cm-neutral-230)";
      });
    }), { rootMargin: "200px" });
    avs.forEach(av => { if (av.dataset.person) io.observe(av); });
    return () => io.disconnect();
  }

  /* the buttons Liquid drew: the breadcrumb, Browse functions, Previous and
     Next record, a person's name, the related functions */
  function useClicks() {
    const { go, openFn } = useApp();
    useEffect(() => {
      const onClick = e => {
        const b = e.target.closest("[data-cm-go], [data-step], [data-cm-person], [data-cm-fn]");
        if (!b || b.disabled || !root.contains(b)) return;
        if (b.dataset.cmGo != null) {
          const area = new URL(b.dataset.cmGo, window.location.origin).searchParams.get("area");
          go("Functions", area != null ? { filter: { area } } : {});
        } else if (b.dataset.step) { if (b.dataset.id) openFn({ id: b.dataset.id }); }
        else if (b.dataset.cmPerson) go("Directory", { person: b.dataset.cmPerson });
        else if (b.dataset.cmFn) openFn({ id: b.dataset.cmFn });
      };
      root.addEventListener("click", onClick);
      return () => root.removeEventListener("click", onClick);
    }, [go, openFn]);
  }

  function Record() {
    const { ds, status: loadStatus, error: loadError, retry } = useApp();
    const f = ds ? ds.fnById.get(String(FN_ID)) || ds.fns.find(x => lc(x.id) === FN_ID) || null : null;
    /* the page copy's loading message: gone once the data is in; the error in its place if it cannot load */
    const host = $("cm-fd-loading");
    useEffect(() => {
      if (!host) return;
      host.hidden = !!ds;
      host.querySelectorAll(":scope > :not([data-cm-error])").forEach(x => { x.hidden = loadStatus === "error"; });
    }, [ds, loadStatus]);
    return html`<${React.Fragment}>
      ${host && !ds && loadStatus === "error" && createPortal(html`<div data-cm-error>
        <${Icon} n="alert" s=${34} style=${ { color: "var(--high)" } } />
        <h2 style=${ { margin: "var(--s-3) 0 var(--s-1)" } }>The matrix could not be loaded</h2>
        <p>${(loadError && loadError.message) || String(loadError || "")}</p>
        ${retry && html`<button className="button button-primary" style=${ { margin: "var(--s-4) auto 0" } } onClick=${retry}>Try again</button>`}
      </div>`, host)}
      ${f && html`<${Loaded} key=${String(f.id)} f=${f} />`}
    <//>`;
  }

  /* ---- the parts drawn from the data, with the page copy's markup and wording ---- */
  const tpl = id => $(id).content.firstElementChild.cloneNode(true);
  const slot = (el, k) => el.querySelector('[data-f="' + k + '"]');
  /* "1 person", "2 people": the words from data-one and data-many */
  const counted = (el, n) => { el.textContent = n + " " + (n === 1 ? el.dataset.one : el.dataset.many); };
  /* data-text with {n}, {role} and the like filled in */
  const filled = (text, vars) => String(text || "").replace(/\{(\w+)\}/g, (m, k) => (k in vars ? vars[k] : m));
  const isWeb = u => /^https?:\/\//i.test(u || "");
  const telOf = ph => "tel:" + String(ph).replace(/[ ().\/-]/g, "");
  /* an open gap's edge follows its severity; a closed one is green */
  const GAP_EDGE = { Critical: "var(--crit)", High: "var(--high)", Moderate: "var(--cm-risk-moderate)", Medium: "var(--cm-risk-moderate)", Low: "var(--cm-risk-low)", Unrated: "var(--cm-neutral-270)" };
  const textOrRemove = (el, v) => { if (v) el.textContent = v; else el.remove(); };
  const contact = (el, p) => {
    const e = slot(el, "e"), ph = slot(el, "ph");
    if (p.e) { e.href = "mailto:" + p.e; e.textContent = p.e; } else e.remove();
    if (p.ph) { ph.href = telOf(p.ph); ph.textContent = p.ph; } else ph.remove();
  };
  function personEl(r, role, small) {
    const p = r.person, el = tpl("cm-fd-t-person");
    const av = el.querySelector("[data-cm-av]");
    av.title = p.n; av.dataset.person = p.id == null ? "" : p.id;
    if (small) av.style.cssText = "width:30px;height:30px;font-size:var(--text-xs)";
    const b = slot(el, "name");
    b.textContent = p.n; b.dataset.cmPerson = p.id == null ? "" : p.id; b.title = filled(b.dataset.title, { name: p.n });
    const ro = slot(el, "role");
    ro.textContent = filled(ro.dataset.text, { role, sub: r.sub || "Primary" });
    textOrRemove(slot(el, "t"), p.t); textOrRemove(slot(el, "u"), p.u); textOrRemove(slot(el, "l"), p.l);
    contact(el, p);
    return el;
  }
  function linkEl(l) {
    const el = tpl("cm-fd-t-link"), a = slot(el, "link"), t = slot(el, "text");
    if (isWeb(l.url)) { a.href = l.url; slot(el, "label").textContent = l.label; t.remove(); }
    else { t.textContent = l.label; a.remove(); }
    slot(el, "type").textContent = l.type;
    return el;
  }
  function gapEl(g) {
    const el = tpl("cm-fd-t-gap");
    el.style.borderLeftColor = g.open ? GAP_EDGE[g.severity] || "var(--high)" : "var(--cm-risk-low)";
    const pill = slot(el, "status");
    pill.textContent = g.status; pill.classList.add(g.open ? "late" : "ok");
    const parts = [g.opened && "Opened " + fmtDate(g.opened), g.closed && "closed " + fmtDate(g.closed)].filter(Boolean);
    const dates = slot(el, "dates");
    dates.textContent = parts.join(" · "); dates.hidden = !parts.length;
    slot(el, "title").textContent = g.title;
    textOrRemove(slot(el, "note"), g.open ? g.note : g.closeNote || g.note);
    return el;
  }
  function riskEl(el, r) {
    el.className = "risk " + (r || "Unrated");
    el.textContent = !r || r === "Unrated" ? el.dataset.unrated : r;
  }
  /* fill the page copy's parts from the data: run when the data changes */
  function drawFromData(f, flag, gs, related, inTopic) {
    const open = gs.filter(g => g.open).length;
    counted($("cm-fd-gapbadge"), open);
    const og = $("cm-fd-opengaps");
    og.querySelector(".gapbadge").textContent = String(open);
    /* the flag note */
    const note = $("cm-fd-flagnote");
    if (flag) { slot(note, "by").textContent = flag.by; slot(note, "reason").textContent = flag.reason; }
    /* additional links */
    const fill = (host, list) => { host.querySelector("ul").replaceChildren(...list.map(linkEl)); };
    fill($("cm-fd-statlinks"), f.links.filter(l => STATUTE_TYPES.includes(l.type)));
    fill($("cm-fd-reslinks"), f.links.filter(l => RESOURCE_TYPES.includes(l.type)));
    /* the accountability structure */
    document.querySelectorAll("#cm-fd-chain [data-tier]").forEach(sec => {
      const rows = f.chain[sec.dataset.tier] || [];
      const role = sec.querySelector(".orole-t").textContent;
      counted(slot(sec, "count"), rows.length);
      const box = sec.querySelector(".tier-people");
      box.querySelectorAll(".operson").forEach(x => x.remove());
      slot(sec, "empty").hidden = rows.length > 0;
      rows.forEach(r => box.append(personEl(r, role, false)));
    });
    /* Support */
    const sup = $("cm-fd-support");
    counted(slot(sup, "count"), f.chain.support.length);
    sup.querySelector(".sup-people").replaceChildren(...f.chain.support.map(r => personEl(r, sup.dataset.role, true)));
    /* General Counsel */
    const gc = $("cm-fd-gc"), c = f.counsel;
    gc.querySelectorAll("[data-gc]").forEach(x => { x.hidden = x.dataset.gc === "has" ? !c : !!c; });
    if (c) {
      const person = gc.querySelector("[data-cm-av]").parentElement;
      const av = gc.querySelector("[data-cm-av]");
      av.title = c.n; av.dataset.person = c.id == null ? "" : c.id; av.classList.remove("photo"); av.style.background = "";
      slot(person, "n").textContent = c.n;
      ["t", "u", "l"].forEach(k => { const el = slot(person, k); el.textContent = c[k] || ""; el.hidden = !c[k]; });
      const e = slot(person, "e"), ph = slot(person, "ph");
      e.textContent = c.e || ""; e.hidden = !c.e; if (c.e) e.href = "mailto:" + c.e; else e.removeAttribute("href");
      ph.textContent = c.ph || ""; ph.hidden = !c.ph; if (c.ph) ph.href = telOf(c.ph); else ph.removeAttribute("href");
      const esc = slot(gc, "esc");
      esc.hidden = !c.e;
      if (c.e) esc.href = "mailto:" + c.e + "?subject=" + encodeURIComponent(esc.dataset.subject + f.name);
    }
    /* the gap history */
    const gh = $("cm-fd-gaps");
    slot(gh, "title").textContent = filled(slot(gh, "title").dataset.text, { n: gs.length });
    slot(gh, "list").replaceChildren(...gs.map(gapEl));
    /* related: up to four others in the risk area, then All n in it */
    const rel = $("cm-fd-related"), all = rel.querySelector(".rail-rel.all");
    rel.querySelectorAll(".rail-rel:not(.all)").forEach(x => x.remove());
    related.forEach(x => {
      const b = tpl("cm-fd-t-rel");
      b.dataset.cmFn = x.id; slot(b, "name").textContent = x.name; riskEl(slot(b, "risk"), x.displayRisk);
      rel.insertBefore(b, all);
    });
    const allText = slot(all, "all");
    allText.textContent = filled(allText.dataset.text, { n: inTopic });
  }

  function Loaded({ f }) {
    const { ds, adapter, actions, adminUi, fullAccess, actingPerson, go, openFn, today, ensureText } = useApp();
    const visible = useVisibleDeadlines();
    const ed = useEditor(f, false);
    const editing = ed.mode === "edit";
    const [panel, setPanel] = useState(null); // "flag" | "gap" | null
    const [flagText, setFlagText] = useState("");
    const [gapForm, setGapForm] = useState({ title: "", note: "" });
    const [confirmDel, setConfirmDel] = useState(false);
    const [completing, setCompleting] = useState(null);
    const canEditDl = adminUi && typeof adapter.saveDeadline === "function";
    const [editingDl, setEditingDl] = useState(null); // a deadline, "new", or null

    const sorted = useMemo(() => [...ds.fns].sort(byName), [ds]);
    const idx = sorted.indexOf(f);
    const owns = functionsFor(actingPerson, ds.fns).includes(f);
    const showRisk = fullAccess || owns;
    const same = x => String(x.functionId) === String(f.id);
    const flag = ds.flags.find(same);
    const gs = ds.gaps.filter(same).sort((a, b) => (b.opened || 0) - (a.opened || 0));
    const dls = (fullAccess ? ds.allDeadlines : visible).filter(same).filter(x => x.due).sort((a, b) => a.due - b.due);
    const nextDue = dls.find(x => x.status !== "Completed");
    const related = ds.fns.filter(x => x !== f && String(x.topicId) === String(f.topicId))
      .sort((a, b) => riskRank(a.displayRisk) - riskRank(b.displayRisk) || a.name.localeCompare(b.name)).slice(0, 4);
    const inTopic = ds.fns.filter(x => String(x.topicId) === String(f.topicId)).length;
    const d = ed.d;
    /* the edit form's description, reporting requirement and deadline
       narrative: the matrix loads without them, so they are read for an
       administrator, and Edit waits for them */
    const needText = adminUi && !f.hasText && !!ensureText;
    useEffect(() => { if (needText) ensureText([f.id]).catch(() => {}); }, [needText, f]);

    /* after a flag, a gap or a cleared flag is saved, the page loads again */
    const again = async () => { await toastDrawn(); openFn(f); };
    const submitFlag = async () => { try { await actions.addFlag(f, flagText.trim()); await again(); } catch (e) { /* toast */ } };
    const submitGap = async () => { try { await actions.logGap(f, { title: gapForm.title.trim(), note: gapForm.note.trim() }); await again(); } catch (e) { /* toast */ } };
    const clearFlag = async () => { try { await actions.resolveFlag(flag, f); await again(); } catch (e) { /* toast */ } };
    const del = async () => { try { await actions.deleteFunction(f); setConfirmDel(false); await toastDrawn(); go("Functions"); } catch (e) { /* toast */ } };
    const calendar = useAddToCalendar();
    const addToCalendar = () => calendar.add([nextDue], "compliance-deadlines-" + (String(f.name).replace(/[^A-Za-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 60) || "function") + ".ics");
    const startEdit = () => { ed.reset(); setPanel(null); ed.setMode("edit"); };
    const cancel = () => { ed.reset(); ed.setMode("read"); };

    /* ---- the markup Liquid drew, following the viewer, the dates and the mode ---- */
    useEffect(() => {
      const shownRisk = editing ? d.risk : f.displayRisk;
      document.querySelectorAll("[data-cm-risk]").forEach(el => { el.hidden = !showRisk; });
      const tag = document.querySelector("#cm-fd-tags [data-cm-risk]");
      if (tag) { tag.className = "risk " + (shownRisk || "Unrated"); tag.textContent = !shownRisk || shownRisk === "Unrated" ? "Not rated" : shownRisk; }
      /* the governing body: Liquid draws it; this follows Edit and the data.
         Without the column in the Web API setting, Liquid's stays as drawn. */
      if (adapter.governingBody) {
        const gov = editing ? d.governingBody : f.governingBody;
        $("cm-fd-govchip").hidden = !gov;
        $("cm-fd-govchip").textContent = gov || "";
        $("cm-fd-govdd").innerHTML = "";
        if (f.governingBody) $("cm-fd-govdd").textContent = f.governingBody;
        else { const s = document.createElement("span"); s.className = "sub"; s.textContent = "Not recorded"; $("cm-fd-govdd").append(s); }
      }
      const statute = editing ? d.statute : f.statute;
      $("cm-fd-statchip").hidden = !statute;
      $("cm-fd-statchip").textContent = statute || "";
      $("cm-fd-title").textContent = editing ? "Editing - " + (d.name || f.name) : f.name;
      $("cm-fd-read").hidden = editing;
      $("cm-fd-edit").hidden = !editing;
      /* the parts drawn from the data: shown once it is in */
      const open = gs.filter(g => g.open).length;
      $("cm-fd-gapbadge").hidden = !open;
      const og = $("cm-fd-opengaps");
      og.querySelector(".gapbadge").hidden = !open; og.querySelector(".sub").hidden = !!open;
      const rv = $("cm-fd-review");
      rv.querySelector(".flagb").hidden = !flag; rv.querySelector(".sub").hidden = !!flag;
      $("cm-fd-flagb").hidden = !flag;
      $("cm-fd-flagnote").hidden = !flag;
      const statLinks = f.links.some(l => STATUTE_TYPES.includes(l.type)), resLinks = f.links.some(l => RESOURCE_TYPES.includes(l.type));
      $("cm-fd-statlinks-dt").hidden = !statLinks; $("cm-fd-statlinks").hidden = !statLinks;
      $("cm-fd-reslinks").hidden = !resLinks;
      const none = $("cm-fd-resnone");
      if (none) none.hidden = resLinks;
      const gh = $("cm-fd-gaps");
      gh.hidden = false; slot(gh, "list").hidden = !gs.length; slot(gh, "empty").hidden = !!gs.length;
      $("cm-fd-related").hidden = editing || !related.length;
      $("cm-fd-related").querySelector(".rail-rel.all").hidden = !(inTopic > related.length + 1);
      /* Previous and Next record: every function by name, as live */
      const step = $("cm-fd-step");
      const prev = step.querySelector("[data-step=prev]"), next = step.querySelector("[data-step=next]");
      prev.dataset.id = idx > 0 ? sorted[idx - 1].id : ""; prev.disabled = idx <= 0;
      next.dataset.id = idx >= 0 && idx < sorted.length - 1 ? sorted[idx + 1].id : ""; next.disabled = idx < 0 || idx >= sorted.length - 1;
      /* dates */
      $("cm-fd-flagat").textContent = flag && flag.at ? " on " + fmtDate(flag.at) : "";
      /* Next deadline: the script draws it, in place of what Liquid wrote */
      document.querySelectorAll("#cm-fd-nextdue [data-cm-liquid]").forEach(n => n.remove());
      $("cm-fd-reviewed").textContent = f.lastReviewed ? fmtDate(f.lastReviewed) : "Not recorded";
      $("cm-fd-narrative").style.marginBottom = dls.length ? "var(--s-3)" : "0";
      $("cm-fd-deadlines").hidden = !dls.length;
      $("cm-fd-dladd").hidden = !canEditDl;
      $("cm-fd-flagclear").hidden = !adminUi;
      /* administrators manage the people with the shared editors, in place of what Liquid drew */
      $("cm-fd-chain").hidden = adminUi;
      $("cm-fd-gc").hidden = adminUi;
      $("cm-fd-support").hidden = adminUi || !f.chain.support.length;
    });

    /* the parts from other tables, drawn again when the data changes; then the photos */
    useEffect(() => {
      drawFromData(f, flag, gs, related, inTopic);
      return watchPhotos(adapter);
    }, [f, ds, adapter]);

    const dlCards = dls.map(x => {
      const st = dueState(x, today);
      const open = canEditDl ? { role: "button", tabIndex: 0, "aria-label": "Edit " + x.title, onClick: () => setEditingDl(x),
        onKeyDown: e => { if (e.target === e.currentTarget && (e.key === "Enter" || e.key === " ")) { e.preventDefault(); setEditingDl(x); } } } : {};
      return html`<div key=${x.id} className=${"dlrow" + (canEditDl ? " editable" : "")} style=${ { background: st.cls === "late" ? "var(--cm-neutral-20)" : "var(--su-white)" } } ...${open}>
        <${Icon} n="clock" s=${15} style=${ { color: "var(--su-gray-mid)" } } />
        <div style=${ { flex: 1, minWidth: 140 } }>
          <div style=${ { fontSize: "var(--text-sm)", fontWeight: 600, color: "var(--su-blue)" } }>${x.title}</div>
          <div className="sub">${fmtDate(x.due)} · ${fiscalQ(x.due)} · ${x.cadence}${x.status === "Completed" && x.lastDone ? " · completed " + fmtDate(x.lastDone) : ""}</div></div>
        <${DuePill} dl=${x} today=${today} />
        <${CompleteButton} dl=${x} />
      </div>`;
    });

    const panels = panel === "flag" ? html`<div className="fd-panel">
      <div className="wrap">
        <div className="fd-panel-t"><${Icon} n="flag" s=${16} />Flag this function for review</div>
        <label className="flab" htmlFor="fd-flag">Why does this need review?</label>
        <textarea id="fd-flag" className="ti" autoFocus value=${flagText} onChange=${e => setFlagText(e.target.value)} placeholder="For example, the citation may be superseded by a new rule." />
        <div className="note" style=${ { marginTop: "var(--s-2)" } }>Flagging notifies the compliance office and adds this function to the review queue.</div>
        <div className="fd-panel-a">
          <${Busy} busyKey="flag" className="button button-primary" disabled=${!flagText.trim()} onClick=${submitFlag}><${Icon} n="flag" s=${15} />Submit flag<//>
          <button className="button button-secondary-outline" onClick=${() => { setFlagText(""); setPanel(null); } }>Cancel</button>
        </div>
      </div>
    </div>` : panel === "gap" ? html`<div className="fd-panel gap">
      <div className="wrap">
        <div className="fd-panel-t"><${Icon} n="alert" s=${16} />Log a compliance gap</div>
        <label className="flab" htmlFor="fd-gap-t">Gap summary</label>
        <input id="fd-gap-t" className="ti" autoFocus value=${gapForm.title} onChange=${e => setGapForm({ ...gapForm, title: e.target.value })} placeholder="What is out of compliance?" />
        <label className="flab" htmlFor="fd-gap-n" style=${ { marginTop: "var(--s-3)" } }>Detail and remediation plan</label>
        <textarea id="fd-gap-n" className="ti" value=${gapForm.note} onChange=${e => setGapForm({ ...gapForm, note: e.target.value })} placeholder="What was found, how it was identified, and what happens next." />
        <div className="note" style=${ { marginTop: "var(--s-2)" } }>Opens a gap on this function and routes it to the Gap Tracker${f.owner.none ? "" : " and to " + f.owner.n}.</div>
        <div className="fd-panel-a">
          <${Busy} busyKey="gap" className="button button-danger" disabled=${!gapForm.title.trim()} onClick=${submitGap}><${Icon} n="alert" s=${15} />Log gap<//>
          <button className="button button-secondary-outline" onClick=${() => { setGapForm({ title: "", note: "" }); setPanel(null); } }>Cancel</button>
        </div>
      </div>
    </div>` : null;

    const acts = html`<${React.Fragment}>
      ${editing && html`<${React.Fragment}>
        <${Busy} busyKey="fn" className="button button-primary button-sm" onClick=${ed.save}><${Icon} n="check" s=${14} />Save changes<//>
        <button className="button button-secondary-outline button-sm" onClick=${cancel}>Cancel</button>
        <div className="rail-sep" role="presentation"></div>
      <//>`}
      ${adminUi && !editing && html`<button className="button button-secondary-outline button-sm" disabled=${!f.hasText} onClick=${startEdit}><${Icon} n="edit" s=${14} />Edit this record</button>`}
      <button className=${"button button-secondary-outline button-sm" + (panel === "flag" ? " on" : "")} aria-pressed=${panel === "flag"} onClick=${() => setPanel(p => p === "flag" ? null : "flag")}><${Icon} n="flag" s=${14} />Flag for review</button>
      <button className=${"button button-warn-outline button-sm" + (panel === "gap" ? " on" : "")} aria-pressed=${panel === "gap"} onClick=${() => setPanel(p => p === "gap" ? null : "gap")}><${Icon} n="alert" s=${14} />Log a gap</button>
      <button className="button button-info-outline button-sm" onClick=${() => go("Deadlines")}><${Icon} n="calendar" s=${14} />See all deadlines</button>
      <${Busy} busyKey="cal" className="button button-secondary-outline button-sm" disabled=${!nextDue} onClick=${addToCalendar} title=${!nextDue ? "No deadlines to add" : calendar.viaFlow ? undefined : "Download the deadlines as a calendar file"}><${Icon} n="plus" s=${14} />Add to my calendar<//>
      <button className="button button-warn-outline button-sm" disabled=${!dls.length} onClick=${() => setCompleting(nextDue || dls[0])}><${Icon} n="check" s=${14} />Mark complete for this cycle</button>
      ${!editing && html`<a className="button button-secondary-outline button-sm" href=${printUrl("fn", f.id)}><${Icon} n="print" s=${14} />Print summary</a>`}
      ${adminUi && !editing && html`<button className="button button-danger-outline button-sm" onClick=${() => setConfirmDel(true)}><${Icon} n="trash" s=${14} />Delete this function</button>`}
    <//>`;

    return html`<${React.Fragment}>
      ${createPortal(panels, $("cm-fd-panel"))}
      ${editing && createPortal(html`<${React.Fragment}>
        <div className="note" style=${ { marginBottom: "var(--s-4)" } }><b>Editing.</b> Deadlines read their owner and risk from this function, so they follow any change you save here.</div>
        ${ed.editor}
      <//>`, $("cm-fd-edit"))}
      ${flag && adminUi && createPortal(html`<${Busy} busyKey=${"flag-" + flag.id} className="button button-secondary-outline button-sm" onClick=${clearFlag}><${Icon} n="check" s=${13} />Clear flag<//>`, $("cm-fd-flagclear"))}
      ${canEditDl && createPortal(html`<button className="button button-secondary-outline button-sm" onClick=${() => setEditingDl("new")}><${Icon} n="plus" s=${14} />Add deadline</button>`, $("cm-fd-dladd"))}
      ${createPortal(dlCards, $("cm-fd-deadlines"))}
      ${createPortal(nextDue ? html`<span style=${ { fontWeight: 600, color: "var(--su-blue)", fontSize: "var(--text-sm)" } }>${fmtDate(nextDue.due)}</span>` : html`<span className="sub">None scheduled</span>`, $("cm-fd-nextdue"))}
      ${createPortal(acts, $("cm-fd-acts"))}
      ${adminUi && createPortal(html`<${OwnershipChain} f=${f} admin=${true} />`, $("cm-fd-chain-live"))}
      ${adminUi && createPortal(html`<${CounselCard} f=${f} locked=${editing} />`, $("cm-fd-gc-live"))}
    ${adminUi && createPortal(html`<${SupportCard} f=${f} locked=${editing} />`, $("cm-fd-support-live"))}
      ${confirmDel && html`<${Modal} onClose=${() => setConfirmDel(false)} size="sm" label="Delete this function?">
        <${ModalHead} onClose=${() => setConfirmDel(false)} eyebrow="Administrator" title="Delete this function?" sub=${f.name} />
        <div className="mbd">
          <p>This will permanently remove "${f.name}" and everything attached to it:</p>
          <ul style=${ { margin: "var(--s-2) 0 0 var(--s-4)", fontSize: "var(--text-sm)", lineHeight: 1.7 } }>
            <li>${ds.allDeadlines.filter(same).length} deadline(s)</li>
            <li>${gs.length} gap(s)</li>
            <li>${ds.allFlags.filter(same).length} flag(s)</li>
            <li>${allRows(f).length} ownership assignment(s)</li>
          </ul>
          <div className="note" style=${ { marginTop: "var(--s-3)" } }>A copy of each is written to the archive first. This cannot be undone.</div>
        </div>
        <div className="mft">
          <${Busy} busyKey="fn-del" className="button button-danger" onClick=${del}><${Icon} n="trash" s=${15} />Delete permanently<//>
          <button className="button button-secondary-outline" onClick=${() => setConfirmDel(false)}>Cancel</button>
        </div>
      <//>`}
      ${completing && html`<${CompletionDialog} dl=${completing} onClose=${() => setCompleting(null)} />`}
      ${editingDl && html`<${DeadlineEditor} f=${f} dl=${editingDl === "new" ? null : editingDl} onClose=${() => setEditingDl(null)} />`}
    <//>`;
  }

  function FunctionDetailLive() {
    useClicks();
    if (IS_NEW) return html`<${NewFunction} />`;
    if (!FN_ID) return null;
    return html`<${Record} />`;
  }

  mountLiquidPage({ screen: "Function", Live: FunctionDetailLive, parentUrl: "/browse/functions/" });
})();
