const PageAction = require('../PageAction/TrainingReportAnalytics/PageAction');

const DEFAULT_BASE_URL = 'https://apurvabirajdar-trials821.orangehrmlive.com/auth/login';

class BasePage {
  constructor(page, options = {}) {
    this.page = page;
    this.scope = options.trainingFrame
      ? page.frameLocator('iframe#noncoreIframe')
      : page;
    this.action = new PageAction(page, this.scope);
  }

  async navigate(url) {
    await this.action.go(url);
  }

  get baseUrl() {
    return new URL(process.env.ORANGEHRM_BASE_URL || DEFAULT_BASE_URL).origin;
  }

  async openTrainingRoute(route) {
    // OrangeHRM loads training pages inside a frame and client-side route.
    await this.navigate(`${this.baseUrl}/client/#/noncore/training/${route}`);
    await this.scope.locator('body').waitFor({ state: 'visible', timeout: 30000 });
    await this.waitForTrainingReady();
  }

  async waitForTrainingReady() {
    await this.scope.locator('#preloader').waitFor({ state: 'hidden', timeout: 30000 });
  }

  async openReportsCatalogue() {
    await this.navigate(`${this.baseUrl}/client/#/reports_and_analytics/catalogue`);
    await this.page.getByText('Reports', { exact: true }).first()
      .waitFor({ state: 'visible', timeout: 30000 });
  }

  async waitForVisible(locator, timeout = 10000) {
    await this.action.visible(locator, timeout);
  }

  async clickSaveButton() {
    await this.action.clickText('Save');
  }

  async getValidationMessages(scope = this.scope) {
    // Read validation text from both alert elements and native invalid form fields.
    const messages = scope.locator(
      '[role="alert"], .validation-error, .error, .help-block, .oxd-input-field-error-message'
    );
    const text = (await messages.allTextContents()).map((message) => message.trim()).filter(Boolean);
    const invalidFields = scope.locator(
      'input[aria-invalid="true"], select[aria-invalid="true"], input:invalid, select:invalid'
    );
    if (await invalidFields.count()) text.push('Form contains invalid fields');
    return [...new Set(text)];
  }

  async getPageText(scope = this.scope) {
    return scope.locator('body').innerText();
  }

  async filterRecords(keyword) {
    throw new Error(`${this.constructor.name} must implement filterRecords(keyword)`);
  }

  async save() {
    throw new Error(`${this.constructor.name} must implement save()`);
  }

  async getValidationMessage() {
    throw new Error(`${this.constructor.name} must implement getValidationMessage()`);
  }
}

module.exports = BasePage;
