const { Given, When, Then } = require('@cucumber/cucumber');
const LoginPage = require('../../../tests/PageObject/TrainingReportAnalytics/LoginPage');
const DashboardPage = require('../../../tests/PageObject/TrainingReportAnalytics/DashboardPage');

Given('I open the OrangeHRM login page', async function () {
  this.loginPage = new LoginPage(this.page);
  await this.loginPage.open();
});

Given('I am logged in with the configured OrangeHRM account', async function () {
  this.loginPage = new LoginPage(this.page);
  await this.loginPage.loginWithConfiguredCredentials();
});

When('I login with username {string} and password {string}', async function (username, password) {
  await this.loginPage.login(username, password);
});

Then('I should see the Dashboard page', async function () {
  const dashboardPage = new DashboardPage(this.page);
  await dashboardPage.assertDashboardVisible();
});
