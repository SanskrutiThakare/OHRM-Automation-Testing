const { Given, When, Then } = require('@cucumber/cucumber');
const { expect } = require('@playwright/test');
const { candidatesPage } = require('../../../tests/PageObject/Recruitment/RecruitmentWorld');
const RecruitmentDataLoader = require('../../../tests/TestData/Recruitment/RecruitmentDataLoader');

async function filterAndVerifyCandidates(world, rows) {
  const page = candidatesPage(world);
  world.filteredCandidateNames = [];
  for (const row of rows) {
    const name = row.candidateName;
    await page.typeInSearchBox(name);
    await page.clickSearchIcon();
    await page.assertCandidatePresent(name);
    world.filteredCandidateNames.push(name);
  }
}

Given('I log in to OrangeHRM to filter candidates', async function () {
  await candidatesPage(this).loginAsAdmin();
});

Given('I navigate to the Recruitment page', async function () {
  await candidatesPage(this).openRecruitment();
});

Given('I select the Candidates tab', async function () {
  await candidatesPage(this).openTab('Candidates');
});

When('I select the {string} stage in the left panel', async function (stageName) {
  await candidatesPage(this).selectStageInLeftPanel(stageName);
});

Then('I see only {string} candidates and the matching stage count', async function (stageName) {
  await candidatesPage(this).assertOnlyStageCandidatesAndCount(stageName);
});

When('I click {string} in the left panel', async function (panelLabel) {
  const page = candidatesPage(this);
  this.expectedAllCandidatesCount = await page.getLeftPanelStageCount(panelLabel);
  await page.selectStageInLeftPanel(panelLabel);
});

Then('I see the full candidate list with the All Candidates count', async function () {
  const count = await candidatesPage(this).getCandidateCount();
  if (this.expectedAllCandidatesCount > 0) {
    expect(count).toBe(this.expectedAllCandidatesCount);
  } else {
    expect(count).toBeGreaterThan(0);
  }
});

When('I open the All Vacancies dropdown', async function () {
  await candidatesPage(this).openAllVacanciesDropdown();
});

When('I choose {string} from the vacancy dropdown', async function (vacancy) {
  await candidatesPage(this).chooseVacancyFromDropdown(vacancy);
});

Then('I see only candidates who applied for {string}', async function (vacancy) {
  await candidatesPage(this).assertAllCandidatesForVacancy(vacancy);
});

When('I filter candidates using each name from the Excel sheet {string}', async function (filePath) {
  const rows = await RecruitmentDataLoader.fromExcel(filePath, 'Candidates');
  this.expectedFilterRowCount = rows.length;
  await filterAndVerifyCandidates(this, rows);
});

Then('every candidate from the Excel sheet is shown one by one', async function () {
  if (this.filteredCandidateNames?.length !== this.expectedFilterRowCount) {
    throw new Error('Not all candidates from the Excel sheet were filtered and verified.');
  }
});

When('I filter candidates using each name from the JSON file {string}', async function (filePath) {
  const rows = RecruitmentDataLoader.fromJson(filePath);
  this.expectedFilterRowCount = rows.length;
  await filterAndVerifyCandidates(this, rows);
});

Then('every candidate from the JSON file is shown one by one', async function () {
  if (this.filteredCandidateNames?.length !== this.expectedFilterRowCount) {
    throw new Error('Not all candidates from the JSON file were filtered and verified.');
  }
});

When('I open the Filter Candidates popup', async function () {
  await candidatesPage(this).openFilterCandidatesPopup();
});

When('I enter Date Applied From {string} and To {string}', async function (fromDate, toDate) {
  await candidatesPage(this).enterDateAppliedRange(fromDate, toDate);
});

When('I submit the Filter Candidates form', async function () {
  await candidatesPage(this).clickFilterSearch();
});

Then('every displayed candidate applied between {string} and {string}', async function (fromDate, toDate) {
  await candidatesPage(this).assertCandidatesAppliedBetween(fromDate, toDate);
});

When('I enter Search Text {string} and Job Title {string}', async function (searchText, jobTitle) {
  await candidatesPage(this).enterFilterSearchTextAndJobTitle(searchText, jobTitle);
});

When('I click the Reset icon in Filter Candidates', async function () {
  await candidatesPage(this).clickFilterResetIcon();
});

Then('all Filter Candidates fields are cleared back to defaults', async function () {
  await candidatesPage(this).assertFilterFieldsCleared();
});

When('I click Search in Filter Candidates', async function () {
  await candidatesPage(this).clickFilterSearch();
});

Then('I see date range error messages on both date fields', async function () {
  await candidatesPage(this).assertDateRangeErrorsOnBothDateFields();
});

Then('the candidate filter is not applied and the popup stays open', async function () {
  await candidatesPage(this).assertFilterPopupOpen();
});

When('I type {string} in the Candidate filter field', async function (candidateName) {
  await candidatesPage(this).typeCandidateInFilter(candidateName);
});

Then('I see no matching hint for {string}', async function (_candidateName) {
  await candidatesPage(this).assertNoMatchingHint();
});

Then('the filter shows an invalid selection and returns no candidate', async function () {
  await candidatesPage(this).assertFilterInvalidSelectionAndNoCandidate();
});
