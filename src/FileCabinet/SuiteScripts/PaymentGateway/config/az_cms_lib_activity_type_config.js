/**
 * @NApiVersion 2.1
 * @description Activity Type Configuration - Invoice type specific configurations
 */
define(['../constants/az_cms_lib_payment_gateway_constants'], function(constants) {

    let globalCache = null;

    function getGlobal() {
        if (!globalCache) {
            const INVOICE_TYPES = constants.INVOICE_TYPES;

            globalCache = {
                INVOICE_TYPES: INVOICE_TYPES,
                ACTIVITY_TYPE_CONFIG: {
                    [INVOICE_TYPES.ASSOCIATION]: {
                        name: 'Association',
                        class: 6,
                        subsidiary: 98,
                        activity: 73,
                        form: 139,
                        invoiceTypeId: INVOICE_TYPES.ASSOCIATION
                    },
                    [INVOICE_TYPES.UTILITY]: {
                        name: 'Utility',
                        class: 7,
                        subsidiary: 97,
                        activity: 74,
                        form: 150,
                        invoiceTypeId: INVOICE_TYPES.UTILITY
                    },
                    [INVOICE_TYPES.FITOUT]: {
                        name: 'Fitout',
                        class: 7,
                        subsidiary: 97,
                        activity: 74,
                        form: 150,
                        invoiceTypeId: INVOICE_TYPES.FITOUT
                    }
                }
            };
        }
        log.debug('ACTIVITY TYPE CONFIG', 'Global configuration loaded:' + JSON.stringify(globalCache));
        return globalCache;
    }

    function getActivityConfig(invoiceType) {
        const parsedType = parseInt(invoiceType);
        const config = getGlobal().ACTIVITY_TYPE_CONFIG[parsedType];

        if (!config) {
            throw new Error(`Invalid invoice type: ${invoiceType}. Expected 1 (Association), 2 (Utility), or 3 (Fitout)`);
        }

        return config;
    }

    function isValidInvoiceType(invoiceType) {
        const parsedType = parseInt(invoiceType);
        const ACTIVITY_TYPE_CONFIG = getGlobal().ACTIVITY_TYPE_CONFIG;
        const typeObject = ACTIVITY_TYPE_CONFIG.hasOwnProperty(parsedType) ? ACTIVITY_TYPE_CONFIG[parsedType] : undefined;
        const isTypeValid = typeObject !== undefined && typeObject !== null;
        log.debug('ACTIVITY TYPE CONFIG', typeObject);
        log.debug('ACTIVITY TYPE CONFIG', `Is invoice type ${invoiceType} valid? ${isTypeValid}`);

        return isTypeValid;
    }


    return {
        getActivityConfig,
        isValidInvoiceType,
        getGlobal
    };
});