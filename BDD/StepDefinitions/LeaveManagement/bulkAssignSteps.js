const { Given, When, Then } = require('@cucumber/cucumber');
const { expect } = require('@playwright/test');
const { bulkAssignLeavePage } = require('../../../tests/PageObject/LeaveManagement/LeaveManagementWorld');
const LeaveManagementDataLoader = require('../../../tests/TestData/LeaveManagement/LeaveManagementDataLoader');

Given('the user is logged in and is on the Bulk Assign Leave page', async function () {
  await bulkAssignLeavePage(this).openBulkAssignLeave();
});

Given('the user is logged in and is on the Bulk Assign Leave page for TS_BulkAssign_03', async function () {
  await bulkAssignLeavePage(this).openBulkAssignLeave();
});

When('the user selects a valid Bulk Assign Leave Type without submitting', async function () {
  await bulkAssignLeavePage(this).selectFirstValidLeaveType();
});

When('the user selects a valid Bulk Assign Leave Type and enters From Date', async function () {
  const page = bulkAssignLeavePage(this);
  await page.selectFirstValidLeaveType();
  await page.enterFromDate('2026-12-20');
});

When('the user enters a Bulk Assign date range with To Date before From Date', async function () {
  const page = bulkAssignLeavePage(this);
  await page.selectFirstValidLeaveType();
  await page.enterFromDate('2026-12-20');
  await page.enterToDate('2026-12-15');
  await page.submitBulkAssign();
});

When('the user loads comment cases from this feature data table:', async function (dataTable) {
  const page = bulkAssignLeavePage(this);
  this.commentCaseResults = await page.evaluateCommentCases(dataTable.hashes());
});

When('the user loads comment cases from Excel workbook {string} and sheets {string}', async function (workbookName, sheetName) {
  const page = bulkAssignLeavePage(this);
  const rows = await LeaveManagementDataLoader.fromExcel(workbookName, sheetName);
  this.commentCaseResults = await page.evaluateCommentCases(rows);
});

When('the user selects Annual Leave - AU', async function () {
  this.selectedBulkLeaveType = 'Annual Leave - AU';
  await bulkAssignLeavePage(this).selectLeaveType(this.selectedBulkLeaveType);
});

When('the user enters the existing leave range from {string} to {string}', async function (fromDate, toDate) {
  const page = bulkAssignLeavePage(this);
  await page.enterFromDate(fromDate);
  await page.enterToDate(toDate);
});

When('the user selects the Administration subunit', async function () {
  await bulkAssignLeavePage(this).selectSubunit('Administration');
});

When('the employee count shows five matches', async function () {
  await bulkAssignLeavePage(this).assertEmployeeCountMatches(5);
});

When('the user submits the bulk assignment', async function () {
  await bulkAssignLeavePage(this).submitBulkAssign();
});

When('the selected leave type is displayed', async function () {
  await bulkAssignLeavePage(this).assertSelectedLeaveTypeDisplayed(this.selectedBulkLeaveType || 'Annual Leave - AU');
});

When('the user enters a valid From Date only', async function () {
  this.enteredFromDate = '2026-12-22';
  await bulkAssignLeavePage(this).enterFromDate(this.enteredFromDate);
});

When('the From Date is accepted by the form', async function () {
  expect(await bulkAssignLeavePage(this).getFromDateValue()).toBe(this.enteredFromDate || '2026-12-22');
});

When('the user enters a From Date later than the To Date', async function () {
  const page = bulkAssignLeavePage(this);
  await page.enterFromDate('2026-12-25');
  await page.enterToDate('2026-12-20');
});

When('the user submits the invalid date range', async function () {
  await bulkAssignLeavePage(this).submitBulkAssign();
});

When('the user enters a 250-character comment', async function () {
  const maxComment = 'A'.repeat(250);
  await bulkAssignLeavePage(this).enterComment(maxComment);
});

When('the Bulk Assign form remains ready for editing', async function () {
  await bulkAssignLeavePage(this).assertFormReadyForEditing();
});

Then('From Date and To Date should remain empty', async function () {
  await bulkAssignLeavePage(this).assertDatesRemainEmpty();
});

Then('To Date should default to From Date', async function () {
  await bulkAssignLeavePage(this).assertToDateMatchesFromDate();
});

Then('the Bulk Assign date range validation should be displayed', async function () {
  await bulkAssignLeavePage(this).assertDateRangeValidationDisplayed();
});

Then('the comment field should enforce the 250-character limit', async function () {
  bulkAssignLeavePage(this).assertCommentLimitEnforced(this.commentCaseResults || []);
});

Then('OrangeHRM reports at least one overlapping leave rejection', async function () {
  await bulkAssignLeavePage(this).assertOverlappingLeaveRejection();
});

Then('the To Date matches the From Date', async function () {
  await bulkAssignLeavePage(this).assertToDateMatchesFromDate();
});

Then('the date range validation is displayed', async function () {
  await bulkAssignLeavePage(this).assertDateRangeValidationDisplayed();
});

Then('the comment field contains 250 characters', async function () {
  const value = await bulkAssignLeavePage(this).getCommentValue();
  expect(value.length).toBe(250);
});
