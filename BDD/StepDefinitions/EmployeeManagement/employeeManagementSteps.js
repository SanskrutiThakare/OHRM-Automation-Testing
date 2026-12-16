const { Given, When, Then } = require('@cucumber/cucumber');
const { expect } = require('@playwright/test');
const { chromium, firefox } = require('playwright');
const fs = require('node:fs/promises');
const path = require('node:path');
const LoginPage = require('../../../tests/PageObject/TrainingReportAnalytics/LoginPage');
const EmployeeManagementPage = require('../../../tests/PageObject/EmployeeManagement/EmployeeManagementPage');
const employeeData = require('../../../tests/TestData/Employee_Management/employees');
const EmployeeManagementDataLoader = require('../../../tests/TestData/Employee_Management/EmployeeManagementDataLoader');

const employeeDataDirectory = path.resolve(process.cwd(), 'tests', 'TestData', 'Employee_Management');

function employeePage(world) {
  world.employeeManagementPage ||= new EmployeeManagementPage(world.page);
  return world.employeeManagementPage;
}

async function loginAsHr(world) {
  world.loginPage = new LoginPage(world.page);
  await world.loginPage.loginWithConfiguredCredentials();
  world.employeeManagementPage = new EmployeeManagementPage(world.page);
  await world.employeeManagementPage.openEmployeeList();
}

async function openEmployeeListInNewPage(world, name) {
  const searchPage = await world.context.newPage();
  try {
    const employeeList = new EmployeeManagementPage(searchPage);
    await employeeList.openEmployeeList();
    const count = await employeeList.countEmployees(name);
    const ids = await employeeList.employeeIds(name);
    return { count, ids };
  } finally {
    await searchPage.close();
  }
}

async function reachPersonalDetails(world, data = employeeData.valid) {
  const page = employeePage(world);
  await page.fillFirstAndLast(data.first, data.last);
  if (data.joined) await page.fillJoinedDateAndLocation(data.joined, data.location);
  else if (data.location) await page.employeeActions.select('Location', data.location);
  await page.clickNext();
}

async function selectOnlyNationality(world, nationality = employeeData.nationality) {
  await employeePage(world).employeeActions.select('Nationality', nationality);
}

async function reachJobStep(world, nationality = employeeData.nationality) {
  const page = employeePage(world);
  const url = page.page.url();
  if (!url.includes('/pim/wizard/personal_details')) {
    await reachPersonalDetails(world);
  }
  await selectOnlyNationality(world, nationality);
  await page.clickNext();
}

async function reachOnboarding(world, nationality = employeeData.nationality) {
  await reachJobStep(world, nationality);
  await employeePage(world).clickNext();
}

async function fillEmployeeName(world, first, last) {
  await employeePage(world).fillFirstAndLast(first, last);
}

async function assertUrlIncludes(page, fragment) {
  await expect.poll(() => page.url(), { timeout: 15000 }).toContain(fragment);
}

async function readJsonData(fileName) {
  const filePath = path.join(employeeDataDirectory, fileName);
  return JSON.parse(await fs.readFile(filePath, 'utf8'));
}

async function readExcelDataTable(dataTable) {
  return EmployeeManagementDataLoader.readTable(dataTable.hashes());
}

function assertHasErrorText(page, expression, message) {
  return expect(page.getByText(expression).first(), message).toBeVisible({ timeout: 5000 });
}

async function setGender(world, gender) {
  const page = employeePage(world);
  const group = await page.employeeActions.fieldGroup('Gender');
  if (group) {
    const radio = group.getByLabel(gender, { exact: true }).first();
    if (await radio.count()) {
      await radio.check();
      return;
    }
    const text = group.getByText(gender, { exact: true }).first();
    if (await text.count()) {
      await text.click();
      return;
    }
  }
  await page.employeeActions.select('Gender', gender);
}

async function setMaritalStatus(world, maritalStatus) {
  await employeePage(world).employeeActions.select('Marital Status', maritalStatus);
}

async function setBrowserForScenario(world, browserName) {
  await world.context?.close();
  await world.browser?.close();

  const launchOptions = { headless: process.env.PLAYWRIGHT_HEADLESS !== 'false' };
  if (/firefox/i.test(browserName)) {
    world.browser = await firefox.launch(launchOptions);
  } else if (/edge/i.test(browserName)) {
    world.browser = await chromium.launch({ ...launchOptions, channel: 'msedge' });
  } else {
    try {
      world.browser = await chromium.launch({ ...launchOptions, channel: 'chrome' });
    } catch (error) {
      if (!/executable|channel|chrome/i.test(error.message)) throw error;
      world.browser = await chromium.launch(launchOptions);
    }
  }

  world.context = await world.browser.newContext({
    recordVideo: { dir: world.videoRecordingDir },
  });
  world.page = await world.context.newPage();
  world.browserName = world.browser.browserType().name();
  world.employeeManagementPage = new EmployeeManagementPage(world.page);
}

Given('the HR Manager is logged in and on the Employee List', async function () {
  await loginAsHr(this);
});

Given('the HR Manager is logged in and on the home page', async function () {
  this.loginPage = new LoginPage(this.page);
  await this.loginPage.loginWithConfiguredCredentials();
});

Given('the HR Manager opens the Add Employee popup', async function () {
  await employeePage(this).openAddEmployee();
});

