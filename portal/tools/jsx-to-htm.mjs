/* JSX to htm, one file at a time, keeping the source's own layout and
   comments. Used once by make-manual-setup.mjs to turn portal/src into the
   plain browser JavaScript in manual-setup/; after that the manual-setup
   files are edited by hand and this is not run again.

   What it guarantees, so the converted file renders what the JSX rendered:
   - text children get JSX's whitespace rule (lines trimmed and joined with
     one space), written so htm's own trimming leaves the same string
   - HTML entities in JSX text and attribute strings are decoded (htm does
     not decode them)
   - text that htm would read as markup (<, >, `, $, \) goes in ${"..."}
   - <>...</> becomes <${Fragment}>...<//>, so a fragment is still a
     fragment, not an array
   - {/* comments *\/} become <!-- comments --> */

import { parse } from "@babel/parser";

const ENT = { nbsp: " ", amp: "&", lt: "<", gt: ">", quot: '"', apos: "'", middot: "·", hellip: "…", rarr: "→", larr: "←", uarr: "↑", darr: "↓", times: "×", copy: "©", rsquo: "’", lsquo: "‘", ldquo: "“", rdquo: "”", ndash: "–", bull: "•", check: "✓" };
export function decodeEntities(s) {
  return s.replace(/&(#x[0-9a-f]+|#[0-9]+|[a-z]+);/gi, (m, e) => {
    if (e[0] === "#") return String.fromCodePoint(e[1].toLowerCase() === "x" ? parseInt(e.slice(2), 16) : parseInt(e.slice(1), 10));
    if (!(e in ENT)) throw new Error("unknown entity " + m);
    return ENT[e];
  });
}

/* JSX's text rule, as Babel applies it (cleanJSXElementLiteralChild) */
function jsxClean(value) {
  const lines = value.split(/\r\n|\n|\r/);
  let lastNonEmpty = 0;
  lines.forEach((l, i) => { if (/[^ \t]/.test(l)) lastNonEmpty = i; });
  let str = "";
  lines.forEach((line, i) => {
    let t = line.replace(/\t/g, " ");
    if (i !== 0) t = t.replace(/^[ ]+/, "");
    if (i !== lines.length - 1) t = t.replace(/[ ]+$/, "");
    if (t) { if (i !== lastNonEmpty) t += " "; str += t; }
  });
  return str;
}

const needsExpr = s => /[<>`$\\]/.test(s);

export function jsxToHtm(code, { file = "" } = {}) {
  const ast = parse(code, { sourceType: "module", plugins: ["jsx"] });
  let usesFragment = false;
  let usesHtml = false;

  const isJsx = n => n && (n.type === "JSXElement" || n.type === "JSXFragment");
  /* the outermost JSX nodes under n */
  function outer(n, acc = []) {
    if (!n || typeof n.type !== "string") return acc;
    if (isJsx(n)) { acc.push(n); return acc; }
    for (const k of Object.keys(n)) {
      if (k === "loc" || k === "start" || k === "end" || k === "leadingComments" || k === "trailingComments" || k === "innerComments" || k === "extra") continue;
      const v = n[k];
      if (Array.isArray(v)) v.forEach(c => c && typeof c.type === "string" && outer(c, acc));
      else if (v && typeof v.type === "string") outer(v, acc);
    }
    return acc;
  }
  /* source text of [start, end) with every JSX node inside replaced */
  function rewrite(start, end, nodes) {
    let out = "", at = start;
    for (const n of nodes.sort((a, b) => a.start - b.start)) {
      if (n.start < start || n.end > end) continue;
      out += code.slice(at, n.start) + tagged(n);
      at = n.end;
    }
    return out + code.slice(at, end);
  }
  const expr = e => rewrite(e.start, e.end, outer(e));

  function name(n) {
    if (n.type === "JSXIdentifier") return { s: n.name, comp: /^[A-Z]/.test(n.name) || n.name.includes(".") };
    if (n.type === "JSXMemberExpression") return { s: name(n.object).s + "." + n.property.name, comp: true };
    throw new Error(file + ": unsupported tag " + n.type);
  }
  function attrs(list) {
    return list.map(a => {
      if (a.type === "JSXSpreadAttribute") return " ..." + "${" + expr(a.argument) + "}";
      const nm = a.name.type === "JSXNamespacedName" ? a.name.namespace.name + ":" + a.name.name.name : a.name.name;
      if (a.value == null) return " " + nm;
      if (a.value.type === "StringLiteral") {
        const v = decodeEntities(a.value.extra ? a.value.extra.raw.slice(1, -1) : a.value.value);
        return needsExpr(v) || v.includes('"') ? ` ${nm}=\${${JSON.stringify(v)}}` : ` ${nm}="${v}"`;
      }
      if (a.value.type === "JSXExpressionContainer") return ` ${nm}=\${${expr(a.value.expression)}}`;
      if (isJsx(a.value)) return ` ${nm}=\${${tagged(a.value)}}`;
      throw new Error(file + ": unsupported attribute value " + a.value.type);
    }).join("");
  }
  function children(list) {
    return list.map(c => {
      if (c.type === "JSXText") {
        const raw = c.value;
        const clean = decodeEntities(jsxClean(raw));
        if (!clean) return /\n/.test(raw) ? raw : "";
        /* keep the source's line breaks at the edges; htm trims exactly those */
        const lead = (raw.match(/^\s*\n\s*/) || [""])[0];
        const trail = (raw.match(/\s*\n\s*$/) || [""])[0];
        if (needsExpr(clean)) return lead + "${" + JSON.stringify(clean) + "}" + trail;
        return lead + clean + trail;
      }
      if (c.type === "JSXExpressionContainer") {
        if (c.expression.type === "JSXEmptyExpression") {
          const cm = (c.expression.innerComments || []).map(x => x.value.trim()).join(" ");
          return cm ? "<!-- " + cm.replace(/-->/g, "- ->") + " -->" : "";
        }
        return "${" + expr(c.expression) + "}";
      }
      if (c.type === "JSXSpreadChild") return "${" + expr(c.expression) + "}";
      return markup(c);
    }).join("");
  }
  function markup(n) {
    if (n.type === "JSXFragment") {
      usesFragment = true;
      return "<${Fragment}>" + children(n.children) + "<//>";
    }
    const o = n.openingElement;
    const t = name(o.name);
    const open = t.comp ? "<${" + t.s + "}" : "<" + t.s;
    if (t.s === "React.Fragment") usesFragment = usesFragment || false;
    if (o.selfClosing) return open + attrs(o.attributes) + " />";
    return open + attrs(o.attributes) + ">" + children(n.children) + (t.comp ? "<//>" : "</" + t.s + ">");
  }
  function tagged(n) { usesHtml = true; return "html`" + markup(n) + "`"; }

  const out = rewrite(0, code.length, outer(ast.program));
  return { code: out, usesHtml, usesFragment };
}
