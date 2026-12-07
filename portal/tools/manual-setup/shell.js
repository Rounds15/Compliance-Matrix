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

import { html, Fragment, createRoot } from "/cm-vendor.js";
import React, { useCallback, useEffect, useMemo, useState } from "react";
import { createPortal } from "react-dom";
import { AppCtx, Icon, layerHost } from "./parts.jsx";
import { ViewAs, useVisibleGaps, BROWSE, RISK } from "./Header.jsx";
import { Palette } from "./Palette.jsx";
import { NoAccess } from "./NoAccess.jsx";
import { readConfig } from "../config.js";
import { useStore } from "../data/store.js";
import { setSiteTimeZone } from "../lib/dates.js";

/* Where each screen lives on the site. These match the page list in
   manual-setup/README.md; change both together. */
export const PAGES = {
  Home: "/",
  Functions: "/browse/functions/",
  Deadlines: "/browse/deadlines/",
  Directory: "/browse/directory/",
  "Executive Team": "/executive-team/",
  "Gap Tracker": "/risk/gaps/",
  "Risk Dashboard": "/risk/dashboard/",
  Reporting: "/risk/reporting/",
  "Flagged Items": "/risk/flags/",
  Definitions: "/definitions/",
  NoAccess: "/no-access/",
  Function: "/function/"
};

/* Compliance Functions' filters travel in its address, so Back, a Home
   figure or a shared link opens the same filtered list. */
export const blankFilter = { q: "", area: "", domain: "", risk: "", status: "", mine: false, lens: "flat", page: 0 };
export function filterFromUrl(search) {
  const qs = new URLSearchParams(search == null ? window.location.search : search);
  return {
    ...blankFilter,
    q: qs.get("q") || "",
    area: qs.get("area") || "",
    domain: qs.get("domain") || "",
    risk: qs.get("risk") || "",
    status: qs.get("status") || "",
    mine: qs.get("mine") === "1",
    lens: qs.get("lens") || "flat",
    page: Number(qs.get("page") || 0) || 0
  };
}
export function filterQuery(f) {
  const qs = new URLSearchParams();
  if (f.q) qs.set("q", f.q);
  if (f.area) qs.set("area", f.area);
  if (f.domain) qs.set("domain", f.domain);
  if (f.risk) qs.set("risk", f.risk);
  if (f.status) qs.set("status", f.status);
  if (f.mine) qs.set("mine", "1");
  if (f.lens && f.lens !== "flat") qs.set("lens", f.lens);
  if (f.page) qs.set("page", String(f.page));
  const s = qs.toString();
  return s ? "?" + s : "";
}

/* the address of a screen; opts as go() takes them */
export function pageUrl(screen, opts = {}) {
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
  executives: "Executive Team", gaps: "Gap Tracker", risk: "Risk Dashboard", reporting: "Reporting", flags: "Flagged Items" };
export function oldHashUrl(hash) {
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
  return html`<div className="page wrap" style=${{ paddingTop: 60, paddingBottom: 80, textAlign: "center" }}>
    <span className="cm-spin lg" aria-hidden="true"></span>
    <h2 style=${{ margin: "16px 0 6px" }}>Loading the Compliance Matrix</h2>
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
  return html`<div className="page wrap" style=${{ paddingTop: 48, paddingBottom: 80 }}>
    <div className="cm-panel" style=${{ padding: "36px 28px", maxWidth: 760, margin: "0 auto" }}>
      <${Icon} n="alert" s=${34} style=${{ color: "var(--high)" }} />
      <h2 style=${{ margin: "12px 0 6px" }}>The matrix could not be loaded</h2>
      <p>${e.message || String(e)}</p>
      ${!!hints.length && html`<ul style=${{ margin: "12px 0 0 18px", fontSize: 14, lineHeight: 1.6 }}>${hints.map(h => html`<li key=${h}>${h}</li>`)}</ul>`}
      <div style=${{ display: "flex", gap: 8, marginTop: 18 }}>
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
                Reporting): who may see it while an administrator uses
                View as; leave out for everyone
     backbar    false on Home and Function Detail, which have their own
     parentUrl  where Back goes when there is no earlier Matrix page */
export function mountPage({ screen, Body, access, backbar = true, parentUrl }) {
  whenReady(() => {
    const root = document.getElementById("cm-root");
    if (!root) return;
    /* signed out (the Header writes #cm-config only for a signed-in user):
       go to sign in, and come back here, address and #... included */
    if (!document.getElementById("cm-config")) { window.location.replace(signInUrl()); return; }
    if (screen === "Home") {
      const to = oldHashUrl(window.location.hash);
      if (to) { window.location.replace(to); return; }
    }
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

export function mountLiquidPage({ screen, Live, parentUrl }) {
  whenReady(() => {
    const root = document.getElementById("cm-root");
    if (!root) return;
    if (!document.getElementById("cm-config")) { window.location.replace(signInUrl()); return; }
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
export function openSearch() {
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
