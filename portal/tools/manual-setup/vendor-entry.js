/* What cm-vendor.js exports. Bundled once from the npm packages by
   make-manual-setup.mjs. */
import React from "react";
import ReactDOM from "react-dom";
import { createRoot } from "react-dom/client";
import htm from "htm";

/* React refuses a style given as a string ("style prop must be an object",
   minified error #62) and the whole page goes blank. html turns a string
   style ("color:red;font-size:12px") into the object React wants, and drops
   any other kind of value, so no value can stop a screen that way. */
const camel = p => (p.startsWith("--") ? p : p.trim().toLowerCase().replace(/-([a-z])/g, (m, c) => c.toUpperCase()));
export function styleObject(v) {
  if (v == null || v === false) return undefined;
  if (typeof v === "object" && !Array.isArray(v)) return v;
  if (typeof v !== "string") return undefined;
  const out = {};
  for (const decl of v.split(";")) {
    const i = decl.indexOf(":");
    if (i > 0) { const k = decl.slice(0, i).trim(); const val = decl.slice(i + 1).trim(); if (k && val) out[camel(k)] = val; }
  }
  return out;
}
function h(type, props, ...children) {
  if (props && "style" in props && (props.style === null || typeof props.style !== "object" || Array.isArray(props.style)))
    props = { ...props, style: styleObject(props.style) };
  return React.createElement(type, props, ...children);
}
export const html = htm.bind(h);
export const { Fragment, createContext, useContext, useState, useEffect, useMemo, useRef, useCallback, useLayoutEffect, useReducer, useId } = React;
export const { createPortal } = ReactDOM;
export { React, ReactDOM, createRoot };
