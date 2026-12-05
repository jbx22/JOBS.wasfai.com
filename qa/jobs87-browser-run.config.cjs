const { defineConfig } = require("@playwright/test");
module.exports = defineConfig({
  testDir: ".",
  testMatch: ["vacancy-flow.spec.js", "job-search.spec.js", "resume-journey.spec.js"],
  reporter: "line",
  workers: 2,
  use: { baseURL: "http://127.0.0.1:8787", launchOptions: { executablePath: "/usr/bin/google-chrome" } },
  webServer: { command: "node qa/jobs87-serve.mjs", url: "http://127.0.0.1:8787/app" },
});
