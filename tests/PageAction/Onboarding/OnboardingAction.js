const { expect } = require('@playwright/test');

function escapeRegex(value) {
  return String(value).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

/**
 * Shared Playwright UI interaction helpers for OrangeHRM Onboarding and Surveys pages.
 */
class OnboardingAction {
  constructor(page, scope = page) {
    this.page = page;
    this.scope = scope;
  }

  async firstVisible(locators) {
    for (const locator of locators) {
      const count = await locator.count().catch(() => 0);
      for (let index = 0; index < count; index += 1) {
        const candidate = locator.nth(index);
        if (await candidate.isVisible().catch(() => false)) return candidate;
      }
    }
    return null;
  }

  async waitForPreloaderToHide(timeout = 20000) {
    const preloader = this.page.locator('#preloader, .oxd-loading-spinner, .loading-spinner').first();
    await preloader.waitFor({ state: 'hidden', timeout }).catch(() => {});
  }

  async fieldGroup(label, container = this.scope) {
    const pattern = new RegExp(`^\\s*${escapeRegex(label)}\\s*\\*?\\s*$`, 'i');
    const exactLabel = container.locator('label, .oxd-label, .form-label').filter({ hasText: pattern });
    const count = await exactLabel.count().catch(() => 0);
    for (let index = 0; index < count; index += 1) {
      const group = exactLabel.nth(index).locator(
        'xpath=ancestor::*[contains(concat(" ", normalize-space(@class), " "), " oxd-input-group ") or contains(concat(" ", normalize-space(@class), " "), " input-field ") or contains(concat(" ", normalize-space(@class), " "), " form-group ")][1]'
      );
      if (await group.count() && await group.isVisible().catch(() => false)) return group;
    }

    const fallback = container.locator('.oxd-input-group, .input-field, .form-group')
      .filter({ hasText: new RegExp(`\\b${escapeRegex(label)}\\b`, 'i') })
      .first();
    if (await fallback.count() && await fallback.isVisible().catch(() => false)) return fallback;
    return null;
  }

  async field(label, kind = 'input', container = this.scope) {
    const escapedLabel = escapeRegex(label);
    const candidates = [
      container.getByLabel(new RegExp(`^${escapedLabel}\\s*\\*?$`, 'i')),
      container.getByPlaceholder(new RegExp(escapedLabel, 'i')),
    ];

    const group = await this.fieldGroup(label, container);
    if (group) {
      const selectors = kind === 'select'
        ? ['select', '.oxd-select-text', '[role="combobox"]', 'input.select-dropdown', 'input']
        : ['input:not([type="checkbox"]):not([type="radio"]):not([type="hidden"])', 'textarea', '[role="textbox"]'];
      for (const selector of selectors) candidates.push(group.locator(selector));
    }

    const found = await this.firstVisible(candidates);
    if (found) return found;
    throw new Error(`Could not find a visible ${kind} control for "${label}".`);
  }

  async fillField(label, value, container = this.scope) {
    const control = await this.field(label, 'input', container);
    await expect(control).toBeVisible({ timeout: 10000 });
    await control.fill(String(value));
    return control;
  }

  async clickButton(name, container = this.scope) {
    const pattern = new RegExp(`^\\s*${escapeRegex(name)}\\s*$`, 'i');
    const candidates = [
      container.getByRole('button', { name: pattern }),
      container.locator('button, a.btn, input[type="button"], input[type="submit"]').filter({ hasText: pattern }),
    ];
    const button = await this.firstVisible(candidates);
    if (!button) throw new Error(`Button "${name}" was not found or not visible.`);
    await button.click();
    return button;
  }

  async selectOption(label, value, container = this.scope) {
    const control = await this.field(label, 'select', container);
    const tagName = await control.evaluate((el) => el.tagName.toLowerCase());

    if (tagName === 'select') {
      await control.selectOption({ label: value });
      return;
    }

    await control.click();
    const optionPattern = new RegExp(`^\\s*${escapeRegex(value)}\\s*$`, 'i');
    const option = await this.firstVisible([
      this.page.locator('.oxd-select-dropdown [role="option"], .dropdown-content li, [role="listbox"] [role="option"]')
        .filter({ hasText: optionPattern }),
      this.page.getByRole('option', { name: optionPattern }),
      this.page.getByText(optionPattern),
    ]);

    if (!option) throw new Error(`Option "${value}" for "${label}" was not found.`);
    await option.click();
  }

  async typeAutocomplete(label, value, container = this.scope) {
    const input = await this.field(label, 'input', container);
    await expect(input).toBeVisible({ timeout: 10000 });
    await input.fill(String(value));

    const optionPattern = new RegExp(escapeRegex(value), 'i');
    const suggestion = await this.firstVisible([
      this.page.locator('.oxd-autocomplete-dropdown [role="option"], [role="listbox"] [role="option"], ul.autocomplete-content li')
        .filter({ hasText: optionPattern }),
      this.page.getByRole('option', { name: optionPattern }),
    ]);

    if (!suggestion) return false;
    await suggestion.click();
    return true;
  }
}

module.exports = OnboardingAction;
