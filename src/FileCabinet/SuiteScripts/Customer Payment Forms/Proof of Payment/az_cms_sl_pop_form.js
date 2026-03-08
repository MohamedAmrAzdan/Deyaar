/**
 *@NApiVersion 2.1
 *@NScriptType Suitelet
 */
define([
    'N/file', 'N/record', 'N/query', 'N/log', 'N/search', 'N/url', 'N/redirect', 'N/runtime', 'N/https', 'N/http', 'N/encode', 'N/format', 'N/ui/serverWidget'
], function(file, record, query, log, search, url, redirect, runtime, https, http, encode, format, serverWidget) {

    let POP_CONFIG = {};
    let SUITELET_URL = '';


    function onRequest(context) {
        const request = (context.request);
        const response = context.response;
        let params = request.parameters;

        if (params.s) {
            try {
                const decoded = decodeState(params.s);
                params = {...decoded, action: params.action || decoded.action};
            } catch (e) {
                log.error('State Decode Error', e);
            }
        }

        POP_CONFIG = getPopConfiguration();
        log.debug('POP_CONFIG', POP_CONFIG);
        SUITELET_URL =POP_CONFIG.suiteletUrl;
        try {

            const email = (params.email)?.includes('/')?'':params.email;
            const phone = (params.phone)?.includes('/')?'':params.phone;
            const otp = params.otp;
            let action = params.action || 'identify';


            if (request.method === 'GET') {
                handleGetRequest(context, action, params);
            } else {
                handlePostRequest(context, action, params);
            }

        } catch (e) {
            log.debug('Suitelet Error', {
                error: e.message,
                stack: e.stack,
                action: params.action,
                parameters: params
            });
            showErrorPage(context, e);
        }
    }

    function handleGetRequest(context, action, params) {
        try {
            switch (action) {
                case 'identify':
                    showCustomerIdentification(context);
                    break;
                case 'step1':
                    showBuildingSelection(context, params);
                    break;
                case 'step2':
                    showCombinedInvoiceAndPOPForm(context, params);
                    //showInvoiceSelection(context, params);
                    break;
                // case 'step3':
                //     showProofOfPayment(context, params);
                //     break;
                case 'otp':
                    showOTPPage(context, params);
                    break;
                default:
                    showCustomerIdentification(context);
            }
        } catch (e) {
            log.debug('GET Request Error', {
                error: e.message,
                action: action,
                parameters: params
            });
            throw e;
        }
    }
    function handlePostRequest(context, action, params) {
        try {
            switch (action) {
                case 'otp':
                    handleOTPRequest(context, params);
                    break;
                case 'search':
                    handleSearchRequest(context, params);
                    break;
                case 'filter':
                    handleFilterRequest(context, params);
                    break;
                // case 'select':
                //     handleSelectionRequest(context, params);
                //     break;
                case 'submitInvoices':
                    handleUploadPOP(context, params);
                    break;
                case 'validateOtp':
                    handleValidateRequest(context, params);
                    break;
                default:
                    throw new Error('Invalid POST action: ' + action);
            }
        } catch (e) {
            log.debug('POST Request Error', {
                error: e.message,
                action: action,
                parameters: params
            });
            throw e;
        }
    }
    function DCM_AccessFile(requestId,FileId) {
        try {
            const DCM_API_BASE_URL = POP_CONFIG.dcmApiBaseUrl;//'https://dcmportal-staging-dcmportal-ggbtbdhufnavdjec.uaenorth-01.azurewebsites.net/api';

            // First, authenticate to get token
            const authResult = DCM_Authenticate();
            if (!authResult.success) {
                return {
                    success: false,
                    data: null,
                    message: 'Authentication failed: ' + authResult.message
                };
            }

            const url = DCM_API_BASE_URL + '/requests/' + requestId +'/files/'+FileId+'/access?includeBase64=true';

            const headers = {
                'Authorization': 'Bearer ' + authResult.token
            };

            const response = https.get({
                url: url,
                headers: headers
            });

            log.debug('DCM Retrieve Request Response', {
                code: response.code,
                body: response.body
            });

            if (response.code === 200) {
                const result = JSON.parse(response.body);
                return {
                    success: true,
                    data: result,
                    message: 'Request retrieved successfully'
                };
            } else {
                return {
                    success: false,
                    data: null,
                    message: 'Request retrieval failed: ' + response.body
                };
            }
        } catch (e) {
            log.debug('DCM_RetrieveRequest Error', e);
            return {
                success: false,
                data: null,
                message: 'Request retrieval error: ' + e.message
            };
        }
    }

    function DCM_Authenticate() {
        try {
            const DCM_API_BASE_URL =POP_CONFIG.dcmApiBaseUrl;//'https://dcmportal-staging-dcmportal-ggbtbdhufnavdjec.uaenorth-01.azurewebsites.net/api';
            const DCM_AUTH_USERNAME = POP_CONFIG.dcmAuthUsername//'pgdcm';
            const DCM_AUTH_PASSWORD = POP_CONFIG.dcmAuthPassword;//'RERQJTIwMzA='; // Base64 encoded
            const DCM_ADMIN_USERNAME =POP_CONFIG.dcmAdminUsername; //'admin';
            const DCM_ADMIN_PASSWORD = POP_CONFIG.dcmAdminPassword;//'P@ssw0rd123';
            const url = DCM_API_BASE_URL + '/auth';
            const headers = {
                'Content-Type': 'application/json',
                'Authorization': 'Basic ' + encode.convert({
                    string: DCM_AUTH_USERNAME + ':' + DCM_AUTH_PASSWORD,
                    inputEncoding: encode.Encoding.UTF_8,
                    outputEncoding: encode.Encoding.BASE_64
                })
            };
            const body = JSON.stringify({
                username: DCM_ADMIN_USERNAME,
                password: DCM_ADMIN_PASSWORD
            });

            const response = https.post({
                url: url,
                headers: headers,
                body: body
            });

            log.debug('DCM Auth Response', {
                code: response.code,
                body: response.body
            });

            if (response.code === 200 || response.code === 201) {
                const result = JSON.parse(response.body);
                return {
                    success: true,
                    token: result.token || result.accessToken || result.access_token,
                    message: 'Authentication successful'
                };
            } else {
                return {
                    success: false,
                    token: null,
                    message: 'Authentication failed: ' + response.body
                };
            }
        } catch (e) {
            log.debug('DCM_Authenticate Error', e);
            return {
                success: false,
                token: null,
                message: 'Authentication error: ' + e.message
            };
        }
    }
    function DCM_RetrieveRequest(requestId) {
        try {
            const DCM_API_BASE_URL = POP_CONFIG.dcmApiBaseUrl;//'https://dcmportal-staging-dcmportal-ggbtbdhufnavdjec.uaenorth-01.azurewebsites.net/api';

            // First, authenticate to get token
            const authResult = DCM_Authenticate();
            if (!authResult.success) {
                return {
                    success: false,
                    data: null,
                    message: 'Authentication failed: ' + authResult.message
                };
            }

            const url = DCM_API_BASE_URL + '/requests/' + requestId;

            const headers = {
                'Authorization': 'Bearer ' + authResult.token
            };

            const response = https.get({
                url: url,
                headers: headers
            });

            log.debug('DCM Retrieve Request Response', {
                code: response.code,
                body: response.body
            });

            if (response.code === 200) {
                const result = JSON.parse(response.body);
                return {
                    success: true,
                    data: result,
                    message: 'Request retrieved successfully'
                };
            } else {
                return {
                    success: false,
                    data: null,
                    message: 'Request retrieval failed: ' + response.body
                };
            }
        } catch (e) {
            log.debug('DCM_RetrieveRequest Error', e);
            return {
                success: false,
                data: null,
                message: 'Request retrieval error: ' + e.message
            };
        }
    }
    function getPopConfiguration() {
        var filters = [['internalid', 'is', '1']];

        var columns = [
            'custrecord_az_cms_popconfig_admin_passwo'
            , 'custrecord_az_cms_popconfig_admin_userna'
            , 'custrecord_az_cms_popconfig_api_url'
            , 'custrecord_az_cms_popconfig_auth_passwor'
            , 'custrecord_az_cms_popconfig_auth_usernam'
            , 'custrecord_az_cms_popconfig_suitlet_url'
            , 'custrecord_az_cms_popconfig_captcha_secr'
        ];

        var searchResult = search.create({
            type: 'customrecord_az_cms_pop_configuration',
            filters: filters,
            columns: columns
        }).run().getRange({ start: 0, end: 1 })[0];

        if (!searchResult) return null;

        return {
            dcmAdminPassword: searchResult.getValue(columns[0]),
            dcmAdminUsername: searchResult.getValue(columns[1]),
            dcmApiBaseUrl: searchResult.getValue(columns[2]),
            dcmAuthPassword: searchResult.getValue(columns[3]),
            dcmAuthUsername: searchResult.getValue(columns[4]),
            suiteletUrl: searchResult.getValue(columns[5]),
            secretKeyRecaptcha: searchResult.getValue(columns[6])
        };
    }
    function buildSuiteletUrl(baseUrl, params) {
        let url = baseUrl;
        const paramPairs = [];

        for (let key in params) {
            if (params[key] !== null && params[key] !== undefined && params[key] !== '' && params[key] !== '/') {
                paramPairs.push(key + '=' + encodeURIComponent(params[key]));
            }
        }

        if (paramPairs.length > 0) {
            url += '&' + paramPairs.join('&');
        }

        return url;
    }
    function DCM_CreateRequest(transactions, formData) {
        try {
            const DCM_API_BASE_URL =POP_CONFIG.dcmApiBaseUrl;//'https://dcmportal-staging-dcmportal-ggbtbdhufnavdjec.uaenorth-01.azurewebsites.net/api';

            // First, authenticate to get token
            const authResult = DCM_Authenticate();
            if (!authResult.success) {
                return {
                    success: false,
                    requestId: null,
                    message: 'Authentication failed: ' + authResult.message
                };
            }

            const url = DCM_API_BASE_URL + '/requests/create-request';
            var boundary = '----WebKitFormBoundary' + generateRandomString(16);
            var bodyParts = [];


            addFormField(bodyParts, boundary, 'Building', formData.building);
            addFormField(bodyParts, boundary, 'Unit', formData.unit);
            addFormField(bodyParts, boundary, 'ActivityType', formData.activityType);
            if (formData.paymentDate)  addFormField(bodyParts, boundary, 'Date', formatDate(formData.paymentDate));
            addFormField(bodyParts, boundary, 'Bank', formData.bankName);
            addFormField(bodyParts, boundary, 'AccountName', formData.accountName);
            addFormField(bodyParts, boundary, 'AccountNumber', formData.payeeAccount);
            addFormField(bodyParts, boundary, 'TotalAmount', formData.paymentAmount.toString());
            addFormField(bodyParts, boundary, 'RequestType', 'Payment');

            transactions.forEach(function(transaction, index) {
                log.debug(`transaction[${index}]`, transaction[index]);
                const prefix = 'Transactions[' + index + ']';
                addFormField(bodyParts, boundary, prefix + '.TxReference', transaction.reference);
                addFormField(bodyParts, boundary, prefix + '.TxAmount', transaction.amount.toString());
                if (transaction.file) addFileField(bodyParts, boundary, prefix + '.Files', transaction.file, transaction.fileId);
            });
            bodyParts.push('--' + boundary + '--');
            bodyParts.push('');

            const bodyString = bodyParts.join('\r\n');

            // Comprehensive debugging
            log.debug('Request Summary', {
                url: url,
                boundary: boundary,
                transactionCount: transactions.length,
                bodyStats: {
                    totalLength: bodyString.length,
                    boundaryCount: (bodyString.match(new RegExp('--' + boundary, 'g')) || []).length,
                    hasPDFContent: bodyString.includes('%PDF'),
                    firstBoundary: bodyString.substring(0, boundary.length + 10),
                    lastBoundary: bodyString.substring(bodyString.length - 50)
                }
            });

            const headers = {
                'Authorization': 'Bearer ' + authResult.token,
                'Content-Type': 'multipart/form-data; boundary=' + boundary,
                'content-length': bodyString.length,
                "Accept":"application/json"
            };

            log.debug('Sending Request', {
                headers: headers,
                bodyPreview: {
                    first500: bodyString.substring(0, 500),
                    last200: bodyString.substring(Math.max(0, bodyString.length - 200))
                }
            });

            const response = https.post({
                url: url,
                headers: headers,
                body: bodyString
            });

            log.debug('Response Received', {
                statusCode: response.code,
                body: response.body,
                headers: response.headers
            });
            if (response.code === 200 || response.code === 201) {
                const result = JSON.parse(response.body);
                return {
                    success: true,
                    requestId: result.id || result.requestId || result.Id,
                    message: 'Request created successfully',
                    data: result
                };
            } else {
                return {
                    success: false,
                    requestId: null,
                    message: 'Request creation failed: ' + response.body
                };
            }
        } catch (e) {
            log.debug('DCM_CreateRequest Error', e);
            return {
                success: false,
                requestId: null,
                message: 'Request creation error: ' + e.message
            };
        }
    }

    const addFormField = (bodyParts, boundary, name, value) => {
        try {
            log.debug('addFormField called', { boundary, name, value });
            bodyParts.push('--' + boundary);
            bodyParts.push('Content-Disposition: form-data; name="' + name + '"');
            bodyParts.push('');
            bodyParts.push(value.toString());
        } catch (e) {
            log.debug('addFormField error', e);
            throw e;
        }
    };

    function encodeState(params) {
        const json = JSON.stringify(params);
        return encode.convert({
            string: json,
            inputEncoding: encode.Encoding.UTF_8,
            outputEncoding: encode.Encoding.BASE_64_URL_SAFE
        });
    }
    function decodeState(token) {
        const decoded = encode.convert({
            string: token,
            inputEncoding: encode.Encoding.BASE_64_URL_SAFE,
            outputEncoding: encode.Encoding.UTF_8
        });
        return JSON.parse(decoded);
    }


    function formatDate(dateString) {
        if (!dateString) return '';

        try {
            // If it's already in YYYY-MM-DD format, return as is
            if (/^\d{4}-\d{2}-\d{2}$/.test(dateString)) {
                return dateString;
            }

            // Otherwise parse and format
            var date = new Date(dateString);
            var year = date.getFullYear();
            var month = String(date.getMonth() + 1).padStart(2, '0');
            var day = String(date.getDate()).padStart(2, '0');

            return year + '-' + month + '-' + day;
        } catch (e) {
            log.error('Date Format Error', e);
            return dateString;
        }
    }
    const addFileField = (bodyParts, boundary, name, fileObj, fileId) => {
        try {
            const NSfile = file.load({ id: fileId });

            const fileTypeMap = {
                'PDF': 'application/pdf',
                'JPGIMAGE': 'image/jpeg',
                'JPEGIMAGE': 'image/jpeg',
                'PNGIMAGE': 'image/png',
                'GIFIMAGE': 'image/gif',
                'WORD': 'application/msword',
                'WORDX': 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
                'EXCEL': 'application/vnd.ms-excel',
                'EXCELOPENXML': 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'
            };

            const mimeType = fileTypeMap[NSfile.fileType] || 'application/octet-stream';

            bodyParts.push('--' + boundary);
            bodyParts.push('Content-Disposition: form-data; name="' + name + '"; filename="' + NSfile.name.replace(/ /g, '_') + '"');
            bodyParts.push('Content-Type: ' + NSfile.fileType);
            bodyParts.push('Content-Transfer-Encoding: base64');  // Tell API it's base64

            bodyParts.push('');
            bodyParts.push(NSfile.getContents());  // Send as-is

            file.delete({ id: fileId });

        } catch (e) {
            log.error('addFileField error', e);
            throw e;
        }
    };
    // const addFileField = (bodyParts, boundary, name, fileObj, fileId) => {
    //     try {// Get the raw binary content of the file
    //
    //         const NSfile = file.load({
    //             id: fileId,
    //         });
    //
    //         const fileTypeMap = {
    //             'PDF': 'application/pdf',
    //             'JPGIMAGE': 'image/jpeg',
    //             'JPEGIMAGE': 'image/jpeg',
    //             'PNGIMAGE': 'image/png',
    //             'GIFIMAGE': 'image/gif',
    //             'WORD': 'application/msword',
    //             'WORDX': 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
    //             'EXCEL': 'application/vnd.ms-excel',
    //             'EXCELOPENXML': 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
    //             'PLAINTEXT': 'text/plain'
    //         };
    //
    //         const base64Content = NSfile.getContents();
    //         const binaryContent = encode.convert({
    //             string: base64Content,
    //             inputEncoding: encode.Encoding.BASE_64,
    //             outputEncoding: encode.Encoding.HEX  // Raw binary
    //         });
    //         const binary = hexToBinary(binaryContent);
    //
    //         const mimeType = fileTypeMap[NSfile.fileType] || 'application/octet-stream';
    //         log.debug('addFormFile called', { boundary, name, NSfile });
    //         bodyParts.push('--' + boundary);
    //         bodyParts.push('Content-Disposition: form-data; name="' + name + '"; filename="' + NSfile.name.replace(/ /g, '_') + '"');
    //         bodyParts.push('Content-Type: ' + mimeType);
    //         //bodyParts.push('Content-Transfer-Encoding: binary');
    //         bodyParts.push('');
    //         bodyParts.push(binary);
    //         file.delete({
    //             id: fileId,
    //         })
    //     } catch (e) {
    //         log.error('addFileField error', {
    //             error: e.message,
    //             fileName: fileObj.name,
    //             stack: e.stack
    //         });
    //         throw e;
    //     }
    // };
    function hexToBinary(hex) {
        let binary = '';
        for (let i = 0; i < hex.length; i += 2) {
            binary += String.fromCharCode(parseInt(hex.substr(i, 2), 16));
        }
        return binary;
    }
    function getContentType(fileObj) {
        const fileTypeMap = {
            'PDF': 'application/pdf',
            'JPGIMAGE': 'image/jpeg',
            'PNGIMAGE': 'image/png',
            'GIFIMAGE': 'image/gif',
            'WORD': 'application/msword',
            'WORDX': 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
            'EXCEL': 'application/vnd.ms-excel',
            'EXCELOPENXML': 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
            'PLAINTEXT': 'text/plain'
        };

        return fileTypeMap[fileObj.fileType] || 'application/octet-stream';
    }
    const generateRandomString = (length) => {
        try {
            log.debug('generateRandomString called', { length });
            let result = '';
            const characters = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789';
            const charactersLength = characters.length;

            for (let i = 0; i < length; i++) {
                result += characters.charAt(Math.floor(Math.random() * charactersLength));
            }

            log.debug('generateRandomString success', { result });
            return result;
        } catch (e) {
            log.debug('generateRandomString error', e);
            throw e;
        }
    };

    const createPOPDocRecord = (requestId, customerId, popRecordId, txReference, txAmount, building, transactionId, transactionFile)=>{
        try{
            const fileId = transactionFile.id;
            const POPDocRec = record.create({
                type: 'customrecord_az_cms_pop_documents',
            })

            POPDocRec.setValue('custrecord_az_cms_popdocs_customer', customerId)// customer in pop record
            POPDocRec.setValue('name', `POP Attachment ${transactionId}`)// customer in pop record
            POPDocRec.setValue('custrecord_az_cms_popdocs_popref',popRecordId)//pop record id
            POPDocRec.setValue('custrecord_az_cms_popdocs_tranref', txReference)// transaction refrence in pop file upload section
            POPDocRec.setValue('custrecord_az_cms_popdocs_amount',txAmount)// transaction amount in pop file upload section
            POPDocRec.setValue('custrecord_az_cms_popdocs_requestid', requestId)// requestId returned from the upload file to the dcmrequest api
            POPDocRec.setValue('custrecord_az_cms_popdocs_building', building)// building id in pop record
            POPDocRec.setValue('custrecord_az_cms_popdocs_request_fileid', fileId)// building id in pop record

            const DocId = POPDocRec.save({
                ignoreMandatoryFields: true,
                enableSourcing: false
            })

            return DocId;
        }catch (e) {
            log.debug('DCM_CreateRequest Error', e)
        }
    }
    function createProofOfPaymentRecord(context, params) {
        try{
            const customerId = params.cid;
            const bankName = params.bankName;
            const accountName = params.accountName;
            const paymentDateStr = params.paymentDate;
            const accountNumber = params.payeeAccount;
            const amount = params.paymentAmount;
            const building = params.building;
            const activityType = params["activity Type"];

            const invoiceIds = getInvoiceIds(params);
            log.debug('invoiceIds', invoiceIds);
            if (!customerId || !bankName || !accountName || !paymentDateStr
                || !accountNumber || !amount || !building || !activityType || invoiceIds.length === 0) {
                throw new Error('Invalid or missing parameters');
            }



            // Extract invoice/transaction references from params
            const paymentReferences = [];
            let transactionIndex = 1;
            while (params['transactionRef-' + transactionIndex]) {
                const txRef = params['transactionRef-' + transactionIndex];
                if (txRef) {
                    paymentReferences.push(txRef);
                }
                transactionIndex++;
            }

            log.debug('createProofOfPaymentRecord - Params', {
                customerId: customerId,
                bankName: bankName,
                accountName: accountName,
                paymentDate: paymentDateStr,
                accountNumber: accountNumber,
                amount: amount,
                building: building,
                paymentReferences: paymentReferences
            });

            // Convert date from YYYY-MM-DD to Date object
            // HTML5 date input returns dates in YYYY-MM-DD format
            let paymentDate;
            if (paymentDateStr) {
                // Parse the YYYY-MM-DD format date
                const dateParts = paymentDateStr.split('-');
                if (dateParts.length === 3) {
                    paymentDate = new Date(
                        parseInt(dateParts[0]), // year
                        parseInt(dateParts[1]) - 1, // month (0-indexed)
                        parseInt(dateParts[2]) // day
                    );
                    log.debug('Parsed Date', {
                        input: paymentDateStr,
                        output: paymentDate
                    });
                }
            }

            const POPRec = record.create({ type: 'customrecord_az_cms_proof_of_payment', isDynamic: true });
            POPRec.setValue('custrecord_az_cms_pop_customer', customerId);
            POPRec.setValue('custrecord_az_cms_pop_bankname', bankName);
            POPRec.setValue('custrecord_az_cms_pop_building', building);
            POPRec.setValue('custrecord_az_cms_pop_paymentamount', amount);
            POPRec.setValue('custrecord_az_cms_pop_activitytype', activityType);
            if (paymentDate) {
                POPRec.setValue('custrecord_az_cms_pop_paymentdate', paymentDate);
            }
            POPRec.setValue('custrecord_az_cms_pop_holdername', accountName);
            POPRec.setValue('custrecord_az_cms_pop_accountnumber', accountNumber);

            // Store invoice references as comma-separated list
            if (invoiceIds.length > 0) {
                POPRec.setValue('custrecord_az_cms_pop_invoicerefrences', invoiceIds);
            }

            const id = POPRec.save({
                ignoreMandatoryFields: true
            })

            log.debug('created proof of payment record',id)
            return id;
        }catch (e) {
            log.debug('error in create proof of payment record', {
                error: e.message,
                stack: e.stack,
                params: params
            });
            throw e;
        }
    }

    function saveOTPRecord(customerId, otp, channel) {
        try {
            const now = new Date();
            const expiry = new Date(now.getTime() + 5 * 60000); // 5 mins
            const otpRec = record.create({ type: 'customrecord_az_cms_quickpay_otp', isDynamic: true });
            otpRec.setValue('custrecord_az_cms_qpf_customer', customerId);
            otpRec.setValue('custrecord_az_cms_qpf_otp', otp);
            otpRec.setValue('custrecord_az_cms_qpf_verification_type', channel);
            otpRec.setValue('custrecord_az_cms_qpf_verified', false);
            const id = otpRec.save({ ignoreMandatoryFields: true, enableSourcing: false });
            log.debug('saveOTPRecord Response', id);
            return id;
        } catch(e) {
            log.debug('saveOTPRecord Error', e);
        }
    }
    function OTP_SMS(phoneNumber) {
        try {
            const url = "https://dcmotp-apimgmt.azure-api.net/api/dcmotp/sendSMSOTP";
            const headers = {
                'Content-Type': 'application/json',
                'Ocp-Apim-Subscription-Key': 'ab73436a8f784ca0a0d7d0259c25e4e0'
            };
            const body = JSON.stringify({ Mobile: phoneNumber });
            const response = https.post({ url: url, headers: headers, body: body });
            log.debug('SMS API Response', response.body);
            return JSON.parse(response.body);
        } catch (errorOTP_SMS) {
            log.debug('errorOTP_SMS', errorOTP_SMS);
        }
    }
    function OTP_Email(email) {
        try {
            const url = "https://dcmotp-apimgmt.azure-api.net/api/dcmotp/EmailSender";
            const headers = {
                'Content-Type': 'application/json',
                'Ocp-Apim-Subscription-Key': 'ab73436a8f784ca0a0d7d0259c25e4e0'
            };
            const body = JSON.stringify({ ReceiverEmail: email });
            const response = https.post({ url: url, headers: headers, body: body });
            log.debug('email API Response', response.body);
            return JSON.parse(response.body);
        } catch (OTP_Email) {
            log.debug('OTP_Email', OTP_Email);
        }
    }
    function findCustomer(phone, email) {
        try {
            const filters = [['isinactive', 'is', 'F'],'and', ['giveaccess','is','T'],];

            if (email){
                filters.push('and',['email','is',email],)
            }if (phone){
                filters.push('and',['phone','is',phone],)
            }
            const searchResults = search.create({
                type: 'customer',
                filters: filters,
                columns: ['internalid', 'email', 'entityId', 'phone']
            }).run().getRange(0, 10);

            log.debug('searchResults findCustomerByPhoneNumber', searchResults[0]);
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
            log.debug('handleValidateOtp error', e);
            return { success: false, message: 'Unexpected error' };
        }
    }
    function expireOldOTPs(customerId) {
        try {
            const searchResults = search.create({
                type: 'customrecord_az_cms_quickpay_otp',
                filters: [['custrecord_az_cms_qpf_customer', 'is', customerId],'and',['isinactive', 'is', 'F'],'and',['custrecord_az_cms_qpf_expired','is','F']],
            }).run().getRange(0, 1000);
            log.debug('searchResults expireOldOTPs', searchResults);
            if(searchResults.length > 0){
                for (let i = 0; i < searchResults.length; i++) {
                    record.submitFields({
                        type: 'customrecord_az_cms_quickpay_otp',
                        id: searchResults[i].id,
                        values:{
                            custrecord_az_cms_qpf_expired:true,
                            custrecord_az_cms_qpf_expiredfrom:"suitlet as new otp is requested"
                        }
                    });
                }
                return true;
            }
            return false;
        } catch (e) {
            log.debug('expireOldOTPs Error', e);
            return null;
        }
    }
    function VerifyOtp(customerId, otp, verifyType) {
        try {
            log.debug('verifyType', verifyType);

            var now = new Date();
            var fifteenMinutesAgo = new Date(now.getTime() - (15 * 60 * 1000)); // subtract 15 mins
            var formattedDate = format.format({ value: fifteenMinutesAgo, type: format.Type.DATETIME });
            log.debug(formattedDate, fifteenMinutesAgo);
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
                record.submitFields({
                    type: 'customrecord_az_cms_quickpay_otp',
                    id: searchResults[0].id,
                    values:{ custrecord_az_cms_qpf_verified:true }
                });
                return true;
            }
            return false;
        } catch (e) {
            log.debug('VerifyOtp Error', e);
            return null;
        }
    }
    function showOTPPage(context, params) {
        try {
            const htmlFile = file.load('/SuiteScripts/Customer Payment Forms/OTP FOrm.html');
            let html = htmlFile.getContents();

            html = html.replaceAll('{{EMAIL_VALUE}}', params.email || '');
            html = html.replaceAll('{{PHONE_VALUE}}', params.phone || '');
            html = html.replaceAll('{{VERIFY_TYPE}}', params.verifyType || 'Email');
            html = html.replaceAll('{{CUSTOMER_ID}}', params.customerId || '');
            html = html.replaceAll('{{SUITELET_URL}}', SUITELET_URL);

            writeResponse(context, html);
        } catch (e) {
            log.debug('Show OTP Page Error', {
                error: e.message,
                parameters: params
            });
            throw e;
        }
    }


    async function handleOTPRequest(context, params) {
        try {
            const email = (params.email)?.includes('/')?'':params.email;
            const phone = (params.phone)?.includes('/')?'':params.phone;
            const request = context.request;

            const token = request.parameters['g-recaptcha-response'];
            const SECRET_KEY = POP_CONFIG.secretKeyRecaptcha;//'6Lc6lowrAAAAADng4EngYzHvLImeisOOV-nbVXrj';


            const isHuman = await verifyRecaptcha(token, SECRET_KEY);
            if (!isHuman) {
                return redirectPage(context, 'Failed', 'reCAPTCHA verification failed. Please try again.');
            }
            const customer = findCustomer(phone, email);

            log.debug('email - phone', params.email + ' - ' + params.phone);
            const customerUnits = customer && customer.id ? getUnitAndBuilding(customer.id) : null;
            if (!customerUnits) {
                return redirectPage(context, 'Failed', 'Email or phone number not registered');
            }
            expireOldOTPs(customer.id)
            if (!customer) {
                return redirectPage(context, 'Failed', 'Email or phone number not registered');
            }

            expireOldOTPs(customer.id);
            const response = email ? OTP_Email(email) : OTP_SMS(phone);
            const otp = response.Status === 'Success' && phone ? response.OTP : response.Otp;

            if (!otp) {
                return redirectPage(context, 'Failed', 'Internal Server Error');
            }

            const OTPID = saveOTPRecord(customer.id, otp, email ? 1 : 2);
            if (!OTPID) {
                return redirectPage(context, 'Failed', 'Failed to save OTP');
            }

            const state = encodeState({
                verifyType: email ? 'Email' : 'Phone',
                email: email || '',
                phone: phone || '',
                customerId: customer.id
            });
            const redirectUrl = SUITELET_URL + '&s=' + state + '&action=otp';

            redirect.redirect({
                url: redirectUrl
            });

        } catch (e) {
            log.debug('Handle OTP Request Error', {
                error: e.message,
                parameters: params
            });
            throw e;
        }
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
                return false;
            }

        } catch (e) {
            log.error('reCAPTCHA Error', e);
            return false;
        }
    }

    async function handleValidateRequest(context, params) {
        try {
            const response = context.response;
            log.debug('handleValidateRequest params', params);
            const email = (params.email)?.includes('/')?'':params.email;
            const phone = (params.phone)?.includes('/')?'':params.phone;
            const customer = findCustomer(phone, email);
            const request = context.request;
            let body = {};
            try {
                body = JSON.parse(request.body || '{}');
            } catch (e) {
                // If not JSON, treat as empty or form-encoded if you wish
                log.debug('POST body parse error', e);
            }
            expireOldOTPs(customer.id);
            const result = await handleValidateOtp({
                email: body.email,
                phone: body.phone ,
                otp: body.otp,
                customerId:body.customerId
            });
            response.addHeader('Content-Type', 'application/json');
            response.write(JSON.stringify(result));
            return;

        } catch (e) {
            log.debug('Handle OTP Request Error', {
                error: e.message,
                parameters: params
            });
            throw e;
        }
    }
    function handleSearchRequest(context, params) {
        try {
            const customerId = params.cid;
            const otp = params.otp;
            const email = (params.email)?.includes('/')?'':params.email;
            const phone = (params.phone)?.includes('/')?'':params.phone;
            if (!customerId || !otp) {
                return redirectPage(context, 'Failed', 'Missing customer information');
            }

            const isVerified = VerifyOtp(customerId, otp, email ? 1 : 2);
            if (!isVerified) {
                return redirectPage(context, 'Failed', 'Invalid OTP');
            }

            const state = encodeState({
                cid: customerId,
                otp: otp,
                email: email || '',
                phone: phone || ''
            });
            const redirectUrl = SUITELET_URL + '&s=' + state + '&action=step1';

            redirect.redirect({
                url: redirectUrl
            });

        } catch (e) {
            log.debug('Handle Search Request Error', {
                error: e.message,
                parameters: params
            });
            throw e;
        }
    }
    function handleFilterRequest(context, params) {
        try {
            const customerId = params.cid;
            const otp = params.otp;
            const building = params.building;
            const unit = params.unit;
            const activityType = params['Activity Type'];
            const email = params.email;
            const phone = params.phone;

            if (!customerId || !otp || !building || !activityType) {
                return redirectPage(context, 'Failed', 'Missing required parameters');
            }

            const isVerified = VerifyOtp(customerId, otp, email ? 1 : 2);
            if (!isVerified) {
                return redirectPage(context, 'Failed', 'Expired OTP');
            }

            const state = encodeState({
                cid: customerId,
                otp: otp,
                building: building,
                unit: unit,
                'Activity Type': activityType,
                email: email || '',
                phone: phone || ''
            });
            const redirectUrl = SUITELET_URL + '&s=' + state + '&action=step2';

            redirect.redirect({
                url: redirectUrl
            });

        } catch (e) {
            log.debug('Handle Filter Request Error', {
                error: e.message,
                parameters: params
            });
            throw e;
        }
    }
    function handleUploadPOP(context, params) {
        try {
            log.debug('handleUploadPOP context.params', context.request.parameters);
            log.debug('handleUploadPOP context.files', context.request.files);
            const files = context.request.files;
            const customerId = params.cid;
            const otp = params.otp;
            const email = params.email;
            const phone = params.phone;
            const building = params.building;
            const unit = params.unit;
            const accountName= params.accountName;
            const accountNumber= params.payeeAccount;
            const totalAmount= parseFloat(params.paymentAmount);
            const date = params.paymentDate || new Date().toISOString().split('T')[0];
            const bank = params.bankName;
            const activityType = params['Activity Type'];
            const invoiceIds = getInvoiceIds(params);
            const buildingName = getBuildingName(building);
            const unitName = getUnitName(unit);
            if (!customerId || !otp) {
                log.debug('Missing Customer Information', {
                    customerId: customerId,
                    otp: otp,
                    allParams: params
                });
                return redirectPage(context, 'Failed', 'Missing customer information');
            }

            const isVerified = VerifyOtp(customerId, otp, email ? 1 : 2);
            if (!isVerified) {
                return redirectPage(context, 'Failed', 'Expired OTP');
            }

            const formData = {
                // Hidden fields
                customerId: params.cid,
                building: buildingName || building || 'N/A',
                unit: unitName || unit || 'N/A',
                otp: params.otp,
                email: params.email,
                phone: params.phone,
                activityType: params['activity Type'],
                // Bank information
                bankName: params.bankName,
                accountName: params.accountName,
                paymentDate: params.paymentDate,
                payeeAccount: params.payeeAccount,
                paymentAmount: params.paymentAmount,
                // Invoice data
                invoices: invoiceIds,
                files: files
            };
            let transactions = extractTransactions(params,files);
            const dcmResult = DCM_CreateRequest( transactions, formData);
            const requestId = dcmResult.requestId;
            log.debug('Form Data - handleUploadPOP', formData);

            const popRecordId = createProofOfPaymentRecord(context, params);
            log.debug('POP Record Created', 'NetSuite Record ID: ' + popRecordId);
            if (!popRecordId) return redirectPage(context, 'Failed', 'Payment submission failed');

            if (dcmResult.success) {
                try {
                    record.submitFields({
                        type:'customrecord_az_cms_proof_of_payment',
                        id:popRecordId,
                        values:{
                            custrecord_az_cms_pop_dcm_request_id: requestId},
                        options:{
                            ignoreMandatoryFields: true
                        }
                    });
                    log.debug('DCM Request Created', 'DCM Request ID: ' + requestId);
                    const DCMRetrieved = DCM_RetrieveRequest(requestId);
                    if(DCMRetrieved.success){
                        const retrievedData = DCMRetrieved.data;
                        const AzureTransactions = retrievedData.transactions;
                        AzureTransactions.forEach(transaction => {
                            const txReference = transaction.txReference;
                            const txAmount = transaction.txAmount;
                            const transactionId = transaction.id;
                            const transactionFile = transaction.files[0];
                            const fileDocumentRecord = createPOPDocRecord(requestId, customerId, popRecordId, txReference, txAmount, building, transactionId, transactionFile);
                            log.debug('fileDocumentRecord', fileDocumentRecord);

                        })
                    }
                } catch (updateError) {
                    log.debug('Failed to update POP record with DCM Request ID', updateError);
                }

                return redirectPage(context, 'Success', 'NetSuite ID: ' + popRecordId);
            } else {
                log.debug('DCM API Submission Failed', dcmResult.message);
                return redirectPage(context, 'Success', 'Payment submitted to NetSuite but DCM Portal submission failed: ' + dcmResult.message);
            }

        } catch (e) {
            log.debug('Handle Submit Request Error', {
                error: e.message,
                stack: e.stack,
                parameters: params
            });
            throw e;
        }
    }
    function extractTransactions(params, files) {
        try {
            let transactions = [];
            let transactionIndex = 0;

            // Loop through document groups (max 3)
            for (let i = 1; i <= 3; i++) {
                let transactionRef = params['transactionRef-' + i];
                let transactionAmount = params['transactionAmount-' + i];
                let transactionFile = files['fileInput-' + i];

                if (transactionRef && transactionAmount) {
                    const newFile = file.create({
                        name: transactionFile.name,
                        fileType: transactionFile.fileType,
                        contents: transactionFile.getContents(),
                        //encoding: file.Encoding.UTF_8,
                        folder: 15711478
                    });
                    const fileId = newFile.save();
                    transactions.push({
                        reference: transactionRef,
                        amount: transactionAmount,
                        file: transactionFile,
                        index: transactionIndex,
                        fileId: fileId
                    });
                    transactionIndex++;
                }
            }

            log.debug('Transactions Found', transactions.length);
            return transactions;
        } catch (e) {
            log.error('extractTransactions Error', {
                error: e.message,
                stack: e.stack
            });
            return [];
        }
    }

    function getBuildingName(buildingId) {
        try {
            if (!buildingId) return '';

            const buildingRecord = search.lookupFields({
                type: 'customrecord_az_cms_building',
                id: buildingId,
                columns: ['name']
            });

            return buildingRecord.name || '';
        } catch (e) {
            log.debug('getBuildingName Error', e);
            return '';
        }
    }
    function getUnitName(unitId) {
        try {
            if (!unitId) return '';

            const unitRecord = search.lookupFields({
                type: 'customrecord_az_cms_customerunit',
                id: unitId,
                columns: ['name']
            });

            return unitRecord.name || '';
        } catch (e) {
            log.debug('getUnitName Error', e);
            return '';
        }
    }
    function getUnitAndBuilding(customerId) {
        try {
            const sql = `SELECT DISTINCT
                             id AS unit_id,
                             name AS unit_name,
                             REGEXP_SUBSTR(name, '^[^-]+') AS building_name,
                             custrecord_az_cms_cu_building AS building_id
                         FROM customrecord_az_cms_customerunit
                         WHERE isinactive = 'F' AND custrecord_az_cms_cu_customer = ${customerId} AND custrecord_az_cms_cu_current = 'T'`;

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

            const unitList = Object.values(unitMap);
            const buildingList = Object.values(buildingMap);

            return { unitList, buildingList };
        } catch (e) {
            log.debug('Get Unit And Building Error', e);
            return null;
        }
    }
    function getActivityTypeOptions() {
        try {
            let caseRecord = record.create({
                type: record.Type.INVOICE,
                isDynamic: true
            });

            let typeField = caseRecord.getField({ fieldId: 'custbody_az_cms_activitytype' });

            let select_options = typeField.getSelectOptions();
            log.debug('Original select_options', select_options);


            let filtered_options = select_options.filter(option=> option.value !== '4');

            log.debug('Filtered select_options', filtered_options);


            return filtered_options.map(at => `<option value="${at.value}">${at.text}</option>`).join('');
        } catch (e) {
            log.debug('Get Activity Type Options Error', e);
            return '<option value="">Error loading activity types</option>';
        }
    }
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
                    ['custbody_az_cms_activitytype', 'is', filters.activityType]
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

            if (filters.unit) {
                invoiceSearch.filters.push('and', ['custbody_az_cms_customerunit', 'is', filters.unit]);
            }

            const results = invoiceSearch.run().getRange({ start: 0, end: 999 });

            for (let i = 0; i < results.length; i++) {
                const inv = results[i];
                const internalId = inv.getValue('internalid');
                const tranDate = inv.getValue('trandate');
                const tranId = inv.getValue('tranid');
                const entity = inv.getText('entity');
                // const memo = inv.getValue('memo') || '';
                // const dueDate = inv.getValue('duedate');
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
          
            <div>${amountRemaining}</div>
          </div>
        `;
            }

            if (!results || results.length === 0) {
                html += `<p style="color: red; text-align: center;">No open invoices found for the selected filters.</p>`;
            }

        } catch (e) {
            log.debug('Get Invoice Rows Error', e);
            html = '<p style="color:red;">Unable to load invoices.</p>';
        }
        return html;
    }
    function getInvoiceIds(params) {
        return Object.keys(params)
            .filter(key => key.startsWith("invoice_") && params[key]) // only keys like "invoice_123"
            .map(key => key.replace("invoice_", "")); // remove prefix
    }


    function showCustomerIdentification(context) {
        try {
            const htmlFile = file.load('SuiteScripts/Customer Payment Forms/Proof of Payment/az_cms_verify_customer.html');
            let html = htmlFile.getContents();

            html = html.replace('{{SUITELET_URL}}', SUITELET_URL);

            writeResponse(context, html);
        } catch (e) {
            log.debug('Show Customer Identification Error', e);
            throw e;
        }
    }
    function showCombinedInvoiceAndPOPForm(context, params) {
        try {
            const customerId = params.cid;
            const otp = params.otp;
            const building = params.building;
            const unit = params.unit;
            const activityType = params['Activity Type'];
            const email = params.email;
            const phone = params.phone;

            if (!customerId || !otp || !building || !activityType) {
                return redirectPage(context, 'Failed', 'Missing required parameters');
            }

            // ========== MODIFIED: Generate state token ==========
            const stateToken = encodeState({
                cid: customerId,
                otp: otp,
                building: building,
                unit: unit,
                activityType: activityType,
                email: email,
                phone: phone
            });
            // ========== END MODIFIED ==========

            // Load the new, combined HTML file
            const htmlFile = file.load('SuiteScripts/Customer Payment Forms/Proof of Payment/az_cms_pop_data.html');
            let html = htmlFile.getContents();

            log.debug('Replacing Placeholders', {
                otp: otp,
                customerId: customerId,
                email: email,
                phone: phone,
                unit: unit,
                building: building,
                activityType: activityType
            });

            // ========== MODIFIED: Add state token replacement ==========
            html = html.replaceAll('{{STATE_TOKEN}}', stateToken);
            // ========== END MODIFIED ==========

            // Pass all necessary parameters to the HTML
            html = html.replaceAll('{{OTP_ID}}', String(otp || ''));
            html = html.replaceAll('{{CUSTOMER_ID}}', String(customerId || ''));
            html = html.replaceAll('{{EMAIL_VALUE}}', String(email || ''));
            html = html.replaceAll('{{PHONE_VALUE}}', String(phone || ''));
            html = html.replaceAll('{{CUSTOMER_unit}}', String(unit || ''));
            html = html.replaceAll('{{CUSTOMER_BUILDING}}', String(building || ''));
            html = html.replaceAll('{{ACTIVITY_TYPE}}', String(activityType || ''));
            html = html.replaceAll('{{SUITELET_URL}}', SUITELET_URL);

            // Dynamically add the invoice rows to the HTML
            html = html.replace('<!--INVOICE_OPTIONS-->', getInvoiceRows({
                cid: customerId,
                building: building,
                unit: unit,
                activityType: activityType
            }));

            writeResponse(context, html);
        } catch (e) {
            log.debug('Show Combined Form Error', {
                error: e.message,
                parameters: params
            });
            throw e;
        }
    }
    function showBuildingSelection(context, params) {
        try {
            const customerId = params.cid;
            const otp = params.otp;
            const email = (params.email)?.includes('/')?'':params.email;
            const phone = (params.phone)?.includes('/')?'':params.phone;

            if (!customerId || !otp) {
                return redirectPage(context, 'Failed', 'Missing customer information');
            }

            const isVerified = VerifyOtp(customerId, otp, email ? 1 : 2);
            if (!isVerified) {
                return redirectPage(context, 'Failed', 'Invalid OTP');
            }

            const buildingsAndUnits = getUnitAndBuilding(customerId);
            if (!buildingsAndUnits) {
                return redirectPage(context, 'Failed', 'No buildings or units found');
            }

            // ========== MODIFIED: Generate state token ==========
            const stateToken = encodeState({
                cid: customerId,
                otp: otp,
                email: email,
                phone: phone
            });
            // ========== END MODIFIED ==========

            const htmlFile = file.load('SuiteScripts/Customer Payment Forms/Proof of Payment/az_cms_pop_filters.html');
            let html = htmlFile.getContents();

            // ========== MODIFIED: Add state token replacement ==========
            html = html.replaceAll('{{STATE_TOKEN}}', stateToken);
            // ========== END MODIFIED ==========

            html = html.replace('{{CUSTOMER_ID}}', customerId || '');
            html = html.replace('{{OTP_ID}}', otp || '');
            html = html.replaceAll('{{EMAIL_VALUE}}', email || '');
            html = html.replaceAll('{{PHONE_VALUE}}', phone || '');
            html = html.replace('<!--BUILDING_OPTIONS-->', buildingsAndUnits.buildingList.map(b => `<option value="${b.id}">${b.name}</option>`).join(''));
            html = html.replace('<!--ACTIVITY_TYPE_OPTIONS-->', getActivityTypeOptions());
            html = html.replace('<!--UNIT_OPTIONS-->', '<option value="" disabled selected hidden>Unit</option>');
            html = html.replace('<!--UNIT_JSON_DATA-->', `<script>const allUnits = ${JSON.stringify(buildingsAndUnits.unitList)};</script>`);
            html = html.replaceAll('{{SUITELET_URL}}', SUITELET_URL);

            writeResponse(context, html);
        } catch (e) {
            log.debug('Show Building Selection Error', {
                error: e.message,
                parameters: params
            });
            throw e;
        }
    }
    function redirectPage(context, title, message) {
        try {
            const htmlFile = file.load('SuiteScripts/Customer Payment Forms/redirect Page Status.html');
            let content = htmlFile.getContents();
            content = content.replace('/**title**/', title);
            content = content.replace('/**message**/', message);
            content = content.replaceAll('{{SUITELET_URL}}', SUITELET_URL);
            writeResponse(context, content);
        } catch (e) {
            log.debug('Redirect Page Error', e);
            context.response.write(`<div style="color: red; margin: 20px;">${title}: ${message}</div>`);
        }
    }
    function showErrorPage(context, error) {
        try {
            const html = `
                <div style="max-width: 600px; margin: 40px auto; padding: 30px; background-color: white; border: 1px solid #ddd; border-radius: 8px; box-shadow: 0 4px 20px rgba(0,0,0,0.1);">
                    <div style="text-align: center; margin-bottom: 30px;">
                        <img src="https://5843142.app.netsuite.com/core/media/media.nl?id=4293&c=5843142&h=ovHVaIIEqcopsq_L7VbYMwj6Sp3MSHQtEDgHtezw15GNENu6" alt="Deyaar Logo" style="max-width: 200px;" />
                    </div>
                    <div style="color: #cc0000; margin: 20px 0; padding: 20px; border: 1px solid #ff0000; background-color: #ffeeee; border-radius: 4px;">
                        <h3>Error</h3>
                        <p>An error occurred while processing your request:</p>
                        <p><strong>${sanitizeHtml(error.message)}</strong></p>
                        <p>Please contact your NetSuite administrator for assistance.</p>
                        <p><a href="${SUITELET_URL}" style="color: #3366CC; text-decoration: none;">Return to Start</a></p>
                    </div>
                    <div style="text-align: center; margin-top: 30px; padding-top: 20px; border-top: 1px solid #ddd; font-size: 13px; color: #777;">
                        &copy; 2025 Deyaar. All rights reserved.
                    </div>
                </div>
            `;

            writeResponse(context, html);
        } catch (e) {
            log.debug('Error Page Error', e);
            context.response.write(`<div style="color: red; margin: 20px;">Critical error: ${sanitizeHtml(error.message)}</div>`);
        }
    }
    function writeResponse(context, html) {
        context.response.setHeader({ name: 'Content-Type', value: 'text/html' });
        context.response.write(html);
    }
    function sanitizeHtml(text) {
        if (!text) return '';
        return text.toString()
            .replace(/&/g, '&amp;')
            .replace(/</g, '&lt;')
            .replace(/>/g, '&gt;')
            .replace(/"/g, '&quot;')
            .replace(/'/g, '&#39;');
    }

    return {
        onRequest: onRequest
    };
});