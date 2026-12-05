const { defineConfig } = require("@playwright/test");
module.exports = defineConfig({
  testDir: ".",
  testMatch: ["vacancy-flow.spec.js"],
  reporter: "line",
  workers: 1,
  use: { launchOptions: { executablePath: "/usr/bin/google-chrome" } },
});
