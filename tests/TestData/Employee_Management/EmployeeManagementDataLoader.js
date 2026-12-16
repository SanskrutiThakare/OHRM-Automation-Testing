const path = require('node:path');
const ExcelJS = require('exceljs');

const workbookCache = new Map();

function normalizeValue(value) {
  if (value instanceof Date) {
    const day = String(value.getDate()).padStart(2, '0');
    const month = value.toLocaleString('en-GB', { month: 'short' });
    return `${day} ${month} ${value.getFullYear()}`;
  }
  if (value && typeof value === 'object' && 'text' in value) return String(value.text);
  return value == null ? '' : String(value).trim();
}

async function workbookFor(fileName) {
  if (path.basename(fileName) !== fileName) {
    throw new Error(`Employee test data file must be a name in this directory: "${fileName}".`);
  }

  const filePath = path.join(__dirname, fileName);
  if (!workbookCache.has(filePath)) {
    const workbookPromise = (async () => {
      const workbook = new ExcelJS.Workbook();
      await workbook.xlsx.readFile(filePath);
      return workbook;
    })();
    workbookCache.set(filePath, workbookPromise);
  }
  return workbookCache.get(filePath);
}

async function readCell({ fileName, sheetName, field, cellRef }) {
  if (![fileName, sheetName, field, cellRef].every((value) => typeof value === 'string' && value.trim())) {
    throw new Error('Each Excel data row must provide fileName, sheetName, field and cellRef.');
  }

  const workbook = await workbookFor(fileName);
  const worksheet = workbook.getWorksheet(sheetName);
  if (!worksheet) {
    throw new Error(`Worksheet "${sheetName}" was not found in workbook "${fileName}".`);
  }

  const address = cellRef.trim().toUpperCase();
  const coordinates = address.match(/^([A-Z]+)(\d+)$/);
  if (!coordinates) throw new Error(`Invalid Excel cell reference "${address}".`);
  const column = [...coordinates[1]].reduce(
    (number, letter) => number * 26 + letter.charCodeAt(0) - 64,
    0
  );
  const row = Number(coordinates[2]);
  if (row > worksheet.rowCount || column > worksheet.columnCount) {
    throw new Error(`Cell ${address} does not exist in worksheet "${sheetName}".`);
  }

  const value = normalizeValue(worksheet.getCell(address).value);
  if (!value) throw new Error(`The required field "${field}" is blank in cell ${address}.`);
  return value;
}

async function readTable(rows) {
  if (!Array.isArray(rows) || !rows.length) {
    throw new Error('The Excel data table must contain at least one row.');
  }

  const values = {};
  for (const row of rows) {
    if (Object.prototype.hasOwnProperty.call(values, row.field)) {
      throw new Error(`The Excel data table contains duplicate field "${row.field}".`);
    }
    values[row.field] = await readCell(row);
  }
  return values;
}

module.exports = { readCell, readTable };
