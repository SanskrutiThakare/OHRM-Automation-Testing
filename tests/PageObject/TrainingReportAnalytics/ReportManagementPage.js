const { expect } = require('@playwright/test');
const BasePage = require('../../BaseClass/BasePage');

class ReportManagementPage extends BasePage {
  constructor(page) {
    super(page);
  }

  async waitForLoaders() {
    await this.page.getByText('Loading', { exact: true })
      .waitFor({ state: 'hidden', timeout: 45000 }).catch(() => {});
    await this.page.locator('.non-oxd-circle-loader')
      .waitFor({ state: 'hidden', timeout: 45000 }).catch(() => {});
    await this.page.locator('.oxd-loading-spinner')
      .waitFor({ state: 'hidden', timeout: 45000 }).catch(() => {});
  }

  async openCustomReports() {
    await this.openReportsCatalogue();
    await this.waitForLoaders();
    await this.page.getByText('New Report', { exact: true }).first()
      .waitFor({ state: 'visible', timeout: 30000 });
  }

  async openScheduledReports() {
    await this.navigate(`${this.baseUrl}/client/#/reports_and_analytics/scheduled_reports`);
    await this.page.waitForLoadState('domcontentloaded');
    await this.page.getByText('Scheduled Reports', { exact: true }).first()
      .waitFor({ state: 'visible', timeout: 30000 });
    await this.waitForLoaders();
  }

  async expandCatalogueToFind(targetLocator) {
    if (await targetLocator.isVisible()) return;
    const viewAllButtons = this.page.locator('[data-test="viewAllButton"]');
    const viewAllCount = await viewAllButtons.count();
    for (let i = 0; i < viewAllCount; i += 1) {
      if (await targetLocator.isVisible()) break;
      const button = viewAllButtons.nth(i);
      if (await button.isVisible()) {
        await button.click();
        await this.waitForLoaders();
      }
    }
  }

  async openReportByName(reportName) {
    await this.openCustomReports();
    const escapedName = this.escapeRegex(reportName);
    const report = this.page.getByRole('link', {
      name: new RegExp(`^${escapedName}(?:\\s|$)`, 'i'),
    }).first();
    await this.expandCatalogueToFind(report);
    await report.waitFor({ state: 'visible', timeout: 30000 });
    await report.click();
    await this.waitForLoaders();
  }

  async fillField(label, value) {
    const field = this.page.getByLabel(label, { exact: false }).first();
    const tagName = await field.evaluate((element) => element.tagName.toLowerCase());
    if (tagName === 'select') {
      await field.selectOption({ label: value });
    } else {
      await field.fill(value);
    }
  }

  async selectMaterializeOption(selectSelector, optionText) {
    const select = this.page.locator(selectSelector);
    await expect(select).toBeAttached({ timeout: 30000 });
    const wrapper = this.page.locator('.select-wrapper', { has: select }).first();
    const dropdownInput = wrapper.locator('input.select-dropdown');
    await expect(dropdownInput).toBeVisible({ timeout: 10000 });
    await dropdownInput.click();
    const matcher = new RegExp(`^[\\s\\u00a0]*${this.escapeRegex(optionText)}[\\s\\u00a0]*$`, 'i');
    const option = wrapper.locator('ul.select-dropdown li').filter({ hasText: matcher }).first();
    await expect(option).toBeVisible({ timeout: 10000 });
    await option.click();
    await expect(dropdownInput).toHaveValue(matcher, { timeout: 10000 });
  }

  async selectLeaveType(leaveType) {
    await this.selectMaterializeOption('#report_type', 'Leave Type');
    await this.selectMaterializeOption('#leave_type', leaveType);
  }

  escapeRegex(value) {
    return String(value).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  }

  async selectIncludeOption(includeOption) {
    await this.selectMaterializeOption('#report_select_filter_include', includeOption);
  }