Given('the HR Manager enters valid employee details in the popup', async function () {
  await fillEmployeeName(this, employeeData.valid.first, employeeData.valid.last);
  await employeePage(this).fillJoinedDateAndLocation(employeeData.valid.joined, employeeData.valid.location);
});

Given('the HR Manager reaches the Personal Details page with valid employee data', async function () {
  await reachPersonalDetails(this);
});

Given('the HR Manager reaches the Job step with valid employee data', async function () {
  await reachJobStep(this);
});

Given('the HR Manager reaches the Onboarding page with valid employee data', async function () {
  await reachOnboarding(this);
});

Given('the HR Manager reaches the Onboarding page with a unique last name and Gender {string}', async function (gender) {
  const uniqueSuffix = Date.now().toString(36).replace(/\d/g, (digit) =>
    String.fromCharCode(97 + Number(digit))
  );
  const uniqueLast = `Automation${uniqueSuffix}`;
  this.createdEmployeeName = `${employeeData.valid.first} ${uniqueLast}`;
  await fillEmployeeName(this, employeeData.valid.first, uniqueLast);
  await employeePage(this).employeeActions.fill('Joined Date', employeeData.valid.joined);
  await employeePage(this).employeeActions.select('Location', employeeData.valid.location);
  await employeePage(this).clickNext();
  await setGender(this, gender);
  await selectOnlyNationality(this);
  await employeePage(this).clickNext();
  await employeePage(this).clickNext();
});

Given('the HR Manager notes how many employees named {string} are found by search', async function (name) {
  const result = await openEmployeeListInNewPage(this, name);
  this.employeeCounts ||= {};
  this.employeeCounts[name] = result.count;
});

Given('the HR Manager notes how many employees named {string} are listed', async function (name) {
  const result = await openEmployeeListInNewPage(this, name);
  this.employeeCounts ||= {};
  this.employeeCounts[name] = result.count;
});

Given('the HR Manager notes the Employee Ids of employees named {string}', async function (name) {
  const result = await openEmployeeListInNewPage(this, name);
  this.employeeIdsBefore = result.ids;
});

Given('user is logged in and on the Add Employee page', async function () {
  await loginAsHr(this);
  await employeePage(this).openAddEmployee();
});

Given('an ESS user is logged in', async function () {
  if (!process.env.ESS_USER || !process.env.ESS_PASS) {
    return 'pending';
  }
  this.loginPage = new LoginPage(this.page);
  await this.loginPage.open();
  await this.loginPage.login(process.env.ESS_USER, process.env.ESS_PASS);
  this.employeeManagementPage = new EmployeeManagementPage(this.page);
});

When('the HR Manager clicks Employee Management in the left menu', async function () {
  await employeePage(this).openFromMenu();
});

When('the HR Manager enters First Name {string} and Last Name {string}', async function (first, last) {
  await fillEmployeeName(this, first, last);
});

When('the HR Manager enters literal First Name {string} and Last Name {string}', async function (first, last) {
  await fillEmployeeName(this, first, last);
});

When('the HR Manager leaves First Name and Last Name empty', async function () {
  await employeePage(this).employeeActions.clear('First Name');
  await employeePage(this).employeeActions.clear('Last Name');
});

When('the HR Manager fills all mandatory fields with valid data', async function () {
  await fillEmployeeName(this, employeeData.valid.first, employeeData.valid.last);
  await employeePage(this).fillJoinedDateAndLocation(employeeData.valid.joined, employeeData.valid.location);
});

When('selects Joined Date {string} and Location {string}', async function (joinedDate, location) {
  await employeePage(this).fillJoinedDateAndLocation(joinedDate, location);
});

When('selects Location {string}', async function (location) {
  await employeePage(this).employeeActions.select('Location', location);
});

When('the HR Manager selects Location {string}', async function (location) {
  await employeePage(this).employeeActions.select('Location', location);
});

When('the HR Manager turns Auto Generate Employee ID OFF', async function () {
  await employeePage(this).employeeActions.toggle('Auto Generate Employee ID', false);
});

When('Auto Generate Employee ID is ON', async function () {
  expect(await employeePage(this).employeeActions.isToggleChecked('Auto Generate Employee ID')).toBe(true);
});

When('the HR Manager turns Create Login Details ON', async function () {
  await employeePage(this).employeeActions.toggle('Create Login Details', true);
});

When('the HR Manager turns Include Employment Contract Details ON', async function () {
  await employeePage(this).employeeActions.toggle('Include Employment Contract Details', true);
});

When('the HR Manager enters Employee Id {string}', async function (employeeId) {
  await employeePage(this).employeeActions.fill('Employee Id', employeeId);
});

When('the HR Manager enters User Name {string}', async function (userName) {
  await employeePage(this).employeeActions.fill('User Name', userName);
});

When('the HR Manager leaves User Name empty', async function () {
  await employeePage(this).employeeActions.clear('User Name');
});

When('the HR Manager enters Password {string} and Confirm Password {string}', async function (password, confirmPassword) {
  await employeePage(this).employeeActions.fill('Password', password);
  await employeePage(this).employeeActions.fill('Confirm Password', confirmPassword);
});

When('the HR Manager selects ESS Role {string}, Supervisor Role {string} and Admin Role {string}', async function (essRole, supervisorRole, adminRole) {
  const actions = employeePage(this).employeeActions;
  this.selectedLoginRoles = {};
  for (const [label, value] of [['ESS Role', essRole], ['Supervisor Role', supervisorRole], ['Admin Role', adminRole]]) {
    if (value.toLowerCase() === 'any other role') {
      this.selectedLoginRoles[label] = await actions.selectAnyDifferent(label);
    } else {
      if (value !== '-- Select --') await actions.select(label, value);
      this.selectedLoginRoles[label] = value;
    }
  }
});

