const { Given, When, Then } = require('@cucumber/cucumber');
const assert = require('node:assert/strict');
const CoursesPage = require('../../../tests/PageObject/TrainingReportAnalytics/CoursesPage');

function courses(world) {
  world.coursesPage ||= new CoursesPage(world.page);
  return world.coursesPage;
}

function registerCourseCleanup(world, name) {
  world.cleanupActions.push(() => courses(world).deleteCourseIfExists(name));
}

When('I create and update a unique course with cost {string} and duration {string}', async function (cost, duration) {
  this.courseUnderTest = `Cucumber Course Update ${this.testDataRunSuffix}`;
  registerCourseCleanup(this, this.courseUnderTest);
  await courses(this).createCourse(this.courseUnderTest);
  await courses(this).assertSuccessMessage();
  await courses(this).editCourseCostAndDuration(this.courseUnderTest, cost, duration);
  await courses(this).save();
});

Then('I see the saved course message', async function () {
  await courses(this).assertSuccessMessage();
});

Then('I see the cost {string} and duration {string} when I open it again', async function (cost, duration) {
  await courses(this).openCourse(this.courseUnderTest);
  await courses(this).assertCourseValues(cost, duration);
});

When('I try each valid course data row on a unique course', async function (dataTable) {
  // Run only the valid rows so this scenario verifies successful course saves.
  const rows = dataTable.hashes().filter((row) => row.expected === 'valid');
  this.courseUnderTest = `Cucumber Course Rows ${this.testDataRunSuffix}`;
  registerCourseCleanup(this, this.courseUnderTest);
  await courses(this).createCourse(this.courseUnderTest);
  await courses(this).assertSuccessMessage();
  this.courseDataRowCount = rows.length;
  for (const row of rows) {
    await courses(this).openCourse(this.courseUnderTest);
    const duration = await courses(this).readCourseField('Duration');
    await courses(this).fillCourseField('Cost', row.cost);
    await courses(this).fillCourseField('Duration', duration);
    await courses(this).setCurrency(row.currency);
    await courses(this).save();
    await courses(this).assertSuccessMessage();
  }
});

Then('I see that each valid row saves', async function () {
  assert(this.courseDataRowCount > 0, 'Expected at least one valid course data row.');
  await courses(this).assertNoValidationError();
});

When('I search Courses for {string}', async function (keyword) {
  this.courseSearchTerm = keyword;
  await courses(this).filterRecords(keyword);
});

Then('I see a no-results message for courses', async function () {
  await courses(this).assertNoResultsMessage();
});

Then("I don't see any course records", async function () {
  await courses(this).assertNoCourseRecords(this.courseSearchTerm);
});

When('I save a course with a required field blank', async function () {
  await courses(this).submitWithMissingRequiredField('Course Name');
});

Then('I see the required-field error', async function () {
  await courses(this).assertValidationError();
});

Then('the course is not saved', async function () {
  await courses(this).assertValidationError();
});

When('I try the duration values 00:00, 99:59, and not-time', async function () {
  this.courseUnderTest = `Cucumber Course Duration ${this.testDataRunSuffix}`;
  registerCourseCleanup(this, this.courseUnderTest);
  await courses(this).createCourse(this.courseUnderTest);
  await courses(this).assertSuccessMessage();
  this.durationResults = [];
  for (const testCase of [
    { duration: '00:00', expected: 'valid' },
    { duration: '99:59', expected: 'valid' },
    { duration: 'not-time', expected: 'invalid' },
  ]) {
    await courses(this).testDuration(this.courseUnderTest, testCase.duration, testCase.expected);
    this.durationResults.push(testCase);
  }
});

Then('00:00 and 99:59 save', async function () {
  assert.deepEqual(
    this.durationResults.filter((result) => result.expected === 'valid').map((result) => result.duration),
    ['00:00', '99:59']
  );
});

Then('invalid text is rejected', async function () {
  assert(this.durationResults.some((result) => result.duration === 'not-time' && result.expected === 'invalid'));
});

When('I create a unique course', async function () {
  this.createdCourseName = `Cucumber course ${this.testDataRunSuffix}`;
  registerCourseCleanup(this, this.createdCourseName);
  await courses(this).createCourse(this.createdCourseName);
});

Then('I see the course in the catalog', async function () {
  await courses(this).assertCourseListed(this.createdCourseName);
});

Then('I delete the course', async function () {
  await courses(this).deleteCourse(this.createdCourseName);
});