  async selectCustomReportFilterValue(value) {
    const valueInput = this.page.locator('input[placeholder="Type for hints..."]').last();
    await expect(valueInput).toBeVisible({ timeout: 10000 });
    await valueInput.click();
    await valueInput.fill(value);
    const option = valueInput
      .locator('xpath=following-sibling::ul[contains(@class, "dropdown-content")]//a')
      .filter({ hasText: new RegExp(`^\\s*${this.escapeRegex(value)}\\s*$`, 'i') })
      .first();
    await expect(option).toBeVisible({ timeout: 10000 });
    await option.click();
    await expect.poll(async () => this.page.getByText(value, { exact: true }).last().isVisible(), {
      timeout: 10000,
    }).toBe(true);
  }

  async clickButton(name) {
    const button = this.page.getByRole('button', { name, exact: false }).last();
    if (await button.count()) {
      await button.click();
      return;
    }
    await this.page.getByText(name, { exact: false }).last().click();
  }

  async deleteCustomReportIfExists(name) {
    const matchingRow = () => this.page.locator('.reports-accordion-content-row').filter({
      has: this.page.locator('p.reports-content-row-text', {
        hasText: new RegExp(`^\\s*${this.escapeRegex(name)}\\s*$`, 'i'),
      }),
    });

    await this.expandCatalogueToFind(matchingRow());

    while (await matchingRow().count()) {
      const row = matchingRow().first();
      const deleteButton = row.locator('button[tooltip="Delete"]');
      if (!(await deleteButton.count())) break;
      await deleteButton.click();
      const confirmDelete = this.page.getByRole('button', { name: 'Yes, Delete', exact: true });
      await expect(confirmDelete).toBeVisible({ timeout: 10000 });
      await confirmDelete.click();
      await expect(this.page.getByText(/Successfully Deleted/i).last())
        .toBeVisible({ timeout: 30000 });
      await this.page.locator('.non-oxd-circle-loader')
        .waitFor({ state: 'hidden', timeout: 30000 }).catch(() => {});
    }
  }

  async createCustomReport(name, criteria, criteriaValue, displayField, includeOption = null) {
    await this.openCustomReports();
    await this.deleteCustomReportIfExists(name);
    await this.clickButton('New Report');
    await this.page.getByRole('button', { name: 'Next', exact: false }).click();
    await this.page.locator('input[name="reportName"]').waitFor({ state: 'visible', timeout: 30000 });
    await this.page.locator('input[name="reportName"]').fill(name);
    const nextButton = this.page.getByRole('button', { name: 'Next', exact: false });
    await expect(nextButton).toBeEnabled({ timeout: 30000 });
    await nextButton.click();
    if (includeOption) await this.selectIncludeOption(includeOption);
    await this.page.getByText(criteria, { exact: true }).waitFor({ state: 'visible', timeout: 10000 });
    await this.page.getByText(criteria, { exact: true }).click();
    if (criteriaValue) await this.selectCustomReportFilterValue(criteriaValue);
    await this.page.getByRole('button', { name: 'Next', exact: false }).click();
    await this.page.getByRole('button', { name: 'Add Display Field Group', exact: false })
      .click();
    await this.page.getByText('Personal', { exact: true }).click();
    await this.page.getByText(displayField, { exact: true }).click();
    await this.page.getByRole('button', { name: 'Next', exact: false }).click();
    await this.page.locator('.non-oxd-circle-loader')
      .waitFor({ state: 'hidden', timeout: 45000 });
    const saveButton = this.page.getByRole('button', { name: 'Save', exact: true });
    await expect(saveButton).toBeEnabled({ timeout: 30000 });
    await saveButton.click();
  }

  async saveBlankCustomReport(name) {
    await this.openCustomReports();
    await this.clickButton('New Report');
    await this.page.getByRole('button', { name: 'Next', exact: false }).click();
    await this.page.locator('input[name="reportName"]').waitFor({ state: 'visible', timeout: 30000 });
    await this.page.locator('input[name="reportName"]').fill(name);
    await expect(this.page.getByRole('button', { name: 'Next', exact: false })).toBeDisabled({ timeout: 10000 });
  }

  async assertRequiredError() {
    await expect(this.page.getByText(/required/i).first()).toBeVisible({ timeout: 10000 });
  }

  async createCustomReportForIncludeOption(name, criteria, criteriaValue, displayField, includeOption) {
    await this.createCustomReport(name, criteria, criteriaValue, displayField, includeOption);
  }

