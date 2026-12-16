const fs = require('node:fs');
const path = require('node:path');
const ExcelJS = require('exceljs');

const ONBOARDING_DATA_DIR = __dirname;
const PROJECT_ROOT = path.resolve(__dirname, '..', '..', '..');

function resolveDataPath(filePathOrName) {
  if (typeof filePathOrName !== 'string' || !filePathOrName.trim()) {
    throw new Error('A test data file path or name must be provided.');
  }

  const trimmed = filePathOrName.trim();
  const baseName = path.basename(trimmed);
  const candidates = [
    path.resolve(ONBOARDING_DATA_DIR, baseName),
    path.resolve(PROJECT_ROOT, trimmed),
    path.resolve(PROJECT_ROOT, 'OrangeHRM_Onboarding', 'test-data', baseName),
  ];

  const found = candidates.find((candidate) => fs.existsSync(candidate));
  if (!found) {
    throw new Error(`Test data file "${filePathOrName}" was not found in Onboarding TestData.`);
  }
  return found;
}

function normalizeCellValue(value) {
  if (value && typeof value === 'object' && 'text' in value) return String(value.text).trim();
  if (value && typeof value === 'object' && 'result' in value) return String(value.result ?? '').trim();
  return value == null ? '' : String(value).trim();
}

function parseCsvLine(line) {
  const values = [];
  let current = '';
  let inQuotes = false;

  for (let index = 0; index < line.length; index += 1) {
    const ch = line[index];
    if (ch === '"') {
      if (inQuotes && line[index + 1] === '"') {
        current += '"';
        index += 1;
      } else {
        inQuotes = !inQuotes;
      }
    } else if (ch === ',' && !inQuotes) {
      values.push(current.trim());
      current = '';
    } else {
      current += ch;
    }
  }
  values.push(current.trim());
  return values;
}

class OnboardingDataLoader {
  /**
   * Resolves an Onboarding test data path against tests/TestData/Onboarding first.
   */
  static resolvePath(filePathOrName) {
    return resolveDataPath(filePathOrName);
  }

  /**
   * Loads JSON test data (supports either an object config or an array of rows).
   */
  static fromJson(filePathOrName) {
    const filePath = resolveDataPath(filePathOrName);
    const data = JSON.parse(fs.readFileSync(filePath, 'utf8'));
    if (!data || typeof data !== 'object') {
      throw new Error(`JSON test data file "${filePathOrName}" must contain an object or array.`);
    }
    return data;
  }

  /**
   * Loads row objects from a CSV file using the first line as headers.
   */
  static fromCsv(filePathOrName) {
    const filePath = resolveDataPath(filePathOrName);
    const lines = fs.readFileSync(filePath, 'utf8').trim().split(/\r?\n/).filter(Boolean);
    if (lines.length < 2) {
      throw new Error(`CSV test data file "${filePathOrName}" must include headers and at least one row.`);
    }

    const headers = parseCsvLine(lines[0]);
    return lines.slice(1).map((line) => {
      const values = parseCsvLine(line);
      return Object.fromEntries(headers.map((header, index) => [header, values[index] ?? '']));
    });
  }

  /**
   * Loads row objects from an Excel worksheet (defaults to the first worksheet).
   */
  static async fromExcel(filePathOrName, worksheetName) {
    const filePath = resolveDataPath(filePathOrName);
    const workbook = new ExcelJS.Workbook();
    await workbook.xlsx.readFile(filePath);

    const worksheet = worksheetName
      ? workbook.getWorksheet(worksheetName)
      : workbook.worksheets[0];

    if (!worksheet) {
      throw new Error(`Worksheet "${worksheetName || 'first'}" was not found in "${filePathOrName}".`);
    }

    const headerRow = worksheet.getRow(1);
    const headers = [];
    headerRow.eachCell({ includeEmpty: false }, (cell, colNumber) => {
      headers[colNumber - 1] = normalizeCellValue(cell.value);
    });

    const validHeaders = headers.filter(Boolean);
    if (!validHeaders.length) {
      throw new Error(`Worksheet "${worksheet.name}" in "${filePathOrName}" has no headers in row 1.`);
    }

    const rows = [];
    for (let rowNumber = 2; rowNumber <= worksheet.rowCount; rowNumber += 1) {
      const row = worksheet.getRow(rowNumber);
      const record = {};
      let hasData = false;

      headers.forEach((header, index) => {
        if (!header) return;
        const val = normalizeCellValue(row.getCell(index + 1).value);
        if (val) hasData = true;
        record[header] = val;
      });

      if (hasData) rows.push(record);
    }

    if (!rows.length) {
      throw new Error(`Worksheet "${worksheet.name}" in "${filePathOrName}" contains no data rows.`);
    }
    return rows;
  }
}

module.exports = OnboardingDataLoader;
