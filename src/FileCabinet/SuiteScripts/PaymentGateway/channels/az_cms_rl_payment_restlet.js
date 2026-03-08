/**
 * @NApiVersion 2.1
 * @NScriptType Restlet
 * @description Payment Gateway RESTlet - Handles payment order creation and status checks for mobile applications and external integrations
 *
 */
define([
    'N/log',
    'N/runtime',
    '../main/az_cms_lib_payment_gateway_module',
    '../constants/az_cms_lib_payment_gateway_constants'
], function (log, runtime, paymentGateway, constants) {

    const LOG_PREFIX = constants.LOG_PREFIX.CHANNEL;

    function post(requestBody) {
        try {
            log.audit(LOG_PREFIX, 'POST request received - Creating payment order');
            log.debug(LOG_PREFIX, `Request: ${JSON.stringify(requestBody)}`);

            // Validate request body
            if (!requestBody) {
                log.error(LOG_PREFIX, 'Empty request body');
                return {
                    success: false,
                    error: 'Request body is required'
                };
            }

            // Process payment through main module
            const result = paymentGateway.processPayment(requestBody);

            // Transform response to match expected API format
            const response = transformPostResponse(result);

            log.audit(LOG_PREFIX, `POST response: ${JSON.stringify(response)}`);
            return JSON.stringify(response);

        } catch (error) {
            log.error(LOG_PREFIX, `POST request error: ${error.message}`);
            log.error(LOG_PREFIX, `Stack trace: ${error.stack}`);

            return {
                success: false,
                error: error.message || 'An unexpected error occurred',
                errorDetails: {
                    message: error.message,
                    stack: error.stack
                }
            };
        }
    }


    function get(requestParams) {
        try {
            log.audit(LOG_PREFIX, 'GET request received');
            log.debug(LOG_PREFIX, `Query params: ${JSON.stringify(requestParams)}`);

            // Validate request params
            if (!requestParams || Object.keys(requestParams).length === 0) {
                log.error(LOG_PREFIX, 'Empty request parameters');
                return {
                    success: false,
                    error: 'Request parameters are required'
                };
            }

            // Route based on action or presence of orderRef
            if (requestParams.action === 'getTechFeeMessage') {
                // Get tech fee message
                return handleGetTechFeeMessage(requestParams);
            } else if (requestParams.orderRef) {
                // Check payment status
                return handleCheckPaymentStatus(requestParams);
            } else {
                log.error(LOG_PREFIX, 'Invalid GET request - missing orderRef or action parameter');
                return {
                    success: false,
                    error: 'Either orderRef (for status check) or action=getTechFeeMessage is required'
                };
            }

        } catch (error) {
            log.error(LOG_PREFIX, `GET request error: ${error.message}`);
            log.error(LOG_PREFIX, `Stack trace: ${error.stack}`);

            return {
                success: false,
                error: error.message || 'An unexpected error occurred',
                errorDetails: {
                    message: error.message,
                    stack: error.stack
                }
            };
        }
    }

    /**
     * Handles payment status check
     * @private
     * @param {Object} params - Status check parameters
     * @returns {Object} Payment status response
     */
    function handleCheckPaymentStatus(params) {
        try {
            log.audit(LOG_PREFIX, `Checking payment status for order: ${params.orderRef}`);

            // Validate required parameters
            if (!params.buildingId) {
                return {
                    success: false,
                    error: 'Building ID is required for payment status check'
                };
            }

            if (!params.invoiceType && !params.invoiceTypeId) {
                return {
                    success: false,
                    error: 'Invoice type is required for payment status check'
                };
            }

            // Normalize invoice type parameter
            const statusParams = {
                orderRef: params.orderRef,
                buildingId: parseInt(params.buildingId),
                invoiceType: parseInt(params.invoiceType || params.invoiceTypeId)
            };

            // Check payment status through main module
            const result = paymentGateway.checkPaymentStatus(statusParams);

            log.audit(LOG_PREFIX, `Payment status result: ${JSON.stringify(result)}`);
            return result;

        } catch (error) {
            log.error(LOG_PREFIX, `Error checking payment status: ${error.message}`);
            throw error;
        }
    }

    /**
     * Handles tech fee message retrieval
     * @private
     * @param {Object} params - Tech fee message parameters
     * @returns {Object} Tech fee message response
     */
    function handleGetTechFeeMessage(params) {
        try {
            log.audit(LOG_PREFIX, 'Getting tech fee message');

            // Validate required parameters
            if (!params.buildingId) {
                return {
                    success: false,
                    error: 'Building ID is required for tech fee message'
                };
            }

            if (!params.invoiceType && !params.invoiceTypeId) {
                return {
                    success: false,
                    error: 'Invoice type is required for tech fee message'
                };
            }

            // Normalize parameters
            const messageParams = {
                buildingId: parseInt(params.buildingId),
                invoiceType: parseInt(params.invoiceType || params.invoiceTypeId),
                channel: params.channel || 'restlet',
                displayType: params.displayType || 'banner'
            };

            // Add optional base amount if provided
            if (params.baseAmount) {
                messageParams.baseAmount = parseFloat(params.baseAmount);
            }

            // Get tech fee message through main module
            const message = paymentGateway.getTechFeeMessage(messageParams);

            if (message) {
                log.audit(LOG_PREFIX, 'Tech fee message retrieved successfully');
                return {
                    success: true,
                    message: message
                };
            } else {
                log.warn(LOG_PREFIX, 'No tech fee message configured or available');
                return {
                    success: true,
                    message: null
                };
            }

        } catch (error) {
            log.error(LOG_PREFIX, `Error getting tech fee message: ${error.message}`);
            throw error;
        }
    }

    /**
     * Transforms payment order result to expected API response format
     * @private
     * @param {Object} result - Payment order creation result
     * @returns {Object} Formatted API response
     */
    function transformPostResponse(result) {
        try {
            // Handle maintenance mode response
            if (result.maintenanceMode) {
                return {
                    success: true,
                    PaymentLink: result.PaymentLink,
                    State: result.State,
                    maintenanceMode: true,
                    message: result.message
                };
            }

            // Handle error response
            if (!result.success) {
                return {
                    success: false,
                    error: result.error,
                    errorDetails: result.errorDetails || result.stack
                };
            }

            // Format successful payment order response
            const response = {
                success: true,
                PaymentLink: result.checkoutUrl,
                State: 'STARTED',
                OrderReference: result.orderRef,
                TransactionId: result.transactionId || result.migsId,
                gatewayType: result.gatewayType
            };

            // Add amounts if available
            if (result.amounts) {
                response.amounts = result.amounts;
            }

            // Add message configuration if available
            if (result.message) {
                response.message = result.message;
            }

            // Add full response details for debugging (optional)
            if (runtime.envType !== runtime.EnvType.PRODUCTION) {
                response.debug = {
                    migsId: result.migsId,
                    fullResponse: result.response
                };
            }

            return response;

        } catch (error) {
            log.error(LOG_PREFIX, `Error transforming response: ${error.message}`);
            return {
                success: false,
                error: 'Error formatting response',
                errorDetails: error.message
            };
        }
    }

    return {
        post: post,
        get: get
    };
});