  async editCustomReport(name, displayField) {
    await this.openCustomReports();
    const link = this.page.getByRole('link', { name, exact: false }).first();
    await this.expandCatalogueToFind(link);
    await link.waitFor({ state: 'visible', timeout: 30000 });
    await link.click();
    const editButton = this.page.locator(
      '[ng-click*="editReport"], [ui-sref*="report_definition"], .icon-holder[data-original-title="Edit"]'
    ).first();
    await expect(editButton).toBeVisible({ timeout: 30000 });
    await editButton.click();
    await this.page.locator('.non-oxd-circle-loader')
      .waitFor({ state: 'hidden', timeout: 45000 });

    const reportNameInput = this.page.locator('input[name="reportName"]');
    const addGroupButton = this.page.getByRole('button', { name: 'Add Display Field Group', exact: false });
    const prevButton = this.page.getByRole('button', { name: 'Prev', exact: false });
    const saveStepButton = this.page.getByRole('button', { name: 'Save', exact: true });

    // Wait until the report definition wizard finishes hydrating and enables navigation.
    await expect(prevButton).toBeEnabled({ timeout: 30000 });

    if (await reportNameInput.isVisible()) {
      await this.clickButton('Next');
      await this.clickButton('Next');
    } else if (await saveStepButton.isVisible()) {
      await prevButton.click();
      await this.page.locator('.non-oxd-circle-loader')
        .waitFor({ state: 'hidden', timeout: 45000 });
    }

    const fieldCheckbox = this.page.getByLabel(displayField, { exact: true });
    await expect(addGroupButton.or(fieldCheckbox).first()).toBeVisible({ timeout: 30000 });
    if (!(await fieldCheckbox.isVisible())) {
      await expect(addGroupButton).toBeEnabled({ timeout: 30000 });
      await addGroupButton.click();
      await this.page.getByText('Personal', { exact: true }).click();
    }
    await expect(fieldCheckbox).toBeVisible({ timeout: 10000 });
    if (!(await fieldCheckbox.isChecked())) {
      await this.page.getByText(displayField, { exact: true }).click();
    }
    await expect(fieldCheckbox).toBeChecked({ timeout: 10000 });

    await this.clickButton('Next');
    await this.page.locator('.non-oxd-circle-loader')
      .waitFor({ state: 'hidden', timeout: 45000 });
    const saveButton = this.page.getByRole('button', { name: 'Save', exact: true });
    await expect(saveButton).toBeEnabled({ timeout: 30000 });
    await saveButton.click();
  }

  async testCustomReportNameBoundaries(minimumName, maximumLength) {
    await this.openCustomReports();
    await this.clickButton('New Report');
    await this.page.getByRole('button', { name: 'Next', exact: false }).click();
    await this.page.locator('input[name="reportName"]').waitFor({ state: 'visible', timeout: 30000 });
    await this.page.locator('input[name="reportName"]').fill(minimumName);
    await expect(this.page.locator('input[name="reportName"]')).toHaveValue(minimumName);
    const uniqueName = `CucumberBoundary${Date.now()}`;
    const maximumName = uniqueName.padEnd(Number(maximumLength), 'R').slice(0, Number(maximumLength));
    await this.page.locator('input[name="reportName"]').fill(maximumName);
    await expect(this.page.locator('input[name="reportName"]')).toHaveValue(maximumName);
    await expect(this.page.getByRole('button', { name: 'Next', exact: false })).toBeEnabled();
    this.boundaryMaximumName = maximumName;
    await this.page.locator('input[name="reportName"]').fill(`${maximumName}R`);
    await expect(this.page.getByText(/Should not exceed 75 characters/i)).toBeVisible();
    await expect(this.page.getByRole('button', { name: 'Next', exact: false })).toBeDisabled();
  }

  async assertBoundaryHandled() {
    expect(this.boundaryMaximumName).toHaveLength(75);
    await expect(this.page.getByText(/Should not exceed 75 characters/i)).toBeVisible();
  }

  async assertSuccessMessage() {
    await expect(this.page.getByText(/Successfully (Saved|Updated)/i).last())
      .toBeVisible({ timeout: 30000 });
  }

