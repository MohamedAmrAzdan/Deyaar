const OAuth = require('oauth-1.0a');
const crypto = require('crypto');
const axios = require('axios');

class NetSuiteAuth {
    constructor(config) {
        this.accountId = config.accountId;
        this.consumerKey = config.consumerKey;
        this.consumerSecret = config.consumerSecret;
        this.tokenId = config.tokenId;
        this.tokenSecret = config.tokenSecret;
        this.restletUrl = config.restletUrl;
        console.log('Initializing NetSuiteAuth with config:', config);

        this.oauth = OAuth({
            consumer: {
                key: this.consumerKey,
                secret: this.consumerSecret
            },
            realm: `${this.accountId}`,
            signature_method: 'HMAC-SHA256',
            hash_function(base_string, key) {
                return crypto
                    .createHmac('sha256', key)
                    .update(base_string)
                    .digest('base64');
            }
        });

        this.token = {
            key: this.tokenId,
            secret: this.tokenSecret
        };
    }

     async callRESTlet(action, params) {
        const requestData = {
            url: this.restletUrl,
            method: 'POST'
        };

        const authHeader = this.oauth.toHeader(
            this.oauth.authorize(requestData, this.token)
        );

        try {
            const response = await axios({
                method: 'POST',
                url: this.restletUrl,
                headers: {
                    ...authHeader,
                    'Content-Type': 'application/json'
                },
                data: { action, params }
            });
            console.log(response.data);

            return response.data;
        } catch (error) {
            throw new Error(`NetSuite API Error: ${error.message}`);
        }
    }
}

module.exports = NetSuiteAuth;
