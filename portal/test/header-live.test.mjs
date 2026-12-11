/* The live site's Header (manual-setup/web-templates/header-live.liquid).
   Live runs on the older Power Pages data model, so its administrators
   query reads adx_webrole and adx_webrole_contact; the preview's Header
   (header.liquid) reads powerpagecomponent. Apart from that query and the
   opening comment, the two files must stay the same, so a change made on
   the preview reaches live in full. */
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";

const T = join(dirname(fileURLToPath(import.meta.url)), "..", "..", "manual-setup", "web-templates");
const preview = readFileSync(join(T, "header.liquid"), "utf8");
const live = readFileSync(join(T, "header-live.liquid"), "utf8");

const FETCH = /\{% fetchxml cm_admins %\}[\s\S]*?\{% endfetchxml %\}/;
const body = s => s.replace(/^\{% comment %\}[\s\S]*?\{% endcomment %\}/, "").replace(FETCH, "");

test("the live Header is the preview Header apart from its opening comment and the administrators query", () => {
  assert.equal(body(live), body(preview), "copy the preview Header's change into header-live.liquid too");
});

test("the live administrators query uses the older data model's web role tables, limited to this website", () => {
  const q = FETCH.exec(live)[0];
  assert.match(q, /<link-entity name="adx_webrole_contact" from="contactid" to="contactid" intersect="true">/);
  assert.match(q, /<link-entity name="adx_webrole" from="adx_webroleid" to="adx_webroleid">/);
  assert.match(q, /<condition attribute="adx_name" operator="eq" value="\{\{ cm_admin_role \| escape \}\}" \/>/);
  assert.match(q, /<condition attribute="adx_websiteid" operator="eq" value="\{\{ website\.id \| escape \}\}" \/>/);
  assert.doesNotMatch(q, /powerpagecomponent|mspp_/);
  /* and the preview's keeps the enhanced data model's */
  assert.match(FETCH.exec(preview)[0], /powerpagecomponent_mspp_webrole_contact/);
});

test("no em dashes in the live Header", () => {
  assert.doesNotMatch(live, /—/);
});
