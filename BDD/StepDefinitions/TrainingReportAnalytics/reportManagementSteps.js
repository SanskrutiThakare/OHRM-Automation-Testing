const { When, Then } = require('@cucumber/cucumber');
const ReportManagementPage = require('../../../tests/PageObject/TrainingReportAnalytics/ReportManagementPage');
const { withRunSuffix } = require('../../../tests/Utils/testRun');

function remainingReports(world) {
  world.remainingReportsPage ||= new ReportManagementPage(world.page);
  return world.remainingReportsPage;
}

function registerCustomReportCleanup(world, name) {
  world.cleanupActions.push(() => remainingReports(world).deleteCustomReportIfExists(name));
}

function registerScheduleCleanup(world, name) {
  world.cleanupActions.push(() => remainingReports(world).deleteScheduleIfExists(name));
}

When('I create custom report {string} with criteria {string} set to {string} and display field {string}', async function (name, criteria, criteriaValue, displayField) {
  const reportName = withRunSuffix(name, this.testDataRunSuffix);
  registerCustomReportCleanup(this, reportName);
  await remainingReports(this).createCustomReport(
    reportName, criteria, criteriaValue, displayField
  );
});

Then('the custom report is saved successfully', async function () {
  await remainingReports(this).assertSuccessMessage();
});

When('I try to save a custom report with name {string}', async function (name) {
  await remainingReports(this).saveBlankCustomReport(name);
});

Then('the custom report required field error is shown', async function () {
  await remainingReports(this).assertRequiredError();
});

When('I create custom reports for include options using this test data', async function (dataTable) {
  const rows = dataTable.hashes();
  this.includeOptionResults = [];
  this.includeOptionExpectedCount = rows.length;
  for (const row of rows) {
    const reportName = withRunSuffix(row.reportName, this.testDataRunSuffix);
    registerCustomReportCleanup(this, reportName);
    await remainingReports(this).createCustomReportForIncludeOption(
      reportName,
      row.criteria,
      row.criteriaValue,
      row.displayField,
      row.includeOption
    );
    await remainingReports(this).assertSuccessMessage();
    this.includeOptionResults.push(row.includeOption);
  }
});

Then('every custom report include-option row is saved', async function () {
  if (this.includeOptionResults?.length !== this.includeOptionExpectedCount) {
    throw new Error('Not all custom report include-option rows were saved.');
  }
});

When('I create custom reports using this test data', async function (dataTable) {
  const rows = dataTable.hashes();
  this.customReportResults = [];
  this.customReportExpectedCount = rows.length;
  for (const row of rows) {
    const reportName = withRunSuffix(row.reportName, this.testDataRunSuffix);
    registerCustomReportCleanup(this, reportName);
    await remainingReports(this).createCustomReport(
      reportName,
      row.criteria,
      row.criteriaValue,
      row.displayField
    );
    if (row.expected === 'valid') await remainingReports(this).assertSuccessMessage();
    this.customReportResults.push(row.expected);
  }
});

Then('every custom report data row is processed', async function () {
  if (this.customReportResults?.length !== this.customReportExpectedCount) {
    throw new Error('Not all custom report data rows were processed.');
  }
});

When('I edit custom reports using this test data', async function (dataTable) {
  const rows = dataTable.hashes();
  this.customReportEditResults = [];
  this.customReportEditExpectedCount = rows.length;
  const firstName = withRunSuffix(rows[0]?.reportName, this.testDataRunSuffix);
  if (firstName) {
    registerCustomReportCleanup(this, firstName);
    await remainingReports(this).createCustomReport(
      firstName,
      'Sub Unit',
      'Human Resources',
      'Employee Id'
    );
    await remainingReports(this).assertSuccessMessage();
  }
  for (const row of rows) {
    await remainingReports(this).editCustomReport(
      withRunSuffix(row.reportName, this.testDataRunSuffix),
      row.displayField
    );
    if (row.expected === 'saved') await remainingReports(this).assertSuccessMessage();
    this.customReportEditResults.push(row.expected);
  }
});

Then('every custom report edit row is processed', async function () {
  if (this.customReportEditResults?.length !== this.customReportEditExpectedCount) {
    throw new Error('Not all custom report edit rows were processed.');
  }
});

When('I test custom report names with minimum value {string} and maximum length {string}', async function (minimumName, maximumLength) {
  await remainingReports(this).testCustomReportNameBoundaries(minimumName, maximumLength);
});

Then('the custom report name boundaries are handled', async function () {
  await remainingReports(this).assertBoundaryHandled();
});

When('I run report {string} for leave type {string}', async function (reportName, leaveType) {
  await remainingReports(this).runLeaveEntitlementsReport(reportName, leaveType);
});

Then('the leave report table shows column {string}', async function (column) {
  await remainingReports(this).assertReportOutputVisible(column);
});

When('I run report {string} with start date {string} and end date {string}', async function (reportName, startDate, endDate) {
  await remainingReports(this).runWithInvertedDates(reportName, startDate, endDate);
});

Then('the report date validation is shown', async function () {
  await remainingReports(this).assertValidationMessage();
});