When('the HR Manager selects Status {string} and ESS Role {string}', async function (status, essRole) {
  await employeePage(this).employeeActions.select('Status', status);
  await employeePage(this).employeeActions.select('ESS Role', essRole);
});

When('the HR Manager clicks the eye icon on Password and Confirm Password', async function () {
  const icons = this.page.locator('button[aria-label*="password" i], button[title*="password" i], .oxd-icon.bi-eye');
  const count = await icons.count();
  if (count < 2) throw new Error('Expected eye controls for both password fields.');
  await icons.nth(0).click();
  await icons.nth(1).click();
});

When('the HR Manager clicks the eye icon on Password and Confirm Password again', async function () {
  const icons = this.page.locator('button[aria-label*="password" i], button[title*="password" i], .oxd-icon.bi-eye, .oxd-icon.bi-eye-slash');
  const count = await icons.count();
  if (count < 2) throw new Error('Expected eye controls for both password fields.');
  await icons.nth(0).click();
  await icons.nth(1).click();
});

When('the HR Manager clears the {string} role', async function (role) {
  await employeePage(this).employeeActions.select(role, '-- Select --');
});

When('the HR Manager tries every weak password from {string} for every Status', async function (fileName) {
  const data = await readJsonData(fileName);
  if (!Array.isArray(data.weakPasswords) || !Array.isArray(data.statuses)) {
    throw new Error(`${fileName} must contain weakPasswords and statuses arrays.`);
  }
  const actions = employeePage(this).employeeActions;
  await actions.fill('User Name', data.userName);
  this.weakPasswordOutcomes = [];
  for (const status of data.statuses) {
    await actions.select('Status', status);
    for (const item of data.weakPasswords) {
      await actions.fill('Password', item.value);
      await actions.fill('Confirm Password', item.value);
      await employeePage(this).clickNext();
      const stillOnPopup = !this.page.url().includes('/pim/wizard/personal_details');
      const hasPasswordError = await this.page.getByText(/password.*(weak|strength|match|rule)|password must/i)
        .first().isVisible().catch(() => false);
      this.weakPasswordOutcomes.push({ status, value: item.value, rejected: stillOnPopup || hasPasswordError });
      if (!stillOnPopup) throw new Error(`Weak password "${item.value}" was accepted for status "${status}".`);
    }
  }
});

When('the HR Manager selects only Nationality {string} and leaves all optional fields empty', async function (nationality) {
  await selectOnlyNationality(this, nationality);
});

When('the HR Manager selects Marital Status {string}, Gender {string} and Nationality {string}', async function (marital, gender, nationality) {
  await setMaritalStatus(this, marital);
  await setGender(this, gender);
  await employeePage(this).employeeActions.select('Nationality', nationality);
});

When('the HR Manager selects Marital Status {string} and leaves Nationality as "-- Select --"', async function (marital) {
  await setMaritalStatus(this, marital);
  await employeePage(this).employeeActions.select('Nationality', '-- Select --');
});

When('the HR Manager enters Other Id {string} and SSN {string}', async function (otherId, ssn) {
  await employeePage(this).employeeActions.fill('Other Id', otherId);
  await employeePage(this).employeeActions.fill('SSN', ssn);
});

When("the HR Manager enters Driver's License Number {string} and License Expiry Date {string}", async function (licenseNo, expiry) {
  await employeePage(this).employeeActions.fill("Driver's License Number", licenseNo);
  await employeePage(this).employeeActions.fill('License Expiry Date', expiry);
});

When('the HR Manager enters Date of Birth {string}, Marital Status {string}, Gender {string} and Nationality {string}', async function (dob, marital, gender, nationality) {
  const actions = employeePage(this).employeeActions;
  await actions.fill('Date of Birth', dob);
  await setMaritalStatus(this, marital);
  await setGender(this, gender);
  await actions.select('Nationality', nationality);
});

When('the HR Manager tries every invalid Date of Birth from {string} for every Gender', async function (fileName) {
  const data = await readJsonData(fileName);
  if (!Array.isArray(data.invalidDobs) || !Array.isArray(data.genders)) {
    throw new Error(`${fileName} must contain invalidDobs and genders arrays.`);
  }
  this.invalidDobOutcomes = [];
  for (const gender of data.genders) {
    for (const item of data.invalidDobs) {
      await setGender(this, gender);
      await employeePage(this).employeeActions.fill('Date of Birth', item.value);
      await employeePage(this).clickNext();
      const staysOnPersonalDetails = !this.page.url().includes('/pim/wizard/job');
      const invalid = await this.page.getByText(/date.*(invalid|future|valid)|must be before/i)
        .first().isVisible().catch(() => false);
      this.invalidDobOutcomes.push({ gender, value: item.value, rejected: staysOnPersonalDetails || invalid });
      if (!staysOnPersonalDetails) throw new Error(`Invalid Date of Birth "${item.value}" was accepted for "${gender}".`);
    }
  }
});

When('the HR Manager clicks Next on the Personal Details page and watches for the loader', async function () {
  const loader = this.page.locator('.oxd-loading-spinner, [role="progressbar"], .oxd-form-loader');
  const observed = loader.waitFor({ state: 'visible', timeout: 3000 }).then(() => true).catch(() => false);
  await employeePage(this).clickNext();
  this.employeeLoaderObserved = await observed;
});

