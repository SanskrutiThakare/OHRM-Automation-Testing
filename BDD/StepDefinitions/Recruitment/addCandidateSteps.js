const { Given, When, Then } = require('@cucumber/cucumber');
const { candidatesPage } = require('../../../tests/PageObject/Recruitment/RecruitmentWorld');
const RecruitmentDataLoader = require('../../../tests/TestData/Recruitment/RecruitmentDataLoader');

async function addAndVerifyCandidateRows(world, rows) {
  const page = candidatesPage(world);
  world.addedCandidates = [];
  for (const row of rows) {
    await page.openAddCandidateModal();
    await page.fillCandidateDetails(row);
    await page.submitAddCandidateForm();
    const fullName = `${row.firstName} ${row.lastName}`.trim();
    await page.assertCandidatePresent(fullName);
    world.addedCandidates.push(fullName);
  }
}

Given('I sign in to OrangeHRM to add candidates', async function () {
  await candidatesPage(this).loginAsAdmin();
});

Given('I open Recruitment for adding candidates', async function () {
  await candidatesPage(this).openRecruitment();
});

Given('I am on the Candidates tab to add', async function () {
  await candidatesPage(this).openTab('Candidates');
});

When('I click the Add Candidate button', async function () {
  await candidatesPage(this).openAddCandidateModal();
});

When(
  'I enter candidate details for {string} {string} with email {string}, contact {string}, and vacancy {string}',
  async function (firstName, lastName, email, contact, vacancy) {
    await candidatesPage(this).fillCandidateDetails({ firstName, lastName, email, contact, vacancy });
  }
);

When('I click Save on the Add Candidate form', async function () {
  await candidatesPage(this).submitAddCandidateForm();
});

Then('I see the newly added candidate {string} in the Candidates list', async function (candidateName) {
  await candidatesPage(this).assertCandidatePresent(candidateName);
});

When('I add and verify each candidate from the Excel sheet {string}', async function (filePath) {
  const rows = await RecruitmentDataLoader.fromExcel(filePath, 'Candidates');
  this.expectedAddedCount = rows.length;
  await addAndVerifyCandidateRows(this, rows);
});

Then('every candidate from the Excel sheet is added to the Candidates list', async function () {
  if (this.addedCandidates?.length !== this.expectedAddedCount) {
    throw new Error('Not all candidates from the Excel sheet were added and verified.');
  }
});

When('I add and verify each candidate from the JSON file {string}', async function (filePath) {
  const rows = RecruitmentDataLoader.fromJson(filePath);
  this.expectedAddedCount = rows.length;
  await addAndVerifyCandidateRows(this, rows);
});

Then('every candidate from the JSON file is added to the Candidates list', async function () {
  if (this.addedCandidates?.length !== this.expectedAddedCount) {
    throw new Error('Not all candidates from the JSON file were added and verified.');
  }
});

When('I add and verify each candidate from the data table:', async function (dataTable) {
  const rows = dataTable.hashes();
  this.expectedAddedCount = rows.length;
  await addAndVerifyCandidateRows(this, rows);
});

Then('every candidate from the data table is added to the Candidates list', async function () {
  if (this.addedCandidates?.length !== this.expectedAddedCount) {
    throw new Error('Not all candidates from the data table were added and verified.');
  }
});

When(
  'I enter mandatory candidate details for {string} {string} with email {string}',
  async function (firstName, lastName, email) {
    await candidatesPage(this).fillCandidateDetails({ firstName, lastName, email });
  }
);

When(
  'I enter candidate details with blank First Name, Last Name {string}, and Email {string}',
  async function (lastName, email) {
    await candidatesPage(this).fillCandidateDetails({ firstName: '', lastName, email });
  }
);

When('I submit the Add Candidate form', async function () {
  await candidatesPage(this).submitAddCandidateForm();
});

Then('I see a {string} error for First Name and an email format error for Email', async function (_requiredText) {
  await candidatesPage(this).assertFirstNameRequiredAndEmailFormatErrors();
});

Then('the candidate is not saved and the Add Candidate popup stays open', async function () {
  await candidatesPage(this).assertAddCandidatePopupOpen();
});
