const { expect } = require('@playwright/test');

const LABEL_ALIASES = {
  'employee id': ['Employee Id', 'Employee ID'],
  'joined date': ['Joined Date', 'Joining Date'],
  'user name': ['User Name', 'Username', 'User Name'],
  'other id': ['Other Id', 'Other ID'],
  'ssn': ['SSN', 'Social Security Number'],
  'date of permanency': ['Date of Permanency', 'Permanency Date'],
  'probation end date': ['Probation End Date'],
};

function escaped(value) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

class EmployeeManagementAction {
  constructor(page) {
    this.page = page;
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

  async fieldGroup(label) {
    const aliases = LABEL_ALIASES[label.toLowerCase()] || [label];
    for (const alias of aliases) {
      const labelLocator = this.page.getByText(alias, { exact: true });
      const count = await labelLocator.count().catch(() => 0);
      for (let index = 0; index < count; index += 1) {
        const text = labelLocator.nth(index);
        const group = text.locator(
          'xpath=ancestor::*[contains(concat(" ", normalize-space(@class), " "), " oxd-input-group ")][1]'
        );
        if (await group.count() && await group.isVisible().catch(() => false)) return group;
      }
    }

    const pattern = new RegExp(`\\b${escaped(label)}\\b`, 'i');
    const group = this.page.locator('.oxd-input-group').filter({ hasText: pattern }).first();
    if (await group.count() && await group.isVisible().catch(() => false)) return group;
    return null;
  }

  async field(label, kind = 'input') {
    const aliases = LABEL_ALIASES[label.toLowerCase()] || [label];
    const candidates = [];
    for (const alias of aliases) {
      const escapedAlias = escaped(alias);
      candidates.push(this.page.getByLabel(alias, { exact: false }));
      candidates.push(this.page.getByPlaceholder(new RegExp(escapedAlias, 'i')));
    }

    const group = await this.fieldGroup(label);
    if (group) {
      const selectors = kind === 'select'
        ? ['select', '[role="combobox"]', '.oxd-select-text', 'input']
        : kind === 'toggle'
          ? ['input[type="checkbox"]', '[role="switch"]', '[aria-pressed]', '.oxd-switch-input', 'label']
          : ['input:not([type="checkbox"]):not([type="radio"])', 'textarea', '[role="textbox"]'];
      for (const selector of selectors) candidates.push(group.locator(selector));
    }

    const found = await this.firstVisible(candidates);
    if (found) return found;
    throw new Error(`Could not find a visible ${kind} control for "${label}".`);
  }

  async fill(label, value) {
    const field = await this.field(label);
    await expect(field).toBeEnabled();
    let fieldValue = String(value);
    if (await field.getAttribute('type') === 'date') {
      const parsed = fieldValue.match(/^(\d{1,2})\s+([A-Za-z]{3})\s+(\d{4})$/);
      if (parsed) {
        const month = new Date(`${parsed[2]} 1, 2000`).getMonth() + 1;
        fieldValue = `${parsed[3]}-${String(month).padStart(2, '0')}-${parsed[1].padStart(2, '0')}`;
      }
    }
    await field.fill(fieldValue);
  }

  async clear(label) {
    const field = await this.field(label).catch(() => this.field(label, 'select'));
    await expect(field).toBeEnabled();
    const tagName = await field.evaluate((element) => element.tagName.toLowerCase());
    if (tagName === 'input' || tagName === 'textarea') {
      await field.fill('');
      return;
    }

    if (tagName === 'select') {
      const emptyOption = field.locator('option').filter({
        hasText: /^\s*(-- Select --|Select)\s*$/i,
      }).first();
      if (await emptyOption.count()) {
        await field.selectOption({ label: (await emptyOption.innerText()).trim() });
        return;
      }
      const blankOption = field.locator('option[value=""]').first();
      if (await blankOption.count()) {
        await field.selectOption('');
        return;
      }
      throw new Error(`No empty option is available for "${label}".`);
    }

    await this.select(label, '-- Select --');
  }

  async select(label, value) {
    const field = await this.field(label, 'select');
    const tagName = await field.evaluate((element) => element.tagName.toLowerCase());
    const type = await field.getAttribute('type');
    if (tagName === 'input' && type === 'radio') {
      const radio = this.page.getByLabel(value, { exact: true }).first();
      if (await radio.count()) {
        await radio.check();
        return;
      }
      const group = await this.fieldGroup(label);
      const option = group?.getByText(value, { exact: true }).first();
      if (option && await option.count()) {
        await option.click();
        return;
      }
      throw new Error(`Radio option "${value}" was not found for "${label}".`);
    }

    if (tagName === 'select') {
      const option = field.locator('option').filter({ hasText: new RegExp(`^${escaped(value)}$`, 'i') }).first();
      if (await option.count()) {
        await field.selectOption({ label: await option.textContent() });
      } else {
        await field.selectOption({ label: value });
      }
      return;
    }

    const currentText = (await field.innerText().catch(() => '')).trim();
    if (currentText === value) return;
    await field.click();
    const option = await this.firstVisible([
      this.page.getByRole('option', { name: value, exact: true }),
      this.page.locator('.oxd-select-option').filter({ hasText: new RegExp(`^${escaped(value)}$`, 'i') }),
      this.page.getByText(value, { exact: true }),
    ]);
    if (!option) throw new Error(`Option "${value}" was not found for "${label}".`);
    await option.click();
  }

  async selectAnyDifferent(label) {
    const field = await this.field(label, 'select');
    const tagName = await field.evaluate((element) => element.tagName.toLowerCase());
    if (tagName === 'select') {
      const options = field.locator('option');
      const count = await options.count();
      for (let index = 0; index < count; index += 1) {
        const option = options.nth(index);
        const text = (await option.innerText()).trim();
        const value = await option.getAttribute('value');
        if (text && text !== '-- Select --' && text !== (await field.locator('option:checked').innerText()).trim()) {
          await field.selectOption(value);
          return text;
        }
      }
      throw new Error(`No alternative option was available for "${label}".`);
    }

    const currentText = (await field.innerText().catch(() => '')).trim();
    await field.click();
    const options = this.page.locator('[role="option"], .oxd-select-option');
    const count = await options.count();
    for (let index = 0; index < count; index += 1) {
      const option = options.nth(index);
      const text = (await option.innerText().catch(() => '')).trim();
      if (text && text !== currentText && text !== '-- Select --' && await option.isVisible().catch(() => false)) {
        await option.click();
        return text;
      }
    }
    throw new Error(`No alternative option was available for "${label}".`);
  }

  async value(label) {
    const field = await this.field(label, 'select').catch(() => this.field(label));
    const tagName = await field.evaluate((element) => element.tagName.toLowerCase());
    const type = await field.getAttribute('type');
    if (tagName === 'input' && type === 'radio') {
      const group = await this.fieldGroup(label);
      const checked = group?.locator('input[type="radio"]:checked').first();
      if (checked && await checked.count()) {
        const id = await checked.getAttribute('id');
        const checkedLabel = id ? this.page.locator(`label[for="${id}"]`) : null;
        if (checkedLabel && await checkedLabel.count()) return (await checkedLabel.innerText()).trim();
        return checked.inputValue();
      }
    }
    if (tagName === 'input' && type === 'date') {
      const value = await field.inputValue();
      const match = value.match(/^(\d{4})-(\d{2})-(\d{2})$/);
      if (match) {
        const date = new Date(Number(match[1]), Number(match[2]) - 1, Number(match[3]));
        return `${String(date.getDate()).padStart(2, '0')} ${date.toLocaleString('en-GB', { month: 'short' })} ${date.getFullYear()}`;
      }
      return value;
    }
    if (tagName === 'input' || tagName === 'textarea') return field.inputValue();
    if (tagName === 'select') {
      return field.locator('option:checked').innerText();
    }
    return (await field.innerText()).trim();
  }

  async isToggleChecked(label) {
    const control = await this.field(label, 'toggle');
    const tagName = await control.evaluate((element) => element.tagName.toLowerCase());
    const type = await control.getAttribute('type');
    if (tagName === 'input' && type === 'checkbox') return control.isChecked();
    const group = await this.fieldGroup(label);
    const checkbox = group?.locator('input[type="checkbox"]').first();
    if (checkbox && await checkbox.count()) return checkbox.isChecked();

    const state = await control.getAttribute('aria-checked')
      || await control.getAttribute('aria-pressed')
      || await control.getAttribute('data-state');
    if (state === 'true' || state === 'checked' || state === 'on') return true;
    if (state === 'false' || state === 'unchecked' || state === 'off') return false;

    const className = [
      await control.getAttribute('class'),
      await control.locator('..').getAttribute('class').catch(() => ''),
    ].filter(Boolean).join(' ');
    if (/\b(active|checked|enabled|on)\b/i.test(className)) return true;
    if (/\b(inactive|unchecked|disabled|off)\b/i.test(className)) return false;
    throw new Error(`Could not determine whether "${label}" is enabled.`);
  }

  async toggle(label, enabled) {
    const control = await this.field(label, 'toggle');
    const checked = await this.isToggleChecked(label);
    if (checked === enabled) return;

    const tagName = await control.evaluate((element) => element.tagName.toLowerCase());
    const type = await control.getAttribute('type');
    if (tagName === 'input' && type === 'checkbox') {
      if (enabled) await control.check();
      else await control.uncheck();
    } else {
      await control.click();
    }
  }

  async clickButton(name) {
    const button = await this.firstVisible([
      this.page.getByRole('button', { name, exact: true }),
      this.page.locator('button').filter({ hasText: new RegExp(`^${escaped(name)}$`, 'i') }),
      this.page.getByText(name, { exact: true }),
    ]);
    if (!button) throw new Error(`Could not find visible "${name}" button.`);
    await button.click();
  }

  async visibleText(text) {
    const locator = this.page.getByText(text, { exact: true }).first();
    await expect(locator).toBeVisible();
    return locator;
  }

  async assertVisible(label) {
    const group = await this.fieldGroup(label);
    if (group) {
      await expect(group).toBeVisible();
      return;
    }
    const field = await this.field(label);
    await expect(field).toBeVisible();
  }

  async assertValidation(label, phrase = 'Required') {
    const group = await this.fieldGroup(label);
    const message = group
      ? group.getByText(new RegExp(escaped(phrase), 'i')).first()
      : this.page.getByText(new RegExp(escaped(phrase), 'i')).first();
    await expect(message).toBeVisible();
  }

  async assertFieldError(label) {
    const group = await this.fieldGroup(label);
    if (!group) throw new Error(`Could not find the field group for "${label}".`);
    const message = group.locator(
      '.oxd-input-field-error-message, .validation-error, [role="alert"], .error'
    ).first();
    await expect(message).toBeVisible();
    await expect(message).not.toBeEmpty();
  }
}

module.exports = EmployeeManagementAction;
