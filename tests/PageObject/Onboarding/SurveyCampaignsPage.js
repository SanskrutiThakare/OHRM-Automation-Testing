const { expect } = require('@playwright/test');
const OnboardingBasePage = require('./OnboardingBasePage');

function escapeRegex(value) {
  return String(value).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

/**
 * Page Object for OrangeHRM Surveys - Survey Campaigns List and Sorting.
 */
class SurveyCampaignsPage extends OnboardingBasePage {
  async open(credentials = null, baseUrl = null) {
    await this.ensureLoggedIn(credentials, baseUrl);
    await this.openModulePage({
      menuNames: ['Surveys', 'Onboarding'],
      tabNames: ['Survey Campaigns', 'Campaigns'],
      fallbackRoutes: ['/client/#/app/1/3/list', '/client/#/surveys/campaigns'],
    });
    await expect(this.page.locator('body')).toBeVisible({ timeout: 20000 });
  }

  campaignRows() {
    return this.page.locator(
      'table tbody tr, .oxd-table-body .oxd-table-row, .survey-campaign-row, [data-testid="campaign-row"]'
    );
  }

  campaignRow(name) {
    return this.campaignRows().filter({ hasText: new RegExp(escapeRegex(name), 'i') }).first();
  }

  async getCampaignNames() {
    const rows = this.campaignRows();
    const count = await rows.count();
    const names = [];
    for (let index = 0; index < count; index += 1) {
      const row = rows.nth(index);
      if (!(await row.isVisible().catch(() => false))) continue;
      const cell = row.locator('td:nth-child(2), td:nth-child(1), .oxd-table-cell:nth-child(2)').first();
      const text = (await cell.innerText().catch(() => row.innerText())).trim();
      if (text) names.push(text.split('\n')[0].trim());
    }
    return names;
  }

  async getColumnValues(columnName) {
    const headers = await this.page.locator('thead th, [role="columnheader"], .oxd-table-header-cell').allInnerTexts();
    const colIndex = headers.findIndex((h) => h.toLowerCase().includes(columnName.toLowerCase()));
    const rows = this.campaignRows();
    const count = await rows.count();
    const values = [];

    for (let index = 0; index < count; index += 1) {
      const row = rows.nth(index);
      if (!(await row.isVisible().catch(() => false))) continue;
      const cell = colIndex >= 0
        ? row.locator('td, [role="cell"], .oxd-table-cell').nth(colIndex)
        : row.locator('td').first();
      values.push((await cell.innerText()).trim());
    }
    return values;
  }

  async assertCampaignScheduleAndStatus({ Campaign, 'Due Date': dueDate, Anonymity, Status, Locations }) {
    const row = this.campaignRow(Campaign);
    await expect(row).toBeVisible({ timeout: 15000 });
    const text = (await row.innerText()).replace(/\s+/g, ' ').trim();
    if (dueDate) expect(text).toContain(dueDate);
    if (Anonymity) expect(text.toLowerCase()).toContain(Anonymity.toLowerCase());
    if (Status) expect(text.toLowerCase()).toContain(Status.toLowerCase());
    if (Locations) expect(text.toLowerCase()).toContain(Locations.toLowerCase());
  }

  async openCampaignDetails(campaignName) {
    const row = this.campaignRow(campaignName);
    await expect(row).toBeVisible({ timeout: 15000 });
    const viewTrigger = await this.onboardingActions.firstVisible([
      row.getByRole('button', { name: /View|Edit|Details/i }),
      row.getByRole('link', { name: new RegExp(escapeRegex(campaignName), 'i') }),
      row,
    ]);
    await viewTrigger.click();
    await this.onboardingActions.waitForPreloaderToHide();
  }

  async assertCampaignDescriptionAndTemplate({ Campaign, Description, Template }) {
    await this.openCampaignDetails(Campaign);
    const bodyText = (await this.page.locator('body').innerText()).replace(/\s+/g, ' ');
    if (Description) expect(bodyText).toContain(Description);
    if (Template) expect(bodyText).toContain(Template);
    await this.page.goBack().catch(() => {});
    await this.onboardingActions.waitForPreloaderToHide();
  }

  async sortByColumn(columnName, order) {
    const header = this.page.locator('thead th, [role="columnheader"], .oxd-table-header-cell')
      .filter({ hasText: new RegExp(escapeRegex(columnName), 'i') })
      .first();
    await expect(header).toBeVisible({ timeout: 15000 });

    const sortIcon = header.locator('i, svg, .oxd-table-header-sort-icon, button').first();
    if (await sortIcon.isVisible().catch(() => false)) {
      await sortIcon.click();
    } else {
      await header.click();
    }

    const orderPattern = new RegExp(`^\\s*${escapeRegex(order)}\\s*$`, 'i');
    const menuOption = await this.onboardingActions.firstVisible([
      this.page.getByRole('menuitem', { name: orderPattern }),
      this.page.locator('.oxd-table-header-sort-dropdown li, .dropdown-content li, [role="menu"] li').filter({ hasText: orderPattern }),
    ]);

    if (menuOption) {
      await menuOption.click();
    } else if (/desc/i.test(order)) {
      // Toggle once more if clicking header directly alternates Asc -> Desc.
      await header.click();
    }

    await this.onboardingActions.waitForPreloaderToHide();
  }

  assertSortedValues(values, order) {
    const normalized = values.map((v) => v.toLowerCase());
    const sorted = [...normalized].sort((a, b) => a.localeCompare(b));
    if (/desc/i.test(order)) sorted.reverse();
    expect(normalized).toEqual(sorted);
  }

  async selectCampaignAndCancelDelete({ Campaign, FallbackCampaign, CancelButton }) {
    let targetName = Campaign;
    if (!(await this.campaignRow(Campaign).isVisible().catch(() => false)) && FallbackCampaign) {
      targetName = FallbackCampaign;
    }

    const row = this.campaignRow(targetName);
    await expect(row).toBeVisible({ timeout: 15000 });

    const checkbox = row.locator('input[type="checkbox"], .oxd-checkbox-input, label').first();
    await checkbox.click();

    await this.onboardingActions.clickButton('Delete Selected');

    const dialog = this.page.locator('[role="dialog"], .modal, .oxd-dialog-container-default').first();
    await expect(dialog).toBeVisible({ timeout: 10000 });
    const confirmationMessage = (await dialog.innerText()).trim();

    await this.onboardingActions.clickButton(CancelButton || 'No, Cancel', dialog);
    await expect(dialog).toBeHidden({ timeout: 10000 });

    return { targetName, confirmationMessage };
  }

  async assertCampaignPresent(campaignName) {
    await expect(this.campaignRow(campaignName)).toBeVisible({ timeout: 15000 });
  }

  async assertRedirectedToLoginWithoutData() {
    await expect(this.page).toHaveURL(/\/auth\/login/i, { timeout: 15000 });
    await expect(this.campaignRows()).toHaveCount(0);
  }
}

module.exports = SurveyCampaignsPage;
