require('dotenv').config();

const crypto = require('crypto');
const fs = require('fs');
const path = require('path');
const express = require('express');
const multer = require('multer');
const {
  getOAuthAuthUrl,
  exchangeCodeForTokens,
  getDriveClient,
  uploadInvoiceBundle,
  listCustomerFolders,
  searchInvoices,
  downloadFileBuffer,
  getCustomerAutofillData,
  getInvoiceDataByFileId,
} = require('./services/googleDriveService');

const app = express();
const PORT = Number(process.env.PORT) || 3000;
const SESSION_COOKIE = 'gst_drive_session';
const OAUTH_STATE_COOKIE = 'gst_drive_oauth_state';

const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 25 * 1024 * 1024 }, // 25 MB max PDF
});

app.use(express.json({ limit: '5mb' }));

// Derive a 32-byte key for AES-256-GCM cookie encryption
function getSessionKey() {
  const secret = process.env.SESSION_SECRET || 'dev-insecure-fallback-change-me-in-env';
  if (
    process.env.NODE_ENV === 'production' &&
    (secret.length < 32 || /^replace-with-/i.test(secret))
  ) {
    throw new Error('Production OAuth mode requires a random SESSION_SECRET of at least 32 characters.');
  }
  return crypto.createHash('sha256').update(secret).digest();
}

function encryptSession(obj) {
  const iv = crypto.randomBytes(12);
  const cipher = crypto.createCipheriv('aes-256-gcm', getSessionKey(), iv);
  const json = JSON.stringify(obj);
  const encrypted = Buffer.concat([cipher.update(json, 'utf8'), cipher.final()]);
  const tag = cipher.getAuthTag();
  return Buffer.concat([iv, tag, encrypted]).toString('base64url');
}

function decryptSession(token) {
  try {
    const raw = Buffer.from(token, 'base64url');
    if (raw.length < 28) return null;
    const iv = raw.subarray(0, 12);
    const tag = raw.subarray(12, 28);
    const encrypted = raw.subarray(28);
    const decipher = crypto.createDecipheriv('aes-256-gcm', getSessionKey(), iv);
    decipher.setAuthTag(tag);
    const decrypted = Buffer.concat([decipher.update(encrypted), decipher.final()]);
    return JSON.parse(decrypted.toString('utf8'));
  } catch {
    return null;
  }
}

function parseCookies(req) {
  const header = req.headers.cookie || '';
  const cookies = {};
  header.split(';').forEach((part) => {
    const idx = part.indexOf('=');
    if (idx > 0) {
      const k = part.slice(0, idx).trim();
      const v = part.slice(idx + 1).trim();
      cookies[k] = decodeURIComponent(v);
    }
  });
  return cookies;
}

function getSessionFromReq(req) {
  const cookies = parseCookies(req);
  if (!cookies[SESSION_COOKIE]) return null;
  return decryptSession(cookies[SESSION_COOKIE]);
}

function setCookie(res, name, value, maxAgeSec = 60 * 60 * 24 * 30) {
  const isProd = process.env.NODE_ENV === 'production';
  const parts = [
    `${name}=${encodeURIComponent(value)}`,
    'Path=/',
    'HttpOnly',
    'SameSite=Lax',
    `Max-Age=${maxAgeSec}`,
  ];
  if (isProd) parts.push('Secure');
  res.append('Set-Cookie', parts.join('; '));
}

function clearCookie(res, name) {
  res.append('Set-Cookie', `${name}=; Path=/; HttpOnly; SameSite=Lax; Max-Age=0`);
}

// Keep OAuth state self-contained so a callback still works if the browser
// switches between localhost and 127.0.0.1 during the redirect.
function createOAuthState() {
  const payload = Buffer.from(JSON.stringify({
    nonce: crypto.randomBytes(16).toString('hex'),
    expiresAt: Date.now() + 10 * 60 * 1000,
  })).toString('base64url');
  const signature = crypto.createHmac('sha256', getSessionKey()).update(payload).digest('base64url');
  return `${payload}.${signature}`;
}

function verifyOAuthState(state) {
  if (!state || typeof state !== 'string') return false;
  const separator = state.lastIndexOf('.');
  if (separator <= 0) return false;
  const payload = state.slice(0, separator);
  const signature = state.slice(separator + 1);
  const expected = crypto.createHmac('sha256', getSessionKey()).update(payload).digest('base64url');
  const actualBuffer = Buffer.from(signature);
  const expectedBuffer = Buffer.from(expected);
  if (
    actualBuffer.length !== expectedBuffer.length ||
    !crypto.timingSafeEqual(actualBuffer, expectedBuffer)
  ) {
    return false;
  }
  try {
    const parsed = JSON.parse(Buffer.from(payload, 'base64url').toString('utf8'));
    return Boolean(parsed.nonce && Number(parsed.expiresAt) > Date.now());
  } catch {
    return false;
  }
}

