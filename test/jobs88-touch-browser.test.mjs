import test from "node:test";
import { spawnSync } from "node:child_process";
import assert from "node:assert/strict";
test("mobile search, vacancy actions and bilingual editing on a touch-enabled viewport", () => {
  const run = spawnSync(process.execPath, ["node_modules/@playwright/test/cli.js", "test", "--config=qa/jobs88-touch-run.config.cjs"],
    { stdio: "inherit", timeout: 175_000 });
  assert.equal(run.error, undefined);
  assert.equal(run.status, 0);
});
