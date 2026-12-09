/* cm-ui.js: shared UI (icons, dialogs, people picker, quick search) and the page shell.
   Plain browser JavaScript, an ES module served as a Power Pages web file
   (partial URL cm-ui.js, parent page Home). Imports use the other web files'
   partial URLs. No build step: edit this file as it is. Never write the
   text "<" + "script" in it; the check script fails if it appears.
   First made from portal/src by portal/tools/make-manual-setup.mjs. */

import { React, createRoot, createPortal, html, Fragment, createContext, useContext, useState, useEffect, useMemo, useRef, useCallback } from "/cm-vendor.js";
import { ROLE_COMPLIANCE, ROLE_COUNSEL, ROLE_EXEC, ROLE_SUPPORT, ROLE_UNIT, SUBROLES, allRows, cadenceMonths, dayDiff, deadlinesIcs, download, fmtDate, functionsFor, isoDate, linkProblem, readConfig, recalcDue, samePerson, setSiteTimeZone, toDay, useStore } from "/cm-core.js";

/* ================================================================
   shared pieces: icons, avatars, pills, dialogs
   (from portal/src/ui/parts.jsx)
   ================================================================ */

/* Shared pieces, in the Claude design's markup and class names, so the
   design's stylesheet (tokens, the SU Digital Design System, app.css,
   detail.css) draws them as the design does. */


const AppCtx = createContext(null);
const useApp = () => useContext(AppCtx);

const IP = {
  home: "M3 10.5 12 3l9 7.5M5.5 9.5V20h13V9.5",
  "arrow-right": "M4 12h15m-6-6 6 6-6 6",
  grid: "M4 4h6v6H4zM14 4h6v6h-6zM4 14h6v6H4zM14 14h6v6h-6z",
  list: "M8 6h13M8 12h13M8 18h13M3.5 6h.01M3.5 12h.01M3.5 18h.01",
  layers: "M12 3 3 7.5l9 4.5 9-4.5zM3 12.5 12 17l9-4.5M3 17 12 21.5 21 17",
  folder: "M3 7a2 2 0 0 1 2-2h4l2 2.5h8a2 2 0 0 1 2 2V18a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1z",
  calendar: "M4 6h16v15H4zM4 10h16M9 3v4M15 3v4",
  users: "M16.5 20v-1.5a3.5 3.5 0 0 0-3.5-3.5H7a3.5 3.5 0 0 0-3.5 3.5V20M10 11.5a3.75 3.75 0 1 0 0-7.5 3.75 3.75 0 0 0 0 7.5M17 5.2a3.5 3.5 0 0 1 0 6.6M20.5 20v-1.5a3.4 3.4 0 0 0-2-3",
  alert: "M12 4 2.5 20.5h19zM12 10v4.5M12 17.5h.01",
  flag: "M5 21V4h9l-1 3h6l-1.5 5H21l-2 5H5",
  chart: "M4 20V4M4 20h16M8 17V11M12.5 17V7M17 17v-4",
  shield: "M12 3 5 5.5v5c0 5 3.2 8.4 7 10 3.8-1.6 7-5 7-10v-5z",
  search: "M11 18a7 7 0 1 0 0-14 7 7 0 0 0 0 14M20.5 20.5 16 16",
  chev: "M6 9.5 12 15.5l6-6",
  menu: "M4 7h16M4 12h16M4 17h16",
  edit: "M4 20h4L20 8l-4-4L4 16zM14.5 5.5 18.5 9.5",
  ext: "M14 4h6v6M20 4l-8.5 8.5M18 14v5a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V7a1 1 0 0 1 1-1h5",
  check: "M4.5 12.5 9.5 17.5 20 6.5",
  clock: "M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18M12 7.5V12l3.5 2",
  scale: "M12 4v16M7 20h10M12 6 5 9l3 4.5L11 9zM12 6l7 3-3 4.5L13 9z",
  plus: "M12 5v14M5 12h14",
  book: "M4 5.5A2 2 0 0 1 6 4h13v16H6a2 2 0 0 0-2 2zM19 16.5H6",
  mail: "M3.5 6h17v12h-17zM3.5 6.5 12 13l8.5-6.5",
  print: "M7 9V3.5h10V9M7 17H4.5V9h15v8H17M7 14h10v6.5H7z",
  trash: "M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13",
  undo: "M9 14 4 9l5-5M4 9h11a5 5 0 0 1 0 10h-3",
  swap: "M7 4 3 8l4 4M3 8h14M17 20l4-4-4-4M21 16H7",
  info: "M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18M12 11v5.5M12 7.5h.01",
  up: "M12 20V5m-6 6 6-6 6 6",
  enter: "M20 5v8a3 3 0 0 1-3 3H5m4-4-4 4 4 4",
  x: "M6 6l12 12M18 6 6 18"
};

function Icon({ n, s = 17, sw = 1.8, style }) {
  return html`<svg width=${s} height=${s} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth=${sw} strokeLinecap="round" strokeLinejoin="round" style=${style} aria-hidden="true"><path d=${IP[n]} /></svg>`;
}

/* a steady colour per person, from the brand's secondary palette */
const AV_BG = ["var(--su-blue)", "var(--su-blue-medium)", "var(--su-blue-light)", "var(--su-orange-dark)", "var(--su-gray-dark)", "var(--cm-violet-50)", "var(--cm-teal-50)", "var(--cm-rust-50)"];
const initials = n => {
  const w = String(n || "").split(/\s+/).filter(Boolean);
  if (!w.length) return "?";
  return (w[0][0] + (w.length > 1 ? w[w.length - 1][0] : "")).toUpperCase();
};

/* The person's photo when the backend has one (Dataverse su_photo), asked
   for once the avatar scrolls into view; their initials until then, and
   whenever there is none. */
function Avatar({ person, size = 32 }) {
  const app = useApp();
  const photoOf = app && app.adapter && app.adapter.photo;
  const none = !person || person.none;
  const n = none ? "" : person.n;
  const id = none ? null : person.id;
  const hue = none ? "var(--line-strong)" : AV_BG[(n.charCodeAt(0) + n.length) % AV_BG.length];
  const el = useRef(null);
  const [src, setSrc] = useState(null);
  useEffect(() => {
    setSrc(null);
    if (!photoOf || none || id == null || !el.current) return undefined;
    let live = true;
    const load = () => { const p = photoOf(person); if (p) p.then(u => { if (live) setSrc(u); }); };
    if (typeof IntersectionObserver === "undefined") { load(); return () => { live = false; }; }
    const io = new IntersectionObserver(es => { if (es.some(e => e.isIntersecting)) { io.disconnect(); load(); } }, { rootMargin: "200px" });
    io.observe(el.current);
    return () => { live = false; io.disconnect(); };
  }, [photoOf, id, none]); // eslint-disable-line react-hooks/exhaustive-deps
  return html`<div ref=${el} className=${"av" + (src ? " photo" : "")} style=${{ width: size, height: size, fontSize: size >= 40 ? "var(--text-sm)" : "var(--text-xs)", background: src ? "var(--cm-neutral-230)" : hue }} title=${none ? "Not assigned" : n}>
    ${src ? html`<img src=${src} alt="" onError=${() => setSrc(null)} />` : none ? "" : initials(n)}
  </div>`;
}

/* the rating badge; a blank rating reads "Not rated" */
const Risk = ({ r }) => html`<span className=${"risk " + (r || "Unrated")}>${!r || r === "Unrated" ? "Not rated" : r}</span>`;

/* a deadline's status, as the design's pills */
function dueState(dl, today) {
  if (dl.status === "Completed") return { cls: "ok", label: "Completed" };
  if (!dl.due) return { cls: "", label: "No date" };
  const d = dayDiff(dl.due, today);
  if (d < 0) return { cls: "late", label: `Overdue ${Math.abs(d)}d` };
  if (d <= 30) return { cls: "warn", label: `Due in ${d}d` };
  if (d <= 90) return { cls: "due", label: `Due in ${d}d` };
  return { cls: "", label: `Due in ${d}d` };
}
const DuePill = ({ dl, today }) => { const st = dueState(dl, today); return html`<span className=${"pill " + st.cls}>${st.label}</span>`; };

function useMedia(q) {
  const [m, setM] = useState(() => window.matchMedia(q).matches);
  useEffect(() => {
    const mq = window.matchMedia(q);
    const h = e => setM(e.matches);
    mq.addEventListener("change", h);
    return () => mq.removeEventListener("change", h);
  }, [q]);
  return m;
}

/* Dialogs can stack (a confirm over a manager). Escape closes the top one
   only, and the page stays locked until the last one closes. */
const modalStack = [];

/* Dialogs and the search palette render into one layer at the end of the
   page body, not where their button sits: inside the calendar grid, a
   sticky bar or a card they would stack under the page around them. */
function layerHost() {
  let el = document.getElementById("cm-layer");
  if (!el) {
    el = document.createElement("div");
    el.id = "cm-layer";
    el.className = "cm-app cm-layer";
    document.body.appendChild(el);
  }
  return el;
}
function Modal({ children, onClose, size, label }) {
  // callers pass a fresh arrow each render; read the latest without
  // re-registering, which would reorder the stack
  const closeRef = useRef(onClose);
  closeRef.current = onClose;
  useEffect(() => {
    const me = {};
    modalStack.push(me);
    const h = e => { if (e.key === "Escape" && modalStack[modalStack.length - 1] === me) closeRef.current(); };
    document.addEventListener("keydown", h);
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", h);
      modalStack.splice(modalStack.indexOf(me), 1);
      if (!modalStack.length) document.body.style.overflow = "";
    };
  }, []);
  return createPortal(html`<div className="scrim" onMouseDown=${e => { if (e.target === e.currentTarget) onClose(); }}>
    <div className=${"cm-modal" + (size === "sm" ? " sm" : "")} role="dialog" aria-modal="true" aria-label=${label}>${children}</div>
  </div>`, layerHost());
}

/* the navy dialog header, with its close button */
const ModalHead = ({ eyebrow, title, sub, onClose, children }) => html`<div className="mhd">
  ${children}
  <div>${eyebrow && html`<div className="eyebrow" style=${{ color: "var(--su-orange-light)" }}>${eyebrow}</div>`}
    <h2 style=${eyebrow ? { marginTop: 5 } : null}>${title}</h2>
    ${sub && html`<div style=${{ fontSize: "var(--text-sm)", color: "var(--cm-blue-on-navy)", marginTop: "var(--s-1)" }}>${sub}</div>`}</div>
  <button className="cl" onClick=${onClose} aria-label="Close">${"✕"}</button>
</div>`;

const PageHead = ({ eyebrow, title, sub, right }) => html`<div className="ph">
  <div><div className="eyebrow">${eyebrow}</div><h1>${title}</h1>${sub && html`<p>${sub}</p>`}</div>
  ${right && html`<div className="ph-r">${right}</div>`}
</div>`;

const Field = ({ label, children, right }) => html`<div className="fldg"><div className="lb">${label}<span className="rule"></span>${right}</div>${children}</div>`;

const Stat = ({ n, l, s, tone, onClick }) => React.createElement(onClick ? "button" : "div",
  { className: "stat" + (tone ? " " + tone : ""), onClick },
  html`<div className="n">${n}</div>`, html`<div className="l">${l}</div>`, s ? html`<div className="s">${s}</div>` : null);

const Empty = ({ title, sub }) => html`<div className="empty"><h3>${title}</h3>${sub && html`<p style=${{ color: "var(--su-gray-mid)" }}>${sub}</p>`}</div>`;

/* A link that may be empty in live data; renders nothing rather than a dead href. */
const ExtLink = ({ href, children, style }) => href
  ? html`<a href=${href} target="_blank" rel="noopener" style=${style}>${children}</a>`
  : null;

