const { expect } = require('@playwright/test');
const OnboardingBasePage = require('./OnboardingBasePage');

function escapeRegex(value) {
  return String(value).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

/**
 * Page Object for OrangeHRM Surveys - Survey Templates Creation and Search.
 */
class SurveyTemplatesPage extends OnboardingBasePage {
  async open(credentials = null, baseUrl = null) {
    await this.ensureLoggedIn(credentials, baseUrl);
    await this.openModulePage({
      menuNames: ['Surveys', 'Onboarding'],
      tabNames: ['Survey Templates', 'Templates'],
      fallbackRoutes: ['/client/#/surveys/templates', '/client/#/app/1/4/list'],
    });
    await expect(this.page.locator('body')).toBeVisible({ timeout: 20000 });
  }

  templateCards() {
    return this.page.locator(
      '.template-card, .survey-template-card, .card, table tbody tr, .oxd-table-body .oxd-table-row'
    );
  }

  async getVisibleTemplateNames() {
    const cards = this.templateCards();
    const count = await cards.count();
    const names = [];
    for (let index = 0; index < count; index += 1) {
      const card = cards.nth(index);
      if (!(await card.isVisible().catch(() => false))) continue;
      const text = (await card.innerText()).replace(/\s+/g, ' ').trim();
      if (text) names.push(text);
    }
    return names;
  }

  async openAddTemplateModal() {
    const addBtn = await this.onboardingActions.firstVisible([
      this.page.getByRole('button', { name: /Add Survey Template|Add Template|Add/i }),
      this.page.locator('a.btn-floating, button[data-tooltip*="Add" i]'),
    ]);
    if (!addBtn) throw new Error('Add Survey Template button was not found.');
    await addBtn.click();

    const modal = this.page.locator('[role="dialog"], .modal, .oxd-dialog-container-default').first();
    await expect(modal).toBeVisible({ timeout: 10000 });
    return modal;
  }

  async createTemplate(templateName) {
    const modal = await this.openAddTemplateModal();
    await this.onboardingActions.fillField('Name', templateName, modal);
    await this.onboardingActions.clickButton('Save', modal);
    await this.onboardingActions.waitForPreloaderToHide();
  }

  async saveBlankTemplate() {
    const modal = await this.openAddTemplateModal();
    await this.onboardingActions.fillField('Name', '', modal);
    await this.onboardingActions.clickButton('Save', modal);
    return modal;
  }

  async searchTemplates(text) {
    await this.typeInSearchBox(text);
    await this.clickSearchIcon();
  }

  async assertTemplateDisplayed(templateName) {
    await expect(
      this.templateCards().filter({ hasText: new RegExp(escapeRegex(templateName), 'i') }).first()
    ).toBeVisible({ timeout: 15000 });
  }

  async assertRequiredFieldErrorUnderName(modal) {
    await expect(modal.getByText(/\bRequired\b/i).first()).toBeVisible({ timeout: 10000 });
    await expect(modal).toBeVisible();
  }
}

module.exports = SurveyTemplatesPage;
