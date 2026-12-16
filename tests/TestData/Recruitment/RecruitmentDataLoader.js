const fs = require('node:fs');
const path = require('node:path');
const ExcelJS = require('exceljs');

const RECRUITMENT_DATA_DIR = __dirname;
const PROJECT_ROOT = path.resolve(__dirname, '..', '..', '..');

function resolveDataPath(filePathOrName) {
  if (typeof filePathOrName !== 'string' || !filePathOrName.trim()) {
    throw new Error('A test data file path or name must be provided.');
  }

  const trimmed = filePathOrName.trim();
  const baseName = path.basename(trimmed);
  const candidates = [
    path.resolve(RECRUITMENT_DATA_DIR, baseName),
    path.resolve(PROJECT_ROOT, trimmed),
    path.resolve(PROJECT_ROOT, 'OrangeHrm-Recruitment', 'TestData', baseName),
  ];

  const found = candidates.find((candidate) => fs.existsSync(candidate));
  if (!found) {
    throw new Error(`Test data file "${filePathOrName}" was not found in Recruitment TestData.`);
  }
  return found;
}

function normalizeCellValue(value) {
  if (value && typeof value === 'object' && 'text' in value) return String(value.text).trim();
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

class RecruitmentDataLoader {
  /**
   * Resolves a Recruitment test data path against tests/TestData/Recruitment first.
   */
  static resolvePath(filePathOrName) {
    return resolveDataPath(filePathOrName);
  }

  /**
   * Loads an array of row objects from a JSON test data file.
   */
  static fromJson(filePathOrName) {
    const filePath = resolveDataPath(filePathOrName);
    const rows = JSON.parse(fs.readFileSync(filePath, 'utf8'));
    if (!Array.isArray(rows) || rows.some((row) => !row || typeof row !== 'object' || Array.isArray(row))) {
      throw new Error(`Test data file "${filePathOrName}" must contain an array of row objects.`);
    }
    return rows;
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
      return Object.fromEntries(headers.map((header, index) => [header, values[index] || '']));
    });
  }

  /**
   * Loads row objects from an Excel worksheet (defaults to the first worksheet).
   */
  static async fromExcel(filePathOrName, worksheetName) {
    const filePath = resolveDataPath(filePathOrName);
    const workbook = new ExcelJS.Workbook();
    await workbook.xlsx.readFile(filePath);

    const worksheet = worksheetName ? workbook.getWorksheet(worksheetName) : workbook.worksheets[0];
    if (!worksheet) {
      throw new Error(`Worksheet "${worksheetName}" was not found in workbook "${filePathOrName}".`);
    }

    const headers = worksheet.getRow(1).values.slice(1).map((value) => normalizeCellValue(value));
    if (!headers.length || headers.some((header) => !header)) {
      throw new Error(`Worksheet "${worksheet.name}" in "${filePathOrName}" must have valid headers in row 1.`);
    }

    const rows = [];
    for (let rowNumber = 2; rowNumber <= worksheet.rowCount; rowNumber += 1) {
      const row = worksheet.getRow(rowNumber);
      const values = headers.map((_, index) => normalizeCellValue(row.getCell(index + 1).value));
      if (values.every((value) => !value)) continue;
      rows.push(Object.fromEntries(headers.map((header, index) => [header, values[index]])));
    }
    if (!rows.length) {
      throw new Error(`Worksheet "${worksheet.name}" in "${filePathOrName}" contains no data rows.`);
    }
    return rows;
  }
}

module.exports = RecruitmentDataLoader;
