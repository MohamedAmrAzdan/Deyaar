/**
 * @NApiVersion 2.1
 * @NScriptType Suitelet
 * @description Simplified payment redirect suitelet - delegates business logic to services
 */
define([
    'N/log',
    '/SuiteScripts/PaymentGateway/services/az_cms_lib_payment_callback_handler',
    '/SuiteScripts/PaymentGateway/services/az_cms_lib_configuration_service',
    '/SuiteScripts/PaymentGateway/utilities/az_cms_lib_view_utils'
], function(log, callbackHandler, configurationService, viewUtil) {

    function onRequest(context) {
        try {
            const starttdate = new Date();
            log.audit('PAYMENT_REDIRECT', 'Payment redirect callback received');
            log.debug('PAYMENT_REDIRECT', `Request URL: ${context.request.url}`);
            log.debug('PAYMENT_REDIRECT', `Parameters: ${JSON.stringify(context.request.parameters)}`);

            const request = context.request;
            const response = context.response;

            // Check if this is a maintenance mode redirect
            if (request.parameters.maintenance === 'true') {
                log.audit('PAYMENT_REDIRECT', 'Maintenance mode page requested');
                const buildingId = request.parameters.buildingId;
                const messageConfig = request.parameters.messageConfig ? request.parameters.messageConfig : null;

                viewUtil.displayMaintenancePage(response, messageConfig);
                return;
            }

            const orderRef = request.parameters.ref;

            // Get service instances
            const configService = configurationService.getInstance();
            const handler = callbackHandler.getInstance();

            // Delegate all business logic to callback handler service
            const result = handler.handleCallback(orderRef);

            // Render appropriate view based on result type
            if (result.resultType === 'SUCCESS') {
                log.audit('PAYMENT_REDIRECT', `Payment successful for order ${result.orderRef}`);

                const messageConfig = configService.getMessageConfig(parseInt(result.migsData.buildingId));

                viewUtil.displaySuccessPage(response, {
                    orderRef: result.orderRef,
                    transactionId: result.transactionId,
                    paymentDetails: result.paymentDetails,
                    processResult: result.processResult,
                    messageConfig: messageConfig
                });

            } else if (result.resultType === 'FAILED') {
                log.audit('PAYMENT_REDIRECT', `Payment failed for order ${result.orderRef}`);

                viewUtil.displayPaymentFailedPage(response, result.paymentDetails);

            } else {
                // ERROR case
                log.error('PAYMENT_REDIRECT', `Error processing callback: ${result.error}`);

                viewUtil.displayErrorPage(response, result.displayMessage || result.error);
            }

            const endtdate = new Date();
           const suitlettime = endtdate - starttdate;
           log.debug('PAYMENT_REDIRECT', `Suitlet execution time: ${suitlettime.toLocaleString()} ms}`);
        } catch (error) {
            log.error('PAYMENT_REDIRECT', `Unexpected error in payment redirect: ${error.message}`);
            log.error('PAYMENT_REDIRECT', `Stack: ${error.stack}`);
            viewUtil.displayErrorPage(context.response, 'An error occurred processing your payment. Please contact support.');
        }
    }

    return {
        onRequest: onRequest
    };
});