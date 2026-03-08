/**
 * @NApiVersion 2.1
 * @NScriptType Suitelet
 */
define(['N/https','N/record', 'N/search', 'N/email', 'N/runtime', 'N/crypto', 'N/file'], function (https, record, search, email, runtime, crypto, file) {

    function onRequest(context) {
        try {
            let request = context.request;
            let response = context.response;
            let params = request.parameters;
            let action = params.action; // ✅ Keep this, remove duplicate declaration

            log.debug('request', JSON.stringify(context.request));
            log.debug('response', JSON.stringify(context.response));
            log.debug('parameters', JSON.stringify(params));
            log.debug('action', JSON.stringify(action));

            if (context.request.method === 'GET') {
                try {
                    action = action || 'email'; // ✅ Use the existing variable
                    if (action === 'email') {
                        showEmailForm(context);
                    }
                } catch (err_getRequest) {
                    log.debug("err_getRequest", err_getRequest);
                }
            }

            if (context.request.method === 'POST') {
                let OTP;
                handlePostRequest(context,OTP);
            }
        } catch (e) {
            log.debug('errorOnRequest', e);
        }
    }
    function handlePostRequest(context) {
        try {
            let params = context.request.parameters;
            let action = params.action || 'email';
            let email = params.email;
            let otp = params.otp;
            let password = params.psw;

            if (action === 'otp') {
                const customer = isEmailExist(email);

                if(!customer){
                    redirectPage(context,'Failed','Email Not found')
                    log.debug('Customer not Exists..','Customer not Exists.')
                    return ;
                }else if (customer === 'Multiple'){
                    redirectPage(context,'Failed','Multiple records found for the provided email. Please contact the community team.')
                    return;
                }

                const responseBody = sendOTP(email);
                const OTP = responseBody.Otp;
                storeOTP(customer, OTP)

                if (OTP) {
                    showOtpForm(context, email);
                }else{
                    redirectPage(context,'Failed','OTP Not Stored')

                }
            }else if (action === 'password') {
                const isVerified =  VerifyOTP(otp, email)
                if (isVerified){
                    showPasswordForm(context,email);
                }else{
                    redirectPage(context,'Failed','Wrong OTP')
                }
            }else if (action === 'final') {
                const changed = setNewePassword(email, password);
                if(changed === true){
                    redirectPage(context,'Success','Password Changed Successfully')
                }else{
                    redirectPage(context,'Failed',changed)
                }
            }
        } catch (e) {
            log.debug('Error in handlePostRequest', e);
        }
    }

    function showEmailForm(context) {
        try {
            let html_file = file.load({
                id: "SuiteScripts/Forgot Password Forms/Email.html"//9889334
            });

            let content = html_file.getContents();
            context.response.write({
                output: content
            });
            context.response.setHeader({
                name: 'Content-Type',
                value: 'text/html'
            });
        } catch (e) {
            log.debug('Error in showEmailForm', e);
        }
    }
    function showOtpForm(context, email) {
        try {
            let html_file = file.load({
                id: "SuiteScripts/Forgot Password Forms/OTP.html"//9889334
            });

            let content = html_file.getContents();
            content = content.replace("{{EMAIL_PLACEHOLDER}}", email);

            context.response.write({
                output: content
            });
            context.response.setHeader({
                name: 'Content-Type',
                value: 'text/html'
            });
        } catch (e) {
            log.debug('Error in showOtpForm', e);
        }
    }
    function showPasswordForm(context,email) {
        try {
            let html_file = file.load({
                id: "SuiteScripts/Forgot Password Forms/Change Password.html"//9889334
            });

            let content = html_file.getContents();
            content = content.replace("{{EMAIL_PLACEHOLDER}}", email);
            context.response.write({
                output: content
            });
            context.response.setHeader({
                name: 'Content-Type',
                value: 'text/html'
            });
        } catch (e) {
            log.debug('Error in showPasswordForm', e);
        }
    }

    const isEmailExist=(email)=>{
        try {
            log.debug('email',email)
            let searchResult = search.create({
                type: 'customer',
                filters:[
                    ['email','is',email],'and',
                    ['isinactive','is',false],'and',
                    ['custentity_az_cms_primarycustomertype','is',1]
                ],
                columns:['internalid']
            }).run().getRange(0,2);

            if(searchResult.length === 1){
                searchResult = searchResult[0]
                const id = searchResult.id;
                return id;
            }else if(searchResult.length === 0){
                return false;
            }else{
                return 'Multiple'
            }

        } catch (errorisEmailExist) {
            log.debug('errorisEmailExist',errorisEmailExist)
        }

    }
    const sendOTP =(email)=>{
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
            log.debug('email API Response', JSON.parse(response.body));
            return JSON.parse(response.body);
        } catch (OTP_Email) {
            log.debug('OTP_Email', OTP_Email);

        }
    }
    const storeOTP =(customerId, OTP)=>{
        try{
            const customerRec = record.load({
                type:'customer',
                id:customerId
            })

            customerRec.setValue('custentity_az_cms_customer_otp', OTP);

           const id = customerRec.save({
                ignoreMandatoryFields:true,
                enableSourcing: true
            })

            return id;

        } catch (e) {
            log.debug('error in storeOTP', e)
        }
    }
    const getStoredOTP = (email)=>{
        try{
            let searchResult = search.create({
                type: 'customer',
                filters:[

                        ['email','is',email],'and',
                        ['isinactive','is',false],'and',
                        ['custentity_az_cms_primarycustomertype','is',1]

                ],
                columns:['internalid','custentity_az_cms_customer_otp']
            }).run().getRange(0,1);

            if(searchResult.length > 0){
                searchResult = searchResult[0]
                const otp = searchResult.getValue('custentity_az_cms_customer_otp');
                return otp;
            }
            return false
        } catch (e) {
            log.debug('error in getOTP', e)
        }
    }
    const VerifyOTP =(OTPInput, email)=>{
        try{
            const storedOTP = getStoredOTP(email);

            if(parseInt(storedOTP) === parseInt(OTPInput)){
                return true;
            }
            return false;
        }catch (e) {
            log.debug('error in VerifyOTP', e)
        }
    }

    const setNewePassword = (email, password)=>{
        try {

            let searchResult = search.create({
                type: 'customer',
                filters:[
                        ['email','is',email],'and',
                        ['isinactive','is',false],'and',
                        ['custentity_az_cms_primarycustomertype','is',1]
                ],
                columns:['internalid']
            }).run().getRange(0,2);
            log.debug('customer searchResult in setNewePassword', searchResult);

            if(searchResult.length > 0){
                searchResult = searchResult[0]
                const id = searchResult.id;
                const customerRec = record.load({
                    type: 'customer',
                    id: id,
                });

                customerRec.setValue('password', password);
                customerRec.setValue('password2', password);
                customerRec.setValue('custentity_az_cms_portalpassword', password);

                try {
                   let id =  customerRec.save({
                        ignoreMandatoryFields: true
                    });
                    log.debug('id', id);

                    return true;
                } catch (saveError) {
                    log.debug('Save Error', saveError);
                    return saveError.message || 'An error occurred while saving the customer record.';
                 }
            }


        } catch (error) {
            log.debug('Error in setNewePassword', error);
            return error.message || 'An unexpected error occurred.';
        }
    }

    const redirectPage = (context, title, message) => {
        try {
            let html_file = file.load({
                id: "SuiteScripts/Forgot Password Forms/redirect Page Status.html"
            });
            let content = html_file.getContents();
            content = content.replace("/**title**/", title);
            content = content.replace("/**message**/", message);

            context.response.write({
                output: content
            });

        } catch (err_updatedPage) {
            log.debug("err_updatedPage", err_updatedPage)
        }
    }

    return { onRequest: onRequest };
});
