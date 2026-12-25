#!/usr/bin/env node
// Check: shipped configuration under content/ and the Helm chart under
// deploy/helm/ are operator-facing and English-canonical, but sit outside
// docs/, so check-en-language never sees them.
//
// Japanese is allowed only in:
//   - single-line `*_ja` fields in YAML/JSON (localized display text), and
//   - exact quoted values listed in website/docs-lint/content-jp-allowlist.json
//     (screening-list names and aliases, which are matching data, not prose).
//
// An allowlist entry that no longer matches is itself a failure, and so is
// finding no files to scan: either would mean the gate silently guards nothing.
//
// Run: node website/scripts/checks/check-content-language.mjs

import { readFileSync } from "node:fs";
import path from "node:path";
import { DOCS_LINT_DIR, REPO_ROOT, readJson, sortViolations, walk } from "./lib.mjs";

const ALLOWLIST_PATH = path.join(DOCS_LINT_DIR, "content-jp-allowlist.json");
export const CONTENT_ROOTS = ["content", "deploy/helm"];

// Wider than lib.mjs's JP_CHAR_RE: full-width punctuation alone is also drift.
const CJK_RE = /[\u3000-\u30ff\u3400-\u9fff\uf900-\ufaff\uff00-\uffef]/;
const DATA_FILE_RE = /\.(ya?ml|json)$/;
// The value must be on the same line, and a trailing YAML comment is not part
// of it. Block scalars (`|`, `>`) are not exempt: their body is scanned.
const JA_FIELD_RE = /^(\s*(?:- )?"?[a-z0-9_]+_ja"?\s*:\s*)("(?:[^"\\]|\\.)*"|'(?:[^']|'')*'|[^\s#"'][^#]*)/;

/** Violations for in-memory files: `[{ file, content }]` plus the allowlist. */
export function findViolations(files, allowlist) {
  const violations = [];
  const usedEntries = new Set();

  for (const { file, content } of files) {
    const entries = allowlist
      .map((entry, index) => ({ ...entry, index }))
      .filter((entry) => entry.file === file);

    content.split("\n").forEach((line, i) => {
      let masked = DATA_FILE_RE.test(file) ? line.replace(JA_FIELD_RE, "$1") : line;
      for (const { text, index } of entries) {
        const quoted = `"${text}"`;
        if (masked.includes(quoted)) {
          usedEntries.add(index);
          masked = masked.split(quoted).join('""');
        }
      }
      if (CJK_RE.test(masked)) {
        violations.push({
          file,
          reason: `Japanese text at line ${i + 1} (near "${line.trim().slice(0, 60)}")`,
        });
      }
    });
  }

  allowlist.forEach((entry, index) => {
    if (!usedEntries.has(index)) {
      violations.push({
        file: entry.file,
        reason: `stale allowlist entry: "${entry.text}" no longer found in file`,
      });
    }
  });

  return sortViolations(violations);
}

export function run() {
  const files = [];
  const violations = [];
  for (const root of CONTENT_ROOTS) {
    const paths = walk(path.join(REPO_ROOT, root));
    if (paths.length === 0) {
      violations.push({ file: root, reason: "no files to scan; update CONTENT_ROOTS" });
    }
    for (const rel of paths) {
      files.push({
        file: `${root}/${rel}`,
        content: readFileSync(path.join(REPO_ROOT, root, rel), "utf8"),
      });
    }
  }
  return sortViolations([...violations, ...findViolations(files, readJson(ALLOWLIST_PATH, []))]);
}

function main() {
  const violations = run();
  if (violations.length === 0) {
    console.log("check-content-language: PASS");
    process.exit(0);
  }
  console.log(`check-content-language: FAIL (${violations.length} violation(s))`);
  for (const v of violations) {
    console.log(`  ${v.file}: ${v.reason}`);
  }
  process.exit(1);
}

if (import.meta.url === `file://${process.argv[1]}`) {
  main();
}
