# mailer

A tiny Google Apps Script that sends the login codes and the two-week report from your own Gmail
account. Free, no domain needed, about 100 recipients a day. The Worker calls it with a secret key.

Setup (once, about 10 minutes, in the browser):

1. Open <https://script.google.com> with the Gmail account that should send the emails.
   Choose **New project** and name it `Librăria mailer`.
2. Delete the sample code, paste the contents of `Code.gs` and save.
3. **Project Settings** (gear icon) → **Script Properties** → add `MAIL_KEY` with a random string of
   at least 32 characters from your password manager. Keep it: the Worker needs the same value.
4. Back in the editor choose the function `testMail` and press **Run**. Google asks for permission
   to send email as you. It warns that the app is not verified, because it is your own private
   script: **Advanced** → **Go to Librăria mailer**. A test email must arrive.
5. **Deploy** → **New deployment** → type **Web app**. _Execute as_: **Me**.
   _Who has access_: **Anyone**. (Requests without the key are refused.)
6. Copy the URL that ends in `/exec`. It is the Worker secret `MAIL_URL`; the key is `MAIL_KEY`.

After changing the code: **Deploy** → **Manage deployments** → edit → **New version**. The URL stays
the same. Never commit the URL or the key.