When('I export reports using this test data', async function (dataTable) {
  const rows = dataTable.hashes();
  this.reportExportResults = [];
  this.reportExportExpectedCount = rows.length;
  for (const row of rows) {
    await remainingReports(this).exportCurrentReport(row.reportName, row.format);
    await remainingReports(this).assertDownloaded(row.format);
    this.reportExportResults.push(row.format);
  }
});

Then('every requested report export is downloaded', async function () {
  if (this.reportExportResults?.length !== this.reportExportExpectedCount) {
    throw new Error('Not all requested report exports were downloaded.');
  }
});

When('I run reports using this test data', async function (dataTable) {
  const rows = dataTable.hashes();
  this.reportFilterResults = [];
  this.reportFilterExpectedCount = rows.length;
  for (const row of rows) {
    await remainingReports(this).runReportWithFilter(row.reportName, row.filterKey, row.filterValue);
    await remainingReports(this).assertReportOutputVisible(row.expectedColumns);
    this.reportFilterResults.push(row.expectedColumns);
  }
});

Then('every report filter row shows its expected columns', async function () {
  if (this.reportFilterResults?.length !== this.reportFilterExpectedCount) {
    throw new Error('Not all report filter rows were checked.');
  }
});

When('I verify report exports using this test data', async function (dataTable) {
  const rows = dataTable.hashes();
  this.exportVerificationResults = [];
  this.exportVerificationExpectedCount = rows.length;
  for (const row of rows) {
    const reportName = withRunSuffix(row.reportName, this.testDataRunSuffix);
    if (reportName !== row.reportName) {
      registerCustomReportCleanup(this, reportName);
      await remainingReports(this).createCustomReport(
        reportName,
        'Sub Unit',
        'Human Resources',
        row.sampleRow
      );
      await remainingReports(this).assertSuccessMessage();
    }
    await remainingReports(this).exportReportAndCheck(reportName, row.format, row.sampleRow);
    await remainingReports(this).assertExportValue(row.expectedValue);
    this.exportVerificationResults.push(row.expectedValue);
  }
});

Then('every exported report row is checked', async function () {
  if (this.exportVerificationResults?.length !== this.exportVerificationExpectedCount) {
    throw new Error('Not all exported report rows were checked.');
  }
});

When('I run report {string} with search value {string} that returns no records', async function (reportName, searchValue) {
  const name = withRunSuffix(reportName, this.testDataRunSuffix);
  if (name !== reportName) {
    registerCustomReportCleanup(this, name);
    await remainingReports(this).createCustomReport(name, 'Sub Unit', 'Human Resources', 'Employee Id');
    await remainingReports(this).assertSuccessMessage();
  }
  await remainingReports(this).runWithNoRecords(name, searchValue);
});

Then('a clean no-data report state is displayed', async function () {
  await remainingReports(this).assertNoDataState();
});

When('I open scheduled reports', async function () {
  await remainingReports(this).openScheduledReports();
});

Then('the scheduled report counts are {string} total, {string} activated, and {string} deactivated, with {string} and {string}', async function (total, activated, deactivated, firstSchedule, secondSchedule) {
  await remainingReports(this).assertScheduledReportsVisible(total, activated, deactivated, firstSchedule, secondSchedule);
});

When('I search scheduled reports for {string}', async function (keyword) {
  await remainingReports(this).openScheduledReports();
  await remainingReports(this).searchScheduledReports(keyword);
});

Then('a clear scheduled report no-data state is displayed', async function () {
  await remainingReports(this).assertScheduledNoData();
});

When('I filter scheduled reports using this test data', async function (dataTable) {
  const rows = dataTable.hashes();
  this.scheduledStatusResults = [];
  this.scheduledStatusExpectedCount = rows.length;
  for (const row of rows) {
    await remainingReports(this).openScheduledReports();
    await remainingReports(this).filterScheduledReports(row.scheduleStatus);
    await remainingReports(this).assertScheduledStatus(row.scheduleStatus);
    this.scheduledStatusResults.push(row.scheduleStatus);
  }
});

Then('every scheduled-report status row is applied', async function () {
  if (this.scheduledStatusResults?.length !== this.scheduledStatusExpectedCount) {
    throw new Error('Not all scheduled-report status rows were applied.');
  }
});

When('I search schedules using this test data', async function (dataTable) {
  const rows = dataTable.hashes();
  this.scheduleSearchResults = [];
  this.scheduleSearchExpectedCount = rows.length;
  for (const row of rows) {
    await remainingReports(this).openScheduledReports();
    await remainingReports(this).searchScheduledReports(row.keyword);
    await remainingReports(this).assertScheduleSearch(row.expectedCount, row.expectedSchedule);
    this.scheduleSearchResults.push(row.expectedSchedule);
  }
});

Then('every schedule search row is checked', async function () {
  if (this.scheduleSearchResults?.length !== this.scheduleSearchExpectedCount) {
    throw new Error('Not all schedule search rows were checked.');
  }
});

