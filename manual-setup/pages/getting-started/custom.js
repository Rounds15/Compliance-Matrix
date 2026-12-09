/* Getting started: the custom JavaScript of the Power Pages page
   "Getting started" (/getting-started/). Paste into the page's Edit code >
   JavaScript.

   The page copy holds the whole page and its wording (a new feature, not
   on live). This script holds no wording. It:
   - connects the page to the site's shell, so the header's search
     (Ctrl K), View as, the Viewing as banner and the footer's
     "Live data from ..." line work here
   - highlights, in On this page, the section you are reading as you
     scroll (its links are ordinary #links, so they work without it)

   Power Pages runs this as an inline script and may run Liquid over it,
   so it has no import statements (it loads the shared web files with
   import()) and no Liquid markers. */

(async function () {
  "use strict";
  const { useEffect } = await import("/cm-vendor.js");
  const { mountLiquidPage } = await import("/cm-ui.js");

  function GettingStartedLive() {
    useEffect(() => {
      const nav = document.querySelector(".df-nav");
      if (!nav) return undefined;
      const links = [...nav.querySelectorAll("[data-section]")];
      const mark = cur => links.forEach(a => {
        const on = a.dataset.section === cur;
        a.classList.toggle("on", on);
        if (on) a.setAttribute("aria-current", "true"); else a.removeAttribute("aria-current");
      });
      const onScroll = () => {
        let cur = links.length ? links[0].dataset.section : "";
        links.forEach(a => { const el = document.getElementById("gs-" + a.dataset.section); if (el && el.getBoundingClientRect().top < 180) cur = a.dataset.section; });
        mark(cur);
      };
      const onClick = e => { const a = e.target.closest("[data-section]"); if (a) mark(a.dataset.section); };
      onScroll();
      window.addEventListener("scroll", onScroll, { passive: true });
      nav.addEventListener("click", onClick);
      return () => { window.removeEventListener("scroll", onScroll); nav.removeEventListener("click", onClick); };
    }, []);
    return null;
  }

  mountLiquidPage({ screen: "Getting Started", Live: GettingStartedLive, parentUrl: "/" });
})();