function getAuthConfigStatus() {
  const authMode = (process.env.GOOGLE_AUTH_MODE || 'oauth2').toLowerCase();
  if (authMode === 'service_account') {
    let configured = false;
    try {
      if (process.env.GOOGLE_SERVICE_ACCOUNT_JSON) {
        const credentials = JSON.parse(process.env.GOOGLE_SERVICE_ACCOUNT_JSON);
        configured = Boolean(credentials.client_email && credentials.private_key);
      } else if (process.env.GOOGLE_SERVICE_ACCOUNT_KEY_PATH) {
        const keyPath = path.resolve(__dirname, process.env.GOOGLE_SERVICE_ACCOUNT_KEY_PATH);
        const credentials = JSON.parse(fs.readFileSync(keyPath, 'utf8'));
        configured = Boolean(credentials.client_email && credentials.private_key);
      }
    } catch {
      configured = false;
    }
    return {
      authMode: 'service_account',
      configured,
      missingEnv: configured ? [] : ['GOOGLE_SERVICE_ACCOUNT_KEY_PATH or GOOGLE_SERVICE_ACCOUNT_JSON'],
    };
  }

  const missing = [];
  if (
    !process.env.GOOGLE_CLIENT_ID ||
    /^your-google-client-id/i.test(process.env.GOOGLE_CLIENT_ID)
  ) {
    missing.push('GOOGLE_CLIENT_ID');
  }
  if (
    !process.env.GOOGLE_CLIENT_SECRET ||
    /^your-google-client-secret/i.test(process.env.GOOGLE_CLIENT_SECRET)
  ) {
    missing.push('GOOGLE_CLIENT_SECRET');
  }
  return {
    authMode: 'oauth2',
    configured: missing.length === 0,
    missingEnv: missing,
  };
}

if (
  process.env.NODE_ENV === 'production' &&
  (process.env.GOOGLE_AUTH_MODE || 'oauth2').toLowerCase() === 'oauth2' &&
  (!process.env.SESSION_SECRET || process.env.SESSION_SECRET.length < 32 || /^replace-with-/i.test(process.env.SESSION_SECRET))
) {
  throw new Error('Set a random SESSION_SECRET of at least 32 characters before production startup.');
}

function resolveDriveForRequest(req) {
  const session = getSessionFromReq(req);
  return getDriveClient(session?.tokens || null);
}

// --- Auth Routes ---

app.get('/api/health', (req, res) => {
  res.json({ ok: true, timestamp: new Date().toISOString() });
});

function getConfiguredPaymentQr() {
  const configuredPath = (process.env.INVOICE_PAYMENT_QR_PATH || '').trim();
  if (!configuredPath) return null;

  const qrPath = path.resolve(__dirname, configuredPath);
  const extension = path.extname(qrPath).toLowerCase();
  try {
    if (!fs.statSync(qrPath).isFile()) return null;
    if (extension === '.b64' || extension === '.base64') {
      const encoded = fs.readFileSync(qrPath, 'utf8').replace(/\s+/g, '');
      const buffer = Buffer.from(encoded, 'base64');
      const pngSignature = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
      const isPng = buffer.subarray(0, 8).equals(pngSignature);
      const isJpeg = buffer[0] === 0xff && buffer[1] === 0xd8;
      if (isPng) return { buffer, contentType: 'image/png' };
      if (isJpeg) return { buffer, contentType: 'image/jpeg' };
      return null;
    }

    if (extension === '.png') return { path: qrPath, contentType: 'image/png' };
    if (extension === '.jpg' || extension === '.jpeg') return { path: qrPath, contentType: 'image/jpeg' };
    return null;
  } catch {
    return null;
  }
}

app.get('/api/invoice/config', (req, res) => {
  res.setHeader('Cache-Control', 'private, no-store');
  res.json({
    bankName: process.env.INVOICE_BANK_NAME || '',
    accountName: process.env.INVOICE_ACCOUNT_NAME || '',
    accountNumber: process.env.INVOICE_ACCOUNT_NUMBER || '',
    accountType: process.env.INVOICE_ACCOUNT_TYPE || '',
    ifscCode: process.env.INVOICE_IFSC_CODE || '',
    bankBranch: process.env.INVOICE_BANK_BRANCH || '',
    bankPhone: process.env.INVOICE_BANK_PHONE || '',
    upiId: process.env.INVOICE_UPI_ID || '',
    paymentQrUrl: getConfiguredPaymentQr() ? '/api/invoice/payment-qr' : null,
  });
});