  async runLeaveEntitlementsReport(reportName, leaveType) {
    await this.openReportByName(reportName);
    await this.selectLeaveType(leaveType);
    await this.clickButton('View');
  }

  async assertReportOutputVisible(expectedText = '') {
    await this.waitForLoaders();
    await expect(this.page.locator('body')).toBeVisible();
    if (expectedText) {
      const matcher = new RegExp(expectedText, 'i');
      const outputCell = this.page.locator('th:visible, td:visible, [role="columnheader"]:visible, [role="cell"]:visible')
        .filter({ hasText: matcher })
        .first();
      await expect(outputCell).toBeVisible({ timeout: 45000 });
    }
  }

  formatDisplayDateIfNeeded(isoDate, isFormattedField) {
    if (!isFormattedField) return isoDate;
    const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(isoDate).trim());
    if (!match) return isoDate;
    const date = new Date(Date.UTC(Number(match[1]), Number(match[2]) - 1, Number(match[3])));
    const days = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
    const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
    const day = days[date.getUTCDay()];
    const dd = String(date.getUTCDate()).padStart(2, '0');
    const mon = months[date.getUTCMonth()];
    return `${day}, ${dd} ${mon} ${date.getUTCFullYear()}`;
  }

  async runWithInvertedDates(reportName, startDate, endDate) {
    await this.openReportByName(reportName);
    await this.waitForLoaders();
    const placeholderStart = this.page.locator('input[placeholder="From"]').first();
    const placeholderEnd = this.page.locator('input[placeholder="To"]').first();
    const labelStart = this.page.getByLabel(/Start Date|Joined After/i).first();
    const labelEnd = this.page.getByLabel(/End Date|Joined Before/i).first();
    await expect(placeholderStart.or(labelStart).first()).toBeVisible({ timeout: 30000 });
    const usePlaceholder = await placeholderStart.isVisible();
    const start = usePlaceholder ? placeholderStart : labelStart;
    const end = usePlaceholder ? placeholderEnd : labelEnd;
    await expect(start).toBeVisible({ timeout: 10000 });
    await expect(end).toBeVisible({ timeout: 10000 });
    if (usePlaceholder) {
      await expect(start).not.toHaveValue('', { timeout: 10000 }).catch(() => {});
    }
    await start.fill(this.formatDisplayDateIfNeeded(startDate, usePlaceholder));
    await end.fill(this.formatDisplayDateIfNeeded(endDate, usePlaceholder));
    await end.press('Tab');
    const submitButton = this.page.getByRole('button', { name: /^(View|Generate)$/i }).first();
    if (await submitButton.isVisible()) await submitButton.click();
  }

  async assertValidationMessage() {
    await expect(this.page.getByText(/start date|from date|date range|invalid|before to date/i).first())
      .toBeVisible({ timeout: 10000 });
  }

  async exportCurrentReport(reportName, format) {
    await this.openReportByName(reportName);
    await this.downloadReport(format);
  }

  async downloadReport(format) {
    const extension = format.toLowerCase();
    const upper = format.toUpperCase();
    const directExportButton = this.page.locator(
      `a[aria-label="Download Report As ${upper}"], button.export-icon:has-text("${upper}")`
    ).first();
    const legacyOption = this.page.locator(
      `a[ng-click*="performExportDropdownAction('${extension}')"]`
    );
    const legacyMenuButton = this.page.getByText('Export', { exact: true }).last();

    await expect(directExportButton.or(legacyOption).or(legacyMenuButton).first())
      .toBeVisible({ timeout: 30000 });

    let trigger = directExportButton;
    if (!(await directExportButton.isVisible())) {
      trigger = legacyOption;
      if (!(await trigger.isVisible())) {
        await legacyMenuButton.click();
      }
    }

    await expect(trigger).toBeVisible({ timeout: 10000 });
    [this.currentDownload] = await Promise.all([
      this.page.waitForEvent('download'),
      trigger.click(),
    ]);
  }

  async assertDownloaded(format) {
    expect(this.currentDownload).toBeDefined();
    expect(this.currentDownload.suggestedFilename().toLowerCase()).toContain(`.${format.toLowerCase()}`);
  }

  async runReportWithFilter(reportName, filterKey, filterValue) {
    await this.openReportByName(reportName);
    if (filterKey === 'Leave Type') {
      await this.selectLeaveType(filterValue);
    } else {
      await this.fillField(filterKey, filterValue);
    }
    await this.clickButton('View');
  }

  async exportReportAndCheck(reportName, format, sampleRow) {
    await this.openReportByName(reportName);
    await this.waitForLoaders();
    this.exportExpectedRow = sampleRow;
    await expect(this.page.getByText(sampleRow, { exact: false }).first())
      .toBeVisible({ timeout: 30000 });
    await this.downloadReport(format);
  }

  async assertExportValue(expectedValue) {
    await expect(this.page.getByText(expectedValue, { exact: false }).first())
      .toBeVisible({ timeout: 30000 });
  }

  async runWithNoRecords(reportName, searchValue) {
    await this.openReportByName(reportName);
    await this.waitForLoaders();
    while (await this.page.locator('button[aria-label="Remove"]').count()) {
      await this.page.locator('button[aria-label="Remove"]').first().click();
    }
    const filterInput = this.page.locator('input[placeholder="Type for hints..."]').last();
    await expect(filterInput).toBeVisible({ timeout: 10000 });
    await filterInput.click();
    await filterInput.fill(searchValue);
    const dropdownItems = filterInput.locator('xpath=following-sibling::ul//li');
    await expect(dropdownItems.first()).toBeVisible({ timeout: 10000 });
    const noResultsOption = dropdownItems.filter({ hasText: /No results found/i }).first();
    if (!(await noResultsOption.isVisible().catch(() => false))) {
      const firstOption = dropdownItems.locator('a:not(.noResultsFound)').first();
      if (await firstOption.count()) {
        await firstOption.click();
        await this.clickButton('Generate');
      }
    }
  }

  async assertNoDataState() {
    await expect.poll(async () => {
      const body = await this.page.locator('body').innerText();
      return /no data|no records|no results found|\(0\) Records Found|0 record/i.test(body);
    }, { timeout: 30000 }).toBe(true);
  }

  async searchScheduledReports(keyword) {
    const search = this.page.locator('input[placeholder="Search"]').last();
    await search.fill(keyword);
    await search.press('Enter');
  }

  async assertScheduledReportsVisible(total, activated, deactivated, firstSchedule, secondSchedule) {
    let matchingRows = [];
    await expect.poll(async () => {
      const allRows = await this.page.getByRole('row').all();
      const rows = [];
      for (const row of allRows) {
        const text = (await row.innerText()).trim();
        if (
          text &&
          !/Schedule Name\s+Start Date/i.test(text) &&
          (text.includes(firstSchedule) || text.includes(secondSchedule))
        ) rows.push(text);
      }
      matchingRows = rows;
      return rows.length;
    }, { timeout: 30000 }).toBe(Number(total));
    expect(matchingRows.filter((text) => /\bActivated\b/.test(text))).toHaveLength(Number(activated));
    expect(matchingRows.filter((text) => /\bDeactivated\b/.test(text))).toHaveLength(Number(deactivated));
    expect(matchingRows.some((text) => text.includes(firstSchedule))).toBe(true);
    expect(matchingRows.some((text) => text.includes(secondSchedule))).toBe(true);
  }

  async assertScheduledNoData() {
    await expect.poll(async () => {
      const body = await this.page.locator('body').innerText();
      return /\(0\) Schedules Found|Sorry, No Data Found|No (Data|Records) Found/i.test(body);
    }, { timeout: 30000 }).toBe(true);
  }

  async filterScheduledReports(status) {
    await this.page.getByText(status, { exact: true }).first().click();
    if (status === 'All') {
      const rows = await this.page.getByRole('row').all();
      this.totalScheduleCount = 0;
      this.activatedScheduleCount = 0;
      this.deactivatedScheduleCount = 0;
      for (const row of rows) {
        const text = (await row.innerText()).trim();
        if (text && !/Schedule Name\s+Start Date/i.test(text)) {
          this.totalScheduleCount += 1;
          if (/\bActivated\b/.test(text)) this.activatedScheduleCount += 1;
          if (/\bDeactivated\b/.test(text)) this.deactivatedScheduleCount += 1;
        }
      }
    }
  }

  async assertScheduledStatus(status) {
    const allRows = await this.page.getByRole('row').all();
    const scheduleRows = [];
    for (const row of allRows) {
      const text = (await row.innerText()).trim();
      if (text && !/Schedule Name\s+Start Date/i.test(text)) scheduleRows.push(text);
    }
    const expectedCount = status === 'All'
      ? this.totalScheduleCount
      : status === 'Activated'
        ? this.activatedScheduleCount
        : this.deactivatedScheduleCount;
    expect(scheduleRows).toHaveLength(expectedCount);
    if (status === 'Activated') {
      expect(scheduleRows.every((text) => /\bActivated\b/.test(text))).toBe(true);
    }
    if (status === 'Deactivated') {
      expect(scheduleRows.every((text) => /\bDeactivated\b/.test(text))).toBe(true);
    }
  }

  async assertScheduleSearch(count, name) {
    await expect.poll(async () => {
      const body = await this.page.locator('body').innerText();
      const rows = await this.page.getByRole('row').all();
      const scheduleRows = [];
      for (const row of rows) {
        const text = (await row.innerText()).trim();
        if (text && !/Schedule Name\s+Start Date/i.test(text)) scheduleRows.push(text);
      }
      return new RegExp(`\\(${count}\\) Schedules? Found`).test(body)
        && scheduleRows.length === Number(count)
        && (Number(count) === 0 || scheduleRows.some((text) => text.includes(name)));
    }, { timeout: 30000 }).toBe(true);
  }

  async openSchedule(name) {
    const row = this.page.getByRole('row').filter({ hasText: name }).first();
    await expect(row).toBeVisible({ timeout: 30000 });
    this.scheduleNameBeingUpdated = name;
    this.scheduleRowText = await row.innerText();
    await row.getByText(name, { exact: true }).click();
    await this.page.locator('#addScheduleForm_scheduleName')
      .waitFor({ state: 'visible', timeout: 30000 });
    await this.waitForLoaders();
  }

  async assertScheduleMetadata(startDate, createdBy, status) {
    expect(this.scheduleRowText).toContain(startDate);
    expect(this.scheduleRowText).toContain(createdBy);
    expect(this.scheduleRowText).toContain(status);
  }

  async switchReportTabsRepeatedly(repeatCount) {
    for (let index = 0; index < Number(repeatCount); index += 1) {
      await this.openReportsCatalogue();
      await this.openScheduledReports();
    }
  }

  async assertActiveReportTab() {
    await expect(this.page).toHaveURL(/scheduled_reports$/);
    await expect(this.page.getByText('Scheduled Reports', { exact: true }).first()).toBeVisible();
  }

  async deleteScheduleIfExists(scheduleName) {
    const matchingRow = this.page.getByRole('row').filter({
      has: this.page.getByText(scheduleName, { exact: true }),
    });
    while (await matchingRow.count()) {
      const row = matchingRow.first();
      const checkbox = row.locator('input[type="checkbox"]');
      const matchingRowCount = await matchingRow.count();
      if (!(await checkbox.isChecked())) {
        await checkbox.locator('xpath=..').click({ force: true });
        await expect(checkbox).toBeChecked({ timeout: 10000 });
      }
      const deleteSelected = this.page.getByRole('button', { name: 'Delete Selected', exact: true });
      await expect(deleteSelected).toBeVisible({ timeout: 10000 });
      await deleteSelected.click();
      const confirmDelete = this.page.getByRole('button', { name: 'Yes, Delete', exact: true });
      await expect(confirmDelete).toBeVisible({ timeout: 10000 });
      await confirmDelete.click();
      await expect(this.page.getByText(/Successfully Deleted/i).last())
        .toBeVisible({ timeout: 30000 });
      await this.waitForLoaders();
      await expect.poll(() => matchingRow.count(), { timeout: 30000 })
        .toBeLessThan(matchingRowCount);
    }
  }

  async selectOxdDropdownOption(inputSelector, optionText) {
    const trigger = this.page.locator(inputSelector).locator('..');
    await trigger.click();
    const matcher = new RegExp(`^\\s*${this.escapeRegex(optionText)}\\s*$`, 'i');
    const option = this.page.getByRole('option', { name: matcher }).first();
    await expect(option).toBeVisible({ timeout: 10000 });
    const optionClass = await option.getAttribute('class') || '';
    if (/--disabled/.test(optionClass)) {
      throw new Error(`The "${optionText}" option is unavailable for "${inputSelector}".`);
    }
    await option.click();
    await this.assertOxdDropdownValue(inputSelector, trigger, matcher);
  }

  async selectFirstAvailableOxdDropdownOption(inputSelector) {
    const trigger = this.page.locator(inputSelector).locator('..');
    await trigger.click();
    const options = this.page.getByRole('option');
    const optionCount = await options.count();
    for (let index = 0; index < optionCount; index += 1) {
      const option = options.nth(index);
      if (!(await option.isVisible())) continue;
      const optionClass = await option.getAttribute('class') || '';
      if (/--disabled/.test(optionClass)) continue;
      const optionText = (await option.innerText()).trim();
      if (!optionText) continue;
      await option.click();
      await this.assertOxdDropdownValue(
        inputSelector,
        trigger,
        new RegExp(`^\\s*${this.escapeRegex(optionText)}\\s*$`, 'i')
      );
      return optionText;
    }
    throw new Error(`No available option was found for "${inputSelector}".`);
  }

  async assertOxdDropdownValue(inputSelector, trigger, matcher) {
    const selectedContent = trigger.locator('.selected-content');
    if (await selectedContent.count()) {
      await expect(selectedContent).toHaveText(matcher, { timeout: 10000 });
    } else {
      const selectedPlaceholder = trigger.locator('.select-placeholder');
      if (await selectedPlaceholder.count()) {
        await expect(selectedPlaceholder).toHaveText(matcher, { timeout: 10000 });
      } else {
        await expect(this.page.locator(inputSelector)).toHaveValue(matcher, { timeout: 10000 });
      }
    }
  }

  async selectScheduleReport(reportName) {
    const reportField = this.page.locator('#addScheduleForm_report');
    await reportField.fill(reportName);
    const matcher = new RegExp(`^\\s*${this.escapeRegex(reportName)}\\s*$`, 'i');
    const option = this.page.getByRole('option', { name: matcher }).first();
    await expect(option).toBeVisible({ timeout: 15000 });
    await option.click();
  }

  async addScheduleRecipient(recipient) {
    const recipientField = this.page.locator('[data-test="email-recipient-text"]');
    await recipientField.fill(recipient);
    await this.page.locator('[data-test="add-email-recipient"]').click();
  }

  async createSchedule(scheduleName, report, frequency, recipient, time = '09:00', format = 'CSV') {
    await this.openScheduledReports();
    await this.deleteScheduleIfExists(scheduleName);
    await this.clickButton('Create Schedule');
    await this.page.locator('#addScheduleForm_scheduleName')
      .waitFor({ state: 'visible', timeout: 30000 });
    await this.waitForLoaders();
    this.lastScheduleName = scheduleName;
    await this.page.locator('#addScheduleForm_scheduleName').fill(this.lastScheduleName);

    await this.selectOxdDropdownOption('#addScheduleForm_frequency', frequency);
    await this.selectScheduleReport(report);

    await this.page.getByText('Email', { exact: true }).last().click({ force: true });
    await this.addScheduleRecipient(recipient);

    await this.page.locator('#addScheduleForm_gdprConsent_1').check({ force: true });

    if (time === 'AUTO') {
      await this.selectFirstAvailableOxdDropdownOption('#addScheduleForm_hours');
      await this.selectFirstAvailableOxdDropdownOption('#addScheduleForm_minutes');
    } else {
      const timeParts = time.split(':');
      await this.selectOxdDropdownOption('#addScheduleForm_hours', timeParts[0]);
      await this.selectOxdDropdownOption('#addScheduleForm_minutes', timeParts[1]);
    }
    await this.page.locator(`input[value="${format.toLowerCase()}"]`).check({ force: true });
    const saveResponsePromise = this.page.waitForResponse((response) =>
      new URL(response.url()).pathname.endsWith('/api/scheduleReports') &&
      response.request().method() === 'POST',
    { timeout: 30000 });
    await this.page.getByRole('button', { name: 'Save', exact: true }).click();
    const saveResponse = await saveResponsePromise;
    if (!saveResponse.ok()) {
      throw new Error(`Saving the scheduled report failed with HTTP ${saveResponse.status()}.`);
    }
    await expect(this.page).toHaveURL(/scheduled_report\/scheduleId\/$/, { timeout: 30000 });
  }

  async assertScheduleSaved(frequency = '') {
    await this.openScheduledReports();
    const savedSchedule = this.page.getByRole('row')
      .filter({ hasText: this.lastScheduleName });
    await expect(savedSchedule).toBeVisible({ timeout: 30000 });
    if (frequency) await expect(savedSchedule).toContainText(frequency, { timeout: 10000 });
  }

  async saveInvalidSchedule(scheduleName, reportName, recipient) {
    await this.openScheduledReports();
    await this.clickButton('Create Schedule');
    await this.page.locator('#addScheduleForm_scheduleName')
      .waitFor({ state: 'visible', timeout: 30000 });
    await this.waitForLoaders();
    await this.page.locator('#addScheduleForm_scheduleName').fill(scheduleName);
    if (reportName) {
      await this.selectScheduleReport(reportName);
    }
    await this.page.getByText('Email', { exact: true }).last().click({ force: true });
    await this.addScheduleRecipient(recipient);
    await this.page.getByRole('button', { name: 'Save', exact: true }).click();
  }

  async assertScheduleValidation() {
    const messages = await this.getValidationMessages();
    const invalidFields = await this.page.locator(
      '#addScheduleForm_report[aria-invalid="true"], #addScheduleForm_report:invalid, ' +
      '[data-test="email-recipient-text"][aria-invalid="true"], ' +
      '[data-test="email-recipient-text"]:invalid'
    ).count();
    expect(messages.length + invalidFields).toBeGreaterThan(0);
  }

  async updateSchedule(scheduleName, action, updatedValue) {
    await this.openScheduledReports();
    await this.openSchedule(scheduleName);
    if (action === 'Frequency') {
      await this.selectOxdDropdownOption('#addScheduleForm_frequency', updatedValue);
    }
    if (action === 'Deactivate') {
      await this.page.getByRole('button', { name: 'Activated', exact: true }).click();
      await this.page.getByText('Deactivated', { exact: true }).last().click();
    }
    const updateResponsePromise = this.page.waitForResponse((response) =>
      /^\/api\/scheduleReport\/\d+$/.test(new URL(response.url()).pathname) &&
      response.request().method() === 'PATCH',
    { timeout: 30000 });
    await this.page.getByRole('button', { name: 'Update', exact: true }).click();
    const updateResponse = await updateResponsePromise;
    if (!updateResponse.ok()) {
      throw new Error(`Updating the scheduled report failed with HTTP ${updateResponse.status()}.`);
    }
    await this.openScheduledReports();
  }

  async assertScheduleUpdate(expectedState) {
    await this.openScheduledReports();
    const updatedSchedule = this.page.getByRole('row')
      .filter({ hasText: this.scheduleNameBeingUpdated });
    await expect(updatedSchedule).toContainText(expectedState, { timeout: 30000 });
  }

  async testScheduleDateBoundaries(pastDate, futureDate) {
    await this.openScheduledReports();
    await this.clickButton('Create Schedule');
    const startDate = this.page.locator('#addScheduleForm_startDate');
    await startDate.fill(pastDate);
    await expect(startDate).toHaveValue(pastDate);
    await startDate.fill(futureDate);
    await expect(startDate).toHaveValue(futureDate);
    this.scheduleFutureBoundary = futureDate;
  }

  async assertScheduleDateResult() {
    await expect(this.page.locator('#addScheduleForm_startDate'))
      .toHaveValue(this.scheduleFutureBoundary);
    await expect(this.page.locator('[role="alert"], .validation-error, .error'))
      .toHaveCount(0);
  }
}

module.exports = ReportManagementPage;
