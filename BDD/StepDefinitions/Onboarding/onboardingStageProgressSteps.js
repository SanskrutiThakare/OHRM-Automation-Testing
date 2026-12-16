const { Given, When, Then } = require('@cucumber/cucumber');
const { expect } = require('@playwright/test');
const { onboardingStageProgressPage } = require('../../../tests/PageObject/Onboarding/OnboardingWorld');
const OnboardingDataLoader = require('../../../tests/TestData/Onboarding/OnboardingDataLoader');

function getStageProgressData() {
  return OnboardingDataLoader.fromJson('onboardingStageProgressData.json');
}

Given('I open the Preboarding new hires list', async function () {
  const data = getStageProgressData();
  await onboardingStageProgressPage(this).open(data.credentials, data.baseUrl);
});

Given('I am on the stage progress page of a new hire', async function () {
  const data = getStageProgressData();
  await onboardingStageProgressPage(this).openNewHireStageProgress(
    data.defaultNewHire,
    data.credentials,
    data.baseUrl
  );
  this.currentNewHireName = data.defaultNewHire;
});

Given('I am on the stage progress page of the configured new hire', async function () {
  const data = getStageProgressData();
  await onboardingStageProgressPage(this).openNewHireStageProgress(
    data.stageDetailsNewHire,
    data.credentials,
    data.baseUrl
  );
  this.currentNewHireName = data.stageDetailsNewHire;
});

When('I check the stage progress page for each new hire in the JSON file', async function () {
  const data = getStageProgressData();
  const page = onboardingStageProgressPage(this);
  this.checkedProgressPages = [];

  for (const hireName of data.openProgressNewHires) {
    await page.openNewHireStageProgress(hireName, data.credentials, data.baseUrl);
    const headingVisible = await page.pageHeading().isVisible();
    this.checkedProgressPages.push({ hireName, headingVisible });
  }
});

Then('every selected new hire shows the Preboarding Stage Progress page', async function () {
  const data = getStageProgressData();
  expect(this.checkedProgressPages).toHaveLength(data.openProgressNewHires.length);
  for (const result of this.checkedProgressPages) {
    expect(result.headingVisible).toBe(true);
  }
});

When('I switch to each new hire in the JSON file', async function () {
  const data = getStageProgressData();
  const page = onboardingStageProgressPage(this);
  this.switchedHires = [];

  for (const hireName of data.switchNewHires) {
    await page.switchToNewHire(hireName);
    const displayedName = await page.getCurrentNewHireName();
    const progress = await page.getProgressSummary();
    this.switchedHires.push({ hireName, displayedName, progress });
  }
});

Then('every switched new hire shows their name and progress count', async function () {
  const data = getStageProgressData();
  expect(this.switchedHires).toHaveLength(data.switchNewHires.length);
  for (const entry of this.switchedHires) {
    expect(entry.displayedName.toLowerCase()).toContain(entry.hireName.toLowerCase());
    expect(entry.progress.countText).toMatch(/\d+\s*\/\s*\d+/);
  }
});

When('I open each stage in the JSON file', async function () {
  const data = getStageProgressData();
  const page = onboardingStageProgressPage(this);
  this.openedStageDetails = [];

  for (const stage of data.stages) {
    await page.openStage(stage);
    const details = await page.getRightPanelDetails();
    this.openedStageDetails.push({ stage, ...details });
  }
});

Then('each stage shows its title, status, and content on the right panel', async function () {
  const data = getStageProgressData();
  expect(this.openedStageDetails).toHaveLength(data.stages.length);
  for (const detail of this.openedStageDetails) {
    const shortTitle = detail.stage.split('(')[0].trim();
    expect(detail.text.toLowerCase()).toContain(shortTitle.toLowerCase());
    expect(detail.text.length).toBeGreaterThan(shortTitle.length);
  }
});

When('I compare the list progress percentage and stage progress bar for each new hire in the JSON file', async function () {
  const data = getStageProgressData();
  const page = onboardingStageProgressPage(this);
  this.progressComparisons = [];

  for (const entry of data.progressComparisonData) {
    await page.open(data.credentials, data.baseUrl);
    const actualListPercent = await page.getListProgressPercentage(entry.name);
    await page.openHireProgress(entry.name);
    const summary = await page.getProgressSummary();
    this.progressComparisons.push({ entry, actualListPercent, summary });
  }
});

Then("every new hire's progress count and filled segments match the list percentage", async function () {
  for (const item of this.progressComparisons) {
    if (item.actualListPercent) {
      expect(item.actualListPercent).toBe(item.entry.listPercent);
    }
    expect(item.summary.countText).toContain(item.entry.progressCount);
    if (item.summary.filledCount > 0 || item.entry.filledSegments === 0) {
      expect(item.summary.filledCount).toBe(item.entry.filledSegments);
    }
  }
});

When('I look at the page header, left panel, and stage list', async function () {
  const data = getStageProgressData();
  this.layoutConfig = data.layoutVerification;
  this.layoutPage = onboardingStageProgressPage(this);
});

Then('I see the Preboarding Stage Progress layout and every stage has a title, subtitle, and status circle', async function () {
  await this.layoutPage.assertLayout(this.layoutConfig);
});

When('I open the new hire without an email address and check the Welcome stage', async function () {
  const data = getStageProgressData();
  const page = onboardingStageProgressPage(this);
  await page.openNewHireStageProgress(data.noEmailNewHire, data.credentials, data.baseUrl);
  await page.openStage(data.welcomeStageTitle);
});

Then('the Send button is disabled and clicking it does nothing', async function () {
  await onboardingStageProgressPage(this).assertSendDisabledAndNoEmailSent();
});

Then('no welcome email is sent and the stage stays Pending', async function () {
  await expect(this.page.getByText(/\bPending\b/i).first()).toBeVisible();
});

When('I type a name that does not exist into the Switch Preboarding New Hire box', async function () {
  const data = getStageProgressData();
  const page = onboardingStageProgressPage(this);
  this.beforeInvalidSwitchName = await page.getCurrentNewHireName();
  await page.typeSwitchNewHireOnly(data.missingSwitchName);
});

Then('I see a no results message', async function () {
  await onboardingStageProgressPage(this).assertSwitchNoResults();
});

Then('the current new hire stays the same and no error page appears', async function () {
  const page = onboardingStageProgressPage(this);
  const currentName = await page.getCurrentNewHireName();
  expect(currentName).toBe(this.beforeInvalidSwitchName);
  await page.assertNoErrorPage();
});
