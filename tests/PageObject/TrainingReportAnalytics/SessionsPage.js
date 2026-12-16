const { expect } = require('@playwright/test');
const BasePage = require('../../BaseClass/BasePage');

class SessionsPage extends BasePage {
  constructor(page) {
    super(page, { trainingFrame: true });
  }

  async #field(label) {
    const candidates = {
      'Session Name': ['Session Name', 'Name', 'Title'],
      'Start Date': ['Start Date', 'Start date'],
      'End Date': ['End Date', 'End date'],
      Location: ['Delivery Location', 'Location'],
      'Meeting Link': ['Meeting Link', 'Online Link', 'URL', 'Link'],
    }[label] || [label];

    for (const candidate of candidates) {
      const escaped = candidate.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      const accessibleField = this.scope.getByRole('textbox', { name: new RegExp(`^${escaped}`, 'i') }).first();
      if (await accessibleField.count()) return accessibleField;

      const labelText = this.scope.getByText(candidate, { exact: true }).last();
      const siblingField = labelText.locator('..').getByRole('textbox').first();
      if (await siblingField.count()) return siblingField;
    }

    const nameParts = {
      'Session Name': ['name', 'title'],
      'Start Date': ['scheduleddate'],
      'End Date': ['duedate'],
      Location: ['deliverylocation'],
      'Meeting Link': ['url', 'link'],
    }[label] || [label.toLowerCase().replace(/\s+/g, '_')];
    for (const part of nameParts) {
      const field = this.scope.locator(`input[name*="addSession" i][name*="${part}" i]`).first();
      if (await field.count()) return field;
    }
    const fallback = this.scope.getByRole('textbox', { name: new RegExp(`^${label}`, 'i') }).first();
    if (await fallback.count()) return fallback;
    throw new Error(`The session form does not expose a "${label}" text field.`);
  }

  async #fieldGroup(label) {
    const labels = label === 'Location'
      ? ['Delivery Location', 'Location']
      : label === 'Course'
        ? ['Course', 'Course*']
        : [label];
    for (const candidate of labels) {
      const labelText = this.scope.getByText(candidate, { exact: true }).last();
      if (await labelText.count()) return labelText.locator('..');
    }
    throw new Error(`The session form does not expose a "${label}" field.`);
  }

  async open() {
    const sessionForm = this.scope.locator('#frmAddSession');
    const sessionLinks = this.scope.locator('a[href*="/training/addSession/sessionId/"]');
    if (await sessionForm.isVisible().catch(() => false)) {
      await this.scope.locator('a.go-back-menu-item[data-automation-id="menu_back"]').click();
    } else if (!(await sessionLinks.first().isVisible().catch(() => false))) {
      await this.openTrainingRoute('viewSessionList');
    }

    await sessionLinks.first().waitFor({ state: 'visible', timeout: 30000 });
    await this.waitForTrainingReady();
  }

  async openSession(name) {
    await this.open();
    const sessionLink = this.scope.locator('a[href*="/training/addSession/sessionId/"]')
      .filter({ hasText: name }).first();
    await sessionLink.waitFor({ state: 'visible', timeout: 30000 });
    await sessionLink.click();
    await this.scope.locator('#frmAddSession').waitFor({ state: 'visible', timeout: 30000 });
    await (await this.#field('Session Name')).waitFor({ state: 'visible' });
  }

  async openNewSession() {
    await this.open();
    await this.waitForTrainingReady();
    const addButton = this.scope.locator('#addItemBtn');
    await addButton.waitFor({ state: 'visible', timeout: 10000 });
    await addButton.click();
    await this.scope.locator('#frmAddSession').waitFor({ state: 'visible', timeout: 30000 });
  }

  async fillNewSessionNameAndCourse(name) {
    await this.fillField('Session Name', name);
    await this.selectField('Course', 'Active Listening Techniques');
  }

  async fillField(label, value) {
    if (label === 'Start Date' || label === 'End Date') {
      await this.#selectDate(label, value);
      return;
    }

    const field = await this.#field(label);
    await field.fill(String(value));
  }

  async #selectDate(label, value) {
    const field = await this.#field(label);
    const pickerId = await field.getAttribute('aria-owns');
    if (!pickerId) throw new Error(`The "${label}" field does not expose its date picker.`);

    await field.click();
    // Move the date picker month by month until the requested date is displayed.
    const calendar = this.scope.locator(`#${pickerId} .picker__holder`);
    await calendar.waitFor({ state: 'visible', timeout: 10000 });

    const dateParts = String(value).match(/^(\d{1,2}) ([A-Za-z]{3}) (\d{4})$/);
    if (!dateParts) throw new Error(`Invalid date "${value}". Use the format "DD MMM YYYY".`);

    const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
    const fullMonths = [
      'January', 'February', 'March', 'April', 'May', 'June',
      'July', 'August', 'September', 'October', 'November', 'December',
    ];
    const targetDay = dateParts[1].padStart(2, '0');
    const targetMonth = months.indexOf(dateParts[2]);
    const targetYear = Number(dateParts[3]);
    if (targetMonth < 0) throw new Error(`Invalid month in date "${value}".`);

    const selectedDay = calendar.locator('.picker__day--selected');
    const currentLabel = await selectedDay.count()
      ? await selectedDay.getAttribute('aria-label')
      : null;
    const currentDate = currentLabel?.match(/^[A-Za-z]{3}, \d{2} ([A-Za-z]{3}) (\d{4})$/);
    if (currentDate) {
      const currentMonth = months.indexOf(currentDate[1]);
      if (currentMonth < 0) throw new Error(`Could not read the current month for "${label}".`);
      const monthDifference = (targetYear * 12 + targetMonth) - (Number(currentDate[2]) * 12 + currentMonth);
      const monthButton = calendar.locator(monthDifference >= 0 ? '.picker__nav--next' : '.picker__nav--prev');
      for (let month = 0; month < Math.abs(monthDifference); month += 1) {
        await monthButton.click();
      }
    } else {
      const monthSelect = calendar.locator('select.picker__select--month');
      const yearSelect = calendar.locator('select.picker__select--year');
      if (!(await monthSelect.count()) || !(await yearSelect.count())) {
        throw new Error(`Could not determine the date-picker month and year for "${label}".`);
      }
      const monthOptions = (await monthSelect.locator('option').allTextContents())
        .map((option) => option.trim());
      const targetMonthName = monthOptions.find((option) =>
        option.toLowerCase() === fullMonths[targetMonth].toLowerCase()
      );
      if (!targetMonthName) {
        throw new Error(`The date picker does not expose month "${fullMonths[targetMonth]}".`);
      }
      const yearOptions = (await yearSelect.locator('option').allTextContents())
        .map((option) => option.trim());
      if (!yearOptions.includes(String(targetYear))) {
        throw new Error(`The date picker does not expose year "${targetYear}".`);
      }
      const selectPickerValue = async (className, value) => {
        const wrapper = calendar.locator(`.select-wrapper.${className}`);
        const dropdownInput = wrapper.locator('input.select-dropdown');
        await dropdownInput.click();
        const option = wrapper.locator('ul.select-dropdown li').filter({
          hasText: new RegExp(`^\\s*${value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}\\s*$`, 'i'),
        }).first();
        await option.waitFor({ state: 'visible', timeout: 10000 });
        await option.click();
      };
      await selectPickerValue('picker__select--month', targetMonthName);
      await selectPickerValue('picker__select--year', String(targetYear));
    }

    const date = new Date(Date.UTC(targetYear, targetMonth, Number(targetDay)));
    const weekdays = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
    const targetLabel = `${weekdays[date.getUTCDay()]}, ${targetDay} ${months[targetMonth]} ${targetYear}`;
    const targetDate = calendar.locator(`.picker__day--infocus[aria-label="${targetLabel}"]`);
    await targetDate.click();
    await expect(field).toHaveValue(targetLabel);
  }

  async readField(label) {
    return (await this.#field(label)).inputValue();
  }

  async selectField(label, value) {
    const group = await this.#fieldGroup(label);
    const select = group.locator('select');
    if (await select.isVisible().catch(() => false)) {
      const options = await select.locator('option').allTextContents();
      if (!options.some((option) => option.trim() === value)) {
        throw new Error(`"${value}" is not an available option for session field "${label}". Available options: ${options.join(', ')}`);
      }
      await select.selectOption({ label: value });
      return;
    }
    const multiselect = group.locator('.materialize-contenteditable');
    if (await multiselect.count()) {
      const removeSelected = multiselect.locator('.remove-employee');
      while (await removeSelected.count()) await removeSelected.first().click();
      const options = (await group.locator('li').allTextContents()).map((option) => option.trim());
      const targetIndex = options.indexOf(value);
      if (targetIndex < 0) {
        throw new Error(`"${value}" is not an available option for session field "${label}". Available options: ${options.join(', ')}`);
      }
      await multiselect.focus();
      for (let index = 0; index <= targetIndex; index += 1) {
        await multiselect.press('ArrowDown');
      }
      await multiselect.press('Enter');
      await expect(multiselect).toContainText(value);
      return;
    }
    const textbox = group.getByRole('textbox');
    await textbox.click();
    const option = this.scope.getByText(value, { exact: true }).filter({ visible: true }).last();
    await option.waitFor({ state: 'visible', timeout: 5000 });
    await option.click();
  }

  async scheduleSessionWithDates(name, startDate, endDate, fields = {}) {
    await this.openNewSession();
    await this.fillNewSessionNameAndCourse(name);
    await this.fillField('Start Date', startDate);
    await this.fillField('End Date', endDate);
    for (const [label, value] of Object.entries(fields)) {
      if (value) await this.fillField(label, value);
    }
  }

  async save() {
    await this.clickSaveButton();
  }

  async getValidationMessage() {
    const messages = await this.getValidationMessages();
    if (messages.length) return messages.join(' | ');
    const body = await this.getPageText();
    return body.match(/end date should be after start date|(name|location|capacity|start date|end date|delivery method)\s+(is\s+)?(required|invalid)|invalid\s+(date|capacity)/i)?.[0] || '';
  }

  async assertValidationMessage(expected) {
    await expect.poll(async () => (await this.getValidationMessage()).toLowerCase(), {
      message: `Expected a session validation message containing "${expected}"`,
    }).toContain(expected.toLowerCase());
  }

  async assertSuccessMessage() {
    await expect.poll(() => this.getPageText(), {
      message: 'Expected a visible session save confirmation',
    }).toMatch(/success|saved|updated|created/i);
  }

  async assertFieldValue(label, value) {
    await expect(await this.#field(label)).toHaveValue(String(value));
  }

  async assertSessionRowsHaveStatus(status) {
    const rows = this.scope.getByRole('row');
    const rowTexts = (await rows.allTextContents()).slice(1).map((text) => text.trim()).filter(Boolean);
    if (!rowTexts.length || rowTexts.every((text) => /no records found/i.test(text))) {
      await expect(this.scope.getByText(/No Records Found/i).last()).toBeVisible();
      return;
    }
    for (const text of rowTexts) expect(text).toContain(status);
  }

  async filterRecords(status) {
    await this.open();
    await this.scope.locator('#preloader').waitFor({ state: 'hidden', timeout: 30000 });
    await this.scope.locator('a#searchModal').click();
    await this.selectField('Session Status', status);
    await this.scope.getByText('Search', { exact: true }).last().click();
    await this.scope.locator('#preloader').waitFor({ state: 'hidden', timeout: 30000 });
  }

  async assertDeliveryFieldVisible(method, label) {
    await this.selectField('Delivery Method', method);
    await expect(await this.#field(label)).toBeVisible();
  }

  async verifySupportedDeliveryMethods(name) {
    await this.openSession(name);
    const select = (await this.#fieldGroup('Delivery Method')).locator('select');
    const methods = (await select.locator('option').allTextContents()).map((option) => option.trim());
    expect(methods).toEqual(expect.arrayContaining(['Classroom', 'Self-study', 'WebEx']));
    await this.assertDeliveryFieldVisible('Classroom', 'Location');
    await this.assertDeliveryFieldVisible('WebEx', 'Location');
    return methods;
  }

  async setStatusAndDates(name, status) {
    await this.openSession(name);
    await this.fillField('Start Date', '31 Aug 2026');
    await this.fillField('End Date', '31 Dec 2026');
    await this.selectField('Status', status);
    await this.save();
    await this.assertSuccessMessage();
    await this.openSession(name);
    await this.assertFieldValue('Status', status);
  }

  async createSessionWithStatus(name, status) {
    await this.openNewSession();
    await this.fillNewSessionNameAndCourse(name);
    await this.fillField('Start Date', '31 Aug 2026');
    await this.fillField('End Date', '31 Dec 2026');
    await this.selectField('Status', status);
    await this.save();
    await this.assertSuccessMessage();
    await this.openSession(name);
    await this.assertFieldValue('Status', status);
  }

  async saveSameDaySession(name, date) {
    await this.openNewSession();
    await this.fillNewSessionNameAndCourse(name);
    await this.fillField('Start Date', date);
    await this.fillField('End Date', date);
    await this.save();
    await this.assertSuccessMessage();
  }

  async validateDd2Row(row) {
    await this.openNewSession();
    const nameField = await this.#field('Session Name');
    if (row.name) await nameField.fill(row.name);
    else await nameField.clear();
    await this.selectField('Course', 'Active Listening Techniques');
    await this.fillField('Start Date', row.startDate);
    await this.fillField('End Date', row.endDate);
    await this.fillField('Location', row.location);
    if (row.method) await this.selectField('Delivery Method', row.method);
    await this.save();

    if (row.expected === 'valid') {
      await this.assertSuccessMessage();
      return row.name;
    }
    await this.assertValidationMessage(row.name ? 'End date should be after start date' : 'required');
  }
}

module.exports = SessionsPage;
