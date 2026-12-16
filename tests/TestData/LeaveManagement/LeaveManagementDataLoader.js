const fs = require('node:fs');
const path = require('node:path');
const ExcelJS = require('exceljs');

const LEAVE_DATA_DIR = __dirname;
const PROJECT_ROOT = path.resolve(__dirname, '..', '..', '..');

/**
 * Resolves a Leave Management test data file from tests/TestData/LeaveManagement or Leave_Management/data.
 */
function resolveDataPath(filePathOrName) {
  if (typeof filePathOrName !== 'string' || !filePathOrName.trim()) {
    throw new Error('A test data file path or name must be provided.');
  }

  const trimmed = filePathOrName.trim();
  const baseName = path.basename(trimmed);
  const candidates = [
    path.resolve(LEAVE_DATA_DIR, trimmed),
    path.resolve(LEAVE_DATA_DIR, 'AssignLeave', baseName),
    path.resolve(LEAVE_DATA_DIR, 'AttendanceSheet', baseName),
    path.resolve(LEAVE_DATA_DIR, 'BulkAssign', baseName),
    path.resolve(PROJECT_ROOT, trimmed),
    path.resolve(PROJECT_ROOT, 'Leave_Management', 'data', trimmed),
    path.resolve(PROJECT_ROOT, 'Leave_Management', 'data', 'AssignLeave', baseName),
    path.resolve(PROJECT_ROOT, 'Leave_Management', 'data', 'AttendanceSheet', baseName),
    path.resolve(PROJECT_ROOT, 'Leave_Management', 'data', 'BulkAssign', baseName),
  ];

  const found = candidates.find((candidate) => fs.existsSync(candidate));
  if (!found) {
    throw new Error(`Test data file "${filePathOrName}" was not found in LeaveManagement TestData.`);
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

class LeaveManagementDataLoader {
  static resolvePath(filePathOrName) {
    return resolveDataPath(filePathOrName);
  }

  /**
   * Expands repeat:<char>:<count> tokens used in feature data tables.
   */
  static expandPatternValue(rawValue) {
    const text = String(rawValue ?? '');
    const match = text.match(/^repeat:(.):(\d+)$/i);
    if (!match) return text;
    return match[1].repeat(Number(match[2]));
  }

  static fromJson(filePathOrName) {
    const filePath = resolveDataPath(filePathOrName);
    const data = JSON.parse(fs.readFileSync(filePath, 'utf8'));
    if (!data || typeof data !== 'object') {
      throw new Error(`JSON test data file "${filePathOrName}" must contain an object or array.`);
    }
    return data;
  }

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

    const headers = [];
    worksheet.getRow(1).eachCell({ includeEmpty: false }, (cell, colNumber) => {
      headers[colNumber - 1] = normalizeCellValue(cell.value);
    });

    if (!headers.filter(Boolean).length) {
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

module.exports = LeaveManagementDataLoader;
