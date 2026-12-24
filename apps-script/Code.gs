const FIELDS = ['name', 'year', 'mobile', 'profession', 'city',
  'father', 'email', 'address', 'memory'];
const MAX_ROWS = 600;

function reply(text) {
  return ContentService.createTextOutput(text);
}

// Stops typed text from being run as a spreadsheet formula
function clean(v) {
  return String(v || '').trim().slice(0, 500).replace(/^[=+\-@]/, "'$&");
}

function doPost(e) {
  let d;
  try {
    d = JSON.parse(e.postData.contents);
  } catch (err) {
    return reply('rejected');
  }
  if (!d) return reply('rejected');
  if (d.website) return reply('ok'); // honeypot: hidden field only bots fill

  const year = Number(d.year);
  if (!clean(d.name) || !/^[6-9]\d{9}$/.test(d.mobile) ||
      !(year >= 1982 && year <= new Date().getFullYear())) {
    return reply('rejected');
  }

  const lock = LockService.getScriptLock();
  if (!lock.tryLock(20000)) return reply('busy');
  try {
    const sheet = SpreadsheetApp.getActive().getSheetByName('Alumni');
    if (sheet.getLastRow() > MAX_ROWS) return reply('full');
    sheet.appendRow([new Date(), ...FIELDS.map(k => clean(d[k]))]);
    SpreadsheetApp.flush(); // write before releasing the lock
    return reply('ok');
  } finally {
    lock.releaseLock();
  }
}
