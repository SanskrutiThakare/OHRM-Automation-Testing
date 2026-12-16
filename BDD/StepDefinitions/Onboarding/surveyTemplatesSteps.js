const { Given, When, Then } = require('@cucumber/cucumber');
const { expect } = require('@playwright/test');
const { surveyTemplatesPage } = require('../../../tests/PageObject/Onboarding/OnboardingWorld');
const OnboardingDataLoader = require('../../../tests/TestData/Onboarding/OnboardingDataLoader');

function getOnboardingCredentials() {
  const config = OnboardingDataLoader.fromJson('onboardingData.json');
  return { credentials: config.credentials, baseUrl: config.baseUrl };
}

Given('I open the Survey Templates page', async function () {
  const { credentials, baseUrl } = getOnboardingCredentials();
  await surveyTemplatesPage(this).open(credentials, baseUrl);
});

When('I create every survey template listed in the CSV file', async function () {
  const rows = OnboardingDataLoader.fromCsv('surveyTemplatesData.csv')
    .filter((row) => row.testCase === 'TC_Surveys_25');
  const page = surveyTemplatesPage(this);
  this.createdTemplates = [];

  for (const row of rows) {
    await page.createTemplate(row.value);
    this.createdTemplates.push(row.expected || row.value);
  }
});

Then('every created template appears on the Survey Templates page', async function () {
  const page = surveyTemplatesPage(this);
  expect(this.createdTemplates.length).toBeGreaterThan(0);

  for (const templateName of this.createdTemplates) {
    await page.assertTemplateDisplayed(templateName);
  }
});

When('I search for each template name in the table', async function (dataTable) {
  const rows = dataTable.hashes();
  const page = surveyTemplatesPage(this);
  this.exactTemplateSearches = [];

  for (const row of rows) {
    await page.searchTemplates(row.searchText);
    const visibleTemplates = await page.getVisibleTemplateNames();
    this.exactTemplateSearches.push({
      expectedTemplate: row.expectedTemplate,
      visibleTemplates,
    });
    await page.clearSearchBox();
  }
});

Then('only the matching template is displayed for each search', async function () {
  expect(this.exactTemplateSearches.length).toBeGreaterThan(0);

  for (const result of this.exactTemplateSearches) {
    expect(result.visibleTemplates.length).toBeGreaterThan(0);
    for (const cardText of result.visibleTemplates) {
      expect(cardText.toLowerCase()).toContain(result.expectedTemplate.toLowerCase());
    }
  }
});

When('I search templates using each text in the table', async function (dataTable) {
  const rows = dataTable.hashes();
  const page = surveyTemplatesPage(this);
  this.partialTemplateSearches = [];

  for (const row of rows) {
    await page.searchTemplates(row.searchText);
    const visibleTemplates = await page.getVisibleTemplateNames();
    this.partialTemplateSearches.push({
      expectedMatch: row.expectedMatch,
      visibleTemplates,
    });
    await page.clearSearchBox();
  }
});

Then('matching templates are displayed regardless of letter case or partial text', async function () {
  expect(this.partialTemplateSearches.length).toBeGreaterThan(0);

  for (const result of this.partialTemplateSearches) {
    expect(result.visibleTemplates.length).toBeGreaterThan(0);
    const hasMatch = result.visibleTemplates.some((text) =>
      text.toLowerCase().includes(result.expectedMatch.toLowerCase())
    );
    expect(hasMatch).toBe(true);
  }
});

When('I open Add Survey Template and click Save with a blank name', async function () {
  const page = surveyTemplatesPage(this);
  this.initialTemplateCount = (await page.getVisibleTemplateNames()).length;
  this.templateModal = await page.saveBlankTemplate();
});

Then('I see a required-field message under Name', async function () {
  await surveyTemplatesPage(this).assertRequiredFieldErrorUnderName(this.templateModal);
});

Then('the pop-up stays open and no new template is created', async function () {
  await expect(this.templateModal).toBeVisible();
  const closeBtn = this.templateModal.getByRole('button', { name: /Cancel|Close/i }).first();
  if (await closeBtn.isVisible().catch(() => false)) {
    await closeBtn.click();
  }
  const currentCount = (await surveyTemplatesPage(this).getVisibleTemplateNames()).length;
  expect(currentCount).toBe(this.initialTemplateCount);
});

When('I search for a non-existent template name and clear the Search box', async function (dataTable) {
  const rows = dataTable.hashes();
  const page = surveyTemplatesPage(this);
  this.templateCountBeforeMissingSearch = (await page.getVisibleTemplateNames()).length;

  await page.searchTemplates(rows[0].searchText);
  this.templateCountDuringMissingSearch = (await page.getVisibleTemplateNames()).length;

  await page.clearSearchBox();
  this.templateCountAfterClearingSearch = (await page.getVisibleTemplateNames()).length;
});

Then('no template card is displayed and no error page appears', async function () {
  expect(this.templateCountDuringMissingSearch).toBe(0);
  await surveyTemplatesPage(this).assertNoErrorPage();
});

Then('all templates are shown again after clearing the Search box', async function () {
  expect(this.templateCountAfterClearingSearch).toBe(this.templateCountBeforeMissingSearch);
});
