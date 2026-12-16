const { expect } = require('@playwright/test');
const BasePage = require('../../BaseClass/BasePage');
const LoginPage = require('../TrainingReportAnalytics/LoginPage');
const OnboardingAction = require('../../PageAction/Onboarding/OnboardingAction');

function escapeRegex(value) {
  return String(value).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

/**
 * Shared Base Page Object for OrangeHRM Onboarding and Surveys modules.
 */
class OnboardingBasePage extends BasePage {
  constructor(page) {
    super(page);
    this.onboardingActions = new OnboardingAction(page);
  }

  /**
   * Signs into OrangeHRM using configured env credentials or test-data fallback credentials.
   */
  async loginAsAdmin(credentials = null, baseUrlOverride = null) {
    const loginPage = new LoginPage(this.page);
    if (baseUrlOverride && !process.env.ORANGEHRM_BASE_URL) {
      process.env.ORANGEHRM_BASE_URL = baseUrlOverride;
    }

    if (process.env.ORANGEHRM_USERNAME && process.env.ORANGEHRM_PASSWORD) {
      await loginPage.loginWithConfiguredCredentials();
      return;
    }

    if (credentials?.username && credentials?.password) {
      await loginPage.open();
      await loginPage.login(credentials.username, credentials.password);
      return;
    }

    await loginPage.loginWithConfiguredCredentials();
  }

  /**
   * Ensures the user is logged in before navigating to a module page.
   */
  async ensureLoggedIn(credentials = null, baseUrlOverride = null) {
    const dashboardLink = this.page.getByRole('link', { name: 'Employee Management' }).first();
    const isDashboardVisible = await dashboardLink.isVisible().catch(() => false);
    if (!isDashboardVisible && (this.page.url() === 'about:blank' || this.page.url().includes('/auth/login'))) {
      await this.loginAsAdmin(credentials, baseUrlOverride);
    }
  }

  /**
   * Navigates through a sidebar module and optional sub-tab, falling back to direct hash routes.
   */
  async openModulePage({ menuNames, tabNames = [], fallbackRoutes = [] }) {
    for (const menuName of menuNames) {
      const link = this.page.getByRole('link', { name: new RegExp(escapeRegex(menuName), 'i') }).first();
      if (await link.isVisible().catch(() => false)) {
        await link.click();
        await this.onboardingActions.waitForPreloaderToHide();
        break;
      }
    }

    for (const tabName of tabNames) {
      const pattern = new RegExp(`^\\s*${escapeRegex(tabName)}\\s*$`, 'i');
      const tab = await this.onboardingActions.firstVisible([
        this.page.getByRole('tab', { name: pattern }),
        this.page.getByRole('link', { name: pattern }),
        this.page.locator('nav a, .top-ribbon-menu a, .oxd-topbar-body-nav-tab').filter({ hasText: pattern }),
      ]);
      if (tab) {
        await tab.click();
        await this.onboardingActions.waitForPreloaderToHide();
        return;
      }
    }

    for (const route of fallbackRoutes) {
      const targetUrl = route.startsWith('http') ? route : `${this.baseUrl}${route}`;
      await this.navigate(targetUrl);
      await this.onboardingActions.waitForPreloaderToHide();
      const bodyVisible = await this.page.locator('body').isVisible().catch(() => false);
      if (bodyVisible) return;
    }
  }

  searchBox() {
    return this.page.locator(
      'input[placeholder*="Search" i], input[type="search"], .oxd-input[placeholder*="Search" i], #searchInput'
    ).first();
  }

  searchButton() {
    return this.page.locator(
      'button[aria-label*="Search" i], button:has(.oxd-icon.bi-search), button:has(i.material-icons:has-text("search")), button:has-text("Search"), .search-icon, [data-tooltip="Search"]'
    ).first();
  }

  async clickSearchBox() {
    const box = this.searchBox();
    await expect(box).toBeVisible({ timeout: 15000 });
    await box.click();
  }

  async typeInSearchBox(text) {
    const box = this.searchBox();
    await expect(box).toBeVisible({ timeout: 15000 });
    await box.fill(String(text));
  }

  async clickSearchIcon() {
    const icon = this.searchButton();
    if (await icon.isVisible().catch(() => false)) {
      await icon.click();
    } else {
      await this.searchBox().press('Enter');
    }
    await this.onboardingActions.waitForPreloaderToHide();
  }

  async clearSearchBox() {
    const box = this.searchBox();
    await expect(box).toBeVisible({ timeout: 15000 });
    await box.fill('');
    const icon = this.searchButton();
    if (await icon.isVisible().catch(() => false)) {
      await icon.click();
    } else {
      await box.press('Enter');
    }
    await this.onboardingActions.waitForPreloaderToHide();
  }

  async assertNoErrorPage() {
    const errorPage = this.page.locator('.oxd-toast--error, .error-page, [role="alert"].error, .alert-danger');
    expect(await errorPage.count()).toBe(0);
    await expect(this.page.getByText(/404|500|Internal Server Error|Page Not Found/i).first()).toHaveCount(0);
  }

  async logout() {
    const userDropdown = await this.onboardingActions.firstVisible([
      this.page.locator('.oxd-userdropdown-tab, #user-dropdown, .user-profile-dropdown'),
      this.page.getByRole('button', { name: /Admin|Profile|Account|Logout/i }),
    ]);

    if (userDropdown) {
      await userDropdown.click();
    }

    const logoutControl = await this.onboardingActions.firstVisible([
      this.page.getByRole('menuitem', { name: /Logout|Log Out/i }),
      this.page.getByRole('link', { name: /Logout|Log Out/i }),
      this.page.getByText(/^\s*Logout\s*$/i),
    ]);

    if (logoutControl) {
      await logoutControl.click();
    } else {
      await this.navigate(`${this.baseUrl}/auth/logout`);
    }

    await this.page.waitForURL(/\/auth\/login/i, { timeout: 20000 }).catch(async () => {
      await this.navigate(`${this.baseUrl}/auth/login`);
    });
  }
}

module.exports = OnboardingBasePage;
