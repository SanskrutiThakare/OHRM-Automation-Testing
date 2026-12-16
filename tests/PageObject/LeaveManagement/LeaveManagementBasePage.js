const BasePage = require('../../BaseClass/BasePage');
const LoginPage = require('../TrainingReportAnalytics/LoginPage');
const LeaveManagementAction = require('../../PageAction/LeaveManagement/LeaveManagementAction');

function escapeRegex(value) {
  return String(value).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

/**
 * Shared Base Page Object for OrangeHRM Leave Management and Attendance Sheets modules.
 */
class LeaveManagementBasePage extends BasePage {
  constructor(page) {
    super(page);
    this.leaveActions = new LeaveManagementAction(page);
  }

  async ensureLoggedIn() {
    const dashboardLink = this.page.getByRole('link', { name: /Employee Management|Leave|Dashboard/i }).first();
    const isLoggedIn = await dashboardLink.isVisible().catch(() => false);
    if (isLoggedIn) return;

    const loginPage = new LoginPage(this.page);
    await loginPage.loginWithConfiguredCredentials();
  }

  async openModuleRoute({ menuNames = [], subMenuNames = [], fallbackRoutes = [], readyPattern }) {
    await this.ensureLoggedIn();

    for (const menuName of menuNames) {
      const menuLink = this.page.getByRole('link', { name: new RegExp(escapeRegex(menuName), 'i') }).first();
      if (await menuLink.isVisible().catch(() => false)) {
        await menuLink.click();
        await this.leaveActions.waitForPreloaderToHide();
        break;
      }
    }

    for (const subName of subMenuNames) {
      const pattern = new RegExp(`^\\s*${escapeRegex(subName)}\\s*$`, 'i');
      const subItem = await this.leaveActions.firstVisible([
        this.page.getByRole('link', { name: pattern }),
        this.page.getByRole('menuitem', { name: pattern }),
        this.page.locator('nav a, .top-ribbon-menu a, .oxd-topbar-body-nav-tab, .oxd-topbar-body-nav-tab-link')
          .filter({ hasText: pattern }),
      ]);
      if (subItem) {
        await subItem.click();
        await this.leaveActions.waitForPreloaderToHide();
        return;
      }
    }

    for (const route of fallbackRoutes) {
      const targetUrl = route.startsWith('http') ? route : `${this.baseUrl}${route}`;
      await this.navigate(targetUrl);
      await this.leaveActions.waitForPreloaderToHide();
      const scope = await this.leaveActions.activeScope();
      if (!readyPattern) return;
      const ready = await scope.getByText(readyPattern).first().isVisible().catch(() => false);
      if (ready) return;
    }
  }
}

module.exports = LeaveManagementBasePage;
