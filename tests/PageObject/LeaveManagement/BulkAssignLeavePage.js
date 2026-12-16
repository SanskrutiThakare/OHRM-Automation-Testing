const { expect } = require('@playwright/test');
const LeaveManagementBasePage = require('./LeaveManagementBasePage');
const LeaveManagementDataLoader = require('../../TestData/LeaveManagement/LeaveManagementDataLoader');

/**
 * Page Object for OrangeHRM Bulk Assign Leave page.
 */
class BulkAssignLeavePage extends LeaveManagementBasePage {
  async openBulkAssignLeave() {
    await this.openModuleRoute({
      menuNames: ['Leave'],
      subMenuNames: ['Bulk Assign', 'Bulk Assign Leave'],
      fallbackRoutes: [
        '/client/#/leave/bulk_assign',
        '/client/#/noncore/leave/bulkAssign',
      ],
      readyPattern: /Bulk Assign/i,
    });
    const scope = await this.leaveActions.activeScope();
    await expect(scope.getByText(/Bulk Assign/i).first()).toBeVisible({ timeout: 20000 });
  }

  async selectLeaveType(leaveType) {
    await this.leaveActions.selectOption('Leave Type', leaveType);
  }

  async selectFirstValidLeaveType() {
    const options = await this.leaveActions.getSelectOptions('Leave Type');
    if (!options.length) throw new Error('No Leave Type options available on Bulk Assign Leave page.');
    await this.selectLeaveType(options[0]);
    return options[0];
  }

  async assertSelectedLeaveTypeDisplayed(expectedLeaveType) {
    const control = await this.leaveActions.field('Leave Type', 'select');
    const text = (await control.innerText().catch(async () => control.inputValue())).trim();
    expect(text).toContain(expectedLeaveType);
  }

  async enterFromDate(fromDate) {
    const input = await this.leaveActions.fillField('From Date', fromDate);
    await input.dispatchEvent('change').catch(() => {});
    await input.blur().catch(() => {});
  }

  async enterToDate(toDate) {
    const input = await this.leaveActions.fillField('To Date', toDate);
    await input.dispatchEvent('change').catch(() => {});
    await input.blur().catch(() => {});
  }

  async getFromDateValue() {
    const input = await this.leaveActions.field('From Date', 'input');
    return (await input.inputValue()).trim();
  }

  async getToDateValue() {
    const input = await this.leaveActions.field('To Date', 'input');
    return (await input.inputValue()).trim();
  }

  async assertDatesRemainEmpty() {
    expect(await this.getFromDateValue()).toBe('');
    expect(await this.getToDateValue()).toBe('');
  }

  async assertToDateMatchesFromDate() {
    const fromValue = await this.getFromDateValue();
    expect(fromValue).not.toBe('');
    await expect.poll(() => this.getToDateValue(), { timeout: 5000 }).toBe(fromValue);
  }

  async selectSubunit(subunit) {
    await this.leaveActions.selectOption('Sub Unit', subunit).catch(async () => {
      await this.leaveActions.selectOption('Subunit', subunit);
    });
  }

  async assertEmployeeCountMatches(expectedCount) {
    const scope = await this.leaveActions.activeScope();
    const countLocator = await this.leaveActions.firstVisible([
      scope.locator('.employee-count, .oxd-text, .records-found, [class*="employee-count"]')
        .filter({ hasText: new RegExp(`\\b${expectedCount}\\b`) }),
      scope.getByText(new RegExp(`\\b${expectedCount}\\b.*employee|employee.*\\b${expectedCount}\\b|\\(\\s*${expectedCount}\\s*\\)`, 'i')),
    ]);
    expect(countLocator, `Expected employee count to show ${expectedCount} matches.`).not.toBeNull();
  }

  async submitBulkAssign() {
    await this.leaveActions.clickButton('Assign');
  }

  async assertDateRangeValidationDisplayed() {
    const messages = await this.leaveActions.getValidationMessages();
    const hasDateError = messages.some((msg) => /to date|from date|after|earlier|invalid|range/i.test(msg));
    expect(hasDateError, `Expected date range validation, got: ${messages.join(' | ')}`).toBe(true);
  }

  async assertOverlappingLeaveRejection() {
    const scope = await this.leaveActions.activeScope();
    const overlapNotice = await this.leaveActions.firstVisible([
      scope.getByText(/overlap|overlapping|already.*leave|conflict/i),
      this.page.getByText(/overlap|overlapping|already.*leave|conflict/i),
    ]);
    expect(overlapNotice, 'Expected overlapping leave rejection notice.').not.toBeNull();
    await expect(overlapNotice).toBeVisible();
  }

  async enterComment(commentText) {
    const commentField = await this.leaveActions.fillField('Comment', commentText, 'textarea');
    await commentField.dispatchEvent('input').catch(() => {});
    await commentField.blur().catch(() => {});
    return commentField;
  }

  async getCommentValue() {
    const commentField = await this.leaveActions.field('Comment', 'textarea');
    return commentField.inputValue();
  }

  async assertFormReadyForEditing() {
    const commentField = await this.leaveActions.field('Comment', 'textarea');
    await expect(commentField).toBeEditable();
    const assignBtn = await this.leaveActions.firstVisible([
      (await this.leaveActions.activeScope()).getByRole('button', { name: /^Assign$/i }),
    ]);
    expect(assignBtn).not.toBeNull();
  }

  async evaluateCommentCases(rows) {
    const results = [];
    for (const row of rows) {
      const resolvedComment = LeaveManagementDataLoader.expandPatternValue(row.comment);
      await this.enterComment(resolvedComment);
      const actualValue = await this.getCommentValue();
      const validationMessages = await this.leaveActions.getValidationMessages();

      results.push({
        caseName: row.case,
        expectedLength: Number(row.expectedLength),
        actualLength: actualValue.length,
        expectedError: String(row.expectedError || '').trim(),
        validationMessages,
      });
    }
    return results;
  }

  assertCommentLimitEnforced(results) {
    expect(results.length).toBeGreaterThan(0);
    for (const result of results) {
      if (result.expectedError) {
        const matchedError = result.validationMessages.some((msg) =>
          msg.toLowerCase().includes(result.expectedError.toLowerCase())
        );
        expect(
          matchedError || result.actualLength <= 250,
          `Case "${result.caseName}" should enforce the 250-character limit.`
        ).toBe(true);
      } else {
        expect(result.actualLength).toBe(result.expectedLength);
        expect(result.actualLength).toBeLessThanOrEqual(250);
      }
    }
  }
}

module.exports = BulkAssignLeavePage;
