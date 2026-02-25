const { parentPort, workerData } = require('worker_threads');
const fs = require('fs');
const path = require('path');
const XLSX = require('xlsx');
const { parse } = require('csv-parse/sync');

function normalizeKey(str) {
  if (typeof str !== 'string') return '';
  return str.trim().toLowerCase().replace(/\s+/g, ' ').replace(/\s/g, '_');
}

function parseXLSX(filePath) {
  const workbook = XLSX.readFile(filePath);
  const sheetName = workbook.SheetNames[0];
  const sheet = workbook.Sheets[sheetName];
  const rows = XLSX.utils.sheet_to_json(sheet, { defval: '', raw: false });
  return rows;
}

function parseCSV(filePath) {
  const content = fs.readFileSync(filePath, 'utf-8');
  const rows = parse(content, { columns: true, skip_empty_lines: true, trim: true });
  return rows;
}

function mapRowToSchema(row) {
  const keyMap = {};
  Object.keys(row).forEach(k => { keyMap[normalizeKey(k)] = k; });

  const get = (...aliases) => {
    for (const a of aliases) {
      const v = row[keyMap[normalizeKey(a)]];
      if (v !== undefined && v !== null && String(v).trim() !== '') return String(v).trim();
    }
    return null;
  };

  const parseDate = (val) => {
    if (!val) return null;
    const d = new Date(val);
    return isNaN(d.getTime()) ? null : d;
  };

  return {
    agentName: get('agent name', 'agentname', 'agent'),
    firstName: get('first name', 'firstname', 'first name'),
    dob: parseDate(get('dob', 'date of birth', 'dateofbirth')),
    address: get('address'),
    phoneNumber: get('phone number', 'phonenumber', 'phone'),
    state: get('state'),
    zipCode: get('zip code', 'zipcode', 'zip'),
    email: get('email'),
    gender: get('gender'),
    userType: get('user type', 'usertype', 'userType'),
    accountName: get('account name', 'accountname', 'account'),
    category_name: get('category_name', 'category name', 'lob', 'policy category'),
    company_name: get('company_name', 'company name', 'carrier', 'company'),
    policyNumber: get('policy number', 'policynumber', 'policy number'),
    policyStartDate: parseDate(get('policy start date', 'policystartdate', 'start date')),
    policyEndDate: parseDate(get('policy end date', 'policyenddate', 'end date'))
  };
}

try {
  const { filePath } = workerData;
  if (!filePath || !fs.existsSync(filePath)) {
    parentPort.postMessage({ error: 'File not found', rows: [] });
    return;
  }

  const ext = path.extname(filePath).toLowerCase();
  let rows;

  if (ext === '.xlsx' || ext === '.xls') {
    rows = parseXLSX(filePath);
  } else if (ext === '.csv') {
    rows = parseCSV(filePath);
  } else {
    parentPort.postMessage({ error: 'Unsupported format. Use .xlsx or .csv', rows: [] });
    return;
  }

  const mapped = rows.map(row => mapRowToSchema(row));
  parentPort.postMessage({ error: null, rows: mapped });
} catch (err) {
  parentPort.postMessage({ error: err.message, rows: [] });
}
