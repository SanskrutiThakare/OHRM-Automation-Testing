const DD1 = Object.freeze([
  { id: 'DD1-01', currency: 'INR - Indian Rupee', cost: '1800', expected: 'valid' },
  { id: 'DD1-02', currency: 'USD - United States Dollar', cost: '25', expected: 'valid' },
  { id: 'DD1-03', currency: 'EUR - Euro', cost: '20', expected: 'valid' },
]);

const fs = require('node:fs');
const path = require('node:path');
const ExcelJS = require('exceljs');

const DD2 = Object.freeze([
  {
    name: 'Active Listening and Empathy',
    startDate: '31 Aug 2026',
    endDate: '31 Dec 2026',
    location: 'Training Room 1',
    method: 'Classroom',
    expected: 'valid',
  },
  {
    name: 'Active Listening and Empathy',
    startDate: '31 Dec 2026',
    endDate: '31 Aug 2026',
    location: 'Training Room 1',
    method: 'Classroom',
    expected: 'invalid',
  },
  {
    name: '',
    startDate: '31 Aug 2026',
    endDate: '31 Dec 2026',
    location: 'https://training.example.invalid',
    method: 'WebEx',
    expected: 'invalid',
  },
]);

const DD_Search = Object.freeze([
  { searchTerm: 'Employee Progress Report', expectedMatch: 'Employee Progress Report', expectedResult: 'match' },
  { searchTerm: 'Training Session Information', expectedMatch: 'Training Session Information', expectedResult: 'match' },
  { searchTerm: 'XYZ_NoSuchReport_999', expectedMatch: '', expectedResult: 'no-match' },
]);

const DD_OpenReport = Object.freeze([
  { reportName: 'Employee Progress Report', category: 'On/Offboarding', expectedView: 'Employee Progress Report' },
  { reportName: 'Training Session Information', category: 'Training', expectedView: 'Training Session Information' },
]);

class DataTableLoader {
  static get(name) {
    const datasets = { DD1, DD2, DD_Search, DD_OpenReport };
    const rows = datasets[name];
    if (!rows) throw new Error(`Unknown test data table "${name}"`);
    return rows.map((row) => ({ ...row }));
  }

  static parse(cucumberDataTable) {
    const [headers, ...rows] = cucumberDataTable.raw();
    return rows.map((values) => Object.fromEntries(headers.map((header, index) => [header, values[index]])));
  }

  static fromJson(fileName) {
    const filePath = path.resolve(__dirname, fileName);
    const rows = JSON.parse(fs.readFileSync(filePath, 'utf8'));
    if (!Array.isArray(rows) || rows.some((row) => !row || typeof row !== 'object' || Array.isArray(row))) {
      throw new Error(`Test data file "${fileName}" must contain an array of row objects.`);
    }
    return rows;
  }

  static fromCsv(fileName) {
    const filePath = path.resolve(__dirname, fileName);
    const lines = fs.readFileSync(filePath, 'utf8').trim().split(/\r?\n/);
    const [headerLine, ...dataLines] = lines;
    const headers = headerLine.split(',').map((header) => header.trim());
    if (!headers.length || headers.some((header) => !header) || new Set(headers).size !== headers.length) {
      throw new Error(`Test data file "${fileName}" must have unique, non-empty CSV headers.`);
    }
    return dataLines.filter(Boolean).map((line) => {
      const values = line.split(',').map((value) => value.trim());
      return Object.fromEntries(headers.map((header, index) => [header, values[index] || '']));
    });
  }

  static async fromExcel(fileName, worksheetName) {
    const filePath = path.resolve(__dirname, fileName);
    const workbook = new ExcelJS.Workbook();
    await workbook.xlsx.readFile(filePath);

    const worksheet = workbook.getWorksheet(worksheetName);
    if (!worksheet) {
      throw new Error(`Worksheet "${worksheetName}" was not found in workbook "${fileName}".`);
    }

    const headers = worksheet.getRow(1).values.slice(1).map((value) => String(value ?? '').trim());
    if (!headers.length || headers.some((header) => !header) || new Set(headers).size !== headers.length) {
      throw new Error(`Worksheet "${worksheetName}" in "${fileName}" must have unique, non-empty headers in row 1.`);
    }

    const rows = [];
    for (let rowNumber = 2; rowNumber <= worksheet.rowCount; rowNumber += 1) {
      const values = headers.map((_, index) => worksheet.getRow(rowNumber).getCell(index + 1).value);
      if (values.every((value) => value === null || value === undefined || value === '')) continue;
      rows.push(Object.fromEntries(headers.map((header, index) => [header, String(values[index] ?? '').trim()])));
    }
    if (!rows.length) {
      throw new Error(`Worksheet "${worksheetName}" in "${fileName}" contains no data rows.`);
    }
    return rows;
  }

  static async fromExcelById(fileName, worksheetName, testCaseId) {
    if (typeof testCaseId !== 'string' || !testCaseId.trim()) {
      throw new Error('An Excel test case ID must be provided.');
    }

    const rows = await DataTableLoader.fromExcel(fileName, worksheetName);
    if (!Object.prototype.hasOwnProperty.call(rows[0], 'ID')) {
      throw new Error(`Worksheet "${worksheetName}" in "${fileName}" must contain an "ID" column.`);
    }

    const matches = rows.filter((row) => row.ID === testCaseId.trim());
    if (matches.length !== 1) {
      throw new Error(
        `Expected exactly one row with ID "${testCaseId.trim()}" in worksheet "${worksheetName}" ` +
        `of "${fileName}", but found ${matches.length}.`
      );
    }
    return matches[0];
  }
}

module.exports = { DD1, DD2, DD_Search, DD_OpenReport, DataTableLoader };
