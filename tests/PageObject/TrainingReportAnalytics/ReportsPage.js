const { expect } = require('@playwright/test');
const BasePage = require('../../BaseClass/BasePage');

class ReportsPage extends BasePage {
  constructor(page) {
    super(page);
  }

  #searchInput() {
    return this.page.getByRole('textbox', { name: 'Search', exact: true }).last();
  }

  #reportCards() {
    return this.page.locator('a.reports-accordion-content-row-title:visible');
  }

  #searchSuggestions() {
    return this.page.getByRole('option');
  }

  async open() {
    await this.openReportsCatalogue();
    await this.#searchInput().waitFor({ state: 'visible' });
    await this.page.getByText('All Reports', { exact: true })
      .waitFor({ state: 'visible', timeout: 30000 });
    await expect.poll(() => this.getReportCount(), {
      message: 'Expected the report catalogue cards to finish loading',
      timeout: 30000,
    }).toBeGreaterThan(0);
  }

  async searchReportByKeyword(keyword) {
    const search = this.#searchInput();
    await search.fill(keyword);
    await this.page.getByText('Searching...', { exact: true })
      .waitFor({ state: 'hidden', timeout: 20000 });
  }

  async filterRecords(keyword) {
    await this.searchReportByKeyword(keyword);
  }

  async clearSearch() {
    await this.#searchInput().clear();
  }

  async save() {
    throw new Error('ReportsCatalogue is read-only and does not support save()');
  }

  async getValidationMessage() {
    return '';
  }

  async getReportCount() {
    return this.#reportCards().count();
  }

  async getVisibleReportNames() {
    return (await this.page.locator('a.reports-accordion-content-row-title:visible p.reports-content-row-text').allTextContents())
      .map((text) => text.trim())
      .filter(Boolean);
  }

  async assertCatalogueReady() {
    await expect(this.#searchInput()).toBeVisible();
    await expect(this.#searchInput()).toBeEnabled();
    for (const category of ['Training', 'On/Offboarding', 'Attendance']) {
      await expect(this.page.getByText(category, { exact: true }).first()).toBeVisible();
    }
    expect(await this.getReportCount()).toBeGreaterThan(0);
  }

  async assertNoSearchResults(keyword) {
    // Verify both the empty-state message and the absence of matching report cards.
    await expect(this.page.getByRole('option', { name: 'No results found', exact: true }))
      .toBeVisible({ timeout: 20000 });
    const names = await this.getVisibleReportNames();
    const matchingCards = keyword
      ? names.filter((name) => name.toLowerCase().includes(keyword.toLowerCase()))
      : [];
    expect(matchingCards, 'Expected no report cards to match the search term').toHaveLength(0);
  }

  async selectReportTab(tabName) {
    let tab = this.page.getByRole('tab', { name: tabName, exact: true });
    if (!(await tab.count())) tab = this.page.getByRole('button', { name: tabName, exact: true });
    if (!(await tab.count())) tab = this.page.getByRole('link', { name: tabName, exact: true });
    // The report UI may render tabs as links or plain text, so keep fallbacks for both layouts.
    const reportFilter = this.page.getByText(tabName, { exact: true }).last().locator('..');
    const useReportFilter = !(await tab.count());
    if (useReportFilter && !(await reportFilter.count())) {
      throw new Error(`Reports page does not expose a selectable "${tabName}" tab.`);
    }
    const target = useReportFilter ? reportFilter : tab.first();
    await target.click();
    const activeState = async () => {
      const selected = await target.getAttribute('aria-selected');
      const current = await target.getAttribute('aria-current');
      const className = await target.getAttribute('class');
      return selected === 'true' || current === 'page' || /active|selected/i.test(className || '');
    };
    await expect.poll(activeState, { message: `Expected "${tabName}" to be active` }).toBe(true);
  }

  async assertResultsMatch(expectedName) {
    const matches = async () => {
      const suggestions = (await this.#searchSuggestions().allTextContents())
        .map((text) => text.trim())
        .filter((text) => text && text !== 'Searching...' && text !== 'No results found');
      if (suggestions.length) return suggestions.filter((text) => text.toLowerCase().includes(expectedName.toLowerCase()));
      return (await this.getVisibleReportNames())
        .filter((text) => text.toLowerCase().includes(expectedName.toLowerCase()));
    };
    await expect.poll(matches, {
      message: `Expected report "${expectedName}" to appear in search results`,
    }).not.toHaveLength(0);
  }

  async openReport(reportName) {
    const reportLink = this.page.getByRole('link', {
      name: new RegExp(`^${reportName.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}`),
    });
    const categoryText = await reportLink.locator('xpath=../../..').innerText();
    this.lastOpenedCategory = categoryText.split('\n')[0].trim();
    await reportLink.click();
    await this.page.waitForLoadState('domcontentloaded');
  }

  async assertReportView(category, expectedView) {
    expect(this.lastOpenedCategory).toBe(category);
    await expect(this.page.getByText(expectedView, { exact: true }).first())
      .toBeVisible({ timeout: 30000 });
  }

  async assertSearchReset(expectedCount) {
    await expect.poll(() => this.getReportCount()).toBe(expectedCount);
  }
}

module.exports = ReportsPage;
