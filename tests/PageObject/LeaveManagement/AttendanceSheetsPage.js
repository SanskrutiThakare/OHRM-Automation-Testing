const { expect } = require('@playwright/test');
const LeaveManagementBasePage = require('./LeaveManagementBasePage');

function escapeRegex(value) {
  return String(value).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

/**
 * Page Object for OrangeHRM Attendance Sheets report page.
 */
class AttendanceSheetsPage extends LeaveManagementBasePage {
  async openAttendanceSheets() {
    await this.openModuleRoute({
      menuNames: ['Attendance', 'Time', 'Leave'],
      subMenuNames: ['Attendance Sheets', 'Attendance'],
      fallbackRoutes: [
        '/client/#/attendance/viewAttendanceRecord',
        '/client/#/time/attendanceSheets',
        '/client/#/noncore/attendance/viewAttendanceSheets',
      ],
      readyPattern: /Attendance Sheets?/i,
    });
    const scope = await this.leaveActions.activeScope();
    await expect(scope.getByText(/Attendance Sheets?/i).first()).toBeVisible({ timeout: 20000 });
  }

  async tableHeaders() {
    const scope = await this.leaveActions.activeScope();
    const headers = scope.locator('table thead th, [role="columnheader"], .oxd-table-header-cell');
    const texts = await headers.allTextContents();
    return texts.map((text) => text.replace(/\s+/g, ' ').trim()).filter(Boolean);
  }

  async columnValues(columnName) {
    const scope = await this.leaveActions.activeScope();
    const headers = await this.tableHeaders();
    const targetIndex = headers.findIndex((h) => new RegExp(escapeRegex(columnName), 'i').test(h));
    if (targetIndex < 0) return [];

    const rows = scope.locator('table tbody tr, .oxd-table-body .oxd-table-row');
    const count = await rows.count();
    const values = [];
    for (let i = 0; i < count; i += 1) {
      const cell = rows.nth(i).locator('td, .oxd-table-cell').nth(targetIndex);
      if (await cell.isVisible().catch(() => false)) {
        const text = (await cell.innerText()).trim();
        if (text) values.push(text);
      }
    }
    return values;
  }

  async assertTimeFormatHoursMinutes() {
    for (const column of ['Regular Time', 'Over Time', 'Total Time']) {
      const values = await this.columnValues(column);
      expect(values.length, `Expected values in "${column}" column`).toBeGreaterThan(0);
      for (const value of values) {
        expect(value).toMatch(/^\d+h\s+\d{1,2}m$/i);
      }
    }
  }

  async selectDecimalTimeFormat() {
    const scope = await this.leaveActions.activeScope();
    const decimalControl = await this.leaveActions.firstVisible([
      scope.getByLabel(/Decimal/i),
      scope.locator('label, button, [role="radio"]').filter({ hasText: /Decimal/i }),
    ]);

    if (decimalControl) {
      await decimalControl.click();
    } else {
      await this.leaveActions.selectOption('Time Format', 'Decimal');
    }
    await this.leaveActions.waitForPreloaderToHide();
  }

  async assertDecimalTimeColumns() {
    for (const column of ['Regular Time', 'Over Time', 'Total Time']) {
      const values = await this.columnValues(column);
      expect(values.length, `Expected values in "${column}" column`).toBeGreaterThan(0);
      for (const value of values) {
        expect(value).toMatch(/^\d+(\.\d+)?$/);
      }
    }
  }

  async enableOptionalColumn(label) {
    await this.leaveActions.setToggle(label, true);
  }

  async disableOptionalColumn(label) {
    await this.leaveActions.setToggle(label, false);
  }

  async enableOptionalColumns(labels) {
    for (const label of labels) {
      await this.enableOptionalColumn(label);
    }
  }

  async disableBothOptionalColumns() {
    await this.disableOptionalColumn('Display Leave Types');
    await this.disableOptionalColumn('Display Total Adjusted Break Time');
  }

  async assertLeaveTypeBreakdownColumnsDisplayed() {
    const headers = await this.tableHeaders();
    const hasLeaveBreakdown = headers.some((h) => /Annual|Sick|Casual|Leave/i.test(h));
    expect(hasLeaveBreakdown, `Expected leave breakdown columns in headers: ${headers.join(', ')}`).toBe(true);
  }

  async assertBaseColumnsRestored() {
    const headers = await this.tableHeaders();
    expect(headers.some((h) => /Regular Time/i.test(h))).toBe(true);
    expect(headers.some((h) => /Total Time/i.test(h))).toBe(true);
    expect(headers.some((h) => /Adjusted Break Time/i.test(h))).toBe(false);
  }

  async assertReportRowsAndHorizontalScroll() {
    const scope = await this.leaveActions.activeScope();
    const rows = scope.locator('table tbody tr, .oxd-table-body .oxd-table-row');
    expect(await rows.count()).toBeGreaterThan(0);

    const scrollable = await scope.locator('.oxd-table-wrapper, .table-responsive, .attendance-sheet-table, table').first().evaluate((el) => {
      const container = el.closest('.oxd-table-wrapper, .table-responsive, div') || el;
      return container.scrollWidth >= container.clientWidth;
    });
    expect(scrollable).toBe(true);
  }
}

module.exports = AttendanceSheetsPage;
