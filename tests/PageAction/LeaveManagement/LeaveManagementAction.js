const { expect } = require('@playwright/test');

function escapeRegex(value) {
  return String(value).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

/**
 * Shared Playwright UI interaction helpers for OrangeHRM Leave & Attendance pages.
 * Supports both OXD (React/Vue) and legacy/noncore iframe views.
 */
class LeaveManagementAction {
  constructor(page) {
    this.page = page;
  }

  async activeScope() {
    const iframe = this.page.locator('iframe#noncoreIframe').first();
    if (await iframe.isVisible().catch(() => false)) {
      return this.page.frameLocator('iframe#noncoreIframe');
    }
    return this.page;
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
    const scope = await this.activeScope();
    const preloader = scope.locator('#preloader, .oxd-loading-spinner, .loading-spinner').first();
    await preloader.waitFor({ state: 'hidden', timeout }).catch(() => {});
  }

  async fieldGroup(label, container = null) {
    const scope = container || await this.activeScope();
    const pattern = new RegExp(`^\\s*${escapeRegex(label)}\\s*\\*?\\s*$`, 'i');
    const exactLabel = scope.locator('label, .oxd-label, .form-label').filter({ hasText: pattern });
    const count = await exactLabel.count().catch(() => 0);

    for (let index = 0; index < count; index += 1) {
      const group = exactLabel.nth(index).locator(
        'xpath=ancestor::*[contains(concat(" ", normalize-space(@class), " "), " oxd-input-group ") or contains(concat(" ", normalize-space(@class), " "), " input-field ") or contains(concat(" ", normalize-space(@class), " "), " form-group ")][1]'
      );
      if (await group.count() && await group.isVisible().catch(() => false)) return group;
    }

    const fallback = scope.locator('.oxd-input-group, .input-field, .form-group')
      .filter({ hasText: new RegExp(`\\b${escapeRegex(label)}\\b`, 'i') })
      .first();
    if (await fallback.count() && await fallback.isVisible().catch(() => false)) return fallback;
    return null;
  }

  async field(label, kind = 'input', container = null) {
    const scope = container || await this.activeScope();
    const escapedLabel = escapeRegex(label);
    const candidates = [
      scope.getByLabel(new RegExp(`^\\s*${escapedLabel}\\s*\\*?$`, 'i')),
      scope.getByPlaceholder(new RegExp(escapedLabel, 'i')),
    ];

    const group = await this.fieldGroup(label, scope);
    if (group) {
      const selectors = kind === 'select'
        ? ['select', '.oxd-select-text', '[role="combobox"]', 'input.select-dropdown', 'input']
        : kind === 'textarea'
          ? ['textarea', 'input', '[role="textbox"]']
          : ['input:not([type="checkbox"]):not([type="radio"]):not([type="hidden"])', 'textarea', '[role="textbox"]'];
      for (const selector of selectors) candidates.push(group.locator(selector));
    }

    const found = await this.firstVisible(candidates);
    if (found) return found;
    throw new Error(`Could not find a visible ${kind} control for "${label}".`);
  }

  async fillField(label, value, kind = 'input', container = null) {
    const control = await this.field(label, kind, container);
    await expect(control).toBeVisible({ timeout: 10000 });
    await control.fill(String(value));
    return control;
  }

  async clearField(label, kind = 'input', container = null) {
    const control = await this.field(label, kind, container);
    await expect(control).toBeVisible({ timeout: 10000 });
    await control.fill('');
    await control.dispatchEvent('change').catch(() => {});
    await control.blur().catch(() => {});
    return control;
  }

  async clickButton(name, container = null) {
    const scope = container || await this.activeScope();
    const pattern = new RegExp(`^\\s*${escapeRegex(name)}\\s*$`, 'i');
    const candidates = [
      scope.getByRole('button', { name: pattern }),
      scope.locator('button, a.btn, input[type="button"], input[type="submit"]').filter({ hasText: pattern }),
    ];
    const button = await this.firstVisible(candidates);
    if (!button) throw new Error(`Button "${name}" was not found or not visible.`);
    await button.click();
    await this.waitForPreloaderToHide();
    return button;
  }

  async selectOption(label, value, container = null) {
    const scope = container || await this.activeScope();
    const control = await this.field(label, 'select', scope);
    const tagName = await control.evaluate((el) => el.tagName.toLowerCase());

    if (tagName === 'select') {
      await control.selectOption({ label: value });
      await this.waitForPreloaderToHide();
      return;
    }

    await control.click();
    const optionPattern = new RegExp(`^\\s*${escapeRegex(value)}\\s*$`, 'i');
    const option = await this.firstVisible([
      scope.locator('.oxd-select-dropdown [role="option"], .dropdown-content li, [role="listbox"] [role="option"]')
        .filter({ hasText: optionPattern }),
      this.page.locator('.oxd-select-dropdown [role="option"], .dropdown-content li, [role="listbox"] [role="option"]')
        .filter({ hasText: optionPattern }),
      scope.getByRole('option', { name: optionPattern }),
      this.page.getByRole('option', { name: optionPattern }),
    ]);

    if (!option) throw new Error(`Option "${value}" for "${label}" was not found.`);
    await option.click();
    await this.waitForPreloaderToHide();
  }

  async getSelectOptions(label, container = null) {
    const scope = container || await this.activeScope();
    const control = await this.field(label, 'select', scope);
    const tagName = await control.evaluate((el) => el.tagName.toLowerCase());

    if (tagName === 'select') {
      const texts = await control.locator('option').allTextContents();
      return texts.map((text) => text.trim()).filter((text) => text && !/^--?\s*select\s*--?$/i.test(text));
    }

    await control.click();
    const dropdownOptions = scope.locator('.oxd-select-dropdown [role="option"], .dropdown-content li, [role="listbox"] [role="option"]');
    await dropdownOptions.first().waitFor({ state: 'visible', timeout: 5000 }).catch(() => {});
    const texts = await dropdownOptions.allTextContents();
    await this.page.keyboard.press('Escape').catch(() => {});
    return texts.map((text) => text.trim()).filter((text) => text && !/^--?\s*select\s*--?$/i.test(text));
  }

  async typeAutocompletePrefix(label, prefix, container = null) {
    const scope = container || await this.activeScope();
    const input = await this.field(label, 'input', scope);
    await expect(input).toBeVisible({ timeout: 10000 });
    await input.fill('');
    await input.type(String(prefix), { delay: 40 });

    const optionLocator = scope.locator(
      '.oxd-autocomplete-dropdown [role="option"], [role="listbox"] [role="option"], ul.autocomplete-content li'
    );
    await optionLocator.first().waitFor({ state: 'visible', timeout: 10000 });
    const texts = await optionLocator.allTextContents();
    return texts.map((text) => text.trim()).filter((text) => text && !/^searching/i.test(text));
  }

  async selectAutocomplete(label, value, container = null) {
    const scope = container || await this.activeScope();
    const input = await this.field(label, 'input', scope);
    await expect(input).toBeVisible({ timeout: 10000 });
    await input.fill('');
    await input.type(String(value), { delay: 30 });

    const optionPattern = new RegExp(escapeRegex(value), 'i');
    const suggestion = await this.firstVisible([
      scope.locator('.oxd-autocomplete-dropdown [role="option"], [role="listbox"] [role="option"], ul.autocomplete-content li')
        .filter({ hasText: optionPattern }),
      this.page.locator('.oxd-autocomplete-dropdown [role="option"], [role="listbox"] [role="option"]')
        .filter({ hasText: optionPattern }),
      scope.getByRole('option', { name: optionPattern }),
    ]);

    if (!suggestion) {
      throw new Error(`Autocomplete suggestion matching "${value}" for "${label}" was not found.`);
    }
    await suggestion.click();
    await this.waitForPreloaderToHide();
  }

  async setToggle(label, enabled, container = null) {
    const scope = container || await this.activeScope();
    const escapedLabel = escapeRegex(label);
    const labelRegex = new RegExp(escapedLabel, 'i');

    const checkbox = await this.firstVisible([
      scope.getByLabel(labelRegex),
      scope.locator('label, .oxd-switch-wrapper, .switch').filter({ hasText: labelRegex }).locator('input[type="checkbox"]'),
    ]);

    if (checkbox) {
      const checked = await checkbox.isChecked().catch(() => false);
      if (checked !== Boolean(enabled)) {
        await checkbox.click({ force: true });
        await this.waitForPreloaderToHide();
      }
      return;
    }

    const wrapper = await this.firstVisible([
      scope.locator('.oxd-switch-wrapper, .switch, label').filter({ hasText: labelRegex }),
    ]);
    if (!wrapper) throw new Error(`Toggle or checkbox "${label}" was not found.`);
    await wrapper.click();
    await this.waitForPreloaderToHide();
  }

  async getValidationMessages(container = null) {
    const scope = container || await this.activeScope();
    const locator = scope.locator(
      '.oxd-input-field-error-message, .validation-error, .help-block, .error-message, [role="alert"], .oxd-toast-content'
    );
    const texts = (await locator.allTextContents()).map((t) => t.trim()).filter(Boolean);
    return [...new Set(texts)];
  }
}

module.exports = LeaveManagementAction;