When('I inspect scheduled reports using this test data', async function (dataTable) {
  const rows = dataTable.hashes();
  this.scheduleDetailsResults = [];
  this.scheduleDetailsExpectedCount = rows.length;
  for (const row of rows) {
    await remainingReports(this).openScheduledReports();
    await remainingReports(this).openSchedule(row.scheduleName);
    await remainingReports(this).assertScheduleMetadata(row.startDate, row.createdBy, row.status);
    this.scheduleDetailsResults.push(row.scheduleName);
  }
});

Then('every scheduled-report detail row is checked', async function () {
  if (this.scheduleDetailsResults?.length !== this.scheduleDetailsExpectedCount) {
    throw new Error('Not all scheduled-report detail rows were checked.');
  }
});

When('I switch {string} times between Reports and Scheduled Reports', async function (repeatCount) {
  await remainingReports(this).switchReportTabsRepeatedly(repeatCount);
});

Then('no stale report tab state is displayed', async function () {
  await remainingReports(this).assertActiveReportTab();
});

When('I create a scheduled report using this test data', async function (dataTable) {
  const rows = dataTable.hashes();
  for (const row of rows) {
    const scheduleName = withRunSuffix(row.scheduleName, this.testDataRunSuffix);
    registerScheduleCleanup(this, scheduleName);
    await remainingReports(this).createSchedule(
      scheduleName,
      row.reportName,
      row.frequency,
      row.recipient,
      row.time,
      row.format
    );
  }
});

When('I create scheduled reports for each frequency using this test data', async function (dataTable) {
  const rows = dataTable.hashes();
  this.scheduleFrequencyResults = [];
  this.scheduleFrequencyExpectedCount = rows.length;
  for (const row of rows) {
    const scheduleName = withRunSuffix(row.scheduleName, this.testDataRunSuffix);
    registerScheduleCleanup(this, scheduleName);
    await remainingReports(this).createSchedule(
      scheduleName,
      row.reportName,
      row.frequency,
      row.recipient,
      row.time,
      row.format
    );
    await remainingReports(this).assertScheduleSaved(row.frequency);
    this.scheduleFrequencyResults.push(row.frequency);
  }
});

Then('the scheduled report is saved successfully', async function () {
  await remainingReports(this).assertScheduleSaved();
});

When('I create schedule {string} with report {string} and recipient {string}', async function (scheduleName, reportName, recipient) {
  await remainingReports(this).saveInvalidSchedule(scheduleName, reportName, recipient);
});

Then('schedule field validation is shown', async function () {
  await remainingReports(this).assertScheduleValidation();
});

Then('every schedule frequency row is saved', async function () {
  if (this.scheduleFrequencyResults?.length !== this.scheduleFrequencyExpectedCount) {
    throw new Error('Not all schedule frequency rows were saved.');
  }
});

When('I create scheduled reports using this test data', async function (dataTable) {
  const rows = dataTable.hashes();
  this.scheduleCreationResults = [];
  this.scheduleCreationExpectedCount = rows.length;
  for (const row of rows) {
    const scheduleName = withRunSuffix(row.scheduleName, this.testDataRunSuffix);
    registerScheduleCleanup(this, scheduleName);
    await remainingReports(this).createSchedule(
      scheduleName,
      row.reportDropdown,
      row.frequency,
      row.recipientEmail,
      row.time,
      row.format
    );
    if (row.expectedResult === 'valid') {
      await remainingReports(this).assertScheduleSaved(row.frequency);
    }
    this.scheduleCreationResults.push(row.expectedResult);
  }
});

Then('every schedule data row is processed', async function () {
  if (this.scheduleCreationResults?.length !== this.scheduleCreationExpectedCount) {
    throw new Error('Not all schedule data rows were processed.');
  }
});

When('I update scheduled reports using this test data', async function (dataTable) {
  const rows = dataTable.hashes();
  this.scheduleUpdateResults = [];
  this.scheduleUpdateExpectedCount = rows.length;
  for (const row of rows) {
    const scheduleName = withRunSuffix(row.scheduleName, this.testDataRunSuffix);
    registerScheduleCleanup(this, scheduleName);
    const initialFrequency = row.actionType === 'Frequency' ? 'Monthly' : 'Weekly';
    await remainingReports(this).createSchedule(
      scheduleName,
      'Leave Entitlements and Usage Report Copy 1',
      initialFrequency,
      'aaron.hamilton@orangehrm.com',
      'AUTO',
      'CSV'
    );
    await remainingReports(this).updateSchedule(scheduleName, row.actionType, row.updatedValue);
    await remainingReports(this).assertScheduleUpdate(row.expectedState);
    this.scheduleUpdateResults.push(row.expectedState);
  }
});

Then('every schedule update row is applied', async function () {
  if (this.scheduleUpdateResults?.length !== this.scheduleUpdateExpectedCount) {
    throw new Error('Not all schedule update rows were applied.');
  }
});

When('I check schedule start dates {string} and {string}', async function (pastDate, futureDate) {
  await remainingReports(this).testScheduleDateBoundaries(pastDate, futureDate);
});

Then('the schedule start dates are validated clearly', async function () {
  await remainingReports(this).assertScheduleDateResult();
});
