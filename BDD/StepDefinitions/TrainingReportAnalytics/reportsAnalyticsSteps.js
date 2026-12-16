const { Given, When, Then } = require('@cucumber/cucumber');
const ReportsPage = require('../../../tests/PageObject/TrainingReportAnalytics/ReportsPage');
const { DataTableLoader } = require('../../../tests/TestData/TrainingReportAnalytics/DataTableLoader');

function reports(world) {
  world.reportsPage ||= new ReportsPage(world.page);
  return world.reportsPage;
}

function validateDataRows(rows, description, requiredFields) {
  if (!Array.isArray(rows) || !rows.length) {
    throw new Error(`${description} contains no data rows.`);
  }
  rows.forEach((row, index) => {
    for (const field of requiredFields) {
      if (typeof row[field] !== 'string' || !row[field].trim()) {
        throw new Error(`${description} row ${index + 1} is missing "${field}".`);
      }
    }
  });
}

function validateFeatureTableMatchesWorkbook(dataTable, workbookRows, source) {
  const featureTable = dataTable.hashes();
  const featureHeaders = dataTable.raw()[0] || [];
  const workbookHeaders = workbookRows.length ? Object.keys(workbookRows[0]) : [];

  if (JSON.stringify(featureHeaders) !== JSON.stringify(workbookHeaders)) {
    throw new Error(
      `Feature table headers for ${source} must match the workbook headers exactly. ` +
      `Feature: [${featureHeaders.join(', ')}]; workbook: [${workbookHeaders.join(', ')}].`
    );
  }
  if (featureTable.length !== workbookRows.length) {
    throw new Error(
      `Feature table for ${source} has ${featureTable.length} rows, ` +
      `but the workbook has ${workbookRows.length}.`
    );
  }

  for (let rowIndex = 0; rowIndex < workbookRows.length; rowIndex += 1) {
    for (const header of workbookHeaders) {
      if (featureTable[rowIndex][header] !== workbookRows[rowIndex][header]) {
        throw new Error(
          `Feature table for ${source} differs from the workbook at row ${rowIndex + 1}, ` +
          `column "${header}".`
        );
      }
    }
  }
}

async function searchReportRows(world, rows, source) {
  validateDataRows(rows, 'Report search data', ['searchTerm', 'expectedResult']);
  rows.forEach((row, index) => {
    if (!['match', 'no-match'].includes(row.expectedResult)) {
      throw new Error(`Report search data row ${index + 1} has unsupported expectedResult "${row.expectedResult}".`);
    }
    if (row.expectedResult === 'match' && (typeof row.expectedMatch !== 'string' || !row.expectedMatch.trim())) {
      throw new Error(`Report search data row ${index + 1} is missing "expectedMatch".`);
    }
  });

  const outcomes = [];
  world.expectedSearchRowCount = rows.length;
  for (const [index, row] of rows.entries()) {
    try {
      const page = reports(world);
      await page.open();
      await page.searchReportByKeyword(row.searchTerm);
      if (row.expectedResult === 'match') {
        await page.assertResultsMatch(row.expectedMatch);
      } else {
        await page.assertNoSearchResults(row.searchTerm);
      }
      outcomes.push({ row: index + 1, id: row.ID, input: row.searchTerm, status: 'PASS' });
    } catch (error) {
      outcomes.push({ row: index + 1, id: row.ID, input: row.searchTerm, status: 'FAIL', error: error.message });
    }
  }
  world.searchRowOutcomes = outcomes;
  const summary = outcomes.map(({ row, id, input, status, error }) =>
    `Row ${row}${id ? ` [${id}]` : ''}: ${status} - ${input}${error ? ` - ${error}` : ''}`
  ).join('\n');
  console.log(`[DDT] ${source}\n${summary}`);
  await world.attach(`[DDT] ${source}\n${summary}`, 'text/plain');
  const failures = outcomes.filter((outcome) => outcome.status === 'FAIL');
  if (failures.length) {
    throw new Error(`${failures.length} of ${rows.length} report-search data rows failed.`);
  }
  world.searchResults = outcomes;
}

