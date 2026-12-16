module.exports = {
  defaultBrowser: 'chromium',
  browsers: {
    chromium: {
      displayName: 'Chrome/Chromium',
      channel: process.env.PLAYWRIGHT_BROWSER_CHANNEL || 'chrome',
    },
    firefox: {
      displayName: 'Firefox',
    },
    webkit: {
      displayName: 'Safari/WebKit',
    },
  },
};