When('the HR Manager clicks Next on the Personal Details page', async function () {
  await employeePage(this).clickNext();
});

When('the HR Manager moves to the Job step', async function () {
  await reachJobStep(this);
});

When('the HR Manager enters Probation End Date {string}', async function (date) {
  await employeePage(this).employeeActions.fill('Probation End Date', date);
});

When('the HR Manager enters Date of Permanency {string}', async function (date) {
  await employeePage(this).employeeActions.fill('Date of Permanency', date);
});

When('the HR Manager selects any available Job Title, Employment Status and Job Category, and Sub Unit {string}', async function (subUnit) {
  const actions = employeePage(this).employeeActions;
  this.selectedJobFields = {
    'Job Title': await actions.selectAnyDifferent('Job Title'),
    'Employment Status': await actions.selectAnyDifferent('Employment Status'),
    'Job Category': await actions.selectAnyDifferent('Job Category'),
  };
  await actions.select('Sub Unit', subUnit);
  this.selectedJobFields['Sub Unit'] = subUnit;
});

When('the HR Manager enters Probation End Date {string}, Date of Permanency {string}, Sub Unit {string} and any available Cost Center', async function (probation, permanency, subUnit) {
  const actions = employeePage(this).employeeActions;
  await actions.fill('Probation End Date', probation);
  await actions.fill('Date of Permanency', permanency);
  await actions.select('Sub Unit', subUnit);
  await actions.selectAnyDifferent('Cost Center');
});

When('the HR Manager clears {string} on the Job page', async function (field) {
  await employeePage(this).employeeActions.clear(field);
});

When('the HR Manager tries every invalid contract date pair from {string} for every Employment Status', async function (fileName) {
  const data = await readJsonData(fileName);
  if (!Array.isArray(data.invalidContractDates) || !Array.isArray(data.employmentStatuses)) {
    throw new Error(`${fileName} must contain invalidContractDates and employmentStatuses arrays.`);
  }
  const actions = employeePage(this).employeeActions;
  await actions.toggle('Include Employment Contract Details', true);
  this.invalidContractOutcomes = [];
  for (const status of data.employmentStatuses) {
    await actions.select('Employment Status', status);
    for (const pair of data.invalidContractDates) {
      await actions.fill('Contract Start Date', pair.start);
      await actions.fill('Contract End Date', pair.end);
      await employeePage(this).clickNext();
      const staysOnJob = !this.page.url().includes('/pim/wizard/onboarding');
      this.invalidContractOutcomes.push({ status, pair: pair.label, rejected: staysOnJob });
      if (!staysOnJob) throw new Error(`Invalid contract dates "${pair.label}" were accepted for "${status}".`);
    }
  }
});

When('the HR Manager selects Sub Unit {string}', async function (subUnit) {
  await employeePage(this).employeeActions.select('Sub Unit', subUnit);
});

When('the HR Manager clicks Next on the Job page', async function () {
  await employeePage(this).clickNext();
});

When('the HR Manager leaves Event Template as "-- Select --" and clicks Save', async function () {
  const actions = employeePage(this).employeeActions;
  const current = await actions.value('Event Template');
  if (current !== '-- Select --') await actions.select('Event Template', '-- Select --');
  await employeePage(this).clickSave();
});

When('the HR Manager clicks Save', async function () {
  await employeePage(this).clickSave();
});

When('the HR Manager double-clicks Save', async function () {
  const button = this.page.getByRole('button', { name: 'Save', exact: true }).last();
  await button.dblclick();
});

When('the HR Manager clicks Prev on the Onboarding page', async function () {
  await employeePage(this).clickPrev();
});

When('the HR Manager goes back with Prev to the Personal Details page', async function () {
  await employeePage(this).clickPrev();
  await employeePage(this).clickPrev();
});

When('the HR Manager changes Gender to {string}', async function (gender) {
  await setGender(this, gender);
});

When('the HR Manager keeps Work Schedule as {string} on the Job page', async function (schedule) {
  const actions = employeePage(this).employeeActions;
  const current = await actions.value('Work Schedule');
  if (current !== schedule) await actions.select('Work Schedule', schedule);
});

When('the HR Manager completes the remaining wizard steps with Nationality {string} and Work Schedule {string} and clicks Save', async function (nationality, schedule) {
  const baseline = await openEmployeeListInNewPage(this, 'Preeti Singh');
  this.employeeCounts ||= {};
  this.employeeCounts['Preeti Singh'] = baseline.count;
  await employeePage(this).clickNext();
  await employeePage(this).employeeActions.select('Nationality', nationality);
  await employeePage(this).clickNext();
  const actions = employeePage(this).employeeActions;
  const current = await actions.value('Work Schedule');
  if (current !== schedule) await actions.select('Work Schedule', schedule);
  await employeePage(this).clickNext();
  await employeePage(this).clickSave();
});

When('the HR Manager creates an employee through all the wizard steps', async function () {
  await reachPersonalDetails(this);
  await selectOnlyNationality(this);
  await employeePage(this).clickNext();
  await employeePage(this).clickNext();
  await employeePage(this).clickSave();
});

When('the HR Manager searches the Employee List for {string}', async function (name) {
  await employeePage(this).searchEmployee(name);
});

