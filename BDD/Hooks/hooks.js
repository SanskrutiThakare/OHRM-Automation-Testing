const { Before, After, setDefaultTimeout } = require('@cucumber/cucumber');
const { randomUUID } = require('node:crypto');
const fs = require('node:fs/promises');
const path = require('node:path');
const loadEnv = require('../../tests/Config/loadEnv');
const { launchBrowser } = require('../../tests/Utils/BrowserUtil');
const { getTestDataSuffix, getTestRunId } = require('../../tests/Utils/testRun');

loadEnv();

setDefaultTimeout(120 * 1000);

Before(async function () {
  this.testRunId = getTestRunId();
  this.browserName = process.env.BROWSER || 'chromium';
  this.testDataRunSuffix = getTestDataSuffix(this.browserName);
  this.cleanupActions = [];
  // Start a fresh browser session for each scenario so test data and login state do not leak.
  this.videoRecordingDir = path.resolve(
    process.cwd(),
    'reporters',
    'TrainingReportAnalytics',
    'runs',
    this.testRunId,
    this.browserName,
    '.recordings',
    `${process.pid}-${Date.now()}-${randomUUID()}`
  );
  await fs.mkdir(this.videoRecordingDir, { recursive: true });
  this.browser = await launchBrowser();
  this.context = await this.browser.newContext({
    recordVideo: { dir: this.videoRecordingDir },
  });
  this.page = await this.context.newPage();
  this.consoleErrors = [];
  this.resourceErrors = [];
  this.page.on('console', (message) => {
    if (message.type() !== 'error') return;

    const errorText = message.text();
    if (/downloadable font: download failed|Image corrupt or truncated/i.test(errorText)) {
      this.resourceErrors.push(errorText);
      return;
    }

    this.consoleErrors.push(errorText);
  });
  this.page.on('pageerror', (error) => this.consoleErrors.push(error.message));
});

After(async function (scenario) {
  const cleanupErrors = [];
  for (const cleanup of [...(this.cleanupActions || [])].reverse()) {
    try {
      await cleanup();
    } catch (error) {
      cleanupErrors.push(error.message);
    }
  }

  const video = this.page?.video();
  const browserName = this.browser?.browserType().name();
  const testCaseId = scenario.pickle.tags
    .map((tag) => tag.name.replace(/^@/, ''))
    .find((tag) => /^TC_/i.test(tag)) || 'UNTAGGED';
  const scenarioName = scenario.pickle.name
    .replace(/[^a-z0-9]+/gi, '-')
    .replace(/^-|-$/g, '')
    .toLowerCase();
  const status = cleanupErrors.length ? 'FAILED' : scenario.result.status.toUpperCase();
  const timestamp = new Date().toISOString().replace(/[:.]/g, '-');
  const videoPath = browserName
    ? path.resolve(
      process.cwd(),
      'reporters',
      'TrainingReportAnalytics',
      'runs',
      this.testRunId,
      browserName,
      'videos',
      `${testCaseId}_${scenarioName}_${status}_${timestamp}.webm`
    )
    : null;

  try {
    if (this.resourceErrors?.length) {
      await this.attach(
        `External browser asset errors:\n${this.resourceErrors.join('\n')}`,
        'text/plain'
      );
    }

    if (this.page) {
      const screenshotDirectory = path.resolve(
        process.cwd(),
        'reporters',
        'TrainingReportAnalytics',
        'runs',
        this.testRunId,
        browserName,
        'screenshots'
      );
      await fs.mkdir(screenshotDirectory, { recursive: true });

      const screenshotTestCaseId = scenario.pickle.tags
        .map((tag) => tag.name.replace(/^@/, ''))
        .find((tag) => /^TC_/i.test(tag));
      const prefix = screenshotTestCaseId ? `${screenshotTestCaseId}_` : '';
      const screenshotName = `${prefix}${scenarioName}_${status}_${timestamp}.png`;
      const screenshotPath = path.join(screenshotDirectory, screenshotName);

      await this.page.screenshot({
        path: screenshotPath,
        fullPage: true,
      });
      await this.attach(await fs.readFile(screenshotPath), 'image/png');
    }
  } finally {
    try {
      await this.context?.close();
      if (video && videoPath && this.videoRecordingDir) {
        await fs.mkdir(path.dirname(videoPath), { recursive: true });
        await fs.rename(await video.path(), videoPath);
        await fs.rmdir(this.videoRecordingDir);
      }
    } finally {
      await this.browser?.close();
    }
  }

  if (cleanupErrors.length) {
    throw new Error(`Test-data cleanup failed: ${cleanupErrors.join(' | ')}`);
  }
});
