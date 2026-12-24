# JNV West Champaran Alumni Memory Book

A mobile-friendly alumni meet registration page. Alumni can scan a QR code, share their details and a memory, and have their entries saved to a Google Sheet.

## Features

- Hindi and English field labels, large touch targets, and reduced-motion support.
- Entries are queued in the browser and retried on slow or interrupted connections.
- A Google Apps Script validates submissions and adds them to a sheet.
- A honeypot, a 600-entry limit, and spreadsheet formula escaping provide basic protection against unwanted input.

## How it works

The Next.js app is statically exported. The browser sends each entry directly to a Google Apps Script web app, which writes it to a bound Google Sheet. A pending entry is stored in browser local storage where available and retried when the page is reopened or the device comes online. If storage is unavailable, the queue exists only in memory and will be lost when the page closes. Clearing browser data also removes pending entries. A retry after a timeout can produce a duplicate row.

## Requirements

- Node.js 20.9 or newer and npm
- A Google account with access to Google Sheets and Apps Script

## Set up the backend

1. Create a Google Sheet and name one of its tabs `Alumni`.
2. Add these headings to the first row, in order:

   `Time, Name, Year, Mobile, Profession, City, Father, Email, Address, Memory`

3. In the sheet, open **Extensions > Apps Script** and replace the script with the contents of `apps-script/Code.gs`. Save the project.
4. Select **Deploy > New deployment > Web app**. Choose **Execute as: Me** and **Who has access: Anyone**. Authorize the requested permissions.
5. Copy the deployed web app URL ending in `/exec`. When changing the script later, update the deployment to use the new version.

## Run locally

```bash
npm ci
```

Copy `.env.example` to `.env.local` and set:

```dotenv
NEXT_PUBLIC_SCRIPT_URL=https://script.google.com/macros/s/YOUR_DEPLOYMENT_ID/exec
```

Then start the development server:

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000). Submit a test entry and check that it appears in the sheet.

## Build and deploy

```bash
npm run build
```

The static site is generated in `out/`. To deploy on Vercel, import the repository, set `NEXT_PUBLIC_SCRIPT_URL` in the project environment variables, and deploy. The URL is included in the client-side build, so rebuild and redeploy after changing it. Share the deployed site URL or create a QR code pointing to it.

## Privacy and operational notes

- The form collects personal contact information. Restrict access to the Google Sheet and share it only with authorized organizers. Do not commit real entries or sheet exports.
- The Apps Script URL is public and is not a secret. Anyone with the URL can submit data; validation and the honeypot do not prevent abuse. Close access to the deployment when it is no longer needed.
- The script accepts up to 600 data rows. Once full, the page directs attendees to the help desk.
- Pending entries remain on the device until sent, rejected, or browser data is cleared. Browser storage and network delivery are not guaranteed.

## Project structure

| Path | Purpose |
| --- | --- |
| `app/` | Registration page, layout, and styles |
| `lib/queue.ts` | Browser-side submission queue and retries |
| `apps-script/Code.gs` | Google Sheets submission endpoint |
| `public/` | Static assets |
