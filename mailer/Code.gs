// Google Apps Script web app: sends the bookshop's emails from your own Gmail account.
// The Worker calls it with a secret key. Setup steps: see README.md in this folder.

// biome-ignore lint/correctness/noUnusedVariables: Google calls it for every request.
function doPost(e) {
  try {
    const expected = PropertiesService.getScriptProperties().getProperty('MAIL_KEY');
    const mail = JSON.parse(e.postData.contents);
    if (!expected || mail.key !== expected) return reply({ ok: false, error: 'bad_key' });
    const options = { name: 'PhilaBooks' };
    if (mail.html) options.htmlBody = mail.html;
    MailApp.sendEmail(mail.to, mail.subject, mail.text, options);
    return reply({ ok: true });
  } catch (error) {
    return reply({ ok: false, error: String(error) });
  }
}

function reply(body) {
  return ContentService.createTextOutput(JSON.stringify(body)).setMimeType(
    ContentService.MimeType.JSON,
  );
}

/** Run this once from the editor: it asks for permission and sends you a test email. */
// biome-ignore lint/correctness/noUnusedVariables: started by hand from the editor.
function testMail() {
  MailApp.sendEmail(
    Session.getEffectiveUser().getEmail(),
    'Test PhilaBooks',
    'Emailul funcționează.',
  );
}
