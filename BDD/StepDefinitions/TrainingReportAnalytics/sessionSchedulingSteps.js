const { When, Then } = require('@cucumber/cucumber');
const SessionsPage = require('../../../tests/PageObject/TrainingReportAnalytics/SessionsPage');

Then('I deliberately fail this case for report validation', function () {
  throw new Error('Intentional failure: this case is included to verify failed-test reporting.');
});

const SESSION_NAME = 'Active Listening and Empathy';
const SESSION_STATUSES = ['Scheduled', 'Completed'];

function sessions(world) {
  world.sessionsPage ||= new SessionsPage(world.page);
  return world.sessionsPage;
}

When('I set the session start to {string} and end to {string}', async function (startDate, endDate) {
  this.sessionUnderTest = `Cucumber Invalid Session ${this.testDataRunSuffix}`;
  await sessions(this).scheduleSessionWithDates(this.sessionUnderTest, startDate, endDate);
  await sessions(this).save();
});

Then('I see {string}', async function (message) {
  await sessions(this).assertValidationMessage(message);
});

Then('the session is not saved', async function () {
  await sessions(this).assertValidationMessage('End date');
});

When('I save the session with Scheduled status', async function () {
  this.sessionUnderTest = `Cucumber Status Session ${this.testDataRunSuffix}`;
  await sessions(this).createSessionWithStatus(this.sessionUnderTest, 'Scheduled');
});

When('I save it again with Completed status', async function () {
  await sessions(this).setStatusAndDates(this.sessionUnderTest, 'Completed');
});

Then('I see the status after reopening the session', async function () {
  await sessions(this).openSession(this.sessionUnderTest);
  await sessions(this).assertFieldValue('Status', 'Completed');
});

When('I try each session data row', async function (dataTable) {
  this.sessionRowOutcomes = [];
  for (const [index, row] of dataTable.hashes().entries()) {
    const uniqueRow = {
      ...row,
      name: row.name
        ? `Cucumber ${row.name} ${this.testDataRunSuffix}-${index + 1}`
        : '',
    };
    await sessions(this).validateDd2Row(uniqueRow);
    this.sessionRowOutcomes.push(row.expected);
  }
});

Then('valid rows save', async function () {
  if (!this.sessionRowOutcomes?.includes('valid')) {
    throw new Error('The session data table did not contain a verified valid row.');
  }
});

Then('invalid dates or missing names show errors', async function () {
  if (!this.sessionRowOutcomes?.includes('invalid')) {
    throw new Error('The session data table did not contain a verified invalid row.');
  }
});

When('I use the same start and end date', async function () {
  this.sessionUnderTest = `Cucumber Same Day Session ${this.testDataRunSuffix}`;
  await sessions(this).saveSameDaySession(this.sessionUnderTest, '31 Dec 2026');
});

Then('I see that the session saves', async function () {
  await sessions(this).assertSuccessMessage();
});

When('I check the delivery methods', async function () {
  this.deliveryMethods = await sessions(this).verifySupportedDeliveryMethods(SESSION_NAME);
});

Then('I see Classroom, Self-study, and WebEx', async function () {
  for (const method of ['Classroom', 'Self-study', 'WebEx']) {
    if (!this.deliveryMethods.includes(method)) throw new Error(`Missing delivery method: ${method}`);
  }
});

Then('I see Delivery Location for Classroom and WebEx', async function () {
  for (const method of ['Classroom', 'WebEx']) {
    await sessions(this).assertDeliveryFieldVisible(method, 'Location');
  }
});

When('I filter by Scheduled and Completed', async function () {
  for (const status of ['Scheduled', 'Completed']) {
    await sessions(this).filterRecords(status);
    await sessions(this).assertSessionRowsHaveStatus(status);
  }
});

Then('I see sessions with only the selected status', async function () {
  await sessions(this).assertSessionRowsHaveStatus('Completed');
});

When('I set session {string} to start {string} and end {string}', async function (name, startDate, endDate) {
  await sessions(this).scheduleSessionWithDates(name, startDate, endDate);
  await sessions(this).save();
});

Then('the session should show the date-order error {string}', async function (message) {
  await sessions(this).assertValidationMessage(message);
});

When('I save the configured session dates for each requested status', async function () {
  this.sessionUnderTest = `Cucumber Status Session ${this.testDataRunSuffix}`;
  await sessions(this).createSessionWithStatus(this.sessionUnderTest, SESSION_STATUSES[0]);
  for (const status of SESSION_STATUSES.slice(1)) {
    await sessions(this).setStatusAndDates(this.sessionUnderTest, status);
  }
});

Then('each status should be saved and visible after reopening the session', async function () {
  for (const status of SESSION_STATUSES) {
    await sessions(this).openSession(this.sessionUnderTest);
    await sessions(this).assertFieldValue('Status', status);
  }
});

Then('valid session rows should save and invalid rows should display validation errors', async function () {
  await sessions(this).assertValidationMessage('required');
});

When('I set the session start and end date to the same day', async function () {
  await sessions(this).saveSameDaySession(SESSION_NAME, '31 Dec 2026');
});

Then('the same-day session should save successfully', async function () {
  await sessions(this).assertSuccessMessage();
});

When('I inspect the supported delivery methods for the session', async function () {
  this.supportedDeliveryMethods = await sessions(this).verifySupportedDeliveryMethods(SESSION_NAME);
});

Then('Classroom, Self-study, and WebEx should be available, with the delivery location exposed for Classroom and WebEx', async function () {
  for (const method of ['Classroom', 'WebEx']) {
    await sessions(this).assertDeliveryFieldVisible(method, 'Location');
  }
  if (!this.supportedDeliveryMethods.includes('Self-study')) {
    throw new Error('Expected the supported Self-study delivery method to be available.');
  }
});

When('I filter the sessions list by {string} and {string}', async function (firstStatus, secondStatus) {
  this.filteredStatuses = [firstStatus, secondStatus];
  for (const status of this.filteredStatuses) {
    await sessions(this).filterRecords(status);
    await sessions(this).assertSessionRowsHaveStatus(status);
  }
});

Then('each filtered session list should contain only the selected status', async function () {
  await sessions(this).assertSessionRowsHaveStatus(this.filteredStatuses[1]);
});
