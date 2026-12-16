const { expect } = require('@playwright/test');

class PageAction {
  constructor(page, scope = page) {
    this.page = page;
    this.scope = scope;
  }

  async go(url) {
    await this.page.goto(url, { waitUntil: 'domcontentloaded' });
  }

  async visible(locator, timeout = 10000) {
    await expect(locator).toBeVisible({ timeout });
  }

  async fill(locator, value) {
    await this.visible(locator);
    await locator.fill(String(value));
  }

  async clickText(text) {
    const escapedText = text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const locators = this.scope.getByText(new RegExp(`^${escapedText}$`, 'i'));
    for (let index = await locators.count() - 1; index >= 0; index -= 1) {
      const locator = locators.nth(index);
      if (await locator.isVisible()) {
        await locator.click();
        return;
      }
    }
    throw new Error(`No visible "${text}" control was found.`);
  }
}

module.exports = PageAction;
