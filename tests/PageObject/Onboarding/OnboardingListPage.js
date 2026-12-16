const { expect } = require('@playwright/test');
const OnboardingBasePage = require('./OnboardingBasePage');

function escapeRegex(value) {
  return String(value).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

/**
 * Page Object for OrangeHRM Onboarding Preboarding New Hires List.
 */
class OnboardingListPage extends OnboardingBasePage {
  async open(credentials = null, baseUrl = null) {
    await this.ensureLoggedIn(credentials, baseUrl);
    await this.openModulePage({
      menuNames: ['Onboarding'],
      tabNames: ['Preboarding', 'Preboarding New Hires', 'New Hires'],
      fallbackRoutes: ['/client/#/onboarding/preboarding', '/client/#/onboarding/list'],
    });
    await expect(this.page.locator('body')).toBeVisible({ timeout: 20000 });
  }

  hireRows() {
    return this.page.locator(
      'table tbody tr, .oxd-table-body .oxd-table-row, .preboarding-card, .onboarding-row, [data-testid="new-hire-row"]'
    );
  }

  hireRow(name) {
    return this.hireRows().filter({ hasText: new RegExp(escapeRegex(name), 'i') }).first();
  }

  async getHireTexts() {
    const rows = this.hireRows();
    const count = await rows.count();
    const texts = [];
    for (let index = 0; index < count; index += 1) {
      const row = rows.nth(index);
      if (!(await row.isVisible().catch(() => false))) continue;
      const text = (await row.innerText()).replace(/\s+/g, ' ').trim();
      if (text) texts.push(text);
    }
    return texts;
  }

  async getDisplayedCount() {
    const countBadge = this.page.locator(
      '.oxd-text--span:has-text("Record"), .records-found, .total-count, .badge'
    ).filter({ hasText: /\d+/ }).first();

    if (await countBadge.isVisible().catch(() => false)) {
      const match = (await countBadge.innerText()).match(/\d+/);
      if (match) return Number(match[0]);
    }
    return (await this.getHireTexts()).length;
  }

  async captureFullListCount() {
    this.initialFullCount = await this.getDisplayedCount();
    return this.initialFullCount;
  }

  async assertRecordsMatch(searchText, { checkUpdatedCount = false } = {}) {
    const texts = await this.getHireTexts();
    expect(texts.length).toBeGreaterThan(0);

    const needle = String(searchText).toLowerCase();
    for (const rowText of texts) {
      expect(rowText.toLowerCase()).toContain(needle);
    }

    if (checkUpdatedCount && typeof this.initialFullCount === 'number') {
      const currentCount = await this.getDisplayedCount();
      expect(currentCount).toBeGreaterThan(0);
      expect(currentCount).toBeLessThanOrEqual(this.initialFullCount);
    }
  }

  async assertFullListRestored() {
    const currentCount = await this.getDisplayedCount();
    if (typeof this.initialFullCount === 'number') {
      expect(currentCount).toBe(this.initialFullCount);
    } else {
      expect(currentCount).toBeGreaterThan(0);
    }
  }

  async assertHireDetails(name, email, contactNumber, joinedDate) {
    const row = this.hireRow(name);
    await expect(row).toBeVisible({ timeout: 15000 });
    const text = (await row.innerText()).replace(/\s+/g, ' ').trim();
    expect(text).toContain(email);
    expect(text).toContain(contactNumber);
    expect(text).toContain(joinedDate);
  }

  async assertNoResults() {
    const noRecords = this.page.getByText(/No Records Found|No results found|No matching records/i).first();
    await expect(noRecords).toBeVisible({ timeout: 15000 });
  }

  async assertHireNotInList(name) {
    const texts = await this.getHireTexts();
    const needle = String(name).toLowerCase();
    const matches = texts.filter((text) => text.toLowerCase().includes(needle));
    expect(matches).toHaveLength(0);
  }

  async getListProgressPercentage(name) {
    const row = this.hireRow(name);
    await expect(row).toBeVisible({ timeout: 15000 });
    const rowText = await row.innerText();
    const match = rowText.match(/\b\d+%/);
    return match ? match[0] : '';
  }

  async openHireProgress(name) {
    const row = this.hireRow(name);
    await expect(row).toBeVisible({ timeout: 15000 });
    const clickable = await this.onboardingActions.firstVisible([
      row.getByRole('link', { name: new RegExp(escapeRegex(name), 'i') }),
      row.locator('a, button').first(),
    ]);
    if (clickable) {
      await clickable.click();
    } else {
      await row.click();
    }
    await this.onboardingActions.waitForPreloaderToHide();
  }
}

module.exports = OnboardingListPage;
