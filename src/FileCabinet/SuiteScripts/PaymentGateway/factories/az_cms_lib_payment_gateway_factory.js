/**
 * @NApiVersion 2.1
 */
define([
    'N/log',
    '../constants/az_cms_lib_payment_gateway_constants',
    '../services/az_cms_lib_order_creation_service',
    '../services/az_cms_lib_payment_status_service',
    '../services/az_cms_lib_techfee_transaction_transform_service',
    '../services/az_cms_lib_migs_interface_service',
    '../services/az_cms_lib_configuration_service',
    '../utilities/az_cms_lib_calculation_utils'
], function(
    log,
    gatewayConstants,
    orderService,
    statusService,
    techfeeTransactionService,
    migsService,
    configurationService,
    calculationUtils
) {

    const LOG_PREFIX = gatewayConstants.LOG_PREFIX.FACTORY;
    const GATEWAY_TYPES = gatewayConstants.GATEWAY_TYPES;
    const TECH_FEE_STATUS = gatewayConstants.TECH_FEE_STATUS;

    class BasePaymentGateway {
        constructor() {
            this.orderService = orderService.getInstance();
            this.statusService = statusService.getInstance();
            this.techfeeTransactionService = techfeeTransactionService.getInstance();
            this.migsService = migsService.getInstance();
            this.configService = configurationService.getInstance();
        }

        createOrder(params) {
            throw new Error('createOrder must be implemented by subclass');
        }

        getOrderStatus(params) {
            return this.statusService.getOrderStatus(params);
        }
    }

    class TechFeeSplitGateway extends BasePaymentGateway {

        createOrder(params) {
            try {
                log.debug(LOG_PREFIX, 'Creating tech fee split order');

                const { invoices, buildingId, invoiceTypeId, customer } = params;

                // Calculate amounts first (needed for MIGS record)
                const baseAmount = calculationUtils.calculateTotalAmount(invoices);
                const techFeePercentage = this.configService.getTechFeePercentage(buildingId, invoiceTypeId);
                const { totalAmountIncludingTechFee, techFeeAmount } = calculationUtils.calculateTotalWithTechFee(
                    baseAmount,
                    techFeePercentage
                );

                log.debug(LOG_PREFIX, `Calculated amounts - Base: ${baseAmount}, Tech Fee: ${techFeeAmount}, Total: ${totalAmountIncludingTechFee}`);

                // Step 1: Create order FIRST to get orderRef
                const orderParams = {
                    ...params,
                    gatewayType: GATEWAY_TYPES.TECH_FEE_SPLIT
                };

                const result = this.orderService.createTechFeeSplitOrder(orderParams);

                // Step 2: If order creation was successful, create MIGS record with orderRef
                if (result.success) {
                    const orderRef = result.response.orderRef;
                    const State = result.response.State ;
                    log.debug(LOG_PREFIX, `Order created successfully with orderRef: ${orderRef}, And State: ${State}, creating MIGS record`);

                    // Create MIGS record with orderRef
                    // Performance: Pass customer ID and invoice type to avoid loading invoice later
                    const migsId = this.migsService.createMIGSRecord({
                        invoices: invoices,
                        orderRef: orderRef,
                        status:State,
                        totalIncludingTechFee: totalAmountIncludingTechFee,
                        buildingId: buildingId,
                        techFeeAmount: techFeeAmount,
                        totalExcludingTechFee: baseAmount,
                        paymentFrom: params.paymentFrom || 'portal',
                        customerId: params.customerId,      // Performance: Store to avoid invoice load
                        invoiceTypeId: invoiceTypeId           // Performance: Store to avoid invoice load
                    });

                    log.audit(LOG_PREFIX, `MIGS record created with orderRef ${orderRef}: ${migsId}`);

                    // Add MIGS ID to result
                    result.migsId = migsId;
                }

                return result;

            } catch (error) {
                log.error(LOG_PREFIX, `Error creating tech fee split order: ${error.message}`);
                throw error;
            }
        }

        /**
         * Process successful tech fee split payment
         * @param {Object} params - Processing parameters
         * @param {Array} params.invoices - Original invoices
         * @param {Object} params.paymentDetails - Payment details from gateway
         * @param {number} params.customerId - Customer internal ID
         * @param {number} params.buildingId - Building internal ID
         * @param {number} params.invoiceTypeId - Invoice type
         * @param {string} params.paymentFrom - Payment source/channel
         * @param {number} [params.migsId] - Existing MIGS record ID (if created during order)
         * @param {number} [params.baseAmount] - Base amount (performance: pass to avoid MIGS load)
         * @param {number} [params.techFeeAmount] - Tech fee amount (performance: pass to avoid MIGS load)
         * @param {number} [params.totalAmount] - Total amount (performance: pass to avoid MIGS load)
         * @returns {Object} Processing result with invoice and payment IDs
         */
        processSuccessfulPayment(params) {
            try {
                log.debug(LOG_PREFIX, 'Processing successful tech fee split payment');

                const {
                    invoices,
                    paymentDetails,
                    customerId,
                    buildingId,
                    invoiceTypeId,
                    paymentFrom,
                    migsId,
                    baseAmount: passedBaseAmount,
                    techFeeAmount: passedTechFeeAmount,
                    totalAmount: passedTotalAmount
                } = params;

                // Verify invoices from MIGS match what we're processing
                log.audit(LOG_PREFIX, `Processing payment for ${invoices.length} invoices: ${invoices.map(inv => `#${inv.id} (${inv.amount} AED)`).join(', ')}`);

                // Get amounts - use passed amounts if available (performance), otherwise load from MIGS
                let baseAmount, techFeeAmount, totalAmountIncludingTechFee;

                if (passedBaseAmount !== undefined && passedTechFeeAmount !== undefined && passedTotalAmount !== undefined) {
                    // Performance: Use passed amounts to avoid MIGS record load
                    baseAmount = passedBaseAmount;
                    techFeeAmount = passedTechFeeAmount;
                    totalAmountIncludingTechFee = passedTotalAmount;
                    log.audit(LOG_PREFIX, `Using cached amounts: Base=${baseAmount}, TechFee=${techFeeAmount}, Total=${totalAmountIncludingTechFee}`);
                } else if (migsId) {
                    // Fallback: Read amounts from MIGS record
                    const migsAmounts = this.migsService.getMIGSAmounts(migsId);
                    baseAmount = migsAmounts.base;
                    techFeeAmount = migsAmounts.techFee;
                    totalAmountIncludingTechFee = migsAmounts.total;
                    log.audit(LOG_PREFIX, `Using amounts from MIGS record ${migsId}: Base=${baseAmount}, TechFee=${techFeeAmount}, Total=${totalAmountIncludingTechFee}`);
                }
                    // } else {
                //     // Fallback: Calculate amounts if MIGS ID not provided (shouldn't happen in normal flow)
                //     log.debug(LOG_PREFIX, 'No MIGS ID provided, calculating amounts from invoices');
                //     baseAmount = calculationUtils.calculateTotalAmount(invoices);
                //     const techFeePercentage = this.configService.getTechFeePercentage(buildingId, invoiceTypeId);
                //     const calculated = calculationUtils.calculateTotalWithTechFee(baseAmount, techFeePercentage);
                //     techFeeAmount = calculated.techFeeAmount;
                //     totalAmountIncludingTechFee = calculated.totalAmountIncludingTechFee;
                //     log.debug(LOG_PREFIX, `Calculated amounts: Base=${baseAmount}, TechFee=${techFeeAmount}, Total=${totalAmountIncludingTechFee}`);
                // }

                // First update: Set payment status, amounts, and card details
                let finalMigsId;
                if (migsId) {
                    log.debug(LOG_PREFIX, `Updating existing MIGS record: ${migsId}`);

                    // Extract card details from payment status response
                    const cardDetails = {
                        cardType: paymentDetails.cardType,           // DEBIT/CREDIT
                        cardName: paymentDetails.cardName,           // VISA/MASTERCARD
                        cardholderName: paymentDetails.cardholderName,
                        cardPan: paymentDetails.cardPan,             // Masked PAN
                        cardExpiryDate: paymentDetails.cardExpiryDate,
                        merchantId: paymentDetails.merchantId
                    };

                    // Search for Network PG Code by result code
                    const pgCodeResult = this.migsService.searchNetworkPGCode(paymentDetails.resultCode);
                    const updateData = {
                        status: paymentDetails.status,
                        techFeeAmount: techFeeAmount,
                        totalAmount: baseAmount,
                        bankAmount: totalAmountIncludingTechFee,
                        isPurchased: paymentDetails.status === 'PURCHASED',  // Set checkbox if PURCHASED
                        cardDetails: cardDetails
                    };

                    // Add PG code fields if lookup was successful
                    if (pgCodeResult) {
                        updateData.pgCodeId = pgCodeResult.pgCodeId;
                        updateData.pgCodeDescription = pgCodeResult.description;
                        log.debug(LOG_PREFIX, `PG Code found: ${pgCodeResult.pgCodeId} - ${pgCodeResult.description}`);
                    }

                    this.migsService.updateMIGSRecord(migsId, updateData);
                    finalMigsId = migsId;
                    log.audit(LOG_PREFIX, `MIGS record updated with payment status and card details: ${finalMigsId}`);
                }
                    // } else {
                //     log.debug(LOG_PREFIX, 'No MIGS ID provided, creating new MIGS record');
                //     finalMigsId = this.migsService.createMIGSRecord({
                //         invoices: invoices,
                //         orderRef: paymentDetails.orderRef,
                //         status: paymentDetails.status,
                //         totalIncludingTechFee: totalAmountIncludingTechFee,
                //         buildingId: buildingId,
                //         techFeeAmount: techFeeAmount,
                //         totalExcludingTechFee: baseAmount,
                //         paymentFrom: paymentFrom
                //     });
                //     log.audit(LOG_PREFIX, `MIGS record created: ${finalMigsId}`);
                //
                //     // Set checkbox if PURCHASED
                //     if (paymentDetails.status === 'PURCHASED') {
                //         this.migsService.updateMIGSRecord(finalMigsId, {
                //             isPurchased: true
                //         });
                //     }
                // }

                let techFeeInvoiceId = null;
                let paymentId = null;
                let techFeeTransactionSuccess = false;

                if (techFeeAmount > 0) {
                    // Check if tech fee invoice and payment already exist (prevents duplicates)
                    const existingRecords = this.migsService.getTechFeeRecords(finalMigsId);

                    if (existingRecords.techFeeInvoiceId && existingRecords.techFeePaymentId) {
                        // Records already exist - use existing IDs
                        techFeeInvoiceId = existingRecords.techFeeInvoiceId;
                        paymentId = existingRecords.techFeePaymentId;
                        techFeeTransactionSuccess = true;
                        log.audit(LOG_PREFIX, `Tech fee invoice and payment already exist - Invoice: ${techFeeInvoiceId}, Payment: ${paymentId}. Skipping creation to prevent duplicates.`);
                    } else {
                        log.audit(LOG_PREFIX, `Tech fee split payment: Creating NEW tech fee invoice (NOT paying original invoices)`);
                        log.debug(LOG_PREFIX, `Tech fee amount: ${techFeeAmount} AED (Base amount: ${baseAmount} AED, Total: ${totalAmountIncludingTechFee} AED)`);

                        // Try to create tech fee invoice with error logging
                        // The service will automatically search for and reuse existing invoices by MIGS ID
                        try {
                            techFeeInvoiceId = this.techfeeTransactionService.generateTechFeeInvoice({
                                customerId: customerId,
                                amount: techFeeAmount,
                                invoiceTypeId: invoiceTypeId,
                                buildingId: buildingId,
                                migsId: finalMigsId  // Used for duplicate detection via custbody_az_cms_migsid
                            });

                            log.audit(LOG_PREFIX, `Tech fee invoice created: ${techFeeInvoiceId} for ${techFeeAmount} AED`);

                            // Log invoice ID to MIGS
                            this.migsService.updateMIGSRecord(finalMigsId, {
                                techFeeInvoiceId: techFeeInvoiceId
                            });

                        } catch (invoiceError) {
                            log.error(LOG_PREFIX, `Failed to create tech fee invoice: ${invoiceError.message}`);
                            log.error(LOG_PREFIX, `Stack: ${invoiceError.stack}`);

                            // Set status to FAILED and log error message
                            this.migsService.updateMIGSRecord(finalMigsId, {
                                techFeeStatus: TECH_FEE_STATUS.FAILED,
                                techFeeError: `Invoice creation failed: ${invoiceError.message}`
                            });

                            // Don't throw - continue processing but payment cannot be created
                            log.audit(LOG_PREFIX, `Payment processing will continue but tech fee payment cannot be created without invoice`);
                        }

                        // Only try to create payment if invoice was created successfully
                        if (techFeeInvoiceId) {
                            try {
                                paymentId = this.techfeeTransactionService.generatePayment({
                                    customerId: customerId,
                                    invoiceTypeId: invoiceTypeId,
                                    invoiceId: techFeeInvoiceId,
                                    amount: techFeeAmount,
                                    buildingId: buildingId,
                                    merchantId: paymentDetails.merchantId,
                                    message: paymentDetails.message,
                                    orderRef: paymentDetails.orderRef,
                                    cardType: paymentDetails.cardType,
                                    migsDetails: {
                                        paymentAmountMIGS: totalAmountIncludingTechFee,
                                        migsPaymentDetails: this.migsService.getMIGSPaymentDetails(finalMigsId)
                                    },
                                    migsId: finalMigsId
                                });

                                log.audit(LOG_PREFIX, `Tech fee payment created: ${paymentId} - Applied to tech fee invoice ${techFeeInvoiceId} (${techFeeAmount} AED)`);

                                // Both invoice and payment created successfully
                                techFeeTransactionSuccess = true;

                                // Log success status to MIGS
                                this.migsService.updateMIGSRecord(finalMigsId, {
                                    techFeePaymentId: paymentId,
                                    techFeeStatus: TECH_FEE_STATUS.SUCCESS
                                });

                            } catch (paymentError) {
                                log.error(LOG_PREFIX, `Failed to create tech fee payment: ${paymentError.message}`);
                                log.error(LOG_PREFIX, `Stack: ${paymentError.stack}`);

                                // Set status to FAILED and log error message
                                this.migsService.updateMIGSRecord(finalMigsId, {
                                    techFeeStatus: TECH_FEE_STATUS.FAILED,
                                    techFeeError: `Payment creation failed: ${paymentError.message}`
                                });

                                // Don't throw - payment was successful, only tech fee payment failed
                                log.audit(LOG_PREFIX, `Payment processing completed but tech fee payment creation failed`);
                            }
                        }
                    }
                } else {
                    log.audit(LOG_PREFIX, `Tech fee amount is 0, skipping invoice and payment generation`);

                    // Set status to NOT_APPLIED
                    this.migsService.updateMIGSRecord(finalMigsId, {
                        techFeeStatus: TECH_FEE_STATUS.NOT_APPLIED
                    });
                }

                return {
                    success: true,
                    migsId: finalMigsId,
                    techFeeInvoiceId: techFeeInvoiceId,  // Will be null if techFeeAmount = 0
                    paymentId: paymentId,                // Will be null if techFeeAmount = 0
                    amounts: {
                        base: baseAmount,
                        techFee: techFeeAmount,
                        total: totalAmountIncludingTechFee
                    }
                };

            } catch (error) {
                log.error(LOG_PREFIX, `Error processing tech fee split payment: ${error.message}`);
                throw error;
            }
        }
    }

    class NormalPaymentGateway extends BasePaymentGateway {

        /**
         * Create normal order
         */
        createOrder(params) {
            try {
                log.debug(LOG_PREFIX, 'Creating normal order');

                const { invoices, buildingId } = params;

                // Calculate total amount first (needed for MIGS record)
                const totalAmount = calculationUtils.calculateTotalAmount(invoices);

                log.debug(LOG_PREFIX, `Calculated amount - Total: ${totalAmount}`);

                // Step 1: Create order FIRST to get orderRef
                const orderParams = {
                    ...params,
                    gatewayType: GATEWAY_TYPES.NORMAL
                };

                const result = this.orderService.createNormalOrder(orderParams);

                // Step 2: If order creation was successful, create MIGS record with orderRef
                if (result.success) {
                    const orderRef = result.response.orderRef;
                    const state = result.response.State;
                    log.debug(LOG_PREFIX, `Order created successfully with orderRef: ${orderRef},And State: ${state}, creating MIGS record`);

                    // Create MIGS record with orderRef
                    // Performance: Pass customer ID and invoice type to avoid loading invoice later
                    const migsId = this.migsService.createMIGSRecord({
                        invoices: invoices,
                        orderRef: orderRef,
                        status: state,
                        totalIncludingTechFee: totalAmount,
                        buildingId: buildingId,
                        techFeeAmount: 0,
                        totalExcludingTechFee: totalAmount,
                        paymentFrom: params.paymentFrom || 'portal',
                        customerId: params.customerId,      // Performance: Store to avoid invoice load
                        invoiceTypeId: params.invoiceTypeId   // Performance: Store to avoid invoice load
                    });

                    log.audit(LOG_PREFIX, `MIGS record created with orderRef ${orderRef}: ${migsId}`);

                    // Add MIGS ID to result
                    result.migsId = migsId;
                }

                return result;

            } catch (error) {
                log.error(LOG_PREFIX, `Error creating normal order: ${error.message}`);
                throw error;
            }
        }

        /**
         * Process successful normal payment
         * @param {Object} params - Processing parameters
         * @param {number} [params.migsId] - Existing MIGS record ID (if created during order)
         * @returns {Object} Processing result
         */
        processSuccessfulPayment(params) {
            try {
                log.debug(LOG_PREFIX, 'Processing successful normal payment');

                const {
                    invoices,
                    paymentDetails,
                    buildingId,
                    paymentFrom,
                    migsId,
                    totalAmount: passedTotalAmount
                } = params;

                // Use passed total amount if available (stored in MIGS BANK_AMOUNT field),
                // otherwise fall back to recalculating from invoices.
                // This mirrors TechFeeSplitGateway and avoids a 0-amount update when
                // PAYMENT_DETAILS cannot be retrieved from the search result.
                let totalAmount;
                if (passedTotalAmount !== undefined && passedTotalAmount > 0) {
                    totalAmount = passedTotalAmount;
                    log.audit(LOG_PREFIX, `Using cached total amount from MIGS: ${totalAmount}`);
                } else {
                    totalAmount = calculationUtils.calculateTotalAmount(invoices);
                    log.audit(LOG_PREFIX, `Recalculated total amount from invoices: ${totalAmount}`);
                }

                // Update existing MIGS record or create new one if not provided
                let finalMigsId;
                if (migsId) {
                    log.debug(LOG_PREFIX, `Updating existing MIGS record: ${migsId}`);

                    // Extract card details from payment status response
                    const cardDetails = {
                        cardType: paymentDetails.cardType,           // DEBIT/CREDIT
                        cardName: paymentDetails.cardName,           // VISA/MASTERCARD
                        cardholderName: paymentDetails.cardholderName,
                        cardPan: paymentDetails.cardPan,             // Masked PAN
                        cardExpiryDate: paymentDetails.cardExpiryDate,
                        merchantId: paymentDetails.merchantId
                    };

                    // Search for Network PG Code by result code
                    const pgCodeResult = this.migsService.searchNetworkPGCode(paymentDetails.resultCode);
                    const updateData = {
                        status: paymentDetails.status,
                        techFeeAmount: 0,
                        totalAmount: totalAmount,
                        bankAmount: totalAmount,
                        isPurchased: paymentDetails.status === 'PURCHASED',  // Set checkbox if PURCHASED
                        cardDetails: cardDetails
                    };

                    // Add PG code fields if lookup was successful
                    if (pgCodeResult) {
                        updateData.pgCodeId = pgCodeResult.pgCodeId;
                        updateData.pgCodeDescription = pgCodeResult.description;
                        log.debug(LOG_PREFIX, `PG Code found: ${pgCodeResult.pgCodeId} - ${pgCodeResult.description}`);
                    }

                    this.migsService.updateMIGSRecord(migsId, updateData);
                    finalMigsId = migsId;
                    log.audit(LOG_PREFIX, `MIGS record updated with payment status and card details: ${finalMigsId}`);
                }
                // } else {
                //     log.debug(LOG_PREFIX, 'No MIGS ID provided, creating new MIGS record');
                //     finalMigsId = this.migsService.createMIGSRecord({
                //         invoices: invoices,
                //         orderRef: paymentDetails.orderRef,
                //         status: paymentDetails.status,
                //         totalIncludingTechFee: totalAmount,
                //         buildingId: buildingId,
                //         techFeeAmount: 0,
                //         totalExcludingTechFee: totalAmount,
                //         paymentFrom: paymentFrom
                //     });
                //     log.audit(LOG_PREFIX, `MIGS record created: ${finalMigsId}`);
                //
                //     // Set checkbox if PURCHASED
                //     if (paymentDetails.status === 'PURCHASED') {
                //         this.migsService.updateMIGSRecord(finalMigsId, {
                //             isPurchased: true
                //         });
                //     }
                // }

                return {
                    success: true,
                    migsId: finalMigsId,
                    amounts: {
                        total: totalAmount
                    }
                };

            } catch (error) {
                log.error(LOG_PREFIX, `Error processing normal payment: ${error.message}`);
                throw error;
            }
        }
    }

    class PaymentGatewayFactory {

        /**
         * Create payment gateway instance based on type
         * @param {string} gatewayType - Gateway type ('normal' or 'tech_fee_split')
         * @returns {BasePaymentGateway} Payment gateway instance
         */
        static createGateway(gatewayType) {
            try {
                log.debug(LOG_PREFIX, `Creating gateway of type: ${gatewayType}`);

                switch (gatewayType) {
                    case GATEWAY_TYPES.TECH_FEE_SPLIT:
                        return new TechFeeSplitGateway();

                    case GATEWAY_TYPES.NORMAL:
                        return new NormalPaymentGateway();

                    default:
                        throw new Error(`Invalid gateway type: ${gatewayType}`);
                }

            } catch (error) {
                log.error(LOG_PREFIX, `Error creating gateway: ${error.message}`);
                throw error;
            }
        }

        /**
         * Determine gateway type based on Gateway Setup configuration
         * @param {number} buildingId - Building internal ID
         * @param {number} invoiceTypeId - Invoice type
         * @returns {string} Gateway type
         */
        static determineGatewayType(buildingId, invoiceTypeId) {
            try {
                const configSvc = configurationService.getInstance();
                const gatewaySetupId = configSvc.getGatewaySetupId(buildingId);
                const techFeePercentage = configSvc.getTechFeePercentage(buildingId, invoiceTypeId);

                // Determine gateway type based on Gateway Setup ID
                // ID 1 = Normal Payment Gateway
                // ID 2 = Tech Fee Split Payment Gateway
                // ID 3+ = Future gateway types (default to tech fee split)
                let gatewayType;

                if (gatewaySetupId === 1) {
                    gatewayType = GATEWAY_TYPES.NORMAL;
                    log.debug(LOG_PREFIX, `Gateway Setup ID = 1: Using NORMAL`);
                } else if (gatewaySetupId === 2) {
                    gatewayType = GATEWAY_TYPES.TECH_FEE_SPLIT;
                    log.debug(LOG_PREFIX, `Gateway Setup ID = 2: Using TECH_FEE_SPLIT (Tech Fee: ${techFeePercentage}%)`);
                } else {
                    // Default to tech fee split for unknown gateway setup IDs
                    gatewayType = GATEWAY_TYPES.TECH_FEE_SPLIT;
                    log.audit(LOG_PREFIX, `Unknown Gateway Setup ID ${gatewaySetupId}: Defaulting to TECH_FEE_SPLIT (Tech Fee: ${techFeePercentage}%)`);
                }

                log.audit(LOG_PREFIX, `Determined gateway type: ${gatewayType} (Gateway Setup ID: ${gatewaySetupId}, Tech Fee: ${techFeePercentage}%)`);

                return gatewayType;

            } catch (error) {
                log.error(LOG_PREFIX, `Error determining gateway type: ${error.message}`);
                throw error;
            }
        }
    }

    return {
        PaymentGatewayFactory: PaymentGatewayFactory,
        GATEWAY_TYPES: GATEWAY_TYPES
    };
});