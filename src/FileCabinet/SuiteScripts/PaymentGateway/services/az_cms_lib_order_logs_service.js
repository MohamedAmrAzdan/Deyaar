/**
 * @NApiVersion 2.1
 * @description Order Logs Service - Retrieve order logs from payment gateway
 */
define([
    'N/https',
    'N/log',
    '../constants/az_cms_lib_payment_gateway_constants',
    '../constants/az_cms_lib_configuration_constants',
    '../utilities/az_cms_lib_validation_utils',
    './az_cms_lib_authentication_service',
    './az_cms_lib_configuration_service'
], function(https, log, gatewayConstants, configConstants, validationUtils, authService, configurationService) {

    const LOG_PREFIX = gatewayConstants.LOG_PREFIX.ORDER_LOGS;
    const HTTP_CONFIG = configConstants.HTTP_CONFIG;

    class OrderLogsService {

        constructor() {
            this.authService = authService.getInstance();
            this.configService = configurationService.getInstance();
        }

        /**
         * Retrieve order logs from payment gateway
         * @param {Object} params - Request parameters
         * @param {number} params.buildingId - Building ID
         * @param {number} params.invoiceTypeId - Invoice type ID (1=Association, 2=Utility, 3=Fitout)
         * @param {string} params.startDate - Start date filter (format: YYYY-MM-DD, e.g., "2024-08-05")
         * @param {string} params.endDate - End date filter (format: YYYY-MM-DD, e.g., "2025-08-28")
         * @param {string} [params.email] - Optional email filter
         * @returns {Object} Order logs response
         */
        getOrderLogs(params) {
            try {
                log.debug(LOG_PREFIX, 'Retrieving order logs');

                const {
                    buildingId,
                    invoiceTypeId,
                    startDate,
                    endDate,
                    email
                } = params;

                // Validate inputs
                validationUtils.validateBuildingId(buildingId);
                validationUtils.validateInvoiceType(invoiceTypeId);

                if (!startDate || !endDate) {
                    throw new Error('StartDate and EndDate are required');
                }

                // Get order logs endpoint URL from gateway setup
                const orderLogsUrl = this.configService.getOrderLogsUrl(buildingId, invoiceTypeId);

                if (!orderLogsUrl) {
                    throw new Error('Order logs endpoint URL not configured for this building and invoice type');
                }

                log.debug(LOG_PREFIX, `Building ID: ${buildingId}, Invoice Type: ${invoiceTypeId}`);
                log.debug(LOG_PREFIX, `Order logs URL: ${orderLogsUrl}`);
                log.debug(LOG_PREFIX, `Date range: ${startDate} to ${endDate}`);

                // Build request body
                const requestBody = this._buildRequestBody({
                    startDate,
                    endDate,
                    email
                });

                log.debug(LOG_PREFIX, `Request body: ${JSON.stringify(requestBody)}`);

                // Get authorization header
                const authHeader = this.authService.getAuthorizationHeader();

                // Make API call (POST request)
                const response = https.post({
                    url: orderLogsUrl,
                    body: JSON.stringify(requestBody),
                    headers: {
                        'Content-Type': HTTP_CONFIG.CONTENT_TYPE,
                        'Cache-Control': HTTP_CONFIG.CACHE_CONTROL,
                        'Authorization': authHeader
                    }
                });

                log.debug(LOG_PREFIX, `Response code: ${response.code}`);
                log.debug(LOG_PREFIX, `Response body: ${response.body}`);

                // Parse response
                const parsedResponse = this._parseOrderLogsResponse(response);

                return {
                    success: response.code === 200,
                    data: parsedResponse,
                    httpCode: response.code,
                    orderCount: Array.isArray(parsedResponse) ? parsedResponse.length : 0
                };

            } catch (error) {
                log.error(LOG_PREFIX, `Error retrieving order logs: ${error.message}`);
                throw error;
            }
        }

        /**
         * Build request body for order logs API call
         * @private
         * @param {Object} params - Request parameters
         * @param {string} params.startDate - Start date (YYYY-MM-DD)
         * @param {string} params.endDate - End date (YYYY-MM-DD)
         * @param {string} [params.email] - Optional email filter
         * @returns {Object} Request body object
         */
        _buildRequestBody(params) {
            const body = {
                StartDate: params.startDate,
                EndDate: params.endDate
            };

            // Add optional email parameter
            if (params.email) {
                body.email = params.email;
            }

            return body;
        }

        /**
         * Parse order logs API response
         * @private
         * @param {Object} response - HTTP response object
         * @returns {Array} Parsed order logs data (array of order objects)
         */
        _parseOrderLogsResponse(response) {
            try {
                if (!response || !response.body) {
                    log.error(LOG_PREFIX, 'Empty response body');
                    return [];
                }

                // Parse JSON response - API returns array of order objects
                const parsedBody = JSON.parse(response.body);

                // API returns array of orders directly
                if (Array.isArray(parsedBody)) {
                    log.debug(LOG_PREFIX, `Parsed ${parsedBody.length} orders from response`);
                    return parsedBody;
                }

                // Fallback: check if wrapped in an object
                if (parsedBody.orders && Array.isArray(parsedBody.orders)) {
                    log.debug(LOG_PREFIX, `Parsed ${parsedBody.orders.length} orders from response.orders`);
                    return parsedBody.orders;
                }

                if (parsedBody.data && Array.isArray(parsedBody.data)) {
                    log.debug(LOG_PREFIX, `Parsed ${parsedBody.data.length} orders from response.data`);
                    return parsedBody.data;
                }

                log.warn(LOG_PREFIX, 'Response is not an array, returning as single-item array');
                return [parsedBody];

            } catch (error) {
                log.error(LOG_PREFIX, `Error parsing order logs response: ${error.message}`);
                log.error(LOG_PREFIX, `Response body: ${response.body}`);
                throw new Error(`Failed to parse order logs response: ${error.message}`);
            }
        }

        /**
         * Filter order logs by status
         * @param {Array} orders - Array of order objects
         * @param {string} status - Status to filter by (e.g., 'PURCHASED', 'FAILED', 'STARTED')
         * @returns {Array} Filtered orders
         */
        filterByStatus(orders, status) {
            try {
                if (!Array.isArray(orders)) {
                    log.warn(LOG_PREFIX, 'Orders parameter is not an array');
                    return [];
                }

                const filtered = orders.filter(order => {
                    return order.Status === status;
                });

                log.debug(LOG_PREFIX, `Filtered ${filtered.length} orders with status: ${status}`);
                return filtered;

            } catch (error) {
                log.error(LOG_PREFIX, `Error filtering orders by status: ${error.message}`);
                return [];
            }
        }

        /**
         * Filter order logs by date range
         * @param {Array} orders - Array of order objects
         * @param {Date} fromDate - Start date
         * @param {Date} toDate - End date
         * @returns {Array} Filtered orders
         */
        filterByDateRange(orders, fromDate, toDate) {
            try {
                if (!Array.isArray(orders)) {
                    log.warn(LOG_PREFIX, 'Orders parameter is not an array');
                    return [];
                }

                const filtered = orders.filter(order => {
                    const orderDate = new Date(order.OrderDate);
                    return orderDate >= fromDate && orderDate <= toDate;
                });

                log.debug(LOG_PREFIX, `Filtered ${filtered.length} orders in date range`);
                return filtered;

            } catch (error) {
                log.error(LOG_PREFIX, `Error filtering orders by date range: ${error.message}`);
                return [];
            }
        }

        /**
         * Filter orders by email address
         * @param {Array} orders - Array of order objects
         * @param {string} email - Email address to filter by
         * @returns {Array} Filtered orders
         */
        filterByEmail(orders, email) {
            try {
                if (!Array.isArray(orders)) {
                    log.warn(LOG_PREFIX, 'Orders parameter is not an array');
                    return [];
                }

                const filtered = orders.filter(order => {
                    return order.Email && order.Email.toLowerCase() === email.toLowerCase();
                });

                log.debug(LOG_PREFIX, `Filtered ${filtered.length} orders with email: ${email}`);
                return filtered;

            } catch (error) {
                log.error(LOG_PREFIX, `Error filtering orders by email: ${error.message}`);
                return [];
            }
        }

        /**
         * Filter orders by order reference code
         * @param {Array} orders - Array of order objects
         * @param {string} refCode - Order reference code
         * @returns {Object|null} Order object or null if not found
         */
        findByRefCode(orders, refCode) {
            try {
                if (!Array.isArray(orders)) {
                    log.warn(LOG_PREFIX, 'Orders parameter is not an array');
                    return null;
                }

                const order = orders.find(order => order.RefCode === refCode);

                if (order) {
                    log.debug(LOG_PREFIX, `Found order with RefCode: ${refCode}`);
                } else {
                    log.debug(LOG_PREFIX, `No order found with RefCode: ${refCode}`);
                }

                return order || null;

            } catch (error) {
                log.error(LOG_PREFIX, `Error finding order by RefCode: ${error.message}`);
                return null;
            }
        }

        /**
         * Get orders with split payment data (tech fee)
         * @param {Array} orders - Array of order objects
         * @returns {Array} Orders that have split payment information
         */
        getSplitPaymentOrders(orders) {
            try {
                if (!Array.isArray(orders)) {
                    log.warn(LOG_PREFIX, 'Orders parameter is not an array');
                    return [];
                }

                const filtered = orders.filter(order => {
                    return order.InvoiceAmount !== null &&
                           order.TechFeeAmount !== null &&
                           order.InvoiceOutlet !== null &&
                           order.TechFeeOutlet !== null;
                });

                log.debug(LOG_PREFIX, `Found ${filtered.length} split payment orders`);
                return filtered;

            } catch (error) {
                log.error(LOG_PREFIX, `Error filtering split payment orders: ${error.message}`);
                return [];
            }
        }

        /**
         * Get summary statistics from order logs
         * @param {Array} orders - Array of order objects
         * @returns {Object} Summary statistics
         */
        getOrderStatistics(orders) {
            try {
                if (!Array.isArray(orders)) {
                    log.warn(LOG_PREFIX, 'Orders parameter is not an array');
                    return null;
                }

                const stats = {
                    total: orders.length,
                    byStatus: {},
                    totalAmount: 0,
                    successfulAmount: 0,
                    failedAmount: 0,
                    splitPaymentCount: 0
                };

                orders.forEach(order => {
                    // Count by status
                    const status = order.Status || 'UNKNOWN';
                    stats.byStatus[status] = (stats.byStatus[status] || 0) + 1;

                    // Sum amounts
                    const amount = parseFloat(order.OrderAmount) || 0;
                    stats.totalAmount += amount;

                    if (status === 'PURCHASED') {
                        stats.successfulAmount += amount;
                    } else if (status === 'FAILED') {
                        stats.failedAmount += amount;
                    }

                    // Count split payments
                    if (order.InvoiceAmount !== null && order.TechFeeAmount !== null) {
                        stats.splitPaymentCount++;
                    }
                });

                log.debug(LOG_PREFIX, `Order statistics: ${JSON.stringify(stats)}`);
                return stats;

            } catch (error) {
                log.error(LOG_PREFIX, `Error calculating order statistics: ${error.message}`);
                return null;
            }
        }
    }

    let instance;

    function getInstance() {
        if (!instance) {
            instance = new OrderLogsService();
        }
        return instance;
    }

    return {
        getInstance: getInstance
    };
});
