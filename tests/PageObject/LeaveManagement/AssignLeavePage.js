const { expect } = require('@playwright/test');
const LeaveManagementBasePage = require('./LeaveManagementBasePage');

function escapeRegex(value) {
  return String(value).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

/**
 * Page Object for OrangeHRM Assign Leave page.
 */
class AssignLeavePage extends LeaveManagementBasePage {
  async openAssignLeave() {
    await this.openModuleRoute({
      menuNames: ['Leave'],
      subMenuNames: ['Assign Leave'],
      fallbackRoutes: [
        '/client/#/leave/assign',
        '/client/#/noncore/leave/assignLeave',
      ],
      readyPattern: /Assign Leave/i,
    });
    const scope = await this.leaveActions.activeScope();
    await expect(scope.getByText(/Assign Leave/i).first()).toBeVisible({ timeout: 20000 });
  }

  async leaveAllMandatoryFieldsEmpty() {
    const employeeInput = await this.leaveActions.field('Employee Name', 'input').catch(() => null);
    if (employeeInput) await employeeInput.fill('');
    const fromInput = await this.leaveActions.field('From Date', 'input').catch(() => null);
    if (fromInput) await fromInput.fill('');
    const toInput = await this.leaveActions.field('To Date', 'input').catch(() => null);
    if (toInput) await toInput.fill('');
  }

  async enterEmployeeNameRaw(name) {
    await this.leaveActions.fillField('Employee Name', name);
    const input = await this.leaveActions.field('Employee Name', 'input');
    await input.blur().catch(() => {});
  }

  async searchEmployeePrefix(prefix) {
    const suggestions = await this.leaveActions.typeAutocompletePrefix('Employee Name', prefix);
    expect(suggestions.length).toBeGreaterThan(0);
    const hasMatch = suggestions.some((item) => item.toLowerCase().includes(prefix.toLowerCase()));
    expect(hasMatch).toBe(true);
    return suggestions;
  }

  async selectEmployeeFromHints(employeeName) {
    await this.leaveActions.selectAutocomplete('Employee Name', employeeName);
  }

  async selectValidEmployee(employeeName = 'Charlotte Bennett') {
    await this.selectEmployeeFromHints(employeeName);
  }

  async clearEmployeeName() {
    await this.leaveActions.clearField('Employee Name', 'input');
  }

  async enterFromDate(dateValue) {
    const fromInput = await this.leaveActions.fillField('From Date', dateValue);
    await fromInput.dispatchEvent('change').catch(() => {});
    await fromInput.blur().catch(() => {});
  }

  async enterToDate(dateValue) {
    const toInput = await this.leaveActions.fillField('To Date', dateValue);
    await toInput.dispatchEvent('change').catch(() => {});
    await toInput.blur().catch(() => {});
  }

  async enterFromAndToDates(fromDate, toDate) {
    await this.enterFromDate(fromDate);
    await this.enterToDate(toDate);
  }

  async enterFromDateLeavingToEmpty(fromDate) {
    await this.enterFromDate(fromDate);
    const toInput = await this.leaveActions.field('To Date', 'input');
    await toInput.fill('');
  }

  async getFromDateValue() {
    const fromInput = await this.leaveActions.field('From Date', 'input');
    return (await fromInput.inputValue()).trim();
  }

  async getToDateValue() {
    const toInput = await this.leaveActions.field('To Date', 'input');
    return (await toInput.inputValue()).trim();
  }

  async clickAssignButton() {
    await this.leaveActions.clickButton('Assign');
  }

  async getAvailableLeaveTypes() {
    return this.leaveActions.getSelectOptions('Leave Type');
  }

  async selectLeaveType(leaveType) {
    await this.leaveActions.selectOption('Leave Type', leaveType);
  }

  async leaveBalanceContainer() {
    const scope = await this.leaveActions.activeScope();
    return this.leaveActions.firstVisible([
      scope.locator('.oxd-input-group, .input-field, .form-group').filter({ hasText: /Leave Balance/i }),
      scope.locator('[class*="leave-balance"], #leave_balance, .leave-balance'),
    ]);
  }

  async getLeaveBalanceText() {
    const container = await this.leaveBalanceContainer();
    if (!container) throw new Error('Leave Balance field is not visible.');
    const text = (await container.innerText()).replace(/\s+/g, ' ').trim();
    return text;
  }

  async isLeaveBalanceVisible() {
    const container = await this.leaveBalanceContainer();
    return Boolean(container && await container.isVisible().catch(() => false));
  }

  async assertViewLeaveBalanceLinkVisible() {
    const scope = await this.leaveActions.activeScope();
    const link = await this.leaveActions.firstVisible([
      scope.getByRole('link', { name: /View Leave Balance/i }),
      scope.getByRole('button', { name: /View Leave Balance/i }),
      scope.getByText(/View Leave Balance/i),
    ]);
    expect(link).not.toBeNull();
    await expect(link).toBeVisible();
  }

  async assertLeaveTypeAndBalanceReset() {
    const balanceVisible = await this.isLeaveBalanceVisible();
    if (balanceVisible) {
      const balanceText = await this.getLeaveBalanceText();
      expect(balanceText).not.toMatch(/\d+\.\d{2}\s*d/i);
    }

    const leaveTypeGroup = await this.leaveActions.fieldGroup('Leave Type');
    if (leaveTypeGroup && await leaveTypeGroup.isVisible().catch(() => false)) {
      const text = (await leaveTypeGroup.innerText()).trim();
      expect(text).toMatch(/Select|--\s*Select\s*--|^Leave Type$/i);
    }
  }

  async assertPartialDaysDurationDropdowns(partialDaysOptions) {
    const scope = await this.leaveActions.activeScope();
    for (const optionName of partialDaysOptions) {
      await this.leaveActions.selectOption('Partial Days', optionName);
      const durationControl = await this.leaveActions.firstVisible([
        scope.locator('.oxd-input-group, .input-field, .form-group')
          .filter({ hasText: /Duration/i })
          .locator('select, .oxd-select-text, [role="combobox"], input.select-dropdown'),
      ]);
      expect(
        durationControl,
        `Duration sub-dropdown should render when Partial Days "${optionName}" is selected.`
      ).not.toBeNull();
      await expect(durationControl).toBeVisible();
    }
  }

  async assertRequiredValidationMessages(minimumCount = 1) {
    const messages = await this.leaveActions.getValidationMessages();
    const requiredMessages = messages.filter((msg) => /required/i.test(msg));
    expect(requiredMessages.length).toBeGreaterThanOrEqual(minimumCount);
  }

  async assertInvalidEmployeeMessage() {
    const messages = await this.leaveActions.getValidationMessages();
    const hasInvalid = messages.some((msg) => /invalid|not found|does not exist/i.test(msg));
    expect(hasInvalid, `Expected invalid employee validation message, got: ${messages.join(' | ')}`).toBe(true);
  }
}

module.exports = AssignLeavePage;
