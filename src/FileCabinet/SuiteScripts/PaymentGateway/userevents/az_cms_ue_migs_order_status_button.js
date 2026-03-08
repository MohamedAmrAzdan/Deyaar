/**
 * @NApiVersion 2.1
 * @NScriptType UserEventScript
 * @description User Event Script - Get Order Status and Reprocess Payment (with tech fee regeneration)
 */
define([
    'N/ui/serverWidget',
    'N/runtime',
    'N/record',
    'N/log',
    'N/task',
    '../constants/az_cms_lib_record_field_constants',
    '../constants/az_cms_lib_payment_gateway_constants',
    '../services/az_cms_lib_payment_status_service',
    '../services/az_cms_lib_migs_interface_service',
    '../services/az_cms_lib_techfee_transaction_transform_service',
    '../services/az_cms_lib_payment_callback_handler'
], function(serverWidget, runtime, record, log, task, fieldConstants, gatewayConstants, paymentStatusService, migsService, techFeeTransformService, paymentCallbackHandler) {

    const LOG_PREFIX = '[MIGS ORDER STATUS UE]';
    const MIGS_FIELDS = fieldConstants.MIGS_FIELDS;
    const REPROCESS_PAYMENT_CHECK = 'custrecord_az_cms_migs_get_paymentstatus';
    const GATEWAY_TYPES = gatewayConstants.GATEWAY_TYPES;
    const paymentCallbackHandlerInstance = paymentCallbackHandler.getInstance();

    /**
     * beforeLoad - Add button to MIGS record
     */
    function beforeLoad(context) {
        try {
            // Only add button in view and edit modes
            if (context.type !== context.UserEventType.VIEW && context.type !== context.UserEventType.EDIT) {
                return;
            }
            const migsRecord = context.newRecord;
            const migsId = migsRecord.id;

            // Get transaction number, building, status, and tech fee info
            const transactionNo = migsRecord.getValue({ fieldId: MIGS_FIELDS.TRANSACTION_NO });
            const building = migsRecord.getValue({ fieldId: MIGS_FIELDS.BUILDING });
            const status = migsRecord.getValue({ fieldId: MIGS_FIELDS.MESSAGE }) || '';
            const techFeeAmount = migsRecord.getValue({ fieldId: MIGS_FIELDS.TECH_FEE_AMOUNT });
            const techFeeStatusValue = migsRecord.getValue({ fieldId: MIGS_FIELDS.TECH_FEE_STATUS });
            const customerPayment = migsRecord.getValue({ fieldId: MIGS_FIELDS.PG_CUSTOMER_PAYMENT });

            log.debug(LOG_PREFIX, `MIGS ${migsId}: Status=${status}, TechFee=${techFeeAmount}, TechFeeStatus=${techFeeStatusValue}`);

            // Determine which buttons to show
            const showOrderStatusButton = transactionNo && building && status !== gatewayConstants.PAYMENT_STATUS.PURCHASE && !customerPayment;
            const techFeeNotExists = !techFeeStatusValue || techFeeStatusValue !== gatewayConstants.TECH_FEE_STATUS.SUCCESS;

            log.debug('tatus !== gatewayConstants.PAYMENT_STATUS.PURCHASE', status !== gatewayConstants.PAYMENT_STATUS.PURCHASE )
            log.debug('fieldConstants.MIGS_FIELDS.PG_CUSTOMER_PAYMENT',!fieldConstants.MIGS_FIELDS.PG_CUSTOMER_PAYMENT )
            log.debug(LOG_PREFIX, `MIGS ${migsId}: Show Order Status Button=${showOrderStatusButton}, TechFeeNotExists=${techFeeNotExists}`);
            const showTechFeeButton = techFeeAmount && parseFloat(techFeeAmount) > 0 && 
                                      status === gatewayConstants.PAYMENT_STATUS.PURCHASE &&
                                      techFeeNotExists;

            // Only show buttons if at least one condition is met
            if (showOrderStatusButton || showTechFeeButton) {
                // Add inline client script that loads record, sets checkbox, and submits
                const inlineScript = `
                    function generateTechfee_${migsId}() {
                        try {
                            // Load the current MIGS record
                            var currentRecord = nlapiLoadRecord('customrecordaz_cms_migspaymentinterface', ${migsId});

                            // Set the checkbox field to true
                            currentRecord.setFieldValue('${MIGS_FIELDS.GENERATE_TECH_FEE}', 'T');

                            // Submit the record - this will trigger afterSubmit
                            var submittedId = nlapiSubmitRecord(currentRecord);

                            console.log('Record submitted successfully, ID: ' + submittedId);

                            // Reload the page to show updated data
                            window.location.reload();
                        } catch (e) {
                            console.error('Error: ' + e.message);
                            alert('Error: ' + e.message);
                        }
                    }

                    function reprocessPayment_${migsId}() {
                        try {
                            if (!confirm('This will reprocess the payment through the callback handler, including tech fee regeneration if applicable. Continue?')) {
                                return;
                            }

                            // Load the current MIGS record
                            var currentRecord = nlapiLoadRecord('customrecordaz_cms_migspaymentinterface', ${migsId});

                            // Set the reprocess checkbox field to true
                            currentRecord.setFieldValue('${MIGS_FIELDS.REPROCESS_PAYMENT}', 'T');

                            // Submit the record - this will trigger afterSubmit
                            var submittedId = nlapiSubmitRecord(currentRecord);

                            console.log('Payment reprocessing triggered, ID: ' + submittedId);

                            // Reload the page to show updated data
                            window.location.reload();
                        } catch (e) {
                            console.error('Error: ' + e.message);
                            alert('Error: ' + e.message);
                        }
                    }
                `;

                // Add Order Status button only if status is NOT PURCHASED
                if (showOrderStatusButton) {
                    context.form.addButton({
                        id: 'custpage_get_order_status',
                        label: 'Order Status',
                        functionName: `reprocessPayment_${migsId}()`
                    });
                }

                // Add Generate Tech Fee Transactions button only if conditions met
                if (showTechFeeButton) {
                    context.form.addButton({
                        id: 'custpage_reprocess_payment',
                        label: 'Generate Tech Fee Transactions',
                        functionName: `generateTechfee_${migsId}()`
                    });
                }

                // Inject the inline script
                context.form.addField({
                    id: 'custpage_inline_script',
                    type: serverWidget.FieldType.INLINEHTML,
                    label: 'Inline Script'
                }).defaultValue = `<script>${inlineScript}</script>`;

            } else {
                log.debug(LOG_PREFIX, `Button not added - Transaction: ${transactionNo}, Building: ${building}`);
            }

        } catch (error) {
            log.error(LOG_PREFIX, `Error in beforeLoad: ${error.message}\n${error.stack}`);
        }
    }

    /**
     * afterSubmit - Process order status check after form submission
     */
    function afterSubmit(context) {
        try {
            log.debug(LOG_PREFIX, `afterSubmit triggered - Type: ${context.type}`);

            // Process on both EDIT and CREATE types (to handle form submissions)
            if (context.type !== context.UserEventType.EDIT && context.type !== context.UserEventType.CREATE) {
                log.debug(LOG_PREFIX, `Skipping - not EDIT or CREATE type`);
                return;
            }

            const migsRecord = context.newRecord;
            const migsId = migsRecord.id;

            // Check if "Get Order Status" button was clicked
            const reprocessPayment = migsRecord.getValue({ fieldId: MIGS_FIELDS.REPROCESS_PAYMENT });
            const orderRef =migsRecord.getValue({ fieldId: MIGS_FIELDS.TRANSACTION_NO });
            // Check if "Reprocess Payment" button was clicked
            const generateTechfee = migsRecord.getValue({ fieldId: MIGS_FIELDS.GENERATE_TECH_FEE });

            log.debug(LOG_PREFIX, `MIGS ${migsId} - Get Status: ${reprocessPayment}, Reprocess: ${generateTechfee}`);

            if (reprocessPayment === true || reprocessPayment === 'T') {
                // "Get Order Status" button was clicked - get order status and update MIGS
                log.audit(LOG_PREFIX, `Get Order Status button clicked for MIGS ${migsId} - Processing...`);
               // getOrderStatusAndUpdate(migsId);
                paymentCallbackHandlerInstance.handleCallback(orderRef)

                // Reset the checkbox after processing
                record.submitFields({
                    type: fieldConstants.RECORD_TYPES.MIGS_INTERFACE,
                    id: migsId,
                    values: {
                        [MIGS_FIELDS.REPROCESS_PAYMENT]: false
                    }
                });
                log.audit(LOG_PREFIX, `Reset checkbox after processing MIGS ${migsId}`);
            } else if (generateTechfee === true || generateTechfee === 'T') {
                // "Generate Tech Fee Transactions" button was clicked
                log.audit(LOG_PREFIX, `Generate Tech Fee Transactions button clicked for MIGS ${migsId} - Processing...`);
                
                try {
                    generateTechFeeTransactions(migsId);
                } catch (error) {
                    log.error(LOG_PREFIX, `Failed to generate tech fee transactions for MIGS ${migsId}: ${error.message}`);
                }

                // Reset the checkbox after processing
                record.submitFields({
                    type: fieldConstants.RECORD_TYPES.MIGS_INTERFACE,
                    id: migsId,
                    values: {
                        [MIGS_FIELDS.GENERATE_TECH_FEE]: false
                    }
                });

                log.audit(LOG_PREFIX, `Reset checkbox after tech fee generation for MIGS ${migsId}`);
            } else {
                log.debug(LOG_PREFIX, `No action buttons clicked - skipping`);
            }

        } catch (error) {
            log.error(LOG_PREFIX, `Error in afterSubmit: ${error.message}\n${error.stack}`);
        }
    }

    /**
     * Get order status from gateway and update MIGS record
     */
    function getOrderStatusAndUpdate(migsId) {
        try {
            log.audit(LOG_PREFIX, `Retrieving order status for MIGS ${migsId}`);

            // Load MIGS record
            const migsRecord = record.load({
                type: fieldConstants.RECORD_TYPES.MIGS_INTERFACE,
                id: migsId
            });

            const transactionNo = migsRecord.getValue({ fieldId: MIGS_FIELDS.TRANSACTION_NO });
            const buildingId = migsRecord.getValue({ fieldId: MIGS_FIELDS.BUILDING });
            const invoices = migsRecord.getValue({ fieldId: MIGS_FIELDS.INVOICES });
            const activityTypeId = migsRecord.getValue({ fieldId: MIGS_FIELDS.INVOICE_TYPE });
            const gatewaySetupId = migsRecord.getValue({ fieldId: MIGS_FIELDS.GATEWAY_SETUP });
            let gatewayType;
            if (gatewaySetupId === 1) {
                gatewayType = GATEWAY_TYPES.NORMAL;
                log.debug(LOG_PREFIX, 'Using NORMAL gateway (Setup ID 1)');
            } else {
                gatewayType = GATEWAY_TYPES.TECH_FEE_SPLIT;
                log.debug(LOG_PREFIX, 'Using TECH_FEE_SPLIT gateway (Setup ID 2+)');
            }

            if (!transactionNo) {
                log.error(LOG_PREFIX, 'Transaction number not found on MIGS record');
                return;
            }

            if (!buildingId) {
                log.error(LOG_PREFIX, 'Building not found on MIGS record');
                return;
            }

            // Parse invoices to get invoice type
            let invoiceTypeId;
            if (invoices) {
                try {
                    const invoiceData = JSON.parse(invoices);
                    if (invoiceData && invoiceData.length > 0) {
                        invoiceTypeId = activityTypeId;
                    }
                } catch (e) {
                    log.error(LOG_PREFIX, `Error parsing invoices: ${e.message}`);
                }
            }

            // If invoice type not found, try to get from MIGS field
            if (!invoiceTypeId) {
                invoiceTypeId = migsRecord.getValue({ fieldId: MIGS_FIELDS.INVOICE_TYPE });
            }

            if (!invoiceTypeId) {
                log.error(LOG_PREFIX, 'Invoice type not found on MIGS record');
                return;
            }

            // Determine gateway type (default to NORMAL)

            log.debug(LOG_PREFIX, `Getting order status - Transaction: ${transactionNo}, Building: ${buildingId}, Invoice Type: ${invoiceTypeId}`);

            // Get order status from gateway using Payment Status Service module
            const statusService = paymentStatusService.getInstance();
            const statusResponse = statusService.getOrderStatus({
                orderRef: transactionNo,
                transactionId: migsId,  // Transaction ID is the MIGS ID
                buildingId: buildingId,
                invoiceTypeId: invoiceTypeId,
                gatewayType: gatewayType
            });

            log.debug(LOG_PREFIX, `Order status response: ${JSON.stringify(statusResponse)}`);

            // Extract payment details from response
            const paymentDetails = statusService.extractPaymentDetails(statusResponse);

            log.debug(LOG_PREFIX, `Payment details: ${JSON.stringify(paymentDetails)}`);

            // Update MIGS record with latest information using MIGS Interface Service module
            const migsServiceInstance = migsService.getInstance();
            
            const updateData = {
                message: paymentDetails.message || paymentDetails.resultMessage,
                resultCode: paymentDetails.resultCode,
                cardType: paymentDetails.cardType,
                cardName: paymentDetails.cardName,
                cardholderName: paymentDetails.cardholderName,
                cardPan: paymentDetails.cardPan,
                cardExpiryDate: paymentDetails.cardExpiryDate,
                merchantId: paymentDetails.merchantId,
                authorizationCode: paymentDetails.authorizationCode,
                logs: paymentDetails.resultMessage || paymentDetails.message
            };

            migsServiceInstance.updateMIGSRecord(migsId, updateData);

            log.audit(LOG_PREFIX, `Order status retrieved and MIGS record ${migsId} updated successfully`);

        } catch (error) {
            log.error(LOG_PREFIX, `Error retrieving order status: ${error.message}\n${error.stack}`);
        }
    }

    /**
     * Generate tech fee transactions (invoice + payment) directly using tech fee service
     */
    function generateTechFeeTransactions(migsId) {
        try {
            log.audit(LOG_PREFIX, `Generating tech fee transactions for MIGS ${migsId}`);

            // Load MIGS record to get required data
            const migsRecord = record.load({
                type: fieldConstants.RECORD_TYPES.MIGS_INTERFACE,
                id: migsId
            });

            const customerId = migsRecord.getValue({ fieldId: MIGS_FIELDS.CUSTOMER });
            const buildingId = migsRecord.getValue({ fieldId: MIGS_FIELDS.BUILDING });
            const invoiceTypeId = migsRecord.getValue({ fieldId: MIGS_FIELDS.INVOICE_TYPE });
            const techFeeAmount = migsRecord.getValue({ fieldId: MIGS_FIELDS.TECH_FEE_AMOUNT });
            const orderRef = migsRecord.getValue({ fieldId: MIGS_FIELDS.TRANSACTION_NO });
            const merchantId = migsRecord.getValue({ fieldId: MIGS_FIELDS.MERCHANT_ID });
            const cardType = migsRecord.getValue({ fieldId: MIGS_FIELDS.CARD_TYPE });
            const message = migsRecord.getValue({ fieldId: MIGS_FIELDS.MESSAGE });
            const paymentAmountMIGS = migsRecord.getValue({ fieldId: MIGS_FIELDS.BANK_AMOUNT });
            const migsPaymentDetails = migsRecord.getValue({ fieldId: MIGS_FIELDS.PAYMENT_DETAILS });

            // Validate required fields
            if (!customerId) {
                throw new Error('Customer not found on MIGS record');
            }
            if (!buildingId) {
                throw new Error('Building not found on MIGS record');
            }
            if (!invoiceTypeId) {
                throw new Error('Invoice type not found on MIGS record');
            }
            if (!techFeeAmount || parseFloat(techFeeAmount) <= 0) {
                throw new Error('Invalid tech fee amount');
            }

            log.debug(LOG_PREFIX, `MIGS Data - Customer: ${customerId}, Building: ${buildingId}, Invoice Type: ${invoiceTypeId}, Tech Fee: ${techFeeAmount}`);

            // Get tech fee service instance
            const techFeeService = techFeeTransformService.getInstance();

            // Generate tech fee invoice
            log.audit(LOG_PREFIX, `Creating tech fee invoice for ${techFeeAmount}`);
            const invoiceId = techFeeService.generateTechFeeInvoice({
                customerId: customerId,
                amount: techFeeAmount,
                invoiceTypeId: invoiceTypeId,
                buildingId: buildingId,
                migsId: migsId,
                orderRef: orderRef
            });

            log.audit(LOG_PREFIX, `Tech fee invoice created: ${invoiceId}`);

            // Generate tech fee payment
            log.audit(LOG_PREFIX, `Creating tech fee payment for invoice ${invoiceId}`);
            const paymentId = techFeeService.generatePayment({
                customerId: customerId,
                invoiceTypeId: invoiceTypeId,
                invoiceId: invoiceId,
                amount: techFeeAmount,
                buildingId: buildingId,
                merchantId: merchantId,
                message: message,
                orderRef: orderRef,
                cardType: cardType,
                migsDetails: {
                    paymentAmountMIGS: paymentAmountMIGS,
                    migsPaymentDetails: migsPaymentDetails
                },
                migsId: migsId
            });

            log.audit(LOG_PREFIX, `Tech fee payment created: ${paymentId}`);

            // Update MIGS record with tech fee status = Success
            const TECH_FEE_STATUS = gatewayConstants.TECH_FEE_STATUS;
            migsRecord.setValue({ fieldId: MIGS_FIELDS.TECH_FEE_STATUS, value: TECH_FEE_STATUS.SUCCESS });
            migsRecord.setValue({ fieldId: MIGS_FIELDS.TECH_FEE_INVOICE, value: invoiceId });
            migsRecord.setValue({ fieldId: MIGS_FIELDS.TECH_FEE_PAYMENT, value: paymentId });
            migsRecord.save();

            log.audit(LOG_PREFIX, `Tech fee transactions generated successfully - Invoice: ${invoiceId}, Payment: ${paymentId}`);

            return { invoiceId, paymentId };

        } catch (error) {
            log.error(LOG_PREFIX, `Error generating tech fee transactions: ${error.message}\n${error.stack}`);

            // Update MIGS with failure status
            try {
                const TECH_FEE_STATUS = gatewayConstants.TECH_FEE_STATUS;
                record.submitFields({
                    type: fieldConstants.RECORD_TYPES.MIGS_INTERFACE,
                    id: migsId,
                    values: {
                        [MIGS_FIELDS.TECH_FEE_STATUS]: TECH_FEE_STATUS.FAILED,
                        [MIGS_FIELDS.LOGS]: `Tech Fee Generation Failed: ${error.message}`
                    }
                });
            } catch (updateError) {
                log.error(LOG_PREFIX, `Failed to update MIGS with error status: ${updateError.message}`);
            }

            throw error;
        }
    }

    return {
        beforeLoad: beforeLoad,
        afterSubmit: afterSubmit
    };
});
