const { defineConfig } = require('@playwright/test');
module.exports = defineConfig({
  testDir: './tests',
  use: { baseURL: 'http://127.0.0.1:4173', browserName: 'chromium' },
  webServer: {
    command: "node -e \"require('http').createServer((req,res)=>{require('fs').createReadStream('index.html').pipe(res)}).listen(4173)\"",
    url: 'http://127.0.0.1:4173',
    reuseExistingServer: !process.env.CI
  }
});
