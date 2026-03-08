/**
 * @NApiVersion 2.1
 * @NScriptType MapReduceScript
 * @description Map/Reduce Script - Retrieves ALL order logs from gateway API, then processes
 *              each order through the callback handler to reconcile with NetSuite.
 *              Works similar to the UE button script but runs daily over all logs.
 *              The callback handler determines the appropriate action based on current order status:
 *              - For PURCHASED orders: creates invoices and payments (including tech fee transactions)
 *              - For FAILED orders: updates MIGS record with failure details
 *              - For already processed orders: skips or updates as needed
 *
 * Script Parameters:
 * - custscript_az_cms_gateway_setup_id: Gateway setup ID (default: 2)
 * - custscript_az_cms_days_back: Number of days to look back for orders (default: 0)
 * - custscript_az_cms_email_filter: Optional email filter for orders
 * - custscript_az_cms_order_ref: Optional specific order reference to process (for UE button trigger)
 *
 * Usage:
 * 1. Scheduled deployment: Runs daily to reconcile all payments and regenerate tech fee transactions
 * 2. Manual trigger from UE button: Pass specific order ref via custscript_az_cms_order_ref parameter
 */
define([
    'N/https',
    'N/search',
    'N/log',
    'N/runtime',
    'N/email',
    '../constants/az_cms_lib_record_field_constants',
    '../constants/az_cms_lib_payment_gateway_constants',
    '../constants/az_cms_lib_configuration_constants',
    '../services/az_cms_lib_configuration_service',
    '../services/az_cms_lib_authentication_service',
    '../services/az_cms_lib_payment_callback_handler'
], function(https, search, log, runtime, email, fieldConstants, gatewayConstants, configConstants, configurationService, authService, callbackHandler) {

    const LOG_PREFIX = '[ORDER LOGS SYNC MR]';
    const MIGS_FIELDS = fieldConstants.MIGS_FIELDS;
    const RECORD_TYPES = fieldConstants.RECORD_TYPES;
    const HTTP_CONFIG = configConstants.HTTP_CONFIG;

    /**
     * getInputData - Fetch order logs from gateway API, return only STARTED and FAILED orders
     * OR process a specific MIGS record if order_ref parameter is provided (for UE button trigger)
     */
    function getInputData() {
        try {
            log.audit(LOG_PREFIX, 'Starting getInputData phase');

            const script = runtime.getCurrentScript();

            // Get script parameters
            const gatewaySetupId = script.getParameter({ name: 'custscript_az_cms_gateway_setup_id' });
            const daysBack = script.getParameter({ name: 'custscript_az_cms_days_back' }) || 0;
            const emailFilter = script.getParameter({ name: 'custscript_az_cms_email_filter' });
            const specificOrderRef = script.getParameter({ name: 'custscript_az_cms_order_ref' });

            log.debug(LOG_PREFIX, `Parameters - Gateway Setup: ${gatewaySetupId}, Days Back: ${daysBack}, Email: ${emailFilter}, Order Ref: ${specificOrderRef}`);

            // If specific order ref provided, process only that record (for UE button trigger)
            if (specificOrderRef) {
                log.audit(LOG_PREFIX, `Processing specific MIGS record with order ref: ${specificOrderRef}`);

                // Return single order for processing
                return [{
                    RefCode: specificOrderRef,
                    Status: 'MANUAL_TRIGGER',
                    Source: 'UE_BUTTON'
                }];
            }

            // Calculate date range
            const endDate = new Date();
            const startDate = new Date();
            startDate.setDate(startDate.getDate() - parseInt(daysBack));

            const startDateStr = formatDate(startDate);
            const endDateStr = formatDate(endDate);

            log.audit(LOG_PREFIX, `Retrieving orders from ${startDateStr} to ${endDateStr}`);

            // Get order logs URL from gateway setup
            const configService = configurationService.getInstance();
            const setup = configService.getGatewaySetupById(gatewaySetupId);
            const orderLogsUrl = `${setup.baseUrl}${setup.endpoints.orderLogs}`;

            log.debug(LOG_PREFIX, `Order logs URL: ${orderLogsUrl}`);

            // Build request body
            const requestBody = { StartDate: startDateStr, EndDate: endDateStr };
            if (emailFilter) requestBody.email = emailFilter;

            // Call retrieve-logs API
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

            log.debug(LOG_PREFIX, `API response code: ${response.code}`);

            if (response.code !== 200) {
                throw new Error(`Gateway API returned HTTP ${response.code}`);
            }

            // Parse response
            let allOrders = [];
            const parsed = JSON.parse(response.body);
            if (Array.isArray(parsed)) {
                allOrders = parsed;
            } else if (parsed.orders && Array.isArray(parsed.orders)) {
                allOrders = parsed.orders;
            } else if (parsed.data && Array.isArray(parsed.data)) {
                allOrders = parsed.data;
            }

            log.audit(LOG_PREFIX, `Total orders retrieved from gateway: ${allOrders.length}`);

            // Filter out orders without RefCode, but process ALL orders (not just STARTED/FAILED)
            // The callback handler will determine the appropriate action based on current status
            const ordersToProcess = allOrders.filter(function(order) {
                return order.RefCode && order.RefCode.trim();
            });

            log.audit(LOG_PREFIX, `Orders to process (all valid orders): ${ordersToProcess.length}`);

            return ordersToProcess;

        } catch (error) {
            log.error(LOG_PREFIX, `Error in getInputData: ${error.message}\n${error.stack}`);
            throw error;
        }
    }

    /**
     * map - Validate and pass each order to reduce phase, keyed by RefCode
     */
    function map(context) {
        try {
            const order = JSON.parse(context.value);
            const orderRef = order.RefCode;

            if (!orderRef) {
                log.warn(LOG_PREFIX, 'Order missing RefCode - skipping');
                return;
            }

            log.debug(LOG_PREFIX, `Map - Order: ${orderRef}, Gateway Status: ${order.Status}`);

            context.write({
                key: orderRef,
                value: JSON.stringify(order)
            });

        } catch (error) {
            log.error(LOG_PREFIX, `Error in map phase: ${error.message}`);
        }
    }

    /**
     * reduce - For each order, check if MIGS record exists and re-process via callback handler
     *
     * The callback handler does the full flow:
     *  1. Finds MIGS record by orderRef
     *  2. Calls order-status API (using building/invoiceType from MIGS)
     *  3. If PURCHASED: updates MIGS + creates invoices + creates payment (with duplicate protection)
     *  4. If FAILED: updates MIGS with failure details
     */
    function reduce(context) {
        try {
            const orderRef = context.key;
            const order = JSON.parse(context.values[0]);

            log.audit(LOG_PREFIX, `Reduce - Processing order: ${orderRef}, Gateway Status: ${order.Status}`);

            // First check if MIGS record exists
            const migsExists = checkMIGSExists(orderRef);

            if (!migsExists) {
                log.debug(LOG_PREFIX, `No MIGS record for ${orderRef} - skipping (may be external order)`);
                context.write({
                    key: orderRef,
                    value: JSON.stringify({
                        success: false,
                        action: 'SKIPPED',
                        reason: 'No MIGS record found',
                        gatewayStatus: order.Status
                    })
                });
                return;
            }

            // Get current MIGS status for logging purposes
            const migsStatus = getMIGSStatus(orderRef);
            const gwStatus = (order.Status || '').toUpperCase();

            // Process through callback handler (similar to UE script behavior)
            // The callback handler will check order status and take appropriate action
            log.audit(LOG_PREFIX, `Processing order ${orderRef} through callback handler - Gateway Status: ${gwStatus}, Current MIGS Status: ${migsStatus}`);
            const handler = callbackHandler.getInstance();
            const result = handler.handleCallback(orderRef);

            log.audit(LOG_PREFIX, `Order ${orderRef} callback result: ${result.resultType}`);

            context.write({
                key: orderRef,
                value: JSON.stringify({
                    success: result.success !== false,
                    action: result.resultType,
                    gatewayStatus: gwStatus,
                    migsStatus: migsStatus,
                    resultType: result.resultType,
                    error: result.error || null
                })
            });

        } catch (error) {
            log.error(LOG_PREFIX, `Error in reduce for order ${context.key}: ${error.message}\n${error.stack}`);
            context.write({
                key: context.key,
                value: JSON.stringify({
                    success: false,
                    action: 'ERROR',
                    error: error.message
                })
            });
        }
    }

    /**
     * summarize - Log final results
     */
    function summarize(context) {
        try {
            log.audit(LOG_PREFIX, 'Starting summarize phase');

            const summary = {
                total: 0,
                processed: 0,
                alreadyProcessed: 0,
                skipped: 0,
                failed: 0,
                errors: []
            };

            // Log stage errors
            if (context.inputSummary.error) {
                log.error(LOG_PREFIX, `Input Error: ${context.inputSummary.error}`);
            }

            context.mapSummary.errors.iterator().each(function(key, error) {
                log.error(LOG_PREFIX, `Map Error [${key}]: ${error}`);
                summary.errors.push({ phase: 'map', key: key, error: error });
                return true;
            });

            context.reduceSummary.errors.iterator().each(function(key, error) {
                log.error(LOG_PREFIX, `Reduce Error [${key}]: ${error}`);
                summary.errors.push({ phase: 'reduce', key: key, error: error });
                return true;
            });

            // Process output
            context.output.iterator().each(function(key, value) {
                summary.total++;
                try {
                    const result = JSON.parse(value);

                    if (result.action === 'SKIPPED') {
                        summary.skipped++;
                    } else if (result.action === 'ERROR') {
                        summary.failed++;
                        summary.errors.push({ orderRef: key, error: result.error });
                    } else if (result.resultType === 'ALREADY_PROCESSED' || result.resultType === 'NO_ACTION_NEEDED') {
                        summary.alreadyProcessed++;
                    } else {
                        // All other results are considered processed
                        summary.processed++;
                        log.audit(LOG_PREFIX, `Order ${key}: ${result.resultType} (GW: ${result.gatewayStatus} -> MIGS: ${result.migsStatus})`);
                    }
                } catch (parseError) {
                    summary.failed++;
                }
                return true;
            });

            // Final summary
            log.audit(LOG_PREFIX, '========== ORDER LOGS SYNC SUMMARY ==========');
            log.audit(LOG_PREFIX, `Total Orders: ${summary.total}`);
            log.audit(LOG_PREFIX, `Re-Processed: ${summary.processed}`);
            log.audit(LOG_PREFIX, `Already Processed: ${summary.alreadyProcessed}`);
            log.audit(LOG_PREFIX, `Skipped (no MIGS): ${summary.skipped}`);
            log.audit(LOG_PREFIX, `Failed: ${summary.failed}`);
            log.audit(LOG_PREFIX, `Errors: ${summary.errors.length}`);

            if (summary.errors.length > 0) {
                log.error(LOG_PREFIX, `Error Details: ${JSON.stringify(summary.errors)}`);
            }

            log.audit(LOG_PREFIX, '==============================================');
            log.audit(LOG_PREFIX, `Governance: ${context.usage} units | Concurrency: ${context.concurrency} | Yields: ${context.yields}`);

            // Send summary email
            sendSummaryEmail(summary, context);

        } catch (error) {
            log.error(LOG_PREFIX, `Error in summarize: ${error.message}`);
        }
    }

    /**
     * Send summary email with results
     */
    function sendSummaryEmail(summary, context) {
        try {
            const runDate = new Date().toLocaleString();
            const hasIssues = summary.failed > 0 || summary.errors.length > 0;
            const statusLabel = hasIssues ? 'ISSUES FOUND' : 'OK';

            let errorRows = '';
            if (summary.errors.length > 0) {
                errorRows = summary.errors.map(function(err) {
                    return '<tr style="background:#ffebee;"><td>' +
                        (err.orderRef || err.key || 'N/A') + '</td><td>' +
                        (err.phase || 'reduce') + '</td><td>' +
                        (err.error || 'Unknown') + '</td></tr>';
                }).join('');
            }

            const body = `
                <html>
                <body style="font-family:Arial,sans-serif;font-size:14px;color:#333;">
                    <h2 style="color:#1565C0;">Order Logs Sync Summary - ${statusLabel}</h2>
                    <p>Run completed at: <strong>${runDate}</strong></p>

                    <table style="border-collapse:collapse;width:100%;max-width:500px;margin:15px 0;">
                        <tr style="background:#37474f;color:white;">
                            <th style="padding:8px;text-align:left;">Metric</th>
                            <th style="padding:8px;text-align:right;">Count</th>
                        </tr>
                        <tr><td style="padding:6px;border-bottom:1px solid #ddd;">Total Orders</td>
                            <td style="padding:6px;border-bottom:1px solid #ddd;text-align:right;font-weight:bold;">${summary.total}</td></tr>
                        <tr><td style="padding:6px;border-bottom:1px solid #ddd;">Processed</td>
                            <td style="padding:6px;border-bottom:1px solid #ddd;text-align:right;color:#4CAF50;font-weight:bold;">${summary.processed}</td></tr>
                        <tr><td style="padding:6px;border-bottom:1px solid #ddd;">Already Processed / No Action Needed</td>
                            <td style="padding:6px;border-bottom:1px solid #ddd;text-align:right;">${summary.alreadyProcessed}</td></tr>
                        <tr><td style="padding:6px;border-bottom:1px solid #ddd;">Skipped (No MIGS)</td>
                            <td style="padding:6px;border-bottom:1px solid #ddd;text-align:right;">${summary.skipped}</td></tr>
                        <tr style="${summary.failed > 0 ? 'background:#ffebee;' : ''}">
                            <td style="padding:6px;border-bottom:1px solid #ddd;">Failed</td>
                            <td style="padding:6px;border-bottom:1px solid #ddd;text-align:right;color:#f44336;font-weight:bold;">${summary.failed}</td></tr>
                    </table>

                    <p style="color:#757575;font-size:12px;">Governance: ${context.usage} units | Concurrency: ${context.concurrency} | Yields: ${context.yields}</p>

                    ${summary.errors.length > 0 ? `
                    <h3 style="color:#f44336;">Error Details</h3>
                    <table style="border-collapse:collapse;width:100%;max-width:700px;">
                        <tr style="background:#37474f;color:white;">
                            <th style="padding:6px;text-align:left;">Order Ref</th>
                            <th style="padding:6px;text-align:left;">Phase</th>
                            <th style="padding:6px;text-align:left;">Error</th>
                        </tr>
                        ${errorRows}
                    </table>
                    ` : '<p style="color:#4CAF50;">No errors.</p>'}
                </body>
                </html>
            `;

            const currentUser = runtime.getCurrentUser().id;

            email.send({
                author: 57826,
                recipients:57826,
                subject: `[Payment Gateway] Order Logs Sync - ${statusLabel} (${summary.total} orders)`,
                body: body
            });

            log.audit(LOG_PREFIX, 'Summary email sent to mohamed.amr.ns@azdan.com');

        } catch (emailError) {
            log.error(LOG_PREFIX, `Failed to send summary email: ${emailError.message}`);
        }
    }

    // ==================== Helper Functions ====================

    /**
     * Format date to YYYY-MM-DD
     */
    function formatDate(date) {
        const year = date.getFullYear();
        const month = String(date.getMonth() + 1).padStart(2, '0');
        const day = String(date.getDate()).padStart(2, '0');
        return `${year}-${month}-${day}`;
    }

    /**
     * Check if a MIGS record exists for the given orderRef
     * @param {string} orderRef
     * @returns {boolean}
     */
    function checkMIGSExists(orderRef) {
        try {
            const migsSearch = search.create({
                type: RECORD_TYPES.MIGS_INTERFACE,
                filters: [[MIGS_FIELDS.TRANSACTION_NO, 'is', orderRef]],
                columns: ['internalid']
            });
            const results = migsSearch.run().getRange({ start: 0, end: 1 });
            return results && results.length > 0;
        } catch (error) {
            log.error(LOG_PREFIX, `Error checking MIGS for ${orderRef}: ${error.message}`);
            return false;
        }
    }

    /**
     * Get current MIGS status for an orderRef
     * @param {string} orderRef
     * @returns {string} Status string or empty
     */
    function getMIGSStatus(orderRef) {
        try {
            const migsSearch = search.create({
                type: RECORD_TYPES.MIGS_INTERFACE,
                filters: [[MIGS_FIELDS.TRANSACTION_NO, 'is', orderRef]],
                columns: [MIGS_FIELDS.MESSAGE]
            });
            const results = migsSearch.run().getRange({ start: 0, end: 1 });
            if (results && results.length > 0) {
                return (results[0].getValue(MIGS_FIELDS.MESSAGE) || '').toUpperCase();
            }
            return '';
        } catch (error) {
            log.error(LOG_PREFIX, `Error getting MIGS status for ${orderRef}: ${error.message}`);
            return '';
        }
    }

    return {
        getInputData: getInputData,
        map: map,
        reduce: reduce,
        summarize: summarize
    };
});