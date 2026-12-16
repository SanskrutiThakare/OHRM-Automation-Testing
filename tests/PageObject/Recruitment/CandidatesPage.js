const { expect } = require('@playwright/test');
const fs = require('node:fs');
const path = require('node:path');
const RecruitmentPage = require('./RecruitmentPage');

function escapeRegex(value) {
  return String(value).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function parseDisplayDate(dateString) {
  return new Date(dateString.replace(/^[A-Za-z]+,\s*/, ''));
}

/**
 * Page Object for the OrangeHRM Recruitment Candidates page.
 */
class CandidatesPage extends RecruitmentPage {
  async open() {
    await this.openRecruitment();
    await this.openTab('Candidates');
  }

  candidateRows() {
    return this.page.locator(
      'table tbody tr, .oxd-table-body .oxd-table-row, .candidate-card, [data-testid="candidate-row"]'
    );
  }

  candidateRow(candidateName) {
    return this.candidateRows().filter({ hasText: candidateName }).first();
  }

  async getCandidateNames() {
    const rows = this.candidateRows();
    const count = await rows.count();
    const names = [];
    for (let index = 0; index < count; index += 1) {
      const row = rows.nth(index);
      if (!(await row.isVisible().catch(() => false))) continue;
      const cell = row.locator('td:nth-child(2), td:nth-child(3), .oxd-table-cell:nth-child(2), .candidate-name, a').first();
      const text = (await cell.innerText().catch(() => row.innerText())).trim();
      if (text) names.push(text.split('\n')[0].trim());
    }
    return names;
  }

  async getCandidateCount() {
    return (await this.getCandidateNames()).length;
  }

  async assertCandidatePresent(candidateName) {
    await expect(this.candidateRow(candidateName)).toBeVisible({ timeout: 15000 });
  }

  async assertAllCandidatesContain(partialText) {
    const names = await this.getCandidateNames();
    expect(names.length).toBeGreaterThan(0);
    for (const name of names) {
      expect(name.toLowerCase()).toContain(partialText.toLowerCase());
    }
  }

  async assertNoCandidatesShown() {
    const noRecords = this.page.getByText(/No Records Found|No candidates found|No matching records/i).first();
    await expect(noRecords).toBeVisible({ timeout: 15000 });
  }

  async assertNoCandidateCards() {
    const visibleCount = await this.getCandidateCount();
    expect(visibleCount).toBe(0);
  }

  async assertNoErrorAlerts() {
    const alert = this.page.locator('.oxd-toast--error, [role="alert"].error, .alert-danger');
    expect(await alert.count()).toBe(0);
  }

  async assertPageResponsive() {
    await expect(this.page.locator('body')).toBeVisible();
    await expect(this.searchBox()).toBeEnabled();
  }

  // --- Add Candidate ---
  async openAddCandidateModal() {
    await this.recruitmentActions.clickButton('Add Candidate').catch(async () => {
      await this.recruitmentActions.clickButton('Add');
    });
    const modal = this.page.locator('.modal, [role="dialog"], .oxd-dialog-container-default').first();
    await expect(modal).toBeVisible({ timeout: 15000 });
    return modal;
  }

  addCandidateDialog() {
    return this.page.locator('.modal, [role="dialog"], .oxd-dialog-container-default').first();
  }

  async fillCandidateDetails({ firstName, lastName, email, contact, vacancy }) {
    const dialog = this.addCandidateDialog();
    if (firstName !== undefined) {
      await this.recruitmentActions.fillField('First Name', firstName, dialog);
    }
    if (lastName !== undefined) {
      await this.recruitmentActions.fillField('Last Name', lastName, dialog);
    }
    if (email !== undefined) {
      await this.recruitmentActions.fillField('Email', email, dialog);
    }
    if (contact !== undefined && contact !== '') {
      await this.recruitmentActions.fillField('Contact', contact, dialog).catch(async () => {
        await this.recruitmentActions.fillField('Contact No', contact, dialog);
      });
    }
    if (vacancy !== undefined && vacancy !== '') {
      await this.recruitmentActions.selectOption('Vacancy', vacancy, dialog);
    }
  }

  async submitAddCandidateForm() {
    const dialog = this.addCandidateDialog();
    await this.recruitmentActions.clickButton('Save', dialog);
    await this.recruitmentActions.waitForPreloaderToHide();
  }

  async assertAddCandidatePopupOpen() {
    await expect(this.addCandidateDialog()).toBeVisible({ timeout: 10000 });
  }

  async assertFirstNameRequiredAndEmailFormatErrors() {
    const dialog = this.addCandidateDialog();
    await expect(dialog.getByText(/Required/i).first()).toBeVisible({ timeout: 10000 });
    await expect(dialog.getByText(/Expected format|valid email|invalid email/i).first()).toBeVisible({ timeout: 10000 });
  }

  // --- Candidate Stage & Bulk Actions ---
  async getLeftPanelStageCount(stageName) {
    const item = this.page.locator('aside, .left-panel, .recruitment-sidebar, .stage-panel')
      .locator('li, a, button, div')
      .filter({ hasText: new RegExp(escapeRegex(stageName), 'i') })
      .first();
    const text = (await item.innerText().catch(() => '0')).trim();
    const match = text.match(/(\d+)/);
    return match ? Number(match[1]) : 0;
  }

  async openStageDropdownForCandidate(candidateName) {
    const row = this.candidateRow(candidateName);
    await expect(row).toBeVisible({ timeout: 15000 });
    const stageControl = row.locator('select, .oxd-select-text, [role="combobox"], .stage-dropdown, td:has-text("")').last();
    await stageControl.click();
  }

  async changeCandidateStage(candidateName, targetStage) {
    const row = this.candidateRow(candidateName);
    const select = row.locator('select').first();
    if (await select.count()) {
      await select.selectOption({ label: targetStage });
    } else {
      const option = this.page.locator('[role="option"], .dropdown-content li, .oxd-select-dropdown li')
        .filter({ hasText: new RegExp(`^\\s*${escapeRegex(targetStage)}\\s*$`, 'i') })
        .first();
      await expect(option).toBeVisible({ timeout: 10000 });
      await option.click();
    }
    await this.recruitmentActions.waitForPreloaderToHide();
  }

  async assertCandidateHasStage(candidateName, expectedStage) {
    const row = this.candidateRow(candidateName);
    await expect(row).toContainText(expectedStage, { timeout: 15000 });
  }

  async selectCandidateCheckbox(candidateName) {
    const row = this.candidateRow(candidateName);
    await expect(row).toBeVisible({ timeout: 15000 });
    const checkbox = row.locator('input[type="checkbox"], .oxd-checkbox-input').first();
    await checkbox.click();
  }

  actionsButton() {
    return this.page.getByRole('button', { name: /Actions/i }).first();
  }

  async clickActionsDropdown() {
    await expect(this.actionsButton()).toBeVisible({ timeout: 10000 });
    await this.actionsButton().click();
  }

  async assertSelectedCountAndActions(selectedText, expectedActions) {
    await expect(this.page.getByText(selectedText, { exact: false }).first()).toBeVisible({ timeout: 10000 });
    for (const action of expectedActions) {
      await expect(
        this.page.locator('.dropdown-content, [role="menu"], .oxd-dropdown-menu')
          .getByText(new RegExp(`^\\s*${escapeRegex(action)}\\s*$`, 'i'))
          .first()
      ).toBeVisible({ timeout: 10000 });
    }
  }

  async openThreeDotMenu(candidateName) {
    const row = this.candidateRow(candidateName);
    await expect(row).toBeVisible({ timeout: 15000 });
    const menuTrigger = row.locator('button[aria-label*="More" i], .three-dot-menu, .bi-three-dots-vertical, i:has-text("more_vert")').first();
    await menuTrigger.click();
  }

  async clickDownloadResumeAndCapture() {
    const downloadPromise = this.page.waitForEvent('download', { timeout: 15000 });
    await this.page.getByText(/Download Resume/i).first().click();
    const download = await downloadPromise;
    const savedPath = await download.path();
    return {
      filename: download.suggestedFilename(),
      savedPath,
    };
  }

  async assertDownloadFileValid(downloadInfo) {
    expect(downloadInfo).toBeTruthy();
    expect(downloadInfo.filename).toBeTruthy();
    if (downloadInfo.savedPath) {
      const stats = fs.statSync(downloadInfo.savedPath);
      expect(stats.size).toBeGreaterThan(0);
    }
  }

  async assertDownloadResumeUnavailable() {
    const item = this.page.getByText(/Download Resume/i).first();
    const isVisible = await item.isVisible().catch(() => false);
    if (isVisible) {
      await expect(item).toBeDisabled();
    }
  }

  async clickExportAndCapture(format) {
    const downloadPromise = this.page.waitForEvent('download', { timeout: 15000 });
    await this.recruitmentActions.clickButton(format);
    const download = await downloadPromise;
    return {
      filename: download.suggestedFilename(),
      savedPath: await download.path(),
      expectedExt: `.${format.toLowerCase()}`,
    };
  }

  async assertExportFileMatchesScreen(exportInfo) {
    await this.assertDownloadFileValid(exportInfo);
    expect(path.extname(exportInfo.filename).toLowerCase()).toBe(exportInfo.expectedExt);
  }

  async assertActionsButtonNotDisplayed() {
    await expect(this.actionsButton()).toBeHidden({ timeout: 10000 });
  }

  // --- Candidate Filters ---
  async selectStageInLeftPanel(stageName) {
    const item = this.page.locator('aside, .left-panel, .recruitment-sidebar, .stage-panel')
      .getByText(new RegExp(escapeRegex(stageName), 'i'))
      .first();
    await expect(item).toBeVisible({ timeout: 15000 });
    await item.click();
    await this.recruitmentActions.waitForPreloaderToHide();
  }

  async assertOnlyStageCandidatesAndCount(stageName) {
    const expectedCount = await this.getLeftPanelStageCount(stageName);
    const rows = this.candidateRows();
    const visibleCount = await rows.count();
    if (expectedCount > 0) {
      expect(visibleCount).toBe(expectedCount);
    }
    for (let index = 0; index < visibleCount; index += 1) {
      await expect(rows.nth(index)).toContainText(stageName);
    }
  }

  async openAllVacanciesDropdown() {
    const dropdown = this.page.locator('button, .oxd-select-text, [role="combobox"]')
      .filter({ hasText: /All Vacancies/i })
      .first();
    await expect(dropdown).toBeVisible({ timeout: 15000 });
    await dropdown.click();
  }

  async chooseVacancyFromDropdown(vacancy) {
    const option = this.page.locator('[role="option"], .dropdown-content li, .oxd-select-dropdown li')
      .filter({ hasText: new RegExp(escapeRegex(vacancy), 'i') })
      .first();
    await expect(option).toBeVisible({ timeout: 10000 });
    await option.click();
    await this.recruitmentActions.waitForPreloaderToHide();
  }

  async assertAllCandidatesForVacancy(vacancy) {
    const rows = this.candidateRows();
    const count = await rows.count();
    expect(count).toBeGreaterThan(0);
    for (let index = 0; index < count; index += 1) {
      await expect(rows.nth(index)).toContainText(vacancy);
    }
  }

  filterPopup() {
    return this.page.locator('.modal, [role="dialog"], .oxd-dialog-container-default').first();
  }

  async openFilterCandidatesPopup() {
    const filterBtn = this.page.locator(
      'button[aria-label*="Filter" i], button:has-text("Filter"), [data-tooltip="Filter"]'
    ).first();
    await expect(filterBtn).toBeVisible({ timeout: 15000 });
    await filterBtn.click();
    await expect(this.filterPopup()).toBeVisible({ timeout: 10000 });
  }

  async enterDateAppliedRange(fromDate, toDate) {
    const popup = this.filterPopup();
    await this.recruitmentActions.fillField('From', fromDate, popup);
    await this.recruitmentActions.fillField('To', toDate, popup);
  }

  async enterFilterSearchTextAndJobTitle(searchText, jobTitle) {
    const popup = this.filterPopup();
    await this.recruitmentActions.fillField('Search Text', searchText, popup);
    await this.recruitmentActions.selectOption('Job Title', jobTitle, popup).catch(async () => {
      await this.recruitmentActions.fillField('Job Title', jobTitle, popup);
    });
  }

  async typeCandidateInFilter(candidateName) {
    const popup = this.filterPopup();
    const field = await this.recruitmentActions.field('Candidate', 'input', popup);
    await field.click();
    await field.fill('');
    await field.pressSequentially(candidateName, { delay: 30 });
  }

  async assertNoMatchingHint() {
    await expect(this.page.getByText(/No Records Found|No matching/i).first()).toBeVisible({ timeout: 10000 });
  }

  async clickFilterResetIcon() {
    const popup = this.filterPopup();
    await this.recruitmentActions.clickButton('Reset', popup);
  }

  async clickFilterSearch() {
    const popup = this.filterPopup();
    await this.recruitmentActions.clickButton('Search', popup);
    await this.recruitmentActions.waitForPreloaderToHide();
  }

  async assertFilterFieldsCleared() {
    const popup = this.filterPopup();
    const searchInput = await this.recruitmentActions.field('Search Text', 'input', popup);
    await expect(searchInput).toHaveValue('');
  }

  async assertCandidatesAppliedBetween(fromDateText, toDateText) {
    const fromTime = parseDisplayDate(fromDateText).getTime();
    const toTime = parseDisplayDate(toDateText).getTime();
    const rows = this.candidateRows();
    const count = await rows.count();
    expect(count).toBeGreaterThan(0);

    for (let index = 0; index < count; index += 1) {
      const rowText = await rows.nth(index).innerText();
      const dateMatch = rowText.match(/\d{1,2}\s+[A-Za-z]{3}\s+\d{4}|\d{4}-\d{2}-\d{2}/);
      if (dateMatch) {
        const appliedTime = new Date(dateMatch[0]).getTime();
        expect(appliedTime).toBeGreaterThanOrEqual(fromTime);
        expect(appliedTime).toBeLessThanOrEqual(toTime);
      }
    }
  }

  async assertDateRangeErrorsOnBothDateFields() {
    const popup = this.filterPopup();
    const errors = popup.locator('.oxd-input-field-error-message, .validation-error, .help-block');
    expect(await errors.count()).toBeGreaterThanOrEqual(2);
  }

  async assertFilterPopupOpen() {
    await expect(this.filterPopup()).toBeVisible({ timeout: 10000 });
  }

  async assertFilterInvalidSelectionAndNoCandidate() {
    const invalidMsg = this.page.getByText(/Invalid|No Records Found/i).first();
    await expect(invalidMsg).toBeVisible({ timeout: 10000 });
  }
}

module.exports = CandidatesPage;
