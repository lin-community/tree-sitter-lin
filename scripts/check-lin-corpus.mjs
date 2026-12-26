#!/usr/bin/env node
// Parse all compiler/, core/, and std/ Lin sources in a local lin checkout
// with the generated tree-sitter parser. Exits non-zero on any ERROR/MISSING node.
import { execFileSync } from "node:child_process";
import { readdirSync, statSync } from "node:fs";
import path from "node:path";

const linRoot = process.argv[2] ?? ".lin-upstream";
const sourceDirs = ["compiler", "core", "std"].map((dir) => path.join(linRoot, dir));
const files = [];

function walk(dir) {
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const fullPath = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      walk(fullPath);
    } else if (entry.isFile() && entry.name.endsWith(".lin")) {
      files.push(fullPath);
    }
  }
}

for (const dir of sourceDirs) {
  let stat;
  try {
    stat = statSync(dir);
  } catch {
    continue;
  }
  if (stat.isDirectory()) walk(dir);
}

if (files.length === 0) {
  console.error(
    `No .lin files found under ${sourceDirs.join(", ")} (pass a Lin checkout path as the first argument).`,
  );
  process.exit(2);
}

files.sort();
console.log(`Parsing ${files.length} Lin source files with tree-sitter...`);
const npx = process.platform === "win32" ? "npx.cmd" : "npx";
execFileSync(npx, ["tree-sitter", "parse", "--quiet", "--stat", ...files], {
  stdio: "inherit",
});
