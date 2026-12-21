// Indian States & Union Territories with their GST State Codes
        const STATES = [
            { code: "01", name: "Jammu & Kashmir" },
            { code: "02", name: "Himachal Pradesh" },
            { code: "03", name: "Punjab" },
            { code: "04", name: "Chandigarh" },
            { code: "05", name: "Uttarakhand" },
            { code: "06", name: "Haryana" },
            { code: "07", name: "Delhi" },
            { code: "08", name: "Rajasthan" },
            { code: "09", name: "Uttar Pradesh" },
            { code: "10", name: "Bihar" },
            { code: "11", name: "Sikkim" },
            { code: "12", name: "Arunachal Pradesh" },
            { code: "13", name: "Nagaland" },
            { code: "14", name: "Manipur" },
            { code: "15", name: "Mizoram" },
            { code: "16", name: "Tripura" },
            { code: "17", name: "Meghalaya" },
            { code: "18", name: "Assam" },
            { code: "19", name: "West Bengal" },
            { code: "20", name: "Jharkhand" },
            { code: "21", name: "Odisha" },
            { code: "22", name: "Chhattisgarh" },
            { code: "23", name: "Madhya Pradesh" },
            { code: "24", name: "Gujarat" },
            { code: "26", name: "Dadra & Nagar Haveli and Daman & Diu" },
            { code: "27", name: "Maharashtra" },
            { code: "29", name: "Karnataka" },
            { code: "30", name: "Goa" },
            { code: "31", name: "Lakshadweep" },
            { code: "32", name: "Kerala" },
            { code: "33", name: "Tamil Nadu" },
            { code: "34", name: "Puducherry" },
            { code: "35", name: "Andaman & Nicobar Islands" },
            { code: "36", name: "Telangana" },
            { code: "37", name: "Andhra Pradesh" },
            { code: "38", name: "Ladakh" }
        ];

        // App State
        // App State
        let invoiceItems = [];
        let receiptPayments = [];
        let receiptTotalDeal = 0;

        const defaultTaxTerms = "GOODS ONCE SOLD WILL NOT BE TAKEN BACK OR EXCHANGED\nONE YEAR WARRANTY FROM THE DATE OF INSTALLATION.\nCONSUMABLES NOT COVERED UNDER WARRANTY.\nInterest at the rate of 24% will be charged if the payment is not received within 15 days from the date of Delivery Challan.";

        const defaultProformaTerms = "This is a Proforma Invoice, not a Tax Invoice. Goods will be dispatched only after receiving 100% advance payment.\nThe prices quoted above are valid for 30 days from the date of this Proforma Invoice.\nDelivery will be scheduled within 7-10 working days from receipt of confirmation and advance payment.\nGoods once sold will not be taken back or exchanged.";

        const defaultBillTerms = "1. Goods once sold will not be taken back or exchanged.\n2. Warranty is subject to manufacturer's policy.\n3. Payment must be made upon receipt of this bill.";

        const defaultCashTerms = "1. Received payment in full by Cash.\n2. Goods once sold will not be taken back or exchanged.\n3. Warranty is subject to manufacturer's standard policy.\n4. Consumables not covered under warranty.";

        const defaultReceiptTerms = "1. Payment acknowledged subject to realization of Cheque / Online transfer.\n2. Advance payment is non-refundable once equipment order is processed.\n3. Balance payment is strictly payable upon or immediately after installation & testing.\n4. Standard 1 Year Warranty commences from the date of final installation.";

        let taxInvoiceTerms = defaultTaxTerms;
        let proformaInvoiceTerms = defaultProformaTerms;
        let billTerms = defaultBillTerms;
        let cashReceiptTerms = defaultCashTerms;
        let receiptTerms = defaultReceiptTerms;

        // Theme Mode (Day/Light vs Night/Dark) Management
        function initThemeMode() {
            let savedTheme = 'dark';
            if (isStorageAvailable()) {
                try {
                    savedTheme = localStorage.getItem('invoice_theme_mode') || 'dark';
                } catch (e) {
                    savedTheme = 'dark';
                }
            }
            applyThemeMode(savedTheme);
        }

        function applyThemeMode(theme) {
            const isLight = (theme === 'light');
            document.documentElement.setAttribute('data-theme', isLight ? 'light' : 'dark');
            document.body.classList.toggle('light-mode', isLight);
            
            updateThemeButtons(isLight);
            
            if (isStorageAvailable()) {
                try {
                    try {
                        localStorage.setItem('invoice_theme_mode', isLight ? 'light' : 'dark');
                    } catch (e) {
                        console.warn('Theme preference could not be saved:', e);
                    }
                } catch (e) {
                    console.warn('Theme save failed:', e);
                }
            }
        }

        function toggleThemeMode() {
            const currentTheme = document.documentElement.getAttribute('data-theme') || 'dark';
            const newTheme = (currentTheme === 'light') ? 'dark' : 'light';
            applyThemeMode(newTheme);
        }

        function updateThemeButtons(isLight) {
            const sunSvg = `<svg class="theme-icon sun-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="5"/><line x1="12" y1="1" x2="12" y2="3"/><line x1="12" y1="21" x2="12" y2="23"/><line x1="4.22" y1="4.22" x2="5.64" y2="5.64"/><line x1="18.36" y1="18.36" x2="19.78" y2="19.78"/><line x1="1" y1="12" x2="3" y2="12"/><line x1="21" y1="12" x2="23" y2="12"/><line x1="4.22" y1="19.78" x2="5.64" y2="18.36"/><line x1="18.36" y1="5.64" x2="19.78" y2="4.22"/></svg>`;
            const moonSvg = `<svg class="theme-icon moon-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z"/></svg>`;
            
            const btn = document.getElementById('theme-toggle-btn');
            if (btn) {
                btn.innerHTML = (isLight ? moonSvg : sunSvg) + `<span>${isLight ? 'Night Mode' : 'Day Mode'}</span>`;
                btn.setAttribute('title', isLight ? 'Switch to Night / Dark Mode' : 'Switch to Day / Light Mode');
            }
            
            const headerBtn = document.getElementById('sidebar-theme-toggle-btn');
            if (headerBtn) {
                headerBtn.innerHTML = (isLight ? moonSvg : sunSvg) + `<span class="theme-pill-text">${isLight ? 'Night Mode' : 'Day Mode'}</span>`;
                headerBtn.setAttribute('title', isLight ? 'Switch to Night / Dark Mode' : 'Switch to Day / Light Mode');
            }
        }

        // Initialize Elements
        document.addEventListener("DOMContentLoaded", () => {
            initThemeMode();
            populateStateDropdowns();
            setupEventListeners();
            loadFromLocalStorage();
            updateDocumentTypeUI(document.getElementById("invoice-type").value);
            
            // Set default dates
            const today = new Date().toISOString().split('T')[0];
            document.getElementById("invoice-date").value = today;
            
            // Add one default empty item if none loaded
            if (invoiceItems.length === 0) {
                addNewItem();
            } else {
                renderItemCards();
            }

            // Add default empty payment batch if none loaded
            if (receiptPayments.length === 0) {
                addNewPaymentBatch("1st Advance - Booking Amount", "UPI", "", 0, today);
            } else {
                renderPaymentBatchCards();
            }
            
            calculateAndUpdateInvoice();
        });

        // Populate all State selectors
        function populateStateDropdowns() {
            const supplierSelect = document.getElementById("supplier-state");
            const customerSelect = document.getElementById("customer-state");
            const placeOfSupplySelect = document.getElementById("place-of-supply");

            const selectElements = [supplierSelect, customerSelect, placeOfSupplySelect];
            
            selectElements.forEach(select => {
                // Clear options first
                select.innerHTML = '<option value="" disabled selected>Select State</option>';
                
                STATES.forEach(state => {
                    const option = document.createElement("option");
                    option.value = state.name;
                    option.textContent = `${state.code} - ${state.name}`;
                    option.dataset.code = state.code;
                    select.appendChild(option);
                });
            });
        }

        // Toggle UI fields based on selected Invoice Type
        function updateDocumentTypeUI(selectedType) {
            const taxModeGroup = document.getElementById("tax-mode-group");
            const payBatchesSection = document.getElementById("payment-batches-section");
            
            // Toggle Tax Mode visibility
            if (selectedType === 'bill' || selectedType === 'cash' || selectedType === 'receipt') {
                if (taxModeGroup) taxModeGroup.classList.add('hidden');
            } else {
                if (taxModeGroup) taxModeGroup.classList.remove('hidden');
            }

            // Payment Batches & Balance Due section visibility (hidden only for Tax Invoice)
            if (selectedType === 'tax') {
                if (payBatchesSection) payBatchesSection.classList.add('hidden');
            } else {
                if (payBatchesSection) payBatchesSection.classList.remove('hidden');
            }
        }

        // Setup all form & action event listeners
        function setupEventListeners() {
            // State dropdown changes -> update state code
            document.getElementById("supplier-state").addEventListener("change", (e) => {
                const selectedOption = e.target.options[e.target.selectedIndex];
                const code = selectedOption.dataset.code;
                document.getElementById("supplier-state-code").value = code;
                
                // Auto-fill place of supply to match supplier state by default
                const placeOfSupplySelect = document.getElementById("place-of-supply");
                if (!placeOfSupplySelect.value) {
                    placeOfSupplySelect.value = e.target.value;
                }
                
                // Auto-update first 2 digits of Supplier GSTIN if empty/partially filled
                const gstinInput = document.getElementById("supplier-gstin");
                if (gstinInput.value.length <= 2) {
                    gstinInput.value = code;
                }
                
                saveToLocalStorage();
                calculateAndUpdateInvoice();
            });

            document.getElementById("customer-state").addEventListener("change", (e) => {
                const selectedOption = e.target.options[e.target.selectedIndex];
                const code = selectedOption.dataset.code;
                document.getElementById("customer-state-code").value = code;
                
                // Auto-update place of supply to match customer state
                const placeOfSupplySelect = document.getElementById("place-of-supply");
                placeOfSupplySelect.value = e.target.value;
                
                calculateAndUpdateInvoice();
            });

            // Invoice Type change event listener to switch terms and toggle UI visibility
            document.getElementById("invoice-type").addEventListener("change", (e) => {
                const selectedType = e.target.value;
                const termsTextarea = document.getElementById("terms-text");
                
                // Swap terms
                if (selectedType === 'tax') {
                    termsTextarea.value = taxInvoiceTerms;
                } else if (selectedType === 'proforma') {
                    termsTextarea.value = proformaInvoiceTerms;
                } else if (selectedType === 'receipt') {
                    termsTextarea.value = receiptTerms;
                } else if (selectedType === 'cash') {
                    termsTextarea.value = cashReceiptTerms;
                } else {
                    termsTextarea.value = billTerms;
                }

                // Toggle Tax Mode and Payment Batches / Balance Due section visibility
                updateDocumentTypeUI(selectedType);

                // Re-render items to toggle GST rate visibility
                renderItemCards();
                
                saveToLocalStorage();
                calculateAndUpdateInvoice();
            });

            // Add item button
            document.getElementById("add-item-btn").addEventListener("click", () => {
                addNewItem();
                calculateAndUpdateInvoice();
            });

            // Add payment batch button
            const addPayBtn = document.getElementById("add-payment-btn");
            if (addPayBtn) {
                addPayBtn.addEventListener("click", () => {
                    const nextDesc = receiptPayments.length === 1 ? "Final Balance Payment after Installation & Testing" : `Payment Batch #${receiptPayments.length + 1}`;
                    addNewPaymentBatch(nextDesc, "Cash", "", 0);
                });
            }

            // Total deal amount input
            const dealAmtInput = document.getElementById("receipt-total-deal-amount");
            if (dealAmtInput) {
                dealAmtInput.addEventListener("input", () => {
                    saveToLocalStorage();
                    calculateAndUpdateInvoice();
                });
            }

            // Form inputs real-time sync with preview
            const formInputs = [
                "supplier-name", "supplier-dealer-desc", "supplier-address", "supplier-gstin", 
                "supplier-phone", "customer-billing-address", "customer-shipping-address", "customer-gstin", "customer-state",
                "invoice-number", "invoice-date", "place-of-supply", "tax-calculation-mode",
                "bank-name", "account-name", "account-number", "account-type", 
                "ifsc-code", "bank-branch", "bank-phone", "upi-id", "terms-text", 
                "signature-name", "signature-title", "show-signature", "receipt-total-deal-amount"
            ];

            formInputs.forEach(id => {
                const element = document.getElementById(id);
                if (element) {
                    element.addEventListener("input", () => {
                        saveToLocalStorage();
                        calculateAndUpdateInvoice();
                    });
                    element.addEventListener("change", () => {
                        saveToLocalStorage();
                        calculateAndUpdateInvoice();
                    });
                }
            });

            // Action Buttons
            document.getElementById("reset-terms-btn").addEventListener("click", () => {
                const currentType = document.getElementById("invoice-type").value;
                const termsTextarea = document.getElementById("terms-text");
                if (currentType === 'tax') {
                    taxInvoiceTerms = defaultTaxTerms;
                    termsTextarea.value = defaultTaxTerms;
                } else if (currentType === 'proforma') {
                    proformaInvoiceTerms = defaultProformaTerms;
                    termsTextarea.value = defaultProformaTerms;
                } else if (currentType === 'receipt') {
                    receiptTerms = defaultReceiptTerms;
                    termsTextarea.value = defaultReceiptTerms;
                } else if (currentType === 'cash') {
                    cashReceiptTerms = defaultCashTerms;
                    termsTextarea.value = defaultCashTerms;
                } else {
                    billTerms = defaultBillTerms;
                    termsTextarea.value = defaultBillTerms;
                }
                saveToLocalStorage();
                calculateAndUpdateInvoice();
            });

            document.getElementById("load-sample-btn").addEventListener("click", loadSampleData);
            document.getElementById("reset-btn").addEventListener("click", resetForm);
            document.getElementById("print-invoice-btn").addEventListener("click", () => window.print());
            document.getElementById("download-pdf-btn").addEventListener("click", downloadPDF);
            
            const themeToggleBtn = document.getElementById("theme-toggle-btn");
            if (themeToggleBtn) themeToggleBtn.addEventListener("click", toggleThemeMode);
            const sidebarThemeBtn = document.getElementById("sidebar-theme-toggle-btn");
            if (sidebarThemeBtn) sidebarThemeBtn.addEventListener("click", toggleThemeMode);
        }

        // Add a new payment batch entry
        function addNewPaymentBatch(desc = "", type = "Cash", refNo = "", amount = 0, date = "") {
            const today = new Date().toISOString().split('T')[0];
            const newBatch = {
                id: 'pay_' + Date.now() + '_' + Math.random().toString(36).substr(2, 5),
                date: date || today,
                description: desc || (receiptPayments.length === 0 ? "1st Advance - Booking Amount" : "Balance Payment after Installation"),
                type: type || "UPI",
                refNo: refNo || "",
                amount: parseFloat(amount) || 0
            };
            receiptPayments.push(newBatch);
            renderPaymentBatchCards();
            saveToLocalStorage();
            calculateAndUpdateInvoice();
        }

        // Remove a payment batch
        function removePaymentBatch(id) {
            if (receiptPayments.length <= 1) {
                alert("At least one payment batch entry is required.");
                return;
            }
            receiptPayments = receiptPayments.filter(p => p.id !== id);
            renderPaymentBatchCards();
            saveToLocalStorage();
            calculateAndUpdateInvoice();
        }

        // Update single field of payment batch
        function updatePaymentBatchField(id, field, value) {
            const batch = receiptPayments.find(p => p.id === id);
            if (batch) {
                if (field === 'amount') {
                    batch[field] = parseFloat(value) || 0;
                } else {
                    batch[field] = value;
                }
                saveToLocalStorage();
                calculateAndUpdateInvoice();
            }
        }

        // Render input cards for payment batches in editor panel
        function renderPaymentBatchCards() {
            const container = document.getElementById("payment-batches-container");
            if (!container) return;
            container.innerHTML = "";

            receiptPayments.forEach((batch, index) => {
                const card = document.createElement("div");
                card.className = "payment-batch-card";
                const isFirst = index === 0;
                const batchLabel = isFirst ? "1st Advance / Booking" : `Payment Batch #${index + 1}`;
                
                card.innerHTML = `
                    <div class="payment-card-header">
                        <span class="payment-batch-tag">${batchLabel}</span>
                        ${receiptPayments.length > 1 ? `
                            <button type="button" class="remove-batch-btn" data-id="${batch.id}" title="Remove Payment Batch">
                                <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M3 6h18M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/></svg>
                                Remove
                            </button>
                        ` : ''}
                    </div>
                    <div class="form-grid">
                        <div class="form-group">
                            <label>Date of Receipt *</label>
                            <input type="date" class="batch-date" data-id="${batch.id}" value="${batch.date || ''}" required>
                        </div>
                        <div class="form-group">
                            <label>Transaction Type *</label>
                            <select class="batch-type" data-id="${batch.id}" required>
                                <option value="Cash" ${batch.type === 'Cash' ? 'selected' : ''}>Cash</option>
                                <option value="UPI" ${batch.type === 'UPI' ? 'selected' : ''}>UPI / GPay / PhonePe</option>
                                <option value="NEFT/RTGS" ${batch.type === 'NEFT/RTGS' ? 'selected' : ''}>NEFT / RTGS</option>
                                <option value="Cheque" ${batch.type === 'Cheque' ? 'selected' : ''}>Cheque / DD</option>
                                <option value="Card/NetBanking" ${batch.type === 'Card/NetBanking' ? 'selected' : ''}>Card / Net Banking</option>
                            </select>
                        </div>
                        <div class="form-group col-span-2">
                            <label>Amount Description / Purpose *</label>
                            <input type="text" class="batch-desc" data-id="${batch.id}" list="batch-desc-suggestions" value="${batch.description || ''}" placeholder="E.g. 1st Advance - Booking Amount / Final after Installation" required>
                        </div>
                        <div class="form-group">
                            <label>Ref No / UTR / Cheque No</label>
                            <input type="text" class="batch-ref" data-id="${batch.id}" value="${batch.refNo || ''}" placeholder="E.g. UTR / UPI Ref / Chq #">
                        </div>
                        <div class="form-group">
                            <label>Amount Received (₹) *</label>
                            <input type="number" step="any" min="0" class="batch-amount" data-id="${batch.id}" value="${batch.amount !== undefined ? batch.amount : ''}" placeholder="0" required>
                        </div>
                    </div>
                `;
                container.appendChild(card);
            });

            // Bind events for batch inputs
            container.querySelectorAll(".remove-batch-btn").forEach(btn => {
                btn.addEventListener("click", (e) => {
                    removePaymentBatch(e.currentTarget.dataset.id);
                });
            });

            container.querySelectorAll(".batch-date").forEach(el => {
                el.addEventListener("input", (e) => updatePaymentBatchField(e.target.dataset.id, 'date', e.target.value));
            });
            container.querySelectorAll(".batch-type").forEach(el => {
                el.addEventListener("change", (e) => updatePaymentBatchField(e.target.dataset.id, 'type', e.target.value));
            });
            container.querySelectorAll(".batch-desc").forEach(el => {
                el.addEventListener("input", (e) => updatePaymentBatchField(e.target.dataset.id, 'description', e.target.value));
            });
            container.querySelectorAll(".batch-ref").forEach(el => {
                el.addEventListener("input", (e) => updatePaymentBatchField(e.target.dataset.id, 'refNo', e.target.value));
            });
            container.querySelectorAll(".batch-amount").forEach(el => {
                el.addEventListener("input", (e) => updatePaymentBatchField(e.target.dataset.id, 'amount', e.target.value));
            });
        }

        // Add a new empty product/service item
        function addNewItem() {
            const newItem = {
                id: 'item_' + Date.now() + '_' + Math.random().toString(36).substr(2, 5),
                description: "",
                hsn: "",
                qty: 1,
                unit: "Nos",
                rate: 0,
                discount: 0,
                gstRate: 18 // Default GST rate is 18% in India
            };
            invoiceItems.push(newItem);
            renderItemCards();
        }

        // Remove an item
        function removeItem(id) {
            if (invoiceItems.length <= 1) {
                alert("At least one item is required in the invoice.");
                return;
            }
            invoiceItems = invoiceItems.filter(item => item.id !== id);
            renderItemCards();
            calculateAndUpdateInvoice();
        }

        // Update individual item fields in the state
        function updateItemField(id, field, value) {
            const item = invoiceItems.find(item => item.id === id);
            if (item) {
                if (field === 'qty' || field === 'rate' || field === 'discount' || field === 'gstRate') {
                    item[field] = parseFloat(value) || 0;
                } else {
                    item[field] = value;
                }
                calculateAndUpdateInvoice();
            }
        }

        // Render inputs cards for all products/services in editor panel
        function renderItemCards() {
            const container = document.getElementById("items-list-container");
            container.innerHTML = "";
            const currentType = document.getElementById("invoice-type").value;
            const isNoTax = (currentType === 'bill' || currentType === 'cash');

            invoiceItems.forEach((item, index) => {
                const card = document.createElement("div");
                card.className = "item-form-card";
                card.innerHTML = `
                    <div class="item-card-header">
                        <span class="item-index">Item #${index + 1}</span>
                        <button type="button" class="remove-item-btn" data-id="${item.id}" title="Remove Item">
                            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M3 6h18M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/></svg>
                        </button>
                    </div>
                    <div class="form-grid">
                        <div class="form-group col-span-2">
                            <label>Description of Goods *</label>
                            <input type="text" class="item-desc" data-id="${item.id}" value="${item.description}" placeholder="E.g. AUTO SOFT AS 2" required>
                        </div>
                        <div class="form-group ${isNoTax ? 'hidden' : ''}">
                            <label>HSN Code *</label>
                            <input type="text" class="item-hsn" data-id="${item.id}" value="${item.hsn}" placeholder="E.g. 8421" ${isNoTax ? '' : 'required'}>
                        </div>
                        <div class="form-group">
                            <label>Unit</label>
                            <select class="item-unit" data-id="${item.id}">
                                <option value="Nos" ${item.unit === 'Nos' ? 'selected' : ''}>Nos</option>
                                <option value="Pcs" ${item.unit === 'Pcs' ? 'selected' : ''}>Pcs</option>
                                <option value="Hours" ${item.unit === 'Hours' ? 'selected' : ''}>Hours</option>
                                <option value="Days" ${item.unit === 'Days' ? 'selected' : ''}>Days</option>
                                <option value="Box" ${item.unit === 'Box' ? 'selected' : ''}>Box</option>
                                <option value="Kgs" ${item.unit === 'Kgs' ? 'selected' : ''}>Kgs</option>
                            </select>
                        </div>
                        <div class="form-group">
                            <label>Quantity *</label>
                            <input type="number" step="any" min="0.001" class="item-qty" data-id="${item.id}" value="${item.qty}" required>
                        </div>
                        <div class="form-group">
                            <label>${isNoTax ? 'Rate / Price *' : 'Rate/Price (Excl. Tax) *'}</label>
                            <input type="number" step="any" min="0" class="item-rate" data-id="${item.id}" value="${item.rate}" required>
                        </div>
                        <div class="form-group">
                            <label>Discount (%)</label>
                            <input type="number" step="any" min="0" max="100" class="item-disc" data-id="${item.id}" value="${item.discount}">
                        </div>
                        <div class="form-group ${isNoTax ? 'hidden' : ''}">
                            <label>GST Rate *</label>
                            <select class="item-gst" data-id="${item.id}">
                                <option value="18" ${item.gstRate === 18 ? 'selected' : ''}>18%</option>
                                <option value="12" ${item.gstRate === 12 ? 'selected' : ''}>12%</option>
                                <option value="5" ${item.gstRate === 5 ? 'selected' : ''}>5%</option>
                                <option value="28" ${item.gstRate === 28 ? 'selected' : ''}>28%</option>
                                <option value="0" ${item.gstRate === 0 ? 'selected' : ''}>0%</option>
                            </select>
                        </div>
                    </div>
                `;
                container.appendChild(card);
            });

            // Bind event listeners to new cards
            container.querySelectorAll(".remove-item-btn").forEach(btn => {
                btn.addEventListener("click", (e) => {
                    const id = e.currentTarget.dataset.id;
                    removeItem(id);
                });
            });

            const bindFieldClass = (className, field) => {
                container.querySelectorAll(`.${className}`).forEach(input => {
                    input.addEventListener("input", (e) => {
                        updateItemField(e.target.dataset.id, field, e.target.value);
                    });
                });
            };

            bindFieldClass("item-desc", "description");
            bindFieldClass("item-hsn", "hsn");
            bindFieldClass("item-unit", "unit");
            bindFieldClass("item-qty", "qty");
            bindFieldClass("item-rate", "rate");
            bindFieldClass("item-disc", "discount");
            bindFieldClass("item-gst", "gstRate");
        }

        // Custom Indian format rounding to integer and ending in "/-"
        function formatIndianInvoiceCurrency(amount) {
            let val = Math.round(parseFloat(amount) || 0);
            let strAmount = val.toString();
            
            // Indian Comma placement format (last 3 digits, then every 2 digits)
            let lastThree = strAmount.substring(strAmount.length - 3);
            let otherNumbers = strAmount.substring(0, strAmount.length - 3);
            if (otherNumbers !== '') {
                lastThree = ',' + lastThree;
            }
            let formatted = otherNumbers.replace(/\B(?=(\d{2})+(?!\d))/g, ",") + lastThree;
            
            return formatted + "/-";
        }

        function convertNumberToWords(amount) {
            const num = Math.round(parseFloat(amount) || 0);
            if (num === 0) return "Zero Rupees Only";

            const units = ["", "One", "Two", "Three", "Four", "Five", "Six", "Seven", "Eight", "Nine", "Ten", "Eleven", "Twelve", "Thirteen", "Fourteen", "Fifteen", "Sixteen", "Seventeen", "Eighteen", "Nineteen"];
            const tens = ["", "", "Twenty", "Thirty", "Forty", "Fifty", "Sixty", "Seventy", "Eighty", "Ninety"];

            function convertLessThanOneThousand(n) {
                if (n < 20) return units[n];
                const digit = n % 10;
                if (n < 100) return tens[Math.floor(n / 10)] + (digit ? " " + units[digit] : "");
                const hundred = Math.floor(n / 100);
                const rest = n % 100;
                return units[hundred] + " Hundred" + (rest ? " and " + convertLessThanOneThousand(rest) : "");
            }

            let word = "";
            let remaining = num;

            // Crore (1,00,00,000)
            if (remaining >= 10000000) {
                const crore = Math.floor(remaining / 10000000);
                word += convertLessThanOneThousand(crore) + " Crore ";
                remaining %= 10000000;
            }

            // Lakh (1,00,000)
            if (remaining >= 100000) {
                const lakh = Math.floor(remaining / 100000);
                word += convertLessThanOneThousand(lakh) + " Lakh ";
                remaining %= 100000;
            }

            // Thousand (1,000)
            if (remaining >= 1000) {
                const thousand = Math.floor(remaining / 1000);
                word += convertLessThanOneThousand(thousand) + " Thousand ";
                remaining %= 1000;
            }

            // Hundreds and remaining
            if (remaining > 0) {
                word += convertLessThanOneThousand(remaining);
            }

            return word.trim() + " Rupees Only";
        }

        // Master Function: Runs calculation rules and updates A4 sheet layout
        function calculateAndUpdateInvoice() {
            // 1. Gather all inputs from forms
            const sName = document.getElementById("supplier-name").value || "Supplier Business Name";
            const sDealerDesc = document.getElementById("supplier-dealer-desc").value || "";
            const sAddress = document.getElementById("supplier-address").value || "";
            const sGstin = document.getElementById("supplier-gstin").value.toUpperCase() || "-";
            const sPhone = document.getElementById("supplier-phone").value || "-";
            
            const sStateSelect = document.getElementById("supplier-state");
            const sStateCode = sStateSelect.selectedIndex > 0 ? sStateSelect.options[sStateSelect.selectedIndex].dataset.code : "";
            
            const cStateSelect = document.getElementById("customer-state");
            const cStateCode = cStateSelect.selectedIndex > 0 ? cStateSelect.options[cStateSelect.selectedIndex].dataset.code : "";
            
            const bankName = document.getElementById("bank-name").value || "-";
            const accountName = document.getElementById("account-name").value || "-";
            const accountNo = document.getElementById("account-number").value || "-";
            const accountType = document.getElementById("account-type").value || "-";
            const ifscCode = document.getElementById("ifsc-code").value.toUpperCase() || "-";
            const bankBranch = document.getElementById("bank-branch").value || "-";
            
            const cBillingDetails = document.getElementById("customer-billing-address").value || "";
            const cShippingDetails = document.getElementById("customer-shipping-address").value.trim();
            const customerGstin = document.getElementById("customer-gstin").value.trim().toUpperCase();
            
            const invNo = document.getElementById("invoice-number").value || "-";
            const invDateVal = document.getElementById("invoice-date").value;
            const taxMode = document.getElementById("tax-calculation-mode").value || "inclusive";
            const upiId = document.getElementById("upi-id").value || "-";
            
            const sigNameVal = document.getElementById("signature-name").value || "";
            const sigTitleVal = document.getElementById("signature-title").value || "Authorised Signatory";

            // Toggle signature image visibility based on user preference
            const showSignature = document.getElementById("show-signature") ? document.getElementById("show-signature").checked : true;
            const sigGraphic = document.getElementById("p-signature-graphic");
            if (sigGraphic) {
                if (showSignature) {
                    sigGraphic.style.display = "block";
                } else {
                    sigGraphic.style.display = "none";
                }
            }

            // Format Dates nicely (DD-MM-YYYY)
            const formatDate = (dateStr) => {
                if (!dateStr) return "-";
                const dateParts = dateStr.split('-');
                if (dateParts.length === 3) {
                    return `${dateParts[2]}-${dateParts[1]}-${dateParts[0]}`;
                }
                return dateStr;
            };
            const invDateFormatted = formatDate(invDateVal);

            // 2. Render Supplier static fields in Preview Sheet
            document.getElementById("p-supplier-name").textContent = sName;
            
            const invType = document.getElementById("invoice-type").value;
            const brandLogosRow = document.getElementById("p-brand-logos-row");
            const headerDivider = document.getElementById("p-header-divider");
            if (brandLogosRow) {
                if (invType === 'bill') {
                    brandLogosRow.style.display = 'none';
                } else {
                    brandLogosRow.style.display = 'flex';
                }
            }
            if (headerDivider) {
                if (invType === 'bill') {
                    headerDivider.style.display = 'none';
                } else {
                    headerDivider.style.display = 'block';
                }
            }

            // Calculate total received from all payment batches
            let totalReceived = 0;
            receiptPayments.forEach(p => {
                totalReceived += (parseFloat(p.amount) || 0);
            });

            // Calculate product items total
            let itemsTotal = 0;
            invoiceItems.forEach(item => {
                const qty = item.qty || 0;
                const rate = item.rate || 0;
                const disc = item.discount || 0;
                const gstRate = item.gstRate || 0;
                if (invType === 'bill' || invType === 'cash' || invType === 'receipt') {
                    itemsTotal += (qty * rate * (1 - disc / 100));
                } else if (taxMode === 'inclusive') {
                    itemsTotal += (qty * rate * (1 - disc / 100));
                } else {
                    const taxable = (qty * rate * (1 - disc / 100));
                    itemsTotal += taxable * (1 + gstRate / 100);
                }
            });

            // Sync total deal value
            const dealAmtInput = document.getElementById("receipt-total-deal-amount");
            let totalDealVal = parseFloat(dealAmtInput ? dealAmtInput.value : 0) || 0;
            if (totalDealVal === 0 && itemsTotal > 0) {
                totalDealVal = itemsTotal;
                if (dealAmtInput && (invType === 'receipt' || invType === 'cash')) {
                    dealAmtInput.value = Math.round(totalDealVal);
                }
            } else if (totalDealVal === 0) {
                totalDealVal = totalReceived;
            }

            const balanceDue = Math.max(0, totalDealVal - totalReceived);

            // Determine status text
            let statusText = "PAYMENT RECEIVED IN FULL";
            let statusClass = "badge-paid";
            if (totalReceived === 0) {
                statusText = "PENDING PAYMENT";
                statusClass = "badge-advance";
            } else if (balanceDue > 0) {
                if (receiptPayments.length <= 1) {
                    statusText = "1ST ADVANCE RECEIVED";
                    statusClass = "badge-advance";
                } else {
                    statusText = "PARTIALLY PAID / BATCH PAYMENT";
                    statusClass = "badge-partial";
                }
            } else {
                statusText = "FULL & FINAL PAYMENT RECEIVED";
                statusClass = "badge-paid";
            }

            // Update sidebar payment summary
            const statTotalDeal = document.getElementById("stat-total-deal");
            const statTotalReceived = document.getElementById("stat-total-received");
            const statTotalBalance = document.getElementById("stat-total-balance");
            const statStatusBadge = document.getElementById("stat-status-badge");

            if (statTotalDeal) statTotalDeal.textContent = formatIndianInvoiceCurrency(totalDealVal);
            if (statTotalReceived) statTotalReceived.textContent = formatIndianInvoiceCurrency(totalReceived);
            if (statTotalBalance) statTotalBalance.textContent = formatIndianInvoiceCurrency(balanceDue);
            if (statStatusBadge) {
                statStatusBadge.className = `badge-status ${statusClass}`;
                statStatusBadge.textContent = statusText;
            }

            const previewTitle = document.getElementById("p-invoice-title");
            if (previewTitle) {
                if (invType === 'receipt') {
                    previewTitle.textContent = 'RECEIPT';
                } else if (invType === 'cash') {
                    previewTitle.textContent = 'CASH RECEIPT';
                } else if (invType === 'bill') {
                    previewTitle.textContent = 'BILL RECEIPT';
                } else if (invType === 'proforma') {
                    previewTitle.textContent = 'PROFORMA INVOICE';
                } else {
                    previewTitle.textContent = 'TAX INVOICE';
                }
            }
            const previewLabel = document.getElementById("p-invoice-label");
            if (previewLabel) {
                if (invType === 'receipt' || invType === 'cash') {
                    previewLabel.textContent = 'Receipt No:';
                } else if (invType === 'bill') {
                    previewLabel.textContent = 'Bill No:';
                } else if (invType === 'proforma') {
                    previewLabel.textContent = 'Proforma No:';
                } else {
                    previewLabel.textContent = 'Invoice No:';
                }
            }
            const dateLabel = document.getElementById("p-date-label");
            if (dateLabel) {
                if (invType === 'receipt' || invType === 'cash') {
                    dateLabel.textContent = 'Date of Receipt';
                } else if (invType === 'bill') {
                    dateLabel.textContent = 'Date';
                } else {
                    dateLabel.textContent = 'Invoice Date';
                }
            }

            const billingHeader = document.getElementById("p-billing-header");
            if (billingHeader) {
                billingHeader.textContent = (invType === 'receipt' || invType === 'cash') ? "RECEIVED WITH THANKS FROM :" : "BILLING ADDRESS :";
            }
            const posHeader = document.getElementById("p-pos-header");
            if (posHeader) {
                posHeader.textContent = (invType === 'receipt' || invType === 'cash') ? "PAYMENT & ORDER SUMMARY :" : "SHIPPING ADDRESS :";
            }
            
            let supplierHTML = sAddress.replace(/\n/g, "<br>") + "<br>";
            if (sPhone) supplierHTML += `Ph.No : ${sPhone}<br>`;
            if (sGstin && invType !== 'bill' && invType !== 'cash' && invType !== 'receipt') supplierHTML += `<strong>GSTIN : ${sGstin}</strong><br>`;
            if (sDealerDesc) supplierHTML += `<strong>${sDealerDesc}</strong>`;
            document.getElementById("p-supplier-address-details").innerHTML = supplierHTML;
            
            document.getElementById("p-invoice-number").textContent = invNo;
            document.getElementById("p-invoice-date").textContent = invDateFormatted;

            // Parse Customer Billing Info
            const parseCustomerDetails = (text) => {
                const lines = text.split('\n').map(l => l.trim()).filter(Boolean);
                let name = "-";
                let mobile = "-";
                let email = "-";
                let gstin = "URP";
                let addressLines = [];

                if (lines.length > 0) {
                    name = lines[0];
                    for (let i = 1; i < lines.length; i++) {
                        const line = lines[i];
                        const lineUpper = line.toUpperCase();
                        
                        if (lineUpper.includes("GSTIN") || lineUpper.includes("GST")) {
                            const match = line.match(/[0-9]{2}[A-Z]{5}[0-9]{4}[A-Z]{1}[1-9A-Z]{1}Z[0-9A-Z]{1}/i);
                            gstin = match ? match[0].toUpperCase() : line.replace(/gstin\s*:\s*/i, "").trim().toUpperCase();
                        }
                        else if (lineUpper.includes("PH.NO") || lineUpper.includes("PHONE") || lineUpper.includes("MOBILE") || lineUpper.includes("MOB")) {
                            mobile = line.replace(/(ph\.no|phone|mobile|mob)\s*:\s*/i, "").trim();
                        }
                        else if (line.includes("@")) {
                            email = line.replace(/email\s*:\s*/i, "").trim();
                        }
                        else {
                            addressLines.push(line);
                        }
                    }
                }
                
                let address = addressLines.join(", ") || "-";
                return { name, address, mobile, email, gstin };
            };

            const parsedCust = parseCustomerDetails(cBillingDetails);
            const shippingSource = cShippingDetails || cBillingDetails;
            const parsedShipping = parseCustomerDetails(shippingSource);
            
            let finalCustomerGstin = customerGstin;
            if (!finalCustomerGstin) {
                if (parsedCust.gstin && parsedCust.gstin !== "URP") {
                    finalCustomerGstin = parsedCust.gstin;
                } else if (parsedShipping.gstin && parsedShipping.gstin !== "URP") {
                    finalCustomerGstin = parsedShipping.gstin;
                } else {
                    finalCustomerGstin = "";
                }
            }
            
            parsedCust.gstin = finalCustomerGstin;
            parsedShipping.gstin = finalCustomerGstin;
            
            const customerStateText = cStateSelect.selectedIndex > 0 ? cStateSelect.value : "-";

            const buildCustomerAddressHTML = (parsed) => {
                let html = `<strong>${parsed.name}</strong><br>`;
                if (parsed.address && parsed.address !== "-") {
                    html += parsed.address.replace(/,\s*/g, ",<br>") + "<br>";
                }
                if (parsed.mobile && parsed.mobile !== "-") {
                    html += `Mobile: ${parsed.mobile}<br>`;
                }
                if (parsed.email && parsed.email !== "-") {
                    html += `Email: ${parsed.email}<br>`;
                }
                if (parsed.gstin && parsed.gstin !== "URP" && parsed.gstin !== "" && invType !== 'bill' && invType !== 'cash' && invType !== 'receipt') {
                    html += `<strong>GSTIN : ${parsed.gstin}</strong>`;
                }
                return html;
            };

            // Populate Billing Address
            document.getElementById("p-customer-address-details").innerHTML = buildCustomerAddressHTML(parsedCust);

            // Populate Shipping Address / Payment Details
            if (invType === 'receipt' || invType === 'cash') {
                const custPhone = (parsedCust.mobile && parsedCust.mobile !== "-") ? parsedCust.mobile : ((parsedShipping.mobile && parsedShipping.mobile !== "-") ? parsedShipping.mobile : "-");
                const balDisplay = balanceDue > 0 
                    ? `<strong style="color: #b91c1c;">${formatIndianInvoiceCurrency(balanceDue)}</strong> <span style="font-size: 8.5px; color: #b91c1c; font-weight: 600;">(Payable after Installation)</span>` 
                    : `<strong style="color: #15803d;">NIL</strong> <span style="font-size: 8.5px; color: #15803d; font-weight: 600;">(Full Settlement)</span>`;

                document.getElementById("p-place-of-supply-display").innerHTML = `
                    <strong>Total Order Value :</strong> ${formatIndianInvoiceCurrency(totalDealVal)}<br>
                    <strong>Total Received :</strong> <span style="color: #15803d; font-weight: bold;">${formatIndianInvoiceCurrency(totalReceived)}</span><br>
                    <strong>Balance Payable :</strong> ${balDisplay}<br>
                    <strong>Payment Status :</strong> <span style="font-weight: 800; color: #0072bc;">${statusText}</span><br>
                    <strong>Customer Contact :</strong> ${custPhone}
                `;
            } else {
                document.getElementById("p-place-of-supply-display").innerHTML = buildCustomerAddressHTML(parsedShipping);
            }

            // Determine GST Type (CGST + SGST vs IGST)
            let isIntraState = true;
            if (sStateCode !== "" && cStateCode !== "") {
                isIntraState = (sStateCode === cStateCode);
            }
            
            // 3. Render Table Headers dynamically
            const tableHead = document.getElementById("p-table-head");
            const tableBody = document.getElementById("p-items-tbody");
            tableBody.innerHTML = "";

            if (invType === 'receipt' || invType === 'cash') {
                // MONEY / PAYMENT RECEIPT TABLE: Shows batches with Amount Description, Transaction Type, Ref No, Date of Receipt
                tableHead.innerHTML = `
                    <th style="width: 5%; text-align: center;">SL.</th>
                    <th style="width: 15%; text-align: center;">DATE OF RECEIPT</th>
                    <th style="width: 38%; text-align: left;">AMOUNT DESCRIPTION / PURPOSE</th>
                    <th style="width: 14%; text-align: center;">TRANSACTION TYPE</th>
                    <th style="width: 14%; text-align: center;">REF NO / UTR</th>
                    <th style="width: 14%; text-align: right;">AMOUNT (RS)</th>
                `;

                receiptPayments.forEach((p, idx) => {
                    const pDate = formatDate(p.date);
                    const pDesc = p.description || (idx === 0 ? "1st Advance - Booking Amount" : "Payment Batch");
                    const pType = p.type || "Cash";
                    const pRef = p.refNo || "-";
                    const pAmt = parseFloat(p.amount) || 0;

                    const row = document.createElement("tr");
                    row.innerHTML = `
                        <td style="text-align: center;">${idx + 1}</td>
                        <td style="text-align: center; font-weight: 600;">${pDate}</td>
                        <td style="text-align: left;"><strong>${pDesc}</strong></td>
                        <td style="text-align: center;"><span class="badge-type-pill">${pType}</span></td>
                        <td style="text-align: center; font-family: monospace; font-size: 8.5px;">${pRef}</td>
                        <td style="text-align: right; font-weight: bold;">${formatIndianInvoiceCurrency(pAmt)}</td>
                    `;
                    tableBody.appendChild(row);
                });

                // Add filler rows to maintain vertical grid lines to a minimum of 7 rows
                const minRows = 7;
                const currentBatchCount = receiptPayments.length;
                if (currentBatchCount < minRows) {
                    const fillerCount = minRows - currentBatchCount;
                    for (let i = 0; i < fillerCount; i++) {
                        const fillerRow = document.createElement("tr");
                        fillerRow.className = "filler-row";
                        fillerRow.innerHTML = `
                            <td>&nbsp;</td>
                            <td>&nbsp;</td>
                            <td>&nbsp;</td>
                            <td>&nbsp;</td>
                            <td>&nbsp;</td>
                            <td>&nbsp;</td>
                        `;
                        tableBody.appendChild(fillerRow);
                    }
                }

                // Append single TOTAL Row
                const rowTotal = document.createElement("tr");
                rowTotal.className = "total-row";
                rowTotal.innerHTML = `
                    <td colspan="5" style="text-align: left; font-weight: 800; text-transform: uppercase;">TOTAL AMOUNT RECEIVED</td>
                    <td style="text-align: right; font-weight: 800; font-size: 11px;">${formatIndianInvoiceCurrency(totalReceived)}</td>
                `;
                tableBody.appendChild(rowTotal);

                // If balance is due, append Deal breakdown row
                if (totalDealVal > totalReceived) {
                    const rowBal = document.createElement("tr");
                    rowBal.innerHTML = `
                        <td colspan="3" style="text-align: left; font-size: 9px; padding: 4px 8px; background: #f8fafc; border-top: 1px solid #000;">
                            <strong>Total Agreed Deal Amount:</strong> ${formatIndianInvoiceCurrency(totalDealVal)}
                        </td>
                        <td colspan="3" style="text-align: right; font-size: 9px; padding: 4px 8px; background: #f8fafc; border-top: 1px solid #000; color: #b91c1c;">
                            <strong>Balance Payable (After Installation):</strong> <strong style="font-size: 10px;">${formatIndianInvoiceCurrency(balanceDue)}</strong>
                        </td>
                    `;
                    tableBody.appendChild(rowBal);
                }

                // Append Amount in Words row
                const rowWords = document.createElement("tr");
                rowWords.className = "amount-words-row";
                rowWords.innerHTML = `
                    <td colspan="6" style="text-align: left; font-weight: 600; padding: 5px 8px; font-size: 9px; background: #ffffff;">
                        <strong>Amount Received in Words:</strong> <span style="font-weight: 700; text-transform: capitalize;">${convertNumberToWords(totalReceived)}</span>
                    </td>
                `;
                tableBody.appendChild(rowWords);

            } else {
                // INVOICE MODES (Tax, Proforma, Bill)
                if (invType === 'bill') {
                    tableHead.innerHTML = `
                        <th style="width: 5%; text-align: center;">SL. NO.</th>
                        <th style="width: 55%; text-align: left;">PRODUCT</th>
                        <th style="width: 13%; text-align: right;">PRICE</th>
                        <th style="width: 12%; text-align: center;">QTY / NOS.</th>
                        <th style="width: 15%; text-align: right;">AMOUNT (RS)</th>
                    `;
                } else if (isIntraState) {
                    tableHead.innerHTML = `
                        <th style="width: 5%; text-align: center;">SL. NO.</th>
                        <th style="width: 35%; text-align: left;">PRODUCT</th>
                        <th style="width: 10%; text-align: center;">HSN CODE</th>
                        <th style="width: 10%; text-align: right;">PRICE</th>
                        <th style="width: 10%; text-align: center;">QTY / NOS.</th>
                        <th style="width: 8%; text-align: right;">CGST</th>
                        <th style="width: 8%; text-align: right;">SGST</th>
                        <th style="width: 8%; text-align: right;">GST</th>
                        <th style="width: 12%; text-align: right;">AMOUNT (RS)</th>
                    `;
                } else {
                    tableHead.innerHTML = `
                        <th style="width: 5%; text-align: center;">SL. NO.</th>
                        <th style="width: 40%; text-align: left;">PRODUCT</th>
                        <th style="width: 10%; text-align: center;">HSN CODE</th>
                        <th style="width: 10%; text-align: right;">PRICE</th>
                        <th style="width: 10%; text-align: center;">QTY / NOS.</th>
                        <th style="width: 10%; text-align: right;">IGST</th>
                        <th style="width: 10%; text-align: right;">GST</th>
                        <th style="width: 12%; text-align: right;">AMOUNT (RS)</th>
                    `;
                }

                // 4. Math Calculations & Row Renderings for Invoices
                let totalTaxable = 0;
                let totalCgst = 0;
                let totalSgst = 0;
                let totalIgst = 0;
                let totalInvoice = 0;

                invoiceItems.forEach((item, index) => {
                    const qty = item.qty || 0;
                    const rate = item.rate || 0;
                    const discountPct = item.discount || 0;
                    const gstRate = item.gstRate || 0;
                    const hsn = item.hsn || "";

                    let taxableValue = 0;
                    let cgstAmount = 0;
                    let sgstAmount = 0;
                    let igstAmount = 0;
                    let taxAmount = 0;
                    let totalRowValue = 0;
                    let displayRate = 0;

                    if (invType === 'bill') {
                        totalRowValue = qty * rate * (1 - discountPct / 100);
                        taxableValue = totalRowValue;
                        displayRate = rate;
                        taxAmount = 0;
                    } else if (taxMode === "inclusive") {
                        totalRowValue = qty * rate * (1 - discountPct / 100);
                        taxableValue = totalRowValue / (1 + gstRate / 100);
                        taxAmount = totalRowValue - taxableValue;
                        displayRate = rate / (1 + gstRate / 100);
                    } else {
                        const rawTotal = qty * rate;
                        const discountAmount = rawTotal * (discountPct / 100);
                        taxableValue = rawTotal - discountAmount;
                        taxAmount = taxableValue * (gstRate / 100);
                        totalRowValue = taxableValue + taxAmount;
                        displayRate = rate;
                    }

                    if (invType !== 'bill') {
                        if (isIntraState) {
                            cgstAmount = taxAmount / 2;
                            sgstAmount = taxAmount / 2;
                            totalCgst += cgstAmount;
                            totalSgst += sgstAmount;
                        } else {
                            igstAmount = taxAmount;
                            totalIgst += igstAmount;
                        }
                    }

                    totalTaxable += taxableValue;
                    totalInvoice += totalRowValue;

                    // Render main item row
                    const row = document.createElement("tr");
                    const qtyText = (item.unit && item.unit.toLowerCase() === 'nos') ? `${qty}no's` : `${qty} ${item.unit || ''}`;
                    
                    if (invType === 'bill') {
                        row.innerHTML = `
                            <td style="text-align: center;">${index + 1}</td>
                            <td style="text-align: left;"><strong>${item.description || 'Description'}</strong></td>
                            <td style="text-align: right;">${formatIndianInvoiceCurrency(displayRate)}</td>
                            <td style="text-align: center;">${qtyText}</td>
                            <td style="text-align: right; font-weight: bold;">${formatIndianInvoiceCurrency(totalRowValue)}</td>
                        `;
                    } else if (isIntraState) {
                        row.innerHTML = `
                            <td style="text-align: center;">${index + 1}</td>
                            <td style="text-align: left;"><strong>${item.description || 'Description'}</strong></td>
                            <td style="text-align: center;">${hsn}</td>
                            <td style="text-align: right;">${formatIndianInvoiceCurrency(displayRate)}</td>
                            <td style="text-align: center;">${qtyText}</td>
                            <td style="text-align: right;">${formatIndianInvoiceCurrency(cgstAmount)}</td>
                            <td style="text-align: right;">${formatIndianInvoiceCurrency(sgstAmount)}</td>
                            <td style="text-align: right;">${formatIndianInvoiceCurrency(taxAmount)}</td>
                            <td style="text-align: right; font-weight: bold;">${formatIndianInvoiceCurrency(totalRowValue)}</td>
                        `;
                    } else {
                        row.innerHTML = `
                            <td style="text-align: center;">${index + 1}</td>
                            <td style="text-align: left;"><strong>${item.description || 'Description'}</strong></td>
                            <td style="text-align: center;">${hsn}</td>
                            <td style="text-align: right;">${formatIndianInvoiceCurrency(displayRate)}</td>
                            <td style="text-align: center;">${qtyText}</td>
                            <td style="text-align: right;">${formatIndianInvoiceCurrency(igstAmount)}</td>
                            <td style="text-align: right;">${formatIndianInvoiceCurrency(taxAmount)}</td>
                            <td style="text-align: right; font-weight: bold;">${formatIndianInvoiceCurrency(totalRowValue)}</td>
                        `;
                    }
                    tableBody.appendChild(row);
                });

                // 5. Add filler rows to maintain vertical grid lines to a minimum of 8 rows
                const minRows = 8;
                const currentItemCount = invoiceItems.length;
                if (currentItemCount < minRows) {
                    const fillerCount = minRows - currentItemCount;
                    for (let i = 0; i < fillerCount; i++) {
                        const fillerRow = document.createElement("tr");
                        fillerRow.className = "filler-row";
                        if (invType === 'bill') {
                            fillerRow.innerHTML = `
                                <td>&nbsp;</td>
                                <td>&nbsp;</td>
                                <td>&nbsp;</td>
                                <td>&nbsp;</td>
                                <td>&nbsp;</td>
                            `;
                        } else if (isIntraState) {
                            fillerRow.innerHTML = `
                                <td>&nbsp;</td>
                                <td>&nbsp;</td>
                                <td>&nbsp;</td>
                                <td>&nbsp;</td>
                                <td>&nbsp;</td>
                                <td>&nbsp;</td>
                                <td>&nbsp;</td>
                                <td>&nbsp;</td>
                                <td>&nbsp;</td>
                            `;
                        } else {
                            fillerRow.innerHTML = `
                                <td>&nbsp;</td>
                                <td>&nbsp;</td>
                                <td>&nbsp;</td>
                                <td>&nbsp;</td>
                                <td>&nbsp;</td>
                                <td>&nbsp;</td>
                                <td>&nbsp;</td>
                                <td>&nbsp;</td>
                            `;
                        }
                        tableBody.appendChild(fillerRow);
                    }
                }

                // 6. Append single TOTAL Row
                const rowTotal = document.createElement("tr");
                rowTotal.className = "total-row";
                if (invType === 'bill') {
                    rowTotal.innerHTML = `
                        <td colspan="4" style="text-align: left; font-weight: 800; text-transform: uppercase;">TOTAL</td>
                        <td style="text-align: right; font-weight: 800;">${formatIndianInvoiceCurrency(totalInvoice)}</td>
                    `;
                } else if (isIntraState) {
                    rowTotal.innerHTML = `
                        <td colspan="8" style="text-align: left; font-weight: 800; text-transform: uppercase;">TOTAL</td>
                        <td style="text-align: right; font-weight: 800;">${formatIndianInvoiceCurrency(totalInvoice)}</td>
                    `;
                } else {
                    rowTotal.innerHTML = `
                        <td colspan="7" style="text-align: left; font-weight: 800; text-transform: uppercase;">TOTAL</td>
                        <td style="text-align: right; font-weight: 800;">${formatIndianInvoiceCurrency(totalInvoice)}</td>
                    `;
                }
                tableBody.appendChild(rowTotal);

                // If advance/batch payment was recorded, show deduction & balance payable (excluded for Tax Invoice)
                if (invType !== 'tax' && totalReceived > 0) {
                    const invBalance = Math.max(0, totalInvoice - totalReceived);
                    const colSpan = (invType === 'bill') ? 4 : (isIntraState ? 8 : 7);
                    
                    const rowAdvance = document.createElement("tr");
                    rowAdvance.innerHTML = `
                        <td colspan="${colSpan}" style="text-align: left; font-size: 9px; padding: 3px 8px; background: #f8fafc; border-top: 1px dashed #000;">
                            <span>Less: Advance / Received (${receiptPayments.map(p => p.description || p.type).join(', ')})</span>
                        </td>
                        <td style="text-align: right; font-size: 9px; padding: 3px 8px; background: #f8fafc; border-top: 1px dashed #000; color: #15803d; font-weight: bold;">
                            - ${formatIndianInvoiceCurrency(totalReceived)}
                        </td>
                    `;
                    tableBody.appendChild(rowAdvance);

                    const rowNetBal = document.createElement("tr");
                    rowNetBal.innerHTML = `
                        <td colspan="${colSpan}" style="text-align: left; font-size: 9.5px; padding: 4px 8px; font-weight: bold; background: #f1f5f9; border-top: 1px solid #000;">
                            BALANCE PAYABLE AFTER INSTALLATION
                        </td>
                        <td style="text-align: right; font-size: 10px; padding: 4px 8px; font-weight: 800; background: #f1f5f9; border-top: 1px solid #000; color: #b91c1c;">
                            ${formatIndianInvoiceCurrency(invBalance)}
                        </td>
                    `;
                    tableBody.appendChild(rowNetBal);
                }

                // Append Amount in Words row
                const rowWords = document.createElement("tr");
                rowWords.className = "amount-words-row";
                const colSpan = (invType === 'bill') ? 5 : (isIntraState ? 9 : 8);
                rowWords.innerHTML = `
                    <td colspan="${colSpan}" style="text-align: left; font-weight: 600; padding: 5px 8px; font-size: 9px; background: #ffffff;">
                        <strong>Amount in Words:</strong> <span style="font-weight: 700; text-transform: capitalize;">${convertNumberToWords(totalInvoice)}</span>
                    </td>
                `;
                tableBody.appendChild(rowWords);
            }

            // 7. Populate Terms list
            const termsContainer = document.getElementById("p-terms-list");
            termsContainer.innerHTML = "";
            const termsVal = document.getElementById("terms-text").value || "";
            const termsLines = termsVal.split("\n").map(line => line.trim()).filter(Boolean);
            termsLines.forEach(line => {
                const li = document.createElement("li");
                const cleanedLine = line.replace(/^\s*\d+[\s\.\)\-]+\s*/, '');
                li.textContent = cleanedLine;
                termsContainer.appendChild(li);
            });

            // 8. Bank Details / Payment Acknowledgement Display
            const bankHeader = document.getElementById("p-bank-details-header");
            const bankContent = document.getElementById("p-bank-details-content");
            if (bankHeader && bankContent) {
                if (invType === 'receipt' || invType === 'cash') {
                    bankHeader.textContent = "PAYMENT ACKNOWLEDGEMENT & BANK DETAILS";
                    const latestBatch = receiptPayments[receiptPayments.length - 1] || {};
                    const latestTxStr = latestBatch.type ? `${latestBatch.type}${latestBatch.refNo ? ' (Ref: ' + latestBatch.refNo + ')' : ''}` : 'Cash';
                    
                    let balNote = '';
                    if (balanceDue > 0) {
                        balNote = `
                            <p style="margin-top: 3px; padding-top: 3px; border-top: 1px dashed #777; color: #b91c1c;">
                                <strong>Balance Due: ${formatIndianInvoiceCurrency(balanceDue)}</strong> (Payable upon / after installation)
                            </p>
                            <p>For balance payment, send via UPI: <strong>${upiId}</strong> or RTGS/NEFT to <strong>${bankName}</strong> A/c: <strong>${accountNo}</strong> (IFSC: <strong>${ifscCode}</strong>)</p>
                        `;
                    } else {
                        balNote = `
                            <p style="margin-top: 3px; padding-top: 3px; border-top: 1px dashed #777; color: #15803d;">
                                <strong>Payment Status: RECEIVED IN FULL WITH THANKS</strong>
                            </p>
                        `;
                    }

                    bankContent.innerHTML = `
                        <p>Total Order Value : <strong>${formatIndianInvoiceCurrency(totalDealVal)}</strong></p>
                        <p>Total Received : <strong style="color: #15803d;">${formatIndianInvoiceCurrency(totalReceived)}</strong> (In words: ${convertNumberToWords(totalReceived)})</p>
                        <p>Latest Transaction : <span>${latestTxStr} on ${formatDate(latestBatch.date)}</span></p>
                        ${balNote}
                    `;
                } else {
                    bankHeader.textContent = "A/C DETAILS FOR RTGS & NEFT";
                    bankContent.innerHTML = `
                        <p>Name : <strong id="p-bank-acc-name">${accountName}</strong></p>
                        <p>A/c. No. <strong id="p-bank-acc-no">${accountNo}</strong></p>
                        <p>Type of Account : <span id="p-bank-acc-type">${accountType}</span></p>
                        <p>Bank: <span id="p-bank-name">${bankName}</span></p>
                        <p>Branch : <span id="p-bank-branch">${bankBranch}</span></p>
                        <p>IFSC Code : <strong id="p-bank-ifsc">${ifscCode}</strong></p>
                    `;
                }
            } else {
                const bAccName = document.getElementById("p-bank-acc-name");
                if (bAccName) bAccName.textContent = accountName;
                const bAccNo = document.getElementById("p-bank-acc-no");
                if (bAccNo) bAccNo.textContent = accountNo;
                const bAccType = document.getElementById("p-bank-acc-type");
                if (bAccType) bAccType.textContent = accountType;
                const bBankName = document.getElementById("p-bank-name");
                if (bBankName) bBankName.textContent = bankName;
                const bBranch = document.getElementById("p-bank-branch");
                if (bBranch) bBranch.textContent = bankBranch;
                const bIfsc = document.getElementById("p-bank-ifsc");
                if (bIfsc) bIfsc.textContent = ifscCode;
            }
        }

        // Download PDF using html2pdf.js
        function downloadPDF(e) {
            e.preventDefault();
            
            const element = document.getElementById('invoice-sheet');
            const invoiceNumber = document.getElementById("invoice-number").value || "Draft";
            const invType = document.getElementById("invoice-type").value;
            let prefix = "Invoice";
            if (invType === 'receipt') prefix = "Receipt";
            else if (invType === 'cash') prefix = "CashReceipt";
            else if (invType === 'bill') prefix = "BillReceipt";
            else if (invType === 'proforma') prefix = "ProformaInvoice";
            else prefix = "TaxInvoice";
            
            const opt = {
                margin:       0, // Zero margin to match exact A4 layout dimensions
                filename:     `${invoiceNumber.replace(/\//g, '-')}.pdf`,
                image:        { type: 'jpeg', quality: 0.98 },
                html2canvas:  { 
                    scale: 2, 
                    useCORS: true, 
                    letterRendering: true,
                    scrollY: 0, 
                    scrollX: 0,
                    onclone: (clonedDoc) => {
                        const sheet = clonedDoc.getElementById('invoice-sheet');
                        if (sheet) {
                            sheet.style.boxShadow = 'none';
                            sheet.style.border = 'none';
                            sheet.style.margin = '0';
                        }
                    }
                },
                jsPDF:        { unit: 'mm', format: 'a4', orientation: 'portrait' },
                pagebreak:    { mode: 'legacy' }
            };
            
            // Add small visual loading state
            const btn = document.getElementById("download-pdf-btn");
            const originalHTML = btn.innerHTML;
            btn.disabled = true;
            btn.innerHTML = `<svg class="spinner" width="16" height="16" viewBox="0 0 50 50" style="animation: rotate 1s linear infinite; margin-right: 8px;"><circle class="path" cx="25" cy="25" r="20" fill="none" stroke="currentColor" stroke-width="5" style="stroke-linecap: round; animation: dash 1.5s ease-in-out infinite;"></circle></svg> Generating...`;
            
            // CSS keyframes styling injection for spinner if not present
            if (!document.getElementById("spinner-styles")) {
                const style = document.createElement("style");
                style.id = "spinner-styles";
                style.innerHTML = `
                    @keyframes rotate { 100% { transform: rotate(360deg); } }
                    @keyframes dash { 0% { stroke-dasharray: 1, 150; stroke-dashoffset: 0; } 50% { stroke-dasharray: 90, 150; stroke-dashoffset: -35; } 100% { stroke-dasharray: 90, 150; stroke-dashoffset: -124; } }
                `;
                document.head.appendChild(style);
            }

            // Run html2pdf
            html2pdf().set(opt).from(element).save().then(() => {
                btn.disabled = false;
                btn.innerHTML = originalHTML;
            }).catch(err => {
                console.error(err);
                alert("Error exporting PDF. Please use the Print option instead.");
                btn.disabled = false;
                btn.innerHTML = originalHTML;
            });
        }

        // Load pre-configured sample data for instant demo matching provided image
        function loadSampleData() {
            // Supplier
            document.getElementById("supplier-name").value = "SS WATER MANAGEMENT";
            document.getElementById("supplier-dealer-desc").value = "AUTHORIZED DEALER FOR ION EXCHANGE INDIA LTD";
            document.getElementById("supplier-address").value = "H.No.6-32/12/1,Sai Aishwarya Colony,\nRoad No 8, Parvathapur,Medipally,Medchal";
            document.getElementById("supplier-gstin").value = "36DIYPG8223A1Z5";
            document.getElementById("supplier-phone").value = "9581826599";
            
            const supplierState = document.getElementById("supplier-state");
            supplierState.value = "Telangana";
            document.getElementById("supplier-state-code").value = "36";

            // Customer / Billing Details Text Area
            document.getElementById("customer-billing-address").value = "Jane Doe\nManager\nPlot No. 12, Sector 4\nTech Park, Madhapur\nHyderabad\n500081\nPh.No : 9876543210";
            
            const customerState = document.getElementById("customer-state");
            customerState.value = "Telangana";
            document.getElementById("customer-state-code").value = "36";

            // Meta
            document.getElementById("invoice-type").value = "tax";
            document.getElementById("invoice-number").value = "01";
            document.getElementById("invoice-date").value = "2026-04-04";
            document.getElementById("customer-gstin").value = "";
            document.getElementById("tax-calculation-mode").value = "inclusive";

            // Place of Supply: Telangana (intra-state split CGST/SGST)
            const placeOfSupply = document.getElementById("place-of-supply");
            placeOfSupply.value = "Telangana";
            
            // Bank Details
            document.getElementById("bank-name").value = "STATE BANK OF INDIA";
            document.getElementById("account-name").value = "SS WATER MANAGEMENT";
            document.getElementById("account-number").value = "45683776413";
            document.getElementById("account-type").value = "Current Account";
            document.getElementById("ifsc-code").value = "SBIN0021831";
            document.getElementById("bank-branch").value = "PRAGATHI NAGAR,KUKATPALLY";
            document.getElementById("bank-phone").value = "9581826599";
            document.getElementById("upi-id").value = "8790513762-2@ybl";

            // Terms
            taxInvoiceTerms = "GOODS ONCE SOLD WILL NOT BE TAKEN BACK OR EXCHANGED\nONE YEAR WARRANTY FROM THE DATE OF INSTALLATION.\nCONSUMABLES NOT COVERED UNDER WARRANTY.\nInterest at the rate of 24% will be charged if the payment is not received within 15 days from the date of Delivery Challan.";
            proformaInvoiceTerms = defaultProformaTerms;
            receiptTerms = defaultReceiptTerms;
            document.getElementById("terms-text").value = taxInvoiceTerms;

            // Signatures
            document.getElementById("signature-name").value = "G.Ranjith";
            document.getElementById("signature-title").value = "";

            // Items
            invoiceItems = [
                {
                    id: 'item_1',
                    description: "AUTO SOFT AS 2",
                    hsn: "8421",
                    qty: 1,
                    unit: "Nos",
                    rate: 46610,
                    discount: 0,
                    gstRate: 18
                }
            ];

            // Sample Payment Batches (Advance + Balance post-installation)
            receiptPayments = [
                {
                    id: 'pay_sample_1',
                    date: '2026-04-04',
                    description: "1st Advance - Booking Amount (Ion Exchange System)",
                    type: "UPI",
                    refNo: "UPI/26040401827",
                    amount: 20000
                },
                {
                    id: 'pay_sample_2',
                    date: '2026-04-10',
                    description: "Final Balance Payment after Installation & Testing",
                    type: "Cash",
                    refNo: "VCH-0941",
                    amount: 26610
                }
            ];

            const dealAmtInput = document.getElementById("receipt-total-deal-amount");
            if (dealAmtInput) {
                dealAmtInput.value = "46610";
            }

            renderItemCards();
            renderPaymentBatchCards();
            updateDocumentTypeUI(document.getElementById("invoice-type").value);
            saveToLocalStorage();
            calculateAndUpdateInvoice();
        }

        // Reset Form fields and clear state
        function resetForm() {
            if (confirm("Are you sure you want to clear the invoice form?")) {
                // Clear Local Storage
                localStorage.removeItem("gst_supplier_profile_target");
                
                // Clear forms
                document.getElementById("invoice-form").reset();
                
                // Reset states
                taxInvoiceTerms = defaultTaxTerms;
                proformaInvoiceTerms = defaultProformaTerms;
                receiptTerms = defaultReceiptTerms;
                cashReceiptTerms = defaultCashTerms;
                billTerms = defaultBillTerms;

                populateStateDropdowns();
                document.getElementById("invoice-type").value = "tax";
                updateDocumentTypeUI("tax");
                document.getElementById("terms-text").value = defaultTaxTerms;
                document.getElementById("supplier-state-code").value = "";
                document.getElementById("customer-state-code").value = "";
                
                // Set date
                const today = new Date().toISOString().split('T')[0];
                document.getElementById("invoice-date").value = today;

                // Reset Payment Batches
                receiptPayments = [
                    {
                        id: 'pay_' + Date.now(),
                        date: today,
                        description: "1st Advance - Booking Amount",
                        type: "UPI",
                        refNo: "",
                        amount: 0
                    }
                ];
                const dealAmtInput = document.getElementById("receipt-total-deal-amount");
                if (dealAmtInput) dealAmtInput.value = "";
                renderPaymentBatchCards();

                // Clear items and insert one empty item
                invoiceItems = [];
                addNewItem();
                
                calculateAndUpdateInvoice();
            }
        }

        // Safely check if localStorage is accessible (prevents crash on file:// protocol)
        function isStorageAvailable() {
            try {
                localStorage.setItem("__test_storage__", "test");
                localStorage.removeItem("__test_storage__");
                return true;
            } catch (e) {
                return false;
            }
        }

        // Save Supplier details, Bank details, and Terms in Local Storage
        function saveToLocalStorage() {
            try {
                if (!isStorageAvailable()) return;
                
                // Keep the active memory state in sync before saving
                const activeType = document.getElementById("invoice-type").value;
                const activeTerms = document.getElementById("terms-text").value;
                if (activeType === 'tax') {
                    taxInvoiceTerms = activeTerms;
                } else if (activeType === 'proforma') {
                    proformaInvoiceTerms = activeTerms;
                } else if (activeType === 'receipt') {
                    receiptTerms = activeTerms;
                } else if (activeType === 'cash') {
                    cashReceiptTerms = activeTerms;
                } else {
                    billTerms = activeTerms;
                }

                const profile = {
                    name: document.getElementById("supplier-name").value,
                    dealerDesc: document.getElementById("supplier-dealer-desc").value,
                    address: document.getElementById("supplier-address").value,
                    gstin: document.getElementById("supplier-gstin").value,
                    phone: document.getElementById("supplier-phone").value,
                    state: document.getElementById("supplier-state").value,
                    stateCode: document.getElementById("supplier-state-code").value,
                    
                    bankName: document.getElementById("bank-name").value,
                    accountName: document.getElementById("account-name").value,
                    accountNo: document.getElementById("account-number").value,
                    accountType: document.getElementById("account-type").value,
                    ifscCode: document.getElementById("ifsc-code").value,
                    bankBranch: document.getElementById("bank-branch").value,
                    bankPhone: document.getElementById("bank-phone").value,
                    upiId: document.getElementById("upi-id").value,
                    
                    taxMode: document.getElementById("tax-calculation-mode").value,
                    
                    invoiceType: activeType,
                    terms: activeTerms,
                    taxTerms: taxInvoiceTerms,
                    proformaTerms: proformaInvoiceTerms,
                    receiptTerms: receiptTerms,
                    billTerms: billTerms,
                    cashTerms: cashReceiptTerms,
                    receiptPayments: receiptPayments,
                    receiptTotalDeal: document.getElementById("receipt-total-deal-amount") ? document.getElementById("receipt-total-deal-amount").value : 0,
                    sigName: document.getElementById("signature-name").value,
                    sigTitle: document.getElementById("signature-title").value,
                    showSignature: document.getElementById("show-signature") ? document.getElementById("show-signature").checked : true
                };

                localStorage.setItem("gst_supplier_profile_target", JSON.stringify(profile));
            } catch (e) {
                console.warn("Storage save failed:", e);
            }
        }

        // Load Supplier details from Local Storage on Startup
        function loadFromLocalStorage() {
            try {
                if (!isStorageAvailable()) return;
                const profileStr = localStorage.getItem("gst_supplier_profile_target");
                if (!profileStr) return;

                const profile = JSON.parse(profileStr);
                
                if (profile.name) document.getElementById("supplier-name").value = profile.name;
                if (profile.dealerDesc) document.getElementById("supplier-dealer-desc").value = profile.dealerDesc;
                if (profile.address) document.getElementById("supplier-address").value = profile.address;
                if (profile.gstin) document.getElementById("supplier-gstin").value = profile.gstin;
                if (profile.phone) document.getElementById("supplier-phone").value = profile.phone;
                
                if (profile.state) {
                    document.getElementById("supplier-state").value = profile.state;
                    document.getElementById("supplier-state-code").value = profile.stateCode || "";
                }
                
                if (profile.bankName) document.getElementById("bank-name").value = profile.bankName;
                if (profile.accountName) document.getElementById("account-name").value = profile.accountName;
                if (profile.accountNo) document.getElementById("account-number").value = profile.accountNo;
                if (profile.accountType) document.getElementById("account-type").value = profile.accountType;
                if (profile.ifscCode) document.getElementById("ifsc-code").value = profile.ifscCode;
                if (profile.bankBranch) document.getElementById("bank-branch").value = profile.bankBranch;
                if (profile.bankPhone) document.getElementById("bank-phone").value = profile.bankPhone;
                if (profile.upiId) document.getElementById("upi-id").value = profile.upiId;
                
                if (profile.taxMode) document.getElementById("tax-calculation-mode").value = profile.taxMode;
                
                if (profile.invoiceType) {
                    document.getElementById("invoice-type").value = profile.invoiceType;
                }
                
                if (profile.taxTerms) {
                    taxInvoiceTerms = profile.taxTerms;
                } else if (profile.terms && (!profile.invoiceType || profile.invoiceType === 'tax')) {
                    taxInvoiceTerms = profile.terms;
                }
                
                if (profile.proformaTerms) {
                    proformaInvoiceTerms = profile.proformaTerms;
                } else if (profile.terms && profile.invoiceType === 'proforma') {
                    proformaInvoiceTerms = profile.terms;
                }
                
                if (profile.receiptTerms) {
                    receiptTerms = profile.receiptTerms;
                } else if (profile.terms && profile.invoiceType === 'receipt') {
                    receiptTerms = profile.terms;
                }

                if (profile.billTerms) {
                    billTerms = profile.billTerms;
                } else if (profile.terms && profile.invoiceType === 'bill') {
                    billTerms = profile.terms;
                }

                if (profile.cashTerms) {
                    cashReceiptTerms = profile.cashTerms;
                } else if (profile.terms && profile.invoiceType === 'cash') {
                    cashReceiptTerms = profile.terms;
                }

                // Restore payment batches if available
                if (profile.receiptPayments && Array.isArray(profile.receiptPayments) && profile.receiptPayments.length > 0) {
                    receiptPayments = profile.receiptPayments;
                    renderPaymentBatchCards();
                }

                if (profile.receiptTotalDeal && document.getElementById("receipt-total-deal-amount")) {
                    document.getElementById("receipt-total-deal-amount").value = profile.receiptTotalDeal;
                }

                // Auto-repair race condition overwrite state on page load
                if (proformaInvoiceTerms === taxInvoiceTerms && taxInvoiceTerms === defaultTaxTerms) {
                    proformaInvoiceTerms = defaultProformaTerms;
                }

                const currentType = document.getElementById("invoice-type").value;
                if (currentType === 'tax') {
                    document.getElementById("terms-text").value = taxInvoiceTerms;
                } else if (currentType === 'proforma') {
                    document.getElementById("terms-text").value = proformaInvoiceTerms;
                } else if (currentType === 'receipt') {
                    document.getElementById("terms-text").value = receiptTerms;
                } else if (currentType === 'cash') {
                    document.getElementById("terms-text").value = cashReceiptTerms;
                } else {
                    document.getElementById("terms-text").value = billTerms;
                }

                // Toggle UI fields visibility based on loaded document type
                updateDocumentTypeUI(currentType);

                if (profile.showSignature !== undefined) {
                    const chk = document.getElementById("show-signature");
                    if (chk) chk.checked = profile.showSignature;
                }

                if (profile.sigName) document.getElementById("signature-name").value = profile.sigName;
                if (profile.sigTitle) document.getElementById("signature-title").value = profile.sigTitle;
                
            } catch (e) {
                console.warn("Storage load failed:", e);
            }
        }
