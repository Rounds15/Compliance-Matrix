/* cm-site.js: the header's behaviour, on every page of the preview site
   (CM Site Header loads it). Plain JavaScript, no framework, not a module.

   - menus (Browse, Risk and Reporting, your name): open on click, close on
     Escape or a click outside, arrow keys move inside them
   - the phone menu (the button at the right of the masthead)
   - Search: the header and footer buttons, Ctrl K (Cmd K on a Mac) or "/"
     outside a text box. On a Matrix page it opens that page's quick
     search; on any other page it loads /cm-ui.js and opens the same
     search on its own.

   Never write the text "<" + "script" in this file: Power Pages would add
   a nonce to it. The check script fails if it appears. */

(function () {
  "use strict";
  var util = document.getElementById("cmh");
  if (!util || util.getAttribute("data-ready")) return;
  util.setAttribute("data-ready", "1");

  var toggles = Array.prototype.slice.call(document.querySelectorAll("[data-cmh-toggle]"));
  var hamb = document.getElementById("cmh-hamb");
  var drawer = document.getElementById("cmh-drawer");

  /* ---- menus ---- */
  function panelOf(t) { return document.getElementById(t.getAttribute("data-cmh-toggle")); }
  function close(except) {
    toggles.forEach(function (t) {
      if (t === except) return;
      t.setAttribute("aria-expanded", "false");
      var p = panelOf(t); if (p) p.hidden = true;
    });
  }
  function open(t, focusFirst) {
    close(t);
    t.setAttribute("aria-expanded", "true");
    var p = panelOf(t); if (!p) return;
    p.hidden = false;
    if (focusFirst) { var a = p.querySelector("a"); if (a) a.focus(); }
  }
  toggles.forEach(function (t) {
    t.addEventListener("click", function () {
      if (t.getAttribute("aria-expanded") === "true") close(); else open(t, false);
    });
    t.addEventListener("keydown", function (e) {
      if (e.key === "ArrowDown") { e.preventDefault(); open(t, true); }
    });
    var p = panelOf(t);
    if (p) p.addEventListener("keydown", function (e) {
      var links = Array.prototype.slice.call(p.querySelectorAll("a"));
      var i = links.indexOf(document.activeElement);
      if (e.key === "ArrowDown") { e.preventDefault(); (links[i + 1] || links[0]).focus(); }
      else if (e.key === "ArrowUp") { e.preventDefault(); if (i <= 0) { close(); t.focus(); } else links[i - 1].focus(); }
      else if (e.key === "Escape") { e.preventDefault(); close(); t.focus(); }
    });
  });
  document.addEventListener("mousedown", function (e) {
    if (!e.target.closest || !e.target.closest("[data-cmh-menu]")) close();
  });

  /* ---- phone menu ---- */
  var MENU = "M4 7h16M4 12h16M4 17h16";
  var CROSS = "M6 6l12 12M18 6 6 18";
  function setDrawer(on) {
    if (!hamb || !drawer) return;
    drawer.hidden = !on;
    hamb.setAttribute("aria-expanded", on ? "true" : "false");
    var path = hamb.querySelector("path");
    if (path) path.setAttribute("d", on ? CROSS : MENU);
  }
  if (hamb) hamb.addEventListener("click", function () { setDrawer(hamb.getAttribute("aria-expanded") !== "true"); });
  document.addEventListener("keydown", function (e) {
    if (e.key === "Escape") { close(); setDrawer(false); }
  });

  /* ---- search ---- */
  function search(mode) {
    setDrawer(false); close();
    if (window.cmSearch) { window.cmSearch(mode); return; }
    /* a Matrix page that is still starting: its shell opens the search */
    if (document.getElementById("cm-root")) { window.cmSearchPending = true; return; }
    /* signed out there is no data to search */
    if (!document.getElementById("cm-config")) { window.location.href = "/compliance-matrix/"; return; }
    import("/cm-ui.js").then(function (m) { m.openSearch(); }).catch(function (err) {
      if (window.console) console.error(err);
    });
  }
  Array.prototype.forEach.call(document.querySelectorAll("[data-cmh-find]"), function (b) {
    b.addEventListener("click", function () { search("open"); });
  });
  document.addEventListener("keydown", function (e) {
    var tag = (e.target && e.target.tagName) || "";
    var typing = /^(INPUT|TEXTAREA|SELECT)$/.test(tag) || (e.target && e.target.isContentEditable);
    if ((e.key === "k" || e.key === "K") && (e.ctrlKey || e.metaKey)) { e.preventDefault(); search("toggle"); }
    else if (e.key === "/" && !typing && !e.ctrlKey && !e.metaKey) { e.preventDefault(); search("open"); }
  });
})();
