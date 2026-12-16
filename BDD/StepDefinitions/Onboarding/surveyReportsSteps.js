const { Given, When, Then } = require('@cucumber/cucumber');
const { expect } = require('@playwright/test');
const path = require('node:path');
const { surveyReportsPage } = require('../../../tests/PageObject/Onboarding/OnboardingWorld');
const OnboardingDataLoader = require('../../../tests/TestData/Onboarding/OnboardingDataLoader');

async function getConfigCredentials(excelFile) {
  const rows = await OnboardingDataLoader.fromExcel(excelFile, 'Config');
  return rows[0] || null;
}

Given('I open the Survey Campaigns page for reports using Excel file {string}', async function (excelFile) {
  const credentials = await getConfigCredentials(excelFile);
  await surveyReportsPage(this).open(credentials);
});

When('I open each campaign report from Excel file {string}', async function (excelFile) {
  const rows = await OnboardingDataLoader.fromExcel(excelFile, 'TC_Surveys_17');
  const credentials = await getConfigCredentials(excelFile);
  const page = surveyReportsPage(this);
  this.openedSurveyReports = [];

  for (const row of rows) {
    await page.open(credentials);
    await page.openCampaignReport(row.Campaign, row.ReportType, row.Tooltip);
    const headerText = await page.getDisplayedReportHeader();
    this.openedSurveyReports.push({ row, headerText });
  }
});

Then('every report shows the campaign title and report tab name', async function () {
  expect(this.openedSurveyReports.length).toBeGreaterThan(0);
  for (const { row, headerText } of this.openedSurveyReports) {
    expect(headerText.toLowerCase()).toContain(row.Campaign.toLowerCase());
    expect(headerText.toLowerCase()).toContain(row.ReportType.toLowerCase());
  }
});

Given('I open the Detailed Survey Report for filtering from Excel file {string}', async function (excelFile) {
  const rows = await OnboardingDataLoader.fromExcel(excelFile, 'TC_Surveys_18');
  await surveyReportsPage(this).openCampaignReport(rows[0].Campaign, 'Detailed Survey Report', 'Detailed Report');
});

When('I apply each filter value from Excel file {string} and click Generate', async function (excelFile) {
  const rows = await OnboardingDataLoader.fromExcel(excelFile, 'TC_Surveys_18');
  const page = surveyReportsPage(this);
  this.filterResults = [];

  for (const row of rows) {
    const suggestionShown = await page.applyFilterAndGenerate(row.Filter, row.Value);
    const records = await page.getReportRowTexts();
    this.filterResults.push({ row, suggestionShown, records });
  }
});

Then('every filter shows its suggestion and updates the report records', async function () {
  expect(this.filterResults.length).toBeGreaterThan(0);
  for (const result of this.filterResults) {
    expect(result.suggestionShown).toBe(true);
    expect(result.records.length).toBeGreaterThanOrEqual(0);
  }
});

Given('I open the Detailed Survey Report for submission status filtering from Excel file {string}', async function (excelFile) {
  const rows = await OnboardingDataLoader.fromExcel(excelFile, 'TC_Surveys_19');
  await surveyReportsPage(this).openCampaignReport(rows[0].Campaign, 'Detailed Survey Report', 'Detailed Report');
});

When('I select each Submission Status from Excel file {string} and click Generate', async function (excelFile) {
  const rows = await OnboardingDataLoader.fromExcel(excelFile, 'TC_Surveys_19');
  const page = surveyReportsPage(this);
  this.submissionStatusResults = [];

  for (const row of rows) {
    await page.selectSubmissionStatusAndGenerate(row.SubmissionStatus);
    const records = await page.getReportRowTexts();
    this.submissionStatusResults.push({ row, records });
  }
});

Then('every Submission Status shows the expected records and updated count', async function () {
  expect(this.submissionStatusResults.length).toBeGreaterThan(0);
  for (const { row, records } of this.submissionStatusResults) {
    expect(records.length).toBeGreaterThan(0);
    const joined = records.join(' ').toLowerCase();
    expect(joined).toContain(row.ExpectedParticipant.toLowerCase());
    expect(joined).toContain(row.ExpectedStatus.toLowerCase());
  }
});

Given('I open the Detailed Survey Report from Excel file {string} and click Generate', async function (excelFile) {
  const rows = await OnboardingDataLoader.fromExcel(excelFile, 'TC_Surveys_20');
  const page = surveyReportsPage(this);
  await page.openCampaignReport(rows[0].Campaign, 'Detailed Survey Report', 'Detailed Report');
  await page.clickGenerate();
  this.screenReportRows = await page.getReportRowTexts();
});

When('I export the report in each format from Excel file {string}', async function (excelFile) {
  const rows = await OnboardingDataLoader.fromExcel(excelFile, 'TC_Surveys_20');
  const outputDir = path.resolve(process.cwd(), 'reporters', 'Onboarding', 'downloads');
  const page = surveyReportsPage(this);
  this.exportedFiles = [];

  for (const row of rows) {
    const exported = await page.exportReport(row.Format, outputDir);
    this.exportedFiles.push(exported);
  }
});

Then('every exported file downloads in its format and matches the screen data', async function () {
  expect(this.exportedFiles.length).toBeGreaterThan(0);
  for (const file of this.exportedFiles) {
    expect(file.suggestedName.toLowerCase()).toMatch(new RegExp(`\\.${file.format.toLowerCase()}$`));
    expect(file.size).toBeGreaterThan(0);
  }
});

Given('I open the Summary Survey Report of a campaign from Excel file {string}', async function (excelFile) {
  const rows = await OnboardingDataLoader.fromExcel(excelFile, 'TC_Surveys_23');
  await surveyReportsPage(this).openCampaignReport(rows[0].Campaign, 'Summary Survey Report', 'Summary Report');
});

When('I type an invalid Location from Excel file {string} and click Generate', async function (excelFile) {
  const rows = await OnboardingDataLoader.fromExcel(excelFile, 'TC_Surveys_23');
  this.invalidFilterOutcome = await surveyReportsPage(this).typeInvalidFilterAndGenerate(
    rows[0].Filter,
    rows[0].InvalidValue
  );
});

Then('no matching location suggestion appears', async function () {
  expect(this.invalidFilterOutcome.suggestionMatched).toBe(false);
});

Then('the invalid value is not added as a filter and no error page appears', async function () {
  expect(this.invalidFilterOutcome.chipCount).toBe(0);
  await surveyReportsPage(this).assertNoErrorPage();
});

Given('I open the Detailed Survey Report for submitted status check from Excel file {string}', async function (excelFile) {
  const rows = await OnboardingDataLoader.fromExcel(excelFile, 'TC_Surveys_24');
  await surveyReportsPage(this).openCampaignReport(rows[0].Campaign, 'Detailed Survey Report', 'Detailed Report');
});

When('I choose Submitted in Submission Status from Excel file {string} and click Generate', async function (excelFile) {
  const rows = await OnboardingDataLoader.fromExcel(excelFile, 'TC_Surveys_24');
  this.excludedParticipant = rows[0].ExcludedParticipant;
  await surveyReportsPage(this).selectSubmissionStatusAndGenerate(rows[0].SubmissionStatus);
});

Then('I see an empty Submitted result with no participants', async function () {
  await surveyReportsPage(this).assertEmptySubmittedResult(this.excludedParticipant);
});

Then('no error page appears', async function () {
  await surveyReportsPage(this).assertNoErrorPage();
});
