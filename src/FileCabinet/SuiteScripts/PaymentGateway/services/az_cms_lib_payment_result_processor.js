/**
 * @NApiVersion 2.1
 * @description Payment Result Processor Service - Processes payment results (success/failure) and updates records
 */
define([
    'N/log',
    'N/format',
    '../services/az_cms_lib_migs_interface_service',
    '../main/az_cms_lib_payment_gateway_module',
    '../constants/az_cms_lib_payment_gateway_constants',
    '../utilities/az_cms_lib_formatting_utils'
], function(log, format, migsService, paymentGateway, constants, formatUtil) {

    const LOG_PREFIX = '[PAYMENT_RESULT_PROCESSOR]';

    class PaymentResultProcessor {

        constructor() {
            this.migsService = migsService.getInstance();
        }

        /**
         * Process successful payment
         * @param {Object} params - Processing parameters
         * @param {Object} params.migsData - MIGS data object from search
         * @param {Object} params.paymentDetails - Payment details from gateway status check
         * @returns {Object} Processing result
         */
        processSuccessfulPayment(params) {
            const { migsData, paymentDetails } = params;

            try {
                log.audit(LOG_PREFIX, 'Processing successful payment');

                return paymentGateway.processSuccessfulPayment({
                    invoices: migsData.invoices,
                    paymentDetails: paymentDetails,
                    customerId: migsData.customerId,
                    buildingId: migsData.buildingId,
                    invoiceTypeId: migsData.invoiceTypeId,
                    paymentFrom: constants.CHANNELS.PORTAL,
                    gatewayType: migsData.gatewayType,
                    migsId: migsData.migsId,
                    baseAmount: migsData.baseAmount,
                    techFeeAmount: migsData.techFeeAmount,
                    totalAmount: migsData.totalAmount
                });

            } catch (error) {
                log.error(LOG_PREFIX, `Error processing successful payment: ${error.message}`);
                throw error;
            }
        }

        /**
         * Process failed payment - update MIGS record with failure details
         * @param {Object} params - Processing parameters
         * @param {number} params.migsId - MIGS record internal ID
         * @param {Object} params.paymentDetails - Payment details from gateway status check
         */
        processFailedPayment(params) {
            const { migsId, paymentDetails } = params;

            try {
                log.audit(LOG_PREFIX, `Processing failed payment for MIGS ${migsId}`);

                const updates = this._buildMIGSUpdates(paymentDetails);
                this.migsService.updateMIGSRecord(migsId, updates);

                log.audit(LOG_PREFIX, `MIGS record ${migsId} updated with failure status: ${updates.status}`);

            } catch (error) {
                // Log but don't throw - failure to update MIGS shouldn't block displaying error page to user
                log.error(LOG_PREFIX, `Error updating MIGS for failure: ${error.message}`);
            }
        }

        /**
         * Build MIGS update object from payment details
         * @param {Object} paymentDetails - Payment details from gateway
         * @returns {Object} MIGS update object
         * @private
         */
        _buildMIGSUpdates(paymentDetails) {
            const updates = {
                status: paymentDetails.status || 'FAILED',
                //formatUtil.getNetSuitePaymentDateMIGS(),  // Current date/time of MIGS update
                logs: paymentDetails.resultMessage || paymentDetails.message || ''  // ResultMessage from order status
            };

            // Add card details if available
            if (this._hasCardDetails(paymentDetails)) {
                updates.cardDetails = {
                    cardType: paymentDetails.cardType,
                    cardName: paymentDetails.cardName,
                    cardholderName: paymentDetails.cardholderName,
                    cardPan: paymentDetails.cardPan,
                    cardExpiryDate: paymentDetails.cardExpiryDate,
                    merchantId: paymentDetails.merchantId
                };
            }

            // Look up PG code if result code exists
            if (paymentDetails.resultCode) {
                const pgCodeInfo = this.migsService.searchNetworkPGCode(paymentDetails.resultCode);
                if (pgCodeInfo) {
                    updates.pgCodeId = pgCodeInfo.pgCodeId;
                    updates.pgCodeDescription = pgCodeInfo.description;
                    log.debug(LOG_PREFIX, `PG Code found: ${pgCodeInfo.description}`);
                }
            }

            return updates;
        }

        /**
         * Check if payment details contain card information
         * @param {Object} paymentDetails - Payment details object
         * @returns {boolean} True if card details present
         * @private
         */
        _hasCardDetails(paymentDetails) {
            return paymentDetails.cardType ||
                   paymentDetails.cardName ||
                   paymentDetails.cardPan;
        }
    }

    let instance;

    function getInstance() {
        if (!instance) {
            instance = new PaymentResultProcessor();
        }
        return instance;
    }

    return {
        getInstance: getInstance
    };
});
