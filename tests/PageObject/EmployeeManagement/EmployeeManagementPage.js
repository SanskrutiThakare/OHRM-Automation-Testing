const { expect } = require('@playwright/test');
const BasePage = require('../../BaseClass/BasePage');
const EmployeeManagementAction = require('../../PageAction/EmployeeManagement/EmployeeManagementAction');

const DEFAULT_BASE_URL = 'https://apurvabirajdar-trials821.orangehrmlive.com/auth/login';
const EMPLOYEE_LIST_ROUTE = '/client/#/pim/employees';

class EmployeeManagementPage extends BasePage {
  constructor(page) {
    super(page);
    this.employeeActions = new EmployeeManagementAction(page);
  }

  get employeeBaseUrl() {
    return new URL(process.env.ORANGEHRM_BASE_URL || DEFAULT_BASE_URL).origin;
  }

  async openEmployeeList() {
    await this.page.goto(`${this.employeeBaseUrl}${EMPLOYEE_LIST_ROUTE}`, { waitUntil: 'domcontentloaded' });
    await this.page.locator('body').waitFor({ state: 'visible', timeout: 30000 });
    await this.page.getByText(/Employee List|Employee Management/i).first()
      .waitFor({ state: 'visible', timeout: 30000 });
  }

  async openFromMenu() {
    const menuLink = this.page.getByRole('link', { name: /Employee Management|PIM/i }).first();
    if (await menuLink.isVisible().catch(() => false)) {
      await menuLink.click();
      const employeeList = this.page.getByText('Employee List', { exact: true }).first();
      if (await employeeList.isVisible().catch(() => false)) {
        await employeeList.click();
      }
    } else {
      await this.openEmployeeList();
    }
    await this.page.getByText(/Employee List/i).first().waitFor({ state: 'visible', timeout: 30000 });
  }

  async openAddEmployee() {
    const firstNameGroup = await this.employeeActions.fieldGroup('First Name');
    const nextButton = this.page.getByRole('button', { name: 'Next', exact: true }).first();
    if (firstNameGroup && await nextButton.isVisible().catch(() => false)) return;

    await this.employeeActions.clickButton('Add');
    await this.page.getByText(/First Name/i).first().waitFor({ state: 'visible', timeout: 15000 });
  }

  async fillFirstAndLast(firstName, lastName) {
    await this.employeeActions.fill('First Name', firstName);
    await this.employeeActions.fill('Last Name', lastName);
  }

  async fillJoinedDateAndLocation(joinedDate, location) {
    await this.employeeActions.fill('Joined Date', joinedDate);
    await this.employeeActions.select('Location', location);
  }

  async clickNext() {
    await this.employeeActions.clickButton('Next');
  }

  async clickSave() {
    await this.employeeActions.clickButton('Save');
  }

  async clickPrev() {
    await this.employeeActions.clickButton('Prev');
  }

  async searchEmployee(name) {
    const fields = ['Employee Name', 'Name', 'First Name'];
    let searchField;
    for (const label of fields) {
      searchField = await this.employeeActions.field(label).catch(() => null);
      if (searchField) break;
    }
    if (!searchField) {
      searchField = this.page.getByPlaceholder(/name/i).first();
    }
    await searchField.fill(name);
    const searchButton = this.page.getByRole('button', { name: /^Search$/i }).first();
    if (await searchButton.isVisible().catch(() => false)) await searchButton.click();
    else await searchField.press('Enter');
    await this.page.waitForLoadState('domcontentloaded').catch(() => {});
  }

  async matchingEmployeeRows(name) {
    const rows = this.page.locator('tr, [role="row"]').filter({ hasText: name });
    const count = await rows.count();
    const matches = [];
    for (let index = 0; index < count; index += 1) {
      const row = rows.nth(index);
      if (await row.isVisible().catch(() => false)) {
        const text = (await row.innerText()).replace(/\s+/g, ' ').trim();
        if (text.includes(name)) matches.push(row);
      }
    }
    return matches;
  }

  async countEmployees(name) {
    await this.searchEmployee(name);
    return (await this.matchingEmployeeRows(name)).length;
  }

  async employeeIds(name) {
    await this.searchEmployee(name);
    const rows = await this.matchingEmployeeRows(name);
    const headerTexts = await this.page.locator('thead th, [role="columnheader"]').allInnerTexts();
    const idColumn = headerTexts.findIndex((header) => /\b(id|employee id)\b/i.test(header));
    const columnIndex = idColumn < 0 ? 0 : idColumn;
    const ids = [];
    for (const row of rows) {
      const cells = await row.locator('td, [role="cell"]').allInnerTexts();
      if (cells[columnIndex]) ids.push(cells[columnIndex].trim());
    }
    return ids;
  }

  async assertSuccessMessage() {
    await expect(this.page.getByText(/Successfully Saved|Success/i).first()).toBeVisible({ timeout: 15000 });
  }

  async assertPopupOpen() {
    await expect(this.page.getByText(/First Name/i).first()).toBeVisible();
  }

  async assertStep(stepNumber) {
    const current = this.page.locator(
      '[aria-current="step"], .oxd-stepper__step--active, .step-item.active, [class*="step"][class*="active"]'
    ).first();
    if (await current.count()) {
      await expect(current).toContainText(new RegExp(`${stepNumber}|${stepNumber - 1}`, 'i'));
      return;
    }
    const steps = this.page.locator('[role="tab"], .oxd-stepper__step');
    await expect(steps.nth(stepNumber - 1)).toBeVisible();
  }
}

module.exports = EmployeeManagementPage;
