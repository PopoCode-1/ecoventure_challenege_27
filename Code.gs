/**
 * Penn EcoVenture Challenge: application receiver.
 * Paste into Extensions > Apps Script of the Google Sheet that should hold
 * applications, run setup() once, then Deploy > New deployment > Web app
 * (Execute as: Me, Who has access: Anyone). Put the /exec URL into index.html.
 */

const SHEET_NAME = 'Applications';
const FOLDER_NAME = 'EcoVenture Challenge - PDF submissions';
const MAX_MEMBERS = 5;
const MAX_BYTES = 10 * 1024 * 1024;

function headers_() {
  const h = ['Submitted at', 'Reference', 'Project name', 'Level', 'School', 'Team size'];
  for (let i = 1; i <= MAX_MEMBERS; i++) {
    h.push(`Member ${i} name`, `Member ${i} email`, `Member ${i} phone`);
  }
  return h.concat(['PDF link', 'PDF file name']);
}

/** Run once from the editor: creates the tab, headers and Drive folder, and authorizes the script. */
function setup() {
  getSheet_();
  const folder = getFolder_();
  Logger.log('Ready. PDFs go to: ' + folder.getUrl());
}

function doGet() {
  return json_({ ok: true, service: 'EcoVenture applications' });
}

function doPost(e) {
  try {
    const d = JSON.parse(e.postData.contents);
    const clean = (v, max) => String(v == null ? '' : v).trim().slice(0, max || 200);

    const project = clean(d.project, 120);
    const level = clean(d.level, 20);
    const school = clean(d.school, 150);
    if (!project) throw new Error('Project name is missing.');
    if (['High school', 'College'].indexOf(level) < 0) throw new Error('Choose high school or college.');
    if (!school) throw new Error('School name is missing.');

    const members = (Array.isArray(d.members) ? d.members : []).slice(0, MAX_MEMBERS).map(m => ({
      name: clean(m && m.name, 120), email: clean(m && m.email, 120), phone: clean(m && m.phone, 30)
    }));
    if (!members.length) throw new Error('Add at least one team member.');
    members.forEach((m, i) => {
      if (!m.name || !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(m.email) || m.phone.replace(/\D/g, '').length < 7) {
        throw new Error(`Member ${i + 1} is missing a name, valid email or phone number.`);
      }
    });

    if (!d.pdf || !d.pdf.data) throw new Error('The PDF is missing.');
    const bytes = Utilities.base64Decode(d.pdf.data);
    if (bytes.length > MAX_BYTES) throw new Error('The PDF is larger than 10 MB.');
    // Every PDF starts with "%PDF"
    if (!(bytes[0] === 37 && bytes[1] === 80 && bytes[2] === 68 && bytes[3] === 70)) {
      throw new Error('That file is not a valid PDF.');
    }

    const lock = LockService.getScriptLock();
    lock.waitLock(30000);
    try {
      const sheet = getSheet_();
      const ref = 'EVC-' + String(sheet.getLastRow()).padStart(4, '0');
      const safe = s => s.replace(/[\\/:*?"<>|]+/g, '-');
      const fileName = `${ref} - ${safe(project)} - ${safe(school)}.pdf`.slice(0, 200);
      const file = getFolder_().createFile(Utilities.newBlob(bytes, 'application/pdf', fileName));

      const row = [new Date(), ref, project, level, school, members.length];
      for (let i = 0; i < MAX_MEMBERS; i++) {
        const m = members[i] || { name: '', email: '', phone: '' };
        row.push(m.name, m.email, m.phone);
      }
      row.push(file.getUrl(), clean(d.pdf.name, 200));
      sheet.appendRow(row.map(text_));
      return json_({ ok: true, id: ref });
    } finally {
      lock.releaseLock();
    }
  } catch (err) {
    return json_({ ok: false, error: String((err && err.message) || err) });
  }
}

// Store text as text: stops formulas being injected and keeps "+1 ..." phone numbers intact.
function text_(v) {
  return (typeof v === 'string' && /^[=+\-@]/.test(v)) ? "'" + v : v;
}

function getSheet_() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  let sh = ss.getSheetByName(SHEET_NAME);
  if (!sh) sh = ss.insertSheet(SHEET_NAME);
  if (sh.getLastRow() === 0) {
    const h = headers_();
    sh.appendRow(h);
    sh.getRange(1, 1, 1, h.length).setFontWeight('bold').setBackground('#1f5fe0').setFontColor('#ffffff');
    sh.setFrozenRows(1);
  }
  return sh;
}

function getFolder_() {
  const props = PropertiesService.getScriptProperties();
  const id = props.getProperty('FOLDER_ID');
  if (id) {
    try { return DriveApp.getFolderById(id); } catch (e) { /* folder deleted: make a new one */ }
  }
  const folder = DriveApp.createFolder(FOLDER_NAME);
  props.setProperty('FOLDER_ID', folder.getId());
  return folder;
}

function json_(o) {
  return ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON);
}
