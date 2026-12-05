import test from "node:test";
import { spawnSync } from "node:child_process";
import assert from "node:assert/strict";
test("source cards, résumé search, selected vacancy and tailoring work in Chromium", () => {
  const run = spawnSync(process.execPath, ["node_modules/@playwright/test/cli.js", "test", "--config=qa/jobs87-browser-run.config.cjs"],
    { stdio: "inherit", timeout: 175_000 });
  assert.equal(run.error, undefined);
  assert.equal(run.status, 0);
});
