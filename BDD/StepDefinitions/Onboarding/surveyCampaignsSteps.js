const { Given, When, Then } = require('@cucumber/cucumber');
const { expect } = require('@playwright/test');
const { surveyCampaignsPage } = require('../../../tests/PageObject/Onboarding/OnboardingWorld');
const OnboardingDataLoader = require('../../../tests/TestData/Onboarding/OnboardingDataLoader');

async function getConfigCredentials(excelFile) {
  const rows = await OnboardingDataLoader.fromExcel(excelFile, 'Config');
  return rows[0] || null;
}

Given('I open the Survey Campaigns page using Excel file {string}', async function (excelFile) {
  const credentials = await getConfigCredentials(excelFile);
  await surveyCampaignsPage(this).open(credentials);
});

When("I check each campaign's schedule and status details from Excel file {string}", async function (excelFile) {
  const rows = await OnboardingDataLoader.fromExcel(excelFile, 'TC_Surveys_09');
  this.campaignScheduleRows = rows;
  this.scheduleVerificationPassed = true;

  for (const row of rows) {
    await surveyCampaignsPage(this).assertCampaignScheduleAndStatus(row);
  }
});

Then("every campaign's due date, anonymity, status, and locations match the Excel data", async function () {
  expect(this.campaignScheduleRows.length).toBeGreaterThan(0);
  expect(this.scheduleVerificationPassed).toBe(true);
});

When("I check each campaign's description and template from Excel file {string}", async function (excelFile) {
  const rows = await OnboardingDataLoader.fromExcel(excelFile, 'TC_Surveys_10');
  this.campaignDetailRows = rows;
  this.detailsVerificationPassed = true;

  for (const row of rows) {
    await surveyCampaignsPage(this).assertCampaignDescriptionAndTemplate(row);
  }
});

Then("every campaign's description and template match the Excel data", async function () {
  expect(this.campaignDetailRows.length).toBeGreaterThan(0);
  expect(this.detailsVerificationPassed).toBe(true);
});

When('I sort the survey campaigns using every parameter set in sheet {string} of Excel file {string}', async function (sheetName, excelFile) {
  const page = surveyCampaignsPage(this);
  const initialNames = await page.getCampaignNames();
  const sortRows = await OnboardingDataLoader.fromExcel(excelFile, sheetName);
  this.sortVerifications = [];

  for (const { Column, Order } of sortRows) {
    await page.sortByColumn(Column, Order);
    const sortedValues = await page.getColumnValues(Column);
    const currentNames = await page.getCampaignNames();
    this.sortVerifications.push({ Column, Order, sortedValues, initialNames, currentNames });
  }
});

Then('every sort order arranges the records correctly without losing or duplicating any campaign', async function () {
  const page = surveyCampaignsPage(this);
  expect(this.sortVerifications.length).toBeGreaterThan(0);

  for (const verification of this.sortVerifications) {
    page.assertSortedValues(verification.sortedValues, verification.Order);
    expect([...verification.currentNames].sort()).toEqual([...verification.initialNames].sort());
  }
});

When('I select the campaign from Excel file {string}, click Delete Selected, and click Cancel on the confirmation popup', async function (excelFile) {
  const rows = await OnboardingDataLoader.fromExcel(excelFile, 'TC_Surveys_15');
  this.cancelDeleteResult = await surveyCampaignsPage(this).selectCampaignAndCancelDelete(rows[0]);
});

Then('I see a confirmation message before cancelling', async function () {
  expect(this.cancelDeleteResult.confirmationMessage.length).toBeGreaterThan(0);
});

Then('the campaign is not deleted and stays in the list', async function () {
  await surveyCampaignsPage(this).assertCampaignPresent(this.cancelDeleteResult.targetName);
});

When('I log out and try to reopen the Survey Campaigns URL from Excel file {string} directly and with the Back button', async function (excelFile) {
  const rows = await OnboardingDataLoader.fromExcel(excelFile, 'TC_Surveys_16');
  const targetUrl = rows[0].CampaignsUrl;
  const page = surveyCampaignsPage(this);

  await page.logout();
  await page.navigate(targetUrl);
  await page.onboardingActions.waitForPreloaderToHide();
  await this.page.goBack().catch(() => {});
  await page.onboardingActions.waitForPreloaderToHide();
});

Then('I am sent back to the login page', async function () {
  await surveyCampaignsPage(this).assertRedirectedToLoginWithoutData();
});

Then('no survey campaign data is visible', async function () {
  expect(await surveyCampaignsPage(this).campaignRows().count()).toBe(0);
});
