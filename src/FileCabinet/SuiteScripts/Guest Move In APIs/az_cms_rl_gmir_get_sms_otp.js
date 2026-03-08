/**
 * @NApiVersion 2.1
 * @NScriptType Restlet
 */

define(['N/https', 'N/log'], function(https, log) {
    const sendSmsOtp=(context)=>{
        try {
            const phoneNumber = context.phoneNumber;
            if(!phoneNumber){
               return createErrorResponse(400,'missing required parameters');
            }
            
            const responseBody = OTP_SMS(phoneNumber);
            if(responseBody){
                return createSuccessResponse(200,responseBody.OTP)
            }
            return createErrorResponse(400,'Failed to generate OTP');


        } catch (errorsendSmsOtp) {
            log.debug('errorsendSmsOtp', errorsendSmsOtp);
            return createErrorResponse(500,'internal server error');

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

    const createSuccessResponse = (statusCode, OTP) => JSON.stringify({
        status: statusCode,
        success: true,
        OTP
    });

    const createErrorResponse = (statusCode, errorMessage) => JSON.stringify({
        status: statusCode,
        success: false,
        error: errorMessage
    });
    return {
        post: sendSmsOtp
    };
});
