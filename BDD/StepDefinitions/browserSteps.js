const { Given } = require('@cucumber/cucumber');
const browserConfig = require('../../tests/Config/browserConfig');

Given('I am using the configured browser', async function () {
  const expectedBrowser = process.env.BROWSER || browserConfig.defaultBrowser;
  const actualBrowser = this.browser.browserType().name();

  if (actualBrowser !== expectedBrowser) {
    throw new Error(
      `Expected ${expectedBrowser}, but the scenario is running in ${actualBrowser}.`
    );
  }
});
