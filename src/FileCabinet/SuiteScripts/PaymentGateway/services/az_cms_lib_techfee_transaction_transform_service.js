/**
 * @NApiVersion 2.1
 */
define([
    'N/record',
    'N/search',
    'N/log',
    '../constants/az_cms_lib_record_field_constants',
    '../constants/az_cms_lib_payment_gateway_constants',
    '../constants/az_cms_lib_configuration_constants',
    '../config/az_cms_lib_activity_type_config',
    '../utilities/az_cms_lib_validation_utils',
    '../utilities/az_cms_lib_formatting_utils',
    './az_cms_lib_configuration_service'
], function(
    record,
    search,
    log,
    fieldConstants,
    gatewayConstants,
    configConstants,
    activityConfig,
    validationUtils,
    formatUtils,
    configurationService
) {

    const LOG_PREFIX = '[TECHFEE TRANSACTION TRANSFORM]';
    const INVOICE_FIELDS = fieldConstants.INVOICE_FIELDS;
    const INVOICE_LINE_FIELDS = fieldConstants.INVOICE_LINE_FIELDS;
    const PAYMENT_FIELDS = fieldConstants.PAYMENT_FIELDS;
    const SUBLISTS = fieldConstants.SUBLISTS;
    const DEFAULTS = gatewayConstants.DEFAULTS;
    const APPROVAL_STATUS = gatewayConstants.APPROVAL_STATUS;
    const PAYMENT_METHODS = gatewayConstants.PAYMENT_METHODS;

    class TechFeeTransactionTransformService {

        constructor() {
            this.configService = configurationService.getInstance();
            this.arAccountCache = {};  // Performance: Cache AR account lookups
        }
        getARAccount(activityTypeId) {
            try {
                // Performance: Check cache first
                if (this.arAccountCache[activityTypeId]) {
                    log.debug(LOG_PREFIX, `AR Account from cache for activity type ${activityTypeId}: ${this.arAccountCache[activityTypeId]}`);
                    return this.arAccountCache[activityTypeId];
                }

                log.debug(LOG_PREFIX, `Getting AR account for activity type ${activityTypeId}`);

                const invoiceTypeSearch = search.create({
                    type: fieldConstants.RECORD_TYPES.INVOICE_TYPE,
                    filters: [['internalid', 'is', activityTypeId]],
                    columns: [fieldConstants.INVOICE_TYPE_FIELDS.AR_ACCOUNT]
                });

                const searchResult = invoiceTypeSearch.run().getRange({ start: 0, end: 1 });
                log.debug(LOG_PREFIX, `Search result: ${JSON.stringify(searchResult)}`);
                if (!searchResult || searchResult.length === 0) {
                    throw new Error(`AR Account not found for activity type ${activityTypeId}`);
                }

                const arAccount = searchResult[0].getValue(fieldConstants.INVOICE_TYPE_FIELDS.AR_ACCOUNT);

                // Performance: Cache the result
                this.arAccountCache[activityTypeId] = arAccount;
                log.debug(LOG_PREFIX, `AR Account cached: ${arAccount}`);
                return arAccount;

            } catch (error) {
                log.error(LOG_PREFIX, `Error getting AR account: ${error.message}`);
                throw error;
            }
        }
        /**
         * Search for existing tech fee invoice by MIGS ID reference field
         * This prevents duplicate invoice creation by checking custbody_az_cms_migsid
         * @param {number} migsId - MIGS record internal ID
         * @param {number} invoiceTypeId - Invoice type (activity type) ID to filter by
         * @returns {number|null} Invoice ID if found, null otherwise
         */
        findTechFeeInvoiceByMigsId(migsId, invoiceTypeId) {
            try {
                if (!migsId) {
                    log.debug(LOG_PREFIX, 'No MIGS ID provided - skipping invoice search');
                    return null;
                }

                log.debug(LOG_PREFIX, `Searching for tech fee invoice with MIGS ID reference: ${migsId} and invoice type: ${invoiceTypeId}`);

                const filters = [
                    ['custbody_az_cms_migsid', 'is', migsId]
                ];

                // Add activity filter based on invoice type if provided
                if (invoiceTypeId) {
                    const activityConf = activityConfig.getActivityConfig(invoiceTypeId);
                    const activityId = activityConf.activity;

                    filters.push('AND');
                    filters.push([fieldConstants.INVOICE_FIELDS.INVOICE_TYPE, 'is', activityId]);

                    log.debug(LOG_PREFIX, `Filtering by activity ID ${activityId} for invoice type ${invoiceTypeId}`);
                }

                const invoiceSearch = search.create({
                    type: search.Type.INVOICE,
                    filters: filters,
                    columns: [
                        'internalid',
                        'tranid',
                        'trandate',
                        'amount',
                        'status',
                        'memo'
                    ]
                });

                const results = invoiceSearch.run().getRange({ start: 0, end: 1 });

                if (results && results.length > 0) {
                    const invoiceId = results[0].id;
                    log.audit(LOG_PREFIX, `Found existing tech fee invoice with MIGS ID ${migsId} and invoice type ${invoiceTypeId}: Invoice ${invoiceId}`);
                    return parseInt(invoiceId);
                }

                log.debug(LOG_PREFIX, `No tech fee invoice found for MIGS ID ${migsId} and invoice type ${invoiceTypeId}`);
                return null;

            } catch (error) {
                log.error(LOG_PREFIX, `Error searching for tech fee invoice by MIGS ID: ${error.message}`);
                return null;
            }
        }
        /**
         * Search for existing tech fee payment by MIGS ID reference field
         * This prevents duplicate payment creation by checking custbody_az_cms_migsid
         * @param {number} migsId - MIGS record internal ID
         * @param {number} invoiceId - Invoice ID to ensure payment is applied to correct invoice
         * @returns {number|null} Payment ID if found, null otherwise
         */
        findTechFeePaymentByMigsId(migsId, invoiceId) {
            try {
                if (!migsId) {
                    log.debug(LOG_PREFIX, 'No MIGS ID provided - skipping payment search');
                    return null;
                }

                log.debug(LOG_PREFIX, `Searching for tech fee payment with MIGS ID reference: ${migsId} and invoice ID: ${invoiceId}`);

                const filters = [
                    ['custbody_az_cms_migsid', 'is', migsId]
                ];

                // Add invoice filter to ensure payment is applied to the correct invoice
                if (invoiceId) {
                    filters.push('AND');
                    filters.push(['appliedtotransaction', 'anyof', invoiceId]);

                    log.debug(LOG_PREFIX, `Filtering payment by applied invoice ID ${invoiceId}`);
                }

                const paymentSearch = search.create({
                    type: search.Type.CUSTOMER_PAYMENT,
                    filters: filters,
                    columns: [
                        'internalid',
                        'tranid',
                        'trandate',
                        'amount',
                        'memo'
                    ]
                });

                const results = paymentSearch.run().getRange({ start: 0, end: 1 });

                if (results && results.length > 0) {
                    const paymentId = results[0].id;
                    log.audit(LOG_PREFIX, `Found existing tech fee payment with MIGS ID ${migsId} applied to invoice ${invoiceId}: Payment ${paymentId}`);
                    return parseInt(paymentId);
                }

                log.debug(LOG_PREFIX, `No tech fee payment found for MIGS ID ${migsId} and invoice ${invoiceId}`);
                return null;

            } catch (error) {
                log.error(LOG_PREFIX, `Error searching for tech fee payment by MIGS ID: ${error.message}`);
                return null;
            }
        }
        generateTechFeeInvoice(params) {
            try {
                log.debug(LOG_PREFIX, 'Generating tech fee invoice');

                const { customerId, amount, invoiceTypeId, buildingId, migsId, orderRef } = params;

                validationUtils.validateInvoiceType(invoiceTypeId);
                validationUtils.validateAmount(amount, 'Invoice amount');
                validationUtils.validateBuildingId(buildingId);

                if (!customerId) {
                    throw new Error(gatewayConstants.ERROR_MESSAGES.MISSING_CUSTOMER_ID);
                }

                // FIRST: Check if invoice with this MIGS ID already exists
                const existingInvoiceId = this.findTechFeeInvoiceByMigsId(migsId, invoiceTypeId);

                if (existingInvoiceId) {
                    log.audit(LOG_PREFIX, `Tech fee invoice already exists for MIGS ${migsId} with invoice type ${invoiceTypeId}: Invoice ${existingInvoiceId} - reusing`);
                    return existingInvoiceId;
                }

                const activityConf = activityConfig.getActivityConfig(invoiceTypeId);
                const bankAccounts = this.configService.getBankAccounts(buildingId, invoiceTypeId);

                log.debug(LOG_PREFIX, `Creating invoice for customer ${customerId}, amount ${amount}`);

                const invoiceRecord = record.create({
                    type: record.Type.INVOICE
                });

                invoiceRecord.setValue({ fieldId: INVOICE_FIELDS.CUSTOM_FORM, value: activityConf.form });
                invoiceRecord.setValue({ fieldId: INVOICE_FIELDS.MEMO, value: configConstants.MEMO_TEMPLATES.TECH_FEE_INVOICE });
                invoiceRecord.setValue({ fieldId: INVOICE_FIELDS.ENTITY, value: customerId });
                invoiceRecord.setValue({ fieldId: INVOICE_FIELDS.CLASS, value: activityConf.class });
                invoiceRecord.setValue({ fieldId: INVOICE_FIELDS.SUBSIDIARY, value: activityConf.subsidiary });
                invoiceRecord.setValue({ fieldId: INVOICE_FIELDS.ACCOUNT, value: this.getARAccount(activityConf.activity) });
                invoiceRecord.setValue({ fieldId: INVOICE_FIELDS.APPROVAL_STATUS, value: APPROVAL_STATUS.APPROVED });
                invoiceRecord.setValue({ fieldId: INVOICE_FIELDS.BUILDING, value: buildingId });
                invoiceRecord.setValue({ fieldId: INVOICE_FIELDS.BANK, value: bankAccounts.selectedBank });
                invoiceRecord.setValue({ fieldId: INVOICE_FIELDS.INVOICE_TYPE, value: activityConf.activity });
                invoiceRecord.setValue({ fieldId: INVOICE_FIELDS.ACTIVITY_TYPE, value: invoiceTypeId });

                // Set MIGS reference if provided
                if (migsId) {
                    invoiceRecord.setValue({ fieldId: INVOICE_FIELDS.MIGS_ID, value: migsId });
                    log.debug(LOG_PREFIX, `Set MIGS reference ${migsId} on tech fee invoice`);
                }

                invoiceRecord.insertLine({ sublistId: SUBLISTS.ITEM, line: 0 });
                invoiceRecord.setSublistValue({
                    sublistId: SUBLISTS.ITEM,
                    fieldId: INVOICE_LINE_FIELDS.ITEM,
                    value: bankAccounts.glItemTechFee,
                    line: 0
                });
                invoiceRecord.setSublistValue({
                    sublistId: SUBLISTS.ITEM,
                    fieldId: INVOICE_LINE_FIELDS.QUANTITY,
                    value: DEFAULTS.QUANTITY,
                    line: 0
                });
                invoiceRecord.setSublistValue({
                    sublistId: SUBLISTS.ITEM,
                    fieldId: INVOICE_LINE_FIELDS.GROSS_AMOUNT,
                    value: amount,
                    line: 0
                });

                const invoiceId = invoiceRecord.save({
                    ignoreMandatoryFields: true
                });

                log.audit(LOG_PREFIX, `Tech fee invoice created: ${invoiceId}`);
                return invoiceId;

            } catch (error) {
                log.error(LOG_PREFIX, `Error generating tech fee invoice: ${error.message}`);
                throw error;
            }
        }
        generatePayment(params) {
            try {
                log.debug(LOG_PREFIX, 'Generating customer payment using transform');

                const {
                    customerId,
                    invoiceTypeId,
                    invoiceId,
                    amount,
                    buildingId,
                    merchantId,
                    message,
                    orderRef,
                    cardType,
                    migsDetails,
                    migsId
                } = params;

                validationUtils.validateInvoiceType(invoiceTypeId);
                validationUtils.validateAmount(amount, 'Payment amount');
                validationUtils.validateBuildingId(buildingId);

                // FIRST: Check if payment with this MIGS ID already exists
                const existingPaymentId = this.findTechFeePaymentByMigsId(migsId, invoiceId);

                if (existingPaymentId) {
                    log.audit(LOG_PREFIX, `Tech fee payment already exists for MIGS ${migsId} applied to invoice ${invoiceId}: Payment ${existingPaymentId} - reusing`);
                    return existingPaymentId;
                }

                if (!customerId) {
                    throw new Error(gatewayConstants.ERROR_MESSAGES.MISSING_CUSTOMER_ID);
                }

                if (!invoiceId) {
                    throw new Error('Invoice ID is required');
                }

                const activityConf = activityConfig.getActivityConfig(invoiceTypeId);
                const bankAccounts = this.configService.getBankAccounts(buildingId, invoiceTypeId);

                log.debug(LOG_PREFIX, `Creating payment for customer ${customerId}, invoice ${invoiceId}, amount ${amount}`);

                // Performance: Use isDynamic: false for faster record transform
                const paymentRecord = record.transform({
                    fromType: record.Type.INVOICE,
                    fromId: invoiceId,
                    toType: record.Type.CUSTOMER_PAYMENT,
                    isDynamic: false  // Performance: false is faster than true
                });

                paymentRecord.setValue({ fieldId: PAYMENT_FIELDS.ACTIVITY_TYPE, value: invoiceTypeId });
                paymentRecord.setValue({ fieldId: PAYMENT_FIELDS.BUILDING, value: buildingId });
                paymentRecord.setValue({ fieldId: PAYMENT_FIELDS.BANK_ACCOUNT, value: bankAccounts.selectedBank });
                paymentRecord.setValue({ fieldId: PAYMENT_FIELDS.MATURITY_DATE, value: formatUtils.getNetSuitePaymentDate() });
                paymentRecord.setValue({ fieldId: PAYMENT_FIELDS.TRANSACTION_DATE, value: formatUtils.getNetSuitePaymentDate() });
                paymentRecord.setValue({ fieldId: PAYMENT_FIELDS.MEMO, value: 'Tech Fee' });
                paymentRecord.setValue({ fieldId: PAYMENT_FIELDS.TRANSACTION_NO, value: orderRef });
                paymentRecord.setValue({ fieldId: PAYMENT_FIELDS.PAYMENT_METHOD, value: PAYMENT_METHODS.CREDIT_CARD });
                paymentRecord.setValue({ fieldId: PAYMENT_FIELDS.MESSAGE, value: message });
                paymentRecord.setValue({ fieldId: PAYMENT_FIELDS.CARD_TYPE, value: cardType });
                paymentRecord.setValue({ fieldId: PAYMENT_FIELDS.MERCHANT_ID, value: merchantId });
                paymentRecord.setValue({ fieldId: PAYMENT_FIELDS.CHECK_NUM, value: DEFAULTS.CHECK_NUMBER });

                if (migsDetails) {
                    paymentRecord.setValue({ fieldId: PAYMENT_FIELDS.MIGS_AMOUNT, value: migsDetails.paymentAmountMIGS });
                    paymentRecord.setValue({ fieldId: PAYMENT_FIELDS.MIGS_DETAIL, value: migsDetails.migsPaymentDetails });
                }

                // Set MIGS reference if provided
                if (migsId) {
                    paymentRecord.setValue({ fieldId: PAYMENT_FIELDS.MIGS_ID, value: migsId });
                    log.debug(LOG_PREFIX, `Set MIGS reference ${migsId} on tech fee payment`);
                }

                // Performance: Disable enableSourcing to skip field sourcing logic
                const paymentId = paymentRecord.save({
                    ignoreMandatoryFields: true,
                    enableSourcing: false  // Performance: false is faster than true
                });

                log.audit(LOG_PREFIX, `Customer payment created via transform: ${paymentId}`);
                return paymentId;

            } catch (error) {
                log.error(LOG_PREFIX, `Error generating payment record via transform: ${error.message}`);
                throw error;
            }
        }
    }

    let instance;

    function getInstance() {
        if (!instance) {
            instance = new TechFeeTransactionTransformService();
        }
        return instance;
    }

    return {
        getInstance: getInstance
    };
});