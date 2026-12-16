const { Given, When, Then } = require('@cucumber/cucumber');
const { attendanceSheetsPage } = require('../../../tests/PageObject/LeaveManagement/LeaveManagementWorld');
const LeaveManagementDataLoader = require('../../../tests/TestData/LeaveManagement/LeaveManagementDataLoader');

Given('the user is logged in and is on the Attendance Sheets page', async function () {
  await attendanceSheetsPage(this).openAttendanceSheets();
});

When('the user selects the decimal time format', async function () {
  await attendanceSheetsPage(this).selectDecimalTimeFormat();
});

When('the user enables Display Leave Types', async function () {
  await attendanceSheetsPage(this).enableOptionalColumn('Display Leave Types');
});

When('the user disables both optional columns', async function () {
  await attendanceSheetsPage(this).disableBothOptionalColumns();
});

When('the user enables optional columns using Excel data from workbook {string} and sheets {string}', async function (workbookName, sheetName) {
  const rows = await LeaveManagementDataLoader.fromExcel(workbookName, sheetName);
  const labels = rows.map((row) => row.label).filter(Boolean);
  await attendanceSheetsPage(this).enableOptionalColumns(labels);
});

When('the user enables optional columns using JSON data', async function () {
  const rows = LeaveManagementDataLoader.fromJson('TC_AttendanceSheet_12.json');
  const labels = rows.map((row) => row.label).filter(Boolean);
  await attendanceSheetsPage(this).enableOptionalColumns(labels);
});

When('the user enables optional columns using CSV data', async function () {
  const rows = LeaveManagementDataLoader.fromCsv('TC_AttendanceSheet_12.csv');
  const labels = rows.map((row) => row.label).filter(Boolean);
  await attendanceSheetsPage(this).enableOptionalColumns(labels);
});

When('the user enables all optional columns using this feature data table:', async function (dataTable) {
  const labels = dataTable.hashes().map((row) => row.label).filter(Boolean);
  await attendanceSheetsPage(this).enableOptionalColumns(labels);
});

Then('the time format should be HHh MMm for all time columns', async function () {
  await attendanceSheetsPage(this).assertTimeFormatHoursMinutes();
});

Then('Regular Time, Over Time, and Total Time should display decimal values', async function () {
  await attendanceSheetsPage(this).assertDecimalTimeColumns();
});

Then('leave type breakdown columns should be displayed', async function () {
  await attendanceSheetsPage(this).assertLeaveTypeBreakdownColumnsDisplayed();
});

Then('the report should return to its base columns without layout break', async function () {
  await attendanceSheetsPage(this).assertBaseColumnsRestored();
});

Then('the attendance sheet should display report rows and scroll horizontally', async function () {
  await attendanceSheetsPage(this).assertReportRowsAndHorizontalScroll();
});
