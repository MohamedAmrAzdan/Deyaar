/**
 * @NApiVersion 2.1
 * @description MIGS Interface Service - Create and manage MIGS payment interface records
 */
define([
    'N/record',
    'N/log',
    'N/search',
    '../constants/az_cms_lib_record_field_constants',
    '../constants/az_cms_lib_payment_gateway_constants',
    '../constants/az_cms_lib_configuration_constants',
    '../utilities/az_cms_lib_formatting_utils',
    '../utilities/az_cms_lib_validation_utils'
], function(
    record,
    log,
    search,
    fieldConstants,
    gatewayConstants,
    configConstants,
    formattingUtils,
    validationUtils
) {

    let globalCache = null;

    function getGlobal() {
        if (!globalCache) {
            globalCache = {
                LOG_PREFIX: gatewayConstants.LOG_PREFIX.MIGS,
                MIGS_FIELDS: fieldConstants.MIGS_FIELDS,
                RECORD_TYPES: fieldConstants.RECORD_TYPES,
                INVOICE_FIELDS: fieldConstants.INVOICE_FIELDS,
                MEMO_TEMPLATES: configConstants.MEMO_TEMPLATES,
                NETWORK_PG_CODES_FIELDS: fieldConstants.NETWORK_PG_CODES_FIELDS
            };
        }
        return globalCache;
    }

    /**
     * MIGS Interface Service Class
     */
    class MIGSInterfaceService {

        /**
         * Create MIGS payment interface record
         * @param {Object} params - MIGS record parameters
         * @param {Array} params.invoices - Array of invoice objects
         * @param {string} params.orderRef - Order reference number
         * @param {string} params.status - Payment status
         * @param {number} params.totalIncludingTechFee - Total amount including tech fee
         * @param {number} params.buildingId - Building internal ID
         * @param {number} params.techFeeAmount - Tech fee amount
         * @param {number} params.totalExcludingTechFee - Total amount excluding tech fee
         * @param {string} params.paymentFrom - Payment source/channel
         * @param {number} [params.customerId] - Customer internal ID (performance optimization)
         * @param {number} [params.invoiceTypeId] - Invoice type (performance optimization)
         * @param {Date} [params.createdAt] - Date/time of MIGS record creation (defaults to current time)
         * @returns {number} Created MIGS interface record internal ID
         */
        createMIGSRecord(params) {
            try {
                log.debug(getGlobal().LOG_PREFIX, 'Creating MIGS payment interface record');

                const {
                    invoices,
                    orderRef,
                    status,
                    totalIncludingTechFee,
                    buildingId,
                    techFeeAmount,
                    totalExcludingTechFee,
                    paymentFrom,
                    customerId,
                    invoiceTypeId,
                    createdAt
                } = params;

                // Validate inputs
                validationUtils.validateInvoices(invoices);
                validationUtils.validateBuildingId(buildingId);

                if (!orderRef) {
                    throw new Error('Order reference is required');
                }

                // Format invoice information
                const invoiceInfo = formattingUtils.formatInvoicesForMIGS(invoices);

                log.debug(getGlobal().LOG_PREFIX, `Creating MIGS record for order ${orderRef}`);
                log.debug(getGlobal().LOG_PREFIX, `Invoices: ${invoiceInfo.invoicesArr.join(', ')}`);
                log.audit(getGlobal().LOG_PREFIX, `Storing ${invoices.length} invoices - Total: ${totalExcludingTechFee} AED`);

                // Create MIGS interface record
                const migsRecord = record.create({
                    type: getGlobal().RECORD_TYPES.MIGS_INTERFACE
                });

                // Set field values
                migsRecord.setValue({ fieldId: getGlobal().MIGS_FIELDS.TECH_FEE_AMOUNT, value: techFeeAmount || 0 });
                migsRecord.setValue({ fieldId: getGlobal().MIGS_FIELDS.TRANSACTION_NO, value: orderRef });
                migsRecord.setValue({ fieldId: getGlobal().MIGS_FIELDS.MESSAGE, value: status || '' });
                migsRecord.setValue({ fieldId: getGlobal().MIGS_FIELDS.COMMENT, value: getGlobal().MEMO_TEMPLATES.NETWORK_PAYMENT_GATEWAY });
                migsRecord.setValue({ fieldId: getGlobal().MIGS_FIELDS.INVOICES, value: invoiceInfo.invoicesArr });
                migsRecord.setValue({ fieldId: getGlobal().MIGS_FIELDS.PAYMENT_DETAILS, value: invoiceInfo.invoiceDetail });
                migsRecord.setValue({ fieldId: getGlobal().MIGS_FIELDS.BUILDING, value: buildingId });
                migsRecord.setValue({ fieldId: getGlobal().MIGS_FIELDS.AMOUNT, value: totalExcludingTechFee || 0 });
                migsRecord.setValue({ fieldId: getGlobal().MIGS_FIELDS.BANK_AMOUNT, value: totalIncludingTechFee || 0 });
                migsRecord.setValue({ fieldId: getGlobal().MIGS_FIELDS.TECH_FEE_BANK_AMOUNT, value: totalIncludingTechFee || 0 });
                migsRecord.setValue({ fieldId: getGlobal().MIGS_FIELDS.TOTAL_AMOUNT, value: totalExcludingTechFee || 0 });

                // Performance optimization: Store customer and invoice type to avoid loading invoice later
                if (customerId) {
                    migsRecord.setValue({ fieldId: getGlobal().MIGS_FIELDS.CUSTOMER, value: customerId });
                    log.debug(getGlobal().LOG_PREFIX, `Stored customer ID: ${customerId}`);
                }

                if (invoiceTypeId) {
                    migsRecord.setValue({ fieldId: getGlobal().MIGS_FIELDS.INVOICE_TYPE, value: invoiceTypeId });
                    log.debug(getGlobal().LOG_PREFIX, `Stored invoice type: ${invoiceTypeId}`);
                }

                if (paymentFrom) {
                    migsRecord.setValue({ fieldId: getGlobal().MIGS_FIELDS.PAYMENT_FROM, value: paymentFrom });
                }
                // Save MIGS record
                // Performance: Disable enableSourcing to skip field sourcing logic
                const migsId = migsRecord.save({
                    enableSourcing: false,
                    ignoreMandatoryFields: true
                });

                log.audit(getGlobal().LOG_PREFIX, `MIGS interface record created: ${migsId}`);
                return migsId;

            } catch (error) {
                log.error(getGlobal().LOG_PREFIX, `Error creating MIGS interface record: ${error.message}`);
                throw error;
            }
        }

        /**
         * Update MIGS interface record
         * @param {number} migsId - MIGS record internal ID
         * @param {Object} updates - Fields to update
         * @param {string} [updates.status] - Payment status
         * @param {number} [updates.techFeeAmount] - Tech fee amount
         * @param {number} [updates.totalAmount] - Total amount
         * @param {number} [updates.bankAmount] - Bank amount
         * @param {number} [updates.techFeeInvoiceId] - Tech fee invoice internal ID
         * @param {number} [updates.techFeePaymentId] - Tech fee payment internal ID
         * @param {string} [updates.techFeeStatus] - Tech fee transaction status (Success/Failed/Not Applied)
         * @param {string} [updates.techFeeError] - Tech fee error message (populated when status = Failed)
         * @param {string} [updates.techFeeInvoiceStatus] - DEPRECATED: Tech fee invoice creation status or error message
         * @param {string} [updates.techFeePaymentStatus] - DEPRECATED: Tech fee payment creation status or error message
         * @param {boolean} [updates.isPurchased] - Set checkbox to true if payment is PURCHASED
         * @param {Object} [updates.cardDetails] - Payment card details
         * @param {string} [updates.cardDetails.cardType] - Card type (DEBIT/CREDIT)
         * @param {string} [updates.cardDetails.cardName] - Card name (VISA/MASTERCARD)
         * @param {string} [updates.cardDetails.cardholderName] - Cardholder name
         * @param {string} [updates.cardDetails.cardPan] - Masked PAN number
         * @param {string} [updates.cardDetails.cardExpiryDate] - Card expiry date
         * @param {string} [updates.cardDetails.merchantId] - Merchant ID
         * @param {number} [updates.pgCodeId] - Network PG Code record internal ID
         * @param {string} [updates.pgCodeDescription] - PG Code description
         * @param {Date} [updates.createdAt] - Date/time of MIGS record update
         * @param {string} [updates.logs] - ResultMessage from order status as log
         * @returns {number} Updated MIGS record internal ID
         */
        updateMIGSRecord(migsId, updates) {
            try {
                log.debug(getGlobal().LOG_PREFIX, `Updating MIGS record ${migsId}`);

                if (!migsId) {
                    throw new Error('MIGS record ID is required');
                }

                const migsRecord = record.load({
                    type: getGlobal().RECORD_TYPES.MIGS_INTERFACE,
                    id: migsId
                });

                // Update status
                if (updates.status !== undefined) {
                    migsRecord.setValue({ fieldId: getGlobal().MIGS_FIELDS.MESSAGE, value: updates.status });
                }

                // Update amounts
                if (updates.techFeeAmount !== undefined) {
                    migsRecord.setValue({ fieldId: getGlobal().MIGS_FIELDS.TECH_FEE_AMOUNT, value: updates.techFeeAmount });
                }

                if (updates.totalAmount !== undefined) {
                    migsRecord.setValue({ fieldId: getGlobal().MIGS_FIELDS.AMOUNT, value: updates.totalAmount });
                }

                if (updates.bankAmount !== undefined) {
                    migsRecord.setValue({ fieldId: getGlobal().MIGS_FIELDS.BANK_AMOUNT, value: updates.bankAmount });
                    migsRecord.setValue({ fieldId: getGlobal().MIGS_FIELDS.TECH_FEE_BANK_AMOUNT, value: updates.bankAmount });
                }

                // Update tech fee invoice ID
                if (updates.techFeeInvoiceId !== undefined) {
                    migsRecord.setValue({ fieldId: getGlobal().MIGS_FIELDS.TECH_FEE_INVOICE, value: updates.techFeeInvoiceId });
                    log.debug(getGlobal().LOG_PREFIX, `Set tech fee invoice ID: ${updates.techFeeInvoiceId}`);
                }

                // Update tech fee payment ID
                if (updates.techFeePaymentId !== undefined) {
                    migsRecord.setValue({ fieldId: getGlobal().MIGS_FIELDS.TECH_FEE_PAYMENT, value: updates.techFeePaymentId });
                    log.debug(getGlobal().LOG_PREFIX, `Set tech fee payment ID: ${updates.techFeePaymentId}`);
                }

                // Update tech fee status (unified status field)
                if (updates.techFeeStatus !== undefined) {
                    migsRecord.setValue({ fieldId: getGlobal().MIGS_FIELDS.TECH_FEE_STATUS, value: updates.techFeeStatus });
                    log.debug(getGlobal().LOG_PREFIX, `Set tech fee status: ${updates.techFeeStatus}`);
                }

                // Update tech fee error message (only relevant when status = Failed)
                if (updates.techFeeError !== undefined) {
                    migsRecord.setValue({ fieldId: getGlobal().MIGS_FIELDS.TECH_FEE_ERROR, value: updates.techFeeError });
                    log.debug(getGlobal().LOG_PREFIX, `Set tech fee error: ${updates.techFeeError}`);
                }

                // DEPRECATED: Old status fields kept for backward compatibility
                // Update tech fee invoice status (for error logging)
                if (updates.techFeeInvoiceStatus !== undefined) {
                    migsRecord.setValue({ fieldId: getGlobal().MIGS_FIELDS.TECH_FEE_INVOICE_STATUS, value: updates.techFeeInvoiceStatus });
                    log.debug(getGlobal().LOG_PREFIX, `Set tech fee invoice status: ${updates.techFeeInvoiceStatus}`);
                }

                // Update tech fee payment status (for error logging)
                if (updates.techFeePaymentStatus !== undefined) {
                    migsRecord.setValue({ fieldId: getGlobal().MIGS_FIELDS.TECH_FEE_PAYMENT_STATUS, value: updates.techFeePaymentStatus });
                    log.debug(getGlobal().LOG_PREFIX, `Set tech fee payment status: ${updates.techFeePaymentStatus}`);
                }

                // Set payment checkbox to true if PURCHASED
                if (updates.isPurchased !== undefined) {
                    migsRecord.setValue({ fieldId: getGlobal().MIGS_FIELDS.PAYMENT_CHECKBOX, value: updates.isPurchased });
                    log.debug(getGlobal().LOG_PREFIX, `Set payment checkbox: ${updates.isPurchased}`);
                }

                // Update payment card details
                if (updates.cardDetails) {
                    const cardDetails = updates.cardDetails;

                    if (cardDetails.cardType) {
                        migsRecord.setValue({ fieldId: getGlobal().MIGS_FIELDS.CARD_TYPE, value: cardDetails.cardType });
                        log.debug(getGlobal().LOG_PREFIX, `Set card type: ${cardDetails.cardType}`);
                    }

                    if (cardDetails.cardName) {
                        migsRecord.setValue({ fieldId: getGlobal().MIGS_FIELDS.CARD_NAME, value: cardDetails.cardName });
                        migsRecord.setValue({ fieldId: getGlobal().MIGS_FIELDS.CARD_ISSUER, value: cardDetails.cardName });
                        log.debug(getGlobal().LOG_PREFIX, `Set card name: ${cardDetails.cardName}`);
                    }

                    if (cardDetails.cardholderName) {
                        migsRecord.setValue({ fieldId: getGlobal().MIGS_FIELDS.CARD_HOLDER_NAME, value: cardDetails.cardholderName });
                        log.debug(getGlobal().LOG_PREFIX, `Set cardholder name: ${cardDetails.cardholderName}`);
                    }

                    if (cardDetails.cardPan) {
                        migsRecord.setValue({ fieldId: getGlobal().MIGS_FIELDS.CARD_PAN, value: cardDetails.cardPan });
                        log.debug(getGlobal().LOG_PREFIX, `Set card PAN: ${cardDetails.cardPan}`);
                    }

                    if (cardDetails.cardExpiryDate) {
                        migsRecord.setValue({ fieldId: getGlobal().MIGS_FIELDS.CARD_EXPIRY_DATE, value: cardDetails.cardExpiryDate });
                        log.debug(getGlobal().LOG_PREFIX, `Set card expiry: ${cardDetails.cardExpiryDate}`);
                    }

                    if (cardDetails.merchantId) {
                        migsRecord.setValue({ fieldId: getGlobal().MIGS_FIELDS.MERCHANT_ID, value: cardDetails.merchantId });
                        log.debug(getGlobal().LOG_PREFIX, `Set merchant ID: ${cardDetails.merchantId}`);
                    }

                    log.audit(getGlobal().LOG_PREFIX, `Card details updated for MIGS record ${migsId}`);
                }

                // Update PG Code reference and description
                if (updates.pgCodeId !== undefined) {
                    migsRecord.setValue({ fieldId: getGlobal().MIGS_FIELDS.PG_CODE, value: updates.pgCodeId });
                    log.debug(getGlobal().LOG_PREFIX, `Set PG code ID: ${updates.pgCodeId}`);
                }

                if (updates.pgCodeDescription !== undefined) {
                    migsRecord.setValue({ fieldId: getGlobal().MIGS_FIELDS.PG_CODE_DESCRIPTION, value: updates.pgCodeDescription });
                    log.debug(getGlobal().LOG_PREFIX, `Set PG code description: ${updates.pgCodeDescription}`);
                }

                // Update audit and logging fields
                // Set created at timestamp if provided OR if field is currently empty (wasn't set during create)
                const existingCreatedAt = formattingUtils.getDateOnlyString( migsRecord.getValue({ fieldId: getGlobal().MIGS_FIELDS.CREATED }));
                if (existingCreatedAt !== undefined) {
                    migsRecord.setValue({fieldId: getGlobal().MIGS_FIELDS.CREATED_AT, value: existingCreatedAt});
                    log.debug(getGlobal().LOG_PREFIX, `Set created at: ${updates.createdAt}`);
                }
                migsRecord.setValue({ fieldId: getGlobal().MIGS_FIELDS.CHECK_NUM, value: '1111' });

                if (updates.logs !== undefined) {
                    migsRecord.setValue({ fieldId: getGlobal().MIGS_FIELDS.LOGS, value: updates.logs });
                    log.debug(getGlobal().LOG_PREFIX, `Set logs: ${updates.logs}`);
                }

                // Save updated record
                // Performance: Disable enableSourcing to skip field sourcing logic
                const updatedId = migsRecord.save({
                    enableSourcing: false,
                    ignoreMandatoryFields: true
                });

                log.audit(getGlobal().LOG_PREFIX, `MIGS interface record updated: ${updatedId}`);
                return updatedId;

            } catch (error) {
                log.error(getGlobal().LOG_PREFIX, `Error updating MIGS interface record: ${error.message}`);
                throw error;
            }
        }

        /**
         * Get MIGS payment details string
         * @param {number} migsId - MIGS record internal ID
         * @returns {string} Payment details string
         */
        getMIGSPaymentDetails(migsId) {
            try {
                log.debug(getGlobal().LOG_PREFIX, `Getting payment details for MIGS record ${migsId}`);

                if (!migsId) {
                    throw new Error('MIGS record ID is required');
                }

                const migsRecord = record.load({
                    type: getGlobal().RECORD_TYPES.MIGS_INTERFACE,
                    id: migsId,
                    isDynamic: false
                });

                const paymentDetails = migsRecord.getValue({ fieldId: getGlobal().MIGS_FIELDS.PAYMENT_DETAILS });

                log.debug(getGlobal().LOG_PREFIX, `Payment details retrieved: ${paymentDetails}`);
                return paymentDetails;

            } catch (error) {
                log.error(getGlobal().LOG_PREFIX, `Error getting MIGS payment details: ${error.message}`);
                throw error;
            }
        }

        /**
         * Get MIGS bank amount
         * @param {number} migsId - MIGS record internal ID
         * @returns {number} Bank amount
         */
        getMIGSBankAmount(migsId) {
            try {
                log.debug(getGlobal().LOG_PREFIX, `Getting bank amount for MIGS record ${migsId}`);

                if (!migsId) {
                    throw new Error('MIGS record ID is required');
                }

                const migsRecord = record.load({
                    type: getGlobal().RECORD_TYPES.MIGS_INTERFACE,
                    id: migsId,
                    isDynamic: false
                });

                const bankAmount = migsRecord.getValue({ fieldId: getGlobal().MIGS_FIELDS.BANK_AMOUNT });

                log.debug(getGlobal().LOG_PREFIX, `Bank amount retrieved: ${bankAmount}`);
                return parseFloat(bankAmount) || 0;

            } catch (error) {
                log.error(getGlobal().LOG_PREFIX, `Error getting MIGS bank amount: ${error.message}`);
                throw error;
            }
        }

        /**
         * Get tech fee amount from MIGS record
         * @param {number} migsId - MIGS record internal ID
         * @returns {number} Tech fee amount
         */
        getMIGSTechFeeAmount(migsId) {
            try {
                log.debug(getGlobal().LOG_PREFIX, `Getting tech fee amount for MIGS record ${migsId}`);

                if (!migsId) {
                    throw new Error('MIGS record ID is required');
                }

                const migsRecord = record.load({
                    type: getGlobal().RECORD_TYPES.MIGS_INTERFACE,
                    id: migsId,
                    isDynamic: false
                });

                const techFeeAmount = migsRecord.getValue({ fieldId: getGlobal().MIGS_FIELDS.TECH_FEE_AMOUNT });

                log.debug(getGlobal().LOG_PREFIX, `Tech fee amount retrieved: ${techFeeAmount}`);
                return parseFloat(techFeeAmount) || 0;

            } catch (error) {
                log.error(getGlobal().LOG_PREFIX, `Error getting MIGS tech fee amount: ${error.message}`);
                throw error;
            }
        }

        /**
         * Get all amounts from MIGS record
         * @param {number} migsId - MIGS record internal ID
         * @returns {Object} Amounts from MIGS record
         */
        getMIGSAmounts(migsId) {
            try {
                log.debug(getGlobal().LOG_PREFIX, `Getting amounts for MIGS record ${migsId}`);

                if (!migsId) {
                    throw new Error('MIGS record ID is required');
                }

                const migsRecord = record.load({
                    type: getGlobal().RECORD_TYPES.MIGS_INTERFACE,
                    id: migsId,
                    isDynamic: false
                });

                const amounts = {
                    base: parseFloat(migsRecord.getValue({ fieldId: getGlobal().MIGS_FIELDS.AMOUNT })) || 0,
                    techFee: parseFloat(migsRecord.getValue({ fieldId: getGlobal().MIGS_FIELDS.TECH_FEE_AMOUNT })) || 0,
                    total: parseFloat(migsRecord.getValue({ fieldId: getGlobal().MIGS_FIELDS.BANK_AMOUNT })) || 0
                };

                log.debug(getGlobal().LOG_PREFIX, `Amounts retrieved: Base=${amounts.base}, TechFee=${amounts.techFee}, Total=${amounts.total}`);
                return amounts;

            } catch (error) {
                log.error(getGlobal().LOG_PREFIX, `Error getting MIGS amounts: ${error.message}`);
                throw error;
            }
        }

        /**
         * Get tech fee invoice and payment IDs from MIGS record
         * @param {number} migsId - MIGS record internal ID
         * @returns {Object} Object with techFeeInvoiceId and techFeePaymentId (null if not set)
         */
        getTechFeeRecords(migsId) {
            try {
                log.debug(getGlobal().LOG_PREFIX, `Getting tech fee records for MIGS ${migsId}`);

                if (!migsId) {
                    throw new Error('MIGS record ID is required');
                }

                const migsRecord = record.load({
                    type: getGlobal().RECORD_TYPES.MIGS_INTERFACE,
                    id: migsId,
                    isDynamic: false
                });

                const techFeeInvoiceId = migsRecord.getValue({ fieldId: getGlobal().MIGS_FIELDS.TECH_FEE_INVOICE });
                const techFeePaymentId = migsRecord.getValue({ fieldId: getGlobal().MIGS_FIELDS.TECH_FEE_PAYMENT });

                log.debug(getGlobal().LOG_PREFIX, `Tech fee invoice: ${techFeeInvoiceId}, Payment: ${techFeePaymentId}`);

                return {
                    techFeeInvoiceId: techFeeInvoiceId ? parseInt(techFeeInvoiceId) : null,
                    techFeePaymentId: techFeePaymentId ? parseInt(techFeePaymentId) : null
                };

            } catch (error) {
                log.error(getGlobal().LOG_PREFIX, `Error getting tech fee records: ${error.message}`);
                throw error;
            }
        }

        /**
         * Search for Network PG Code by result code
         * @param {string} resultCode - Result code from payment gateway (e.g., '00', '01')
         * @returns {Object|null} Object with pgCodeId and description, or null if not found
         */
        searchNetworkPGCode(resultCode) {
            try {
                log.debug(getGlobal().LOG_PREFIX, `Searching Network PG Code for result code: ${resultCode}`);

                if (!resultCode) {
                    log.debug(getGlobal().LOG_PREFIX, 'No result code provided, skipping PG code lookup');
                    return null;
                }

                // Create search for Network PG Code record
                const pgCodeSearch = search.create({
                    type: getGlobal().RECORD_TYPES.NETWORK_PG_CODES,
                    filters: [
                        [getGlobal().NETWORK_PG_CODES_FIELDS.CODE, 'is', resultCode]
                    ],
                    columns: [
                        getGlobal().NETWORK_PG_CODES_FIELDS.DESCRIPTION
                    ]
                });

                // Run search and get first result
                const searchResults = pgCodeSearch.run().getRange({ start: 0, end: 1 });

                if (!searchResults || searchResults.length === 0) {
                    log.debug(getGlobal().LOG_PREFIX, `No Network PG Code found for result code: ${resultCode}`);
                    return null;
                }

                const pgCodeResult = searchResults[0];
                const pgCodeId = pgCodeResult.id;
                const description = pgCodeResult.getValue(getGlobal().NETWORK_PG_CODES_FIELDS.DESCRIPTION);

                log.audit(getGlobal().LOG_PREFIX, `Found Network PG Code ${pgCodeId}: ${description}`);

                return {
                    pgCodeId: parseInt(pgCodeId),
                    description: description || ''
                };

            } catch (error) {
                log.error(getGlobal().LOG_PREFIX, `Error searching Network PG Code: ${error.message}`);
                // Don't throw error - return null to allow payment processing to continue
                return null;
            }
        }

        /**
         * Search for MIGS record by orderRef and extract all required data
         * @param {string} orderRef - Order reference number
         * @returns {Object|null} MIGS data or null if not found
         */
         getMIGSDataByOrderRef(orderRef) {
            try {
                log.debug('PAYMENT_REDIRECT', `Searching for MIGS record with orderRef: ${orderRef}`);

                // Create search for MIGS record - Performance optimized with all needed columns
                const migsSearch = search.create({
                    type: getGlobal().RECORD_TYPES.MIGS_INTERFACE,
                    filters: [
                        [getGlobal().MIGS_FIELDS.TRANSACTION_NO, 'is', orderRef]
                    ],
                    columns: [
                        getGlobal().MIGS_FIELDS.BUILDING,
                        getGlobal().MIGS_FIELDS.INVOICES,
                        getGlobal().MIGS_FIELDS.TECH_FEE_AMOUNT,
                        getGlobal().MIGS_FIELDS.PAYMENT_DETAILS,
                        getGlobal().MIGS_FIELDS.AMOUNT,
                        getGlobal().MIGS_FIELDS.BANK_AMOUNT,
                        getGlobal().MIGS_FIELDS.CUSTOMER,        // Performance: Get customer directly from MIGS
                        getGlobal().MIGS_FIELDS.INVOICE_TYPE     // Performance: Get invoice type directly from MIGS
                    ]
                });

                // Run search and get first result
                const searchResults = migsSearch.run().getRange({ start: 0, end: 1 });

                if (!searchResults || searchResults.length === 0) {
                    log.error('PAYMENT_REDIRECT', `No MIGS record found for orderRef: ${orderRef}`);
                    return null;
                }

                const migsResult = searchResults[0];
                const migsId = migsResult.id;

                log.debug('PAYMENT_REDIRECT', `MIGS record found: ${migsId}`);

                // Extract data from MIGS record
                const buildingId = migsResult.getValue(getGlobal().MIGS_FIELDS.BUILDING);
                const invoiceIds = migsResult.getValue(getGlobal().MIGS_FIELDS.INVOICES);
                const techFeeAmount = parseFloat(migsResult.getValue(getGlobal().MIGS_FIELDS.TECH_FEE_AMOUNT)) || 0;
                const paymentDetails = migsResult.getValue(getGlobal().MIGS_FIELDS.PAYMENT_DETAILS);
                const baseAmount = parseFloat(migsResult.getValue(getGlobal().MIGS_FIELDS.AMOUNT)) || 0;
                const totalAmount = parseFloat(migsResult.getValue(getGlobal().MIGS_FIELDS.BANK_AMOUNT)) || 0;
                const customerId = migsResult.getValue(getGlobal().MIGS_FIELDS.CUSTOMER);
                const invoiceTypeId = migsResult.getValue(getGlobal().MIGS_FIELDS.INVOICE_TYPE);

                log.debug('PAYMENT_REDIRECT', `Building ID: ${buildingId}`);
                log.debug('PAYMENT_REDIRECT', `Invoice IDs: ${invoiceIds}`);
                log.debug('PAYMENT_REDIRECT', `Tech Fee: ${techFeeAmount}`);
                log.debug('PAYMENT_REDIRECT', `Payment Details: ${paymentDetails}`);
                log.debug('PAYMENT_REDIRECT', `Customer ID: ${customerId}, Invoice Type: ${invoiceTypeId}`);

                // Parse invoice IDs (multi-select field returns array)
                const invoiceIdArray = Array.isArray(invoiceIds) ? invoiceIds : (invoiceIds ? [invoiceIds] : []);

                if (invoiceIdArray.length === 0) {
                    log.error('PAYMENT_REDIRECT', 'No invoices found in MIGS record');
                    return null;
                }

                // Parse payment details to get invoice amounts
                // Format: "invoiceId-amountHinvoiceId-amountH"
                const invoiceAmountMap = formattingUtils.parsePaymentDetails(paymentDetails);

                // Build invoices array with id and amount
                const invoices = invoiceIdArray.map(function(invoiceId) {
                    return {
                        id: parseInt(invoiceId),
                        amount: invoiceAmountMap[invoiceId] || 0
                    };
                });

                // Calculate total for verification
                const totalFromInvoices = invoices.reduce(function(sum, inv) { return sum + inv.amount; }, 0);
                log.debug('PAYMENT_REDIRECT', `Parsed invoices: ${JSON.stringify(invoices)}`);
                log.audit('PAYMENT_REDIRECT', `Retrieved ${invoices.length} invoices from MIGS - Total: ${totalFromInvoices.toFixed(2)} AED`);

                // Performance Optimization: Customer and invoice type are now stored in MIGS record
                // Fallback: If not found in MIGS (old records), load from first invoice
                let finalCustomerId = customerId;
                let finalInvoiceType = invoiceTypeId;

                if (!finalCustomerId || !finalInvoiceType) {
                    log.debug('PAYMENT_REDIRECT', 'Customer or invoice type not found in MIGS, loading from first invoice (fallback)');
                    const firstInvoiceId = invoices[0].id;

                    const invoiceRecord = record.load({
                        type: record.Type.INVOICE,
                        id: firstInvoiceId,
                        isDynamic: false
                    });

                    if (!finalCustomerId) {
                        finalCustomerId = invoiceRecord.getValue({ fieldId: getGlobal().INVOICE_FIELDS.ENTITY });
                        log.debug('PAYMENT_REDIRECT', `Customer ID from invoice: ${finalCustomerId}`);
                    }

                    if (!finalInvoiceType) {
                        finalInvoiceType = invoiceRecord.getValue({ fieldId: getGlobal().INVOICE_FIELDS.ACTIVITY_TYPE });
                        log.debug('PAYMENT_REDIRECT', `Invoice type from invoice: ${finalInvoiceType}`);
                    }
                }

                // Determine gateway type based on tech fee
                const gatewayType = techFeeAmount > 0 ? gatewayConstants.GATEWAY_TYPES.TECH_FEE_SPLIT : gatewayConstants.GATEWAY_TYPES.NORMAL;

                log.audit('PAYMENT_REDIRECT', `Gateway type determined: ${gatewayType}`);
                log.audit('PAYMENT_REDIRECT', `Performance: ${customerId ? 'Used cached customer/invoice type from MIGS' : 'Fallback to invoice load'}`);

                return {
                    migsId: parseInt(migsId),
                    orderRef: orderRef,           // Include orderRef for status checking
                    buildingId: parseInt(buildingId),
                    invoices: invoices,
                    customerId: parseInt(finalCustomerId),
                    invoiceTypeId: parseInt(finalInvoiceType),
                    gatewayType: gatewayType,
                    techFeeAmount: techFeeAmount,
                    baseAmount: baseAmount,      // Performance: Include amounts to avoid reloading MIGS
                    totalAmount: totalAmount      // Performance: Include amounts to avoid reloading MIGS
                };

            } catch (error) {
                log.error('PAYMENT_REDIRECT', `Error searching for MIGS record: ${error.message}`);
                log.error('PAYMENT_REDIRECT', `Stack: ${error.stack}`);
                return null;
            }
        }
    }

    /**
     * Create and return singleton instance
     */
    let instance;

    function getInstance() {
        if (!instance) {
            instance = new MIGSInterfaceService();
        }
        return instance;
    }

    return {
        getInstance: getInstance
    };
});