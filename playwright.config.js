const { defineConfig } = require('@playwright/test');

module.exports = defineConfig({
  testDir: './tests',
  testMatch: '**/*.spec.js',
  timeout: 30000,
  fullyParallel: true,
  reporter: [['list']],
  use: {
    trace: 'retain-on-failure'
  }
});
