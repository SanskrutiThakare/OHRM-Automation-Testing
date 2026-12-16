const { randomUUID } = require('node:crypto');

let generatedRunId;

function getTestRunId() {
  if (!generatedRunId) {
    generatedRunId = process.env.TEST_RUN_ID ||
      `${new Date().toISOString().replace(/[:.]/g, '-')}-${process.pid}-${randomUUID().slice(0, 8)}`;
    generatedRunId = generatedRunId.replace(/[^a-zA-Z0-9_-]/g, '-');
    process.env.TEST_RUN_ID = generatedRunId;
  }
  return generatedRunId;
}

function getTestDataSuffix(browserName = process.env.BROWSER || 'chromium') {
  return `${randomUUID().slice(0, 8)}-${browserName.replace(/[^a-zA-Z0-9_-]/g, '-')}`;
}

function withRunSuffix(name, suffix, maxLength = 75) {
  if (typeof name !== 'string' || !name.startsWith('Cucumber ')) return name;
  const marker = `-${suffix}`;
  if (name.endsWith(marker)) return name;
  return `${name.slice(0, maxLength - marker.length).trimEnd()}${marker}`;
}

module.exports = { getTestRunId, getTestDataSuffix, withRunSuffix };