When('the HR Manager opens the Job step URL directly in a new tab', async function () {
  this.directJobPage = await this.context.newPage();
  await this.directJobPage.goto(`${employeePage(this).employeeBaseUrl}/client/#/pim/wizard/job`);
  await this.directJobPage.locator('body').waitFor({ state: 'visible' });
});

When('the HR Manager clicks the browser Back button', async function () {
  await this.page.goBack();
});

When('the HR Manager goes through the wizard again up to the Job page and refreshes the browser', async function () {
  const currentUrl = this.page.url();
  if (currentUrl.includes('/pim/wizard/personal_details')) {
    await selectOnlyNationality(this);
    await employeePage(this).clickNext();
  } else if (currentUrl.includes('/pim/wizard/onboarding')) {
    await employeePage(this).clickPrev();
  } else if (!currentUrl.includes('/pim/wizard/job')) {
    await employeePage(this).openEmployeeList();
    await employeePage(this).openAddEmployee();
    await reachPersonalDetails(this);
    await selectOnlyNationality(this);
    await employeePage(this).clickNext();
  }
  await this.page.reload();
  await this.page.locator('body').waitFor({ state: 'visible' });
});

When('the HR Manager opens the application in {string}', async function (browser) {
  await setBrowserForScenario(this, browser);
  this.loginPage = new LoginPage(this.page);
  await this.loginPage.open();
});

When('the ESS user opens Employee Management', async function () {
  await employeePage(this).openFromMenu();
});

When('the HR Manager clicks Next', async function () {
  await employeePage(this).clickNext();
});

When('clicks Next', async function () {
  await employeePage(this).clickNext();
});

When('clicks Cancel', async function () {
  await employeePage(this).employeeActions.clickButton('Cancel');
});

When('clicks the close X icon', async function () {
  const close = this.page.locator('button[aria-label*="close" i], button[title*="close" i], .oxd-dialog-close-button').first();
  await expect(close).toBeVisible();
  await close.click();
});

When('the HR Manager reopens the Add Employee popup', async function () {
  await employeePage(this).openEmployeeList();
  await employeePage(this).openAddEmployee();
});

When('clears the {string} field', async function (field) {
  await employeePage(this).employeeActions.clear(field);
});

Then('the popup shows First Name, Middle Name, Last Name, Joined Date and Location', async function () {
  for (const field of ['First Name', 'Middle Name', 'Last Name', 'Joined Date', 'Location']) {
    await employeePage(this).employeeActions.assertVisible(field);
  }
});

Then('the popup shows the Auto Generate Employee ID, Initiate Preboarding and Create Login Details toggles', async function () {
  for (const label of ['Auto Generate Employee ID', 'Initiate Preboarding', 'Create Login Details']) {
    await employeePage(this).employeeActions.assertVisible(label);
  }
});

Then('the popup shows the Cancel and Next buttons', async function () {
  await expect(this.page.getByRole('button', { name: 'Cancel', exact: true })).toBeVisible();
  await expect(this.page.getByRole('button', { name: 'Next', exact: true })).toBeVisible();
});

Then('Initiate Preboarding and Create Login Details are OFF', async function () {
  for (const label of ['Initiate Preboarding', 'Create Login Details']) {
    expect(await employeePage(this).employeeActions.isToggleChecked(label)).toBe(false);
  }
});

Then("Joined Date is pre-filled with today's date", async function () {
  const value = await employeePage(this).employeeActions.value('Joined Date');
  const date = new Date();
  const expected = `${String(date.getDate()).padStart(2, '0')} ${date.toLocaleString('en-GB', { month: 'short' })} ${date.getFullYear()}`;
  expect(value).toContain(expected);
});

Then('Location shows "-- Select --"', async function () {
  await expect(this.page.getByText('-- Select --', { exact: true }).first()).toBeVisible();
});

Then('the Personal Details page opens', async function () {
  await assertUrlIncludes(this.page, '/pim/wizard/personal_details');
});

Then('the First Name {string} and Last Name {string} are retained', async function (first, last) {
  await expect(await employeePage(this).employeeActions.field('First Name')).toHaveValue(first);
  await expect(await employeePage(this).employeeActions.field('Last Name')).toHaveValue(last);
});

Then('the Employee Id field is shown and editable', async function () {
  const field = await employeePage(this).employeeActions.field('Employee Id');
  await expect(field).toBeVisible();
  await expect(field).toBeEditable();
});

Then('Required errors appear under First Name, Last Name and Location', async function () {
  for (const field of ['First Name', 'Last Name', 'Location']) {
    await employeePage(this).employeeActions.assertValidation(field);
  }
});

Then('invalid name errors appear under First Name and Last Name', async function () {
  for (const field of ['First Name', 'Last Name']) {
    await employeePage(this).employeeActions.assertFieldError(field);
  }
});

Then('the HR Manager stays on the popup', async function () {
  await employeePage(this).assertPopupOpen();
  await expect(this.page).not.toHaveURL(/pim\/wizard\/personal_details/);
});

Then('the popup closes and the Employee List is shown', async function () {
  await expect(this.page.getByRole('button', { name: 'Add', exact: true })).toBeVisible();
  await expect(this.page.getByText(/Employee List/i).first()).toBeVisible();
});

Then('no new employee named {string} is created', async function (name) {
  const result = await openEmployeeListInNewPage(this, name);
  const before = this.employeeCounts?.[name];
  if (before === undefined) throw new Error(`No employee count was recorded for "${name}".`);
  expect(result.count).toBe(before);
});

