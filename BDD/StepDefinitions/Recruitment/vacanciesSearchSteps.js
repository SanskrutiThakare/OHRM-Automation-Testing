const { Given, When, Then } = require('@cucumber/cucumber');
const { vacanciesPage } = require('../../../tests/PageObject/Recruitment/RecruitmentWorld');
const RecruitmentDataLoader = require('../../../tests/TestData/Recruitment/RecruitmentDataLoader');

async function searchAndVerifyVacancies(world, rows) {
  const page = vacanciesPage(world);
  world.verifiedVacancies = [];
  for (const row of rows) {
    const title = row.vacancyTitle;
    await page.typeInSearchBox(title);
    await page.clickSearchIcon();
    await page.assertVacancyPresent(title);
    world.verifiedVacancies.push(title);
  }
}

Given('I sign in to OrangeHRM as admin', async function () {
  await vacanciesPage(this).loginAsAdmin();
});

Given('I open the Recruitment section', async function () {
  await vacanciesPage(this).openRecruitment();
});

Given('I switch to the Vacancies tab', async function () {
  await vacanciesPage(this).openTab('Vacancies');
});

When(
  'I search for each vacancy title in sheet {string} of Excel file {string}',
  async function (sheetName, excelFile) {
    const rows = await RecruitmentDataLoader.fromExcel(excelFile, sheetName);
    this.expectedVacancyCount = rows.length;
    await searchAndVerifyVacancies(this, rows);
  }
);

Then('every searched vacancy from the Excel sheet is shown in the list', async function () {
  if (this.verifiedVacancies?.length !== this.expectedVacancyCount) {
    throw new Error('Not all vacancy titles from the Excel sheet were verified.');
  }
});

When('I search for each vacancy title from the CSV file {string}', async function (filePath) {
  const rows = RecruitmentDataLoader.fromCsv(filePath);
  this.expectedVacancyCount = rows.length;
  await searchAndVerifyVacancies(this, rows);
});

Then('every searched vacancy from the CSV file is shown in the list', async function () {
  if (this.verifiedVacancies?.length !== this.expectedVacancyCount) {
    throw new Error('Not all vacancy titles from the CSV file were verified.');
  }
});

When('I click the sort icon on the Vacancy column', async function () {
  await vacanciesPage(this).clickSortIcon('Vacancy');
});

When('I choose {string} sort order', async function (order) {
  await vacanciesPage(this).selectSortOrder(order);
});

Then('the vacancy titles are listed from A to Z', async function () {
  const page = vacanciesPage(this);
  page.assertSortedOrder(await page.getVacancyTitles(), 'Ascending');
});

Then('the vacancy titles are listed from Z to A', async function () {
  const page = vacanciesPage(this);
  page.assertSortedOrder(await page.getVacancyTitles(), 'Descending');
});

When('I open the Filter Vacancies popup', async function () {
  await vacanciesPage(this).openFilterVacanciesPopup();
});

When('I select location {string}', async function (location) {
  await vacanciesPage(this).selectFilterLocation(location);
});

When('I click Search in the Filter Vacancies popup', async function () {
  await vacanciesPage(this).clickFilterSearch();
});

Then('every vacancy shown is located at {string}', async function (location) {
  await vacanciesPage(this).assertAllVacanciesHaveText(location);
});

When('I type and pick hiring manager {string}', async function (manager) {
  await vacanciesPage(this).typeAndPickHiringManager(manager);
});

Then('every vacancy shown has hiring manager {string}', async function (manager) {
  await vacanciesPage(this).assertAllVacanciesHaveText(manager);
});

When('I hover on the {string} vacancy row', async function (vacancyTitle) {
  await vacanciesPage(this).hoverVacancyRow(vacancyTitle);
});

When('I click the View Candidates icon for {string}', async function (vacancyTitle) {
  await vacanciesPage(this).clickViewCandidatesIcon(vacancyTitle);
});

Then('I see the stage-wise candidate count popup with {string} for {string}', async function (stage, vacancyTitle) {
  await vacanciesPage(this).assertStageCountsPopup(stage, vacancyTitle);
});

When('I type {string} into the vacancy search box', async function (text) {
  await vacanciesPage(this).typeInSearchBox(text);
});

When('I click the vacancy search icon', async function () {
  await vacanciesPage(this).clickSearchIcon();
});

Then('I see a no-records message for vacancies', async function () {
  await vacanciesPage(this).assertNoVacancyRecordsMessage();
});

Then("I don't see any vacancy cards", async function () {
  await vacanciesPage(this).assertNoVacancyCards();
});

When('I enter From date {string} and To date {string}', async function (fromDate, toDate) {
  await vacanciesPage(this).enterFilterDateRange(fromDate, toDate);
});

When('I submit the Filter Vacancies form', async function () {
  await vacanciesPage(this).clickFilterSearch();
});

Then('I see a date range validation message', async function () {
  await vacanciesPage(this).assertDateRangeValidation();
});

Then('the filter is not applied and the popup stays open', async function () {
  await vacanciesPage(this).assertFilterPopupOpen();
});
