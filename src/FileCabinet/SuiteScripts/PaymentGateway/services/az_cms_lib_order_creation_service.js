/**
 * @NApiVersion 2.1
 * @description Order Creation Service - Handle payment gateway order creation
 */
define([
    'N/https',
    'N/log',
    '../constants/az_cms_lib_payment_gateway_constants',
    '../constants/az_cms_lib_configuration_constants',
    '../config/az_cms_lib_payment_gateway_config',
    '../utilities/az_cms_lib_calculation_utils',
    '../utilities/az_cms_lib_formatting_utils',
    '../utilities/az_cms_lib_validation_utils',
    './az_cms_lib_authentication_service',
    './az_cms_lib_configuration_service'
], function(http, log, gatewayConstants, configConstants, gatewayConfig, calculationUtils, formattingUtils, validationUtils, authService, configurationService
) {

    const LOG_PREFIX = gatewayConstants.LOG_PREFIX.ORDER;
    const GATEWAY_TYPES = gatewayConstants.GATEWAY_TYPES;
    const HTTP_CONFIG = configConstants.HTTP_CONFIG;

    class OrderCreationService {

        constructor() {
            this.authService = authService.getInstance();
            this.configService = configurationService.getInstance();
        }

        /**
         * Create payment order (tech fee split)
         * @param {Object} params - Order parameters
         * @param {Array} params.invoices - Array of invoice objects
         * @param {Object} params.customer - Customer information
         * @param {number} params.buildingId - Building internal ID
         * @param {number} params.invoiceTypeId - Invoice type (1, 2, or 3)
         * @returns {Object} Order creation response
         */
        createTechFeeSplitOrder(params) {
            try {
                log.debug(LOG_PREFIX, 'Creating tech fee split order');

                const { invoices, customer, buildingId, invoiceTypeId } = params;

                // Validate inputs
                validationUtils.validateInvoices(invoices);
                validationUtils.validateCustomer(customer);
                validationUtils.validateBuildingId(buildingId);
                validationUtils.validateInvoiceType(invoiceTypeId);

                // Get building configuration
                const buildingConfig = this.configService.getCompleteBuildingConfig(buildingId, invoiceTypeId);

                // Calculate amounts
                const baseAmount = calculationUtils.calculateTotalAmount(invoices);
                const { totalAmountIncludingTechFee, techFeeAmount } = calculationUtils.calculateTotalWithTechFee(
                    baseAmount,
                    buildingConfig.techFeePercentage
                );

                log.debug(LOG_PREFIX, `Base: ${baseAmount}, Tech Fee: ${techFeeAmount}, Total: ${totalAmountIncludingTechFee}`);

                // Get redirect URL from params (passed from factory with all parameters) or gateway setup
                const redirectUrl = params.redirectUrl || gatewayConfig.getRedirectUrl(buildingId);

                // Format request body
                const requestBody = formattingUtils.formatTechFeeSplitOrderBody({
                    totalAmount: totalAmountIncludingTechFee,
                    baseAmount: baseAmount,
                    techFeeAmount: techFeeAmount,
                    mainOutletId: buildingConfig.outletIds.main,
                    techFeeOutletId: buildingConfig.outletIds.techfee,
                    customer: customer,
                    redirectUrl: redirectUrl,
                    currencyCode: gatewayConstants.CURRENCY.AED
                });

                log.debug(LOG_PREFIX, `Request body: ${requestBody}`);

                // Get API URL from building's gateway setup
                const apiUrl = gatewayConfig.getCreateOrderUrl(
                    buildingId,
                    buildingConfig.apiConfig.masterOutletId,
                    buildingConfig.apiConfig.key
                );

                log.debug(LOG_PREFIX, `API URL: ${apiUrl}`);

                // Get authorization header
                const authHeader = this.authService.getAuthorizationHeader();

                // Make API call
                const response = http.post({
                    url: apiUrl,
                    headers: {
                        'Content-Type': HTTP_CONFIG.CONTENT_TYPE,
                        'Cache-Control': HTTP_CONFIG.CACHE_CONTROL,
                        'Authorization': authHeader
                    },
                    body: requestBody
                });

                log.debug(LOG_PREFIX, `Response code: ${response.code}`);
                log.debug(LOG_PREFIX, `Response body: ${response.body}`);

                // Parse response
                const parsedResponse = formattingUtils.parseGatewayResponse(response);

                return {
                    success: response.code === 200 || response.code === 201,
                    response: parsedResponse,
                    httpCode: response.code,
                    amounts: {
                        base: baseAmount,
                        techFee: techFeeAmount,
                        total: totalAmountIncludingTechFee
                    }
                };

            } catch (error) {
                log.error(LOG_PREFIX, `Error creating tech fee split order: ${error.message}`);
                throw error;
            }
        }

        /**
         * Create normal payment order (no split)
         * @param {Object} params - Order parameters
         * @param {Array} params.invoices - Array of invoice objects
         * @param {Object} params.customer - Customer information
         * @param {number} params.buildingId - Building internal ID
         * @param {number} params.invoiceTypeId - Invoice type (1, 2, or 3)
         * @returns {Object} Order creation response
         */
        createNormalOrder(params) {
            try {
                log.debug(LOG_PREFIX, 'Creating normal order');

                const { invoices, customer, buildingId, invoiceTypeId } = params;

                // Validate inputs
                validationUtils.validateInvoices(invoices);
                validationUtils.validateCustomer(customer);
                validationUtils.validateBuildingId(buildingId);
                validationUtils.validateInvoiceType(invoiceTypeId);

                // Get building configuration
                const buildingConfig = this.configService.getCompleteBuildingConfig(buildingId, invoiceTypeId);

                // Calculate total amount
                const totalAmount = calculationUtils.calculateTotalAmount(invoices);

                log.debug(LOG_PREFIX, `Total amount: ${totalAmount}`);

                // Get redirect URL from building's gateway setup
                const redirectUrl = gatewayConfig.getRedirectUrl(buildingId);

                //Format request body
                const requestBody = formattingUtils.formatNormalOrderBody({
                    totalAmount: totalAmount,
                    customer: customer,
                    outletId: buildingConfig.outletIds.standard,
                    redirectUrl: redirectUrl,
                    currencyCode: gatewayConstants.CURRENCY.AED
                });

                log.debug(LOG_PREFIX, `Request body: ${requestBody}`);

                // Get API URL from building's gateway setup
                const apiUrl = gatewayConfig.getCreateOrderUrl(
                    buildingId,
                    buildingConfig.apiConfig.standardOutletId,
                    buildingConfig.apiConfig.standardKey
                );

                log.debug(LOG_PREFIX, `API URL: ${apiUrl}`);

                // Get authorization header
                const authHeader = this.authService.getAuthorizationHeader();

                // Make API call
                const response = http.post({
                    url: apiUrl,
                    headers: {
                        'Content-Type': HTTP_CONFIG.CONTENT_TYPE,
                        'Cache-Control': HTTP_CONFIG.CACHE_CONTROL,
                        'Authorization': authHeader
                    },
                    body: requestBody
                });

                log.debug(LOG_PREFIX, `Response code: ${response.code}`);
                log.debug(LOG_PREFIX, `Response body: ${response.body}`);

                // Parse response
                const parsedResponse = formattingUtils.parseGatewayResponse(response);

                return {
                    success: response.code === 200 || response.code === 201,
                    response: parsedResponse,
                    httpCode: response.code,
                    amounts: {
                        total: totalAmount
                    }
                };
            } catch (error) {
                log.error(LOG_PREFIX, `Error creating normal order: ${error.message}`);
                throw error;
            }
        }

        /**
         * Create order based on gateway type
         * @param {Object} params - Order parameters
         * @param {string} params.gatewayType - Gateway type ('normal' or 'tech_fee_split')
         * @param {Array} params.invoices - Array of invoice objects
         * @param {Object} params.customer - Customer information
         * @param {number} params.buildingId - Building internal ID
         * @param {number} params.invoiceTypeId - Invoice type (1, 2, or 3)
         * @returns {Object} Order creation response
         */
        createOrder(params) {
            try {
                const { gatewayType } = params;
                validationUtils.validateGatewayType(gatewayType);
                if (gatewayType === GATEWAY_TYPES.TECH_FEE_SPLIT) {
                    return this.createTechFeeSplitOrder(params);
                } else {
                    return this.createNormalOrder(params);
                }
            } catch (error) {
                log.error(LOG_PREFIX, `Error creating order: ${error.message}`);
                throw error;
            }
        }
    }

    /**
     * Create and return singleton instance
     */
    let instance;

    function getInstance() {
        if (!instance) {
            instance = new OrderCreationService();
        }
        return instance;
    }

    return {
        getInstance: getInstance
    };
});