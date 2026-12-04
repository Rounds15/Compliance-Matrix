/* What cm-vendor.js exports. Bundled once from the npm packages by
   make-manual-setup.mjs. */
import React from "react";
import ReactDOM from "react-dom";
import { createRoot } from "react-dom/client";
import htm from "htm";

export const html = htm.bind(React.createElement);
export const { Fragment, createContext, useContext, useState, useEffect, useMemo, useRef, useCallback, useLayoutEffect, useReducer, useId } = React;
export const { createPortal } = ReactDOM;
export { React, ReactDOM, createRoot };
