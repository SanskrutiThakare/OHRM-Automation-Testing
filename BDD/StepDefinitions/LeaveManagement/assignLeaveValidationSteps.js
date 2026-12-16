const { Given, When, Then } = require('@cucumber/cucumber');
const { expect } = require('@playwright/test');
const { assignLeavePage } = require('../../../tests/PageObject/LeaveManagement/LeaveManagementWorld');

Given('the user is logged in as an HR Manager and is on the Assign Leave page', async function () {
  await assignLeavePage(this).openAssignLeave();
});

When('the user leaves all mandatory fields empty', async function () {
  await assignLeavePage(this).leaveAllMandatoryFieldsEmpty();
});

When('clicks on the Assign button', async function () {
  await assignLeavePage(this).clickAssignButton();
});

When('the user enters an invalid employee name {string}', async function (employeeName) {
  await assignLeavePage(this).enterEmployeeNameRaw(employeeName);
});

When('enters From Date {string} and To Date {string}', async function (fromDate, toDate) {
  await assignLeavePage(this).enterFromAndToDates(fromDate, toDate);
});

When('the user selects a valid employee', async function () {
  await assignLeavePage(this).selectValidEmployee();
});

When('clicks on the Assign button without entering dates', async function () {
  await assignLeavePage(this).clickAssignButton();
});

When('enters From Date {string} while leaving To Date empty', async function (fromDate) {
  await assignLeavePage(this).enterFromDateLeavingToEmpty(fromDate);
});

Then('the system should display required field validation messages', async function () {
  await assignLeavePage(this).assertRequiredValidationMessages(1);
});

Then('the system should display an invalid employee name message', async function () {
  await assignLeavePage(this).assertInvalidEmployeeMessage();
});

Then('the system should display a required validation message', async function () {
  await assignLeavePage(this).assertRequiredValidationMessages(1);
});

Then('the From Date field should display {string}', async function (expectedDate) {
  expect(await assignLeavePage(this).getFromDateValue()).toBe(expectedDate);
});

Then('the To Date field should display {string}', async function (expectedDate) {
  expect(await assignLeavePage(this).getToDateValue()).toBe(expectedDate);
});

Then('both date fields should display {string}', async function (expectedDate) {
  const page = assignLeavePage(this);
  expect(await page.getFromDateValue()).toBe(expectedDate);
  expect(await page.getToDateValue()).toBe(expectedDate);
});
