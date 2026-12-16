const { expect } = require('@playwright/test');
const OnboardingListPage = require('./OnboardingListPage');

function escapeRegex(value) {
  return String(value).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

/**
 * Page Object for OrangeHRM Onboarding Preboarding Stage Progress.
 */
class OnboardingStageProgressPage extends OnboardingListPage {
  pageHeading() {
    return this.page.getByText(/Preboarding Stage Progress/i).first();
  }

  switchNewHireInput() {
    return this.page.locator(
      'input[placeholder*="Switch Preboarding New Hire" i], input[aria-label*="Switch Preboarding New Hire" i]'
    ).first();
  }

  stageItems() {
    return this.page.locator(
      '.stage-list-item, .preboarding-stage-item, [data-testid="stage-item"], .left-panel li, .oxd-sidepanel-body li'
    );
  }

  rightPanel() {
    return this.page.locator(
      '.stage-detail-panel, .right-panel, .stage-content, [data-testid="stage-details"]'
    ).first();
  }

  progressCountText() {
    return this.page.locator('.progress-count, .stage-progress-count, :text-matches("\\\\d+/\\\\d+")').first();
  }

  filledProgressSegments() {
    return this.page.locator(
      '.progress-segment.filled, .progress-segment.active, .progress-bar-segment.completed, [data-filled="true"]'
    );
  }

  allProgressSegments() {
    return this.page.locator(
      '.progress-segment, .progress-bar-segment, [data-testid="progress-segment"]'
    );
  }

  async openNewHireStageProgress(hireName, credentials = null, baseUrl = null) {
    await this.open(credentials, baseUrl);
    await this.openHireProgress(hireName);
    await expect(this.pageHeading()).toBeVisible({ timeout: 15000 });
  }

  async switchToNewHire(hireName) {
    const input = this.switchNewHireInput();
    await expect(input).toBeVisible({ timeout: 15000 });
    await input.fill(hireName);

    const option = await this.onboardingActions.firstVisible([
      this.page.locator('[role="option"], .dropdown-content li, .autocomplete-content li')
        .filter({ hasText: new RegExp(escapeRegex(hireName), 'i') }),
      this.page.getByRole('option', { name: new RegExp(escapeRegex(hireName), 'i') }),
    ]);

    if (!option) throw new Error(`Switch option for "${hireName}" was not found.`);
    await option.click();
    await this.onboardingActions.waitForPreloaderToHide();
  }

  async typeSwitchNewHireOnly(text) {
    const input = this.switchNewHireInput();
    await expect(input).toBeVisible({ timeout: 15000 });
    await input.fill(text);
  }

  async getCurrentNewHireName() {
    const header = this.page.locator('.new-hire-name, .employee-name, h5, h6').first();
    return (await header.innerText().catch(() => '')).trim();
  }

  async getProgressSummary() {
    const countText = (await this.progressCountText().innerText().catch(() => '')).trim();
    const filledCount = await this.filledProgressSegments().count().catch(() => 0);
    return { countText, filledCount };
  }

  async openStage(stageTitle) {
    const shortTitle = stageTitle.split('(')[0].trim();
    const stage = await this.onboardingActions.firstVisible([
      this.stageItems().filter({ hasText: new RegExp(escapeRegex(shortTitle), 'i') }),
      this.page.getByText(new RegExp(escapeRegex(shortTitle), 'i')),
    ]);

    if (!stage) throw new Error(`Preboarding stage "${stageTitle}" was not found.`);
    await stage.click();
    await this.onboardingActions.waitForPreloaderToHide();
  }

  async getRightPanelDetails() {
    const panel = this.rightPanel();
    await expect(panel).toBeVisible({ timeout: 10000 });
    const text = (await panel.innerText()).trim();
    const statusBadge = await panel.locator('.status-badge, .chip, .oxd-chip, .stage-status').first().innerText().catch(() => '');
    return { text, status: statusBadge.trim() };
  }

  async assertLayout(layoutConfig) {
    await expect(this.page.getByText(new RegExp(escapeRegex(layoutConfig.pageTitle), 'i')).first()).toBeVisible();
    await expect(this.page.locator(`input[placeholder*="${layoutConfig.switchPlaceholder}" i]`).first()).toBeVisible();

    const segmentsCount = await this.allProgressSegments().count().catch(() => 0);
    if (segmentsCount > 0) {
      expect(segmentsCount).toBe(layoutConfig.totalSegments);
    }

    for (const expectedStage of layoutConfig.expectedStages) {
      await expect(this.page.getByText(new RegExp(escapeRegex(expectedStage), 'i')).first()).toBeVisible();
    }
  }

  sendButton() {
    return this.page.getByRole('button', { name: /^\s*Send\s*$/i }).first();
  }

  async assertSendDisabledAndNoEmailSent() {
    const btn = this.sendButton();
    await expect(btn).toBeVisible({ timeout: 10000 });
    const isDisabled = await btn.isDisabled().catch(async () => {
      const aria = await btn.getAttribute('aria-disabled');
      const cls = (await btn.getAttribute('class')) || '';
      return aria === 'true' || /\bdisabled\b/i.test(cls);
    });
    expect(isDisabled).toBe(true);

    await btn.click({ force: true }).catch(() => {});
    await expect(this.page.getByText(/Email Sent|Successfully Sent/i)).toHaveCount(0);
    await expect(this.page.getByText(/\bPending\b/i).first()).toBeVisible();
  }

  async assertSwitchNoResults() {
    await expect(
      this.page.getByText(/No results found|No matching records|No Records Found/i).first()
    ).toBeVisible({ timeout: 10000 });
  }
}

module.exports = OnboardingStageProgressPage;
