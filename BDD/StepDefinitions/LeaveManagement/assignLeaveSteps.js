const { Given, When, Then } = require('@cucumber/cucumber');
const { expect } = require('@playwright/test');
const { assignLeavePage } = require('../../../tests/PageObject/LeaveManagement/LeaveManagementWorld');
const LeaveManagementDataLoader = require('../../../tests/TestData/LeaveManagement/LeaveManagementDataLoader');

Given('the user is authenticated and opens Assign Leave for TS_AssignLeave_02', async function () {
  await assignLeavePage(this).openAssignLeave();
});

When('the user searches each Employee Name prefix and sees matching suggestions:', async function (dataTable) {
  const page = assignLeavePage(this);
  const prefixes = dataTable.hashes().map((row) => row['Search Prefix']);
  for (const prefix of prefixes) {
    await page.searchEmployeePrefix(prefix);
  }
});

When('the user selects {string} from Employee Name hints', async function (employeeName) {
  await assignLeavePage(this).selectEmployeeFromHints(employeeName);
});

When('the user selects {string} Leave Type', async function (leaveType) {
  await assignLeavePage(this).selectLeaveType(leaveType);
});

When('the Leave Balance field is visible', async function () {
  expect(await assignLeavePage(this).isLeaveBalanceVisible()).toBe(true);
});

When('the user clears the Employee Name text box', async function () {
  await assignLeavePage(this).clearEmployeeName();
});

When('the user enters a multi-day date range from {string} to {string}', async function (fromDate, toDate) {
  await assignLeavePage(this).enterFromAndToDates(fromDate, toDate);
});

Then('the available Leave Type options should include:', async function (dataTable) {
  const available = await assignLeavePage(this).getAvailableLeaveTypes();
  const expected = dataTable.hashes().map((row) => row['Leave Type']);
  for (const leaveType of expected) {
    expect(available.some((option) => option.toLowerCase() === leaveType.toLowerCase())).toBe(true);
  }
});

Then('selecting each Leave Type parameter should dynamically update the Leave Balance:', async function (dataTable) {
  const page = assignLeavePage(this);
  const leaveTypes = dataTable.hashes().map((row) => row['Leave Type']);
  for (const leaveType of leaveTypes) {
    await page.selectLeaveType(leaveType);
    expect(await page.isLeaveBalanceVisible()).toBe(true);
    const balanceText = await page.getLeaveBalanceText();
    expect(balanceText.length).toBeGreaterThan(0);
  }
});

Then('the Leave Balance should match each employee\'s entitlement from workbook {string} and sheets {string}', async function (workbookName, sheetName) {
  const page = assignLeavePage(this);
  const rows = await LeaveManagementDataLoader.fromExcel(workbookName, sheetName);

  for (const row of rows) {
    await page.selectEmployeeFromHints(row['Employee Name']);
    await page.selectLeaveType(row['Leave Type']);
    const balanceText = await page.getLeaveBalanceText();
    expect(balanceText).toContain(row['Expected Balance']);
  }
});

Then('the {string} link should be visible', async function (linkText) {
  if (/View Leave Balance/i.test(linkText)) {
    await assignLeavePage(this).assertViewLeaveBalanceLinkVisible();
    return;
  }
  const scope = await assignLeavePage(this).leaveActions.activeScope();
  await expect(scope.getByRole('link', { name: linkText }).first()).toBeVisible();
});

Then('the Leave Type and Leave Balance fields should reset and hide cleanly', async function () {
  await assignLeavePage(this).assertLeaveTypeAndBalanceReset();
});

Then('each Partial Days option should render its Duration sub-dropdown:', async function (dataTable) {
  const options = dataTable.hashes().map((row) => row['Partial Days']);
  await assignLeavePage(this).assertPartialDaysDurationDropdowns(options);
});
