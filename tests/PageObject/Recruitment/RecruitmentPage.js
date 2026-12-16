const { expect } = require('@playwright/test');
const BasePage = require('../../BaseClass/BasePage');
const LoginPage = require('../TrainingReportAnalytics/LoginPage');
const RecruitmentAction = require('../../PageAction/Recruitment/RecruitmentAction');

function escapeRegex(value) {
  return String(value).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

/**
 * Base Page Object for the OrangeHRM Recruitment module.
 */
class RecruitmentPage extends BasePage {
  constructor(page) {
    super(page);
    this.recruitmentActions = new RecruitmentAction(page);
  }

  /**
   * Signs into OrangeHRM using configured credentials.
   */
  async loginAsAdmin() {
    const loginPage = new LoginPage(this.page);
    await loginPage.loginWithConfiguredCredentials();
  }

  /**
   * Navigates to the Recruitment module from the sidebar or route.
   */
  async openRecruitment() {
    const navLink = this.page.getByRole('link', { name: /Recruitment/i }).first();
    if (await navLink.isVisible().catch(() => false)) {
      await navLink.click();
    } else {
      await this.navigate(`${this.baseUrl}/client/#/recruitment/viewCandidates`);
    }
    await this.recruitmentActions.waitForPreloaderToHide();
    await this.page.locator('body').waitFor({ state: 'visible', timeout: 30000 });
  }

  /**
   * Switches between Recruitment tabs (Candidates / Vacancies).
   */
  async openTab(tabName) {
    const pattern = new RegExp(`^\\s*${escapeRegex(tabName)}\\s*$`, 'i');
    const tab = await this.recruitmentActions.firstVisible([
      this.page.getByRole('tab', { name: pattern }),
      this.page.getByRole('link', { name: pattern }),
      this.page.locator('nav a, .top-ribbon-menu a, .oxd-topbar-body-nav-tab').filter({ hasText: pattern }),
    ]);

    if (tab) {
      await tab.click();
      await this.recruitmentActions.waitForPreloaderToHide();
      return;
    }

    const route = /vacanc/i.test(tabName) ? 'viewJobVacancy' : 'viewCandidates';
    await this.navigate(`${this.baseUrl}/client/#/recruitment/${route}`);
    await this.recruitmentActions.waitForPreloaderToHide();
  }

  searchBox() {
    return this.page.locator(
      'input[placeholder*="Search" i], input[type="search"], .oxd-input[placeholder*="Search" i], #searchInput'
    ).first();
  }

  searchButton() {
    return this.page.locator(
      'button[aria-label*="Search" i], button:has(.oxd-icon.bi-search), button:has-text("Search"), .search-icon, [data-tooltip="Search"]'
    ).first();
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
    await this.recruitmentActions.waitForPreloaderToHide();
  }

  async clearSearchBox() {
    const box = this.searchBox();
    await expect(box).toBeVisible({ timeout: 15000 });
    await box.fill('');
  }

  async clickSortIcon(columnName) {
    const header = this.page.locator('th, [role="columnheader"], .oxd-table-header-cell')
      .filter({ hasText: new RegExp(escapeRegex(columnName), 'i') })
      .first();
    await expect(header).toBeVisible({ timeout: 15000 });
    const sortIcon = header.locator('i, svg, .oxd-table-header-sort-icon, button').first();
    if (await sortIcon.isVisible().catch(() => false)) {
      await sortIcon.click();
    } else {
      await header.click();
    }
  }

  async selectSortOrder(order) {
    const pattern = new RegExp(`^\\s*${escapeRegex(order)}\\s*$`, 'i');
    const option = await this.recruitmentActions.firstVisible([
      this.page.getByRole('menuitem', { name: pattern }),
      this.page.locator('.oxd-table-header-sort-dropdown li, .dropdown-content li, [role="menu"] li').filter({ hasText: pattern }),
      this.page.getByText(pattern),
    ]);
    if (!option) throw new Error(`Sort option "${order}" was not found.`);
    await option.click();
    await this.recruitmentActions.waitForPreloaderToHide();
  }

  assertSortedOrder(values, order) {
    const normalized = values.map((v) => v.trim().toLowerCase()).filter(Boolean);
    const expected = [...normalized].sort((a, b) =>
      /desc/i.test(order) ? b.localeCompare(a) : a.localeCompare(b)
    );
    expect(normalized).toEqual(expected);
  }
}

module.exports = RecruitmentPage;
