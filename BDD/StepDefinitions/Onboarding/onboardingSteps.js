const { Given, When, Then } = require('@cucumber/cucumber');
const { onboardingListPage } = require('../../../tests/PageObject/Onboarding/OnboardingWorld');
const OnboardingDataLoader = require('../../../tests/TestData/Onboarding/OnboardingDataLoader');

function getOnboardingConfig() {
  return OnboardingDataLoader.fromJson('onboardingData.json');
}

Given('I am logged in to OrangeHRM for Onboarding', async function () {
  const config = getOnboardingConfig();
  await onboardingListPage(this).loginAsAdmin(config.credentials, config.baseUrl);
});

Given('I open the Onboarding page', async function () {
  const config = getOnboardingConfig();
  const page = onboardingListPage(this);
  await page.open(config.credentials, config.baseUrl);
  await page.captureFullListCount();
});

When('I click the search box', async function () {
  await onboardingListPage(this).clickSearchBox();
});

When('I type {string}', async function (text) {
  await onboardingListPage(this).typeInSearchBox(text);
});

When('I type {string} in the search box', async function (text) {
  await onboardingListPage(this).typeInSearchBox(text);
});

When('I type a missing name {string}', async function (missingName) {
  await onboardingListPage(this).typeInSearchBox(missingName);
});

When('I click the Onboarding search icon', async function () {
  await onboardingListPage(this).clickSearchIcon();
});

When('I search Onboarding for {string}', async function (name) {
  const page = onboardingListPage(this);
  await page.clickSearchBox();
  await page.typeInSearchBox(name);
  await page.clickSearchIcon();
});

When('I clear the Onboarding search box', async function () {
  await onboardingListPage(this).clearSearchBox();
});

Then('I see records matching {string} with the updated count', async function (searchText) {
  await onboardingListPage(this).assertRecordsMatch(searchText, { checkUpdatedCount: true });
});

Then('I see records matching {string}', async function (searchText) {
  await onboardingListPage(this).assertRecordsMatch(searchText);
});

Then('I see the full list again', async function () {
  await onboardingListPage(this).assertFullListRestored();
});

Then('I see email {string}, phone {string}, and joined date {string}', async function (email, phone, joinedDate) {
  const config = getOnboardingConfig();
  const matched = config.employeeDetailsData.find(
    (entry) => entry.email === email && entry.contactNumber === phone
  );
  const name = matched ? matched.name : email.split('@')[0];
  await onboardingListPage(this).assertHireDetails(name, email, phone, joinedDate);
});

Then('I see an Onboarding no-results message', async function () {
  await onboardingListPage(this).assertNoResults();
});

Then("I don't see {string} in the list", async function (missingName) {
  await onboardingListPage(this).assertHireNotInList(missingName);
});