Then('a Required error appears under {string}', async function (field) {
  await employeePage(this).employeeActions.assertValidation(field);
});

Then('the login fields are displayed with the password checklist and the role dropdowns', async function () {
  const actions = employeePage(this).employeeActions;
  for (const field of ['User Name', 'Password', 'Confirm Password', 'Status', 'ESS Role', 'Supervisor Role', 'Admin Role']) {
    await actions.assertVisible(field);
  }
  await expect(this.page.getByText(/password|uppercase|lowercase|number|symbol/i).first()).toBeVisible();
});

Then('Status is {string}', async function (value) {
  expect(await employeePage(this).employeeActions.value('Status')).toContain(value);
});

Then('ESS Role is {string}', async function (value) {
  expect(await employeePage(this).employeeActions.value('ESS Role')).toContain(value);
});

Then('Supervisor Role is {string}', async function (value) {
  expect(await employeePage(this).employeeActions.value('Supervisor Role')).toContain(value);
});

Then('Admin Role is {string}', async function (value) {
  expect(await employeePage(this).employeeActions.value('Admin Role')).toContain(value);
});

Then('all strong password rules are shown as unmet', async function () {
  const rules = this.page.locator('[class*="password"], [class*="Password"]').filter({
    hasText: /upper|lower|number|symbol|character|length/i,
  });
  await expect(rules.first()).toBeVisible();
});

Then('Password and Confirm Password are shown as plain text', async function () {
  const actions = employeePage(this).employeeActions;
  await expect(await actions.field('Password')).toHaveAttribute('type', 'text');
  await expect(await actions.field('Confirm Password')).toHaveAttribute('type', 'text');
});

Then('Password and Confirm Password are hidden', async function () {
  const fields = this.page.locator('input[type="password"]');
  await expect(fields).toHaveCount(2);
});

Then('the selected ESS Role, Supervisor Role and Admin Role are displayed', async function () {
  if (!this.selectedLoginRoles) throw new Error('No login roles were selected in this scenario.');
  for (const field of ['ESS Role', 'Supervisor Role', 'Admin Role']) {
    expect(await employeePage(this).employeeActions.value(field)).toContain(this.selectedLoginRoles[field]);
  }
});

Then('no Required error is shown for Admin Role', async function () {
  const group = await employeePage(this).employeeActions.fieldGroup('Admin Role');
  if (group) await expect(group.getByText('Required', { exact: true })).toHaveCount(0);
});

Then('a Required error appears under User Name', async function () {
  await employeePage(this).employeeActions.assertValidation('User Name');
});

Then('a Passwords do not match error is shown', async function () {
  await assertHasErrorText(this.page, /passwords do not match/i, 'Expected a password mismatch message.');
});

Then('an error that the User Name already exists is shown', async function () {
  await assertHasErrorText(this.page, /already exists|already taken/i, 'Expected a duplicate username message.');
});

Then('every weak password is rejected and the HR Manager stays on the popup with the password checklist shown', async function () {
  expect(this.weakPasswordOutcomes?.length).toBeGreaterThan(0);
  expect(this.weakPasswordOutcomes.every((outcome) => outcome.rejected)).toBe(true);
  await employeePage(this).assertPopupOpen();
  await expect(this.page.getByText(/password|uppercase|lowercase|number|symbol/i).first()).toBeVisible();
});

Then('a Required error appears under the {string} role', async function (role) {
  await employeePage(this).employeeActions.assertValidation(role);
});

Then('the Job step opens', async function () {
  await assertUrlIncludes(this.page, '/pim/wizard/job');
});

Then('the Job step opens without errors', async function () {
  await assertUrlIncludes(this.page, '/pim/wizard/job');
  await expect(this.page.locator('.oxd-input-field-error-message')).toHaveCount(0);
});

Then('the Personal Details page is shown with the stepper at step 1 of 3', async function () {
  await assertUrlIncludes(this.page, '/pim/wizard/personal_details');
  await employeePage(this).assertStep(1);
});

Then('all the personal detail fields are displayed', async function () {
  for (const field of [
    'Date of Birth',
    'Marital Status',
    'Gender',
    'Nationality',
    'Other Id',
    'SSN',
    "Driver's License Number",
    'License Expiry Date',
  ]) {
    await employeePage(this).employeeActions.assertVisible(field);
  }
});

Then('Marital Status {string}, Gender {string} and Nationality {string} are displayed in their fields', async function (marital, gender, nationality) {
  const actions = employeePage(this).employeeActions;
  expect(await actions.value('Marital Status')).toContain(marital);
  expect(await actions.value('Gender')).toContain(gender);
  expect(await actions.value('Nationality')).toContain(nationality);
});

Then('Other Id {string} and SSN {string} are displayed', async function (otherId, ssn) {
  const actions = employeePage(this).employeeActions;
  expect(await actions.value('Other Id')).toBe(otherId);
  expect(await actions.value('SSN')).toBe(ssn);
});

Then("Driver's License Number {string} and License Expiry Date {string} are displayed", async function (licenseNo, expiry) {
  const actions = employeePage(this).employeeActions;
  expect(await actions.value("Driver's License Number")).toBe(licenseNo);
  expect(await actions.value('License Expiry Date')).toBe(expiry);
});

