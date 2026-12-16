const { expect } = require('@playwright/test');
const RecruitmentPage = require('./RecruitmentPage');

function escapeRegex(value) {
  return String(value).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

/**
 * Page Object for the OrangeHRM Recruitment Vacancies page.
 */
class VacanciesPage extends RecruitmentPage {
  async open() {
    await this.openRecruitment();
    await this.openTab('Vacancies');
  }

  vacancyRows() {
    return this.page.locator(
      'table tbody tr, .oxd-table-body .oxd-table-row, .vacancy-card, [data-testid="vacancy-row"]'
    );
  }

  vacancyRow(vacancyTitle) {
    return this.vacancyRows().filter({ hasText: vacancyTitle }).first();
  }

  async getVacancyTitles() {
    const rows = this.vacancyRows();
    const count = await rows.count();
    const titles = [];
    for (let index = 0; index < count; index += 1) {
      const row = rows.nth(index);
      if (!(await row.isVisible().catch(() => false))) continue;
      const cell = row.locator('td:nth-child(2), .oxd-table-cell:nth-child(2), a').first();
      const text = (await cell.innerText().catch(() => row.innerText())).trim();
      if (text) titles.push(text.split('\n')[0].trim());
    }
    return titles;
  }

  async assertVacancyPresent(vacancyTitle) {
    await expect(this.vacancyRow(vacancyTitle)).toBeVisible({ timeout: 15000 });
  }

  async assertNoVacancyRecordsMessage() {
    await expect(
      this.page.getByText(/No Records Found|No vacancies found/i).first()
    ).toBeVisible({ timeout: 15000 });
  }

  async assertNoVacancyCards() {
    expect(await this.getVacancyTitles()).toHaveLength(0);
  }

  // --- Add Vacancy ---
  async openAddVacancyModal() {
    await this.recruitmentActions.clickButton('Add Vacancy').catch(async () => {
      await this.recruitmentActions.clickButton('Add');
    });
    await expect(this.page.locator('form, .modal, [role="dialog"]').first()).toBeVisible({ timeout: 15000 });
  }

  async fillVacancyDetails({ vacancy, jobTitle, location, hiringManager, positions }) {
    if (vacancy) await this.recruitmentActions.fillField('Vacancy', vacancy);
    if (jobTitle) await this.recruitmentActions.selectOption('Job Title', jobTitle);
    if (location) await this.recruitmentActions.selectOption('Location', location);
    if (hiringManager) await this.recruitmentActions.selectAutocomplete('Hiring Manager', hiringManager);
    if (positions) await this.recruitmentActions.fillField('Number of Positions', positions).catch(async () => {
      await this.recruitmentActions.fillField('Positions', positions);
    });
  }

  async clickSaveAndContinue() {
    await this.recruitmentActions.clickButton('Save and Continue').catch(async () => {
      await this.recruitmentActions.clickButton('Save');
    });
    await this.recruitmentActions.waitForPreloaderToHide();
  }

  async assertVacancySavedAndWorkflowOpened(vacancyTitle) {
    await expect(this.page.getByText(/Workflow/i).first()).toBeVisible({ timeout: 15000 });
    await this.openTab('Vacancies');
    await this.assertVacancyPresent(vacancyTitle);
  }

  // --- Vacancy Filters & View Candidates ---
  filterPopup() {
    return this.page.locator('.modal, [role="dialog"], .oxd-dialog-container-default').first();
  }

  async openFilterVacanciesPopup() {
    const filterBtn = this.page.locator(
      'button[aria-label*="Filter" i], button:has-text("Filter"), [data-tooltip="Filter"]'
    ).first();
    await expect(filterBtn).toBeVisible({ timeout: 15000 });
    await filterBtn.click();
    await expect(this.filterPopup()).toBeVisible({ timeout: 10000 });
  }

  async selectFilterLocation(location) {
    await this.recruitmentActions.selectOption('Location', location, this.filterPopup());
  }

  async typeAndPickHiringManager(manager) {
    await this.recruitmentActions.selectAutocomplete('Hiring Manager', manager, this.filterPopup());
  }

  async enterFilterDateRange(fromDate, toDate) {
    const popup = this.filterPopup();
    await this.recruitmentActions.fillField('From', fromDate, popup);
    await this.recruitmentActions.fillField('To', toDate, popup);
  }

  async clickFilterSearch() {
    await this.recruitmentActions.clickButton('Search', this.filterPopup());
    await this.recruitmentActions.waitForPreloaderToHide();
  }

  async assertAllVacanciesHaveText(expectedText) {
    const rows = this.vacancyRows();
    const count = await rows.count();
    expect(count).toBeGreaterThan(0);
    for (let index = 0; index < count; index += 1) {
      await expect(rows.nth(index)).toContainText(expectedText);
    }
  }

  async hoverVacancyRow(vacancyTitle) {
    const row = this.vacancyRow(vacancyTitle);
    await expect(row).toBeVisible({ timeout: 15000 });
    await row.hover();
  }

  async clickViewCandidatesIcon(vacancyTitle) {
    const row = this.vacancyRow(vacancyTitle);
    const icon = row.locator('button[aria-label*="View Candidates" i], [data-tooltip*="View Candidates" i], a[title*="Candidates" i], .view-candidates').first();
    await expect(icon).toBeVisible({ timeout: 10000 });
    await icon.click();
  }

  async assertStageCountsPopup(stage, vacancyTitle) {
    const popup = this.filterPopup();
    await expect(popup).toBeVisible({ timeout: 10000 });
    await expect(popup).toContainText(new RegExp(escapeRegex(vacancyTitle), 'i'));
    await expect(popup).toContainText(new RegExp(escapeRegex(stage), 'i'));
  }

  async assertDateRangeValidation() {
    const popup = this.filterPopup();
    await expect(
      popup.locator('.oxd-input-field-error-message, .validation-error, .help-block').first()
    ).toBeVisible({ timeout: 10000 });
  }

  async assertFilterPopupOpen() {
    await expect(this.filterPopup()).toBeVisible({ timeout: 10000 });
  }
}

module.exports = VacanciesPage;
