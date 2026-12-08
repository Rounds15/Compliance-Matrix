/* No Access: the custom JavaScript of the Power Pages page "No Access"
   (/no-access/). Paste into the page's Edit code > JavaScript.

   Liquid in the page copy draws the page with both messages. This script,
   as live (portal/src/ui/NoAccess.jsx):
   - shows the message for the viewer: an administrator (previewing the
     matrix as someone else) gets the first, with Switch to Admin view;
     everyone else the second
   - Switch to Admin view sets Viewing as back to Admin view, then opens
     the page they were going to (?ReturnUrl=), if it is on this site
   - Back to Home opens Home

   Power Pages runs this as an inline script and may run Liquid over it,
   so it has no import statements (it loads the shared web files with
   import()) and no Liquid markers. */

(async function () {
  "use strict";
  const { useEffect } = await import("/cm-vendor.js");
  const { useApp, mountLiquidPage } = await import("/cm-ui.js");

  const $ = id => document.getElementById(id);
  /* where they were going: a page of this site only */
  const returnUrl = () => {
    const u = new URLSearchParams(window.location.search).get("ReturnUrl") || "";
    return /^\/(?!\/)/.test(u) && !/^\/no-access\//.test(u) ? u : "";
  };

  function NoAccessLive() {
    const { go, realAdmin, setViewAs } = useApp();
    useEffect(() => {
      document.querySelectorAll("[data-cm-msg]").forEach(s => { s.hidden = (s.dataset.cmMsg === "admin") !== !!realAdmin; });
      $("cm-na-admin").hidden = !realAdmin;
    });
    useEffect(() => {
      const admin = $("cm-na-admin"), home = $("cm-na-home");
      const onAdmin = () => { setViewAs({ mode: "Admin" }); const to = returnUrl(); if (to) window.location.assign(to); };
      const onHome = () => go("Home");
      admin.addEventListener("click", onAdmin); home.addEventListener("click", onHome);
      return () => { admin.removeEventListener("click", onAdmin); home.removeEventListener("click", onHome); };
    }, [go, setViewAs]);
    return null;
  }

  mountLiquidPage({ screen: "NoAccess", Live: NoAccessLive, parentUrl: "/" });
})();
