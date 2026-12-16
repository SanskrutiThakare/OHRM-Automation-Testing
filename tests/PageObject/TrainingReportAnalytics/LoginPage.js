const BasePage = require('../../BaseClass/BasePage');

class LoginPage extends BasePage {
  constructor(page) {
    super(page);
    this.username = page.getByRole('textbox', { name: 'Username', exact: true });
    this.password = page.getByRole('textbox', { name: 'Password', exact: true });
    this.loginButton = page.getByRole('button', { name: 'Login', exact: true });
  }

  async open() {
    await this.navigate(process.env.ORANGEHRM_BASE_URL || 'https://apurvabirajdar-trials821.orangehrmlive.com/auth/login');
  }

  async login(username, password) {
    await this.username.fill(username);
    await this.password.fill(password);
    const loginResponsePromise = this.page.waitForResponse((response) =>
      new URL(response.url()).pathname === '/auth/validateCredentials' &&
      response.request().method() === 'POST'
    );
    await this.loginButton.click();
    const loginResponse = await loginResponsePromise;
    if (!loginResponse.ok()) {
      throw new Error(`OrangeHRM login failed with HTTP ${loginResponse.status()}.`);
    }

    const responseHtml = await loginResponse.text();
    const dashboardLink = this.page.getByRole('link', { name: 'Employee Management' }).first();

    // Some OrangeHRM responses return the dashboard redirect without loading the dashboard itself.
    if (responseHtml.includes('/client/#/dashboard') && !(await dashboardLink.isVisible())) {
      try {
        await dashboardLink.waitFor({ state: 'visible', timeout: 25000 });
      } catch {
        await this.page.goto(`${this.baseUrl}/client/#/dashboard`, {
          waitUntil: 'commit',
          timeout: 30000,
        });
      }
    }

    await dashboardLink.waitFor({ state: 'visible', timeout: 30000 });
  }

  async loginWithConfiguredCredentials() {
    const { ORANGEHRM_USERNAME, ORANGEHRM_PASSWORD } = process.env;
    if (!ORANGEHRM_USERNAME || !ORANGEHRM_PASSWORD) {
      throw new Error(
        'Configure ORANGEHRM_USERNAME and ORANGEHRM_PASSWORD in .env or in environment variables.'
      );
    }

    await this.open();
    await this.login(ORANGEHRM_USERNAME, ORANGEHRM_PASSWORD);
  }
}

module.exports = LoginPage;
