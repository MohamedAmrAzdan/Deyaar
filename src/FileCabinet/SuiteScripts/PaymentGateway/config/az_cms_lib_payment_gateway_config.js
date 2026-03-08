/**
 * @NApiVersion 2.1
 * @description Payment Gateway Configuration - URLs and endpoint configuration
 *
 * NOTE: This module now uses record-based configuration via Gateway Setup Service.
 * Configuration is loaded from customrecord_az_cms_building_pgsetup records.
 */
define([
    '../services/az_cms_lib_configuration_service'
], function(configurationService) {

    let globalCache = null;

    function getGlobal() {
        if (!globalCache) {
            globalCache = {
                configService: configurationService.getInstance()
            };
        }
        return globalCache;
    }

    function getGatewaySetup(buildingId) {
        return getGlobal().configService.getGatewaySetupByBuilding(buildingId);
    }

    function getCreateOrderUrl(buildingId, outletId, authKey) {
        return getGlobal().configService.getCreateOrderUrl(buildingId, outletId, authKey);
    }

    function getOrderStatusUrl(buildingId, outletId, orderRef, transactionId, authKey) {
        return getGlobal().configService.getOrderStatusUrl(buildingId, outletId, orderRef, transactionId, authKey);
    }

    function getRedirectUrl(buildingId) {
        return getGlobal().configService.getRedirectUrl(buildingId);
    }

    function getMerchantAttributes(buildingId) {
        return getGlobal().configService.getMerchantAttributes(buildingId);
    }

    return {
        getGatewaySetup,
        getCreateOrderUrl,
        getOrderStatusUrl,
        getRedirectUrl,
        getMerchantAttributes,
        getGlobal
    };
});