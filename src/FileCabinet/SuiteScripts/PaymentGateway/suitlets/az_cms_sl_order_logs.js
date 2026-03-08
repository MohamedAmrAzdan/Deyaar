/**
 * @NApiVersion 2.1
 * @NScriptType Suitelet
 * @description Suitelet - View order logs from payment gateway API and cross-reference with MIGS records
 */
define([
    'N/ui/serverWidget',
    'N/https',
    'N/search',
    'N/log',
    'N/format',
    '../constants/az_cms_lib_record_field_constants',
    '../constants/az_cms_lib_configuration_constants',
    '../services/az_cms_lib_configuration_service',
    '../services/az_cms_lib_authentication_service',
    '../services/az_cms_lib_order_logs_service'
], function(serverWidget, https, search, log, format, fieldConstants, configConstants, configurationService, authService, orderLogsService) {

    const LOG_PREFIX = '[ORDER_LOGS SL]';
    const HTTP_CONFIG = configConstants.HTTP_CONFIG;
    const RECORD_TYPES = fieldConstants.RECORD_TYPES;
    const MIGS_FIELDS = fieldConstants.MIGS_FIELDS;

    const STATUS_COLORS = {
        PURCHASED: '#4CAF50',
        FAILED: '#f44336',
        STARTED: '#FF9800'
    };

    const MATCH_COLORS = {
        MATCH: '#4CAF50',
        MISMATCH: '#f44336',
        MISSING: '#FF9800'
    };

    /**
     * Suitelet entry point
     */
    function onRequest(context) {
        try {
            if (context.request.method === 'GET') {
                handleGet(context);
            } else {
                handlePost(context);
            }
        } catch (error) {
            log.error(LOG_PREFIX, `Error in onRequest: ${error.message}\n${error.stack}`);
            displayErrorPage(context.response, `System Error: ${error.message}`);
        }
    }

    /**
     * Handle GET request - Display filter form
     */
    function handleGet(context) {
        const form = serverWidget.createForm({
            title: 'Order Logs Viewer & Reconciliation'
        });

        // Instructions
        const instructionsField = form.addField({
            id: 'custpage_instructions',
            type: serverWidget.FieldType.INLINEHTML,
            label: ' '
        });
        instructionsField.defaultValue = `
            <div style="background: #f0f8ff; border: 1px solid #2196F3; border-radius: 5px; padding: 15px; margin-bottom: 20px;">
                <h3 style="margin-top: 0; color: #1565C0;">Order Logs Viewer & Reconciliation</h3>
                <p style="margin: 5px 0;">Cross-reference gateway order logs with MIGS records in NetSuite.</p>
                <p style="margin: 5px 0;"><strong>Identifies:</strong></p>
                <ul style="margin: 5px 0; padding-left: 25px;">
                    <li><span style="color:${MATCH_COLORS.MATCH};font-weight:bold;">MATCH</span> - Gateway and MIGS status are in sync</li>
                    <li><span style="color:${MATCH_COLORS.MISMATCH};font-weight:bold;">MISMATCH</span> - Status differs between gateway and MIGS</li>
                    <li><span style="color:${MATCH_COLORS.MISSING};font-weight:bold;">MISSING</span> - Order exists in gateway but no MIGS record found</li>
                </ul>
            </div>
        `;

        // Gateway Setup ID
        const setupField = form.addField({
            id: 'custpage_gateway_setup',
            type: serverWidget.FieldType.SELECT,
            label: 'Gateway Setup'
        });
        setupField.addSelectOption({ value: '2', text: 'Gateway Setup 2 (Default)', isSelected: true });
        setupField.addSelectOption({ value: '1', text: 'Gateway Setup 1' });
        setupField.isMandatory = true;

        // Date fields - default last 7 days
        const now = new Date();
        const sevenDaysAgo = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);

        const startDateField = form.addField({
            id: 'custpage_start_date',
            type: serverWidget.FieldType.DATE,
            label: 'Start Date'
        });
        startDateField.isMandatory = true;
        startDateField.defaultValue = format.format({
            value: sevenDaysAgo,
            type: format.Type.DATE
        });

        const endDateField = form.addField({
            id: 'custpage_end_date',
            type: serverWidget.FieldType.DATE,
            label: 'End Date'
        });
        endDateField.isMandatory = true;
        endDateField.defaultValue = format.format({
            value: now,
            type: format.Type.DATE
        });

        // Email filter (optional)
        form.addField({
            id: 'custpage_email',
            type: serverWidget.FieldType.EMAIL,
            label: 'Email Filter (Optional)'
        });

        // Submit button
        form.addSubmitButton({ label: 'Retrieve & Reconcile' });

        context.response.writePage(form);
    }

    /**
     * Handle POST request - Query API, cross-reference MIGS, display results
     */
    function handlePost(context) {
        try {
            const params = context.request.parameters;
            const gatewaySetupId = params.custpage_gateway_setup;
            const startDateRaw = params.custpage_start_date;
            const endDateRaw = params.custpage_end_date;
            const email = params.custpage_email;

            log.audit(LOG_PREFIX, `Query - Setup: ${gatewaySetupId}, Dates: ${startDateRaw} to ${endDateRaw}, Email: ${email || 'none'}`);

            // Parse dates
            const startDate = formatDateForApi(startDateRaw);
            const endDate = formatDateForApi(endDateRaw);

            if (!startDate || !endDate) {
                displayErrorPage(context.response, 'Invalid date format. Please use valid dates.');
                return;
            }

            // Step 1: Fetch order logs from gateway API
            const configService = configurationService.getInstance();
            const setup = configService.getGatewaySetupById(gatewaySetupId);
            const orderLogsUrl = `${setup.baseUrl}${setup.endpoints.orderLogs}`;

            const requestBody = { StartDate: startDate, EndDate: endDate };
            if (email) requestBody.email = email;

            const auth = authService.getInstance();
            const authHeader = auth.getAuthorizationHeader();

            const response = https.post({
                url: orderLogsUrl,
                body: JSON.stringify(requestBody),
                headers: {
                    'Content-Type': HTTP_CONFIG.CONTENT_TYPE,
                    'Cache-Control': HTTP_CONFIG.CACHE_CONTROL,
                    'Authorization': authHeader
                }
            });

            let gatewayOrders = [];
            const errors = [];

            if (response.code === 200) {
                try {
                    const parsed = JSON.parse(response.body);
                    if (Array.isArray(parsed)) {
                        gatewayOrders = parsed;
                    } else if (parsed.orders && Array.isArray(parsed.orders)) {
                        gatewayOrders = parsed.orders;
                    } else if (parsed.data && Array.isArray(parsed.data)) {
                        gatewayOrders = parsed.data;
                    }
                } catch (parseError) {
                    errors.push(`Failed to parse response: ${parseError.message}`);
                }
            } else {
                errors.push(`API returned HTTP ${response.code}`);
            }

            log.audit(LOG_PREFIX, `Gateway orders retrieved: ${gatewayOrders.length}`);

            // Step 2: Batch lookup MIGS records by RefCodes
            const refCodes = gatewayOrders.map(function(o) { return o.RefCode; }).filter(Boolean);
            const migsMap = searchMIGSByRefCodes(refCodes);

            log.audit(LOG_PREFIX, `MIGS records found: ${Object.keys(migsMap).length} of ${refCodes.length} RefCodes`);

            // Step 3: Reconcile - merge gateway data with MIGS data
            const reconciled = reconcileOrders(gatewayOrders, migsMap);

            // Statistics
            const service = orderLogsService.getInstance();
            const stats = service.getOrderStatistics(gatewayOrders);
            stats.matched = reconciled.filter(function(r) { return r._reconciliation === 'MATCH'; }).length;
            stats.mismatched = reconciled.filter(function(r) { return r._reconciliation === 'MISMATCH'; }).length;
            stats.missing = reconciled.filter(function(r) { return r._reconciliation === 'MISSING'; }).length;

            renderResultsPage(context.response, {
                orders: reconciled,
                stats: stats,
                errors: errors,
                filters: {
                    gatewaySetup: gatewaySetupId,
                    startDate: startDateRaw,
                    endDate: endDateRaw,
                    email: email || ''
                }
            });

        } catch (error) {
            log.error(LOG_PREFIX, `Error in POST handler: ${error.message}\n${error.stack}`);
            displayErrorPage(context.response, `Processing Error: ${error.message}`);
        }
    }

    // ─── Reconciliation Functions ────────────────────────────────────

    /**
     * Batch search MIGS records by an array of RefCodes (Transaction Numbers)
     * NetSuite search limit: 1000 results per run().each()
     * @param {string[]} refCodes
     * @returns {Object} Map of refCode -> { migsId, status, isPurchased, amount, techFeeAmount }
     */
    function searchMIGSByRefCodes(refCodes) {
        const migsMap = {};
        if (!refCodes || refCodes.length === 0) return migsMap;

        try {
            // Build OR filter for all ref codes (batch search)
            // NetSuite max formula filters can be large, but 'anyof' on text field uses 'is' with OR
            // For large sets, chunk into batches of 100
            const BATCH_SIZE = 100;

            for (let i = 0; i < refCodes.length; i += BATCH_SIZE) {
                const batch = refCodes.slice(i, i + BATCH_SIZE);

                // Build filter: TRANSACTION_NO is batch[0] OR TRANSACTION_NO is batch[1] ...
                const filters = [];
                batch.forEach(function(ref, index) {
                    if (index > 0) filters.push('OR');
                    filters.push([MIGS_FIELDS.TRANSACTION_NO, 'is', ref]);
                });

                const migsSearch = search.create({
                    type: RECORD_TYPES.MIGS_INTERFACE,
                    filters: filters,
                    columns: [
                        MIGS_FIELDS.TRANSACTION_NO,
                        MIGS_FIELDS.MESSAGE,              // Status from gateway (PURCHASED/FAILED/etc)
                        MIGS_FIELDS.PAYMENT_CHECKBOX,     // Indicates if processed
                        MIGS_FIELDS.AMOUNT,               // Base amount
                        MIGS_FIELDS.BANK_AMOUNT,          // Bank amount (total sent to gateway)
                        MIGS_FIELDS.TECH_FEE_AMOUNT,
                        MIGS_FIELDS.TECH_FEE_STATUS,
                        MIGS_FIELDS.INVOICES,
                        MIGS_FIELDS.PG_CUSTOMER_PAYMENT,
                        MIGS_FIELDS.BUILDING,
                        MIGS_FIELDS.PG_CODE_DESCRIPTION,
                        MIGS_FIELDS.LOGS
                    ]
                });

                migsSearch.run().each(function(result) {
                    const refCode = result.getValue(MIGS_FIELDS.TRANSACTION_NO);
                    migsMap[refCode] = {
                        migsId: result.id,
                        migsStatus: result.getValue(MIGS_FIELDS.MESSAGE) || '',
                        isPurchased: result.getValue(MIGS_FIELDS.PAYMENT_CHECKBOX),
                        amount: result.getValue(MIGS_FIELDS.AMOUNT),
                        bankAmount: result.getValue(MIGS_FIELDS.BANK_AMOUNT),
                        techFeeAmount: result.getValue(MIGS_FIELDS.TECH_FEE_AMOUNT),
                        techFeeStatus: result.getText(MIGS_FIELDS.TECH_FEE_STATUS),
                        invoices: result.getValue(MIGS_FIELDS.INVOICES),
                        customerPayment: result.getValue(MIGS_FIELDS.PG_CUSTOMER_PAYMENT),
                        building: result.getText(MIGS_FIELDS.BUILDING),
                        pgCodeDescription: result.getValue(MIGS_FIELDS.PG_CODE_DESCRIPTION),
                        logs: result.getValue(MIGS_FIELDS.LOGS)
                    };
                    return true;
                });
            }

            log.debug(LOG_PREFIX, `MIGS batch search complete: ${Object.keys(migsMap).length} records found`);

        } catch (error) {
            log.error(LOG_PREFIX, `Error in MIGS batch search: ${error.message}`);
        }

        return migsMap;
    }

    /**
     * Reconcile gateway orders with MIGS records
     * @param {Array} gatewayOrders - Orders from gateway API
     * @param {Object} migsMap - Map of refCode -> MIGS data
     * @returns {Array} Reconciled order list with _reconciliation and _migs fields
     */
    function reconcileOrders(gatewayOrders, migsMap) {
        return gatewayOrders.map(function(order) {
            const refCode = order.RefCode;
            const migs = migsMap[refCode];
            const gwStatus = (order.Status || '').toUpperCase();

            if (!migs) {
                order._reconciliation = 'MISSING';
                order._migs = null;
            } else {
                const migsStatus = (migs.migsStatus || '').toUpperCase();
                // Match: gateway and MIGS agree on status
                if (gwStatus === migsStatus) {
                    order._reconciliation = 'MATCH';
                } else {
                    order._reconciliation = 'MISMATCH';
                }
                order._migs = migs;
            }

            return order;
        });
    }

    // ─── Helper Functions ────────────────────────────────────────────

    function formatDateForApi(dateStr) {
        try {
            if (!dateStr) return null;
            const parsed = format.parse({ value: dateStr, type: format.Type.DATE });
            if (!parsed) return null;
            const year = parsed.getFullYear();
            const month = String(parsed.getMonth() + 1).padStart(2, '0');
            const day = String(parsed.getDate()).padStart(2, '0');
            return `${year}-${month}-${day}`;
        } catch (error) {
            log.error(LOG_PREFIX, `Error formatting date "${dateStr}": ${error.message}`);
            return null;
        }
    }

    function escapeHtml(text) {
        if (!text) return '';
        const map = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#039;' };
        return String(text).replace(/[&<>"']/g, function(char) { return map[char]; });
    }

    function getStatusColor(status) {
        return STATUS_COLORS[status] || '#9E9E9E';
    }

    function getReconciliationColor(reconciliation) {
        return MATCH_COLORS[reconciliation] || '#9E9E9E';
    }

    // ─── Rendering ───────────────────────────────────────────────────

    function renderResultsPage(response, data) {
        const { orders, stats, errors, filters } = data;

        let html = `
            <!DOCTYPE html>
            <html>
            <head>
                <title>Order Logs Reconciliation</title>
                <style>
                    body { font-family: Arial, sans-serif; max-width: 1400px; margin: 20px auto; padding: 20px; background-color: #f5f5f5; }
                    .container { background: white; border-radius: 8px; box-shadow: 0 2px 4px rgba(0,0,0,0.1); padding: 30px; }
                    .header { text-align: center; margin-bottom: 20px; }
                    .filters-summary { background: #e3f2fd; border-left: 4px solid #2196F3; padding: 12px 15px; margin-bottom: 20px; border-radius: 0 5px 5px 0; font-size: 13px; }
                    .filters-summary span { margin-right: 20px; }
                    .stats-grid { display: flex; gap: 12px; margin-bottom: 25px; flex-wrap: wrap; }
                    .stat-card { flex: 1; min-width: 110px; padding: 12px; border-radius: 8px; text-align: center; color: white; }
                    .stat-card .stat-value { font-size: 24px; font-weight: bold; margin-bottom: 3px; }
                    .stat-card .stat-label { font-size: 11px; opacity: 0.9; }
                    .error-list { background: #fff3e0; border: 1px solid #ffb74d; border-radius: 5px; padding: 12px; margin-bottom: 20px; font-size: 13px; }
                    .error-list ul { margin: 5px 0 0 0; padding-left: 20px; }
                    table { width: 100%; border-collapse: collapse; font-size: 12px; }
                    th { background: #37474f; color: white; padding: 8px 6px; text-align: left; white-space: nowrap; position: sticky; top: 0; }
                    td { padding: 6px; border-bottom: 1px solid #e0e0e0; vertical-align: top; }
                    tr:hover { background: #f5f5f5; }
                    tr.row-mismatch { background: #ffebee; }
                    tr.row-mismatch:hover { background: #ffcdd2; }
                    tr.row-missing { background: #fff3e0; }
                    tr.row-missing:hover { background: #ffe0b2; }
                    .status-badge { display: inline-block; padding: 2px 6px; border-radius: 3px; color: white; font-weight: bold; font-size: 10px; }
                    .reconcile-badge { display: inline-block; padding: 2px 6px; border-radius: 3px; color: white; font-weight: bold; font-size: 10px; }
                    .migs-detail { font-size: 11px; color: #555; }
                    .migs-detail a { color: #1565C0; text-decoration: none; }
                    .migs-detail a:hover { text-decoration: underline; }
                    .empty-state { text-align: center; padding: 50px; color: #757575; }
                    .empty-state h2 { color: #9e9e9e; }
                    .button-group { text-align: center; margin-top: 25px; padding-top: 20px; border-top: 1px solid #ddd; }
                    .btn { display: inline-block; padding: 10px 20px; margin: 0 8px; text-decoration: none; border-radius: 5px; font-weight: bold; cursor: pointer; border: none; font-size: 14px; }
                    .btn-primary { background-color: #2196F3; color: white; }
                    .btn:hover { opacity: 0.9; }
                    .amount { text-align: right; white-space: nowrap; }
                    .filter-row { margin-bottom: 10px; }
                    .filter-btn { padding: 5px 12px; margin: 2px; border: 1px solid #ddd; border-radius: 3px; cursor: pointer; font-size: 12px; background: white; }
                    .filter-btn.active { background: #2196F3; color: white; border-color: #2196F3; }
                </style>
            </head>
            <body>
                <div class="container">
                    <div class="header">
                        <h1>Order Logs Reconciliation</h1>
                    </div>

                    <div class="filters-summary">
                        <strong>Filters:</strong>
                        <span>Gateway Setup: ${escapeHtml(filters.gatewaySetup)}</span>
                        <span>Dates: ${escapeHtml(filters.startDate)} to ${escapeHtml(filters.endDate)}</span>
                        ${filters.email ? '<span>Email: ' + escapeHtml(filters.email) + '</span>' : ''}
                    </div>
        `;

        if (errors.length > 0) {
            html += `
                <div class="error-list">
                    <strong>Errors:</strong>
                    <ul>${errors.map(function(e) { return '<li>' + escapeHtml(e) + '</li>'; }).join('')}</ul>
                </div>
            `;
        }

        // Statistics cards - two rows
        if (stats && orders.length > 0) {
            const purchased = stats.byStatus['PURCHASED'] || 0;
            const failed = stats.byStatus['FAILED'] || 0;
            const started = stats.byStatus['STARTED'] || 0;

            html += `
                <div class="stats-grid">
                    <div class="stat-card" style="background: #2196F3;">
                        <div class="stat-value">${stats.total}</div>
                        <div class="stat-label">Total Orders</div>
                    </div>
                    <div class="stat-card" style="background: ${STATUS_COLORS.PURCHASED};">
                        <div class="stat-value">${purchased}</div>
                        <div class="stat-label">Purchased</div>
                    </div>
                    <div class="stat-card" style="background: ${STATUS_COLORS.FAILED};">
                        <div class="stat-value">${failed}</div>
                        <div class="stat-label">Failed</div>
                    </div>
                    <div class="stat-card" style="background: ${STATUS_COLORS.STARTED};">
                        <div class="stat-value">${started}</div>
                        <div class="stat-label">Started</div>
                    </div>
                </div>
                <div class="stats-grid">
                    <div class="stat-card" style="background: ${MATCH_COLORS.MATCH};">
                        <div class="stat-value">${stats.matched}</div>
                        <div class="stat-label">Matched</div>
                    </div>
                    <div class="stat-card" style="background: ${MATCH_COLORS.MISMATCH};">
                        <div class="stat-value">${stats.mismatched}</div>
                        <div class="stat-label">Mismatched</div>
                    </div>
                    <div class="stat-card" style="background: ${MATCH_COLORS.MISSING};">
                        <div class="stat-value">${stats.missing}</div>
                        <div class="stat-label">Missing in NS</div>
                    </div>
                    <div class="stat-card" style="background: #7B1FA2;">
                        <div class="stat-value">${stats.splitPaymentCount}</div>
                        <div class="stat-label">Split Payments</div>
                    </div>
                </div>
            `;
        }

        // Filter buttons
        if (orders.length > 0) {
            html += `
                <div class="filter-row">
                    <strong>Show:</strong>
                    <button class="filter-btn active" onclick="filterRows('all')">All</button>
                    <button class="filter-btn" onclick="filterRows('MISMATCH')">Mismatches Only</button>
                    <button class="filter-btn" onclick="filterRows('MISSING')">Missing Only</button>
                    <button class="filter-btn" onclick="filterRows('ISSUES')">All Issues</button>
                </div>
            `;
        }

        // Results table
        if (orders.length === 0) {
            html += `
                <div class="empty-state">
                    <h2>No Orders Found</h2>
                    <p>No payment orders matched the selected filters.</p>
                </div>
            `;
        } else {
            html += `
                <table id="resultsTable">
                    <thead>
                        <tr>
                            <th>Reconciliation</th>
                            <th>RefCode</th>
                            <th>GW Status</th>
                            <th>MIGS Status</th>
                            <th>Order Date</th>
                            <th>Email</th>
                            <th>GW Amount</th>
                            <th>MIGS Details</th>
                        </tr>
                    </thead>
                    <tbody>
            `;

            orders.forEach(function(order) {
                const gwStatus = order.Status || 'UNKNOWN';
                const gwStatusColor = getStatusColor(gwStatus);
                const recon = order._reconciliation;
                const reconColor = getReconciliationColor(recon);
                const migs = order._migs;
                const rowClass = recon === 'MISMATCH' ? 'row-mismatch' : (recon === 'MISSING' ? 'row-missing' : '');

                // MIGS status and details
                let migsStatusHtml = '<span style="color:#999;">—</span>';
                let migsDetailsHtml = '<span style="color:#999;">No MIGS record</span>';

                if (migs) {
                    const migsStatus = migs.migsStatus || 'EMPTY';
                    const migsStatusColor = getStatusColor(migsStatus);
                    migsStatusHtml = `<span class="status-badge" style="background:${migsStatusColor};">${escapeHtml(migsStatus)}</span>`;

                    const migsLink = `/app/common/custom/custrecordentry.nl?rectype=956&id=${migs.migsId}`;
                    const parts = [];
                    parts.push(`<a href="${migsLink}" target="_blank">MIGS #${escapeHtml(migs.migsId)}</a>`);
                    if (migs.building) parts.push(`Bldg: ${escapeHtml(migs.building)}`);
                    if (migs.amount) parts.push(`Amt: ${escapeHtml(migs.amount)}`);
                    if (migs.techFeeAmount && parseFloat(migs.techFeeAmount) > 0) parts.push(`TF: ${escapeHtml(migs.techFeeAmount)}`);
                    if (migs.techFeeStatus) parts.push(`TF Status: ${escapeHtml(migs.techFeeStatus)}`);
                    if (migs.isPurchased) parts.push('Checkbox: Yes');
                    if (migs.customerPayment) parts.push(`CP: ${escapeHtml(migs.customerPayment)}`);
                    if (migs.pgCodeDescription) parts.push(`PG: ${escapeHtml(migs.pgCodeDescription)}`);
                    if (migs.logs) parts.push(`Log: ${escapeHtml(String(migs.logs).substring(0, 50))}`);

                    migsDetailsHtml = `<div class="migs-detail">${parts.join('<br>')}</div>`;
                }

                html += `
                    <tr class="${rowClass}" data-recon="${recon}">
                        <td><span class="reconcile-badge" style="background:${reconColor};">${recon}</span></td>
                        <td>${escapeHtml(order.RefCode)}</td>
                        <td><span class="status-badge" style="background:${gwStatusColor};">${escapeHtml(gwStatus)}</span></td>
                        <td>${migsStatusHtml}</td>
                        <td>${escapeHtml(order.OrderDate)}</td>
                        <td>${escapeHtml(order.Email)}</td>
                        <td class="amount">${escapeHtml(order.OrderAmount)}</td>
                        <td>${migsDetailsHtml}</td>
                    </tr>
                `;
            });

            html += `
                    </tbody>
                </table>
                <p style="color: #757575; font-size: 12px; margin-top: 10px;">
                    Showing ${orders.length} order(s)
                </p>
            `;
        }

        // Filter script + Back button
        html += `
                    <div class="button-group">
                        <button onclick="window.history.back()" class="btn btn-primary">Back to Filters</button>
                    </div>
                </div>

                <script>
                    function filterRows(type) {
                        var rows = document.querySelectorAll('#resultsTable tbody tr');
                        var btns = document.querySelectorAll('.filter-btn');
                        btns.forEach(function(b) { b.classList.remove('active'); });
                        event.target.classList.add('active');

                        rows.forEach(function(row) {
                            var recon = row.getAttribute('data-recon');
                            if (type === 'all') {
                                row.style.display = '';
                            } else if (type === 'ISSUES') {
                                row.style.display = (recon === 'MISMATCH' || recon === 'MISSING') ? '' : 'none';
                            } else {
                                row.style.display = (recon === type) ? '' : 'none';
                            }
                        });
                    }
                </script>
            </body>
            </html>
        `;

        response.write(html);
    }

    function displayErrorPage(response, errorMessage) {
        const html = `
            <!DOCTYPE html>
            <html>
            <head>
                <title>Error - Order Logs</title>
                <style>
                    body { font-family: Arial, sans-serif; max-width: 700px; margin: 40px auto; padding: 20px; background-color: #f5f5f5; }
                    .container { background: white; border-radius: 8px; box-shadow: 0 2px 4px rgba(0,0,0,0.1); padding: 30px; }
                    .error-header { text-align: center; color: #f44336; margin-bottom: 20px; }
                    .error-message { background: #ffebee; border: 1px solid #f44336; border-radius: 5px; padding: 20px; margin: 20px 0; color: #c62828; }
                    .button-group { text-align: center; margin-top: 30px; }
                    .btn { display: inline-block; padding: 12px 24px; border-radius: 5px; font-weight: bold; cursor: pointer; border: none; font-size: 14px; background-color: #2196F3; color: white; }
                    .btn:hover { opacity: 0.9; }
                </style>
            </head>
            <body>
                <div class="container">
                    <div class="error-header"><h1>Error</h1></div>
                    <div class="error-message"><strong>An error occurred:</strong><br><br>${escapeHtml(errorMessage)}</div>
                    <div class="button-group"><button onclick="window.history.back()" class="btn">Go Back</button></div>
                </div>
            </body>
            </html>
        `;
        response.write(html);
    }

    return {
        onRequest: onRequest
    };
});