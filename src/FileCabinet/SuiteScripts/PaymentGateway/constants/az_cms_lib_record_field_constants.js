/**
 * @NApiVersion 2.1
 * @description Record Field Constants - All NetSuite custom field IDs and record types
 */
define([], function() {

    const RECORD_TYPES = {
        BUILDING: 'customrecord_az_cms_building',
        PAYMENT_CONFIG: 'customrecord_az_cms_paym_gate_config',
        INVOICE_TYPE: 'customrecord_az_cms_invoicetype',
        MIGS_INTERFACE: 'customrecordaz_cms_migspaymentinterface',
        GATEWAY_SETUP: 'customrecord_az_cms_building_pgsetup',
        NETWORK_PG_CODES: 'customrecord_az_cms_network_pg_codes'
    };

    /**
     * Building Record Fields
     */
    const BUILDING_FIELDS = {
        // Payment Gateway Setup Reference (single field for all invoice types)
        GATEWAY_SETUP: 'custrecord_az_cms_building_pgsetup',

        // Standard Outlet IDs by Invoice Type
        ASSOCIATION_STANDARD_OUTLET: 'custrecord_az_cms_building_oamid',
        UTILITY_STANDARD_OUTLET: 'custrecord_az_cms_building_utilitymid',
        FITOUT_STANDARD_OUTLET: 'custrecord_az_cms_building_fitoutmid',

        // API Keys by Invoice Type
        ASSOCIATION_STANDARD_API_KEY: 'custrecord_az_cms_building_oashs1',
        UTILITY_STANDARD_API_KEY: 'custrecord_az_cms_building_utshs1',
        FITOUT_STANDARD_API_KEY: 'custrecord_az_cms_building_foshs1',

        // Main Outlet IDs by Invoice Type
        ASSOCIATION_MAIN_OUTLET: 'custrecord_az_cms_associat_servi_outleti',
        UTILITY_MAIN_OUTLET: 'custrecord_az_cms_utility_servi_outleti',
        FITOUT_MAIN_OUTLET: 'custrecord_az_cms_fitout_servi_outleti',

        // Tech Fee Outlet IDs by Invoice Type
        ASSOCIATION_TECHFEE_OUTLET: 'custrecord_az_cms_associat_servit_outlet',
        UTILITY_TECHFEE_OUTLET: 'custrecord_az_cms_utility_servit_outlet',
        FITOUT_TECHFEE_OUTLET: 'custrecord_az_cms_fitout_servit_outlet',

        // API Keys by Invoice Type
        ASSOCIATION_API_KEY: 'custrecord_az_cms_associat_apikey',
        UTILITY_API_KEY: 'custrecord_az_cms_utility_apikey',
        FITOUT_API_KEY: 'custrecord_az_cms_fitout_apikey',

        // Master Outlet IDs by Invoice Type
        ASSOCIATION_MASTER_OUTLET: 'custrecord_az_cms_association_mas_outlet',
        UTILITY_MASTER_OUTLET: 'custrecord_az_cms_utility_mas_outlet',
        FITOUT_MASTER_OUTLET: 'custrecord_az_cms_fitout_mas_outlet',

        // Tech Fee Percentages by Invoice Type
        ASSOCIATION_TECH_FEE: 'custrecord_az_dcm_assciation_techfee',
        UTILITY_TECH_FEE: 'custrecord_az_dcm_utility_techfee',
        FITOUT_TECH_FEE: 'custrecord_az_dcm_fitout_techfee',

        // Bank Accounts
        AR_ACCOUNT_TECH_FEE: 'custrecord_az_cms_ar_account_tech_fee',
        UTILITY_FITOUT_BANK: 'custrecord_az_cms_util_fitou_acc_techfee',
        ASSOCIATION_BANK: 'custrecord_az_cms_associat_acc_techfee',
        GL_ITEM_TECH_FEE: 'custrecord_az_cms_gl_item_techfee',

        // Building-Level Maintenance Mode (takes priority over Gateway Setup level)
        MAINTENANCE_MODE: 'custrecord_az_cms_maintanance_mode',
        MAINTENANCE_MESSAGE: 'custrecord_az_cms_maintanance_message'
    };

    /**
     * Payment Gateway Configuration Fields
     */
    const CONFIG_FIELDS = {
        AZURE_USERNAME: 'custrecord_az_cms_azure_user_name',
        AZURE_PASSWORD: 'custrecord_az_cms_azure_password'
    };

    /**
     * Gateway Setup Record Fields
     */
    const GATEWAY_SETUP_FIELDS = {
        ENVIRONMENT: 'custrecord_az_cms_pgsetup_environment',
        PRODUCTION_URL: 'custrecord_az_cms_pgsetup_produrl',
        SANDBOX_URL: 'custrecord_az_cms_pgsetup_sandboxurl',
        CREATE_ORDER_ENDPOINT: 'custrecord_az_cms_pgsetup_createorder',
        ORDER_STATUS_ENDPOINT: 'custrecord_az_cms_pgsetup_orderstatus',
        PRODUCTION_REDIRECT: 'custrecord_az_cms_pgsetup_prodredirect',
        SANDBOX_REDIRECT: 'custrecord_az_cms_pgsetup_sandboxredirec',
        SKIP_CONFIRM: 'custrecord_az_cms_pgsetup_skipconfirm',
        ENABLE_LOGGING: 'custrecord_az_cms_pgsetup_enablelogging',
        // Message display fields
        MSG_TITLE: 'custrecord_az_cms_pgsetup_msg_title',
        MSG_BODY: 'custrecord_az_cms_pgsetup_msg_body',
        MSG_SHOW: 'custrecord_az_cms_pgsetup_msg_show',
        // Order logs endpoint
        ORDER_LOGS_ENDPOINT: 'custrecord_az_cms_pgsetup_orderlogs',
        // Maintenance mode fields
        MAINTENANCE_MODE: 'custrecord_az_cms_pgsetup_maintenance',
        MAINTENANCE_MESSAGE: 'custrecord_az_cms_pgsetup_maintenan_msg',
        MAINTENANCE_URL: 'custrecord_az_cms_pgsetup_maintananc_url'
    };

    /**
     * Invoice Type Record Fields
     */
    const INVOICE_TYPE_FIELDS = {
        AR_ACCOUNT: 'custrecord1631'
    };

    /**
     * Network Payment Gateway Codes Record Fields
     */
    const NETWORK_PG_CODES_FIELDS = {
        CODE: 'custrecord_az_cms_network_pg_code',               // Result code
        DESCRIPTION: 'custrecord_az_cms_network_pg_description'  // Code description
    };

    /**
     * MIGS Interface Record Fields
     */
    const MIGS_FIELDS = {
        TRANSACTION_NO: 'custrecord_az_cms_migspayment_transno',
        MESSAGE: 'custrecord_az_cms_migspayment_message',
        COMMENT: 'custrecord_az_cms_migspayment_comment',
        INVOICES: 'custrecord_az_cms_migspayments_invoices',
        PAYMENT_DETAILS: 'custrecord_az_cms_migspayment_paydetails',
        BUILDING: 'custrecord_az_cms_migspayment_building',
        AMOUNT: 'custrecord_az_cms_migspayment_amt',
        BANK_AMOUNT: 'custrecord_az_migs_bankamount',
        PAYMENT_FROM: 'custrecord_az_cms_migspayment_paymentfro',
        TECH_FEE_AMOUNT: 'custrecord_az_cms__migs_techfee_amt',
        TECH_FEE_BANK_AMOUNT: 'custrecord_az_cms_migs_techfee_bankamoun',
        TECH_FEE_INVOICE: 'custrecord_az_cms__migs_techfee_invoice',
        TECH_FEE_PAYMENT: 'custrecord_az_cms__migs_techfee_receipt',
        TECH_FEE_STATUS: 'custrecord_az_cms_migs_tech_fee_status',     // Tech fee transaction status (Success/Failed/Not Applied)
        TECH_FEE_ERROR: 'custrecord_az_cms_migs_techfee_error',        // Tech fee error message (populated when status = Failed)
        // DEPRECATED: Use TECH_FEE_STATUS instead
        // TECH_FEE_INVOICE_STATUS: 'custrecord_az_cms_migs_techfee_inv_statu',  // Tech fee invoice creation status/error
        // TECH_FEE_PAYMENT_STATUS: 'custrecord_az_cms_migs_techfee_pay_statu',  // Tech fee payment creation status/error
        PAYMENT_CHECKBOX: 'custrecord_az_cms_migspayment_checkbox',
        TOTAL_AMOUNT: 'custrecord_az_migs_cptotal',                     // Total amount (CP Total)
        // Performance optimization fields - store customer and invoice type to avoid loading invoice
        CUSTOMER: 'custrecord_az_cms_migs_customer',             // Customer ID (NOTE: Update with actual NetSuite field ID)
        INVOICE_TYPE: 'custrecord_az_cms_migs_invoice_type',          // Invoice Type ID (NOTE: Update with actual NetSuite field ID)
        // Payment Card Details
        CARD_TYPE: 'custrecord_az_cms_migspayments_cardtype',           // DEBIT/CREDIT
        CARD_HOLDER_NAME: 'custrecord_az_cms_migs_card_holder',         // Cardholder name
        CARD_EXPIRY_DATE: 'custrecord_az_cms_migs_expiry_date',         // Card expiry date
        CARD_NAME: 'custrecord_az_cms_migs_card_type2',                 // VISA/MASTERCARD/etc
        CARD_ISSUER: 'custrecord_az_cms_migs_issuer_organiz',           // Issuing organization
        CARD_PAN: 'custrecord_az_cms_migs_pan_number',                  // Masked PAN number
        MERCHANT_ID: 'custrecord_az_cms_migspayments_merchid',          // Merchant ID
        // Payment Gateway Code Reference
        PG_CODE: 'custrecord_az_cms_migs_pg_code',                      // PG Code record reference
        PG_CODE_DESCRIPTION: 'custrecord_az_cms_migs_pg_description',   // PG Code description
        PG_CUSTOMER_PAYMENT:'custrecord_az_cms_migspayment_custpay',
        // Audit and Logging Fields
        CREATED_AT: 'custrecord_az_cms_migspayments_createdat',         // Date of MIGS record update
        LOGS: 'custrecord_az_cms_migspayment_logs',
        CREATED:'created',// ResultMessage from order status as log
        CHECK_NUM: 'custrecord_az_cms_migspayment_receiptno',
        GATEWAY_SETUP:'custrecord_az_cms_migspayment_pgsetup',
        REPROCESS_PAYMENT:'custrecord_az_cms_migs_get_paymentstatus',
        GENERATE_TECH_FEE:'custrecord_az_cms_migs_regen_techfee'
    };

    /**
     * Invoice Record Fields
     */
    const INVOICE_FIELDS = {
        CUSTOM_FORM: 'customform',
        MEMO: 'memo',
        ENTITY: 'entity',
        CLASS: 'class',
        SUBSIDIARY: 'subsidiary',
        ACCOUNT: 'account',
        APPROVAL_STATUS: 'approvalstatus',
        BUILDING: 'custbody_az_cms_building',
        BANK: 'custbody_az_deyaar_bank',
        INVOICE_TYPE: 'custbody_az_cms_invoicetype',
        ACTIVITY_TYPE: 'custbody_az_cms_activitytype',
        MIGS_ID: 'custbody_az_cms_migsid'                    // Reference to MIGS payment interface record
    };

    /**
     * Invoice Line Item Fields
     */
    const INVOICE_LINE_FIELDS = {
        ITEM: 'item',
        QUANTITY: 'quantity',
        GROSS_AMOUNT: 'grossamt'
    };

    /**
     * Customer Payment Record Fields
     */
    const PAYMENT_FIELDS = {
        CUSTOMER: 'customer',
        ACTIVITY_TYPE: 'custbody_az_cms_activitytype',
        SUBSIDIARY: 'subsidiary',
        CLASS: 'class',
        BUILDING: 'custbody_az_cms_building',
        BANK_ACCOUNT: 'custbody_az_cms_bank_account',
        AR_ACCOUNT: 'aracct',
        MATURITY_DATE: 'custbody_az_cms_maturitydate',
        TRANSACTION_DATE: 'trandate',
        MEMO: 'memo',
        TRANSACTION_NO: 'custbodyaz_cms_transactionno',
        PAYMENT_METHOD: 'paymentmethod',
        MESSAGE: 'custbody_az_cms_message',
        CARD_TYPE: 'custbody_az_cms_cardtype',
        MIGS_AMOUNT: 'custbody_az_cms_custpayment_migsamt',
        MIGS_DETAIL: 'custbody_az_cms_custpayment_migsdetail',
        MERCHANT_ID: 'custbody_az_cms_merchantid',
        CHECK_NUM: 'checknum',
        PAYMENT: 'payment',
        MIGS_ID: 'custbody_az_cms_migsid'                    // Reference to MIGS payment interface record
    };

    /**
     * Payment Apply Sublist Fields
     */
    const APPLY_FIELDS = {
        DOC: 'doc',
        APPLY: 'apply',
        AMOUNT: 'amount'
    };

    /**
     * Sublist IDs
     */
    const SUBLISTS = {
        ITEM: 'item',
        APPLY: 'apply'
    };

    return {
        RECORD_TYPES,
        BUILDING_FIELDS,
        CONFIG_FIELDS,
        GATEWAY_SETUP_FIELDS,
        INVOICE_TYPE_FIELDS,
        NETWORK_PG_CODES_FIELDS,
        MIGS_FIELDS,
        INVOICE_FIELDS,
        INVOICE_LINE_FIELDS,
        PAYMENT_FIELDS,
        APPLY_FIELDS,
        SUBLISTS
    };
});
