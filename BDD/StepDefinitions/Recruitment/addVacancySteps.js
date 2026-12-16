const { Given, When, Then } = require('@cucumber/cucumber');
const { vacanciesPage } = require('../../../tests/PageObject/Recruitment/RecruitmentWorld');

Given('I log in to OrangeHRM for adding vacancies', async function () {
  await vacanciesPage(this).loginAsAdmin();
});

Given('I open Recruitment for adding vacancies', async function () {
  await vacanciesPage(this).openRecruitment();
});

Given('I open the Vacancies tab', async function () {
  await vacanciesPage(this).openTab('Vacancies');
});

When('I click Add Vacancy', async function () {
  await vacanciesPage(this).openAddVacancyModal();
});

When('I enter the vacancy details', async function (dataTable) {
  const details = dataTable.rowsHash();
  await vacanciesPage(this).fillVacancyDetails(details);
});

When('I click Save and Continue', async function () {
  await vacanciesPage(this).clickSaveAndContinue();
});

Then('the vacancy is saved, Workflow opens, and {string} appears in Vacancies', async function (vacancyTitle) {
  await vacanciesPage(this).assertVacancySavedAndWorkflowOpened(vacancyTitle);
});