app.get('/api/invoice/payment-qr', (req, res) => {
  const qrImage = getConfiguredPaymentQr();
  if (!qrImage) {
    return res.status(404).json({ error: 'Configured invoice payment QR image was not found.' });
  }

  res.setHeader('Cache-Control', 'private, no-store');
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('Content-Type', qrImage.contentType);
  if (qrImage.buffer) return res.send(qrImage.buffer);
  res.sendFile(qrImage.path);
});

app.get('/api/auth/status', (req, res) => {
  const cfg = getAuthConfigStatus();
  if (cfg.authMode === 'service_account') {
    return res.json({
      ...cfg,
      connected: cfg.configured,
      email: 'Service Account',
    });
  }

  const session = getSessionFromReq(req);
  const connected = Boolean(
    cfg.configured && session?.tokens && (session.tokens.access_token || session.tokens.refresh_token)
  );
  res.json({
    ...cfg,
    connected,
    email: connected ? session.email || 'Connected Google Account' : null,
  });
});

app.get('/api/auth/login', (req, res) => {
  const cfg = getAuthConfigStatus();
  if (cfg.authMode === 'service_account') {
    return res.status(400).json({ error: 'OAuth login is disabled in service_account mode.' });
  }
  if (!cfg.configured) {
    return res.status(500).json({
      error: `Google OAuth2 is not configured. Missing: ${cfg.missingEnv.join(', ')}`,
    });
  }

  const state = createOAuthState();
  setCookie(res, OAUTH_STATE_COOKIE, state, 600);
  const authUrl = getOAuthAuthUrl(state);
  res.redirect(authUrl);
});

app.get('/api/auth/callback', async (req, res) => {
  try {
    const { code, state, error } = req.query;
    if (error) {
      return res.redirect(`/?drive_auth_error=${encodeURIComponent(String(error))}`);
    }

    const cookies = parseCookies(req);
    const cookieMatches = cookies[OAUTH_STATE_COOKIE] === state;
    if (!verifyOAuthState(String(state || '')) && !cookieMatches) {
      return res.status(400).send('Invalid OAuth state parameter. Please try connecting again.');
    }
    clearCookie(res, OAUTH_STATE_COOKIE);

    if (!code) {
      return res.status(400).send('Missing authorization code.');
    }

    const { tokens, email } = await exchangeCodeForTokens(String(code));
    const encoded = encryptSession({ tokens, email, connectedAt: Date.now() });
    setCookie(res, SESSION_COOKIE, encoded);
    res.redirect('/?drive_connected=1');
  } catch (err) {
    console.error('OAuth callback error:', err);
    res.redirect(`/?drive_auth_error=${encodeURIComponent(err.message || 'OAuth failed')}`);
  }
});

app.post('/api/auth/logout', (req, res) => {
  clearCookie(res, SESSION_COOKIE);
  res.json({ ok: true });
});

// --- Google Drive Invoice & Customer Routes ---

app.use('/api/drive', (req, res, next) => {
  try {
    req.driveContext = resolveDriveForRequest(req);
    next();
  } catch (err) {
    res.status(err.statusCode || 500).json({ error: err.message || 'Google Drive is unavailable.' });
  }
});

app.post('/api/drive/invoices', upload.single('pdf'), async (req, res) => {
  try {
    if (!req.file || !req.file.buffer) {
      return res.status(400).json({ error: 'PDF file is required.' });
    }
    if (req.file.mimetype !== 'application/pdf' || req.file.buffer.subarray(0, 5).toString() !== '%PDF-') {
      return res.status(415).json({ error: 'The uploaded invoice must be a valid PDF file.' });
    }

    let invoicePayload = {};
    if (req.body?.payload) {
      try {
        invoicePayload = JSON.parse(req.body.payload);
      } catch {
        return res.status(400).json({ error: 'The invoice payload must be valid JSON.' });
      }
      if (!invoicePayload || typeof invoicePayload !== 'object' || Array.isArray(invoicePayload)) {
        return res.status(400).json({ error: 'The invoice payload must be a JSON object.' });
      }
    }

    const { drive } = req.driveContext;
    const pdfFileName = req.body?.fileName || req.file.originalname || 'Invoice.pdf';
    const result = await uploadInvoiceBundle(drive, {
      pdfBuffer: req.file.buffer,
      pdfFileName,
      invoicePayload,
    });

    res.json({
      ok: true,
      rootFolder: result.rootFolder,
      pdfFile: result.pdfFile,
    });
  } catch (err) {
    console.error('Upload invoice error:', err);
    const message = String(err?.message || '');
    const quotaError =
      /Service Accounts do not have storage quota/i.test(message) ||
      /storage quota/i.test(String(err?.response?.data?.error?.message || ''));
    res.status(err.statusCode || 500).json({
      error: quotaError
        ? 'Google Drive upload is blocked because this service account cannot create files in My Drive. Use a Shared Drive folder, configure GOOGLE_IMPERSONATE_USER_EMAIL with Google Workspace domain-wide delegation, or switch GOOGLE_AUTH_MODE to oauth2.'
        : err.message || 'Failed to upload invoice to Google Drive.',
    });
  }
});

