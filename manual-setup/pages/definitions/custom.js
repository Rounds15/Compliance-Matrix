/* Definitions: the custom JavaScript of the Power Pages page "Definitions"
   (/definitions/). Paste into the page's Edit code > JavaScript.

   Liquid in the page copy draws the whole page, terms included. This
   script adds, as live (portal/src/ui/Definitions.jsx):
   - the four figures under the heading (Compliance functions, Risk areas,
     Domains, Distinct statutes and standards), each opening Compliance
     Functions with the matching lens
   - On this page: the section you are reading is highlighted as you
     scroll, and selecting a section scrolls to it

   Power Pages runs this as an inline script and may run Liquid over it,
   so it has no import statements (it loads the shared web files with
   import()) and no Liquid markers. */

(async function () {
  "use strict";
  const { useEffect } = await import("/cm-vendor.js");
  const { useApp, mountLiquidPage } = await import("/cm-ui.js");

  const sections = () => [...document.querySelectorAll(".df-nav [data-section]")].map(b => b.dataset.section);
  const jump = id => { const el = document.getElementById("df-" + id); if (el) window.scrollTo({ top: el.getBoundingClientRect().top + window.scrollY - 100, behavior: "smooth" }); };

  function DefinitionsLive() {
    const { ds, go } = useApp();

    /* On this page */
    useEffect(() => {
      const nav = document.querySelector(".df-nav");
      const mark = cur => nav.querySelectorAll("[data-section]").forEach(b => {
        const on = b.dataset.section === cur;
        b.classList.toggle("on", on);
        if (on) b.setAttribute("aria-current", "true"); else b.removeAttribute("aria-current");
      });
      const onScroll = () => {
        const ids = sections();
        let cur = ids[0];
        ids.forEach(id => { const el = document.getElementById("df-" + id); if (el && el.getBoundingClientRect().top < 180) cur = id; });
        mark(cur);
      };
      const onClick = e => { const b = e.target.closest("[data-section]"); if (b) jump(b.dataset.section); };
      onScroll();
      window.addEventListener("scroll", onScroll, { passive: true });
      nav.addEventListener("click", onClick);
      return () => { window.removeEventListener("scroll", onScroll); nav.removeEventListener("click", onClick); };
    }, []);

    /* the figures */
    useEffect(() => {
      if (!ds) return undefined;
      const N = { functions: ds.fns.length, areas: ds.topics.length, domains: ds.domains.length,
        statutes: new Set(ds.fns.map(f => f.statute).filter(Boolean)).size };
      document.querySelectorAll("[data-stat]").forEach(s => { s.textContent = String(N[s.dataset.stat]); });
      const box = document.getElementById("cm-df-stats");
      box.hidden = false;
      const onClick = e => {
        const b = e.target.closest("[data-lens]");
        if (b) go("Functions", b.dataset.lens === "flat" ? {} : { lens: b.dataset.lens });
      };
      box.addEventListener("click", onClick);
      return () => box.removeEventListener("click", onClick);
    }, [ds, go]);

    return null;
  }

  mountLiquidPage({ screen: "Definitions", Live: DefinitionsLive, parentUrl: "/" });
})();
