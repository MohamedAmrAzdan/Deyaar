/**
 * @NApiVersion 2.1
 * @description Configuration Constants - System-wide configuration values
 */
define([], function() {


    const CONFIG_RECORD_ID = 1;

    const VALIDATION = {
        MIN_AMOUNT: 0,
        MAX_AMOUNT: 500000,
        MIN_TECH_FEE_PERCENTAGE: 0,
        MAX_TECH_FEE_PERCENTAGE: 100
    };


    const SEARCH_CONFIG = {
        DEFAULT_PAGE_SIZE: 10,
        MAX_PAGE_SIZE: 1000,
        BUILDING_SEARCH_LIMIT: 10,
        INVOICE_SEARCH_LIMIT: 1
    };

    const PRECISION = {
        AMOUNT: 2,
        PERCENTAGE: 2,
        CURRENCY_MULTIPLIER: 100
    };

    const DATE_FORMATS = {
        NETSUITE: 'MM/DD/YYYY',
        ISO: 'YYYY-MM-DD',
        DISPLAY: 'DD-MM-YYYY'
    };

    const MEMO_TEMPLATES = {
        TECH_FEE_INVOICE: 'Tech Fee Inclusive of VAT (Auto Generated)',
        TECH_FEE_PAYMENT: 'Tech Fee',
        NETWORK_PAYMENT_GATEWAY: 'Network Payment Gateway'
    };

    const DELIMITERS = {
        INVOICE_DETAIL: 'H',
        INVOICE_AMOUNT: '-'
    };

    const HTTP_CONFIG = {
        CONTENT_TYPE: 'application/json',
        CACHE_CONTROL: 'no-cache',
        TIMEOUT: 60000
    };

    const ENCODING = {
        UTF8: 'UTF_8',
        BASE64: 'BASE_64'
    };

    return {
        CONFIG_RECORD_ID,
        VALIDATION,
        SEARCH_CONFIG,
        PRECISION,
        DATE_FORMATS,
        MEMO_TEMPLATES,
        DELIMITERS,
        HTTP_CONFIG,
        ENCODING:ENCODING
    };
});