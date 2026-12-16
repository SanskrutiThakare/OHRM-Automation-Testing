const { expect } = require('@playwright/test');
const BasePage = require('../../BaseClass/BasePage');

class CoursesPage extends BasePage {
  constructor(page) {
    super(page, { trainingFrame: true });
  }

  #field(label) {
    const escaped = label.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const accessibleField = this.scope.getByRole('textbox', { name: new RegExp(`^${escaped}`, 'i') }).first();
    return accessibleField;
  }

  #fieldGroup(label) {
    return this.scope.getByText(label, { exact: true }).last().locator('..');
  }

  async #addCourseAction() {
    const addButton = this.scope.locator('#addItemBtn');
    if (!(await addButton.count())) throw new Error('The course catalogue does not expose its Add button.');
    return addButton;
  }

  async #openAddCourseForm() {
    // Wait twice because the catalogue and form actions can update after the page finishes loading.
    await this.waitForTrainingReady();
    const addCourseAction = await this.#addCourseAction();
    await this.waitForTrainingReady();
    await addCourseAction.click();
    await this.#field('Title').waitFor({ state: 'visible', timeout: 30000 });
  }

  async #selectCoordinator(name) {
    // OrangeHRM uses an autocomplete coordinator field, so select the first matching employee.
    const coordinator = this.scope.locator('#addCourse_coordinator_empName');
    await coordinator.click();
    await coordinator.fill('');
    await coordinator.pressSequentially(name, { delay: 30 });
    await coordinator.press('ArrowDown');
    await coordinator.press('Enter');

    const employeeId = this.scope.locator('#addCourse_coordinator_empId');
    await expect(employeeId).not.toHaveValue('');
  }

  async open() {
    const courseList = this.scope.locator('#tableWrapper');
    if (await courseList.isVisible().catch(() => false)) return;

    if (await this.#field('Title').isVisible().catch(() => false)) {
      await this.scope.locator('a.go-back-menu-item[data-automation-id="menu_back"]').click();
    } else {
      await this.openTrainingRoute('viewCourseList');
    }

    await courseList.waitFor({ state: 'visible', timeout: 30000 });
    await this.waitForTrainingReady();
  }

  async openCourse(name) {
    await this.open();
    await this.scope.getByRole('link', { name, exact: true }).click();
    await this.#field('Title').waitFor({ state: 'visible' });
  }

  async editCourseCostAndDuration(name, cost, duration) {
    await this.openCourse(name);
    await this.#field('Cost').fill(String(cost));
    await this.#field('Duration').fill(String(duration));
  }

  async setCurrency(currency) {
    const group = this.#fieldGroup('Currency');
    const availableCurrencies = await this.getAvailableCurrencies();
    if (!availableCurrencies.includes(currency)) {
      throw new Error(
        `"${currency}" is not an available course currency. Available options: ${availableCurrencies.join(', ')}`
      );
    }

    const select = group.locator('select');
    if (await select.isVisible().catch(() => false)) {
      await select.selectOption({ label: currency });
      await expect(select.locator('option:checked')).toHaveText(currency);
      return;
    }

    const field = group.getByRole('textbox').first();
    if (await field.inputValue() === currency) return;
    const menuId = await field.getAttribute('data-activates');
    if (menuId) {
      // Some environments render this as a custom dropdown instead of a native select.
      const menu = this.scope.locator(`#${menuId}`);
      if (!(await menu.isVisible())) await field.click();
      const option = menu.getByText(currency, { exact: true }).last();
      await option.waitFor({ state: 'visible', timeout: 10000 });
      await option.click();
    } else {
      const select = group.locator('select');
      if (!(await select.count())) {
        throw new Error('The course currency control does not expose a selectable dropdown.');
      }
      await select.selectOption({ label: currency });
    }
    await expect(field).toHaveValue(currency);
  }

  async getAvailableCurrencies() {
    const group = this.#fieldGroup('Currency');
    const select = group.locator('select');
    if (await select.count()) {
      return (await select.locator('option').allTextContents())
        .map((option) => option.trim())
        .filter(Boolean);
    }

    const field = group.getByRole('textbox').first();
    const menuId = await field.getAttribute('data-activates');
    if (!menuId) throw new Error('The course currency control does not expose its options.');
    await field.click();
    const menu = this.scope.locator(`#${menuId}`);
    await menu.waitFor({ state: 'visible', timeout: 10000 });
    return (await menu.locator('li').allTextContents())
      .map((option) => option.trim())
      .filter(Boolean);
  }

  async assertCurrencyUnavailable(currency) {
    const availableCurrencies = await this.getAvailableCurrencies();
    expect(availableCurrencies).not.toContain(currency);
  }

  async fillCourseField(label, value) {
    await this.#field(label).fill(value);
  }

  async submitWithMissingRequiredField(fieldName) {
    await this.open();
    await this.#openAddCourseForm();
    await this.#field('Title').fill(fieldName === 'Course Name' ? '' : `Required-field-${Date.now()}`);
    if (fieldName !== 'Coordinator') {
      const coordinatorName = process.env.ORANGEHRM_TRAINING_COORDINATOR || 'Aaron Hamilton';
      await this.#selectCoordinator(coordinatorName);
    }
    await this.save();
  }

  async testDuration(name, duration, expected) {
    await this.openCourse(name);
    await this.#field('Duration').fill(duration);
    await this.save();
    if (expected === 'valid') {
      await this.assertNoValidationError();
      await this.assertSuccessMessage();
    } else {
      await this.assertValidationError();
    }
  }

  async readCourseField(label) {
    return this.#field(label).inputValue();
  }

  async save() {
    const saveButton = this.scope.locator('#btnSaveCourse');
    await saveButton.waitFor({ state: 'visible', timeout: 10000 });
    await saveButton.click();
  }

  async getValidationMessage() {
    const messages = await this.getValidationMessages();
    if (messages.length) return messages.join(' | ');
    const body = await this.getPageText();
    return body.match(/(title|coordinator|cost|currency|duration)\s+(is\s+)?(required|invalid)|invalid\s+(currency|cost|duration)|cost\s+must\s+be\s+non-negative/i)?.[0] || '';
  }

  async assertValidationError() {
    await expect.poll(() => this.getValidationMessage(), {
      message: 'Expected the course form to display a validation error',
    }).not.toBe('');
  }

  async assertNoValidationError() {
    await expect.poll(() => this.getValidationMessage()).toBe('');
  }

  async assertSuccessMessage() {
    await expect.poll(async () => this.getPageText(), {
      message: 'Expected a visible course save confirmation',
    }).toMatch(/success|saved|updated|created/i);
  }

  async assertCourseValues(cost, duration) {
    await expect(this.#field('Cost')).toHaveValue(String(cost));
    await expect(this.#field('Duration')).toHaveValue(String(duration));
  }

  async assertCourseListed(name) {
    await this.open();
    await expect(this.scope.getByRole('link', { name, exact: true })).toBeVisible();
  }

  async filterRecords(keyword) {
    await this.open();
    await this.scope.locator('#preloader').waitFor({ state: 'hidden', timeout: 30000 });
    await this.scope.locator('a#searchModal').click();
    const titleFilter = this.scope.locator('input[name="searchCourse[title]"]');
    await titleFilter.fill(keyword);
    const search = this.scope.getByText('Search', { exact: true }).last();
    await search.click();
    await this.scope.locator('#preloader').waitFor({ state: 'hidden', timeout: 30000 });
  }

  async assertNoResultsMessage() {
    await expect(this.scope.getByText(/No Records Found/i).last()).toBeVisible();
  }

  async assertNoCourseRecords(searchTerm) {
    const matchingCourse = this.scope.getByRole('link', { name: searchTerm, exact: true });
    await expect(matchingCourse).toHaveCount(0);
    await expect(this.scope.locator('tr.dataRaw')).toHaveCount(0);
  }

  async createCourse(name) {
    await this.open();
    await this.#openAddCourseForm();
    await this.#field('Title').fill(name);
    const coordinatorName = process.env.ORANGEHRM_TRAINING_COORDINATOR || 'Aaron Hamilton';
    await this.#selectCoordinator(coordinatorName);
    await this.save();
  }

  async deleteCourse(name) {
    await this.deleteCourseIfExists(name);
    await expect(this.scope.getByRole('link', { name, exact: true })).toHaveCount(0);
  }

  async deleteCourseIfExists(name) {
    await this.open();
    const row = this.scope.getByRole('row').filter({ hasText: name });
    if (!(await row.count())) return;
    const checkbox = row.getByRole('checkbox');
    const checkboxId = await checkbox.getAttribute('id');
    await row.locator(`label[for="${checkboxId}"]`).click();
    await expect(checkbox).toBeChecked();
    await this.scope.locator('#frmList_ohrmListComponent_Menu').click();
    await this.scope.locator('#deleteBtn').click();
    const confirm = this.scope.locator('#course-delete-button');
    await confirm.waitFor({ state: 'visible', timeout: 10000 });
    await confirm.click();
    await expect(this.scope.getByRole('link', { name, exact: true })).toHaveCount(0);
  }
}

module.exports = CoursesPage;