/**
 * @NApiVersion 2.1
 * @description Maintenance Validation Service - Validates if payment requests are allowed based on maintenance mode
 */
define([
    'N/log',
    '../constants/az_cms_lib_payment_gateway_constants',
    './az_cms_lib_configuration_service'
], function(log, gatewayConstants, configurationService) {

    let globalCache = null;

    function getGlobal() {
        if (!globalCache) {
            globalCache = {
                LOG_PREFIX: '[MAINTENANCE SERVICE]',
                MAINTENANCE_CONFIG: gatewayConstants.MAINTENANCE_CONFIG
            };
        }
        return globalCache;
    }

    /**
     * Maintenance Validation Service Class
     */
    class MaintenanceValidationService {

        constructor() {
            this.configService = configurationService.getInstance();
        }
        /**
         * Validate if payment is allowed based on maintenance mode and customer
         * @param {Object} params - Validation parameters
         * @param {number} params.buildingId - Building internal ID
         * @param {number} params.customerId - Customer internal ID
         * @returns {Object} Validation result
         * @returns {boolean} return.allowed - Whether payment is allowed
         * @returns {string} return.reason - Reason if not allowed
         * @returns {Object} return.messageConfig - Message configuration if maintenance mode
         */
        validatePaymentAllowed(params) {
            try {
                const { buildingId, customerId } = params;

                log.debug(getGlobal().LOG_PREFIX, `Validating payment for customer ${customerId}, building ${buildingId}`);

                // Check if customer is test customer (bypass maintenance mode)
                if (this._isTestCustomer(customerId)) {
                    log.debug(getGlobal().LOG_PREFIX, `Customer ${customerId} is test customer - bypassing maintenance mode`);
                    return {
                        allowed: true,
                        reason: 'Test customer bypass',
                        messageConfig: null,
                        maintenanceUrl: null
                    };
                }

                // Check if maintenance mode is enabled for this building
                const maintenanceConfig = this.configService.isMaintenanceModeEnabled(buildingId);

                if (maintenanceConfig.maintenanceMode) {
                    log.audit(getGlobal().LOG_PREFIX, `Maintenance mode enabled for building ${buildingId} - blocking payment`);

                    // Get message configuration for maintenance page
                    const maintenanceMessage = maintenanceConfig.maintenance;

                    return {
                        allowed: false,
                        reason: 'Maintenance mode enabled',
                        messageConfig: maintenanceMessage,
                        maintenanceUrl: maintenanceConfig.maintenanceUrl
                    };
                }

                // Payment is allowed
                log.debug(getGlobal().LOG_PREFIX, `Payment allowed for customer ${customerId}, building ${buildingId}`);
                return {
                    allowed: true,
                    reason: 'Normal operation',
                    messageConfig: null,
                    maintenanceUrl: null
                };

            } catch (error) {
                // Fail-open: if validation fails, allow payment to proceed
                log.error(getGlobal().LOG_PREFIX, `Error during validation: ${error.message} - failing open (allowing payment)`);
                return {
                    allowed: true,
                    reason: 'Validation error - fail-open',
                    messageConfig: null,
                    maintenanceUrl: null
                };
            }
        }

        /**
         * Check if customer is configured as test customer
         * @param {number} customerId - Customer internal ID
         * @returns {boolean} True if test customer
         * @private
         */
        _isTestCustomer(customerId) {
            try {
                const testCustomerId = getGlobal().MAINTENANCE_CONFIG.TEST_CUSTOMER_ID;
                return  parseInt(customerId) === parseInt(testCustomerId);
            } catch (error) {
                log.error(getGlobal().LOG_PREFIX, `Error checking test customer: ${error.message}`);
                return false;
            }
        }
    }

    /**
     * Create and return singleton instance
     */
    let instance;

    function getInstance() {
        if (!instance) {
            instance = new MaintenanceValidationService();
        }
        return instance;
    }

    return {
        getInstance: getInstance
    };
});