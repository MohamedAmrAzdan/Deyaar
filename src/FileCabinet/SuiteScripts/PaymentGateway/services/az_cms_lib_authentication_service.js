/**
 * @NApiVersion 2.1
 */
define([
    'N/search',
    'N/encode',
    'N/log',
    '../constants/az_cms_lib_record_field_constants',
    '../constants/az_cms_lib_configuration_constants',
    '../constants/az_cms_lib_payment_gateway_constants'
], function(search, encode, log, fieldConstants, configConstants, gatewayConstants) {

    let globalCache = null;

    function getGlobal() {
        if (!globalCache) {
            globalCache = {
                LOG_PREFIX: gatewayConstants.LOG_PREFIX.AUTH,
                CONFIG_RECORD_ID: configConstants.CONFIG_RECORD_ID
            };
        }
        return globalCache;
    }

    class AuthenticationService {

        getCredentials() {
            try {
                log.debug(getGlobal().LOG_PREFIX, 'Retrieving payment gateway credentials');

                const configSearch = search.create({
                    type: fieldConstants.RECORD_TYPES.PAYMENT_CONFIG,
                    filters: [['internalid', 'is', getGlobal().CONFIG_RECORD_ID]],
                    columns: [
                        fieldConstants.CONFIG_FIELDS.AZURE_USERNAME,
                        fieldConstants.CONFIG_FIELDS.AZURE_PASSWORD
                    ]
                });

                const searchResult = configSearch.run().getRange({ start: 0, end: 1 });

                if (!searchResult || searchResult.length === 0) {
                    throw new Error(gatewayConstants.ERROR_MESSAGES.MISSING_CONFIGURATION);
                }

                const username = searchResult[0].getValue(fieldConstants.CONFIG_FIELDS.AZURE_USERNAME);
                const password = searchResult[0].getValue(fieldConstants.CONFIG_FIELDS.AZURE_PASSWORD);

                if (!username || !password) {
                    throw new Error('Invalid configuration: missing username or password');
                }

                log.debug(getGlobal().LOG_PREFIX, 'Credentials retrieved successfully');

                return {
                    username: username,
                    password: password
                };

            } catch (error) {
                log.error(getGlobal().LOG_PREFIX, `Error retrieving credentials: ${error.message}`);
                throw error;
            }
        }

        formatAuthString(username, password) {
            try {
                log.debug(getGlobal().LOG_PREFIX, 'Formatting authentication string');

                const authString = `${username}:${password}`;

                const encodedAuthString = encode.convert({
                    string: authString,
                    inputEncoding: encode.Encoding.UTF_8,
                    outputEncoding: encode.Encoding.BASE_64
                });

                log.debug(getGlobal().LOG_PREFIX, 'Authentication string formatted successfully');

                return encodedAuthString;

            } catch (error) {
                log.error(getGlobal().LOG_PREFIX, `Error formatting auth string: ${error.message}`);
                throw error;
            }
        }

        getEncodedAuthString() {
            try {
                const credentials = this.getCredentials();
                return this.formatAuthString(credentials.username, credentials.password);
            } catch (error) {
                log.error(getGlobal().LOG_PREFIX, `Error getting encoded auth string: ${error.message}`);
                throw error;
            }
        }

        getAuthorizationHeader() {
            try {
                const encodedAuth = this.getEncodedAuthString();
                return `Basic ${encodedAuth}`;
            } catch (error) {
                log.error(getGlobal().LOG_PREFIX, `Error getting authorization header: ${error.message}`);
                throw error;
            }
        }
    }

    let instance;

    function getInstance() {
        if (!instance) {
            instance = new AuthenticationService();
        }
        return instance;
    }

    return {
        getInstance: getInstance
    };
});