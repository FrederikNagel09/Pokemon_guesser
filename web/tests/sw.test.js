import assert from "node:assert/strict";
import { existsSync, readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";
import { test } from "node:test";
import { GENERATIONS } from "../js/config.js";

const root = new URL("..", import.meta.url).pathname;
const source = readFileSync(join(root, "sw.js"), "utf8");
// Parse the whole array, so a missing comma or two entries on one line can't be skipped silently
const block = source.match(/const SHELL = (\[[\s\S]*?\]);/)[1];
const shell = JSON.parse(block.replace(/,\s*\]$/, "]"));

/**
 * List files under a web/ subfolder recursively.
 * @param {string} dir Folder relative to web/.
 * @returns {string[]} Paths like "./js/main.js".
 */
function walk(dir) {
  return readdirSync(join(root, dir), { withFileTypes: true }).flatMap((e) =>
    e.isDirectory() ? walk(`${dir}/${e.name}`) : [`./${dir}/${e.name}`],
  );
}

test("every precached file exists", () => {
  for (const path of shell) assert.ok(existsSync(join(root, path)), `${path} missing`);
});

test("all css and js files are precached", () => {
  for (const path of [...walk("css"), ...walk("js")]) assert.ok(shell.includes(path), `${path} not in SHELL`);
});

test("manifest icons exist", () => {
  const manifest = JSON.parse(readFileSync(join(root, "manifest.webmanifest"), "utf8"));
  for (const icon of manifest.icons) assert.ok(existsSync(join(root, icon.src)), `${icon.src} missing`);
});

test("SHELL has no duplicates", () => {
  const dupes = shell.filter((path, i) => shell.indexOf(path) !== i);
  assert.deepEqual(dupes, []);
});

test("every generation file is precached", () => {
  for (const n of GENERATIONS) assert.ok(shell.includes(`./data/gen${n}.json`), `gen${n}.json not in SHELL`);
});

test("SHELL entries are indented consistently", () => {
  const lines = block.split("\n").slice(1, -1);
  for (const line of lines) assert.match(line, /^ {4}"\.\/[^"]*",$/, `bad SHELL line: ${JSON.stringify(line)}`);
});
