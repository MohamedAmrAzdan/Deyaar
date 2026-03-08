/**
 * @NApiVersion 2.1
 * @description Payment Status Service - Retrieve payment order status from gateway
 */
define([
    'N/https',
    'N/log',
    '../constants/az_cms_lib_payment_gateway_constants',
    '../constants/az_cms_lib_configuration_constants',
    '../config/az_cms_lib_payment_gateway_config',
    '../utilities/az_cms_lib_formatting_utils',
    '../utilities/az_cms_lib_validation_utils',
    './az_cms_lib_authentication_service',
    './az_cms_lib_configuration_service',
    '../utilities/az_cms_lib_calculation_utils'
], function(https, log, gatewayConstants, configConstants, gatewayConfig, formattingUtils, validationUtils, authService, configurationService, calculationUtils) {

    const LOG_PREFIX = gatewayConstants.LOG_PREFIX.STATUS;
    const HTTP_CONFIG = configConstants.HTTP_CONFIG;
    const gatewayTypes = gatewayConstants.GATEWAY_TYPES;

    class PaymentStatusService {

        constructor() {
            this.authService = authService.getInstance();
            this.configService = configurationService.getInstance();
        }

        getOrderStatus(params) {
            try {
                log.debug(LOG_PREFIX, 'Retrieving order status');

                const {
                    orderRef,
                    transactionId,
                    buildingId,
                    invoiceTypeId,
                    gatewayType
                } = params;

                // Validate inputs
                if (!orderRef) {
                    throw new Error('Order reference is required');
                }

                if (!transactionId) {
                    throw new Error('Transaction ID is required');
                }

                validationUtils.validateBuildingId(buildingId);
                validationUtils.validateInvoiceType(invoiceTypeId);
                validationUtils.validateGatewayType(gatewayType);

                // Get building API configuration
                const apiConfig = this.configService.getAPIConfiguration(buildingId, invoiceTypeId);

                log.debug(LOG_PREFIX, `Order Ref: ${orderRef}, Transaction ID: ${transactionId}`);

                const key =  gatewayType === gatewayTypes.NORMAL ? apiConfig.standardKey : apiConfig.key;
                const outletId = gatewayType === gatewayTypes.NORMAL ? apiConfig.standardOutletId : apiConfig.masterOutletId;


                // Get API URL from building's gateway setup
                const apiUrl = gatewayConfig.getOrderStatusUrl(
                    buildingId,
                    outletId,
                    orderRef,
                    transactionId,
                    key
                );

                log.debug(LOG_PREFIX, `API URL: ${apiUrl}`);

                // Get authorization header
                const authHeader = this.authService.getAuthorizationHeader();

                // Make API call
                const response = https.get({
                    url: apiUrl,
                    headers: {
                        'Content-Type': HTTP_CONFIG.CONTENT_TYPE,
                        'Cache-Control': HTTP_CONFIG.CACHE_CONTROL,
                        'Authorization': authHeader
                    }
                });

                log.debug(LOG_PREFIX, `Response code: ${response.code}`);
                log.debug(LOG_PREFIX, `Response body: ${response.body}`);

                // Parse payment status response (different structure than create order)
                const parsedResponse = formattingUtils.parsePaymentStatusResponse(response);

                return {
                    success: response.code === 200,
                    response: parsedResponse,
                    httpCode: response.code,
                    orderRef: orderRef,
                    transactionId: transactionId
                };

            } catch (error) {
                log.error(LOG_PREFIX, `Error getting order status: ${error.message}`);
                throw error;
            }
        }

        isPaymentSuccessful(statusResponse) {
            try {
                if (!statusResponse || !statusResponse.response) {
                    return false;
                }

                const status = statusResponse.response.State || statusResponse.response.transactionStatus;

                log.debug(LOG_PREFIX, `Payment status: ${status}`);

                return status === gatewayConstants.PAYMENT_STATUS.PURCHASE;

            } catch (error) {
                log.error(LOG_PREFIX, `Error checking payment success: ${error.message}`);
                return false;
            }
        }

        extractPaymentDetails(statusResponse) {
            try {
                if (!statusResponse || !statusResponse.response) {
                    throw new Error('Invalid status response');
                }

                const response = statusResponse.response;

                return {
                    status: response.State || response.status || response.transactionStatus,
                    resultCode: response.ResultCode,
                    resultMessage: response.ResultMessage,
                    amount: response.amount,
                    currency: response.currency || response.currencyCode,
                    orderRef: response.orderRef || response.merchantReference,
                    transactionId: response.transactionId || response.id,
                    cardType: response.CardType || response.cardType || response.paymentMethod,
                    cardName: response.CardName,
                    cardholderName: response.CardholderName,
                    cardPan: response.Cardpan,
                    cardExpiryDate: response.CardExpirydate,
                    merchantId: response.MID || response.merchantId,
                    authorizationCode: response.AuthorizationCode,
                    rrn: response.rrn,
                    message: response.ResultMessage || response.message || response.statusMessage,
                    timestamp: response.timestamp || response.createdAt
                };

            } catch (error) {
                log.error(LOG_PREFIX, `Error extracting payment details: ${error.message}`);
                throw error;
            }
        }
    }

    let instance;

    function getInstance() {
        if (!instance) {
            instance = new PaymentStatusService();
        }
        return instance;
    }

    return {
        getInstance: getInstance
    };
});