const { Given, When, Then } = require('@cucumber/cucumber');
const { expect } = require('@playwright/test');
const { candidatesPage } = require('../../../tests/PageObject/Recruitment/RecruitmentWorld');

Given('I am logged in to OrangeHRM', async function () {
  await candidatesPage(this).loginAsAdmin();
});

Given('I go to the Recruitment module', async function () {
  await candidatesPage(this).openRecruitment();
});

Given('I open the Candidates tab', async function () {
  await candidatesPage(this).openTab('Candidates');
});

Given('I check the total number of candidates', async function () {
  this.totalCandidatesCount = await candidatesPage(this).getCandidateCount();
});

When('I type {string} into the search box', async function (text) {
  await candidatesPage(this).typeInSearchBox(text);
});

When('I click the search icon', async function () {
  await candidatesPage(this).clickSearchIcon();
});

When('I clear the candidate search box', async function () {
  await candidatesPage(this).clearSearchBox();
});

Then('I see {string} in the candidate list', async function (candidateName) {
  await candidatesPage(this).assertCandidatePresent(candidateName);
});

Then('every candidate shown has {string} in their name', async function (partialName) {
  await candidatesPage(this).assertAllCandidatesContain(partialName);
});

Then('the candidate count matches the full list again', async function () {
  const currentCount = await candidatesPage(this).getCandidateCount();
  expect(currentCount).toBe(this.totalCandidatesCount);
});

When('I click the sort icon on the Candidate column', async function () {
  await candidatesPage(this).clickSortIcon('Candidate');
});

When('I pick {string}', async function (order) {
  await candidatesPage(this).selectSortOrder(order);
});

Then('the candidate names are listed from A to Z', async function () {
  const page = candidatesPage(this);
  page.assertSortedOrder(await page.getCandidateNames(), 'Ascending');
});

Then('the candidate names are listed from Z to A', async function () {
  const page = candidatesPage(this);
  page.assertSortedOrder(await page.getCandidateNames(), 'Descending');
});

Then('I see a candidate no-results message', async function () {
  await candidatesPage(this).assertNoCandidatesShown();
});

Then("I don't see any candidate cards", async function () {
  await candidatesPage(this).assertNoCandidateCards();
});

Then("I don't see any candidate cards or error alerts", async function () {
  const page = candidatesPage(this);
  await page.assertNoCandidateCards();
  await page.assertNoErrorAlerts();
});

When('I paste {string} repeated {int} times into the search box', async function (char, count) {
  await candidatesPage(this).typeInSearchBox(char.repeat(count));
});

Then("I don't see any candidate cards and the page stays responsive", async function () {
  const page = candidatesPage(this);
  await page.assertNoCandidateCards();
  await page.assertPageResponsive();
});