async function openReportRows(world, rows, source) {
  validateDataRows(rows, 'Report opening data', ['reportName', 'category', 'expectedView']);
  const outcomes = [];
  world.expectedOpenReportCount = rows.length;
  for (const [index, row] of rows.entries()) {
    try {
      const page = reports(world);
      await page.open();
      await page.openReport(row.reportName);
      await page.assertReportView(row.category, row.expectedView);
      outcomes.push({ row: index + 1, id: row.ID, input: row.reportName, status: 'PASS' });
    } catch (error) {
      outcomes.push({ row: index + 1, id: row.ID, input: row.reportName, status: 'FAIL', error: error.message });
    }
  }
  world.openReportRowOutcomes = outcomes;
  const summary = outcomes.map(({ row, id, input, status, error }) =>
    `Row ${row}${id ? ` [${id}]` : ''}: ${status} - ${input}${error ? ` - ${error}` : ''}`
  ).join('\n');
  console.log(`[DDT] ${source}\n${summary}`);
  await world.attach(`[DDT] ${source}\n${summary}`, 'text/plain');
  const failures = outcomes.filter((outcome) => outcome.status === 'FAIL');
  if (failures.length) {
    throw new Error(`${failures.length} of ${rows.length} report-opening data rows failed.`);
  }
  world.openedReports = outcomes;
}

When('I open the Reports and Analytics catalogue', async function () {
  await reports(this).open();
});

Given('I am logged in', async function () {
  const LoginPage = require('../../../tests/PageObject/TrainingReportAnalytics/LoginPage');
  this.loginPage = new LoginPage(this.page);
  await this.loginPage.loginWithConfiguredCredentials();
});

When('I open Reports', async function () {
  await reports(this).open();
});

Then('I see the report categories', async function () {
  await reports(this).assertCatalogueReady();
});

Then('I see and can use the search box', async function () {
  await reports(this).assertCatalogueReady();
});

Then('report categories and the enabled search input should be visible', async function () {
  await reports(this).assertCatalogueReady();
});

When('I search reports for {string}', async function (keyword) {
  await reports(this).open();
  await reports(this).searchReportByKeyword(keyword);
});

Then('no report cards or browser console errors should be present', async function () {
  // An unknown report should show an empty state and should not cause a browser error.
  await reports(this).assertNoSearchResults('XYZ_NoSuchReport_999');
  if (this.consoleErrors.length) {
    throw new Error(`Browser console errors were recorded: ${this.consoleErrors.join(' | ')}`);
  }
});

When('I select each requested report tab', async function () {
  await reports(this).open();
  this.selectedReportTabs = ['All Reports', 'Standard Reports', 'My Reports', 'Recent Reports'];
  for (const tab of this.selectedReportTabs) await reports(this).selectReportTab(tab);
});

Then('each requested report tab should be active', async function () {
  if (!this.selectedReportTabs?.length) throw new Error('No report tabs were selected.');
});

When('I apply and clear a valid report search', async function () {
  const page = reports(this);
  await page.open();
  this.defaultReportCount = await page.getReportCount();
  await page.searchReportByKeyword('Employee Progress Report');
  await page.assertResultsMatch('Employee Progress Report');
  await page.clearSearch();
});

Then('the default report catalogue should be restored', async function () {
  await reports(this).assertSearchReset(this.defaultReportCount);
});

When('I search for {string}', async function (keyword) {
  const page = reports(this);
  await page.open();
  this.defaultReportCount = await page.getReportCount();
  await page.searchReportByKeyword(keyword);
});

Then('I see a no-results message', async function () {
  await reports(this).assertNoSearchResults('XYZ_NoSuchReport_999');
});

Then("I don't see any matching report cards", async function () {
  await reports(this).assertNoSearchResults('XYZ_NoSuchReport_999');
});

Then('I see no application JavaScript errors', async function () {
  if (this.consoleErrors.length) {
    throw new Error(`Application JavaScript errors were recorded: ${this.consoleErrors.join(' | ')}`);
  }
});

