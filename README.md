# GST Invoice Pro — Google Drive Integration

This application is a stateless GST Invoice Generator (`index.html`) enhanced with a lightweight Node.js/Express backend (`server.js`) that uses **Google Drive API v3** as its storage, indexing, and repeat-customer lookup layer—without requiring any external database.

## Architecture Overview

- **Frontend (`index.html`, `drive-integration.css`, `drive-integration.js`)**:
  - Generates A4 PDFs client-side via `html2pdf.js`.
  - Automatically uploads the generated PDF and a companion structured `.json` payload to Google Drive when **Download PDF** is used (when Drive is connected and auto-upload is enabled). The separate **Save to Drive** action uploads without downloading.
  - Provides an in-app **Invoices Explorer** drawer to search, filter, preview (embedded PDF viewer), download, or reload past invoices.
  - Provides a **Load Existing Customer (Google Drive)** autofill selector in the Customer Details section.
- **Backend (`server.js`, `services/googleDriveService.js`)**:
  - Supports **OAuth 2.0** (`https://www.googleapis.com/auth/drive.file` least-privilege scope, with AES-256-GCM encrypted HTTP-only session cookies) or **Service Account** mode.
  - Deduplicates `Invoices` and per-customer folders before creation.
  - Attaches searchable `properties` and `appProperties` (`customerName`, `customerEmail`, `customerPhone`, `invoiceNumber`, `invoiceDate`, `totalAmount`, `invoiceType`).
  - Handles pagination (`nextPageToken`), selective `fields`, and exponential backoff on Drive rate limits (`429` / `403 rateLimitExceeded`).
  - Falls back to `pdf-parse` text extraction for legacy PDFs that lack a companion `.json` file.

### Drive API routes

- `GET /api/auth/status`, `GET /api/auth/login`, `GET /api/auth/callback`, `POST /api/auth/logout`
- `POST /api/drive/invoices` uploads the PDF and structured companion JSON.
- `GET /api/drive/invoices` searches with customer, invoice number, date, text, and page-token filters.
- `GET /api/drive/customers` lists customer folders; `GET /api/drive/customers/:folderId/latest` loads the latest structured invoice or falls back to PDF text extraction.
- `GET /api/drive/files/:fileId/content` streams a PDF for in-app preview or download.

Customer folder, invoice-number, and exact-day filters use Drive `q` searches over folder names and `appProperties`. Date ranges are applied against `invoiceDate` metadata while paging through Drive results because custom-property searches support exact-value matching rather than ordered date comparisons ([Drive query terms](https://developers.google.com/workspace/drive/api/guides/ref-search-terms#file-specific_query_terms)).

The server binds to `127.0.0.1` by default. Keep the service-account mode on a trusted machine/network; if you expose the app to other users or the public internet, put it behind HTTPS and an access-control layer. Do not put service-account keys inside a public web root or commit them.

---

## Google Cloud Console Setup

1. Go to the [Google Cloud Console](https://console.cloud.google.com/).
2. Create a new project (or select an existing project).
3. Navigate to **APIs & Services → Library**, search for **Google Drive API**, and click **Enable**.

### Option A: User-Owned Google Drive (OAuth 2.0 — Recommended)
1. Go to **APIs & Services → OAuth consent screen**:
   - Choose **External** (or **Internal** for Google Workspace).
   - Fill in App Name (e.g., `GST Invoice Pro`) and support email.
   - Add scope: `https://www.googleapis.com/auth/drive.file` (and `userinfo.email`).
   - If in **Testing** mode, add your Google account(s) under **Test users**.
2. Go to **APIs & Services → Credentials → Create Credentials → OAuth client ID**:
   - Application type: **Web application**
   - Authorized JavaScript origins: `http://localhost:3000`
   - Authorized redirect URIs: `http://localhost:3000/api/auth/callback`
3. Copy the **Client ID** and **Client Secret** into `.env`.

### Option B: Single Company Drive (Service Account)
1. Go to **APIs & Services → Credentials → Create Credentials → Service account**.
2. Create a JSON key and save it as `service-account.json` (do not commit this file).
3. Share your target `Invoices` folder (or Shared Drive) in Google Drive with the Service Account's `client_email` as **Editor**.
4. Set `GOOGLE_AUTH_MODE=service_account`, `GOOGLE_SERVICE_ACCOUNT_KEY_PATH=./service-account.json`, and `GOOGLE_DRIVE_ROOT_FOLDER_ID=<your-folder-id>` in `.env`.

Service accounts cannot create files in a regular user's **My Drive** because they do not have storage quota. Use a Shared Drive for the target folder, or configure Google Workspace domain-wide delegation and set `GOOGLE_IMPERSONATE_USER_EMAIL=<user@your-company.com>` so uploads use that user's My Drive quota. For personal Google accounts, use OAuth2 mode instead.

---

## Local Setup & Running

Requires Node.js 22 or later.

1. Copy `.env.example` to `.env` and fill in your credentials:
   ```bash
   cp .env.example .env
   ```
2. Install dependencies:
   ```bash
   npm install
   ```
3. Start the server:
   ```bash
   npm start
   ```
4. Open `http://localhost:3000` in your browser and click **Connect Drive**.

For a production OAuth deployment, use an HTTPS `APP_BASE_URL` and matching `GOOGLE_REDIRECT_URI`, set `NODE_ENV=production`, and replace `SESSION_SECRET` with a random value of at least 32 characters. Add the deployment URL as an authorized origin and callback in Google Cloud Console.
