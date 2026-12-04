/* make-manual-setup.mjs must not overwrite hand edits in manual-setup/:
   the files there are the source of truth. Runs the generator against a
   copy of the folder and its manifest. */
import test from "node:test";
import assert from "node:assert/strict";
import { cpSync, mkdtempSync, readFileSync, writeFileSync, rmSync, appendFileSync } from "node:fs";
import { join, dirname } from "node:path";
import { tmpdir } from "node:os";
import { fileURLToPath } from "node:url";
import { spawnSync } from "node:child_process";

const PORTAL = join(dirname(fileURLToPath(import.meta.url)), "..");
const GEN = join(PORTAL, "tools", "make-manual-setup.mjs");

function copy() {
  const dir = mkdtempSync(join(tmpdir(), "cm-guard-"));
  cpSync(join(PORTAL, "..", "manual-setup"), join(dir, "manual-setup"), { recursive: true });
  cpSync(join(PORTAL, "tools", "manual-setup", "generated.json"), join(dir, "generated.json"));
  return dir;
}
const run = (dir, ...args) => spawnSync(process.execPath, [GEN, "--only=css", ...args], {
  cwd: PORTAL, encoding: "utf8", env: { ...process.env, CM_SETUP_OUT: join(dir, "manual-setup"), CM_SETUP_MANIFEST: join(dir, "generated.json") }
});

test("with --force, a hand-edited file is refused and nothing is written", () => {
  const dir = copy();
  try {
    const css = join(dir, "manual-setup", "web-files", "cm-matrix.css");
    appendFileSync(css, "\n/* a hand edit */\n");
    const before = readFileSync(css, "utf8"), manifest = readFileSync(join(dir, "generated.json"), "utf8");
    const r = run(dir, "--force");
    assert.equal(r.status, 1, r.stdout + r.stderr);
    assert.match(r.stderr, /Nothing written[\s\S]*web-files\/cm-matrix\.css was edited by hand/);
    assert.equal(readFileSync(css, "utf8"), before, "the hand edit is still there");
    assert.equal(readFileSync(join(dir, "generated.json"), "utf8"), manifest, "the manifest is unchanged");
  } finally { rmSync(dir, { recursive: true, force: true }); }
});

test("without --force, an existing file that differs is refused", () => {
  const dir = copy();
  try {
    const css = join(dir, "manual-setup", "web-files", "cm-matrix.css");
    appendFileSync(css, "\n/* a hand edit */\n");
    const r = run(dir);
    assert.equal(r.status, 1);
    assert.match(r.stderr, /Nothing written/);
  } finally { rmSync(dir, { recursive: true, force: true }); }
});

test("a file with no record of being generated is treated as hand-edited", () => {
  const dir = copy();
  try {
    const css = join(dir, "manual-setup", "web-files", "cm-matrix.css");
    appendFileSync(css, "\n/* a hand edit */\n");
    writeFileSync(join(dir, "generated.json"), "{}\n");
    const r = run(dir, "--force");
    assert.equal(r.status, 1);
    assert.match(r.stderr, /has no record of being written by this script/);
  } finally { rmSync(dir, { recursive: true, force: true }); }
});

test("only --discard-hand-edits rewrites a hand-edited file, and it says so", () => {
  const dir = copy();
  try {
    const css = join(dir, "manual-setup", "web-files", "cm-matrix.css");
    appendFileSync(css, "\n/* a hand edit */\n");
    const r = run(dir, "--force", "--discard-hand-edits");
    assert.equal(r.status, 0, r.stderr);
    assert.match(r.stdout, /Hand edits discarded in:\s+web-files\/cm-matrix\.css/);
    assert.ok(!readFileSync(css, "utf8").includes("a hand edit"));
  } finally { rmSync(dir, { recursive: true, force: true }); }
});
