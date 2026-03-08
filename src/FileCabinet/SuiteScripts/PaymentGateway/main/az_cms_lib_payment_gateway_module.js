/**
 * @NApiVersion 2.1
 */
define([
    'N/log',
    'N/url',
    'N/runtime',
    '../factories/az_cms_lib_payment_gateway_factory',
    '../constants/az_cms_lib_payment_gateway_constants',
    '../utilities/az_cms_lib_validation_utils',
    '../utilities/az_cms_lib_view_utils',
    '../utilities/az_cms_lib_formatting_utils',
    '../services/az_cms_lib_maintenance_service',
    '../services/az_cms_lib_configuration_service'
], function(log, url, runtime, factory, gatewayConstants, validationUtils, viewUtils, formatUtil, maintenanceService, configurationService) {

    const PaymentGatewayFactory = factory.PaymentGatewayFactory;

    function createPaymentOrder(params) {
        try {
            log.audit('PAYMENT_GATEWAY', 'Creating payment order');

            // Validate basic parameters
            validationUtils.validatePaymentParameters({
                buildingId: params.buildingId,
                invoiceType: params.invoiceTypeId,
                invoiceTypeId:params.invoiceTypeId,
                customerId: params.customerId,
                amount: params.invoices && params.invoices.length > 0 ? params.invoices[0].amount : null
            });

            validationUtils.validateInvoices(params.invoices);
            validationUtils.validateCustomer(params.customer);

            log.debug('PAYMENT_GATEWAY', `invoice Payment  parameters:`+params.invoiceTypeId);
            // Determine gateway type if not provided
            const gatewayType = params.gatewayType ||
                PaymentGatewayFactory.determineGatewayType(params.buildingId,  params.invoiceTypeId);

            log.debug('PAYMENT_GATEWAY', `Using gateway type: ${gatewayType}`);

            // Create appropriate gateway instance
            const gateway = PaymentGatewayFactory.createGateway(gatewayType);

            // Create order
            const result = gateway.createOrder(params);

            log.audit('PAYMENT_GATEWAY', `Order created successfully. HTTP Code: ${result.httpCode}`);

            // Transaction ID is the MIGS ID
            const transactionId = result.migsId;
            const orderRef = result.response.orderRef ;

            return {
                success: result.success,
                gatewayType: gatewayType,
                orderRef: orderRef,
                transactionId: transactionId, // Transaction ID = MIGS ID
                checkoutUrl: result.response.checkoutUrl || result.response._links?.checkout?.href,
                migsId: result.migsId,
                amounts: result.amounts,
                response: result.response
            };

        } catch (error) {
            log.error('PAYMENT_GATEWAY', `Error creating payment order: ${error.message}`);
            return {
                success: false,
                error: error.message,
                errorDetails: error
            };
        }
    }

    function checkPaymentStatus(params) {
        try {
            log.audit('PAYMENT_GATEWAY', `Checking payment status for order ${params.orderRef}`);

            // Determine gateway type if not provided
            const gatewayType = params.gatewayType ||
                PaymentGatewayFactory.determineGatewayType(params.buildingId, params.invoiceTypeId);

            log.debug('PAYMENT_GATEWAY', `Using gateway type: ${gatewayType}`);

            // Create appropriate gateway instance
            const gateway = PaymentGatewayFactory.createGateway(gatewayType);

            // Get order status
            const statusParams = {
                ...params,
                gatewayType: gatewayType
            };

            const result = gateway.getOrderStatus(statusParams);

            // Check if payment is successful
            const isSuccessful = gateway.statusService.isPaymentSuccessful(result);

            // Extract payment details
            const paymentDetails = gateway.statusService.extractPaymentDetails(result);

            log.audit('PAYMENT_GATEWAY', `Payment status retrieved. Success: ${isSuccessful}, Status: ${paymentDetails.status}`);

            return {
                success: result.success,
                isPaymentSuccessful: isSuccessful,
                paymentDetails: paymentDetails,
                response: result.response
            };

        } catch (error) {
            log.error('PAYMENT_GATEWAY', `Error checking payment status: ${error.message}`);
            return {
                success: false,
                error: error.message,
                errorDetails: error
            };
        }
    }

    function processSuccessfulPayment(params) {
        try {
            log.audit('PAYMENT_GATEWAY', 'Processing successful payment');
            log.debug('PAYMENT_GATEWAY', `Payment details: ${JSON.stringify(params.paymentDetails)}`);

            // Validate required parameters
            validationUtils.validateInvoices(params.invoices);
            validationUtils.validatePaymentParameters({
                buildingId: params.buildingId,
                invoiceType: params.invoiceTypeId,
                invoiceTypeId: params.invoiceTypeId,
                customerId: params.customerId
            });

            // Determine gateway type if not provided
            const gatewayType = params.gatewayType ||
                PaymentGatewayFactory.determineGatewayType(params.buildingId, params.invoiceTypeId);

            log.debug('PAYMENT_GATEWAY', `Using gateway type: ${gatewayType}`);

            // Create appropriate gateway instance
            const gateway = PaymentGatewayFactory.createGateway(gatewayType);

            // Process successful payment through gateway
            const result = gateway.processSuccessfulPayment(params);

            log.audit('PAYMENT_GATEWAY', `Payment processed successfully. MIGS ID: ${result.migsId}`);

            return result;

        } catch (error) {
            log.error('PAYMENT_GATEWAY', `Error processing successful payment: ${error.message}`);
            return {
                success: false,
                error: error.message,
                errorDetails: error
            };
        }
    }

    function processPayment(requestBody) {
        try {
            log.audit('PAYMENT_GATEWAY', 'Processing payment request');
            log.debug('PAYMENT_GATEWAY', `Request body: ${JSON.stringify(requestBody)}`);

            // Validate required fields
            if (!requestBody) {
                return { success: false, error: 'Request body is required' };
            }

            if (!requestBody.buildingId) {
                return { success: false, error: 'Building ID is required' };
            }
            if (!requestBody.invoiceTypeId) {
                return { success: false, error: 'Invoice type is required (invoiceTypeId)' };
            }

            if (!requestBody.invoices && !requestBody.invoiceIds) {
                return { success: false, error: 'Either invoices array or invoiceIds array is required' };
            }

            if (!requestBody.customerId) {
                return { success: false, error: 'Customer ID is required' };
            }

            // Get service instances
            const maintenanceValidation = maintenanceService.getInstance();
            const configService = configurationService.getInstance();

            const maintenanceCheck = maintenanceValidation.validatePaymentAllowed({
                buildingId: requestBody.buildingId,
                customerId: requestBody.customerId
            });

            if (!maintenanceCheck.allowed) {
                log.audit('PAYMENT_GATEWAY', `Maintenance mode active - returning maintenance page URL for customer ${requestBody.customerId}`);

                const maintenanceUrl = generateMaintenanceUrl(
                    requestBody.buildingId,
                    maintenanceCheck.messageConfig,
                    maintenanceCheck.maintenanceUrl
                );
                log.debug('PAYMENT_GATEWAY', `Maintenance URL: ${maintenanceUrl}`);
                return {
                    success: true,
                    PaymentLink: maintenanceUrl,
                    State: 'MAINTENANCE',
                    maintenanceMode: true,
                    message: maintenanceCheck.messageConfig
                };
            }
            const customer = formatUtil.getCustomerInfo(requestBody.customerId);
            log.debug('PAYMENT_GATEWAY', `Customer info: ${JSON.stringify(customer)}`);
            requestBody.customer = customer;
            log.debug('PAYMENT_GATEWAY', `Request body after customer info: ${JSON.stringify(requestBody)}`)

            const result = createPaymentOrder(requestBody);
            log.audit('PAYMENT_GATEWAY', `Order creation result: ${JSON.stringify(result)}`);

            // Add message config to success response if configured
            const messageConfig = configService.getMessageConfig(requestBody.buildingId);
            if (messageConfig && messageConfig.show && result.success && !result.maintenanceMode) {
                result.message = {
                    title: messageConfig.title,
                    body: messageConfig.body
                };
            }

            return result;

        } catch (error) {
            log.error('PAYMENT_GATEWAY', `Error processing payment: ${error.message}`);
            return {
                success: false,
                error: error.message,
                stack: error.stack
            };
        }
    }

    function generateMaintenanceUrl(buildingId, messageConfig, customMaintenanceUrl) {
        try {
            // Build the parameters to append
            

           // const paramString = params.toString();

            // // If custom maintenance URL is configured, append parameters to it
            // if (customMaintenanceUrl) {
            //     // Check if URL already has query parameters
            //     const separator = customMaintenanceUrl.includes('?') ? '&' : '?';
            //     const fullUrl = `${customMaintenanceUrl}${separator}${paramString}`;
            //     log.debug('PAYMENT_GATEWAY', `Using custom maintenance URL with params: ${fullUrl}`);
            //     return fullUrl;
            // }

            // Fallback to generating SuiteLet URL
            return url.resolveScript({
                scriptId: 'customscript_az_cms_sl_payment_redirect',
                deploymentId: 'customdeploy_az_cms_sl_mainten_redirect',
                returnExternalUrl: true,
                params: {
                    maintenance: true,
                    buildingId: buildingId,
                    messageConfig
                }
            });
        } catch (error) {
            log.error('PAYMENT_GATEWAY', `Error generating maintenance URL: ${error.message}`);
            // Fallback to a simple URL if resolveScript fails
            return customMaintenanceUrl || '/app/site/hosting/scriptlet.nl?maintenance=true&buildingId=' + buildingId;
        }
    }

    function displayMaintenancePage(response, buildingId) {
        try {
            log.audit('PAYMENT_GATEWAY', 'Displaying maintenance page');

            // Get message config for building
            const messageConfig = buildingId ? 'Message'/*setupService.getMessageConfig(parseInt(buildingId))*/ : null;

            // Display maintenance page
            viewUtils.displayMaintenancePage(response, messageConfig);

        } catch (error) {
            log.error('PAYMENT_GATEWAY', `Error displaying maintenance page: ${error.message}`);
            throw error;
        }
    }

    function getTechFeeMessage(params) {
        try {
            log.debug('PAYMENT_GATEWAY', 'Getting tech fee message');
            log.debug('PAYMENT_GATEWAY', `Params: ${JSON.stringify(params)}`);

            if (!params || !params.buildingId || !params.invoiceTypeId) {
                log.error('PAYMENT_GATEWAY', 'Missing required parameters: buildingId and invoiceTypeId');
                return null;
            }

            const buildingId = params.buildingId;
            const invoiceTypeId = params.invoiceTypeId;
            const channel = params.channel || 'restlet';
            const displayType = params.displayType || 'banner';
            const baseAmount = params.baseAmount;

            // Get config service instance
            const configService = configurationService.getInstance();

            const buildingData = configService.getGatewaySetupId(buildingId);
            const techFeePercentage = configService.getTechFeePercentage(buildingId, invoiceTypeId);
             log.debug('buildingData.techFeePercentage',techFeePercentage);
            if (!buildingData) {
                log.error('PAYMENT_GATEWAY', `Building data not found for building ${buildingId}, invoice type ${invoiceTypeId}`);
                return null;
            }

            log.debug('PAYMENT_GATEWAY', `Tech fee percentage: ${techFeePercentage}%`);

            const gatewayType = PaymentGatewayFactory.determineGatewayType(buildingId, invoiceTypeId);
            const isSplitPayment = gatewayType === gatewayConstants.GATEWAY_TYPES.TECH_FEE_SPLIT;

            log.debug('PAYMENT_GATEWAY', `Gateway type: ${gatewayType}, Is split payment: ${isSplitPayment}`);

            // Get message configuration from gateway setup
            const messageConfig = configService.getMessageConfig(buildingId);

            // Build tech fee message
            let techFeeMessage = {
                title: messageConfig.title || '',
                body: messageConfig.body || '',
                show: messageConfig.show || false,
                techFee: {
                    percentage: isSplitPayment ? techFeePercentage : 0,
                    hasCharge: isSplitPayment && techFeePercentage > 0
                }
            };
            // Process {{TECH_FEE}} placeholder in message body
            if (techFeeMessage.body && techFeeMessage.body.includes('{{TECH_FEE}}')) {
                let replacementText = '';
                log.debug('PAYMENT_GATEWAY', `Found {{TECH_FEE}} placeholder in message body`);

                // Only replace with actual tech fee percentage if this is a split payment
                if (isSplitPayment && techFeePercentage > 0) {
                    replacementText = techFeePercentage + '%';
                }
                // For normal payment, replacementText remains empty string

                log.debug('PAYMENT_GATEWAY', `Replacement text for {{TECH_FEE}}: "${replacementText}"`);

                // Replace placeholder with tech fee percentage (or empty string for normal payment)
                techFeeMessage.body = techFeeMessage.body.replace(/\{\{TECH_FEE\}\}/g, replacementText);

                log.debug('PAYMENT_GATEWAY', `Message body after replacement: "${techFeeMessage.body}"`);
            }

            // If base amount provided and this is split payment, calculate tech fee details
            if (baseAmount && isSplitPayment && techFeePercentage > 0) {
                const techFeeDetails = viewUtils.calculateTechFeeDisplay(baseAmount, techFeePercentage);
                techFeeMessage.techFee.calculation = {
                    baseAmount: techFeeDetails.baseAmount,
                    techFeeAmount: techFeeDetails.techFeeAmount,
                    totalAmount: techFeeDetails.totalAmount,
                    formattedBase: techFeeDetails.formattedBase,
                    formattedTechFee: techFeeDetails.formattedTechFee,
                    formattedTotal: techFeeDetails.formattedTotal
                };
            }

            log.debug('PAYMENT_GATEWAY', `Tech fee message: ${JSON.stringify(techFeeMessage)}`);

            // Format message for specific channel
            const formattedMessage = viewUtils.getMessageForChannel(techFeeMessage, channel, displayType);

            // For RESTlet/API channels, add tech fee data to response
            if (channel === 'restlet' || channel === 'api') {
                if (formattedMessage) {
                    formattedMessage.techFee = techFeeMessage.techFee;
                }
                return formattedMessage;
            }

            // For UI channels (suitelet, form, portal), return HTML string
            return formattedMessage;

        } catch (error) {
            log.error('PAYMENT_GATEWAY', `Error getting tech fee message: ${error.message}`);
            log.error('PAYMENT_GATEWAY', `Stack: ${error.stack}`);
            return null;
        }
    }
    function AddMessagetoPortalForm(params, serverWidget) {
        try{
            const {form, buildingPara, invoiceTypePara} = params;
            log.debug('PAYMENT_GATEWAY', 'Adding tech fee message to portal form: '+ buildingPara + " "+ invoiceTypePara);
            log.debug('Start Message Display')
            const techFeeBanner = form.addField({
                id: 'custpage_tech_fee_banner',
                type: serverWidget.FieldType.INLINEHTML,
                label: 'Tech Fee Information',
                container: 'custpage_pg_filterby'
            });
            techFeeBanner.updateDisplayType({
                displayType: serverWidget.FieldDisplayType.INLINE
            });
            // Get tech fee message text using payment gateway module
            if (buildingPara && invoiceTypePara) {
                const techFeeBannerText = getTechFeeMessage({
                    buildingId: parseInt(buildingPara),
                    invoiceTypeId: parseInt(invoiceTypePara),
                    channel: 'form',
                    displayType: 'badge',
                });
                if (techFeeBannerText) {
                    techFeeBanner.defaultValue = techFeeBannerText;
                }
            }
            return form;

        } catch (error) {
            log.error('PAYMENT_GATEWAY', `Error Adding message: ${error.message}`);
            log.error('PAYMENT_GATEWAY', `Stack: ${error.stack}`);
            return null;
        }
    }
    function getHtmlMessage(params) {
        try{
            const {buildingId, invoiceTypeId} = params;
                const techFeeBannerHtml = getTechFeeMessage({
                    buildingId: parseInt(buildingId),
                    invoiceTypeId: parseInt(invoiceTypeId),
                    channel: 'form',
                    displayType: 'badge'
                });
                log.debug('PAYMENT_GATEWAY', `Tech fee banner HTML: ${techFeeBannerHtml}`);
            return techFeeBannerHtml;

        } catch (error) {
            log.error('PAYMENT_GATEWAY', `Error getHtmlMessage : ${error.message}`);
            log.error('PAYMENT_GATEWAY', `Stack: ${error.stack}`);
            return null;
        }
    }

    return {
        createPaymentOrder:createPaymentOrder,
        checkPaymentStatus:checkPaymentStatus,
        processSuccessfulPayment:processSuccessfulPayment,
        processPayment:processPayment,
        displayMaintenancePage:displayMaintenancePage,
        getTechFeeMessage:getTechFeeMessage,
        AddMessagetoPortalForm:AddMessagetoPortalForm,
        getHtmlMessage:getHtmlMessage
    };
});