app.get('/api/drive/invoices', async (req, res) => {
  try {
    const { drive } = req.driveContext;
    const { query, customerName, invoiceNumber, dateFrom, dateTo, pageToken, pageSize } =
      req.query;

    const data = await searchInvoices(drive, {
      query: query ? String(query) : '',
      customerName: customerName ? String(customerName) : '',
      invoiceNumber: invoiceNumber ? String(invoiceNumber) : '',
      dateFrom: dateFrom ? String(dateFrom) : '',
      dateTo: dateTo ? String(dateTo) : '',
      pageToken: pageToken ? String(pageToken) : '',
      pageSize: pageSize ? Number(pageSize) : 25,
    });

    res.json({ ok: true, ...data });
  } catch (err) {
    console.error('List invoices error:', err);
    res.status(err.statusCode || 500).json({
      error: err.message || 'Failed to list invoices from Google Drive.',
    });
  }
});

app.get('/api/drive/invoices/:fileId/data', async (req, res) => {
  try {
    const { drive } = req.driveContext;
    const data = await getInvoiceDataByFileId(drive, req.params.fileId);
    res.json({ ok: true, ...data });
  } catch (err) {
    console.error('Fetch invoice data error:', err);
    res.status(err.statusCode || 500).json({
      error: err.message || 'Failed to retrieve customer data from this invoice.',
    });
  }
});

app.get('/api/drive/customers', async (req, res) => {
  try {
    const { drive } = req.driveContext;
    const data = await listCustomerFolders(drive);
    res.json({ ok: true, ...data });
  } catch (err) {
    console.error('List customers error:', err);
    res.status(err.statusCode || 500).json({
      error: err.message || 'Failed to list customers from Google Drive.',
    });
  }
});

app.get('/api/drive/customers/:folderId/latest', async (req, res) => {
  try {
    const { drive } = req.driveContext;
    const folderId = req.params.folderId;
    const customerName = req.query.name ? String(req.query.name) : '';
    const data = await getCustomerAutofillData(drive, folderId, customerName);
    res.json({ ok: true, ...data });
  } catch (err) {
    console.error('Fetch customer latest error:', err);
    res.status(err.statusCode || 500).json({
      error: err.message || 'Failed to extract customer data from Google Drive.',
    });
  }
});

app.get('/api/drive/files/:fileId/content', async (req, res) => {
  try {
    const { drive } = req.driveContext;
    const { meta, buffer } = await downloadFileBuffer(drive, req.params.fileId);
    if (meta.mimeType !== 'application/pdf') {
      return res.status(415).json({ error: 'Only PDF invoices can be previewed or downloaded here.' });
    }
    const isDownload = req.query.download === '1';
    const disposition = isDownload ? 'attachment' : 'inline';
    const safeName = (meta.name || 'invoice.pdf').replace(/["\r\n]/g, '');

    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Cache-Control', 'private, no-store');
    res.setHeader('Content-Disposition', `${disposition}; filename="${safeName}"`);
    res.send(buffer);
  } catch (err) {
    console.error('Stream file error:', err);
    res.status(err.statusCode || 500).json({
      error: err.message || 'Failed to stream file from Google Drive.',
    });
  }
});

// Serve only the frontend and its referenced assets. Credentials and source files stay private.
app.get('/', (req, res) => res.sendFile(path.join(__dirname, 'index.html')));
app.get('/index.html', (req, res) => res.sendFile(path.join(__dirname, 'index.html')));
app.get('/drive-integration.js', (req, res) => res.sendFile(path.join(__dirname, 'drive-integration.js')));
app.get('/drive-integration.css', (req, res) => res.sendFile(path.join(__dirname, 'drive-integration.css')));
app.get(/^\/ss(?:%20| )sign\.jpg$/i, (req, res) => res.sendFile(path.join(__dirname, 'ss sign.jpg')));
app.use((req, res) => res.status(404).json({ error: 'Not found.' }));

const HOST = '0.0.0.0';

app.listen(PORT, HOST, () => {
  console.log(`GST Invoice Pro server running on port ${PORT}`);
});
