/**
 * @NApiVersion 2.1
 */
define([
    'N/log',
    '../constants/az_cms_lib_payment_gateway_constants',
    '../config/az_cms_lib_activity_type_config',
    'N/search'
], function(log, gatewayConstants, activityConfig,search) {

    const ERROR_MESSAGES = gatewayConstants.ERROR_MESSAGES;

    function validatePaymentParameters(params, requireAmount = false) {
        const errors = [];
        log.debug('VALIDATION_UTILS', `Validating payment parameters: ${JSON.stringify(params)}`);
        if (!params.buildingId) {
            errors.push(ERROR_MESSAGES.MISSING_BUILDING_ID);
        }

        if (!params.invoiceType && !params.invoiceTypeId) {
            errors.push(ERROR_MESSAGES.MISSING_INVOICE_TYPE);
        }

        if (!params.customerId) {
            errors.push(ERROR_MESSAGES.MISSING_CUSTOMER_ID);
        }

        if (requireAmount && !params.amount && params.amount !== 0) {
            errors.push(ERROR_MESSAGES.MISSING_AMOUNT);
        }

        if (errors.length > 0) {
            const errorMessage = `Validation failed: ${errors.join(', ')}`;
            log.error('VALIDATION_UTILS', errorMessage);
            throw new Error(errorMessage);
        }

        log.debug('VALIDATION_UTILS', 'Payment parameters validated successfully');
    }

    function validateInvoiceType(invoiceType) {
        if (!activityConfig.isValidInvoiceType(invoiceType)) {
            const errorMessage = `${ERROR_MESSAGES.INVALID_INVOICE_TYPE}: ${invoiceType}`;
            log.error('VALIDATION_UTILS', errorMessage);
            throw new Error(errorMessage);
        }

        log.debug('VALIDATION_UTILS', `Invoice type ${invoiceType} validated successfully`);
    }

    function validateCustomer(customer) {
        const errors = [];

        if (!customer) {
            throw new Error('Customer object is required');
        }

        if (!customer.email) {
            errors.push('Customer email is required');
        }

        if (!customer.first_name && !customer.firstName) {
            errors.push('Customer first name is required');
        }

        if (!customer.last_name && !customer.lastName) {
            errors.push('Customer last name is required');
        }

        if (errors.length > 0) {
            const errorMessage = `Customer validation failed: ${errors.join(', ')}`;
            log.error('VALIDATION_UTILS', errorMessage);
            throw new Error(errorMessage);
        }

        log.debug('VALIDATION_UTILS', 'Customer validated successfully');
    }

    function validateInvoices(invoices) {
        if (!Array.isArray(invoices) || invoices.length === 0) {
            const errorMessage = 'Invoices array must contain at least one invoice';
            log.error('VALIDATION_UTILS', errorMessage);
            throw new Error(errorMessage);
        }

        for (let i = 0; i < invoices.length; i++) {
            const invoice = invoices[i];

            if (!invoice.id && !invoice.invoiceId) {
                throw new Error(`Invoice at index ${i} missing ID`);
            }

            if (!invoice.amount && invoice.amount !== 0) {
                throw new Error(`Invoice at index ${i} missing amount`);
            }

            if (isNaN(parseFloat(invoice.amount))) {
                throw new Error(`Invoice at index ${i} has invalid amount: ${invoice.amount}`);
            }
        }

        log.debug('VALIDATION_UTILS', `${invoices.length} invoices validated successfully`);
    }

    function validateGatewayType(gatewayType) {
        const validTypes = Object.values(gatewayConstants.GATEWAY_TYPES);

        if (!validTypes.includes(gatewayType)) {
            const errorMessage = `${ERROR_MESSAGES.INVALID_GATEWAY_TYPE}: ${gatewayType}. Expected: ${validTypes.join(' or ')}`;
            log.error('VALIDATION_UTILS', errorMessage);
            throw new Error(errorMessage);
        }

        log.debug('VALIDATION_UTILS', `Gateway type ${gatewayType} validated successfully`);
    }

    function validateAmount(amount, label = 'Amount') {
        const value = parseFloat(amount);

        if (isNaN(value)) {
            throw new Error(`${label} must be a valid number`);
        }

        if (value < 0) {
            throw new Error(`${label} cannot be negative`);
        }

        log.debug('VALIDATION_UTILS', `${label} ${value} validated successfully`);
    }

    function validateBuildingId(buildingId) {
        if (!buildingId) {
            throw new Error(ERROR_MESSAGES.MISSING_BUILDING_ID);
        }

        const id = parseInt(buildingId);
        if (isNaN(id) || id <= 0) {
            throw new Error('Building ID must be a positive number');
        }

        log.debug('VALIDATION_UTILS', `Building ID ${buildingId} validated successfully`);
    }

    return {
        validatePaymentParameters,
        validateInvoiceType,
        validateCustomer,
        validateInvoices,
        validateGatewayType,
        validateAmount,
        validateBuildingId
    };
});