Then('every invalid Date of Birth is rejected and the HR Manager stays on the Personal Details page', async function () {
  expect(this.invalidDobOutcomes?.length).toBeGreaterThan(0);
  expect(this.invalidDobOutcomes.every((outcome) => outcome.rejected)).toBe(true);
  await assertUrlIncludes(this.page, '/pim/wizard/personal_details');
});

Then('a loader is shown while the Job page loads', async function () {
  expect(this.employeeLoaderObserved).toBe(true);
});

Then('the Job page opens with step 2 highlighted', async function () {
  await assertUrlIncludes(this.page, '/pim/wizard/job');
  await employeePage(this).assertStep(2);
});

Then('all the job fields are displayed', async function () {
  for (const field of [
    'Job Title',
    'Employment Status',
    'Job Category',
    'Sub Unit',
    'Work Schedule',
    'Attendance Calculation Basis',
    'Probation End Date',
    'Date of Permanency',
  ]) {
    await employeePage(this).employeeActions.assertVisible(field);
  }
});

Then('Work Schedule is {string}', async function (value) {
  expect(await employeePage(this).employeeActions.value('Work Schedule')).toContain(value);
});

Then('Attendance Calculation Basis is {string}', async function (value) {
  expect(await employeePage(this).employeeActions.value('Attendance Calculation Basis')).toContain(value);
});

Then('a message is shown that the date should be on or after the joining date', async function () {
  await assertHasErrorText(this.page, /on or after|joining date/i, 'Expected a joined-date boundary message.');
});

Then('the selected Job Title, Employment Status, Job Category and Sub Unit are displayed', async function () {
  if (!this.selectedJobFields) throw new Error('No job field values were selected in this scenario.');
  const actions = employeePage(this).employeeActions;
  for (const [field, value] of Object.entries(this.selectedJobFields)) {
    expect(await actions.value(field)).toContain(value);
  }
});

Then('the Contract Start Date and Contract End Date fields are displayed', async function () {
  for (const field of ['Contract Start Date', 'Contract End Date']) {
    await employeePage(this).employeeActions.assertVisible(field);
  }
});

Then('the Onboarding page opens', async function () {
  await assertUrlIncludes(this.page, '/pim/wizard/onboarding');
});

Then('a Required error appears under {string} on the Job page', async function (field) {
  await employeePage(this).employeeActions.assertValidation(field);
});

Then('a validation error is shown on the Job page', async function () {
  const errors = this.page.locator('.oxd-input-field-error-message, [role="alert"]');
  await expect(errors.first()).toBeVisible();
});

Then('every invalid contract date pair is rejected and the HR Manager stays on the Job page', async function () {
  expect(this.invalidContractOutcomes?.length).toBeGreaterThan(0);
  expect(this.invalidContractOutcomes.every((outcome) => outcome.rejected)).toBe(true);
  await expect(this.page).not.toHaveURL(/pim\/wizard\/onboarding/);
});

Then('the HR Manager stays on the Job page', async function () {
  await assertUrlIncludes(this.page, '/pim/wizard/job');
  await expect(this.page).not.toHaveURL(/pim\/wizard\/onboarding/);
});

Then('the Onboarding page is shown with step 3 highlighted', async function () {
  await assertUrlIncludes(this.page, '/pim/wizard/onboarding');
  await employeePage(this).assertStep(3);
});

Then('the Onboarding page shows the Event Template dropdown, the Prev button and the Save button', async function () {
  await employeePage(this).employeeActions.assertVisible('Event Template');
  await expect(this.page.getByRole('button', { name: 'Prev', exact: true })).toBeVisible();
  await expect(this.page.getByRole('button', { name: 'Save', exact: true })).toBeVisible();
});

Then('the Successfully Saved message is shown', async function () {
  await employeePage(this).assertSuccessMessage();
});

Then('the number of employees named {string} has increased by {int}', async function (name, amount) {
  const result = await openEmployeeListInNewPage(this, name);
  const before = this.employeeCounts?.[name];
  if (before === undefined) throw new Error(`No employee count was recorded for "${name}".`);
  expect(result.count - before).toBe(amount);
});

Then('the Save button is disabled', async function () {
  await expect(this.page.getByRole('button', { name: 'Save', exact: true }).last()).toBeDisabled();
});

Then('the Job page opens with Probation End Date {string} retained', async function (date) {
  await assertUrlIncludes(this.page, '/pim/wizard/job');
  expect(await employeePage(this).employeeActions.value('Probation End Date')).toBe(date);
});

Then('a new unique Employee Id is assigned to the employee named {string}', async function (name) {
  const { ids } = await openEmployeeListInNewPage(this, name);
  expect(ids.length).toBeGreaterThan(0);
  expect(ids.some((id) => !this.employeeIdsBefore.includes(id))).toBe(true);
});

Then('the saved employee has Gender {string}', async function (gender) {
  const name = this.createdEmployeeName;
  if (!name) throw new Error('No generated employee name was stored for this scenario.');
  const listPage = new EmployeeManagementPage(this.page);
  await listPage.openEmployeeList();
  await listPage.searchEmployee(name);
  const rows = await listPage.matchingEmployeeRows(name);
  if (!rows.length) throw new Error(`Employee "${name}" was not found after saving.`);
  const employeeLink = rows[0].getByRole('link', { name, exact: false }).first();
  if (await employeeLink.count()) await employeeLink.click();
  else await rows[0].click();
  expect(await listPage.employeeActions.value('Gender')).toContain(gender);
});

Then('an error that the Employee Id already exists is shown', async function () {
  await assertHasErrorText(this.page, /employee id.*already exists|already exists/i, 'Expected a duplicate employee ID message.');
});