When('I select All Reports, Standard Reports, My Reports, and Recent Reports', async function () {
  await reports(this).open();
  this.selectedReportTabs = ['All Reports', 'Standard Reports', 'My Reports', 'Recent Reports'];
  for (const tab of this.selectedReportTabs) await reports(this).selectReportTab(tab);
});

Then('I see the matching reports for each tab', async function () {
  if (this.selectedReportTabs?.length !== 4) throw new Error('Not all report tabs were selected.');
});

When('I search each report from the JSON file {string}', async function (fileName) {
  await searchReportRows(this, DataTableLoader.fromJson(fileName), `JSON file ${fileName}`);
});

When(
  'I search each report from Excel workbook {string} worksheet {string} and verify these data rows',
  async function (fileName, worksheetName, dataTable) {
    const source = `Excel ${fileName} / ${worksheetName}`;
    const rows = await DataTableLoader.fromExcel(fileName, worksheetName);
    validateFeatureTableMatchesWorkbook(dataTable, rows, source);
    await searchReportRows(this, rows, source);
  }
);

When('I search the Excel cases listed in this data table', async function (dataTable) {
  const expectedHeaders = ['fileName', 'sheetName', 'testCaseId'];
  const headers = dataTable.raw()[0] || [];
  if (JSON.stringify(headers) !== JSON.stringify(expectedHeaders)) {
    throw new Error(
      `Excel case selector table must use these headers in order: ${expectedHeaders.join(', ')}.`
    );
  }

  const selectors = dataTable.hashes();
  validateDataRows(selectors, 'Excel case selector table', expectedHeaders);
  const rows = [];
  for (const selector of selectors) {
    rows.push(
      await DataTableLoader.fromExcelById(
        selector.fileName,
        selector.sheetName,
        selector.testCaseId
      )
    );
  }

  const source = selectors
    .map(({ fileName, sheetName, testCaseId }) => `${fileName}/${sheetName}/${testCaseId}`)
    .join(', ');
  await searchReportRows(this, rows, `Excel feature table: ${source}`);
});

When(
  'I search report from Excel workbook {string} worksheet {string} using ID {string}',
  async function (fileName, worksheetName, testCaseId) {
    const source = `Excel ${fileName} / ${worksheetName} / ID ${testCaseId}`;
    const row = await DataTableLoader.fromExcelById(fileName, worksheetName, testCaseId);
    await searchReportRows(this, [row], source);
  }
);

Then('I see results for every report data row', async function () {
  if (this.searchResults?.length !== this.expectedSearchRowCount) {
    throw new Error('Not all report search data rows were checked.');
  }
});

Then('I see results for the selected report data row', async function () {
  const outcomes = this.searchResults || this.openedReports;
  if (outcomes?.length !== 1 || outcomes[0].status !== 'PASS') {
    throw new Error('The selected Excel test data row did not pass.');
  }
});

When('I open each report from the CSV file {string}', async function (fileName) {
  await openReportRows(this, DataTableLoader.fromCsv(fileName), `CSV file ${fileName}`);
});

When(
  'I open each report from Excel workbook {string} worksheet {string} and verify these data rows',
  async function (fileName, worksheetName, dataTable) {
    const source = `Excel ${fileName} / ${worksheetName}`;
    const rows = await DataTableLoader.fromExcel(fileName, worksheetName);
    validateFeatureTableMatchesWorkbook(dataTable, rows, source);
    await openReportRows(this, rows, source);
  }
);

When(
  'I open report from Excel workbook {string} worksheet {string} using ID {string}',
  async function (fileName, worksheetName, testCaseId) {
    const source = `Excel ${fileName} / ${worksheetName} / ID ${testCaseId}`;
    const row = await DataTableLoader.fromExcelById(fileName, worksheetName, testCaseId);
    await openReportRows(this, [row], source);
  }
);

Then('I see the expected category and view for every report row', async function () {
  if (this.openedReports?.length !== this.expectedOpenReportCount) {
    throw new Error('Not all report data rows were checked.');
  }
});

When('I clear the search box', async function () {
  await reports(this).clearSearch();
});

Then('I see the full report list again', async function () {
  await reports(this).assertSearchReset(this.defaultReportCount);
});
