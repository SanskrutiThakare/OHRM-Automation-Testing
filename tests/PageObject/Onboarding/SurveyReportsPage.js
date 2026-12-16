const { expect } = require('@playwright/test');
const fs = require('node:fs');
const path = require('node:path');
const SurveyCampaignsPage = require('./SurveyCampaignsPage');

function escapeRegex(value) {
  return String(value).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

/**
 * Page Object for OrangeHRM Survey Campaign Reports and Filters.
 */
class SurveyReportsPage extends SurveyCampaignsPage {
  async openCampaignReport(campaignName, reportType, tooltipText) {
    const row = this.campaignRow(campaignName);
    await expect(row).toBeVisible({ timeout: 15000 });

    const reportTrigger = await this.onboardingActions.firstVisible([
      row.locator(`[data-tooltip*="${tooltipText}" i], [title*="${tooltipText}" i], [aria-label*="${tooltipText}" i]`),
      row.getByRole('button', { name: new RegExp(escapeRegex(tooltipText || reportType), 'i') }),
      row.getByRole('link', { name: new RegExp(escapeRegex(tooltipText || reportType), 'i') }),
    ]);

    if (!reportTrigger) {
      throw new Error(`Report trigger "${tooltipText || reportType}" not found for campaign "${campaignName}".`);
    }

    await reportTrigger.click();
    await this.onboardingActions.waitForPreloaderToHide();
  }

  async getDisplayedReportHeader() {
    const bodyText = (await this.page.locator('body').innerText()).replace(/\s+/g, ' ');
    return bodyText;
  }

  async applyFilterAndGenerate(filterLabel, value) {
    const matched = await this.onboardingActions.typeAutocomplete(filterLabel, value);
    if (!matched) {
      await this.onboardingActions.selectOption(filterLabel, value).catch(() => {});
    }
    await this.onboardingActions.clickButton('Generate');
    await this.onboardingActions.waitForPreloaderToHide();
    return matched;
  }

  async selectSubmissionStatusAndGenerate(status) {
    await this.onboardingActions.selectOption('Submission Status', status);
    await this.onboardingActions.clickButton('Generate');
    await this.onboardingActions.waitForPreloaderToHide();
  }

  async clickGenerate() {
    await this.onboardingActions.clickButton('Generate');
    await this.onboardingActions.waitForPreloaderToHide();
  }

  reportRows() {
    return this.page.locator('table tbody tr, .oxd-table-body .oxd-table-row');
  }

  async getReportRowTexts() {
    const rows = this.reportRows();
    const count = await rows.count();
    const texts = [];
    for (let index = 0; index < count; index += 1) {
      const row = rows.nth(index);
      if (await row.isVisible().catch(() => false)) {
        texts.push((await row.innerText()).replace(/\s+/g, ' ').trim());
      }
    }
    return texts;
  }

  async exportReport(format, outputDir) {
    const formatPattern = new RegExp(`\\b${escapeRegex(format)}\\b`, 'i');
    const downloadPromise = this.page.waitForEvent('download', { timeout: 20000 });

    const exportTrigger = await this.onboardingActions.firstVisible([
      this.page.getByRole('button', { name: formatPattern }),
      this.page.getByRole('link', { name: formatPattern }),
      this.page.locator('a, button, li').filter({ hasText: formatPattern }),
    ]);

    if (!exportTrigger) throw new Error(`Export option "${format}" was not found.`);
    await exportTrigger.click();

    const download = await downloadPromise;
    const suggestedName = download.suggestedFilename();
    fs.mkdirSync(outputDir, { recursive: true });
    const targetPath = path.join(outputDir, suggestedName);
    await download.saveAs(targetPath);

    return {
      format,
      suggestedName,
      targetPath,
      size: fs.statSync(targetPath).size,
    };
  }

  async typeInvalidFilterAndGenerate(filterLabel, invalidValue) {
    const suggestionMatched = await this.onboardingActions.typeAutocomplete(filterLabel, invalidValue);
    await this.onboardingActions.clickButton('Generate');
    await this.onboardingActions.waitForPreloaderToHide();
    const chipCount = await this.page.locator('.chip, .oxd-chip, .tag')
      .filter({ hasText: new RegExp(escapeRegex(invalidValue), 'i') })
      .count();

    return { suggestionMatched, chipCount };
  }

  async assertEmptySubmittedResult(excludedParticipant) {
    const texts = await this.getReportRowTexts();
    if (excludedParticipant) {
      const hasExcluded = texts.some((t) => t.toLowerCase().includes(excludedParticipant.toLowerCase()));
      expect(hasExcluded).toBe(false);
    }
    if (texts.length > 0) {
      expect(texts.join(' ')).toMatch(/No Records Found|0/i);
    }
  }
}

module.exports = SurveyReportsPage;
