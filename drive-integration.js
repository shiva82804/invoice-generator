(function () {
    'use strict';

    const state = {
        serverOnline: false,
        connected: false,
        authMode: 'oauth2',
        configured: false,
        email: null,
        customers: [],
        invoices: [],
        nextPageToken: null,
        activePreviewFileId: null,
    };

    function $(id) {
        return document.getElementById(id);
    }

    function escapeHtml(str) {
        return String(str ?? '')
            .replace(/&/g, '&amp;')
            .replace(/</g, '&lt;')
            .replace(/>/g, '&gt;')
            .replace(/"/g, '&quot;');
    }

    function showToast(title, message, type = 'info', linkUrl = '', linkLabel = '') {
        const existing = document.querySelector('.drive-toast');
        if (existing) existing.remove();

        const toast = document.createElement('div');
        toast.className = `drive-toast ${type}`;
        toast.innerHTML = `
            <div style="display:flex;justify-content:space-between;align-items:center;gap:12px;">
                <strong>${escapeHtml(title)}</strong>
                <button type="button" style="background:none;border:none;color:inherit;cursor:pointer;font-size:15px;line-height:1;" aria-label="Close">&times;</button>
            </div>
            <div style="font-size:12px;opacity:0.9;">${escapeHtml(message)}</div>
            ${linkUrl ? `<a href="${escapeHtml(linkUrl)}" target="_blank" rel="noopener noreferrer" style="color:var(--accent);font-size:11.5px;font-weight:600;text-decoration:underline;">${escapeHtml(linkLabel || 'Open in Google Drive')}</a>` : ''}
        `;
        toast.querySelector('button').addEventListener('click', () => toast.remove());
        document.body.appendChild(toast);

        setTimeout(() => {
            if (toast.parentNode) toast.remove();
        }, 6500);
    }

    function parseCustomerDetailsLocal(text) {
        const lines = String(text || '')
            .split('\n')
            .map((l) => l.trim())
            .filter(Boolean);
        let name = '';
        let phone = '';
        let email = '';
        let gstin = '';

        if (lines.length > 0) {
            name = lines[0];
            for (let i = 1; i < lines.length; i++) {
                const line = lines[i];
                const upper = line.toUpperCase();
                if (upper.includes('GSTIN') || upper.includes('GST')) {
                    const m = line.match(/[0-9]{2}[A-Z]{5}[0-9]{4}[A-Z][1-9A-Z]Z[0-9A-Z]/i);
                    gstin = m ? m[0].toUpperCase() : line.replace(/gstin\s*:\s*/i, '').trim().toUpperCase();
                } else if (upper.includes('PH.NO') || upper.includes('PHONE') || upper.includes('MOBILE') || upper.includes('MOB')) {
                    phone = line.replace(/(ph\.no|phone|mobile|mob)\s*:\s*/i, '').trim();
                } else if (line.includes('@')) {
                    email = line.replace(/email\s*:\s*/i, '').trim();
                }
            }
        }
        return { name, phone, email, gstin };
    }

    function collectInvoicePayload() {
        const billingText = $('customer-billing-address')?.value || '';
        const shippingText = $('customer-shipping-address')?.value || '';
        const parsedCust = parseCustomerDetailsLocal(billingText);
        const manualGstin = ($('customer-gstin')?.value || '').trim().toUpperCase();

        const items = window.InvoiceApp ? window.InvoiceApp.getItems() : [];
        const receiptPayments = window.InvoiceApp ? window.InvoiceApp.getPayments() : [];
        const invType = $('invoice-type')?.value || 'tax';
        const taxMode = $('tax-calculation-mode')?.value || 'inclusive';

        let itemsTotal = 0;
        items.forEach((item) => {
            const qty = Number(item.qty) || 0;
            const rate = Number(item.rate) || 0;
            const disc = Number(item.discount) || 0;
            const gstRate = Number(item.gstRate) || 0;
            if (invType === 'bill' || invType === 'cash' || invType === 'receipt' || taxMode === 'inclusive') {
                itemsTotal += qty * rate * (1 - disc / 100);
            } else {
                const taxable = qty * rate * (1 - disc / 100);
                itemsTotal += taxable * (1 + gstRate / 100);
            }
        });

        let totalReceived = 0;
        receiptPayments.forEach((p) => {
            totalReceived += Number(p.amount) || 0;
        });

        const totalDealVal = Number($('receipt-total-deal-amount')?.value) || itemsTotal || totalReceived;
        const totalAmount = invType === 'receipt' || invType === 'cash' ? totalReceived : itemsTotal;

        const cStateEl = $('customer-state');
        const sStateEl = $('supplier-state');

        return {
            supplier: {
                name: $('supplier-name')?.value || '',
                dealerDesc: $('supplier-dealer-desc')?.value || '',
                gstin: ($('supplier-gstin')?.value || '').toUpperCase(),
                phone: $('supplier-phone')?.value || '',
                address: $('supplier-address')?.value || '',
                state: sStateEl?.value || '',
                stateCode: $('supplier-state-code')?.value || '',
            },
            customer: {
                name: parsedCust.name || 'Walk-in Customer',
                phone: parsedCust.phone || '',
                email: parsedCust.email || '',
                billingAddress: billingText,
                shippingAddress: shippingText,
                gstin: manualGstin || parsedCust.gstin || '',
                state: cStateEl?.value || '',
                stateCode: $('customer-state-code')?.value || '',
            },
            invoice: {
                type: invType,
                number: $('invoice-number')?.value || 'Draft',
                date: $('invoice-date')?.value || '',
                placeOfSupply: $('place-of-supply')?.value || '',
                taxMode,
            },
            totals: {
                totalAmount: Number(totalAmount.toFixed(2)),
                totalDealVal: Number(totalDealVal.toFixed(2)),
                totalReceived: Number(totalReceived.toFixed(2)),
                balanceDue: Number(Math.max(0, totalDealVal - totalReceived).toFixed(2)),
            },
            items,
            receiptPayments,
            bank: {
                bankName: $('bank-name')?.value || '',
                accountName: $('account-name')?.value || '',
                accountNumber: $('account-number')?.value || '',
                accountType: $('account-type')?.value || '',
                ifscCode: ($('ifsc-code')?.value || '').toUpperCase(),
                bankBranch: $('bank-branch')?.value || '',
                bankPhone: $('bank-phone')?.value || '',
                upiId: $('upi-id')?.value || '',
            },
            terms: {
                text: $('terms-text')?.value || '',
                signatureName: $('signature-name')?.value || '',
                signatureTitle: $('signature-title')?.value || '',
                showSignature: $('show-signature') ? $('show-signature').checked : true,
            },
        };
    }

    function applyInvoiceDataToForm(data, includeItems = false) {
        if (!data) return;

        const cust = data.customer || {};
        const cleanCustomerValue = (value) => String(value || '').replace(/,/g, '').trim();
        const customerName = cleanCustomerValue(cust.name);
        const customerPhone = cleanCustomerValue(cust.phone);
        const customerEmail = cleanCustomerValue(cust.email);
        const billingAddress = cleanCustomerValue(cust.billingAddress);
        const billingLines = billingAddress ? billingAddress.split(/\r?\n/) : [];
        if (customerName && !billingLines.some((line) => line.trim().toLowerCase() === customerName.toLowerCase())) {
            billingLines.unshift(customerName);
        }
        if (customerPhone && !billingLines.some((line) => /(?:phone|mobile|mob|ph\.?\s*no)\s*[:\-]?/i.test(line))) {
            billingLines.push(`Phone: ${customerPhone}`);
        }
        if (customerEmail && !billingLines.some((line) => /[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/i.test(line))) {
            billingLines.push(`Email: ${customerEmail}`);
        }
        if ($('customer-billing-address') && billingLines.length) {
            $('customer-billing-address').value = billingLines.join('\n');
        }
        if ($('customer-shipping-address')) {
            $('customer-shipping-address').value = cleanCustomerValue(cust.shippingAddress);
        }
        if ($('customer-gstin')) {
            $('customer-gstin').value = cust.gstin && cust.gstin !== 'URP' ? cust.gstin : '';
        }

        const gstinStateCode = String(cust.gstin || '').match(/^(\d{2})/)?.[1] || '';
        const stateCode = String(cust.stateCode || gstinStateCode);
        if ((cust.state || stateCode) && $('customer-state')) {
            if (cust.state) $('customer-state').value = cust.state;
            const opt = $('customer-state').options[$('customer-state').selectedIndex];
            if (opt && opt.dataset.code && $('customer-state-code')) {
                $('customer-state-code').value = opt.dataset.code;
            } else if (stateCode && $('customer-state-code')) {
                $('customer-state-code').value = stateCode;
            }
            if (!cust.state && stateCode) {
                const matchingOption = Array.from($('customer-state').options).find(
                    (option) => option.dataset.code === stateCode
                );
                if (matchingOption) $('customer-state').value = matchingOption.value;
            }
            if ($('place-of-supply')) {
                $('place-of-supply').value = data.invoice?.placeOfSupply || cust.state || $('customer-state').value;
            }
        }

        if (includeItems && Array.isArray(data.items) && data.items.length > 0 && window.InvoiceApp) {
            window.InvoiceApp.setItems(
                data.items.map((it, idx) => ({
                    id: `item_${Date.now()}_${idx}`,
                    description: it.description || '',
                    hsn: it.hsn || '',
                    qty: Number(it.qty) || 1,
                    unit: it.unit || 'Nos',
                    rate: Number(it.rate) || 0,
                    discount: Number(it.discount) || 0,
                    gstRate: Number.isFinite(Number(it.gstRate)) ? Number(it.gstRate) : 18,
                }))
            );
        }

        if (window.InvoiceApp) {
            window.InvoiceApp.refresh();
        }
    }

    function renderDriveStatus() {
        const dot = $('drive-status-dot');
        const label = $('drive-status-label');
        const connectBtn = $('drive-connect-btn');
        const logoutBtn = $('drive-logout-btn');
        const saveDriveBtn = $('save-to-drive-btn');
        const explorerBtn = $('open-drive-explorer-btn');

        if (!dot || !label) return;

        if (!state.serverOnline) {
            dot.className = 'drive-dot offline';
            label.textContent = 'Drive: Server Offline (run npm start)';
            if (connectBtn) connectBtn.classList.add('hidden');
            if (logoutBtn) logoutBtn.classList.add('hidden');
            if (saveDriveBtn) saveDriveBtn.disabled = true;
            if (explorerBtn) explorerBtn.disabled = true;
            return;
        }

        if (state.connected) {
            dot.className = 'drive-dot connected';
            label.textContent = state.email || 'Drive Connected';
            if (connectBtn) connectBtn.classList.add('hidden');
            if (logoutBtn) {
                logoutBtn.classList.toggle('hidden', state.authMode === 'service_account');
            }
            if (saveDriveBtn) saveDriveBtn.disabled = false;
            if (explorerBtn) explorerBtn.disabled = false;
        } else {
            dot.className = 'drive-dot disconnected';
            label.textContent = state.configured
                ? 'Drive: Not Connected'
                : 'Drive: Configure .env';
            if (connectBtn) {
                connectBtn.classList.remove('hidden');
                connectBtn.disabled = !state.configured;
            }
            if (logoutBtn) logoutBtn.classList.add('hidden');
            if (saveDriveBtn) saveDriveBtn.disabled = true;
            if (explorerBtn) explorerBtn.disabled = true;
        }
    }

    async function refreshAuthStatus() {
        if (window.location.protocol === 'file:') {
            state.serverOnline = false;
            state.connected = false;
            renderDriveStatus();
            return;
        }

        try {
            const res = await fetch('/api/auth/status', { credentials: 'same-origin' });
            if (!res.ok) throw new Error('Status check failed');
            const data = await res.json();
            state.serverOnline = true;
            state.connected = Boolean(data.connected);
            state.authMode = data.authMode || 'oauth2';
            state.configured = Boolean(data.configured);
            state.email = data.email || null;
            renderDriveStatus();

            if (state.connected) {
                loadCustomerDropdown();
            }
        } catch {
            state.serverOnline = false;
            state.connected = false;
            renderDriveStatus();
        }
    }

    async function loadCustomerDropdown() {
        const select = $('drive-customer-select');
        if (!select || !state.connected) return;

        select.innerHTML = '<option value="">Loading customers...</option>';
        try {
            const res = await fetch('/api/drive/customers', { credentials: 'same-origin' });
            const data = await res.json();
            if (!res.ok) throw new Error(data.error || 'Failed to load customers');

            state.customers = data.folders || [];
            select.innerHTML = '<option value="">-- Select existing customer --</option>';
            state.customers.forEach((folder) => {
                const opt = document.createElement('option');
                opt.value = folder.id;
                opt.textContent = folder.name;
                select.appendChild(opt);
            });
        } catch (err) {
            select.innerHTML = '<option value="">Failed to load customers</option>';
            console.warn('Customer list error:', err);
        }
    }

    async function handleLoadSelectedCustomer() {
        const select = $('drive-customer-select');
        const folderId = select?.value;
        if (!folderId) {
            showToast('Select Customer', 'Please choose a customer folder from the dropdown first.', 'info');
            return;
        }

        const customerName = select.options[select.selectedIndex]?.textContent || '';
        const includeItems = Boolean($('autofill-include-items')?.checked);
        const btn = $('drive-load-customer-btn');
        if (btn) {
            btn.disabled = true;
            btn.textContent = 'Loading...';
        }

        try {
            const res = await fetch(
                `/api/drive/customers/${encodeURIComponent(folderId)}/latest?name=${encodeURIComponent(customerName)}`,
                { credentials: 'same-origin' }
            );
            const json = await res.json();
            if (!res.ok) throw new Error(json.error || 'Failed to fetch customer data');

            if (!json.data) {
                showToast('No Invoice Found', `No previous invoice files found in ${customerName}'s folder.`, 'info');
                return;
            }

            applyInvoiceDataToForm(json.data, includeItems);
            const sourceLabel =
                json.source === 'companion_json' || json.source === 'drive_description'
                    ? 'Structured invoice metadata'
                    : json.source === 'pdf_no_text'
                        ? 'PDF metadata (this scan has no readable text)'
                        : 'PDF text extraction';
            showToast(
                'Customer Details Loaded',
                `Prefilled ${customerName} (${sourceLabel}). All fields remain editable.${json.source === 'pdf_no_text' ? ' OCR is not configured, so only saved Drive metadata was available.' : ''}`,
                json.source === 'pdf_no_text' ? 'info' : 'success'
            );
        } catch (err) {
            showToast('Autofill Failed', err.message, 'error');
        } finally {
            if (btn) {
                btn.disabled = false;
                btn.textContent = 'Load';
            }
        }
    }

    async function uploadPdfBlobToDrive(pdfBlob, fileName) {
        if (!state.connected) {
            return null;
        }

        const payload = collectInvoicePayload();
        const formData = new FormData();
        formData.append('pdf', pdfBlob, fileName);
        formData.append('fileName', fileName);
        formData.append('payload', JSON.stringify(payload));

        showToast('Uploading to Google Drive', `Saving ${fileName} to Invoices/${payload.customer.name}...`, 'info');

        const res = await fetch('/api/drive/invoices', {
            method: 'POST',
            body: formData,
            credentials: 'same-origin',
        });
        const data = await res.json();
        if (!res.ok) {
            throw new Error(data.error || 'Google Drive upload failed');
        }

        showToast(
            'Saved to Google Drive',
            `Uploaded ${data.pdfFile?.name || fileName} directly into the Invoices folder.`,
            'success',
            data.pdfFile?.webViewLink || '',
            'Open in Google Drive'
        );

        loadCustomerDropdown();
        return data;
    }

    async function loadExplorerInvoices(append = false) {
        const listPane = $('drive-invoice-list');
        const loadMoreBtn = $('drive-load-more-btn');
        if (!listPane) return;

        if (!append) {
            state.nextPageToken = null;
            listPane.innerHTML = '<div style="padding:20px;color:var(--text-secondary);">Searching Google Drive...</div>';
        }

        const params = new URLSearchParams();
        const q = $('explorer-search-query')?.value.trim();
        const cust = $('explorer-filter-customer')?.value.trim();
        const invNo = $('explorer-filter-invno')?.value.trim();
        const dateFrom = $('explorer-filter-from')?.value;
        const dateTo = $('explorer-filter-to')?.value;

        if (q) params.set('query', q);
        if (cust) params.set('customerName', cust);
        if (invNo) params.set('invoiceNumber', invNo);
        if (dateFrom) params.set('dateFrom', dateFrom);
        if (dateTo) params.set('dateTo', dateTo);
        if (append && state.nextPageToken) params.set('pageToken', state.nextPageToken);

        try {
            const res = await fetch(`/api/drive/invoices?${params.toString()}`, {
                credentials: 'same-origin',
            });
            const data = await res.json();
            if (!res.ok) throw new Error(data.error || 'Failed to query invoices');

            const newFiles = data.files || [];
            state.invoices = append ? [...state.invoices, ...newFiles] : newFiles;
            state.nextPageToken = data.nextPageToken || null;

            renderExplorerList();
            if (loadMoreBtn) {
                loadMoreBtn.classList.toggle('hidden', !state.nextPageToken);
            }
        } catch (err) {
            listPane.innerHTML = `<div style="padding:20px;color:#f87171;">${escapeHtml(err.message)}</div>`;
        }
    }

    function renderExplorerList() {
        const listPane = $('drive-invoice-list');
        if (!listPane) return;

        if (state.invoices.length === 0) {
            listPane.innerHTML =
                '<div style="padding:24px;text-align:center;color:var(--text-secondary);">No invoices found matching your filters.</div>';
            return;
        }

        listPane.innerHTML = '';
        state.invoices.forEach((file) => {
            const meta = file.metadata || {};
            const invNo = meta.invoiceNumber || '-';
            const custName = meta.customerName || file.folderName || 'Unknown Customer';
            const invDate = meta.invoiceDate || (file.createdTime ? file.createdTime.slice(0, 10) : '-');
            const totalAmt = meta.totalAmount ? `₹${Number(meta.totalAmount).toLocaleString('en-IN')}` : '-';
            const invType = (meta.invoiceType || 'pdf').toUpperCase();

            const card = document.createElement('div');
            card.className = `drive-invoice-card${state.activePreviewFileId === file.id ? ' active' : ''}`;
            card.innerHTML = `
                <div class="drive-invoice-card-top">
                    <span class="drive-invoice-title">${escapeHtml(file.name)}</span>
                    <span class="badge-type-pill">${escapeHtml(invType)}</span>
                </div>
                <div class="drive-invoice-meta">
                    <span><strong>Customer:</strong> ${escapeHtml(custName)}</span>
                    <span><strong>No:</strong> ${escapeHtml(invNo)}</span>
                    <span><strong>Date:</strong> ${escapeHtml(invDate)}</span>
                    <span><strong>Total:</strong> ${escapeHtml(totalAmt)}</span>
                </div>
                <div class="drive-invoice-actions">
                    <button type="button" class="btn btn-primary btn-sm explorer-preview-btn">Preview</button>
                    <a href="/api/drive/files/${encodeURIComponent(file.id)}/content?download=1" class="btn btn-secondary btn-sm" style="text-decoration:none;">Download</a>
                    ${file.webViewLink ? `<a href="${escapeHtml(file.webViewLink)}" target="_blank" rel="noopener noreferrer" class="btn btn-secondary-outline btn-sm" style="text-decoration:none;">Drive</a>` : ''}
                    <button type="button" class="btn btn-accent btn-sm explorer-autofill-btn">Load Invoice Details</button>
                </div>
            `;

            card.querySelector('.explorer-preview-btn').addEventListener('click', () => {
                previewDrivePdf(file);
            });

            const autofillBtn = card.querySelector('.explorer-autofill-btn');
            if (autofillBtn) {
                autofillBtn.addEventListener('click', async () => {
                    try {
                        const res = await fetch(
                            `/api/drive/invoices/${encodeURIComponent(file.id)}/data`,
                            { credentials: 'same-origin' }
                        );
                        const json = await res.json();
                        if (res.ok && json.data) {
                            applyInvoiceDataToForm(json.data, true);
                            closeExplorerModal();
                            showToast(
                                'Loaded into Form',
                                json.source === 'pdf_no_text'
                                    ? 'Customer metadata was loaded, but this PDF has no readable text. Scanned PDF OCR is not configured.'
                                    : `Loaded customer details from ${file.name}. Review the fields before saving.`,
                                json.source === 'pdf_no_text' ? 'info' : 'success'
                            );
                        } else {
                            throw new Error(json.error || 'Could not retrieve data from this invoice.');
                        }
                    } catch (err) {
                        showToast('Load Failed', err.message, 'error');
                    }
                });
            }

            listPane.appendChild(card);
        });
    }

    function previewDrivePdf(file) {
        state.activePreviewFileId = file.id;
        renderExplorerList();

        const title = $('drive-preview-title');
        const frame = $('drive-preview-frame');
        const empty = $('drive-preview-empty');

        if (title) title.textContent = file.name;
        if (empty) empty.classList.add('hidden');
        if (frame) {
            frame.classList.remove('hidden');
            frame.src = `/api/drive/files/${encodeURIComponent(file.id)}/content`;
        }
    }

    function openExplorerModal() {
        const modal = $('drive-explorer-modal');
        if (!modal) return;
        modal.classList.remove('hidden');
        loadExplorerInvoices(false);
    }

    function closeExplorerModal() {
        const modal = $('drive-explorer-modal');
        if (modal) modal.classList.add('hidden');
    }

    function initEvents() {
        const connectBtn = $('drive-connect-btn');
        if (connectBtn) {
            connectBtn.addEventListener('click', () => {
                window.location.href = '/api/auth/login';
            });
        }

        const logoutBtn = $('drive-logout-btn');
        if (logoutBtn) {
            logoutBtn.addEventListener('click', async () => {
                await fetch('/api/auth/logout', { method: 'POST', credentials: 'same-origin' });
                state.connected = false;
                state.email = null;
                renderDriveStatus();
                showToast('Disconnected', 'Signed out of Google Drive.', 'info');
            });
        }

        const refreshCustBtn = $('drive-refresh-customers-btn');
        if (refreshCustBtn) {
            refreshCustBtn.addEventListener('click', loadCustomerDropdown);
        }

        const loadCustBtn = $('drive-load-customer-btn');
        if (loadCustBtn) {
            loadCustBtn.addEventListener('click', handleLoadSelectedCustomer);
        }

        const openExplorerBtn = $('open-drive-explorer-btn');
        if (openExplorerBtn) {
            openExplorerBtn.addEventListener('click', openExplorerModal);
        }

        const closeExplorerBtn = $('close-drive-explorer-btn');
        if (closeExplorerBtn) {
            closeExplorerBtn.addEventListener('click', closeExplorerModal);
        }

        const modal = $('drive-explorer-modal');
        if (modal) {
            modal.addEventListener('click', (e) => {
                if (e.target === modal) closeExplorerModal();
            });
        }

        const searchBtn = $('explorer-search-btn');
        if (searchBtn) {
            searchBtn.addEventListener('click', () => loadExplorerInvoices(false));
        }

        const loadMoreBtn = $('drive-load-more-btn');
        if (loadMoreBtn) {
            loadMoreBtn.addEventListener('click', () => loadExplorerInvoices(true));
        }

        const saveDriveBtn = $('save-to-drive-btn');
        if (saveDriveBtn) {
            saveDriveBtn.addEventListener('click', async () => {
                if (!window.InvoiceApp || !window.InvoiceApp.generatePdfBlob) return;
                const original = saveDriveBtn.innerHTML;
                saveDriveBtn.disabled = true;
                saveDriveBtn.textContent = 'Uploading...';
                try {
                    const { blob, fileName } = await window.InvoiceApp.generatePdfBlob();
                    await uploadPdfBlobToDrive(blob, fileName);
                } catch (err) {
                    showToast('Upload Failed', err.message, 'error');
                } finally {
                    saveDriveBtn.disabled = false;
                    saveDriveBtn.innerHTML = original;
                }
            });
        }

        // Handle OAuth redirect query feedback
        const urlParams = new URLSearchParams(window.location.search);
        if (urlParams.get('drive_connected') === '1') {
            showToast('Google Drive Connected', 'Your invoices will now sync to Google Drive.', 'success');
            window.history.replaceState({}, '', window.location.pathname);
        } else if (urlParams.get('drive_auth_error')) {
            showToast('Google Drive Auth Error', urlParams.get('drive_auth_error'), 'error');
            window.history.replaceState({}, '', window.location.pathname);
        }
    }

    window.DriveIntegration = {
        isConnected: () => state.connected,
        shouldAutoUpload: () => Boolean($('drive-auto-upload')?.checked) && state.connected,
        uploadPdfBlobToDrive,
        openExplorerModal,
        showUploadFailure: (err) => showToast('Drive Upload Failed', err?.message || 'Could not save the invoice to Google Drive.', 'error'),
    };

    document.addEventListener('DOMContentLoaded', () => {
        initEvents();
        refreshAuthStatus();
    });
})();
