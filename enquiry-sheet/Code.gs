/**
 * Swift IT Software – save website chatbot conversations to this Google Sheet.
 *
 * Paste this whole file into Extensions → Apps Script of your Google Sheet,
 * then deploy it as a Web app (steps in README.md).
 *
 * One row per conversation, with the Name, Mobile and Purpose the bot asks for.
 * The row is updated while the visitor keeps chatting,
 * and you get one email when a new conversation is saved, plus another one
 * when the visitor shares a phone number or email.
 */

const SHEET_NAME = 'Chat Enquiries';
const NOTIFY_EMAIL = 'Swiftitsoftware@gmail.com';   // leave '' to switch emails off
const HEADERS = ['Chat ID', 'Started', 'Last message', 'Name', 'Mobile', 'Purpose of enquiry', 'Email',
                 'Visitor messages', 'First question', 'Page', 'Device', 'Conversation', 'Status'];

function doPost(e) {
  try {
    const data = JSON.parse((e && e.postData && e.postData.contents) || '{}');
    const chatId = clean_(data.chatId, 40);
    const messages = Array.isArray(data.messages) ? data.messages.slice(-100) : [];
    if (!/^C[A-Z0-9]{6,30}$/.test(chatId) || !messages.length) return json_({ ok: false, error: 'invalid' });

    const visitorLines = messages.filter(m => m && m.who === 'Visitor').map(m => clean_(m.text, 1500));
    if (!visitorLines.length) return json_({ ok: false, error: 'no visitor messages' });

    const lead = data.lead || {};
    const allVisitorText = visitorLines.join('\n');
    const phone = clean_(lead.phone, 25) || (allVisitorText.match(/\+?\d[\d\s-]{8,14}\d/) || [''])[0].trim();
    const email = clean_(lead.email, 100) || (allVisitorText.match(/[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}/) || [''])[0];
    const name = clean_(lead.name, 80);
    const purpose = clean_(lead.purpose, 200);
    const conversation = messages.map(m => {
      const time = m.at ? Utilities.formatDate(new Date(m.at), Session.getScriptTimeZone(), 'HH:mm') : '';
      return '[' + time + '] ' + (m.who === 'Visitor' ? 'Visitor' : 'Bot') + ': ' + clean_(m.text, 1500);
    }).join('\n');
    const lastAt = messages[messages.length - 1].at ? new Date(messages[messages.length - 1].at) : new Date();

    const lock = LockService.getScriptLock();
    lock.waitLock(15000);
    let isNew = false, contactIsNew = false;
    try {
      const sheet = getSheet_();
      const found = sheet.getRange('A:A').createTextFinder(chatId).matchEntireCell(true).findNext();
      const row = [
        chatId,
        data.started ? new Date(data.started) : new Date(),
        lastAt,
        safe_(name),
        safe_(phone),
        safe_(purpose),
        safe_(email),
        visitorLines.length,
        safe_(visitorLines[0].slice(0, 200)),
        safe_(clean_(data.page, 300)),
        safe_(clean_(data.device, 20)),
        safe_(conversation.slice(0, 45000)),
      ];
      if (found) {
        const r = found.getRow();
        const old = sheet.getRange(r, 5, 1, 3).getValues()[0];   // Mobile, Purpose, Email already saved?
        contactIsNew = !!(phone || email) && !old[0] && !old[2];
        sheet.getRange(r, 1, 1, row.length).setValues([row]);   // keeps your Status column
      } else {
        isNew = true;
        contactIsNew = !!(phone || email);
        row.push('New');
        sheet.appendRow(row);
      }
    } finally {
      lock.releaseLock();
    }

    if (NOTIFY_EMAIL && (isNew || contactIsNew)) {
      const subject = (contactIsNew ? '📞 Website lead' : '💬 New website chat') +
        (name ? ' – ' + name : '') + (phone ? ' – ' + phone : email ? ' – ' + email : '') +
        ' – ' + (purpose || visitorLines[0]).slice(0, 60);
      MailApp.sendEmail({
        to: NOTIFY_EMAIL,
        subject: subject,
        body: 'Name: ' + (name || '-') + '\nMobile: ' + (phone || '-') + '\nPurpose: ' + (purpose || '-') +
              '\nEmail: ' + (email || '-') +
              '\nPage: ' + clean_(data.page, 300) + '\nDevice: ' + clean_(data.device, 20) +
              '\n\n' + conversation +
              '\n\nAll chats: ' + SpreadsheetApp.getActiveSpreadsheet().getUrl(),
      });
    }
    return json_({ ok: true, chatId: chatId, isNew: isNew });
  } catch (err) {
    console.error(err);
    return json_({ ok: false, error: 'server error' });
  }
}

// Opening the web app URL in a browser shows this – handy to check it is running.
function doGet() {
  return json_({ ok: true, message: 'Swift chatbot enquiry saver is running.' });
}

function getSheet_() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  let sheet = ss.getSheetByName(SHEET_NAME);
  if (!sheet) {
    sheet = ss.insertSheet(SHEET_NAME);
    sheet.appendRow(HEADERS);
    sheet.setFrozenRows(1);
    sheet.getRange(1, 1, 1, HEADERS.length).setFontWeight('bold').setBackground('#1d2a4d').setFontColor('#ffffff');
    sheet.setColumnWidth(6, 200);
    sheet.setColumnWidth(9, 260);
    sheet.setColumnWidth(12, 500);
    sheet.getRange('B:C').setNumberFormat('dd-mmm-yyyy hh:mm');
    sheet.getRange('L:L').setWrap(true);
  }
  return sheet;
}

function clean_(value, max) {
  return String(value == null ? '' : value).replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F]/g, '').trim().slice(0, max);
}

// Stop text like "=HYPERLINK(...)" or "+91..." from being read as a formula.
function safe_(value) {
  return /^[=+\-@]/.test(value) ? "'" + value : value;
}

function json_(obj) {
  return ContentService.createTextOutput(JSON.stringify(obj)).setMimeType(ContentService.MimeType.JSON);
}
