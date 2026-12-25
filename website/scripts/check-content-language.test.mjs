import assert from "node:assert/strict";
import test from "node:test";
import { findViolations, run } from "./checks/check-content-language.mjs";

const reasons = (file, content, allowlist = []) =>
  findViolations([{ file, content }], allowlist).map((v) => v.reason);

test("the repository's shipped content passes", () => {
  assert.deepEqual(run(), []);
});

test("rejects Japanese in comments, canonical fields, and prose", () => {
  assert.equal(reasons("content/a.yaml", "# 閾値\n").length, 1);
  assert.equal(reasons("content/a.yaml", 'name: "検知"\n').length, 1);
  assert.equal(reasons("content/a.yaml", "name: Sample（v1）\n").length, 1);
  assert.equal(reasons("content/README.md", "name_ja: 検知\n").length, 1);
});

test("allows single-line *_ja fields in YAML and JSON", () => {
  assert.deepEqual(reasons("content/a.yaml", 'name_ja: "検知（基本）"\ndescription_ja: 説明\n'), []);
  assert.deepEqual(reasons("content/a.json", '  "name_ja": "検知",\n'), []);
});

test("a *_ja field does not exempt what surrounds its value", () => {
  assert.equal(reasons("content/a.yaml", 'name_ja: "検知" # 補足\n').length, 1);
  assert.equal(reasons("content/a.json", '{ "name_ja": "検知", "name": "検知" }\n').length, 1);
  assert.equal(reasons("content/a.yaml", "description_ja: |\n  説明\n").length, 1);
});

test("allows only exact allowlisted values and reports stale entries", () => {
  const allowlist = [{ file: "content/list.yaml", text: "山田 太郎" }];
  assert.deepEqual(reasons("content/list.yaml", '- "山田 太郎"\n', allowlist), []);
  assert.equal(reasons("content/list.yaml", '- "山田 太郎"\n- "山田 花子"\n', allowlist).length, 1);
  assert.match(reasons("content/list.yaml", '- "Taro"\n', allowlist)[0], /stale allowlist entry/);
});
