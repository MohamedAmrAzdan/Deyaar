/**
 * @NApiVersion 2.1
 * @description Payment Gateway Constants - Centralized constant definitions for payment gateway operations
 */
define([], function() {

    const GATEWAY_TYPES = {
        NORMAL: 'normal',
        TECH_FEE_SPLIT: 'tech_fee_split'
    };

    const INVOICE_TYPES = {
        ASSOCIATION: 1,
        UTILITY: 2,
        FITOUT: 3,
    };

    const PAYMENT_METHODS = {
        CREDIT_CARD: 7  // NetSuite internal ID for credit card payment method
    };

    const PAYMENT_STATUS = {
        PENDING: 'PENDING',
        CAPTURED: 'CAPTURED',
        FAILED: 'FAILED',
        CANCELLED: 'CANCELLED',
        AUTHORIZED: 'AUTHORIZED',
        PURCHASE: 'PURCHASED'
    };

    const PAYMENT_ACTIONS = {
        PURCHASE: 'PURCHASE',
        AUTHORIZE: 'AUTHORIZE',
        REFUND: 'REFUND'
    };

    const CURRENCY = {
        AED: 'AED'
    };

    const CHANNELS = {
        FORM: 'Customer Payment Form',
        RESTLET: 'DCM Mobile APP',
        PORTAL: 'Customer Portal',
        PAYMENT_LINK: 'Payment Link'
    };

    const API_CONFIG = {
        TIMEOUT: 60000, // 60 seconds
        RETRY_ATTEMPTS: 3,
        RETRY_DELAY: 2000 // 2 seconds
    };

    const APPROVAL_STATUS = {
        APPROVED: 2
    };

    const DEFAULTS = {
        QUANTITY: 1,
        CHECK_NUMBER: 1111,
        ITEM_ID: 1174, // Tech fee item ID
        SEARCH_LIMIT: 10,
        GATEWAY_SETUP_ID: 2
    };

    const MAINTENANCE_CONFIG = {
        TEST_CUSTOMER_ID: 30161  // TODO: Replace with actual test customer internal ID before deployment
    };

    const TECH_FEE_STATUS = {
        SUCCESS: '1',           // Both invoice and payment created successfully (TODO: Replace with actual internal ID)
        FAILED: '2',            // Either invoice or payment creation failed (TODO: Replace with actual internal ID)
        NOT_APPLIED: '3'        // Tech fee amount is 0 or tech fee not applicable (TODO: Replace with actual internal ID)
    };

    const ERROR_MESSAGES = {
        MISSING_BUILDING_ID: 'Building ID is required',
        MISSING_INVOICE_TYPE: 'Invoice type is required',
        MISSING_CUSTOMER_ID: 'Customer ID is required',
        MISSING_AMOUNT: 'Amount is required',
        INVALID_INVOICE_TYPE: 'Invalid invoice type provided',
        INVALID_GATEWAY_TYPE: 'Invalid payment gateway type',
        API_CALL_FAILED: 'Payment gateway API call failed',
        ORDER_STATUS_FAILED: 'Failed to retrieve order status',
        INVOICE_GENERATION_FAILED: 'Failed to generate invoice',
        PAYMENT_CREATION_FAILED: 'Failed to create payment record',
        MIGS_CREATION_FAILED: 'Failed to create MIGS interface record',
        MISSING_CONFIGURATION: 'Payment gateway configuration not found',
        MISSING_BUILDING_DATA: 'Building configuration data not found'
    };

    const LOG_PREFIX = {
        AUTH: '[AUTH SERVICE]',
        BUILDING: '[BUILDING DATA SERVICE]',
        ORDER: '[ORDER SERVICE]',
        STATUS: '[STATUS SERVICE]',
        INVOICE: '[INVOICE SERVICE]',
        PAYMENT: '[PAYMENT SERVICE]',
        MIGS: '[MIGS SERVICE]',
        FACTORY: '[FACTORY]',
        CHANNEL: '[CHANNEL HANDLER]'
    };
    return {
        GATEWAY_TYPES,
        INVOICE_TYPES,
        PAYMENT_METHODS,
        PAYMENT_STATUS,
        PAYMENT_ACTIONS,
        CURRENCY,
        CHANNELS,
        API_CONFIG,
        APPROVAL_STATUS,
        DEFAULTS,
        MAINTENANCE_CONFIG,
        TECH_FEE_STATUS,
        ERROR_MESSAGES,
        LOG_PREFIX
    };
});