/**
 * @NApiVersion 2.1
 * @description Payment Callback Handler Service - Handles payment gateway callback processing
 */
define([
    'N/log',
    '../services/az_cms_lib_migs_interface_service',
    '../services/az_cms_lib_payment_result_processor',
    '../main/az_cms_lib_payment_gateway_module',
    '../constants/az_cms_lib_payment_gateway_constants'
], function(log, migsService, paymentResultProcessor, paymentGateway, constants) {

    const LOG_PREFIX = '[PAYMENT_CALLBACK_HANDLER]';

    class PaymentCallbackHandler {

        constructor() {
            this.migsService = migsService.getInstance();
            this.resultProcessor = paymentResultProcessor.getInstance();
        }

        /**
         * Process payment gateway callback
         * @param {string} orderRef - Order reference from callback URL parameter
         * @returns {Object} Processing result with status and data for view rendering
         */
        handleCallback(orderRef) {
            try {
                log.audit(LOG_PREFIX, `Processing callback for orderRef: ${orderRef}`);

                // Step 1: Validate and load MIGS data
                const migsData = this._loadAndValidateMIGSData(orderRef);

                // Step 2: Check payment status from gateway
                const statusResult = this._checkPaymentStatus(migsData);

                // Step 3: Process result (success or failure)
                if (statusResult.isPaymentSuccessful) {
                    return this._handleSuccessfulPayment(migsData, statusResult);
                } else {
                    return this._handleFailedPayment(migsData, statusResult);
                }

            } catch (error) {
                log.error(LOG_PREFIX, `Error handling callback: ${error.message}`);
                log.error(LOG_PREFIX, `Stack: ${error.stack}`);
                return {
                    success: false,
                    resultType: 'ERROR',
                    error: error.message,
                    displayMessage: this._getErrorMessage(error, orderRef)
                };
            }
        }

        /**
         * Load and validate MIGS data from order reference
         * @param {string} orderRef - Order reference
         * @returns {Object} MIGS data object
         * @throws {Error} If order ref missing or MIGS data invalid
         * @private
         */
        _loadAndValidateMIGSData(orderRef) {
            if (!orderRef) {
                const error = new Error('Order reference is required');
                error.code = 'MISSING_ORDER_REF';
                throw error;
            }

            log.audit(LOG_PREFIX, `Searching for MIGS record with orderRef: ${orderRef}`);
            const migsData = this.migsService.getMIGSDataByOrderRef(orderRef);

            if (!migsData) {
                const error = new Error(`MIGS record not found for orderRef: ${orderRef}`);
                error.code = 'MIGS_NOT_FOUND';
                error.orderRef = orderRef;
                throw error;
            }

            log.debug(LOG_PREFIX, `MIGS data retrieved: ${JSON.stringify(migsData)}`);

            // Validate required fields
            if (!migsData.buildingId || !migsData.invoices || migsData.invoices.length === 0 || !migsData.customerId || !migsData.invoiceTypeId) {
                const error = new Error('Incomplete data in MIGS record');
                error.code = 'INCOMPLETE_MIGS_DATA';
                error.orderRef = orderRef;
                throw error;
            }

            return migsData;
        }

        /**
         * Check payment status from gateway API
         * @param {Object} migsData - MIGS data object
         * @returns {Object} Status result with payment details
         * @throws {Error} If status check fails
         * @private
         */
        _checkPaymentStatus(migsData) {
            log.audit(LOG_PREFIX, `Checking payment status for MIGS ${migsData.migsId}`);

            // Note: orderRef should be passed from the original callback parameter
            // migsData doesn't have orderRef, we need to get it from MIGS record search
            const statusResult = paymentGateway.checkPaymentStatus({
                orderRef: migsData.orderRef,  // This comes from getMIGSDataByOrderRef search
                transactionId: migsData.migsId,
                buildingId: parseInt(migsData.buildingId),
                invoiceTypeId: parseInt(migsData.invoiceTypeId),
                gatewayType: migsData.gatewayType
            });

            if (!statusResult.success) {
                const error = new Error(`Failed to retrieve payment status: ${statusResult.error}`);
                error.code = 'STATUS_CHECK_FAILED';
                error.details = statusResult;
                throw error;
            }

            return statusResult;
        }

        /**
         * Handle successful payment
         * @param {Object} migsData - MIGS data object
         * @param {Object} statusResult - Status check result
         * @returns {Object} Success result for view rendering
         * @private
         */
        _handleSuccessfulPayment(migsData, statusResult) {
            log.audit(LOG_PREFIX, 'Payment successful - processing');

            const processResult = this.resultProcessor.processSuccessfulPayment({
                migsData: migsData,
                paymentDetails: statusResult.paymentDetails
            });

            if (!processResult.success) {
                const error = new Error(`Failed to process payment: ${processResult.error}`);
                error.code = 'PROCESSING_FAILED';
                error.orderRef = migsData.orderRef || migsData.migsId.toString();
                throw error;
            }

            log.audit(LOG_PREFIX, `Payment processed successfully. MIGS ID: ${processResult.migsId}`);

            return {
                success: true,
                resultType: 'SUCCESS',
                orderRef: migsData.orderRef || migsData.migsId.toString(),
                transactionId: migsData.migsId,
                paymentDetails: statusResult.paymentDetails,
                processResult: processResult,
                migsData: migsData
            };
        }

        /**
         * Handle failed payment
         * @param {Object} migsData - MIGS data object
         * @param {Object} statusResult - Status check result
         * @returns {Object} Failure result for view rendering
         * @private
         */
        _handleFailedPayment(migsData, statusResult) {
            log.audit(LOG_PREFIX, `Payment failed. Status: ${statusResult.paymentDetails.status}`);

            // Update MIGS record with failure details (non-blocking)
            this.resultProcessor.processFailedPayment({
                migsId: migsData.migsId,
                paymentDetails: statusResult.paymentDetails
            });

            return {
                success: true,
                resultType: 'FAILED',
                orderRef: migsData.orderRef || migsData.migsId.toString(),
                paymentDetails: statusResult.paymentDetails
            };
        }

        /**
         * Get user-friendly error message based on error code
         * @param {Error} error - Error object
         * @param {string} orderRef - Order reference (may be null)
         * @returns {string} User-friendly error message
         * @private
         */
        _getErrorMessage(error, orderRef) {
            const errorMessages = {
                'MISSING_ORDER_REF': 'Invalid payment callback - missing order reference',
                'MIGS_NOT_FOUND': `Payment record not found. Please contact support with reference: ${orderRef}`,
                'INCOMPLETE_MIGS_DATA': `Invalid payment data. Please contact support with reference: ${orderRef}`,
                'STATUS_CHECK_FAILED': 'Failed to verify payment status',
                'PROCESSING_FAILED': `Payment received but processing failed. Please contact support with reference: ${orderRef}`
            };

            return errorMessages[error.code] || 'An error occurred processing your payment. Please contact support.';
        }
    }

    let instance;

    function getInstance() {
        if (!instance) {
            instance = new PaymentCallbackHandler();
        }
        return instance;
    }

    return {
        getInstance: getInstance
    };
});
