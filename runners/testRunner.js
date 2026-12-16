const { spawn } = require('node:child_process');
const path = require('node:path');
const { getTestRunId } = require('../tests/Utils/testRun');

const projectRoot = path.resolve(__dirname, '..');
const cucumberPackage = require.resolve('@cucumber/cucumber/package.json');
const cucumberMetadata = require(cucumberPackage);
const cucumberCli = path.resolve(
  path.dirname(cucumberPackage),
  cucumberMetadata.bin['cucumber-js']
);
const browsers = ['chromium', 'firefox', 'webkit'];
const cucumberArgs = process.argv.slice(2);
const testRunId = getTestRunId();

function runBrowser(browserName) {
  return new Promise((resolve) => {
    console.log(`\n=== Starting ${browserName} ===\n`);
    console.log(`Artifacts: reporters/TrainingReportAnalytics/runs/${testRunId}/${browserName}/`);
    console.log('Report formats: HTML, JSON, Extent Spark');

    const child = spawn(
      process.execPath,
      [cucumberCli, ...cucumberArgs],
      {
        cwd: projectRoot,
        env: {
          ...process.env,
          BROWSER: browserName,
          TEST_RUN_ID: testRunId,
          FORCE_COLOR: process.env.FORCE_COLOR || '1',
        },
        stdio: ['ignore', 'pipe', 'pipe'],
      }
    );

    child.stdout.on('data', (chunk) => process.stdout.write(chunk));
    child.stderr.on('data', (chunk) => process.stderr.write(chunk));
    child.once('error', (error) => {
      console.error(`Could not start ${browserName}: ${error.message}`);
      resolve(false);
    });
    child.once('exit', (code, signal) => {
      if (signal) {
        console.error(`${browserName} stopped by signal ${signal}.`);
        resolve(false);
        return;
      }
      resolve(code === 0);
    });
  });
}

async function runAllBrowsers() {
  const results = [];
  for (const browserName of browsers) {
    results.push({ browserName, passed: await runBrowser(browserName) });
  }

  const failedBrowsers = results.filter((result) => !result.passed).map((result) => result.browserName);
  if (failedBrowsers.length) {
    console.error(`\nFailed browsers: ${failedBrowsers.join(', ')}`);
    process.exitCode = 1;
    return;
  }

  console.log('\nAll three browsers passed.');
}

runAllBrowsers().catch((error) => {
  console.error('The multi-browser test runner failed:', error);
  process.exitCode = 1;
});
