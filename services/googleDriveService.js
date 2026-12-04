const fs = require('fs');
const path = require('path');
const { Readable } = require('stream');
const { google } = require('googleapis');
const pdfParse = require('pdf-parse');

const DRIVE_SCOPE = 'https://www.googleapis.com/auth/drive';
const FOLDER_MIME = 'application/vnd.google-apps.folder';
const PDF_MIME = 'application/pdf';
const JSON_MIME = 'application/json';
const APP_TAG = 'gst-invoice-pro';

const FILE_FIELDS =
  'id, name, mimeType, createdTime, modifiedTime, webViewLink, webContentLink, parents, properties, appProperties, size';
const LIST_FIELDS = `nextPageToken, files(${FILE_FIELDS})`;

/**
 * Escapes single quotes and backslashes for Google Drive query (`q`) strings.
 */
function escapeDriveQuery(value) {
  return String(value || '')
    .replace(/\\/g, '\\\\')
    .replace(/'/g, "\\'");
}

/**
 * Sanitizes a folder or file name for Google Drive.
 */
function sanitizeDriveName(name, fallback = 'Unnamed') {
  const cleaned = String(name || '')
    .replace(/[<>:"/\\|?*\x00-\x1F]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
  return cleaned.slice(0, 120) || fallback;
}

/**
 * Truncates a string so key + value fits within Google Drive's 124-byte UTF-8 property limit.
 */
function truncateProperty(key, value) {
  const keyBytes = Buffer.byteLength(String(key), 'utf8');
  const maxValBytes = Math.max(0, 120 - keyBytes);
  let str = String(value ?? '').trim();
  while (Buffer.byteLength(str, 'utf8') > maxValBytes && str.length > 0) {
    str = str.slice(0, -1);
  }
  return str;
}

/**
 * Builds sanitized Drive properties/appProperties object.
 */
function buildDriveProperties(raw) {
  const out = {};
  for (const [k, v] of Object.entries(raw || {})) {
    if (v === undefined || v === null || v === '') continue;
    out[k] = truncateProperty(k, v);
  }
  return out;
}

/**
 * Executes a Google Drive API call with exponential backoff on rate limits (429 / 403 rateLimitExceeded).
 */
async function withDriveRetry(fn, maxRetries = 4) {
  let attempt = 0;
  while (true) {
    try {
      return await fn();
    } catch (err) {
      const status = err?.code || err?.status || err?.response?.status;
      const reason =
        err?.errors?.[0]?.reason ||
        err?.response?.data?.error?.errors?.[0]?.reason ||
        '';
      const isRateLimit =
        status === 429 ||
        (status === 403 &&
          (reason === 'rateLimitExceeded' ||
            reason === 'userRateLimitExceeded' ||
            reason === 'quotaExceeded'));
      const isTransient = status >= 500 && status < 600;

      if ((isRateLimit || isTransient) && attempt < maxRetries) {
        const baseDelay = Math.pow(2, attempt) * 500;
        const jitter = Math.floor(Math.random() * 250);
        await new Promise((resolve) => setTimeout(resolve, baseDelay + jitter));
        attempt += 1;
        continue;
      }
      throw err;
    }
  }
}

/**
 * Creates an OAuth2 client from environment variables.
 */
function createOAuth2Client() {
  const clientId = process.env.GOOGLE_CLIENT_ID;
  const clientSecret = process.env.GOOGLE_CLIENT_SECRET;
  const redirectUri =
    process.env.GOOGLE_REDIRECT_URI ||
    `${process.env.APP_BASE_URL || 'http://localhost:3000'}/api/auth/callback`;

  if (!clientId || !clientSecret) {
    throw new Error(
      'Missing GOOGLE_CLIENT_ID or GOOGLE_CLIENT_SECRET in environment variables.'
    );
  }

  return new google.auth.OAuth2(clientId, clientSecret, redirectUri);
}

/**
 * Generates the Google OAuth 2.0 consent URL using least-privilege drive.file scope.
 */
function getOAuthAuthUrl(state) {
  const oauth2Client = createOAuth2Client();
  return oauth2Client.generateAuthUrl({
    access_type: 'offline',
    prompt: 'consent',
    scope: [DRIVE_SCOPE, 'https://www.googleapis.com/auth/userinfo.email'],
    state: state || undefined,
  });
}

/**
 * Exchanges authorization code for OAuth2 tokens.
 */
async function exchangeCodeForTokens(code) {
  const oauth2Client = createOAuth2Client();
  const { tokens } = await oauth2Client.getToken(code);
  oauth2Client.setCredentials(tokens);

  let email = null;
  try {
    const oauth2 = google.oauth2({ version: 'v2', auth: oauth2Client });
    const userInfo = await oauth2.userinfo.get();
    email = userInfo?.data?.email || null;
  } catch {
    // Non-fatal if userinfo scope wasn't granted
  }

  return { tokens, email };
}

/**
 * Returns an authenticated Google Drive v3 client for either Service Account or OAuth2 tokens.
 */
function getDriveClient(oauthTokens = null) {
  const authMode = (process.env.GOOGLE_AUTH_MODE || 'oauth2').toLowerCase();

  if (authMode === 'service_account') {
    let credentials = null;
    if (process.env.GOOGLE_SERVICE_ACCOUNT_JSON) {
      credentials = JSON.parse(process.env.GOOGLE_SERVICE_ACCOUNT_JSON);
    } else if (process.env.GOOGLE_SERVICE_ACCOUNT_KEY_PATH) {
      const keyPath = path.resolve(__dirname, '..', process.env.GOOGLE_SERVICE_ACCOUNT_KEY_PATH);
      credentials = JSON.parse(fs.readFileSync(keyPath, 'utf8'));
    } else {
      throw new Error(
        'GOOGLE_AUTH_MODE=service_account requires GOOGLE_SERVICE_ACCOUNT_KEY_PATH or GOOGLE_SERVICE_ACCOUNT_JSON.'
      );
    }

    const auth = new google.auth.GoogleAuth({
      credentials,
      scopes: [DRIVE_SCOPE],
    });
    return {
      drive: google.drive({ version: 'v3', auth }),
      authMode: 'service_account',
      oauth2Client: null,
    };
  }

  if (!oauthTokens || (!oauthTokens.access_token && !oauthTokens.refresh_token)) {
    const err = new Error('Google Drive is not connected. Please sign in with Google.');
    err.statusCode = 401;
    throw err;
  }

  const oauth2Client = createOAuth2Client();
  oauth2Client.setCredentials(oauthTokens);
  return {
    drive: google.drive({ version: 'v3', auth: oauth2Client }),
    authMode: 'oauth2',
    oauth2Client,
  };
}

/**
 * Lists all pages of a Drive files.list query.
 */
async function listAllFiles(drive, q, extraParams = {}) {
  const results = [];
  let pageToken = undefined;

  do {
    const res = await withDriveRetry(() =>
      drive.files.list({
        q,
        fields: LIST_FIELDS,
        pageSize: extraParams.pageSize || 100,
        pageToken,
        orderBy: extraParams.orderBy || 'modifiedTime desc',
        supportsAllDrives: true,
        includeItemsFromAllDrives: true,
      })
    );
    if (res.data?.files?.length) {
      results.push(...res.data.files);
    }
    pageToken = res.data?.nextPageToken || undefined;
  } while (pageToken && !extraParams.singlePage);

  return results;
}

/**
 * Finds a folder by exact name under an optional parentId, or creates it if missing (deduplicated).
 */
async function ensureFolder(drive, folderName, parentId = null) {
  const safeName = sanitizeDriveName(folderName, 'Folder');
  const clauses = [
    `mimeType = '${FOLDER_MIME}'`,
    'trashed = false',
    `name = '${escapeDriveQuery(safeName)}'`,
  ];
  if (parentId) {
    clauses.push(`'${escapeDriveQuery(parentId)}' in parents`);
  } else {
    clauses.push(`'root' in parents`);
  }

  const existing = await listAllFiles(drive, clauses.join(' and '), {
    pageSize: 10,
    singlePage: true,
  });

  if (existing.length > 0) {
    return existing[0];
  }

  const requestBody = {
    name: safeName,
    mimeType: FOLDER_MIME,
    appProperties: buildDriveProperties({
      appRoot: APP_TAG,
      docKind: parentId ? 'customer_folder' : 'root_folder',
    }),
  };
  if (parentId) {
    requestBody.parents = [parentId];
  }

  const created = await withDriveRetry(() =>
    drive.files.create({
      requestBody,
      fields: FILE_FIELDS,
      supportsAllDrives: true,
    })
  );

  return created.data;
}

/**
 * Ensures the root "Invoices" folder exists (or uses GOOGLE_DRIVE_ROOT_FOLDER_ID if configured).
 */
async function ensureRootInvoicesFolder(drive) {
  const pinnedId = (process.env.GOOGLE_DRIVE_ROOT_FOLDER_ID || '').trim();
  if (pinnedId) {
    const res = await withDriveRetry(() =>
      drive.files.get({
        fileId: pinnedId,
        fields: FILE_FIELDS,
        supportsAllDrives: true,
      })
    );
    if (res.data?.mimeType !== FOLDER_MIME) {
      throw new Error('GOOGLE_DRIVE_ROOT_FOLDER_ID must refer to a Google Drive folder.');
    }
    return res.data;
  }

  const rootName = (process.env.GOOGLE_DRIVE_ROOT_FOLDER_NAME || 'Invoices').trim();
  return ensureFolder(drive, rootName, null);
}

/**
 * Uploads or updates a file in a specific Drive folder.
 */
async function upsertFileInFolder(
  drive,
  { folderId, fileName, mimeType, buffer, properties = {}, appProperties = {} }
) {
  const safeName = sanitizeDriveName(fileName, 'document');
  const q = [
    `'${escapeDriveQuery(folderId)}' in parents`,
    `name = '${escapeDriveQuery(safeName)}'`,
    'trashed = false',
  ].join(' and ');

  const existing = await listAllFiles(drive, q, { pageSize: 5, singlePage: true });
  const media = {
    mimeType,
    body: Readable.from(buffer),
  };

  if (existing.length > 0) {
    const fileId = existing[0].id;
    const updated = await withDriveRetry(() =>
      drive.files.update({
        fileId,
        requestBody: {
          name: safeName,
          properties,
          appProperties,
        },
        media,
        fields: FILE_FIELDS,
        supportsAllDrives: true,
      })
    );
    return updated.data;
  }

  const created = await withDriveRetry(() =>
    drive.files.create({
      requestBody: {
        name: safeName,
        parents: [folderId],
        properties,
        appProperties,
      },
      media,
      fields: FILE_FIELDS,
      supportsAllDrives: true,
    })
  );
  return created.data;
}

/**
 * Uploads an invoice PDF and a companion structured JSON file into Invoices/<Customer_Name>/.
 */
async function uploadInvoiceBundle(drive, { pdfBuffer, pdfFileName, invoicePayload }) {
  const rootFolder = await ensureRootInvoicesFolder(drive);
  const customerName = sanitizeDriveName(
    invoicePayload?.customer?.name || 'Walk-in Customer',
    'Walk-in Customer'
  );
  const customerFolder = await ensureFolder(drive, customerName, rootFolder.id);

  const invoiceNumber = String(invoicePayload?.invoice?.number || 'Draft').trim();
  const invoiceDate = String(invoicePayload?.invoice?.date || '').trim();
  const invoiceType = String(invoicePayload?.invoice?.type || 'tax').trim();
  const totalAmount = String(invoicePayload?.totals?.totalAmount ?? '0');
  const customerEmail = String(invoicePayload?.customer?.email || '').trim();
  const customerPhone = String(invoicePayload?.customer?.phone || '').trim();

  const sharedMeta = buildDriveProperties({
    appRoot: APP_TAG,
    customerName,
    customerEmail,
    customerPhone,
    invoiceNumber,
    invoiceDate,
    totalAmount,
    invoiceType,
  });

  const finalPdfName = pdfFileName.toLowerCase().endsWith('.pdf')
    ? pdfFileName
    : `${pdfFileName}.pdf`;

  const pdfFile = await upsertFileInFolder(drive, {
    folderId: customerFolder.id,
    fileName: finalPdfName,
    mimeType: PDF_MIME,
    buffer: pdfBuffer,
    properties: { ...sharedMeta, docKind: 'invoice_pdf' },
    appProperties: { ...sharedMeta, docKind: 'invoice_pdf' },
  });

  const baseName = finalPdfName.replace(/\.pdf$/i, '');
  const companionPayload = {
    schemaVersion: 1,
    savedAt: new Date().toISOString(),
    drivePdfFileId: pdfFile.id,
    ...invoicePayload,
  };

  const jsonFile = await upsertFileInFolder(drive, {
    folderId: customerFolder.id,
    fileName: `${baseName}.json`,
    mimeType: JSON_MIME,
    buffer: Buffer.from(JSON.stringify(companionPayload, null, 2), 'utf8'),
    properties: { ...sharedMeta, docKind: 'invoice_data', linkedPdfId: pdfFile.id },
    appProperties: { ...sharedMeta, docKind: 'invoice_data', linkedPdfId: pdfFile.id },
  });

  return {
    rootFolder,
    customerFolder,
    pdfFile,
    jsonFile,
  };
}

/**
 * Lists all customer subfolders under the root Invoices folder.
 */
async function listCustomerFolders(drive) {
  const rootFolder = await ensureRootInvoicesFolder(drive);
  const q = [
    `'${escapeDriveQuery(rootFolder.id)}' in parents`,
    `mimeType = '${FOLDER_MIME}'`,
    'trashed = false',
  ].join(' and ');

  const folders = await listAllFiles(drive, q, {
    orderBy: 'name asc',
    pageSize: 100,
  });

  return { rootFolder, folders };
}

/**
 * Searches invoices under the Invoices root folder (supports customer, invoiceNumber, date, and free-text query).
 */
async function searchInvoices(
  drive,
  { query = '', customerName = '', invoiceNumber = '', dateFrom = '', dateTo = '', pageToken = '', pageSize = 25 } = {}
) {
  const { rootFolder, folders } = await listCustomerFolders(drive);
  const customerNeedle = customerName.trim().toLowerCase();
  const targetFolders = customerNeedle
    ? folders.filter((f) => f.name.toLowerCase().includes(customerNeedle))
    : folders;

  // New invoices live in Invoices/<Customer>/, while older versions of the
  // app stored PDFs directly in the root Invoices folder. Include both layouts
  // so connecting Drive does not hide the user's existing invoice history.
  const parentClauses = targetFolders.map((f) => `'${escapeDriveQuery(f.id)}' in parents`);
  const rootParent = `'${escapeDriveQuery(rootFolder.id)}' in parents`;
  if (customerNeedle) {
    const customerEsc = escapeDriveQuery(customerName.trim());
    parentClauses.push(
      `(${rootParent} and (name contains '${customerEsc}' or fullText contains '${customerEsc}'))`
    );
  } else {
    parentClauses.push(rootParent);
  }

  if (parentClauses.length === 0) {
    return { rootFolder, files: [], nextPageToken: null };
  }

  const clauses = [
    `(${parentClauses.join(' or ')})`,
    `mimeType = '${PDF_MIME}'`,
    'trashed = false',
  ];

  if (invoiceNumber) {
    const invEsc = escapeDriveQuery(invoiceNumber.trim());
    clauses.push(
      `(appProperties has { key='invoiceNumber' and value='${invEsc}' } or name contains '${invEsc}')`
    );
  }

  // Drive can match custom-property values exactly. Date ranges are narrowed after each page
  // because Drive's appProperties query term does not support ordered comparisons.
  if (dateFrom && dateTo && dateFrom === dateTo) {
    const exactDate = escapeDriveQuery(dateFrom.trim());
    clauses.push(`appProperties has { key='invoiceDate' and value='${exactDate}' }`);
  }

  if (query) {
    const qEsc = escapeDriveQuery(query.trim());
    clauses.push(`(name contains '${qEsc}' or fullText contains '${qEsc}')`);
  }

  const res = await withDriveRetry(() =>
    drive.files.list({
      q: clauses.join(' and '),
      fields: LIST_FIELDS,
      pageSize: Math.min(Math.max(Number(pageSize) || 25, 1), 100),
      pageToken: pageToken || undefined,
      orderBy: 'modifiedTime desc',
      supportsAllDrives: true,
      includeItemsFromAllDrives: true,
    })
  );

  const folderMap = new Map(folders.map((f) => [f.id, f.name]));
  let files = (res.data?.files || []).map((file) => {
    const parentId = file.parents?.[0];
    const props = { ...(file.properties || {}), ...(file.appProperties || {}) };
    return {
      ...file,
      folderName: parentId ? folderMap.get(parentId) || props.customerName || '' : props.customerName || '',
      metadata: props,
    };
  });

  if (dateFrom || dateTo) {
    files = files.filter((f) => {
      const d = f.metadata?.invoiceDate || (f.createdTime ? f.createdTime.slice(0, 10) : '');
      if (!d) return true;
      if (dateFrom && d < dateFrom) return false;
      if (dateTo && d > dateTo) return false;
      return true;
    });
  }

  return {
    rootFolder,
    files,
    nextPageToken: res.data?.nextPageToken || null,
  };
}

/**
 * Downloads a file from Drive as a Buffer.
 */
async function downloadFileBuffer(drive, fileId) {
  const meta = await withDriveRetry(() =>
    drive.files.get({
      fileId,
      fields: FILE_FIELDS,
      supportsAllDrives: true,
    })
  );

  const res = await withDriveRetry(() =>
    drive.files.get(
      { fileId, alt: 'media', supportsAllDrives: true },
      { responseType: 'arraybuffer' }
    )
  );

  return {
    meta: meta.data,
    buffer: Buffer.from(res.data),
  };
}

/**
 * Best-effort fallback parser for legacy PDFs that do not have a companion .json file.
 */
function parseLegacyInvoicePdfText(text, fallbackCustomerName = '') {
  const lines = String(text || '')
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean);

  const joined = lines.join('\n');
  const invNoMatch = joined.match(/(?:Invoice\s*No|Receipt\s*No|Bill\s*No|Proforma\s*No)\s*[:\-]?\s*([A-Za-z0-9\/\-_]+)/i);

  let billingAddress = '';
  const billingIdx = lines.findIndex((l) => /BILLING ADDRESS|RECEIVED WITH THANKS FROM/i.test(l));
  if (billingIdx !== -1) {
    const slice = [];
    for (let i = billingIdx + 1; i < Math.min(lines.length, billingIdx + 8); i++) {
      if (/SHIPPING ADDRESS|PAYMENT & ORDER|Sr\.?\s*No|SL\.?\s*NO/i.test(lines[i])) break;
      slice.push(lines[i]);
    }
    billingAddress = slice.join('\n');
  } else if (fallbackCustomerName) {
    billingAddress = fallbackCustomerName;
  }

  // Supplier details appear first in invoices; extract customer fields from the buyer block only.
  const customerText = billingAddress || '';
  const gstMatch = customerText.match(/\b([0-9]{2}[A-Z]{5}[0-9]{4}[A-Z][1-9A-Z]Z[0-9A-Z])\b/i);
  const phoneMatch = customerText.match(/(?:Mobile|Ph\.?\s*No|Phone|Mob)\s*[:\-]?\s*(\+?\d[\d\s\-]{8,14}\d)/i);
  const emailMatch = customerText.match(/[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}/);

  return {
    source: 'pdf_fallback',
    customer: {
      name: fallbackCustomerName || (billingAddress.split('\n')[0] || ''),
      billingAddress,
      shippingAddress: '',
      gstin: gstMatch ? gstMatch[1].toUpperCase() : '',
      phone: phoneMatch ? phoneMatch[1].trim() : '',
      email: emailMatch ? emailMatch[0].trim() : '',
      state: '',
      stateCode: '',
    },
    invoice: {
      number: invNoMatch ? invNoMatch[1].trim() : '',
    },
    items: [],
  };
}

/**
 * Fetches the latest invoice data for a customer folder (companion JSON first, legacy PDF text extraction fallback).
 */
async function getCustomerAutofillData(drive, customerFolderId, customerName = '') {
  const q = [`'${escapeDriveQuery(customerFolderId)}' in parents`, 'trashed = false'].join(' and ');
  const files = await listAllFiles(drive, q, {
    orderBy: 'modifiedTime desc',
    pageSize: 50,
    singlePage: true,
  });

  const jsonFiles = files.filter(
    (f) => f.mimeType === JSON_MIME || f.name.toLowerCase().endsWith('.json')
  );

  if (jsonFiles.length > 0) {
    const latestJson = jsonFiles[0];
    const { buffer } = await downloadFileBuffer(drive, latestJson.id);
    const parsed = JSON.parse(buffer.toString('utf8'));
    return {
      source: 'companion_json',
      sourceFile: latestJson,
      data: parsed,
    };
  }

  const pdfFiles = files.filter(
    (f) => f.mimeType === PDF_MIME || f.name.toLowerCase().endsWith('.pdf')
  );

  if (pdfFiles.length > 0) {
    const latestPdf = pdfFiles[0];
    const { buffer } = await downloadFileBuffer(drive, latestPdf.id);
    const pdfData = await pdfParse(buffer);
    const parsed = parseLegacyInvoicePdfText(pdfData.text, customerName);
    const props = { ...(latestPdf.properties || {}), ...(latestPdf.appProperties || {}) };
    if (props.customerEmail && !parsed.customer.email) {
      parsed.customer.email = props.customerEmail;
    }
    if (props.customerPhone && !parsed.customer.phone) {
      parsed.customer.phone = props.customerPhone;
    }
    return {
      source: 'pdf_fallback',
      sourceFile: latestPdf,
      data: parsed,
    };
  }

  return {
    source: 'empty',
    sourceFile: null,
    data: null,
  };
}

module.exports = {
  DRIVE_SCOPE,
  getOAuthAuthUrl,
  exchangeCodeForTokens,
  getDriveClient,
  ensureRootInvoicesFolder,
  ensureFolder,
  uploadInvoiceBundle,
  listCustomerFolders,
  searchInvoices,
  downloadFileBuffer,
  getCustomerAutofillData,
  parseLegacyInvoicePdfText,
};
