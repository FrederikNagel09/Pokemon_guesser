import assert from "node:assert/strict";
import { existsSync, readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";
import { test } from "node:test";

const root = new URL("..", import.meta.url).pathname;
const source = readFileSync(join(root, "sw.js"), "utf8");
const shell = [...source.matchAll(/^\s+"(\.\/[^"]*)",$/gm)].map((m) => m[1]);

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
