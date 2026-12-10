/* A small fetchxml engine for the mock site's Liquid {% fetchxml %} tag,
   over the mock's Dataverse rows (dv, keyed by entity set) and its schema
   (dv-schema.json). It covers what the preview's Liquid pages use, and
   follows what step 0 found on the real site:

   - <fetch count="n" page="p">: count and page work; top is not read.
   - <entity>, <attribute>, <order attribute descending>, <filter type> with
     <condition attribute operator value> (eq, ne, null, not-null, in,
     not-in, like), nested filters, and <link-entity name from to alias
     link-type> (inner and outer), with their own attributes, filters and
     orders. A root order sorts before a link-entity order.
   - Each result row is what Power Pages hands Liquid: a text, number or
     date as is; a lookup as { id, name, logical_name }; a choice as
     { label, value }, which refuses to print on its own (raw output errors
     on the real site, so a page has to say .label or .value); a link-entity
     attribute under "alias.attribute".
   - Strings sort without regard to case, as Dataverse's collation does.
   - <fetch aggregate="true">: attributes with aggregate="count" or
     "countcolumn" and alias, and attributes with groupby="true" and alias;
     null is a group of its own, as in Dataverse. A grouped lookup comes back
     as { id, name } and a grouped choice as { label, value } (aggregateShape
     "record", the default), or both as the bare value (aggregateShape
     "bare"), since the docs do not say which Power Pages hands Liquid. The
     Liquid pages read either. Self-closing tags are refused here, as the
     Power Pages docs ask (write <attribute ...></attribute>).

   Table permissions are not applied here: the mock's Web API checks them,
   and the pages read the same rows both ways. */

