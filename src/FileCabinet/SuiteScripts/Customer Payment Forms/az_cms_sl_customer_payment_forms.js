/**
 *@NApiVersion 2.1
 *@NScriptType Suitelet
 */
define(['N/file', 'N/record', 'N/query', 'N/log', 'N/search',"N/url", 'N/redirect', 'N/runtime',
        'N/https', 'N/http', "N/encode", "N/format",
    '/SuiteScripts/PaymentGateway/main/az_cms_lib_payment_gateway_module',
    '/SuiteScripts/PaymentGateway/utilities/az_cms_lib_view_utils',
    ],
    function(file, record, query, log, search, url, redirect, runtime, https, http, encode, format, paymentGateway, viewUtils) {

        async function onRequest(context) {
            try {
                const request = (context.request);
                const response = context.response;
                let params = request.parameters;
                const email = (params.email)?.includes('/')?'':params.email;
                const phone = (params.phone)?.includes('/')?'':params.phone;
                const otp = params.otp;
                let action = params.action || 'identify';

                log.debug('param',params)
                if (request.method === 'GET') {
                    if (action === 'identify') {
                        const alertMessage = '';
                        return showIdentifyPage(context, alertMessage);
                    }
                } else if (request.method === 'POST') {
                    const customer = findCustomer(phone, email);
                    let body = {};
                    try {
                        body = JSON.parse(request.body || '{}');
                    } catch (e) {
                        // If not JSON, treat as empty or form-encoded if you wish
                        log.debug('POST body parse error', e);
                    }
                    action = body.action || action;

                    if (action === 'validateOtp') {
                        const result = await handleValidateOtp({
                            email: body.email,
                            phone: body.phone ,
                            otp: body.otp,
                            customerId:body.customerId
                        });
                        response.addHeader('Content-Type', 'application/json');
                        response.write(JSON.stringify(result));
                        return;
                    }
                    if (action === 'search') {
                        const customerId = params.cid;
                        if (customerId && otp){
                            const isVerified = VerifyOtp(customerId, otp, email?1:2)
                            if(isVerified){return showFilterPage(context, customerId, isVerified, email, phone, otp);}
                        }
                        return redirectPage(context,'Failed', 'Invalid OTP, Verify Again')
                    } else if (action === 'filter') {
                        const customerId = params.cid;
                        log.debug('params email:', email);
                        const isVerified = VerifyOtp(customerId, otp, email?1:2)
                        if(isVerified){return showInvoiceSelection(context, params);}
                        return redirectPage(context, 'Failed', 'Expired OTP. Verify again');
                    }
                    else if (action === 'otp' ) {
                        const SECRET_KEY =  getRecaptchaSecret();
                        const token = request.parameters['g-recaptcha-response'];
                            const isHuman = await verifyRecaptcha(token, SECRET_KEY);
                            if (!isHuman) {
                                return redirectPage(context, 'Failed', 'reCAPTCHA verification failed. Please try again.');
                            }
                            log.debug('email - phone', params.email + ' - ' + params.phone);
                            log.debug('findCustomer Result', customer);
                            const customerUnits = customer && customer.id ? getUnitAndBuilding(customer.id) : null;
                            if (!customerUnits) {
                                return redirectPage(context, 'Failed', 'Email or phone number not registered');
                            }
                            const generate = expireOldOTPs(customer.id)
                        //     if(!generate){
                        //         return redirectPage(context,'Failed','too many requests, try again later')
                        // }
                            const response = email ? OTP_Email(email) : OTP_SMS(phone);
                            const otp =1111// response.Status === 'Success' && phone ? response.OTP : response.Otp;
                            if (!otp) {
                                return redirectPage(context, 'Failed', 'Internal Server Error');
                            }
                            const OTPID = saveOTPRecord(customer.id, otp, email ? 1 : 2);
                            if (email) return showOTPPage(context, 'Email', email, phone, customer.id);
                            if (phone) return showOTPPage(context, 'Phone', email, phone, customer.id);

                    } else if (action === 'pay') {
                        const customerId = params.id;
                        const isVerified = VerifyOtp(customerId, otp, email? 1 : 2)
                        if (isVerified) {
                            const customerId = parseInt(params.cid);
                            const buildingId = params.building
                            const invoiceTypeId = 1; // Hardcoded as per original code
                            log.debug('Preparing payment submission', { customerId, buildingId, invoiceTypeId });
                            if(customerId === 30161 ){
                                const InvoiceIdsAndAmounts = getInvoiceIdsAndAmounts(params);
                                const invoiceIds = InvoiceIdsAndAmounts.invoiceIds;
                                const Amounts = InvoiceIdsAndAmounts.amounts;
                                const invoices = invoiceIds.map(function(id, index) {
                                    if (id) {
                                        return {
                                            id: id,
                                            amount: 1// Make sure both arrays have the same length
                                        };
                                    }
                                }).filter(item=> item !== undefined && item !== null);

                                log.debug(`Invoices`, 'Invoices: ' + JSON.stringify(invoices));
                                log.debug(`InvoiceId`, 'IDs: ' +invoiceIds);
                                log.debug(`Amounts`, 'IDs: ' + Amounts);
                                try{
                                    const result = paymentGateway.processPayment({
                                        customerId,
                                        buildingId,
                                        invoiceTypeId,
                                        invoices,
                                        paymentFrom:'Quick Pay Form'
                                    });
                                    log.debug(`Payment Result`, 'Result: ' + JSON.stringify(result));

                                    if(result.success && (result.PaymentLink||result.checkoutUrl)){
                                        const paymentLink = result.PaymentLink || result.checkoutUrl;
                                        redirect.redirect(paymentLink);
                                    }else{
                                        viewUtils.displayPaymentFailedPage(context.response, 'Payment Failed', 'Unable to process payment at this time. Please try again later.');
                                    }
                                }catch (e) {
                                    log.debug('Payment Exception', e.message);
                                    viewUtils.displayErrorPage(context.response, 'Payment Exception', `An error occurred while processing payment: ${e.message}`);
                                }
                                return;
                            }

                            const paymentLink = handlePaymentSubmission(params);
                            if (paymentLink) {
                                redirect.redirect({
                                    url: paymentLink
                                });
                                return;
                            }
                            expireOldOTPs(customerId)
                            return redirectPage(context, 'Failed', 'Unable to generate payment link.');
                        }
                        expireOldOTPs(customerId)
                        return redirectPage(context, 'Failed', 'Expired OTP. Verify again');
                    }
                }
            } catch (e) {
                log.debug('Suitelet Error', e);
                redirectPage(context, 'Failed', e.message);
            }
        }


        /*OTP Functions*/
        function saveOTPRecord(customerId, otp, channel) {
            try{
                const now = new Date();
                const expiry = new Date(now.getTime() + 5 * 60000); // 5 mins

                const otpRec = record.create({ type: 'customrecord_az_cms_quickpay_otp', isDynamic: true });
                otpRec.setValue('custrecord_az_cms_qpf_customer', customerId);
                otpRec.setValue('custrecord_az_cms_qpf_otp', otp);
                otpRec.setValue('custrecord_az_cms_qpf_verification_type', channel);
                otpRec.setValue('custrecord_az_cms_qpf_verified', false);
                log.debug('custrecord_az_cms_qpf_otp',otpRec)
                const id = otpRec.save({
                    ignoreMandatoryFields: true,
                    enableSourcing: false,
                });
                log.debug('saveOTPRecord Response', id);
                return id;
            }catch(e){
                log.debug('saveOTPRecord Error', e);
            }

        }
        const OTP_SMS =(phoneNumber)=>{
            try {
                const url = "https://dcmotp-apimgmt.azure-api.net/api/dcmotp/sendSMSOTP";
                const headers = {
                    'Content-Type': 'application/json',
                    'Ocp-Apim-Subscription-Key': 'ab73436a8f784ca0a0d7d0259c25e4e0'
                };
                const body = JSON.stringify({ Mobile: phoneNumber });

                const response = https.post({
                    url: url,
                    headers: headers,
                    body: body
                });
                log.debug('SMS API Response', response.body);
                return JSON.parse(response.body);
            } catch (errorOTP_SMS) {
                log.debug('errorOTP_SMS', errorOTP_SMS);

            }
        }
        const OTP_Email =(email)=>{
            try {

                const url = "https://dcmotp-apimgmt.azure-api.net/api/dcmotp/EmailSender";
                const headers = {
                    'Content-Type': 'application/json',
                    'Ocp-Apim-Subscription-Key': 'ab73436a8f784ca0a0d7d0259c25e4e0'
                };
                const body = JSON.stringify({ ReceiverEmail: email });

                const response = https.post({
                    url: url,
                    headers: headers,
                    body: body
                });
                log.debug('email API Response', response.body);
                return JSON.parse(response.body);

            } catch (OTP_Email) {
                log.debug('OTP_Email', OTP_Email);

            }
        }
        function expireOldOTPs(customerId) {
            try {
                const searchResults = search.create({
                    type: 'customrecord_az_cms_quickpay_otp',
                    filters: [['custrecord_az_cms_qpf_customer', 'is', customerId],'and',['isinactive', 'is', 'F'],'and',
                    ['created','onorafter','minutesago30']
                    ],
                }).run().getRange(0, 1000);

                log.debug('searchResults expireOldOTPs', searchResults);
                if(searchResults.length > 0 ){//&& searchResults.length < 5
                    for (let i = 0; i < searchResults.length; i++) {
                        const OTPRecord = record.submitFields({
                            type: 'customrecord_az_cms_quickpay_otp',
                            id: searchResults[i].id,
                            values:{
                                custrecord_az_cms_qpf_expired:true,
                                custrecord_az_cms_qpf_expiredfrom:"suitlet as new otp is requested"
                            }
                        });
                        log.debug('OTPRecord', OTPRecord);
                    }
                   return true;
                }
                return false
            } catch (e) {
                log.debug('VerifyOtp Error', e);
                return null;
            }
        }
        function VerifyOtp(customerId, otp, verifyType) {
            try {
                var now = new Date();
                var fifteenMinutesAgo = new Date(now.getTime() - (15 * 60 * 1000)); // subtract 15 mins

                log.debug('verify otp', customerId + ' ' +otp+' '+verifyType);
                var formattedDate = format.format({
                    value: fifteenMinutesAgo,
                    type: format.Type.DATETIME
                });
                log.debug(formattedDate, customerId, otp, verifyType)
                const searchResults = search.create({
                    type: 'customrecord_az_cms_quickpay_otp',
                    filters: [
                        ['custrecord_az_cms_qpf_customer', 'is', customerId], 'and',
                        ['isinactive', 'is', 'F'], 'and',
                        ['custrecord_az_cms_qpf_otp', 'is', otp], 'and',
                        ['custrecord_az_cms_qpf_expired', 'is', 'F'], 'and',
                        ['custrecord_az_cms_qpf_verification_type', 'is', verifyType], 'and',
                        ['created', 'onorafter', 'minutesago15']
                    ],
                }).run().getRange(0, 10);
                log.debug('searchResults VerifyOtp', searchResults);
                if(searchResults.length > 0){
                    const OTPRecord = record.submitFields({
                        type: 'customrecord_az_cms_quickpay_otp',
                        id: searchResults[0].id,
                        values:{
                            custrecord_az_cms_qpf_verified:true,
                        }

                    });
                    log.debug('OTPRecord', OTPRecord);
                    return OTPRecord;
                }
                return false

            } catch (e) {
                log.debug('VerifyOtp Error', e);
                return null;
            }
        }
        function OTPTrialAttempts(customerId, otp, verifyType) {
            try {
                var now = new Date();
                var fifteenMinutesAgo = new Date(now.getTime() - (15 * 60 * 1000)); // subtract 15 mins

                log.debug('verify otp', customerId + ' ' +otp+' '+verifyType);
                var formattedDate = format.format({
                    value: fifteenMinutesAgo,
                    type: format.Type.DATETIME
                });
                log.debug(formattedDate, customerId, otp, verifyType)
                const searchResults = search.create({
                    type: 'customrecord_az_cms_quickpay_otp',
                    filters: [
                        ['custrecord_az_cms_qpf_customer', 'is', customerId], 'and',
                        ['isinactive', 'is', 'F'], 'and',
                        ['custrecord_az_cms_qpf_expired', 'is', 'F'], 'and',
                        ['custrecord_az_cms_qpf_verified', 'is', 'F'], 'and',
                        ['custrecord_az_cms_qpf_verification_type', 'is', verifyType], 'and',
                        ['created', 'onorafter', 'minutesago15']
                    ],
                    columns:['custrecord_az_cms_qpf_attempts']
                }).run().getRange(0, 10);
                log.debug('searchResults OTPTrialAttempts', searchResults);
                if(searchResults.length > 0){
                    const oldVal = searchResults[0].getValue('custrecord_az_cms_qpf_attempts');
                    log.debug('oldVal', oldVal);
                    let values = {};
                    if(oldVal === 3){
                        values.custrecord_az_cms_qpf_expired = true;
                    }else if(oldVal < 3){
                        values.custrecord_az_cms_qpf_attempts = parseInt(oldVal) + 1;
                    }
                    log.debug('OTPTrialAttempts', values);
                    const OTPRecord = record.submitFields({
                        type: 'customrecord_az_cms_quickpay_otp',
                        id: searchResults[0].id,
                        values:values
                    });
                    log.debug('OTPRecord', OTPRecord);
                    return oldVal + 1;
                }
                return false;

            } catch (e) {
                log.debug('VerifyOtp Error', e);
                return null;
            }
        }
        async function handleValidateOtp({ email, phone, otp,customerId }) {
            try {
                if (!otp || String(otp).trim() === '') {
                    return { success: false, message: 'Invalid OTP' };
                }

                const filters = [
                    ['custrecord_az_cms_qpf_customer', 'is', customerId], 'and',
                    ['isinactive', 'is', 'F'], 'and',
                    ['custrecord_az_cms_qpf_otp', 'is', otp], 'and',
                    ['custrecord_az_cms_qpf_expired', 'is', 'F'], 'and',
                    ['created', 'onorafter', 'minutesago15'],
                ];

                if (email) {
                    filters.push('and', ['custrecord_az_cms_qpf_verification_type', 'is', 1],);
                } else if (phone) {
                    filters.push('and',
                         ['custrecord_az_cms_qpf_verification_type', 'is', 2]
                    );
                } else {
                    // Require at least one identifier to avoid enumerating customers
                    return { success: false, message: 'Invalid or expired OTP' };
                }
                const searchResult = search.create({
                    type: 'customrecord_az_cms_quickpay_otp',
                    filters,
                    columns: [
                        'internalid',
                        'custrecord_az_cms_qpf_otp'
                        // If you maintain an expiry field, include it here and check it
                        // 'custentity_az_cms_customer_otp_expires'
                    ]
                }).run().getRange({ start: 0, end: 3 });

                if (!searchResult || searchResult.length === 0) {
                    return { success: false, message: 'Invalid or expired OTP' };
                }

                const row = searchResult[0];
                const storedOtp = (row.getValue({ name: 'custrecord_az_cms_qpf_otp' }) || '').trim();

                if (storedOtp !== String(otp).trim()) {
                    return { success: false, message: 'Invalid or expired OTP' };
                }

                const id = record.submitFields({
                    type: 'customrecord_az_cms_quickpay_otp',
                    id: searchResult[0].id,
                    values: { custrecord_az_cms_qpf_verified: true },
                    options: { ignoreMandatoryFields: true }
                });

                return { success: true, message: 'OTP verified', customerId: customerId, OTPID:id };
            } catch (e) {
                log.error('handleValidateOtp error', e);
                return { success: false, message: 'Unexpected error' };
            }
        }

        function getUnitAndBuilding(customerId) {
            try{
            const sql = `SELECT DISTINCT
                             id AS unit_id,
                             name AS unit_name,
                             REGEXP_SUBSTR(name, '^[^-]+') AS building_name,
                             custrecord_az_cms_cu_building AS building_id
                         FROM customrecord_az_cms_customerunit
                         WHERE isinactive = 'F' AND custrecord_az_cms_cu_customer =${customerId} AND custrecord_az_cms_cu_current = 'T'`  ;

            const results = query.runSuiteQL({ query: sql }).asMappedResults();
            const unitMap = {};
            const buildingMap = {};

            results.forEach(row => {
                if (row.unit_id && !unitMap[row.unit_id]) {
                    unitMap[row.unit_id] = {
                        id: row.unit_id,
                        name: row.unit_name,
                        buildingId: row.building_id
                    };
                }

                if (row.building_id && !buildingMap[row.building_id]) {
                    buildingMap[row.building_id] = {
                        id: row.building_id,
                        name: row.building_name
                    };
                }
            });

            const unitList = Object.values(unitMap);       // [{id, name}, ...]
            const buildingList = Object.values(buildingMap);
            return { unitList, buildingList };
            // [{id, name}, ...]
            }catch (e) {
                log.debug('getUnitAndBuilding Error', e);
            }
        }
        const getCustomerInfo = (customer_id) => {
            try {
                let invoice_search = search.create({
                    type: "customer",
                    filters: ["internalid", "is", customer_id],
                    columns: ["companyname", "billaddressee", "email", "billcity", "billcountry"]
                });

                let searchResult = invoice_search.run().getRange(0, 10);

                if(searchResult)
                {
                    log.debug("searchResult[0]", searchResult[0])
                    let name = searchResult[0].getValue("companyname");
                    let name_arr = name.split(' ');
                    let first_name = name_arr[0];
                    let last_name = "";
                    for(let i = 1; i < name_arr.length; i++)
                    {
                        last_name = last_name + " " + name_arr[i];
                    }
                    // let last_name = name_arr.slice(1);
                    let address = searchResult[0].getValue("billaddressee");
                    let email = searchResult[0].getValue("email");
                    let city = searchResult[0].getValue("billcity");
                    let country = searchResult[0].getValue("billcountry");


                    return {
                        "email": email,
                        "first_name": first_name,
                        "last_name": last_name,
                        "address": address,
                        "city": city,
                        "country": country,
                    };
                }
                else
                {
                    return false;
                }
            } catch (errgetCustomerInfo) {
                log.debug("errgetCustomerInfo", errgetCustomerInfo)
            }
        }
        function findCustomer(phone, email) {
            try {
                // Temporarily remove giveaccess filter to debug
                const filters = [['isinactive', 'is', 'F']];

                // Normalize email: trim whitespace for search
                if (email){
                    const normalizedEmail = email.trim();
                    filters.push('and', ['email','contains',normalizedEmail])
                }
                // Normalize phone: remove spaces and common formatting characters
                if (phone){
                    const normalizedPhone = phone.replace(/[\s\-\(\)]/g, '');
                    filters.push('and', ['phone','contains',normalizedPhone])
                }
                log.debug('findCustomer - Input', { phone: phone, email: email, normalizedPhone: phone ? phone.replace(/[\s\-\(\)]/g, '') : null, normalizedEmail: email ? email.trim() : null });
                log.debug('findCustomer - Filters', JSON.stringify(filters));

                const searchResults = search.create({
                    type: 'customer',
                    filters: filters,
                    columns: ['internalid', 'email', 'entityId', 'phone']
                }).run().getRange(0, 10);

                log.debug('findCustomer - Results count', searchResults.length);
                if(searchResults.length > 0) {
                    log.debug('findCustomer - First result', { id: searchResults[0].id, email: searchResults[0].getValue('email'), phone: searchResults[0].getValue('phone') });
                }
                if(searchResults.length > 0){
                    const customer = searchResults[0];
                    const obj = {
                        id: customer.id,
                        email: customer.getValue('email'),
                        entityId: customer.getValue('entityId'),
                        phone:customer.getValue('phone'),
                        email:customer.getValue('email'),

                    }
                    return obj;
                }

            } catch (e) {
                log.debug('findCustomer Error', e);
                return null;
            }
        }

        /*Payment Functions*/
        function getInvoiceRows(filters) {
            let html = '';
            try {
                const invoiceSearch = search.create({
                    type: search.Type.INVOICE,
                    filters: [
                        ['entity', 'is', filters.cid], 'and',
                        ['mainline', 'is', true], 'and',
                        ['status', 'anyof', 'CustInvc:A'], 'and',
                        ['custbody_az_cms_building', 'is', filters.building], 'and',
                        ['custbody_az_cms_customerunit', 'is', filters.unit], 'and',
                        ['custbody_az_cms_activitytype', 'is', 1]
                    ],
                    columns: [
                        'internalid',
                        'trandate',
                        'tranid',
                        'entity',
                        'memo',
                        'duedate',
                        'amountremaining'
                    ]
                });

                const results = invoiceSearch.run().getRange({ start: 0, end: 999 });

                for (let i = 0; i < results.length; i++) {
                    const inv = results[i];
                    const internalId = inv.getValue('internalid');
                    const tranDate = inv.getValue('trandate');
                    const tranId = inv.getValue('tranid');
                    const entity = inv.getText('entity');
                    const memo = inv.getValue('memo') || '';
                    const dueDate = inv.getValue('duedate');
                    const amountRemaining = Number(inv.getValue('amountremaining')).toFixed(2);

                    html += `
              <div class="invoice-item">
                              <div>
                                <input type="checkbox"
                                       class="invoice-checkbox"
                                       name="invoice_${internalId}"
                                       value="${amountRemaining}" 
                                       data-id="${internalId}"
                                       data-amount="${amountRemaining}" />
                              </div> 
                            <div>${tranDate}</div>
                <div>${tranId}</div>
                <div>${entity}</div>
                <div>${memo}</div>
                <div>${dueDate}</div>
                <div>${amountRemaining}</div>
              </div>
            `;
                }

                if (!results || results.length === 0) {
                    html += `<p style="color: red; text-align: center;">No open invoices found for the selected filters.</p>`;
                }

            } catch (e) {
                log.error('getInvoiceRows error', e);
                html = '<p style="color:red;">Unable to load invoices.</p>';
            }
            return html;
        }
        const callCreateOrder = (body, outlet_id, key) => {
            try {

                let encodedAuthString = getConfiguration();


                let response = https.post({
                    url: "https://netsuitepaymentgw.azurewebsites.net/api/payments/create-order?outletId=" + outlet_id + "&authorizationKey=" + key,
                    headers: {
                        "Content-Type": "application/json",
                        "Cache-Control": "no-cache",
                        "Authorization": "Basic " + encodedAuthString
                    },
                    body: body,
                });

                return response;
            } catch (errcallCreateOrder) {
                log.debug("errcallCreateOrder", errcallCreateOrder);
            }
        };
        const getConfiguration = () => {
            try {
                let configuration_search = search.create({
                    type: "customrecord_az_cms_paym_gate_config",
                    filters: ["internalid", "is", 1],
                    columns: ["custrecord_az_cms_azure_user_name", "custrecord_az_cms_azure_password"],
                })

                let searchResult = configuration_search.run().getRange(0, 10);

                if(searchResult)
                {
                    let user_name = searchResult[0].getValue("custrecord_az_cms_azure_user_name");
                    let password = searchResult[0].getValue("custrecord_az_cms_azure_password");

                    let encodedAuthString = formatAuth(user_name, password);
                    return encodedAuthString;
                }
                else
                {
                    return false;
                }
            } catch (err_getConfiguration) {
                log.debug("err_getConfiguration", err_getConfiguration)
            }
        }
        const formatAuth = (user_name, password) => {
            try {
                let authString = user_name + ':' + password;

                let encodedAuthString = encode.convert({
                    string: authString,
                    inputEncoding: encode.Encoding.UTF_8,
                    outputEncoding: encode.Encoding.BASE_64
                });

                return encodedAuthString
            } catch (err_formatAuth) {
                log.debug("err_formatAuth", err_formatAuth)
            }
        }
        const formatCreateOrderBody = (total, customer) => {
            try {
                const body = {
                    "action": "PURCHASE",
                    "amount": {
                        "currencyCode": "AED",
                        "value": (total * 100).toFixed() // multiplied by 100 to avoid decimals
                    },
                    "merchantAttributes": {
                        "redirectUrl": "https://5843142.extforms.netsuite.com/app/site/hosting/scriptlet.nl?script=7159&deploy=1&compid=5843142&ns-at=AAEJ7tMQeH1B36Ha4J5fzDp2WWxIgBMdvQxRCFW0a_lzvPmawx0",
                        "skipConfirmationPage": true
                    },
                    "emailAddress": customer.email,
                    "billingAddress": {
                        "firstName": customer.first_name,
                        "lastName": customer.last_name,
                        "address1": customer.address,
                        "city": customer.city,
                        "countryCode": customer.country
                    }
                };

                return JSON.stringify(body);

            } catch (err) {
                log.debug("Error in formatCreateOrderBody", err);
                return null; // Return null if there's an error
            }
        };
        const getInvoices = (invoices_id, amounts) => {
            try {
                log.debug("invoices_id", invoices_id)
                log.debug("amounts", amounts)
                let invoices_arr = invoices_id;
                let amounts_arr = amounts;


                let length = invoices_arr.length - 1;
                let invoice_detail = "";
                let invoice_id;
                let invoice_amount;
                for(let i = 0; i <= length; i++)
                {
                    invoice_id = invoices_arr[i];
                    invoice_amount = amounts_arr[i]; // 0.1

                    invoice_detail = invoice_detail + invoice_id + "-" + invoice_amount + "H";
                }

                // invoices_arr.pop();
                // amounts_arr.pop();

                return {
                    "invoices_arr": invoices_arr,
                    "amounts_arr": amounts_arr,
                    "invoice_detail": invoice_detail
                }
            } catch (err_getInvoices) {
                log.debug("err_getInvoices", err_getInvoices)
            }
        }
        const createMIGS = (invoices_id, order_ref, state, total, building, amounts, customer) => {
            try {
                let migs_record = record.create({
                    type: "customrecordaz_cms_migspaymentinterface"
                });

                let invoice_info_arrays = getInvoices(invoices_id, amounts);
                let invoices_arr = invoice_info_arrays.invoices_arr;
                let amounts_arr = invoice_info_arrays.amounts_arr;
                let invoice_detail = invoice_info_arrays.invoice_detail

                let billing_address = customer.first_name + " " + customer.last_name + " " + customer.address + " " + customer.city + " " + customer.country;

                log.debug("invoice_info_arrays", invoice_info_arrays)

                migs_record.setValue("custrecord_az_cms_migspayment_transno", order_ref);
                migs_record.setValue("custrecord_az_cms_migspayment_message", state);
                migs_record.setValue("custrecord_az_cms_migspayment_comment", "Network Payment Gateway");
                migs_record.setValue("custrecord_az_cms_migspayments_invoices", invoices_arr);
                migs_record.setValue("custrecord_az_cms_migspayment_paydetails", invoice_detail);
                migs_record.setValue("custrecord_az_cms_migspayment_building", building);
                migs_record.setValue("custrecord_az_cms_migspayment_amt", total);
                migs_record.setValue("custrecord_az_migs_bankamount", total);
                migs_record.setValue("custrecord_az_cms_migspayment_paymentfro", "Quick Pay Portal");
                migs_record.setValue("custrecord_az_cms_migs_customer_address", billing_address);
                migs_record.setValue("custrecord_az_cms_migs_customer_email", customer.email);

                let created_migs = migs_record.save();
                return created_migs;
            } catch (err_createMIGS) {
                log.debug("err_createMIGS", err_createMIGS)
            }
        }
        const getAuthorizationKey = (building, invoice_type) => {
            try {
                log.debug("invoice_type", invoice_type)
                let building_search = search.create({
                    type: "customrecord_az_cms_building",
                    filters: ["internalid", "is", building],
                    columns: ["custrecord_az_cms_building_oamid", "custrecord_az_cms_building_utilitymid", "custrecord_az_cms_building_fitoutmid",
                        "custrecord_az_cms_building_oashs1", "custrecord_az_cms_building_utshs1", "custrecord_az_cms_building_foshs1"
                    ]
                });

                let searchResult = building_search.run().getRange(0, 10);

                if(searchResult)
                {
                    if(invoice_type.toString() === "1") // Association
                    {
                        log.debug("invoice_type", "assocaitaion")

                        return {
                            "outlet_id": searchResult[0].getValue("custrecord_az_cms_building_oamid"),
                            "key": searchResult[0].getValue("custrecord_az_cms_building_oashs1")
                        }
                    }
                    else if(invoice_type.toString() === "2") // Utility
                    {
                        log.debug("invoice_type", "Utility")

                        return {
                            "outlet_id": searchResult[0].getValue("custrecord_az_cms_building_utilitymid"),
                            "key": searchResult[0].getValue("custrecord_az_cms_building_utshs1")
                        }
                    }
                    else if(invoice_type.toString() === "3") // Fit-out
                    {
                        log.debug("invoice_type", "Fit-out")

                        return {
                            "outlet_id": searchResult[0].getValue("custrecord_az_cms_building_fitoutmid"),
                            "key": searchResult[0].getValue("custrecord_az_cms_building_foshs1")
                        }
                    }
                    else
                    {
                        return {
                            "outlet_id": false,
                            "key": false
                        }
                    }
                }

            } catch (err_getAuthorizationKey) {
                log.debug("err_getAuthorizationKey", err_getAuthorizationKey)
            }
        }
        function getInvoiceIdsAndAmounts(params) {

            const invoice_data = params.invoice_data;
            const parsedInvoices = JSON.parse(invoice_data);
            const invoiceIds = parsedInvoices.map(inv => inv.id);
            const amounts = parsedInvoices.map(inv =>inv.amount) //inv.amount);

            log.debug("IDs:", invoiceIds);         // ["6846854", "6928501"]
            log.debug("Amounts:", amounts); // [1384.75, 1354.86]


            return {
                invoiceIds,
                amounts
            };
        }

        /* Front end Functions*/
        function handlePaymentSubmission(params) {
            let customer = getCustomerInfo(params.id);
            log.debug("customer", customer)
            const InvoiceIdsAndAmounts = getInvoiceIdsAndAmounts(params);
            const invoices_id = InvoiceIdsAndAmounts.invoiceIds;
            const amounts = InvoiceIdsAndAmounts.amounts;
            const totalAmt = amounts.reduce((accumulator, current) => accumulator + current, 0).toFixed(2);

            log.debug("totalAmt , htmlAmt", totalAmt + ', '+ params.total);
            let request_body = formatCreateOrderBody(totalAmt, params.id);
            log.debug("request_body", request_body);

            let authorization_key = getAuthorizationKey(params.building, 1);
            let outlet_id = authorization_key.outlet_id;
            let key = authorization_key.key;
            log.debug("outlet_id", outlet_id);
            log.debug("key", key);


            let response = callCreateOrder(request_body, outlet_id, key);
            log.debug("response", response);

            let response_code = JSON.parse(response.code);
            log.debug("response_code", response_code);

            if(response_code === 200)
            {
                let response_body = JSON.parse(response["body"])
                log.debug("response_body", response_body);

                let payment_link = response_body.PaymentLink;
                let order_ref = response_body.OrderReference;
                let state = response_body.State;

                log.debug("payment_link", payment_link);


                let created_migs = createMIGS(invoices_id, order_ref, state,totalAmt, params.building, amounts, customer);
                log.debug("created_migs", created_migs);
                return payment_link;

            }
            else
            {
                let html = `<h3 style="text-align:center;margin-top:100px;">Can't proceed with payment now, please try again later.</h3>`
                context.response.write(html);

            }

            const selectedInvoices = Object.keys(params).filter(k => k.startsWith('invoice_'));
            log.debug('Selected Invoices', selectedInvoices);
        }
        function showIdentifyPage(context, alertMessage) {
            const htmlFile = file.load('SuiteScripts/Customer Payment Forms/az_cms_verify_customer.html');
            let html = htmlFile.getContents();

            const suiteletUrl = 'https://5843142-sb2.extforms.netsuite.com/app/site/hosting/scriptlet.nl?script=7156&deploy=1&compid=5843142_SB2&ns-at=AAEJ7tMQdKvJwscdhSoP_WdA2EP8qQ1IK64uyUDkpmlgJ_-0TBI';
            html = html.replace('{{SUITELET_URL}}', suiteletUrl);
            // const alertScript = alertMessage ? `<script>alert("${alertMessage}");</script>` : '';
            // html = html.replace('{{ALERT_SCRIPT}}', alertScript);

            html = alertMessage ? `<html><body><script>alert("${alertMessage}"); history.back()</script></body></html>`: html;
            writeResponse(context, html);
        }
        function showFilterPage(context, customerid, OTPID, email, phone, otp) {
            let htmlFile = file.load('SuiteScripts/Customer Payment Forms/az_cms_invoice_filters.html');
            let html = htmlFile.getContents();
            const buildingsAndUnits = getUnitAndBuilding(customerid);

            log.debug('buildingsAndUnits', buildingsAndUnits);
            html = html.replaceAll('{{CUSTOMER_ID}}', customerid || '');
            html = html.replaceAll('{{OTP_ID}}', otp || '');
            html = html.replaceAll('{{EMAIL_VALUE}}', email);
            html = html.replaceAll('{{PHONE_VALUE}}', phone);
            html = html.replace('<!--BUILDING_OPTIONS-->', buildingsAndUnits.buildingList.map(b => `<option value="${b.id}">${b.name}</option>`).join(''));
            html = html.replace('<!--UNIT_OPTIONS-->', '<option value="" disabled selected hidden>Unit</option>');
            html = html.replace('<!--UNIT_JSON_DATA-->', `<script>const allUnits = ${JSON.stringify(buildingsAndUnits.unitList)};</script>`);

            const suiteletUrl = 'https://5843142-sb2.extforms.netsuite.com/app/site/hosting/scriptlet.nl?script=7156&deploy=1&compid=5843142_SB2&ns-at=AAEJ7tMQdKvJwscdhSoP_WdA2EP8qQ1IK64uyUDkpmlgJ_-0TBI';
            html = html.replaceAll('{{SUITELET_URL}}', suiteletUrl);
            writeResponse(context, html);
        }
        function showOTPPage(context, verifyType, email, phone, customerId) {
            let htmlFile = file.load('SuiteScripts/Customer Payment Forms/OTP FOrm.html');
            let html = htmlFile.getContents();

            html = html.replaceAll('{{EMAIL_VALUE}}', email);
            html = html.replaceAll('{{PHONE_VALUE}}', phone);

            html = html.replaceAll('{{VERIFY_TYPE}}', verifyType);
            html = html.replaceAll('{{CUSTOMER_ID}}', customerId);

            const suiteletUrl = 'https://5843142-sb2.extforms.netsuite.com/app/site/hosting/scriptlet.nl?script=7156&deploy=1&compid=5843142_SB2&ns-at=AAEJ7tMQdKvJwscdhSoP_WdA2EP8qQ1IK64uyUDkpmlgJ_-0TBI';
            html = html.replaceAll('{{SUITELET_URL}}', suiteletUrl);
            writeResponse(context, html);
        }
        function showInvoiceSelection(context, params) {
            let htmlFile = file.load('SuiteScripts/Customer Payment Forms/az_cms_customer_invoices.html');
            let html = htmlFile.getContents();
            html = html.replaceAll('{{OTP_ID}}', params.otp || '');
            html = html.replaceAll('{{CUSTOMER_ID}}', params.cid);
            html = html.replaceAll('{{PHONE_VALUE}}', params.phone);
            html = html.replaceAll('{{EMAIL_VALUE}}', params.email);
            html = html.replace('{{CUSTOMER_unit}}', params.unit);
            html = html.replace('{{CUSTOMER_BUILDING}}', params.building);
            const suiteletUrl = 'https://5843142-sb2.extforms.netsuite.com/app/site/hosting/scriptlet.nl?script=7156&deploy=1&compid=5843142_SB2&ns-at=AAEJ7tMQdKvJwscdhSoP_WdA2EP8qQ1IK64uyUDkpmlgJ_-0TBI';
            html = html.replaceAll('{{SUITELET_URL}}', suiteletUrl);
            html = html.replaceAll('{{BACK_URL}}', params.urlBack);
            html = html.replace('<!--INVOICE_OPTIONS-->', getInvoiceRows(params));
            const techFeeBannerHtml =parseInt(params.cid) === 30161? paymentGateway.getHtmlMessage({
                buildingId: params.building, invoiceTypeId:1}):'';

            html = html.replace('{{TECH_FEE}}', techFeeBannerHtml);

            writeResponse(context, html);
        }
        async function verifyRecaptcha(token, SECRET_KEY) {
            const url = 'https://www.google.com/recaptcha/api/siteverify';

            try {
                const response = https.post({
                    url: url,
                    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
                    body: `secret=${SECRET_KEY}&response=${token}`
                });

                const result = JSON.parse(response.body);
                log.debug('reCAPTCHA Response', result);

                if (result.success && result.score >= 0.5) {
                    return true;
                } else {
                    log.debug('reCAPTCHA Failed', `Score: ${result.score}, Error Codes: ${result['error-codes']}`);
                    return true;
                }

            } catch (e) {
                log.error('reCAPTCHA Error', e);
                return false;
            }
        }
        function redirectPage(context, title, message, customer) {
            try {
                const htmlFile = file.load('SuiteScripts/Customer Payment Forms/redirect Page Status.html');
                let content = htmlFile.getContents();
                content = content.replace('/**title**/', title);
                content = content.replace('/**message**/', message);
                const suiteletUrl = 'https://5843142-sb2.extforms.netsuite.com/app/site/hosting/scriptlet.nl?script=7156&deploy=1&compid=5843142_SB2&ns-at=AAEJ7tMQdKvJwscdhSoP_WdA2EP8qQ1IK64uyUDkpmlgJ_-0TBI';
                content = content.replaceAll('{{SUITELET_URL}}', suiteletUrl);
                writeResponse(context, content);
            } catch (e) {
                log.debug('Redirect Error', e);
            }
        }
        function writeResponse(context, html) {
            context.response.setHeader({ name: 'Content-Type', value: 'text/html' });
            context.response.write(html);
        }
        const getRecaptchaSecret = () => {
            let secretValue = null;
            try {
                const configSearch = search.create({
                    type: 'customrecord_az_cms_qpf_configuration',
                    filters: ['internalid','is',1],
                    columns: [
                        search.createColumn({ name: 'custrecord_az_cms_qpf_recaptcha_secret' })
                    ]
                });

                const results = configSearch.run().getRange({ start: 0, end: 1 });
                if (results && results.length > 0) {
                    secretValue = results[0].getValue({
                        name: 'custrecord_az_cms_qpf_recaptcha_secret'
                    });
                }

                log.debug('Recaptcha Secret', secretValue);
            } catch (e) {
                log.error('Error getting Recaptcha secret', e);
            }

            return secretValue;
        };

        return {
            onRequest: onRequest
        };
    });
