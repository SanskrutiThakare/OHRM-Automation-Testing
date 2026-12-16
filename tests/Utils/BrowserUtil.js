const { chromium, firefox, webkit } = require('playwright');
const browserConfig = require('../Config/browserConfig');

const browserTypes = {
  chromium,
  firefox,
  webkit,
};

async function launchBrowser(browserName = process.env.BROWSER || browserConfig.defaultBrowser) {
  const browser = browserConfig.browsers[browserName];
  const browserType = browserTypes[browserName];

  if (!browser || !browserType) {
    throw new Error(
      `Unsupported browser "${browserName}". Choose chromium, firefox, or webkit.`
    );
  }

  const launchOptions = {
    headless: process.env.PLAYWRIGHT_HEADLESS !== 'false',
  };
  const channel = browserName === 'chromium'
    ? process.env.PLAYWRIGHT_BROWSER_CHANNEL || browser.channel
    : undefined;

  if (channel) launchOptions.channel = channel;

  return browserType.launch(launchOptions);
}

module.exports = { launchBrowser };