/* ---- a tiny XML reader: elements, attributes, children ---- */
function parseXml(xml) {
  const src = String(xml).replace(/<!--[\s\S]*?-->/g, "").replace(/<\?[\s\S]*?\?>/g, "");
  const root = { name: "#root", attrs: {}, children: [] };
  const stack = [root];
  const re = /<\s*(\/)?\s*([\w:-]+)((?:\s+[\w:-]+\s*=\s*(?:"[^"]*"|'[^']*'))*)\s*(\/)?\s*>/g;
  let m;
  while ((m = re.exec(src))) {
    const [, close, name, attrText, selfClose] = m;
    if (close) {
      const top = stack.pop();
      if (!top || top.name !== name) throw new Error("fetchxml: </" + name + "> does not close <" + (top && top.name) + ">");
      continue;
    }
    const attrs = {};
    for (const a of attrText.matchAll(/([\w:-]+)\s*=\s*(?:"([^"]*)"|'([^']*)')/g)) attrs[a[1]] = unescape(a[2] ?? a[3]);
    const el = { name, attrs, children: [] };
    stack[stack.length - 1].children.push(el);
    if (!selfClose) stack.push(el);
  }
  if (stack.length !== 1) throw new Error("fetchxml: <" + stack[stack.length - 1].name + "> is not closed");
  return root;
}
const unescape = s => s.replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&quot;/g, '"').replace(/&apos;/g, "'").replace(/&amp;/g, "&");
const kids = (el, name) => el.children.filter(c => c.name === name);

/* the text of each <value> under a condition (the reader above keeps only
   elements, so the values are read again from the condition's source) */
function conditionValues(xml) {
  const out = [];
  const re = /<condition\b[^>]*?(?:\/>|>([\s\S]*?)<\/condition>)/g;
  let m;
  while ((m = re.exec(String(xml).replace(/<!--[\s\S]*?-->/g, "")))) out.push([...(m[1] || "").matchAll(/<value>([^<]*)<\/value>/g)].map(v => unescape(v[1].trim())));
  return out;
}

export function makeFetchXml({ dv, schema, aggregateShape = "record" }) {
  const byLogical = schema;
  const tableOf = name => {
    const t = byLogical[name];
    if (!t) throw new Error("fetchxml: no table " + name);
    return t;
  };
  const rowsOf = name => dv[tableOf(name).set] || [];
  const typeOf = (t, col) => (col === t.id ? "Uniqueidentifier" : t.columns[col] || null);

  /* a column's stored value: a lookup is kept as _<col>_value */
  const raw = (t, row, col) => {
    const ty = typeOf(t, col);
    if (ty && ty.startsWith("lookup:")) return row["_" + col + "_value"] ?? null;
    return row[col] ?? null;
  };
  /* what Liquid gets for a column */
  const liquidValue = (t, tableName, row, col) => {
    const ty = typeOf(t, col);
    const v = raw(t, row, col);
    if (v == null) return null;
    if (ty && ty.startsWith("lookup:")) {
      const target = ty.slice(7), tt = byLogical[target];
      const hit = tt && (dv[tt.set] || []).find(r => r[tt.id] === v);
      return { id: v, name: hit ? hit[tt.primaryName] ?? null : null, logical_name: target };
    }
    if (ty === "Choice") {
      const label = ((t.choiceLabels || {})[col] || {})[String(v)] ?? null;
      return { label, value: v, toString() { throw new Error("Liquid error: a choice column (" + tableName + "." + col + ") was output on its own; use .label or .value"); } };
    }
    return v;
  };
  /* a value as sorted: a lookup by its name, a choice by its label */
  const sortKey = v => (v == null ? null : typeof v === "object" ? (v.name ?? v.label ?? v.id ?? null) : v);
  const cmp = (a, b) => {
    if (a == null && b == null) return 0;
    if (a == null) return -1;
    if (b == null) return 1;
    if (typeof a === "number" && typeof b === "number") return a - b;
    if (typeof a === "boolean" || typeof b === "boolean") return Number(a) - Number(b);
    return String(a).localeCompare(String(b), "en", { sensitivity: "base" });
  };

  /* does a row meet a condition (on its own table) */
  const meets = (t, row, c) => {
    const col = c.attrs.attribute, op = c.attrs.operator || "eq";
    if (typeOf(t, col) == null) throw new Error("fetchxml: no column " + col + " on " + c.tableName);
    const v = raw(t, row, col);
    const values = c.values;
    const same = (a, b) => {
      if (a == null) return false;
      if (typeof a === "boolean") return a === (b === "1" || b === "true");
      if (typeof a === "number") return a === Number(b);
      return String(a).toLowerCase() === String(b).toLowerCase();
    };
    switch (op) {
      case "eq": return same(v, c.attrs.value);
      case "ne": case "neq": return v != null && !same(v, c.attrs.value);
      case "null": return v == null;
      case "not-null": return v != null;
      case "in": return values.some(x => same(v, x));
      case "not-in": return v != null && !values.some(x => same(v, x));
      case "like": {
        const re = new RegExp("^" + String(c.attrs.value).replace(/[.*+?^${}()|[\]\\]/g, "\\$&").replace(/%/g, ".*") + "$", "i");
        return v != null && re.test(String(v));
      }
      default: throw new Error("fetchxml: the mock does not know operator " + op);
    }
  };
  /* each condition's table, for messages */
  const prep = (el, tableName) => {
    const walk = f => { for (const c of f.children) { if (c.name === "condition") c.tableName = tableName; else if (c.name === "filter") walk(c); } };
    for (const f of kids(el, "filter")) walk(f);
  };
  const passes = (t, row, f) => {
    const type = f.attrs.type || "and";
    const parts = f.children.filter(c => c.name === "condition" || c.name === "filter")
      .map(c => (c.name === "condition" ? meets(t, row, c) : passes(t, row, c)));
    return type === "or" ? parts.some(Boolean) : parts.every(Boolean);
  };

  /* rows of one entity (or link-entity) with its joins, as
     [{ row, out }] where out holds the Liquid values so far */
  function expand(el, tableName, prefix, parentRow, parentTable) {
    const t = tableOf(tableName);
    let rows = rowsOf(tableName);
    if (parentRow) {
      const from = el.attrs.from, to = el.attrs.to;
      const pv = raw(parentTable, parentRow, to);
      rows = pv == null ? [] : rows.filter(r => { const v = raw(t, r, from); return v != null && String(v).toLowerCase() === String(pv).toLowerCase(); });
    }
    for (const f of kids(el, "filter")) rows = rows.filter(r => passes(t, r, f));
    const attrs = kids(el, "attribute").map(a => a.attrs.name);
    if (kids(el, "all-attributes").length) attrs.push(...Object.keys(t.columns), t.id);
    let out = rows.map(r => {
      const o = {};
      for (const a of attrs) {
        if (typeOf(t, a) == null) throw new Error("fetchxml: no column " + a + " on " + tableName);
        o[prefix + a] = liquidValue(t, tableName, r, a);
      }
      if (!prefix) { o[t.id] = r[t.id]; o.id = r[t.id]; o.logical_name = tableName; }
      return { row: r, out: o, keys: [] };
    });
    /* orders, as sort keys on each row */
    const orders = kids(el, "order").map(o => ({ col: o.attrs.attribute, desc: o.attrs.descending === "true" }));
    out.forEach(x => { x.keys = orders.map(o => ({ v: sortKey(liquidValue(t, tableName, x.row, o.col)), desc: o.desc })); });
    /* joins */
    for (const le of kids(el, "link-entity")) {
      const name = le.attrs.name, alias = (le.attrs.alias || name) + ".";
      const outer = le.attrs["link-type"] === "outer";
      const next = [];
      for (const x of out) {
        const joined = expand(le, name, alias, x.row, t);
        if (joined.length) joined.forEach(j => next.push({ row: x.row, out: { ...x.out, ...j.out }, keys: [...x.keys, ...j.keys] }));
        else if (outer) next.push({ ...x, keys: [...x.keys, ...kids(le, "order").map(() => ({ v: null, desc: false }))] });
      }
      out = next;
    }
    return out;
  }

  /* <fetch aggregate="true">: count per group */
  function aggregate(entity) {
    const tableName = entity.attrs.name, t = tableOf(tableName);
    let rows = rowsOf(tableName);
    for (const f of kids(entity, "filter")) rows = rows.filter(r => passes(t, r, f));
    if (kids(entity, "link-entity").length) throw new Error("fetchxml: the mock's aggregate does not join");
    const attrs = kids(entity, "attribute");
    const groups = attrs.filter(a => a.attrs.groupby === "true"), counts = attrs.filter(a => a.attrs.aggregate);
    for (const a of attrs) {
      if (!a.attrs.alias) throw new Error("fetchxml: an aggregate attribute needs an alias (" + a.attrs.name + ")");
      if (typeOf(t, a.attrs.name) == null) throw new Error("fetchxml: no column " + a.attrs.name + " on " + tableName);
      if (a.attrs.aggregate && !["count", "countcolumn"].includes(a.attrs.aggregate)) throw new Error("fetchxml: the mock does not know aggregate " + a.attrs.aggregate);
    }
    const shape = (a, r) => {
      const v = liquidValue(t, tableName, r, a.attrs.name);
      if (v == null || aggregateShape === "record" || typeof v !== "object") return v;
      return v.id ?? v.value;
    };
    const m = new Map();
    for (const r of rows) {
      const key = JSON.stringify(groups.map(a => raw(t, r, a.attrs.name)));
      if (!m.has(key)) m.set(key, { out: Object.fromEntries(groups.map(a => [a.attrs.alias, shape(a, r)])), rows: [] });
      m.get(key).rows.push(r);
    }
    const out = [...m.values()].map(g => {
      for (const c of counts) g.out[c.attrs.alias] = c.attrs.aggregate === "count" ? g.rows.length : g.rows.filter(r => raw(t, r, c.attrs.name) != null).length;
      return g.out;
    });
    const orders = kids(entity, "order").map(o => o.attrs.alias);
    out.sort((a, b) => { for (const k of orders) { const c = cmp(sortKey(a[k]), sortKey(b[k])); if (c) return c; } return 0; });
    return out;
  }

  return function run(xml) {
    const doc = parseXml(xml);
    const fetch = kids(doc, "fetch")[0];
    if (!fetch) throw new Error("fetchxml: no <fetch>");
    const entity = kids(fetch, "entity")[0];
    if (!entity) throw new Error("fetchxml: no <entity>");
    /* each condition's <value> list, in document order */
    const lists = conditionValues(xml);
    let ix = 0;
    const number = el => { for (const c of el.children) { if (c.name === "condition") c.values = lists[ix++] || []; number(c); } };
    number(doc);
    const prepAll = (el, name) => { prep(el, name); for (const le of kids(el, "link-entity")) prepAll(le, le.attrs.name); };
    prepAll(entity, entity.attrs.name);
    if (fetch.attrs.aggregate === "true") {
      if (/<[^!>][^>]*\/>/.test(String(xml).replace(/<!--[\s\S]*?-->/g, ""))) throw new Error("fetchxml: a self-closing tag; Power Pages asks for <attribute ...></attribute>");
      return aggregate(entity);
    }
    let rows = expand(entity, entity.attrs.name, "", null, null);
    rows.sort((a, b) => {
      for (let i = 0; i < Math.max(a.keys.length, b.keys.length); i++) {
        const ka = a.keys[i], kb = b.keys[i];
        if (!ka || !kb) continue;
        const c = cmp(ka.v, kb.v);
        if (c) return ka.desc ? -c : c;
      }
      return 0;
    });
    const count = Number(fetch.attrs.count || 5000), page = Number(fetch.attrs.page || 1);
    return rows.slice((page - 1) * count, page * count).map(r => r.out);
  };
}
