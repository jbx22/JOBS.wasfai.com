import test from "node:test";
import { spawnSync } from "node:child_process";
import assert from "node:assert/strict";

test("the browser preserves the existing vacancy layout and passes the application flows", () => {
  const run = spawnSync(process.execPath, ["node_modules/@playwright/test/cli.js", "test", "--config=qa/jobs86-browser-run.config.cjs"],
    { encoding: "utf8", stdio: "inherit", timeout: 110_000 });
  assert.equal(run.error, undefined);
  assert.equal(run.status, 0);
});
