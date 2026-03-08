/**
 * @NApiVersion 2.1
 * @description Configuration Service - Consolidated service for building and gateway configuration with caching
 */
define([
    'N/record',
    'N/search',
    'N/log',
    '../constants/az_cms_lib_record_field_constants',
    '../constants/az_cms_lib_payment_gateway_constants',
    '../utilities/az_cms_lib_validation_utils',
    '../utilities/az_cms_lib_formatting_utils',
    '../constants/az_cms_lib_configuration_constants'
], function(record, search, log, fieldConstants, gatewayConstants, validationUtils, formatUtils, configConstants) {

    const LOG_PREFIX = '[CONFIGURATION SERVICE]';
    const RECORD_TYPES = fieldConstants.RECORD_TYPES;
    const GATEWAY_SETUP_FIELDS = fieldConstants.GATEWAY_SETUP_FIELDS;
    const BUILDING_FIELDS = fieldConstants.BUILDING_FIELDS;
    const INVOICE_TYPES = gatewayConstants.INVOICE_TYPES;
    const DEFAULT = gatewayConstants.DEFAULTS;

    class ConfigurationService {

        constructor() {

            log.debug(LOG_PREFIX, 'Configuration Service initialized');
        }

        // ==========================================
        // Building Configuration Loading
        // ==========================================

        /**
         * Load complete building configuration for all invoice types
         * @param {number} buildingId - Building internal ID
         * @returns {Object} Building configuration for all invoice types
         * @private
         */
        _loadBuildingConfig(buildingId) {

            log.debug(LOG_PREFIX, `Loading building config from NetSuite: building ${buildingId}`);

            try {
                validationUtils.validateBuildingId(buildingId);

                // Single search to load ALL building fields at once
                const buildingSearch = search.create({
                    type: RECORD_TYPES.BUILDING,
                    filters: [['internalid', 'is', buildingId]],
                    columns: [
                        // Gateway Setup
                        BUILDING_FIELDS.GATEWAY_SETUP,

                        //Standard Outlets
                        BUILDING_FIELDS.ASSOCIATION_STANDARD_OUTLET,
                        BUILDING_FIELDS.UTILITY_STANDARD_OUTLET,
                        BUILDING_FIELDS.FITOUT_STANDARD_OUTLET,

                        //Standard API Keys
                        BUILDING_FIELDS.ASSOCIATION_STANDARD_API_KEY,
                        BUILDING_FIELDS.UTILITY_STANDARD_API_KEY,
                        BUILDING_FIELDS.FITOUT_STANDARD_API_KEY,

                        // Main Outlets
                        BUILDING_FIELDS.ASSOCIATION_MAIN_OUTLET,
                        BUILDING_FIELDS.UTILITY_MAIN_OUTLET,
                        BUILDING_FIELDS.FITOUT_MAIN_OUTLET,
                        // Tech Fee Outlets
                        BUILDING_FIELDS.ASSOCIATION_TECHFEE_OUTLET,
                        BUILDING_FIELDS.UTILITY_TECHFEE_OUTLET,
                        BUILDING_FIELDS.FITOUT_TECHFEE_OUTLET,
                        // API Keys
                        BUILDING_FIELDS.ASSOCIATION_API_KEY,
                        BUILDING_FIELDS.UTILITY_API_KEY,
                        BUILDING_FIELDS.FITOUT_API_KEY,
                        // Master Outlets
                        BUILDING_FIELDS.ASSOCIATION_MASTER_OUTLET,
                        BUILDING_FIELDS.UTILITY_MASTER_OUTLET,
                        BUILDING_FIELDS.FITOUT_MASTER_OUTLET,
                        // Tech Fee Percentages
                        BUILDING_FIELDS.ASSOCIATION_TECH_FEE,
                        BUILDING_FIELDS.UTILITY_TECH_FEE,
                        BUILDING_FIELDS.FITOUT_TECH_FEE,
                        // Bank Accounts
                        BUILDING_FIELDS.AR_ACCOUNT_TECH_FEE,
                        BUILDING_FIELDS.UTILITY_FITOUT_BANK,
                        BUILDING_FIELDS.ASSOCIATION_BANK,
                        BUILDING_FIELDS.GL_ITEM_TECH_FEE,

                        // Building-Level Maintenance Mode
                        BUILDING_FIELDS.MAINTENANCE_MODE,
                        BUILDING_FIELDS.MAINTENANCE_MESSAGE
                    ]
                });

                const searchResult = buildingSearch.run().getRange({ start: 0, end: 1 });

                if (!searchResult || searchResult.length === 0) {
                    throw new Error(gatewayConstants.ERROR_MESSAGES.MISSING_BUILDING_DATA);
                }

                const building = searchResult[0];

                // Build configuration object for all invoice types
                const config = {
                    buildingId: buildingId,
                    gatewaySetupId: building.getValue(BUILDING_FIELDS.GATEWAY_SETUP) ? parseInt(building.getValue(BUILDING_FIELDS.GATEWAY_SETUP)) : DEFAULT.GATEWAY_SETUP_ID,

                    // Outlets by invoice type
                    outlets: {
                        association: {
                            standard: building.getValue(BUILDING_FIELDS.ASSOCIATION_STANDARD_OUTLET),
                            main: building.getValue(BUILDING_FIELDS.ASSOCIATION_MAIN_OUTLET),
                            techFee: building.getValue(BUILDING_FIELDS.ASSOCIATION_TECHFEE_OUTLET)
                        },
                        utility: {
                            standard: building.getValue(BUILDING_FIELDS.UTILITY_STANDARD_OUTLET),
                            main: building.getValue(BUILDING_FIELDS.UTILITY_MAIN_OUTLET),
                            techFee: building.getValue(BUILDING_FIELDS.UTILITY_TECHFEE_OUTLET)
                        },
                        fitout: {
                            standard: building.getValue(BUILDING_FIELDS.FITOUT_STANDARD_OUTLET),
                            main: building.getValue(BUILDING_FIELDS.FITOUT_MAIN_OUTLET),
                            techFee: building.getValue(BUILDING_FIELDS.FITOUT_TECHFEE_OUTLET)
                        }
                    },

                    // API Config by invoice type
                    apiConfig: {
                        association: {
                            standardOutletId: building.getValue(BUILDING_FIELDS.ASSOCIATION_STANDARD_OUTLET),
                            standardKey: building.getValue(BUILDING_FIELDS.ASSOCIATION_STANDARD_API_KEY),
                            key: building.getValue(BUILDING_FIELDS.ASSOCIATION_API_KEY),
                            masterOutlet: building.getValue(BUILDING_FIELDS.ASSOCIATION_MASTER_OUTLET)
                        },
                        utility: {
                            standardOutletId: building.getValue(BUILDING_FIELDS.UTILITY_STANDARD_OUTLET),
                            standardKey: building.getValue(BUILDING_FIELDS.UTILITY_STANDARD_API_KEY),
                            key: building.getValue(BUILDING_FIELDS.UTILITY_API_KEY),
                            masterOutlet: building.getValue(BUILDING_FIELDS.UTILITY_MASTER_OUTLET)
                        },
                        fitout: {
                            standardOutletId: building.getValue(BUILDING_FIELDS.FITOUT_STANDARD_OUTLET),
                            standardKey: building.getValue(BUILDING_FIELDS.FITOUT_STANDARD_API_KEY),
                            key: building.getValue(BUILDING_FIELDS.FITOUT_API_KEY),
                            masterOutlet: building.getValue(BUILDING_FIELDS.FITOUT_MASTER_OUTLET)
                        }
                    },

                    // Tech Fee Percentages
                    techFeePercentage: {
                        association: parseFloat(building.getValue(BUILDING_FIELDS.ASSOCIATION_TECH_FEE)) || 0,
                        utility: parseFloat(building.getValue(BUILDING_FIELDS.UTILITY_TECH_FEE)) || 0,
                        fitout: parseFloat(building.getValue(BUILDING_FIELDS.FITOUT_TECH_FEE)) || 0
                    },

                    // Bank Accounts
                    bankAccounts: {
                        arAccount: building.getValue(BUILDING_FIELDS.AR_ACCOUNT_TECH_FEE),
                        utilityFitoutBank: building.getValue(BUILDING_FIELDS.UTILITY_FITOUT_BANK),
                        associationBank: building.getValue(BUILDING_FIELDS.ASSOCIATION_BANK),
                        glItemTechFee: building.getValue(BUILDING_FIELDS.GL_ITEM_TECH_FEE)
                    },

                    // Building-Level Maintenance Mode
                    buildingMaintenance: {
                        enabled: building.getValue(BUILDING_FIELDS.MAINTENANCE_MODE) || false,
                        message: building.getValue(BUILDING_FIELDS.MAINTENANCE_MESSAGE) || ''
                    }
                };

                log.audit(LOG_PREFIX, `Building config loaded for building ${buildingId}`);

                //log.debug('CONFIGURATION SERVICE', `Building Config: ${JSON.stringify(config)}`);
                return config;

            } catch (error) {
                log.error(LOG_PREFIX, `Error loading building config: ${error.message}`);
                throw error;
            }
        }

        /**
         * Extract configuration for specific invoice type from building config
         * @param {Object} config - Building configuration (contains all invoice types)
         * @param {number} invoiceType - Invoice type (1=Association, 2=Utility, 3=Fitout)
         * @returns {Object} Invoice type specific configuration
         * @private
         */
        _getInvoiceTypeConfig(config, invoiceType) {
            const type = parseInt(invoiceType);
            let typeKey;

            switch (type) {
                case INVOICE_TYPES.ASSOCIATION:
                    typeKey = 'association';
                    break;
                case INVOICE_TYPES.UTILITY:
                    typeKey = 'utility';
                    break;
                case INVOICE_TYPES.FITOUT:
                    typeKey = 'fitout';
                    break;
                default:
                    throw new Error(`Invalid invoice type: ${invoiceType}`);
            }

            return {
                outlets: config.outlets[typeKey],
                apiConfig: config.apiConfig[typeKey],
                techFeePercentage: config.techFeePercentage[typeKey],
                bankAccounts: config.bankAccounts
            };
        }

        // ==========================================
        // Building Data Logic
        // ==========================================

        getOutletIds(buildingId, invoiceType) {
            try {
                const config = this._loadBuildingConfig(buildingId);
                const typeConfig = this._getInvoiceTypeConfig(config, invoiceType);

                const outletIds = {
                    standard: typeConfig.outlets.standard,
                    main: typeConfig.outlets.main,
                    techfee: typeConfig.outlets.techFee
                };
                return outletIds;

            } catch (error) {
                log.error(LOG_PREFIX, `Error getting outlet IDs: ${error.message}`);
                throw error;
            }
        }

        getAPIConfiguration(buildingId, invoiceType) {
            try {
                const config = this._loadBuildingConfig(buildingId);
                const typeConfig = this._getInvoiceTypeConfig(config, invoiceType);

                const APIConfig = {
                    standardKey: typeConfig.apiConfig.standardKey,
                    standardOutletId: typeConfig.apiConfig.standardOutletId,
                    key: typeConfig.apiConfig.key,
                    masterOutletId: typeConfig.apiConfig.masterOutlet
                };

                log.debug('LOG_PREFIX', `API Configuration: ${JSON.stringify(APIConfig)}`);
                return APIConfig;

            } catch (error) {
                log.error(LOG_PREFIX, `Error getting API configuration: ${error.message}`);
                throw error;
            }
        }

        getTechFeePercentage(buildingId, invoiceType) {
            try {
                const config = this._loadBuildingConfig(buildingId);
                const typeConfig = this._getInvoiceTypeConfig(config, invoiceType);

                log.debug(LOG_PREFIX, `Tech fee percentage: ${typeConfig.techFeePercentage}%`);
                return typeConfig.techFeePercentage;

            } catch (error) {
                log.error(LOG_PREFIX, `Error getting tech fee percentage: ${error.message}`);
                throw error;
            }
        }

        getBankAccounts(buildingId, invoiceType) {
            try {
                const config = this._loadBuildingConfig(buildingId);
                const parsedType = parseInt(invoiceType);

                let selectedBank;
                switch (parsedType) {
                    case INVOICE_TYPES.ASSOCIATION:
                        selectedBank = config.bankAccounts.associationBank;
                        break;
                    case INVOICE_TYPES.UTILITY:
                    case INVOICE_TYPES.FITOUT:
                        selectedBank = config.bankAccounts.utilityFitoutBank;
                        break;
                    default:
                        selectedBank = null;
                }

                return {
                    arAccount: config.bankAccounts.arAccount,
                    utilityFitoutBank: config.bankAccounts.utilityFitoutBank,
                    associationBank: config.bankAccounts.associationBank,
                    glItemTechFee: config.bankAccounts.glItemTechFee,
                    selectedBank: selectedBank
                };

            } catch (error) {
                log.error(LOG_PREFIX, `Error getting bank accounts: ${error.message}`);
                throw error;
            }
        }

        getGatewaySetupId(buildingId) {
            try {
                // Gateway Setup ID is building-level (not invoice-type specific)
                const config = this._loadBuildingConfig(buildingId);

                log.debug(LOG_PREFIX, `Gateway Setup ID: ${config.gatewaySetupId}`);
                return config.gatewaySetupId;

            } catch (error) {
                log.error(LOG_PREFIX, `Error getting Gateway Setup ID: ${error.message}`);
                throw error;
            }
        }

        getCompleteBuildingConfig(buildingId, invoiceType) {
            try {
                log.debug(LOG_PREFIX, `Getting complete building config for building ${buildingId}, invoice type ${invoiceType}`);

                const config = this._loadBuildingConfig(buildingId);
                const typeConfig = this._getInvoiceTypeConfig(config, invoiceType);

                return {
                    outletIds: {
                        standard: typeConfig.outlets.standard,
                        main: typeConfig.outlets.main,
                        techfee: typeConfig.outlets.techFee
                    },
                    apiConfig: {
                        standardKey: typeConfig.apiConfig.standardKey,
                        standardOutletId: typeConfig.apiConfig.standardOutletId,
                        key: typeConfig.apiConfig.key,
                        masterOutletId: typeConfig.apiConfig.masterOutlet
                    },
                    techFeePercentage: typeConfig.techFeePercentage,
                    bankAccounts: typeConfig.bankAccounts,
                    gatewaySetupId: config.gatewaySetupId
                };

            } catch (error) {
                log.error(LOG_PREFIX, `Error getting complete building config: ${error.message}`);
                throw error;
            }
        }

        // ==========================================
        // Gateway Setup Logic (With Caching)
        // ==========================================

        getGatewaySetupByBuilding(buildingId) {
            try {
                log.debug(LOG_PREFIX, `Loading gateway setup for building ${buildingId}`);
                const gatewaySetupId = this.getGatewaySetupId(buildingId);

                if (!gatewaySetupId) {
                    throw new Error(`Building ${buildingId} does not have a gateway setup configured`);
                }

                return this.getGatewaySetupById(gatewaySetupId);

            } catch (error) {
                log.error(LOG_PREFIX, `Error loading gateway setup for building ${buildingId}: ${error.message}`);
                throw error;
            }
        }

        getGatewaySetupById(setupId) {
            try {
                log.debug(LOG_PREFIX, `Loading gateway setup record from NetSuite: ${setupId}`);

                const setupRecord = record.load({
                    type: RECORD_TYPES.GATEWAY_SETUP,
                    id: setupId,
                    isDynamic: false
                });

                const environmentValue = setupRecord.getValue({ fieldId: GATEWAY_SETUP_FIELDS.ENVIRONMENT });
                const environmentText = setupRecord.getText({ fieldId: GATEWAY_SETUP_FIELDS.ENVIRONMENT });
                const isProduction = (parseInt(environmentValue) === 1);

                const config = {
                    id: setupId,
                    name: setupRecord.getValue({ fieldId: 'name' }),
                    environment: environmentText || environmentValue,
                    isProduction: isProduction,
                    isSandbox: !isProduction,
                    baseUrl: this._getBaseUrl(setupRecord, !isProduction),
                    endpoints: {
                        createOrder: setupRecord.getValue({ fieldId: GATEWAY_SETUP_FIELDS.CREATE_ORDER_ENDPOINT }) || '/create-order?',
                        orderStatus: setupRecord.getValue({ fieldId: GATEWAY_SETUP_FIELDS.ORDER_STATUS_ENDPOINT }) || '/order-status?',
                        orderLogs: setupRecord.getValue({ fieldId: GATEWAY_SETUP_FIELDS.ORDER_LOGS_ENDPOINT }) || '/retrieve-logs?'
                    },
                    redirectUrl: this._getRedirectUrl(setupRecord, !isProduction),
                    merchantAttributes: {
                        skipConfirmationPage: setupRecord.getValue({ fieldId: GATEWAY_SETUP_FIELDS.SKIP_CONFIRM }) || false
                    },
                    enableLogging: setupRecord.getValue({ fieldId: GATEWAY_SETUP_FIELDS.ENABLE_LOGGING }) || false,
                    message: {
                        title: setupRecord.getValue({ fieldId: GATEWAY_SETUP_FIELDS.MSG_TITLE }) || '',
                        body: setupRecord.getValue({ fieldId: GATEWAY_SETUP_FIELDS.MSG_BODY }) || '',
                        show: setupRecord.getValue({ fieldId: GATEWAY_SETUP_FIELDS.MSG_SHOW }) || false
                    },
                    maintenanceMode: setupRecord.getValue({ fieldId: GATEWAY_SETUP_FIELDS.MAINTENANCE_MODE }) || false,
                    maintenance: setupRecord.getValue(GATEWAY_SETUP_FIELDS.MAINTENANCE_MESSAGE),
                    maintenanceUrl: setupRecord.getValue({ fieldId: GATEWAY_SETUP_FIELDS.MAINTENANCE_URL }) || ''
                };

                log.debug(LOG_PREFIX, `Gateway setup loaded: ${setupId}`);
                return config;

            } catch (error) {
                log.error(LOG_PREFIX, `Error loading gateway setup ${setupId}: ${error.message}`);
                throw new Error(`Failed to load gateway setup: ${error.message}`);
            }
        }

        _getBaseUrl(setupRecord, isSandbox) {
            if (isSandbox) {
                return setupRecord.getValue({ fieldId: GATEWAY_SETUP_FIELDS.SANDBOX_URL }) || '';
            } else {
                return setupRecord.getValue({ fieldId: GATEWAY_SETUP_FIELDS.PRODUCTION_URL }) || '';
            }
        }

        _getRedirectUrl(setupRecord, isSandbox) {
            if (isSandbox) {
                return setupRecord.getValue({ fieldId: GATEWAY_SETUP_FIELDS.SANDBOX_REDIRECT }) || '';
            } else {
                return setupRecord.getValue({ fieldId: GATEWAY_SETUP_FIELDS.PRODUCTION_REDIRECT }) || '';
            }
        }

        getCreateOrderUrl(buildingId, outletId, authKey) {
            try {
                const setup = this.getGatewaySetupByBuilding(buildingId);
                const endpoint = setup.endpoints.createOrder;
                return `${setup.baseUrl}${endpoint}outletId=${outletId}&authorizationKey=${authKey}`;
            } catch (error) {
                log.error(LOG_PREFIX, `Error building create order URL: ${error.message}`);
                throw error;
            }
        }

        getOrderStatusUrl(buildingId, outletId, orderRef, transactionId, authKey) {
            try {
                const setup = this.getGatewaySetupByBuilding(buildingId);
                const endpoint = setup.endpoints.orderStatus;
                return `${setup.baseUrl}${endpoint}outletId=${outletId}&orderRef=${orderRef}&transactionId=${transactionId}&authorizationKey=${authKey}`;
            } catch (error) {
                log.error(LOG_PREFIX, `Error building order status URL: ${error.message}`);
                throw error;
            }
        }

        getOrderLogsUrl(buildingId) {
            try {
                const setup = this.getGatewaySetupByBuilding(buildingId);
                const endpoint = setup.endpoints.orderLogs;
                return `${setup.baseUrl}${endpoint}`;
            } catch (error) {
                log.error(LOG_PREFIX, `Error building order logs URL: ${error.message}`);
                throw error;
            }
        }

        getRedirectUrl(buildingId) {
            try {
                const setup = this.getGatewaySetupByBuilding(buildingId);
                return setup.redirectUrl;
            } catch (error) {
                log.error(LOG_PREFIX, `Error getting redirect URL: ${error.message}`);
                throw error;
            }
        }

        getMerchantAttributes(buildingId) {
            try {
                const setup = this.getGatewaySetupByBuilding(buildingId);
                return setup.merchantAttributes;
            } catch (error) {
                log.error(LOG_PREFIX, `Error getting merchant attributes: ${error.message}`);
                throw error;
            }
        }

        getMessageConfig(buildingId) {
            try {
                const setup = this.getGatewaySetupByBuilding(buildingId);
                return setup.message || { title: '', body: '', show: false };
            } catch (error) {
                log.error(LOG_PREFIX, `Error getting message config: ${error.message}`);
                throw error;
            }
        }

        isMaintenanceModeEnabled(buildingId) {
            try {
                // Get gateway setup for maintenance URL (used by both levels)
                const setup = this.getGatewaySetupByBuilding(buildingId);

                // First check building-level maintenance (takes priority)
                const buildingConfig = this._loadBuildingConfig(buildingId);
                const buildingMaintenance = buildingConfig.buildingMaintenance;

                if (buildingMaintenance.enabled) {
                    log.debug(LOG_PREFIX, `Building-level maintenance enabled for building ${buildingId}`);
                    return {
                        maintenanceMode: true,
                        maintenance: buildingMaintenance.message,
                        maintenanceUrl: setup.maintenanceUrl,
                        source: 'building'
                    };
                }

                // Fall back to gateway setup level maintenance
                log.debug(LOG_PREFIX, `Gateway-level maintenance for building ${buildingId}: ${setup.maintenanceMode}`);
                return {
                    maintenanceMode: setup.maintenanceMode,
                    maintenance: setup.maintenance,
                    maintenanceUrl: setup.maintenanceUrl,
                    source: 'gateway_setup'
                }
            } catch (error) {
                log.error(LOG_PREFIX, `Error checking maintenance mode: ${error.message}`);
                throw error;
            }
        }

    }

    let instance;

    function getInstance() {
        if (!instance) {
            instance = new ConfigurationService();
        }
        return instance;
    }

    return {
        getInstance: getInstance
    };
});