const bare = u => String(u || "").replace(/^https?:\/\//, "");
const plural = (n, one, many) => n + " " + (n === 1 ? one : (many || one + "s"));

/* A button that shows it is working while a write it started is in flight. */
function Busy({ busyKey, className, disabled, onClick, children, style, title }) {
  const { busy } = useApp();
  const on = busy === busyKey;
  return html`<button className=${className} style=${style} title=${title} disabled=${disabled || !!busy} onClick=${onClick} aria-busy=${on}>
    ${on ? html`<${Fragment}><span className="cm-spin" aria-hidden="true"></span>Saving...<//>` : children}
  </button>`;
}

/* ================================================================
   Add to my calendar
   (from portal/src/ui/calendar.js)
   ================================================================ */

/* "Add to my calendar": with the CM - Add to calendar flow set up (Dataverse,
   ComplianceMatrix/Flow/Calendar), the request is recorded as a Portal
   Action (through the CM Portal Action form, which names the signed-in
   contact on the server) and the flow sends the person an Outlook
   invitation for each open deadline. Without the flow, or when sending
   fails, they download a calendar file instead. */


function useAddToCalendar() {
  const { adapter, actions, flash, cfg, realAdmin } = useApp();
  const viaFlow = !!adapter.addToCalendar;
  const add = (list, fileName = "compliance-deadlines.ics") => {
    const open = list.filter(d => d && d.due && d.status !== "Completed");
    if (!open.length) return null;
    const file = () => download(fileName, deadlinesIcs(open, window.location.hostname || "syr.edu"), "text/calendar");
    if (viaFlow) return actions.addToCalendar(open).catch(e => {
      /* the invitation was not sent: say why, and give them the file */
      file();
      flash("The calendar invite could not be sent: " + String((e && e.message) || e).replace(/[.\s]*$/, "") + ". A calendar file was downloaded instead.", "error");
      return null;
    });
    file();
    /* administrators are told why no invitation was sent */
    if (realAdmin) flash(cfg.backend !== "dataverse"
      ? "Downloaded a calendar file. Outlook invites need the Dataverse backend; ComplianceMatrix/Backend is " + cfg.backend + "."
      : "Downloaded a calendar file. No Outlook invite was sent because the site setting ComplianceMatrix/Flow/Calendar is empty.", "error");
    return null;
  };
  return { add, viaFlow };
}

/* ================================================================
   View as, the open gaps count, the menu groups
   (from portal/src/ui/Header.jsx)
   ================================================================ */

const blockS = "/cm-block-s.png";

/* The header, in the Claude design's look: navy utility strip, white
   masthead with the Block S lockup, orange-underlined navigation. What it
   holds follows the canvas app: Definitions sits in the utility strip; the
   main nav is Home, Browse, Risk and Reporting, Executive Team; only
   administrators get the view switch (Admin view, User view, or any person
   in the directory). */


const BROWSE = [
  { screen: "Functions", title: "Compliance Functions", desc: "Every obligation, filter by risk area or domain", icon: "list" },
  { screen: "Deadlines", title: "Deadlines", desc: "Upcoming and recurring due dates", icon: "calendar" },
  { screen: "Directory", title: "Directory", desc: "Owners, titles, units, contacts", icon: "users" }
];
const RISK = [
  { screen: "Gap Tracker", title: "Gap Tracker", desc: "Open gaps and closure workflow", icon: "alert" },
  { screen: "Risk Dashboard", title: "Risk Dashboard", desc: "Heat map and risk rollups", icon: "chart" },
  { screen: "Reports", title: "Reports", desc: "Power BI datasets and exports", icon: "layers" },
  { screen: "Flagged Items", title: "Flagged Items", desc: "Functions flagged for compliance review", icon: "flag" }
];

/* open gaps, scoped like the Gap Tracker: all of them for an administrator
   (Admin view or User view), otherwise those on the viewer's own functions */
function useVisibleGaps() {
  const { ds, fullAccess, actingPerson } = useApp();
  return useMemo(() => {
    if (!ds) return [];
    if (fullAccess) return ds.gaps;
    const mine = new Set(functionsFor(actingPerson, ds.fns).map(f => String(f.id)));
    return ds.gaps.filter(g => mine.has(String(g.functionId)));
  }, [ds, fullAccess, actingPerson]);
}


/* "Viewing as": administrators only */
function ViewAs() {
  const { ds, viewAs, setViewAs, realAdmin } = useApp();
  if (!ds || !realAdmin) return null;
  const value = viewAs.mode === "AsUser" ? "p:" + viewAs.personId : viewAs.mode;
  const onChange = e => {
    const v = e.target.value;
    setViewAs(v.startsWith("p:") ? { mode: "AsUser", personId: v.slice(2) } : { mode: v });
  };
  return html`<label className="util-role">Viewing as
    <select value=${value} onChange=${onChange} title="See the matrix as an administrator, as yourself, or as any person in the directory would. Changes you make are still saved as you.">
      <option value="Admin">Admin view</option>
      <option value="User">User view</option>
      <optgroup label="View as specific user...">
        ${ds.people.map(p => html`<option key=${p.id} value=${"p:" + p.id}>${p.n}</option>`)}
      </optgroup>
    </select></label>`;
}

/* ================================================================
   quick search
   (from portal/src/ui/Palette.jsx)
   ================================================================ */

/* Quick jump: Ctrl K (Cmd K on a Mac) or "/" from anywhere. One box that
   finds a screen, a compliance function (name, statute, citation, ID) or a
   person in the directory, and goes there. Arrow keys move, Enter opens. */


const SCREENS = [
  { screen: "Home", title: "Home", desc: "Your functions, deadlines and figures", icon: "home" },
  ...BROWSE,
  { screen: "Executive Team", title: "Executive Team", desc: "Executive owners and their portfolios", icon: "users" },
  ...RISK,
  { screen: "Definitions", title: "Definitions", desc: "The vocabulary of the matrix", icon: "book" },
  /* a new feature, not on live */
  { screen: "Getting Started", title: "Getting started", desc: "How to use the matrix", icon: "info" }
];

function Palette({ onClose }) {
  const { ds, go, openFn, adminUi, fullAccess, cfg } = useApp();
  const [q, setQ] = useState("");
  const [sel, setSel] = useState(0);
  const input = useRef(null);
  const list = useRef(null);
  useEffect(() => { if (input.current) input.current.focus(); document.body.style.overflow = "hidden"; return () => { document.body.style.overflow = ""; }; }, []);

  const items = useMemo(() => {
    const t = q.trim().toLowerCase();
    const has = s => String(s || "").toLowerCase().includes(t);
    /* only offer screens the viewer can open */
    const allowed = s => (s.screen === "Flagged Items" ? adminUi : s.screen === "Risk Dashboard" || s.screen === "Reports" ? fullAccess : true);
    const screens = SCREENS.filter(allowed).filter(s => !t || has(s.title) || has(s.desc))
      .map(s => ({ kind: "Go to", key: "s:" + s.screen, s, run: () => go(s.screen) }));
    /* the rest of the site, from its web link set */
    const here = window.location.pathname.replace(/\/$/, "");
    const site = (cfg.siteLinks || []).filter(l => { try { return new URL(l.url, window.location.href).pathname.replace(/\/$/, "") !== here; } catch (e) { return true; } })
      .filter(l => !t || has(l.name))
      .map(l => ({ kind: "This site", key: "l:" + l.url, l, run: () => { if (l.ext) window.open(l.url, "_blank", "noopener"); else window.location.href = l.url; } }));
    if (!t) return [...screens, ...site];
    const fns = ds.fns.filter(f => has(f.name) || has(f.statute) || has(f.citation) || has(f.code) || has(f.topic) || has(f.area) || (f.links || []).some(l => has(l.label)))
      .sort((a, b) => (has(b.name) - has(a.name)) || a.name.localeCompare(b.name)).slice(0, 7)
      .map(f => ({ kind: "Compliance functions", key: "f:" + f.id, f, run: () => openFn(f) }));
    const people = ds.people.filter(p => has(p.n) || has(p.e) || has(p.t) || has(p.u)).slice(0, 5)
      .map(p => ({ kind: "People", key: "p:" + p.id, p, run: () => go("Directory", { person: p.id }) }));
    return [...fns, ...people, ...screens, ...site];
  }, [q, ds, go, openFn, adminUi, fullAccess, cfg]);

  useEffect(() => { setSel(0); }, [q]);
  useEffect(() => {
    const el = list.current && list.current.querySelector("[data-sel=true]");
    if (el) el.scrollIntoView({ block: "nearest" });
  }, [sel]);

  const run = it => { onClose(); it.run(); };
  const onKey = e => {
    if (e.key === "ArrowDown") { e.preventDefault(); setSel(i => Math.min(items.length - 1, i + 1)); }
    else if (e.key === "ArrowUp") { e.preventDefault(); setSel(i => Math.max(0, i - 1)); }
    else if (e.key === "Enter" && items[sel]) { e.preventDefault(); run(items[sel]); }
    else if (e.key === "Escape") { e.preventDefault(); onClose(); }
  };

  let last = "";
  return createPortal(html`<div className="pal-scrim" onMouseDown=${e => { if (e.target === e.currentTarget) onClose(); }}>
    <div className="pal pop" role="dialog" aria-modal="true" aria-label="Search the matrix">
      <div className="pal-in"><${Icon} n="search" s=${20} />
        <input ref=${input} value=${q} onChange=${e => setQ(e.target.value)} onKeyDown=${onKey} placeholder="Search a function, statute, citation, or owner..." aria-label="Search the matrix" role="combobox" aria-expanded="true" aria-controls="pal-list" aria-activedescendant=${items[sel] ? "pal-" + sel : undefined} />
        <kbd>Esc</kbd></div>
      <ul className="pal-list" id="pal-list" role="listbox" ref=${list}>
        ${items.map((it, i) => {
          const head = it.kind !== last ? html`<li className="pal-h" role="presentation" key=${"h" + it.kind}>${it.kind}</li>` : null;
          last = it.kind;
          return html`<${React.Fragment} key=${it.key}>${head}
            <li id=${"pal-" + i} role="option" aria-selected=${i === sel} data-sel=${i === sel} className=${"pal-i" + (i === sel ? " on" : "")} onMouseEnter=${() => setSel(i)} onMouseDown=${e => { e.preventDefault(); run(it); }}>
              ${it.s && html`<${Fragment}><span className="pal-ic"><${Icon} n=${it.s.icon} s=${18} /></span><span className="grow"><b>${it.s.title}</b><small>${it.s.desc}</small></span><//>`}
              ${it.f && html`<${Fragment}><span className="pal-ic"><${Icon} n="list" s=${18} /></span><span className="grow"><b>${it.f.name}</b><small>${it.f.topic} ${"·"} ${it.f.statute || it.f.area}</small></span><${Risk} r=${it.f.displayRisk} /><//>`}
              ${it.l && html`<${Fragment}><span className="pal-ic"><${Icon} n="ext" s=${16} /></span><span className="grow"><b>${it.l.name}</b><small>${it.l.url}</small></span><//>`}
              ${it.p && html`<${Fragment}><${Avatar} person=${it.p} size=${30} /><span className="grow"><b>${it.p.n}</b><small>${[it.p.t, it.p.u].filter(Boolean).join(" · ") || it.p.e}</small></span><//>`}
              <${Icon} n="enter" s=${15} style=${{ opacity: i === sel ? .6 : 0 }} />
            </li><//>`;
        })}
        ${!items.length && html`<li className="pal-empty">Nothing matches "${q}".</li>`}
      </ul>
      <div className="pal-ft"><span><kbd>${"↑"}</kbd><kbd>${"↓"}</kbd> to move</span><span><kbd>Enter</kbd> to open</span><span><kbd>Esc</kbd> to close</span></div>
    </div>
  </div>`, layerHost());
}

/* ================================================================
   complete or reverse a deadline
   (from portal/src/ui/Completion.jsx)
   ================================================================ */

/* Completing or reversing a deadline (the canvas app's CompleteDeadline()):
   a reason is required; a completion writes Deadlines and Archive and
   notifies the compliance office, and holds the deadline as Completed for
   30 days before it rolls to its next occurrence (lib/deadlines.js). */


/* Admin view shows every deadline; User view and View as show the
   deadlines of the viewer's own functions. */
function useVisibleDeadlines() {
  const { ds, adminView, actingPerson } = useApp();
  return useMemo(() => {
    if (!ds) return [];
    if (adminView) return ds.allDeadlines;
    const mine = new Set(functionsFor(actingPerson, ds.fns).map(f => String(f.id)));
    return ds.allDeadlines.filter(d => mine.has(String(d.functionId)));
  }, [ds, adminView, actingPerson]);
}

function CompletionDialog({ dl, onClose }) {
  const { ds, actions } = useApp();
  const [reason, setReason] = useState("");
  const reversing = dl.status === "Completed";
  const fn = ds.fnById.get(String(dl.functionId));
  const confirm = async () => {
    try {
      await (reversing ? actions.reverseDeadline(dl, fn, reason.trim()) : actions.completeDeadline(dl, fn, reason.trim()));
      onClose();
    } catch (e) { /* the toast says what failed */ }
  };
  return html`<${Modal} onClose=${onClose} size="sm" label=${reversing ? "Reverse completion" : "Mark deadline complete"}>
    <${ModalHead} onClose=${onClose} eyebrow=${reversing ? "Reverse completion" : "Mark deadline complete"} title=${dl.functionName} sub=${dl.title + (dl.due ? " · " + fmtDate(dl.due) : "") + " · " + dl.cadence} />
    <div className="mbd">
      <p className="sub" style=${{ marginBottom: "var(--s-3)" }}>${reversing
        ? "This reopens the deadline for its current cycle and notifies the compliance office."
        : "This records the completion for the current cycle and notifies the compliance office."}</p>
      <label className="flab" htmlFor="cm-reason">${reversing ? "Why are you reversing this?" : "Why are you marking this complete?"}</label>
      <textarea id="cm-reason" className="ti" style=${{ minHeight: 130 }} value=${reason} onChange=${e => setReason(e.target.value)} placeholder="Enter a brief reason..." />
    </div>
    <div className="mft">
      <${Busy} busyKey=${"dl-" + dl.id} className="button button-primary" disabled=${!reason.trim()} onClick=${confirm}>
        <${Icon} n=${reversing ? "undo" : "check"} s=${15} />${reversing ? "Reverse" : "Confirm"}<//>
      <button className="button button-secondary-outline" onClick=${onClose}>Cancel</button>
    </div>
  <//>`;
}

/* "Complete?" / "Reverse" on a deadline row; the row itself is often
   clickable, so the control and its dialog keep their clicks, Enter and
   Space to themselves (Escape still reaches the dialog) */
function CompleteButton({ dl }) {
  const [open, setOpen] = useState(false);
  if (!dl.due) return null;
  const done = dl.status === "Completed";
  return html`<span onClick=${e => e.stopPropagation()} onKeyDown=${e => { if (e.key === "Enter" || e.key === " ") e.stopPropagation(); }} style=${{ display: "contents" }}>
    <button className=${"button button-sm " + (done ? "button-ghost" : "button-secondary-outline")} style=${{ minHeight: 30, padding: "var(--s-1) calc(var(--s-2) + var(--s-1) / 2)" /* 10px */, fontSize: "var(--text-sm)" }} onClick=${() => setOpen(true)}><${Icon} n=${done ? "undo" : "check"} s=${13} />${done ? "Reverse" : "Complete?"}</button>
    ${open && html`<${CompletionDialog} dl=${dl} onClose=${() => setOpen(false)} />`}
  </span>`;
}

/* ================================================================
   deadline editor
   (from portal/src/ui/DeadlineEditor.jsx)
   ================================================================ */

/* The administrators' deadline editor on Function Detail: edit, add and
   delete a compliance deadline. Changing the cadence recalculates the next
   due date (lib/deadlines.js, recalcDue) and shows the change before it is
   saved. The function is fixed to the page's function. */


/* [stored value, label]: the stored values are the su_cadence choice labels
   the reminder flow reads */
const CADENCES = [["Annually", "Annual"], ["Semiannual", "Semi-Annual"], ["Quarterly", "Quarterly"],
  ["Monthly", "Monthly"], ...[2, 3, 4, 5, 6, 7, 8, 9, 10].map(n => [`Every ${n} years`, `Every ${n} years`]),
  ["One-time", "One-Time"], ["Ongoing", "As Needed"]];
/* a row's cadence as one of those values, or as it was entered */
function cadenceValue(c) {
  const v = String(c || "").trim();
  if (CADENCES.some(([k]) => k === v)) return v;
  const m = cadenceMonths(v);
  /* Biennial is shown as Every 2 years: the same 24 months */
  const hit = { 12: "Annually", 6: "Semiannual", 3: "Quarterly", 1: "Monthly" }[m] || (m >= 24 && m <= 120 && m % 12 === 0 ? `Every ${m / 12} years` : null);
  if (hit) return hit;
  if (/^one[\s-]?time$/i.test(v)) return "One-time";
  if (/^(ongoing|as needed)$/i.test(v)) return "Ongoing";
  return v;
}

function DeadlineEditor({ f, dl, onClose }) {
  const { ds, actions, today, flash } = useApp();
  const isNew = !dl;
  const startCadence = isNew ? "Annually" : cadenceValue(dl.cadence);
  const [draft, setDraft] = useState(() => ({
    title: dl ? dl.title : "", due: dl && dl.due ? isoDate(dl.due) : "",
    cadence: startCadence, narrative: dl ? dl.narrative : "", reporting: dl ? dl.reporting : "",
    ownerId: dl && dl.assignee ? String(dl.assignee.id) : ""
  }));
  const [dueTouched, setDueTouched] = useState(false);
  const [confirmDel, setConfirmDel] = useState(false);
  const [tried, setTried] = useState(false);
  const set = patch => setDraft(x => ({ ...x, ...patch }));

  /* the people to choose from: the function's Accountability Structure first */
  const chain = useMemo(() => {
    const seen = new Set();
    return allRows(f).map(r => r.person).filter(p => p && !p.none && p.id != null && !seen.has(String(p.id)) && seen.add(String(p.id)));
  }, [f]);
  const others = useMemo(() => ds.people.filter(p => !p.counselOnly && !chain.some(c => String(c.id) === String(p.id)))
    .sort((a, b) => a.n.localeCompare(b.n)), [ds, chain]);
  const options = CADENCES.some(([k]) => k === startCadence) ? CADENCES : [...CADENCES, [startCadence, startCadence + " (as entered)"]];

  /* a cadence change on an existing deadline: recount the next due date */
  const cadenceChanged = !isNew && draft.cadence !== startCadence;
  const changeCadence = cadence => {
    const patch = { cadence };
    if (!isNew && !dueTouched) {
      const next = cadence === startCadence ? dl.due
        : recalcDue({ cadence, lastDone: dl.lastDone, currentDue: dl.due, today });
      patch.due = next ? isoDate(next) : draft.due;
    }
    set(patch);
  };
  const newDue = toDay(draft.due);
  const preview = cadenceChanged && !dueTouched && dl.due && newDue && isoDate(newDue) !== isoDate(dl.due);

  const ok = draft.title.trim() && newDue;
  const save = async () => {
    if (!ok) { setTried(true); flash("A deadline needs a name and a due date.", "error"); return; }
    try {
      await actions.saveDeadline({
        /* the shown name has the record number taken off: keep the stored
           name unless the administrator changed it */
        id: dl ? dl.id : null, functionId: f.id, title: dl && draft.title.trim() === dl.title && dl.rawTitle ? dl.rawTitle : draft.title.trim(), due: newDue,
        cadence: draft.cadence, cadenceChanged, deadlineType: dl ? dl.deadlineType : null,
        narrative: draft.narrative.trim(), reporting: draft.reporting.trim(), ownerId: draft.ownerId || null
      }, isNew);
      onClose();
    } catch (e) { /* the toast says what failed */ }
  };
  const remove = async () => { try { await actions.deleteDeadline(dl); onClose(); } catch (e) { /* toast */ } };

  const field = (id, label, input, problem) => html`<div className="dle-f">
    <label className="flab" htmlFor=${id}>${label}</label>${input}
    ${problem && html`<p className="lk-problem" role="alert">${problem}</p>`}</div>`;

  return html`<${Modal} onClose=${onClose} label=${isNew ? "Add deadline" : "Edit deadline"}>
    <${ModalHead} onClose=${onClose} eyebrow=${isNew ? "Add deadline" : "Edit deadline"} title=${isNew ? "New deadline" : dl.title} sub=${f.name} />
    ${confirmDel ? html`<${Fragment}>
      <div className="mbd">
        <p style=${{ fontSize: "var(--text-sm)", color: "var(--cm-neutral-300)" }}>Delete ${dl.title}? This removes the deadline and its completion history. This cannot be undone.</p>
      </div>
      <div className="mft">
        <${Busy} busyKey="dl-del" className="button button-danger" onClick=${remove}><${Icon} n="trash" s=${15} />Delete deadline<//>
        <button className="button button-secondary-outline" onClick=${() => setConfirmDel(false)}>Cancel</button>
      </div>
    <//>` : html`<${Fragment}>
      <div className="mbd dle">
        ${field("dle-fn", "Compliance function", html`<input id="dle-fn" className="ti" value=${f.name} readOnly disabled />`)}
        ${field("dle-name", "Name", html`<input id="dle-name" className="ti" value=${draft.title} onChange=${e => set({ title: e.target.value })} placeholder="Deadline name" autoFocus />`,
          tried && !draft.title.trim() ? "Give the deadline a name." : "")}
        <div className="frow">
          ${field("dle-due", "Due date", html`<input id="dle-due" className="ti" type="date" value=${draft.due} onChange=${e => { setDueTouched(true); set({ due: e.target.value }); }} />`,
            tried && !newDue ? "Choose a due date." : "")}
          ${field("dle-cadence", "Cadence", html`<select id="dle-cadence" className="ti" value=${draft.cadence} onChange=${e => changeCadence(e.target.value)}>
            ${options.map(([k, l]) => html`<option key=${k} value=${k}>${l}</option>`)}</select>`)}
        </div>
        ${preview && html`<div className="note dle-preview" role="status">Next due date will change from ${fmtDate(dl.due)} to ${fmtDate(newDue)}.
          <span className="sub"> ${dl.lastDone ? "Counted from the last completion, " + fmtDate(dl.lastDone) + "." : "Counted from the current due date."}</span></div>`}
        ${field("dle-owner", "Owner", html`<select id="dle-owner" className="ti" value=${draft.ownerId} onChange=${e => set({ ownerId: e.target.value })}>
          <option value="">${"The function's compliance owner" + (f.owner && !f.owner.none ? " (" + f.owner.n + ")" : "")}</option>
          ${chain.length > 0 && html`<optgroup label="This function's Accountability Structure">${chain.map(p => html`<option key=${p.id} value=${String(p.id)}>${p.n}</option>`)}</optgroup>`}
          <optgroup label="Compliance Directory">${others.map(p => html`<option key=${p.id} value=${String(p.id)}>${p.n}</option>`)}</optgroup>
        </select>`)}
        ${field("dle-desc", "Description", html`<textarea id="dle-desc" className="ti" value=${draft.narrative} onChange=${e => set({ narrative: e.target.value })} placeholder="What is due" />`)}
        ${field("dle-reporting", "Reporting requirement", html`<textarea id="dle-reporting" className="ti" value=${draft.reporting} onChange=${e => set({ reporting: e.target.value })} placeholder="What the filing or report must contain" />`)}
        ${!isNew && html`<p className="sub dle-changed">${dl.changedOn
          ? "Last changed " + fmtDate(toDay(dl.changedOn)) + (dl.changedBy ? " by " + dl.changedBy.n : "") + "."
          : "Not changed on the portal yet."}</p>`}
      </div>
      <div className="mft">
        <${Busy} busyKey="dl-edit" className="button button-primary" onClick=${save}><${Icon} n="check" s=${15} />${isNew ? "Add deadline" : "Save changes"}<//>
        <button className="button button-secondary-outline" onClick=${onClose}>Cancel</button>
        ${!isNew && html`<button className="button button-danger-outline" style=${{ marginLeft: "auto" }} onClick=${() => setConfirmDel(true)}><${Icon} n="trash" s=${15} />Delete deadline</button>`}
      </div>
    <//>`}
  <//>`;
}

/* ================================================================
   Accountability Structure and the people picker
   (from portal/src/ui/Ownership.jsx)
   ================================================================ */

/* The Accountability Structure, drawn as tiers down the page: Executive
   Owner, then Unit Owner, then Compliance Owner (the canvas app's order).
   Each tier holds many people, each with a sub-role (Primary or Advisory).
   General Counsel and Support are not tiers here: each has its own card in
   the rail (CounselCard and SupportCard, below). Administrators add, remove
   and re-weight people, then save. A save sends the function's whole
   chain, so each editor carries the others' rows through unchanged; the
   save writes only the difference, deletes only rows the editor showed and
   the person removed, and undoes itself if a step fails (data/ownership.js). Someone not yet in the
   Compliance Directory can be looked up through the find-person flow, or
   entered by hand, and is added to the directory first. */


const ROLE_INFO = {
  [ROLE_EXEC]: { k: "exec", tier: 1, note: "Accountable at the cabinet level." },
  [ROLE_UNIT]: { k: "unit", tier: 2, note: "Runs the obligation inside the unit." },
  [ROLE_COMPLIANCE]: { k: "compliance", tier: 3, note: "Does the work and files the record." },
  [ROLE_SUPPORT]: { k: "support", tier: 0, note: "Helps the owners carry out the obligation." }
};
const CHAIN_KEYS = ["exec", "unit", "compliance", "support"];
const TIER_KEYS = ["exec", "unit", "compliance"];
const ROLE_OF = { exec: ROLE_EXEC, unit: ROLE_UNIT, compliance: ROLE_COMPLIANCE, support: ROLE_SUPPORT };

const chainFrom = f => Object.fromEntries(CHAIN_KEYS.map(k => [k, (f.chain[k] || []).map(r => ({ ...r.person, sub: r.sub || "Primary" }))]));
/* the rows a save writes, from a chain and a counsel list */
const rowsOf = (chain, counsel) => [
  ...CHAIN_KEYS.flatMap(k => (chain[k] || []).map(p => ({ personId: p.id, name: p.n, role: ROLE_OF[k], sub: p.sub }))),
  ...counsel.map(p => ({ personId: p.id, name: p.n, role: ROLE_COUNSEL, sub: "Advisory" }))
];
const counselOf = (f, adapter) => (adapter.counselPerFunction ? f.chain.counsel.map(r => r.person) : []);

/* The edit form's ownership chain, as the canvas app's edit mode has it: one
   list of people, each with a role and sub-role, added from the Compliance
   Directory with a person, role and sub-role dropdown, and removed one by
   one. General Counsel is a separate dropdown with the Advisory sub-role.
   Nothing is written until the record is saved. */
const ownersOf = f => {
  if (!f) return { owners: [], gc: null };
  const c = chainFrom(f);
  return {
    owners: CHAIN_KEYS.flatMap(k => c[k].map(p => ({ ...p, role: ROLE_OF[k] }))),
    gc: f.chain.counsel.length ? f.chain.counsel[0].person : null
  };
};
const ownerRows = ({ owners, gc }) => [
  ...owners.map(p => ({ personId: p.id, name: p.n, role: p.role, sub: p.sub })),
  ...(gc ? [{ personId: gc.id, name: gc.n, role: ROLE_COUNSEL, sub: "Advisory" }] : [])
];
/* a stable key for "did the ownership change", so an unchanged chain is not rewritten */
const ownerKey = o => ownerRows(o).map(r => [r.personId, r.role, r.sub].join("|")).sort().join(";");

/* fallback: the risk area's counsel, shown when the function has none of its own */
function OwnersEditor({ value, onChange, fallback }) {
  const { ds, adapter, flash } = useApp();
  const people = useMemo(() => [...ds.people].sort((a, b) => a.n.localeCompare(b.n)), [ds.people]);
  const roles = adapter.roles.filter(r => ROLE_INFO[r]);
  const [pid, setPid] = useState("");
  const [role, setRole] = useState(roles.includes(ROLE_COMPLIANCE) ? ROLE_COMPLIANCE : roles[0]);
  const [sub, setSub] = useState("Primary");
  const order = r => { const i = roles.indexOf(r); return i < 0 ? roles.length : i; };
  const list = [...value.owners].sort((a, b) => order(a.role) - order(b.role));
  const add = () => {
    const p = people.find(x => String(x.id) === pid);
    if (!p) return;
    if (value.owners.some(x => x.role === role && samePerson(x, p))) { flash(p.n + " already holds this role."); return; }
    onChange({ ...value, owners: [...value.owners, { ...p, role, sub }] });
    setPid("");
  };
  const remove = o => onChange({ ...value, owners: value.owners.filter(x => x !== o) });
  const gcOptions = value.gc && !people.some(p => String(p.id) === String(value.gc.id)) ? [value.gc, ...people] : people;
  return html`<${Fragment}>
    <${Field} label="Ownership chain">
      <div className="own-add">
        <div className="own-person"><label className="flab" htmlFor="fd-own-person">Person</label>
          <select id="fd-own-person" className="ti" value=${pid} onChange=${e => setPid(e.target.value)}>
            <option value="">Select a person</option>
            ${people.map(p => html`<option key=${p.id} value=${String(p.id)}>${p.n}</option>`)}</select></div>
        <div><label className="flab" htmlFor="fd-own-role">Role</label>
          <select id="fd-own-role" className="ti" value=${role} onChange=${e => setRole(e.target.value)}>
            ${roles.map(r => html`<option key=${r}>${r}</option>`)}</select></div>
        <div><label className="flab" htmlFor="fd-own-sub">Sub-role</label>
          <select id="fd-own-sub" className="ti" value=${sub} onChange=${e => setSub(e.target.value)}>
            ${SUBROLES.map(x => html`<option key=${x}>${x}</option>`)}</select></div>
        <button className="button button-secondary button-sm own-addbtn" disabled=${!pid} onClick=${add}><${Icon} n="plus" s=${13} />Add owner</button>
      </div>
      <div className="own-list">
        ${list.length ? list.map((o, i) => html`<div key=${o.role + o.id + i} className=${"own-row " + (ROLE_INFO[o.role] || {}).k}>
          <${Avatar} person=${o} size=${30} />
          <div className="own-row-b"><div className="operson-n">${o.n}</div>
            <div className="operson-r">${o.role} ${"\u00b7"} ${o.sub}</div></div>
          <button className="button button-danger-outline button-sm own-rm" onClick=${() => remove(o)} aria-label=${"Remove " + o.n + " as " + o.role}>Remove</button>
        </div>`) : html`<div className="oempty">Not assigned</div>`}
      </div>
    <//>
    <${Field} label="General Counsel (Advisory)">
      <select id="fd-gc" className="ti" aria-label="General Counsel" value=${value.gc ? String(value.gc.id) : ""} onChange=${e => onChange({ ...value, gc: gcOptions.find(p => String(p.id) === e.target.value) || null })}>
        <option value="">${fallback ? "Risk area default (" + fallback.n + ")" : "Not assigned"}</option>
        ${gcOptions.map(p => html`<option key=${p.id} value=${String(p.id)}>${p.n}</option>`)}</select>
    <//>
  <//>`;
}

function OwnershipChain({ f, admin }) {
  const { adapter, actions, flash } = useApp();
  const roles = useMemo(() => adapter.roles.filter(r => ROLE_INFO[r] && TIER_KEYS.includes(ROLE_INFO[r].k)).map(role => ({ role, ...ROLE_INFO[role] })), [adapter]);
  const [chain, setChain] = useState(() => chainFrom(f));
  const [manage, setManage] = useState(false);
  const [addTo, setAddTo] = useState(null);
  const [dirty, setDirty] = useState(false);
  useEffect(() => { setChain(chainFrom(f)); setManage(false); setAddTo(null); setDirty(false); }, [f]);

  const edit = next => { setChain(next); setDirty(true); };
  const add = (k, p, sub) => {
    if (chain[k].some(x => samePerson(x, p))) { flash(p.n + " already holds this role."); return; }
    edit({ ...chain, [k]: [...chain[k], { ...p, sub: sub || "Primary" }] });
    setAddTo(null);
  };
  const remove = (k, id) => edit({ ...chain, [k]: chain[k].filter(x => String(x.id) !== String(id)) });
  const setSub = (k, id, sub) => edit({ ...chain, [k]: chain[k].map(x => String(x.id) === String(id) ? { ...x, sub } : x) });

  const save = async () => {
    try { await actions.setOwnership(f, rowsOf(chain, counselOf(f, adapter))); setManage(false); setDirty(false); } catch (e) { /* the toast says what failed */ }
  };
  const cancel = () => { setChain(chainFrom(f)); setManage(false); setAddTo(null); setDirty(false); };

  const warn = roles
    .map(r => [r, chain[r.k].filter(p => p.sub === "Primary").length])
    .filter(([, n]) => n > 1).map(([r, n]) => r.role + " has " + n + " Primaries");

  return html`<${Field} label="Accountability structure" right=${admin && (manage
    ? html`<span style=${{ display: "flex", gap: "var(--s-1)" }}>
      <${Busy} busyKey="own" className="button button-primary button-sm" disabled=${!dirty} onClick=${save}><${Icon} n="check" s=${13} />Save chain<//>
      <button className="button button-secondary-outline button-sm" onClick=${cancel}>Cancel</button></span>`
    : html`<button className="button button-secondary-outline button-sm" onClick=${() => { setManage(true); setAddTo(null); }}>
      <${Icon} n="edit" s=${13} />Manage people</button>`)}>
    ${manage && warn.length > 0 && html`<div className="note" style=${{ marginBottom: "var(--s-2)" }}>A role usually has one Primary: ${warn.join("; ")}.</div>`}
    <div className="ochain tiers">
      ${roles.map(r => {
        const list = chain[r.k];
        return html`<section key=${r.k} className=${"orole tier " + r.k}>
          <header className="tier-h">
            <div className="tier-ttl"><span className="orole-t">${r.role}</span>${" "}<span className="orole-n">${list.length} ${list.length === 1 ? "person" : "people"}</span></div>
            <div className="orole-note">${r.note}</div>
          </header>
          <div className="tier-people">
            ${list.length ? list.map(p => html`<${PersonCard} key=${p.id} p=${p} role=${r.role} manage=${manage} onSub=${sub => setSub(r.k, p.id, sub)} onRemove=${() => remove(r.k, p.id)} />`) : html`<div className="oempty">Not assigned</div>`}
            ${manage && (addTo === r.k
              ? html`<${PersonPicker} exclude=${new Set(list.map(p => String(p.id)))} onCancel=${() => setAddTo(null)} onPick=${(p, sub) => add(r.k, p, sub)} />`
              : html`<button className="oadd" onClick=${() => setAddTo(r.k)}>+ Add a person as ${r.role}</button>`)}
          </div>
        </section>`;
      })}
    </div>
  <//>`;
}

/* General Counsel, in the rail. On SharePoint counsel is set per function,
   so administrators can assign, change or remove it here; on Dataverse it
   is set per risk area, so the card only shows it. */
function CounselCard({ f, locked }) {
  const { adapter, actions, adminUi } = useApp();
  const [pick, setPick] = useState(false);
  useEffect(() => { setPick(false); }, [f]);
  const counsel = f.counsel;
  const own = f.chain.counsel.length > 0;
  const canEdit = adminUi && adapter.counselPerFunction && !locked;
  const save = async list => {
    try { await actions.setOwnership(f, rowsOf(chainFrom(f), list), "General Counsel saved."); setPick(false); } catch (e) { /* the toast says what failed */ }
  };
  return html`<div className="rail-card gc">
    <div className="rail-t">Legal questions
      ${canEdit && !pick && html`<button className="gc-edit" onClick=${() => setPick(true)} aria-label=${counsel ? "Change General Counsel" : "Assign General Counsel"}>
        <${Icon} n="edit" s=${12} />${counsel ? "Change" : "Assign"}</button>`}</div>
    ${counsel ? html`<${Fragment}>
      <div className="gc-lede">General Counsel (Advisory) for ${adapter.counselPerFunction ? "this function" : f.topic}. Reach out before responding to a regulator, signing an agreement, or interpreting the statute.</div>
      <div style=${{ display: "flex", gap: "var(--s-2)", alignItems: "flex-start", marginTop: "var(--s-3)" }}>
        <${Avatar} person=${counsel} size=${40} />
        <div style=${{ minWidth: 0 }}>
          <div style=${{ fontWeight: 700, color: "var(--su-blue)", fontSize: "var(--text-sm)", lineHeight: 1.3 }}>${counsel.n}</div>
          ${counsel.t && html`<div style=${{ fontSize: "var(--text-sm)", color: "var(--cm-neutral-280)", marginTop: "var(--s-1)", lineHeight: 1.35 }}>${counsel.t}</div>`}
          ${counsel.u && html`<div style=${{ fontSize: "var(--text-sm)", color: "var(--cm-neutral-280)", marginTop: "var(--s-1)", lineHeight: 1.35 }}>${counsel.u}</div>`}
          ${counsel.l && html`<div style=${{ fontSize: "var(--text-sm)", color: "var(--cm-neutral-280)", marginTop: "var(--s-1)", lineHeight: 1.35 }}>${counsel.l}</div>`}
          ${counsel.e && html`<a href=${"mailto:" + counsel.e} style=${{ fontSize: "var(--text-sm)", display: "block", marginTop: "calc(var(--s-1) + var(--s-1) / 4)" /* 5px */, wordBreak: "break-all" }}>${counsel.e}</a>`}
          ${counsel.ph && html`<a href=${"tel:" + counsel.ph.replace(/[^\d+]/g, "")} style=${{ fontSize: "var(--text-sm)", display: "block", marginTop: "var(--s-1)" }}>${counsel.ph}</a>`}
        </div></div>
      ${counsel.e && !pick && html`<a className="gc-esc" href=${"mailto:" + counsel.e + "?subject=" + encodeURIComponent("Legal question: " + f.name)}>Email a question about this function</a>`}
    <//>` : html`<div className="gc-lede">No General Counsel is assigned to this function yet.</div>`}
    ${pick && html`<div className="gc-pick">
      <${PersonPicker} counsel exclude=${new Set(counsel ? [String(counsel.id)] : [])} actionLabel="Assign" onCancel=${() => setPick(false)} onPick=${p => save([p])} />
      ${own && html`<${Busy} busyKey="own" className="button button-ghost button-sm gc-rm" onClick=${() => save([])}><${Icon} n="trash" s=${13} />Remove General Counsel<//>`}
    </div>`}
  </div>`;
}

/* one person in a role: photo or initials, the name (bold, opening their
   Directory entry), the role and sub-role, then title, unit and email, each
   on its own line. Managing swaps the sub-role for a picker and a remove
   button. */
function PersonCard({ p, role, manage, onSub, onRemove, size = 40 }) {
  return html`<div className="operson">
    <${Avatar} person=${p} size=${size} />
    <div className="operson-b">
      <${DirLink} p=${p} />
      <div className="operson-r">${manage ? role : role + " \u00b7 " + p.sub}</div>
      ${p.t && html`<div className="operson-t">${p.t}</div>`}
      ${p.u && html`<div className="operson-u">${p.u}</div>`}
      ${p.l && html`<div className="operson-u">${p.l}</div>`}
      ${p.e && html`<a className="operson-e" href=${"mailto:" + p.e}>${p.e}</a>`}
      ${p.ph && html`<a className="operson-e" href=${"tel:" + p.ph.replace(/[^\d+]/g, "")}>${p.ph}</a>`}
    </div>
    ${manage && html`<div className="operson-m">
      <select className="ti osub" value=${p.sub} aria-label=${"Sub-role for " + p.n} onChange=${e => onSub(e.target.value)}>
        ${!SUBROLES.includes(p.sub) && html`<option>${p.sub}</option>`}
        ${SUBROLES.map(s => html`<option key=${s}>${s}</option>`)}</select>
      <button className="orm" title=${"Remove " + p.n} aria-label=${"Remove " + p.n} onClick=${onRemove}>${"\u2715"}</button>
    </div>`}
  </div>`;
}

/* Support, in the rail under General Counsel: the same person card, smaller.
   Administrators add, remove and re-weight people here, then save; the save
   carries the tiers and counsel through unchanged. */
function SupportCard({ f, locked }) {
  const { adapter, actions, adminUi, flash } = useApp();
  const [list, setList] = useState(() => chainFrom(f).support);
  const [manage, setManage] = useState(false);
  const [adding, setAdding] = useState(false);
  const [dirty, setDirty] = useState(false);
  const reset = () => { setList(chainFrom(f).support); setManage(false); setAdding(false); setDirty(false); };
  useEffect(reset, [f]);
  if (!adapter.roles.includes(ROLE_SUPPORT) || (!list.length && !adminUi)) return null;

  const edit = next => { setList(next); setDirty(true); };
  const add = (p, sub) => {
    if (list.some(x => samePerson(x, p))) { flash(p.n + " already holds this role."); return; }
    edit([...list, { ...p, sub: sub || "Primary" }]); setAdding(false);
  };
  const save = async () => {
    try { await actions.setOwnership(f, rowsOf({ ...chainFrom(f), support: list }, counselOf(f, adapter)), "Support saved."); setManage(false); setDirty(false); } catch (e) { /* the toast says what failed */ }
  };
  return html`<div className="rail-card support">
    <div className="rail-t">${ROLE_SUPPORT} <span className="orole-n">${list.length} ${list.length === 1 ? "person" : "people"}</span>
      ${adminUi && !manage && !locked && html`<button className="gc-edit" onClick=${() => setManage(true)} aria-label="Manage Support"><${Icon} n="edit" s=${12} />Manage</button>`}</div>
    <div className="gc-lede">${ROLE_INFO[ROLE_SUPPORT].note}</div>
    <div className="sup-people">
      ${list.length ? list.map(p => html`<${PersonCard} key=${p.id} p=${p} role=${ROLE_SUPPORT} manage=${manage} size=${30} onSub=${sub => edit(list.map(x => String(x.id) === String(p.id) ? { ...x, sub } : x))} onRemove=${() => edit(list.filter(x => String(x.id) !== String(p.id)))} />`) : html`<div className="oempty">Not assigned</div>`}
    </div>
    ${manage && html`<div className="gc-pick">
      ${adding
        ? html`<${PersonPicker} exclude=${new Set(list.map(p => String(p.id)))} onCancel=${() => setAdding(false)} onPick=${add} />`
        : html`<button className="oadd" onClick=${() => setAdding(true)}>+ Add a person as ${ROLE_SUPPORT}</button>`}
      <div className="sup-save">
        <${Busy} busyKey="own" className="button button-primary button-sm" disabled=${!dirty} onClick=${save}><${Icon} n="check" s=${13} />Save Support<//>
        <button className="button button-secondary-outline button-sm" onClick=${reset}>Cancel</button>
      </div>
    </div>`}
  </div>`;
}

/* a person's name opens their Directory entry */
function DirLink({ p }) {
  const { go } = useApp();
  if (!p.id) return html`<div className="operson-n">${p.n}</div>`;
  return html`<button className="operson-n linkish" onClick=${() => go("Directory", { person: p.id })} title=${"Open " + p.n + " in the directory"}>${p.n}</button>`;
}

/* pick from the Compliance Directory, or look someone up and add them */
function PersonPicker({ exclude, onPick, onCancel, counsel, subPicker = true, actionLabel }) {
  const { ds, adapter, actions } = useApp();
  const [q, setQ] = useState("");
  const [sub, setSub] = useState("Primary");
  const [hits, setHits] = useState([]);
  const [state, setState] = useState("idle"); // idle | searching | none | found | manual
  const [manual, setManual] = useState({ name: "", email: "" });
  const [adding, setAdding] = useState(false);
  const dir = useMemo(() => {
    if (q.trim().length < 2) return [];
    const t = q.toLowerCase();
    return ds.people.filter(p => !exclude.has(String(p.id)) && (p.n + " " + p.t + " " + p.u + " " + p.e).toLowerCase().includes(t)).slice(0, 5);
  }, [q, exclude, ds.people]);

  const lookup = async () => {
    setState("searching"); setHits([]);
    try {
      const r = await actions.searchPeople(q);
      if (r && r.length) { setHits(r.slice(0, 5)); setState("found"); } else setState("none");
    } catch (e) { setState("none"); }
  };
  const addNew = async p => {
    const existing = ds.people.find(x => x.e && p.email && x.e.toLowerCase() === p.email.toLowerCase());
    if (existing) { onPick(existing, sub); return; }
    setAdding(true);
    try {
      const r = await actions.addPerson(p);
      onPick({ id: r && r.id, n: p.name, t: p.title || "", u: p.unit || "", e: p.email, ph: p.phone || "", l: p.location || "" }, sub);
    } catch (e) { /* the toast says what failed */ } finally { setAdding(false); }
  };
  const validEmail = /^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(manual.email.trim());
  const pickLabel = actionLabel || (counsel ? "Add as counsel" : "Add as " + sub);

  return html`<div className="opick">
    <div className="opick-r">
      <div className="opick-s"><${Icon} n="search" s=${15} />
        <input autoFocus value=${q} onChange=${e => { setQ(e.target.value); setState("idle"); setHits([]); }} placeholder="Search by name or email..." aria-label="Search people" /></div>
      ${subPicker && !counsel && html`<select className="ti osub" value=${sub} onChange=${e => setSub(e.target.value)} aria-label="Sub-role">
        ${SUBROLES.map(s => html`<option key=${s}>${s}</option>`)}</select>`}
      <button className="button button-ghost button-sm" onClick=${onCancel}>Cancel</button>
    </div>

    ${!!dir.length && html`<div className="opick-l">
      <div className="opick-lbl">In the Compliance Directory</div>
      ${dir.map(p => html`<button key=${p.id} className="opick-row" onClick=${() => onPick(p, sub)}>
        <${Avatar} person=${p} size=${28} />
        <div style=${{ minWidth: 0, flex: 1 }}><div className="operson-n">${p.n}</div><div className="operson-t">${[p.t, p.u, p.e].filter(Boolean).join(" · ")}</div></div>
        <span className="opick-add">${pickLabel}</span>
      </button>`)}
    </div>`}

    ${q.trim().length >= 2 && state === "idle" && html`<div className="opick-ad">
      ${!dir.length && html`<div className="sub">No one in the Compliance Directory matches "${q.trim()}".</div>`}
      <div style=${{ display: "flex", gap: "var(--s-1)", flexWrap: "wrap", justifyContent: "center" }}>
        ${adapter.canSearchPeople && html`<button className="button button-secondary-outline button-sm" onClick=${lookup}>Search the university directory</button>`}
        <button className="button button-ghost button-sm" onClick=${() => { setManual({ name: /@/.test(q) ? "" : q.trim(), email: /@/.test(q) ? q.trim() : "" }); setState("manual"); }}>Enter name and email</button>
      </div>
    </div>`}

    ${state === "searching" && html`<div className="opick-ad"><span className="cm-spin" aria-hidden="true"></span><div className="sub">Searching the university directory...</div></div>`}

    ${state === "none" && html`<div className="opick-ad">
      <div className="sub">No match for "${q.trim()}" in the university directory. Check the spelling, or use their <b>@syr.edu</b> address.</div>
      <button className="button button-ghost button-sm" onClick=${() => setState("idle")}>Try again</button>
    </div>`}

    ${state === "found" && html`<div className="opick-ad ok">
      <div className="opick-lbl">From the university directory</div>
      ${hits.map(h => html`<div key=${h.email || h.name} className="opick-row static">
        <${Avatar} person=${{ n: h.name }} size=${32} />
        <div style=${{ minWidth: 0, flex: 1 }}>
          <div className="operson-n">${h.name}</div>
          <div className="operson-t">${[h.title, h.unit].filter(Boolean).join(" · ")}</div>
          <div className="sub">${h.email}${h.netid ? " · NetID " + h.netid : ""}</div>
        </div>
        <button className="button button-primary button-sm" disabled=${adding || !h.email} onClick=${() => addNew(h)}>${adding ? "Adding..." : "Add"}</button>
      </div>`)}
      <div className="sub" style=${{ marginTop: "var(--s-2)" }}>Adding someone creates their Compliance Directory record${counsel ? " and assigns them as counsel" : html`<${Fragment}> and assigns them as <b>${sub}</b><//>`}.</div>
    </div>`}

    ${state === "manual" && html`<div className="opick-ad ok">
      <div className="opick-lbl">New Compliance Directory record</div>
      <div className="frow" style=${{ width: "100%" }}>
        <div><label className="flab" htmlFor="op-name">Full name</label><input id="op-name" className="ti" value=${manual.name} onChange=${e => setManual({ ...manual, name: e.target.value })} /></div>
        <div><label className="flab" htmlFor="op-email">Email</label><input id="op-email" className="ti" value=${manual.email} onChange=${e => setManual({ ...manual, email: e.target.value })} placeholder="netid@syr.edu" /></div>
      </div>
      <button className="button button-primary button-sm" disabled=${adding || !manual.name.trim() || !validEmail} onClick=${() => addNew({ name: manual.name.trim(), email: manual.email.trim() })}>${adding ? "Adding..." : "Add to Compliance Directory"}</button>
    </div>`}
  </div>`;
}

/* ================================================================
   function links editor
   (from portal/src/ui/Links.jsx)
   ================================================================ */

/* A function's additional links on Function Detail: the list under
   Governing statute (Statute and Regulation) and under Syracuse University
   resource (Guidance and SU Resource), and, for administrators, the editor
   that adds, edits, removes and reorders them. data/links.js saves them. */


const safeHref = url => (/^https?:\/\//i.test(String(url || "")) ? url : undefined);

/* the read view: each link as its label, opening in a new tab */
function LinkList({ links }) {
  if (!links.length) return null;
  return html`<ul className="fd-links">${links.map(l => html`<li key=${l.id}>
    ${safeHref(l.url)
      ? html`<a href=${safeHref(l.url)} target="_blank" rel="noopener">${l.label} <${Icon} n="ext" s=${12} style=${{ verticalAlign: -1 }} /></a>`
      : html`<span>${l.label}</span>`}
    <span className="sub">${l.type}</span>
  </li>`)}</ul>`;
}

/* the editor rows for one section. all: the function's links being edited,
   in order; types: the link types this section holds */
let keySeq = 0;
const editableLinks = links => links.map(l => ({ key: "k" + (keySeq++), id: l.id, label: l.label, url: l.url, type: l.type, source: l.source || "" }));

function LinksEditor({ all, onChange, types, tried, idPrefix }) {
  const mine = all.filter(l => types.includes(l.type));
  const put = (key, patch) => onChange(all.map(l => (l.key === key ? { ...l, ...patch } : l)));
  const remove = key => onChange(all.filter(l => l.key !== key));
  /* swap with the next or previous link of this section */
  const move = (key, dir) => {
    const i = mine.findIndex(l => l.key === key), j = i + dir;
    if (j < 0 || j >= mine.length) return;
    const a = all.indexOf(mine[i]), b = all.indexOf(mine[j]);
    const next = [...all];
    [next[a], next[b]] = [next[b], next[a]];
    onChange(next);
  };
  const add = () => onChange([...all, { key: "k" + (keySeq++), id: null, label: "", url: "", type: types[0], source: "" }]);
  return html`<div className="lk-edit">
    <div className="flab" style=${{ marginTop: "calc(var(--s-1) + var(--s-1) / 2)" /* 6px */ }}>Additional links</div>
    ${mine.map((l, i) => {
      const problem = linkProblem(l);
      const show = problem && (tried || l.label || l.url);
      const id = idPrefix + "-" + l.key;
      return html`<div key=${l.key} className=${"lk-row" + (show ? " bad" : "")}>
        <div className="lk-fields">
          <div><label className="flab" htmlFor=${id + "-label"}>Label</label>
            <input id=${id + "-label"} className="ti" value=${l.label} onChange=${e => put(l.key, { label: e.target.value })} placeholder="34 C.F.R. § 668.46" /></div>
          <div><label className="flab" htmlFor=${id + "-url"}>Address</label>
            <input id=${id + "-url"} className="ti" type="url" inputMode="url" value=${l.url} onChange=${e => put(l.key, { url: e.target.value })} placeholder="https://" /></div>
          <div style=${{ flex: "0 0 160px" }}><label className="flab" htmlFor=${id + "-type"}>Type</label>
            <select id=${id + "-type"} className="ti" value=${l.type} onChange=${e => put(l.key, { type: e.target.value })}>
              ${types.map(t => html`<option key=${t} value=${t}>${t}</option>`)}</select></div>
        </div>
        <div className="lk-acts">
          <button type="button" className="button button-ghost button-sm" onClick=${() => move(l.key, -1)} disabled=${i === 0} aria-label=${"Move " + (l.label || "this link") + " up"}><${Icon} n="up" s=${14} /></button>
          <button type="button" className="button button-ghost button-sm" onClick=${() => move(l.key, 1)} disabled=${i === mine.length - 1} aria-label=${"Move " + (l.label || "this link") + " down"}><${Icon} n="up" s=${14} style=${{ transform: "rotate(180deg)" }} /></button>
          <button type="button" className="button button-ghost button-sm" onClick=${() => remove(l.key)} aria-label=${"Remove " + (l.label || "this link")}><${Icon} n="trash" s=${14} />Remove</button>
        </div>
        ${show && html`<p className="lk-problem" role="alert">${problem}</p>`}
      </div>`;
    })}
    <button type="button" className="button button-secondary-outline button-sm" onClick=${add}><${Icon} n="plus" s=${14} />Add link</button>
  </div>`;
}

/* ================================================================
   risk area and domain manager
   (from portal/src/ui/Taxonomy.jsx)
   ================================================================ */

/* Risk areas and domains, in the design's dialog. The rules are the canvas
   app's: a name must be new (a domain's only within its risk area), and a
   risk area or domain that functions still use cannot be deleted, since the
   function would lose its grouping silently. Move the functions first. */


const byName = (a, b) => a.name.localeCompare(b.name);

function TaxonomyManager({ onClose }) {
  const { ds, actions } = useApp();
  const areas = [...ds.topics].sort(byName);
  const [kind, setKind] = useState("Risk area");
  const [name, setName] = useState("");
  const [parent, setParent] = useState("");
  const [confirm, setConfirm] = useState(null);
  const fnCount = (key, id) => ds.fns.filter(f => String(f[key]) === String(id)).length;
  const domainsOf = t => ds.domains.filter(d => String(d.topicId) === String(t.id)).sort(byName);
  const n = name.trim().toLowerCase();
  const parentArea = areas.find(a => String(a.id) === parent);
  const hint = !n ? ""
    : kind === "Domain" && !parentArea ? "Choose the risk area this domain sits under."
      : kind === "Domain" && ds.domains.some(d => d.name.trim().toLowerCase() === n && String(d.topicId) === parent) ? `That domain already exists under ${parentArea.name}.`
        : kind === "Risk area" && areas.some(a => a.name.trim().toLowerCase() === n) ? "That risk area already exists." : "";

  const add = async () => {
    try {
      if (kind === "Domain") await actions.addDomain(name.trim(), parentArea.id);
      else await actions.addRiskArea(name.trim());
      setName("");
    } catch (e) { /* the toast says what failed */ }
  };
  const remove = async () => {
    try {
      if (confirm.kind === "ra") await actions.deleteRiskArea(confirm.item);
      else await actions.deleteDomain(confirm.item);
      setConfirm(null);
    } catch (e) { /* the toast says what failed */ }
  };

  return html`<${Modal} onClose=${onClose} label="Risk areas and domains">
    <${ModalHead} onClose=${onClose} eyebrow="Administrator" title="Manage risk areas and domains" sub=${areas.length + " risk areas · " + ds.domains.length + " domains"} />
    <div className="mbd">
      <div className="cm-panel" style=${{ padding: "var(--s-3)", marginBottom: "var(--s-4)" }}>
        <div className="frow" style=${{ alignItems: "flex-end", marginBottom: 0 }}>
          <div style=${{ flex: "0 0 160px" }}><label className="flab" htmlFor="tax-kind">Add a</label>
            <select id="tax-kind" className="ti" value=${kind} onChange=${e => setKind(e.target.value)}><option>Risk area</option><option>Domain</option></select></div>
          ${kind === "Domain" && html`<div><label className="flab" htmlFor="tax-parent">Risk area this domain sits under</label>
            <select id="tax-parent" className="ti" value=${parent} onChange=${e => setParent(e.target.value)}>
              <option value="">Choose a risk area</option>
              ${areas.map(t => html`<option key=${t.id} value=${String(t.id)}>${t.name}</option>`)}</select></div>`}
          <div><label className="flab" htmlFor="tax-name">${kind === "Domain" ? "Domain name" : "Risk area name"}</label>
            <input id="tax-name" className="ti" value=${name} onChange=${e => setName(e.target.value)} placeholder=${kind === "Domain" ? "New domain name" : "New risk area name"} /></div>
          <div style=${{ flex: "0 0 auto" }}><${Busy} busyKey="tax" className="button button-primary" disabled=${!n || !!hint} onClick=${add}>
            <${Icon} n="plus" s=${15} />${kind === "Domain" ? "Add domain" : "Add risk area"}<//></div>
        </div>
        ${hint && html`<p className="sub" style=${{ marginTop: "var(--s-2)", color: "var(--med)" }}>${hint}</p>`}
      </div>
      ${areas.map(t => {
        const fnN = fnCount("topicId", t.id), doms = domainsOf(t);
        const why = fnN || doms.length ? `Cannot delete ${t.name}. ${fnN ? fnN + " function(s). " : ""}${doms.length ? doms.length + " domain(s). " : ""}Reassign the children first.` : "Delete " + t.name;
        return html`<div key=${t.id} className="cm-panel tax-area" style=${{ padding: "var(--s-3) var(--s-3)", marginBottom: "var(--s-2)" }}>
          <div style=${{ display: "flex", alignItems: "center", gap: "var(--s-2)" }}>
            <div style=${{ flex: 1, minWidth: 0 }}><div className="fname">${t.name}</div>
              <div className="sub">${fnN} function${fnN === 1 ? "" : "s"} ${"·"} ${doms.length} domain${doms.length === 1 ? "" : "s"}</div></div>
            <button className="button button-ghost button-sm" disabled=${fnN > 0 || doms.length > 0} title=${why} onClick=${() => setConfirm({ kind: "ra", item: t })}><${Icon} n="trash" s=${13} />Delete</button>
          </div>
          ${!!doms.length && html`<div style=${{ display: "flex", flexWrap: "wrap", gap: "var(--s-1)", marginTop: "var(--s-2)" }}>
            ${doms.map(d => {
              const dn = fnCount("areaId", d.id);
              return html`<span key=${d.id} className="chip" style=${{ gap: "var(--s-1)" }} title=${dn ? `Cannot delete ${d.name}. ${dn} function(s) under ${t.name} still use it. Reassign them first.` : undefined}>
                ${d.name} <span className="sub">(${dn})</span>
                ${dn === 0 && html`<button className="orm" style=${{ width: 18, height: 18, fontSize: "var(--text-sm)" }} aria-label=${"Delete " + d.name} title=${"Delete " + d.name} onClick=${() => setConfirm({ kind: "dm", item: d })}>${"✕"}</button>`}</span>`;
            })}
          </div>`}
        </div>`;
      })}
    </div>
    <div className="mft"><button className="button button-secondary-outline" style=${{ marginLeft: "auto" }} onClick=${onClose}>Done</button></div>
    ${confirm && html`<${Modal} onClose=${() => setConfirm(null)} size="sm" label="Confirm delete">
      <${ModalHead} onClose=${() => setConfirm(null)} title=${"Delete " + confirm.item.name + "?"} />
      <div className="mbd"><p>No functions use this ${confirm.kind === "ra" ? "risk area" : "domain"}. Deleting it removes it from every picker.</p></div>
      <div className="mft"><${Busy} busyKey="tax" className="button button-danger" onClick=${remove}><${Icon} n="trash" s=${15} />Delete<//>
        <button className="button button-secondary-outline" onClick=${() => setConfirm(null)}>Cancel</button></div>
    <//>`}
  <//>`;
}

/* ================================================================
   No Access
   (from portal/src/ui/NoAccess.jsx)
   ================================================================ */

/* No Access (scr_NoAccess), in the design's panel. An administrator
   previewing another view is told how to get back. */


function NoAccess() {
  const { go, realAdmin, setViewAs } = useApp();
  return html`<div className="page wrap"><div className="cm-panel" style=${{ padding: "var(--s-7) var(--s-5)", textAlign: "center", maxWidth: 720, margin: "0 auto" }}>
    <${Icon} n="shield" s=${38} style=${{ color: "var(--su-gray-light)" }} />
    <div className="eyebrow" style=${{ marginTop: "var(--s-3)" }}>Restricted</div>
    <h2 style=${{ fontFamily: "var(--font-display)", color: "var(--su-blue)", margin: "var(--s-1) 0 var(--s-2)" }}>Administrator access required</h2>
    <p className="sub" style=${{ maxWidth: "52ch", margin: "0 auto" }}>${realAdmin
      ? "You are previewing the matrix as someone without administrator rights. Switch Viewing as back to Admin view to see this screen."
      : "Risk and Reporting is limited to compliance office staff. If you need access, contact the Office of Compliance and Enterprise Risk Management."}</p>
    <div style=${{ display: "flex", gap: "var(--s-2)", justifyContent: "center", marginTop: "var(--s-4)", flexWrap: "wrap" }}>
      ${realAdmin && html`<button className="button button-primary" onClick=${() => setViewAs({ mode: "Admin" })}>Switch to Admin view</button>`}
      <button className="button button-secondary-outline" onClick=${() => go("Home")}>Back to Home</button>
    </div>
  </div></div>`;
}

/* ================================================================
   the page shell: mountPage, page addresses, Back, search
   (from portal/src/ui/shell.js)
   ================================================================ */

/* The page shell. Each Matrix screen is its own Power Pages page now, so
   what the single-page app's App component did once is done here, on every
   page:

   - reads the configuration the Header template writes into
     <div id="cm-config"> (who is signed in, administrator or not, the
     backend and its settings)
   - loads the data (useStore; the browser tab keeps a copy for
     ComplianceMatrix/CacheMinutes, so the next page draws at once)
   - fills the header's View as switch and Gap Tracker count, and the
     footer's "Live data from ..." line
   - draws the Viewing as banner, the Back bar, the screen, the quick
     search, Back to top and the toast
   - turns go("Deadlines") into a page address (PAGES below)

   A page's custom JavaScript calls mountPage() with its screen. */


/* Where each screen lives on the site. These match the page list in
   manual-setup/README.md; change both together. */
const PAGES = {
  Home: "/",
  Functions: "/browse/functions/",
  Deadlines: "/browse/deadlines/",
  Directory: "/browse/directory/",
  "Executive Team": "/executive-team/",
  "Gap Tracker": "/risk/gaps/",
  "Risk Dashboard": "/risk/dashboard/",
  Reports: "/risk/reports/",
  "Flagged Items": "/risk/flags/",
  Definitions: "/definitions/",
  /* the Getting started guide (a new feature) */
  "Getting Started": "/getting-started/",
  Function: "/function/",
  /* the printable summaries (a new feature): ?fn=, ?person= or ?area= */
  Print: "/print/"
};
/* the address of a printable summary: kind is "fn", "person" or "area" */
const printUrl = (kind, id) => PAGES.Print + "?" + kind + "=" + encodeURIComponent(String(id == null ? "" : id));

/* Compliance Functions' filters travel in its address, so Back, a Home
   figure or a shared link opens the same filtered list. */
const blankFilter = { q: "", area: "", domain: "", risk: "", gov: "", status: "", mine: false, lens: "flat", page: 0 };
/* the governing body filter's values: a su_governingbody label, or "none"
   for functions with none recorded */
const GOV_VALUES = ["Federal", "State", "Other", "none"];
function filterFromUrl(search) {
  const qs = new URLSearchParams(search == null ? window.location.search : search);
  return {
    ...blankFilter,
    q: qs.get("q") || "",
    area: qs.get("area") || "",
    domain: qs.get("domain") || "",
    risk: qs.get("risk") || "",
    gov: GOV_VALUES.includes(qs.get("gov")) ? qs.get("gov") : "",
    status: qs.get("status") || "",
    mine: qs.get("mine") === "1",
    lens: qs.get("lens") || "flat",
    page: Number(qs.get("page") || 0) || 0
  };
}
function filterQuery(f) {
  const qs = new URLSearchParams();
  if (f.q) qs.set("q", f.q);
  if (f.area) qs.set("area", f.area);
  if (f.domain) qs.set("domain", f.domain);
  if (f.risk) qs.set("risk", f.risk);
  if (f.gov) qs.set("gov", f.gov);
  if (f.status) qs.set("status", f.status);
  if (f.mine) qs.set("mine", "1");
  if (f.lens && f.lens !== "flat") qs.set("lens", f.lens);
  if (f.page) qs.set("page", String(f.page));
  const s = qs.toString();
  return s ? "?" + s : "";
}

/* the address of a screen; opts as go() takes them */
function pageUrl(screen, opts = {}) {
  if (screen === "Function") {
    if (opts.isNew) return PAGES.Function + "?new=1";
    return PAGES.Function + "?id=" + encodeURIComponent(opts.id);
  }
  const base = PAGES[screen] || PAGES.Home;
  if (screen === "Functions") return base + filterQuery({ ...blankFilter, q: opts.q || "", lens: opts.lens || "flat", ...(opts.filter || {}) });
  if (screen === "Directory" && opts.person != null) return base + "?person=" + encodeURIComponent(opts.person);
  return base;
}

/* Old single-page addresses (#/deadlines, #/functions/<id>,
   #/functions?q=, after /compliance-matrix/ on live) still arrive from
   bookmarks and from calendar invitations. The Home page ("/") sends them
   to the new page. */
const OLD = { definitions: "Definitions", functions: "Functions", deadlines: "Deadlines", directory: "Directory",
  executives: "Executive Team", gaps: "Gap Tracker", risk: "Risk Dashboard", reporting: "Reports", flags: "Flagged Items" };
/* An old #/... link that arrives on a Matrix page opens the page it names.
   Calendar invites link to the page they were sent from plus
   #/functions/<id> (the CM - Add to calendar flow), so Deadlines and the
   other pages forward them too, not only Home. Away from Home only "#/"
   counts, so an ordinary #anchor (Definitions' sections) stays put.
   Returns true when the browser is going to another address. */
function forwardOldLink(screen) {
  const hash = window.location.hash;
  if (screen !== "Home" && !hash.startsWith("#/")) return false;
  const to = oldHashUrl(hash);
  if (!to) return false;
  if (to === window.location.pathname + window.location.search) {
    window.history.replaceState(window.history.state, "", to);
    return false;
  }
  window.location.replace(to);
  return true;
}
function oldHashUrl(hash) {
  const h = String(hash || "").replace(/^#\/?/, "");
  if (!h) return null;
  const [path, query = ""] = h.split("?");
  const parts = path.split("/").filter(Boolean);
  const qs = new URLSearchParams(query);
  if (parts[0] === "functions" && parts[1]) return parts[1] === "new" ? pageUrl("Function", { isNew: true }) : pageUrl("Function", { id: decodeURIComponent(parts[1]) });
  const screen = OLD[parts[0]];
  if (!screen) return null;
  if (screen === "Functions") return pageUrl("Functions", { q: qs.get("q") || "" });
  if (screen === "Directory") return pageUrl("Directory", { person: qs.get("person") == null ? undefined : qs.get("person") });
  return pageUrl(screen);
}

/* where a screen sits, for the Back bar */
const SECTION = s => (BROWSE.some(i => i.screen === s) ? "Browse" : RISK.some(i => i.screen === s) ? "Risk and Reporting" : "");
const TITLE = { Functions: "Compliance Functions", Directory: "Compliance Directory", "Risk Dashboard": "Compliance Risk Dashboard", "Flagged Items": "Flagged for Review", NoAccess: "No access" };

/* a message shown after a write that also moves to another page (for
   example "Function deleted" on the functions list) rides along in the tab */
const FLASH_KEY = "cm-matrix-flash-v1";
function keepFlash(toast) {
  try { if (toast) window.sessionStorage.setItem(FLASH_KEY, JSON.stringify(toast)); } catch (e) { /* storage off: the message is dropped */ }
}
function takeFlash() {
  try {
    const v = window.sessionStorage.getItem(FLASH_KEY);
    window.sessionStorage.removeItem(FLASH_KEY);
    return v ? JSON.parse(v) : null;
  } catch (e) { return null; }
}

const sameSiteReferrer = () => {
  try { return !!document.referrer && new URL(document.referrer).origin === window.location.origin; }
  catch (e) { return false; }
};

/* the shell's moving parts, shared by a page and by the standalone search */
function useShell(store, parentUrl) {
  const toastRef = React.useRef(store.toast);
  toastRef.current = store.toast;
  const leave = useCallback(url => { keepFlash(toastRef.current); window.location.assign(url); }, []);
  const go = useCallback((screen, opts = {}) => leave(pageUrl(screen, opts)), [leave]);
  const openFn = useCallback(f => leave(pageUrl("Function", { id: f.id })), [leave]);
  const newFn = useCallback(() => leave(pageUrl("Function", { isNew: true })), [leave]);
  const back = useCallback(() => {
    if (sameSiteReferrer() && window.history.length > 1) window.history.back();
    else leave(parentUrl || PAGES.Home);
  }, [leave, parentUrl]);
  return { go, openFn, newFn, back };
}

function Loading({ store }) {
  return html`<div className="page wrap" style=${{ paddingTop: "calc(var(--s-7) + var(--s-3))" /* 60px */, paddingBottom: "calc(var(--s-8) + var(--s-4))" /* 80px */, textAlign: "center" }}>
    <span className="cm-spin lg" aria-hidden="true"></span>
    <h2 style=${{ margin: "var(--s-4) 0 var(--s-1)" }}>Loading the Compliance Matrix</h2>
    <p className="sub">Reading from ${store.adapter.label}${store.adapter.name === "sharepoint" ? " through Power Automate. The first load takes a few seconds." : "."}</p>
  </div>`;
}

function LoadError({ store }) {
  const e = store.error || {};
  const hints = [];
  if (store.adapter.name === "sharepoint" && !store.adapter.configured) hints.push("The site setting ComplianceMatrix/Flow/Read is empty, so the page has no flow to read the lists through.");
  if (e.status === 401 || e.status === 403) hints.push(store.adapter.name === "dataverse"
    ? `Your web role has no Read table permission on ${e.table || "one of the Compliance Matrix tables"}, or the site setting Webapi/${e.table || "<table>"}/fields is not exactly ${e.fields || "the list in the migration guide, section 5"} (a value of * is refused).`
    : "Your web role is not allowed to run the read flow. In Power Pages Set up, Cloud flows, add the role to the flow.");
  if (e.status === 404 && store.adapter.name === "dataverse") {
    const t = e.table || "<table>";
    hints.push(`The Web API is not turned on for ${t}. Add the site settings Webapi/${t}/enabled = true and Webapi/${t}/fields = ${e.fields || "the list in the migration guide, section 5"}, then clear the site cache.`);
    if (e.renamed) hints.push(`The site setting ComplianceMatrix/Dataverse/EntitySets names ${t}'s entity set ${e.entitySet}. Delete that setting unless this environment's entity set names differ from the solution's.`);
  } else if (e.status === 404) hints.push("The flow trigger URL in ComplianceMatrix/Flow/Read does not exist.");
  return html`<div className="page wrap" style=${{ paddingTop: "var(--s-7)", paddingBottom: "calc(var(--s-8) + var(--s-4))" /* 80px */ }}>
    <div className="cm-panel" style=${{ padding: "calc(var(--s-6) + var(--s-1)) calc(var(--s-5) + var(--s-1))" /* 36px 28px */, maxWidth: 760, margin: "0 auto" }}>
      <${Icon} n="alert" s=${34} style=${{ color: "var(--high)" }} />
      <h2 style=${{ margin: "var(--s-3) 0 var(--s-1)" }}>The matrix could not be loaded</h2>
      <p>${e.message || String(e)}</p>
      ${!!hints.length && html`<ul style=${{ margin: "var(--s-3) 0 0 var(--s-4)", fontSize: "var(--text-sm)", lineHeight: 1.6 }}>${hints.map(h => html`<li key=${h}>${h}</li>`)}</ul>`}
      <div style=${{ display: "flex", gap: "var(--s-2)", marginTop: "var(--s-4)" }}>
        <button className="button button-primary" onClick=${store.retry}>Try again</button>
        <a className="button button-secondary-outline" href="?backend=sample">Preview with sample data</a>
      </div>
    </div>
  </div>`;
}

const ago = d => {
  if (!d) return "";
  const m = Math.round((Date.now() - d.getTime()) / 60000);
  return m < 1 ? "just now" : m === 1 ? "1 minute ago" : m < 60 ? m + " minutes ago" : "at " + d.toLocaleTimeString([], { hour: "numeric", minute: "2-digit" });
};

/* the footer template's data line: where the data comes from */
function FooterStatus({ store }) {
  const { cfg, adapter, loadedAt, actions } = store;
  if (cfg.backend === "sample") return html`<${Fragment}>Preview with sample records. Nothing you change here is saved.<//>`;
  return html`<${Fragment}>Live data from ${adapter.label}.<br />Loaded ${ago(loadedAt)}. <a href="#" style=${{ display: "inline", color: "var(--cm-blue-50)" }} onClick=${e => { e.preventDefault(); actions.refresh(); }}>Refresh</a><//>`;
}

/* the header template's slots: View as, and the open gaps count */
function HeaderSlots({ store }) {
  const gaps = useVisibleGaps();
  const open = store.ds ? gaps.filter(g => g.open).length : 0;
  useEffect(() => {
    document.querySelectorAll("[data-cm-badge=gaps]").forEach(el => {
      el.textContent = open ? String(open) : "";
      el.hidden = !open;
    });
  }, [open]);
  const slot = document.getElementById("cm-viewas");
  const foot = document.getElementById("cm-footer-status");
  return html`<${Fragment}>
    ${slot && createPortal(html`<${ViewAs} />`, slot)}
    ${foot && store.ds && createPortal(html`<${FooterStatus} store=${store} />`, foot)}
  <//>`;
}

/* the quick search, opened by the header's Search button, Ctrl K or "/"
   (cm-site.js listens for those and calls window.cmSearch) */
function useSearchHook(setPalette) {
  useEffect(() => {
    window.cmSearch = mode => setPalette(p => (mode === "open" ? true : !p));
    /* Search pressed while the page was still starting */
    if (window.cmSearchPending) { delete window.cmSearchPending; setPalette(true); }
    return () => { delete window.cmSearch; };
  }, [setPalette]);
}

/* One bad value on a screen shows this message, with the error, instead of
   leaving the page blank. The header, footer and Back bar stay usable. */
class ScreenBoundary extends React.Component {
  constructor(props) { super(props); this.state = { error: null }; }
  static getDerivedStateFromError(error) { return { error }; }
  componentDidCatch(error, info) { if (window.console) console.error("Compliance Matrix screen error:", error, info && info.componentStack); }
  render() {
    const e = this.state.error;
    if (!e) return this.props.children;
    return html`<div className="wrap" style=${{ padding: "var(--s-7) var(--gutter)" }}><div className="empty" role="alert">
      <h3>This screen could not be shown</h3>
      <p className="sub">Something in the data could not be displayed. Reload the page to try again.</p>
      <p className="sub" style=${{ fontSize: "var(--text-xs)" }}>${String((e && e.message) || e)}</p>
      <button className="button" onClick=${() => window.location.reload()}>Reload</button>
    </div></div>`;
  }
}

function PageShell({ cfg, screen, Body, access, backbar, parentUrl }) {
  const store = useStore(cfg);
  const nav = useShell(store, parentUrl);
  const [palette, setPalette] = useState(false);
  const [topBtn, setTopBtn] = useState(false);
  useSearchHook(setPalette);
  useEffect(() => {
    const sc = () => setTopBtn(window.scrollY > 900);
    window.addEventListener("scroll", sc, { passive: true });
    return () => window.removeEventListener("scroll", sc);
  }, []);
  /* a message left by the previous page */
  const { flash } = store;
  useEffect(() => { const f = takeFlash(); if (f) flash(f.msg, f.tone); }, [flash]);

  const { ds, status, fullAccess, adminUi } = store;
  const ctx = useMemo(() => ({ ...store, ...nav }), [store, nav]);

  /* Access, as the single-page app decided it. The page's own access rule
     already keeps out anyone without the web role; this covers an
     administrator previewing someone else with View as. */
  let allowed = true;
  if (access === "admin") allowed = adminUi;
  if (access === "full") allowed = fullAccess;

  let body;
  if (status === "loading" || !ds) body = status === "error" ? html`<${LoadError} store=${store} />` : html`<${Loading} store=${store} />`;
  else body = allowed ? html`<${ScreenBoundary} key=${screen}><${Body} /><//>` : html`<${NoAccess} />`;

  const toast = store.toast;
  const section = SECTION(screen);
  return html`<${AppCtx.Provider} value=${ctx}>
    <${HeaderSlots} store=${store} />
    ${store.simulating && html`<div className="sim-banner" role="status"><div className="wrap">
      <${Icon} n="users" s=${16} />Viewing as ${store.simulating.person.n} (${store.simulating.role})</div></div>`}
    ${ds && backbar && html`<div className="backbar"><div className="wrap">
      <button className="backbtn" onClick=${nav.back}><${Icon} n="arrow-right" s=${14} style=${{ transform: "rotate(180deg)" }} />Back</button>
      ${section && html`<span className="sub">${section} /</span>`}
      <span className="sub">${TITLE[allowed ? screen : "NoAccess"] || screen}</span>
    </div></div>`}
    <div id="cm-main" className="screen">${body}</div>
    ${palette && ds && html`<${Palette} onClose=${() => setPalette(false)} />`}
    ${topBtn && html`<button className="totop" onClick=${() => window.scrollTo({ top: 0, behavior: "smooth" })} aria-label="Back to top"><${Icon} n="up" s=${18} sw=${2.2} /></button>`}
    ${toast && createPortal(html`<div className=${"cm-toast" + (toast.tone === "error" ? " err" : "")} role="status" aria-live="polite">${toast.msg}</div>`, layerHost())}
  <//>`;
}

function configElement() {
  const el = document.getElementById("cm-config");
  if (!el) throw new Error("The Header template is missing from this page (no #cm-config).");
  return el;
}

/* the site's sign-in page (the Header's Sign in link names it), returning
   to this address */
export function signInUrl() {
  const a = document.querySelector("[data-cm-signin]");
  const base = (a && a.getAttribute("data-cm-signin")) || "/SignIn";
  return base + "?returnUrl=" + encodeURIComponent(window.location.pathname + window.location.search + window.location.hash);
}

function whenReady(fn) {
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", fn, { once: true });
  else fn();
}

/* mountPage({ screen, Body, access, backbar, parentUrl })
     screen     the screen's name, as in PAGES ("Home", "Deadlines", ...)
     Body       the screen's component
     access     "admin" (Flagged for Review) or "full" (Risk Dashboard,
                Reports): who may see it while an administrator uses
                View as; leave out for everyone
     backbar    false on Home and Function Detail, which have their own
     parentUrl  where Back goes when there is no earlier Matrix page */
function mountPage({ screen, Body, access, backbar = true, parentUrl }) {
  whenReady(() => {
    const root = document.getElementById("cm-root");
    if (!root) return;
    /* signed out (the Header writes #cm-config only for a signed-in user):
       go to sign in, and come back here, address and #... included */
    if (!document.getElementById("cm-config")) { window.location.replace(signInUrl()); return; }
    if (forwardOldLink(screen)) return;
    root.classList.add("cm-app");
    const cfg = readConfig(configElement());
    setSiteTimeZone(cfg.timeZone);
    createRoot(root).render(html`<${ScreenBoundary}><${PageShell} cfg=${cfg} screen=${screen} Body=${Body} access=${access} backbar=${backbar} parentUrl=${parentUrl} /><//>`);
  });
}

/* mountLiquidPage({ screen, Live, parentUrl })
   For a page whose content Liquid draws on the server (Compliance
   Functions and the pages after it). The page's markup stays as Liquid
   drew it; this adds what the shell adds on every page: the header's View
   as and Gap Tracker count, the footer's data line, the Viewing as banner
   (into #cm-sim), Back (any [data-cm-back] button), the quick search, Back
   to top and the toast.
     screen     the screen's name, as in PAGES
     Live       the page's own component: it reads the data with useApp()
                and adds the page's behavior to the markup, and the
                personal and administrator parts, through portals. Before
                the data has loaded, useApp().ds is null.
     parentUrl  where Back goes when there is no earlier Matrix page */
function LiquidShell({ cfg, screen, Live, parentUrl }) {
  const store = useStore(cfg);
  const nav = useShell(store, parentUrl);
  const [palette, setPalette] = useState(false);
  const [topBtn, setTopBtn] = useState(false);
  useSearchHook(setPalette);
  useEffect(() => {
    const sc = () => setTopBtn(window.scrollY > 900);
    window.addEventListener("scroll", sc, { passive: true });
    return () => window.removeEventListener("scroll", sc);
  }, []);
  const { flash } = store;
  useEffect(() => { const f = takeFlash(); if (f) flash(f.msg, f.tone); }, [flash]);
  const { back } = nav;
  useEffect(() => {
    const buttons = [...document.querySelectorAll("[data-cm-back]")];
    const onBack = e => { e.preventDefault(); back(); };
    buttons.forEach(b => b.addEventListener("click", onBack));
    return () => buttons.forEach(b => b.removeEventListener("click", onBack));
  }, [back]);
  const ctx = useMemo(() => ({ ...store, ...nav, screen }), [store, nav, screen]);
  const sim = document.getElementById("cm-sim");
  const toast = store.toast;
  return html`<${AppCtx.Provider} value=${ctx}>
    <${HeaderSlots} store=${store} />
    ${store.simulating && sim && createPortal(html`<div className="sim-banner" role="status"><div className="wrap">
      <${Icon} n="users" s=${16} />Viewing as ${store.simulating.person.n} (${store.simulating.role})</div></div>`, sim)}
    ${Live && html`<${ScreenBoundary} key=${screen}><${Live} /><//>`}
    ${palette && store.ds && html`<${Palette} onClose=${() => setPalette(false)} />`}
    ${topBtn && html`<button className="totop" onClick=${() => window.scrollTo({ top: 0, behavior: "smooth" })} aria-label="Back to top"><${Icon} n="up" s=${18} sw=${2.2} /></button>`}
    ${toast && createPortal(html`<div className=${"cm-toast" + (toast.tone === "error" ? " err" : "")} role="status" aria-live="polite">${toast.msg}</div>`, layerHost())}
  <//>`;
}

function mountLiquidPage({ screen, Live, parentUrl }) {
  whenReady(() => {
    const root = document.getElementById("cm-root");
    if (!root) return;
    if (!document.getElementById("cm-config")) { window.location.replace(signInUrl()); return; }
    if (forwardOldLink(screen)) return;
    root.classList.add("cm-app");
    const cfg = readConfig(configElement());
    setSiteTimeZone(cfg.timeZone);
    const host = document.createElement("div");
    host.id = "cm-live";
    root.appendChild(host);
    createRoot(host).render(html`<${ScreenBoundary}><${LiquidShell} cfg=${cfg} screen=${screen} Live=${Live} parentUrl=${parentUrl} /><//>`);
  });
}

/* The quick search on a page that is not a Matrix page (the site's own
   Home, Profile): cm-site.js loads this file and calls openSearch(). */
function SearchOnly({ cfg, onClose }) {
  const store = useStore(cfg);
  const nav = useShell(store);
  const ctx = useMemo(() => ({ ...store, ...nav }), [store, nav]);
  return html`<${AppCtx.Provider} value=${ctx}>
    ${store.ds ? html`<${Palette} onClose=${onClose} />` : null}
  <//>`;
}
let searchRoot = null;
function openSearch() {
  if (window.cmSearch) { window.cmSearch("open"); return; }
  const cfg = readConfig(configElement());
  setSiteTimeZone(cfg.timeZone);
  const host = document.createElement("div");
  document.body.appendChild(host);
  searchRoot = createRoot(host);
  function Host() {
    const [on, setOn] = useState(true);
    useSearchHook(setOn);
    return on ? html`<${SearchOnly} cfg=${cfg} onClose=${() => setOn(false)} />` : null;
  }
  searchRoot.render(html`<${Host} />`);
}

export {
  printUrl,
  AppCtx,
  useApp,
  Icon,
  initials,
  Avatar,
  Risk,
  dueState,
  DuePill,
  useMedia,
  layerHost,
  Modal,
  ModalHead,
  PageHead,
  Field,
  Stat,
  Empty,
  ExtLink,
  bare,
  plural,
  Busy,
  useAddToCalendar,
  BROWSE,
  RISK,
  useVisibleGaps,
  ViewAs,
  Palette,
  useVisibleDeadlines,
  CompletionDialog,
  CompleteButton,
  CADENCES,
  cadenceValue,
  DeadlineEditor,
  ownersOf,
  ownerRows,
  ownerKey,
  OwnersEditor,
  OwnershipChain,
  CounselCard,
  SupportCard,
  PersonPicker,
  LinkList,
  editableLinks,
  LinksEditor,
  TaxonomyManager,
  NoAccess,
  PAGES,
  blankFilter,
  filterFromUrl,
  filterQuery,
  pageUrl,
  oldHashUrl,
  forwardOldLink,
  GOV_VALUES,
  mountPage,
  mountLiquidPage,
  openSearch
};