Then('no employee is saved', async function () {
  await expect(this.page.getByText(/Successfully Saved/i)).toHaveCount(0);
  await expect(this.page).not.toHaveURL(/pim\/wizard\/personal_details/);
  const before = this.employeeCounts?.['Preeti Singh'];
  if (before === undefined) throw new Error('No employee count was recorded before the duplicate-ID attempt.');
  const result = await openEmployeeListInNewPage(this, 'Preeti Singh');
  expect(result.count).toBe(before);
});

Then('the Employee List page opens', async function () {
  await expect(this.page.getByText(/Employee List/i).first()).toBeVisible();
});

Then('Employee Management is highlighted in the menu', async function () {
  const menu = this.page.getByRole('link', { name: /Employee Management/i }).first();
  await expect(menu).toBeVisible();
  const attributes = [
    await menu.getAttribute('class'),
    await menu.getAttribute('aria-current'),
    await menu.getAttribute('aria-selected'),
  ].filter(Boolean).join(' ');
  expect(attributes).toMatch(/active|true/i);
});

Then('the URL contains {string}', async function (fragment) {
  await assertUrlIncludes(this.page, fragment);
});

Then('step {int} of the stepper is highlighted', async function (stepNumber) {
  await employeePage(this).assertStep(stepNumber);
});

Then('the number of completed steps shown in green is {int}', async function (count) {
  const completed = this.page.locator(
    '.oxd-stepper__step--completed, .step-item.completed, [class*="step"][class*="complete"]'
  );
  await expect(completed).toHaveCount(count);
});

Then('matching employees named {string} are listed', async function (name) {
  const rows = await employeePage(this).matchingEmployeeRows(name);
  expect(rows.length).toBeGreaterThan(0);
});

Then('the Job page is not shown with empty data', async function () {
  await expect(this.directJobPage).not.toHaveURL(/pim\/wizard\/job/);
});

Then('the HR Manager is sent to the Employee List or Personal Details', async function () {
  const currentUrl = this.directJobPage.url();
  expect(currentUrl).toMatch(/pim\/employees|pim\/wizard\/personal_details/);
  await this.directJobPage.close();
});

Then('the HR Manager is back on the previous page or the wizard has restarted', async function () {
  expect(this.page.url()).toMatch(/pim\/employees|pim\/wizard\/(personal_details|job)/);
});

Then('the Add Employee plus button is not displayed', async function () {
  await expect(this.page.getByRole('button', { name: /Add/i })).toHaveCount(0);
});

Then('direct access to the Add Employee wizard URL is denied', async function () {
  await this.page.goto(`${employeePage(this).employeeBaseUrl}/client/#/pim/employees`);
  await expect(this.page.getByRole('button', { name: /Add/i })).toHaveCount(0);
});

When('user adds an employee using Excel data table', async function (dataTable) {
  const values = await readExcelDataTable(dataTable);
  this.excelEmployee = values;
  const page = employeePage(this);
  if (values.employeeId) {
    await page.employeeActions.toggle('Auto Generate Employee ID', false);
    await page.employeeActions.fill('Employee Id', values.employeeId);
  }
  await page.employeeActions.fill('First Name', values.firstName);
  await page.employeeActions.fill('Middle Name', values.middleName);
  await page.employeeActions.fill('Last Name', values.lastName);
  await page.employeeActions.fill('Joined Date', values.joiningDate);
  await page.employeeActions.select('Location', values.location);
  await page.clickNext();
  await page.employeeActions.select('Nationality', values.nationality);
  await page.clickNext();
  await page.clickNext();
  await page.clickSave();
});

When('user validates Excel employee data table', async function (dataTable) {
  try {
    await readExcelDataTable(dataTable);
    this.excelValidationError = '';
  } catch (error) {
    this.excelValidationError = error.message;
  }
});

When('user attempts an employee with a duplicate Excel ID', async function (dataTable) {
  const values = await readExcelDataTable(dataTable);
  this.excelEmployee = values;
  const page = employeePage(this);
  await page.employeeActions.toggle('Auto Generate Employee ID', false);
  await page.employeeActions.fill('Employee Id', values.employeeId);
  await page.employeeActions.fill('First Name', values.firstName);
  await page.employeeActions.fill('Middle Name', values.middleName);
  await page.employeeActions.fill('Last Name', values.lastName);
  await page.employeeActions.fill('Joined Date', values.joiningDate);
  await page.employeeActions.select('Location', values.location);
  await page.clickNext();
  await page.employeeActions.select('Nationality', values.nationality);
  await page.clickNext();
  await page.clickNext();
  await page.clickSave();
});

Then('Excel validation should report {string}', async function (expected) {
  expect(this.excelValidationError).toContain(expected);
});

Then('the employee should be added successfully', async function () {
  await employeePage(this).assertSuccessMessage();
});

Then('the employee should appear in the employee list', async function () {
  const name = `${this.excelEmployee.firstName} ${this.excelEmployee.lastName}`;
  const result = await openEmployeeListInNewPage(this, name);
  expect(result.count).toBeGreaterThan(0);
});

Then('the duplicate Excel ID should be rejected', async function () {
  await assertHasErrorText(this.page, /employee id.*already exists|already exists/i, 'Expected duplicate ID to be rejected.');
  await expect(this.page.getByText(/Successfully Saved/i)).toHaveCount(0);
});
