const { Given, When, Then } = require('@cucumber/cucumber');
const { expect } = require('@playwright/test');
const { candidatesPage } = require('../../../tests/PageObject/Recruitment/RecruitmentWorld');

Given('I sign in to OrangeHRM for candidate actions', async function () {
  await candidatesPage(this).loginAsAdmin();
});

Given('I go to Recruitment for candidate actions', async function () {
  await candidatesPage(this).openRecruitment();
});

Given('I open Candidates tab for candidate actions', async function () {
  await candidatesPage(this).openTab('Candidates');
});

When('I open the Stage dropdown for {string}', async function (candidateName) {
  await candidatesPage(this).openStageDropdownForCandidate(candidateName);
});

When('I change the stage of {string} to {string}', async function (candidateName, targetStage) {
  const page = candidatesPage(this);
  this.previousStageCount = await page.getLeftPanelStageCount(targetStage);
  await page.changeCandidateStage(candidateName, targetStage);
});

Then(
  '{string} shows stage {string} and the {string} count increases by 1',
  async function (candidateName, expectedStage, stageLabel) {
    const page = candidatesPage(this);
    await page.assertCandidateHasStage(candidateName, expectedStage);
    const updatedCount = await page.getLeftPanelStageCount(stageLabel);
    expect(updatedCount).toBe(this.previousStageCount + 1);
  }
);

When('I select the checkbox for {string}', async function (candidateName) {
  await candidatesPage(this).selectCandidateCheckbox(candidateName);
});

When('I click the Actions dropdown', async function () {
  await candidatesPage(this).clickActionsDropdown();
});

Then('I see {string} and Actions lists {string}', async function (selectedText, actionsCsv) {
  const expectedActions = actionsCsv.split(',').map((item) => item.trim()).filter(Boolean);
  await candidatesPage(this).assertSelectedCountAndActions(selectedText, expectedActions);
});

When('I open the three-dot menu for {string}', async function (candidateName) {
  await candidatesPage(this).openThreeDotMenu(candidateName);
});

When('I click Download Resume', async function () {
  this.downloadedResume = await candidatesPage(this).clickDownloadResumeAndCapture();
});

Then('the resume file for {string} is downloaded and opens correctly', async function (_candidateName) {
  await candidatesPage(this).assertDownloadFileValid(this.downloadedResume);
});

When('I click the {string} export button on Candidates', async function (format) {
  this.exportedFile = await candidatesPage(this).clickExportAndCapture(format);
});

Then('a {string} file is downloaded matching the candidates shown on screen', async function (_format) {
  await candidatesPage(this).assertExportFileMatchesScreen(this.exportedFile);
});

When('no candidate checkbox is selected', async function () {
  this.noCandidateSelected = true;
});

Then('the Actions button is not displayed', async function () {
  await candidatesPage(this).assertActionsButtonNotDisplayed();
});

Then('no bulk action can be performed', async function () {
  await candidatesPage(this).assertActionsButtonNotDisplayed();
});

When('I open the three-dot menu for candidate without resume {string}', async function (candidateName) {
  await candidatesPage(this).openThreeDotMenu(candidateName);
});

Then('Download Resume is unavailable', async function () {
  await candidatesPage(this).assertDownloadResumeUnavailable();
});

Then('no resume file is downloaded', async function () {
  if (this.downloadedResume) {
    throw new Error('A resume file was unexpectedly downloaded.');
  }
});
