/**
 * @NApiVersion 2.1
 * @NScriptType Restlet
 */

define(['N/https', 'N/log','N/search'], function(https, log, search) {
    const sendemailOtp=(context)=>{
        try {
            const email = context.email;
            if(!email){
               return createErrorResponse(400,'missing required parameters');
            }
            const isExist = isCustomerExist(email);

            if(isExist){
                return createErrorResponse(400, `This email: ${email} is already registered in our records. Please reach out to the community team for assistance with the guest move-in process`);
            }
            const responseBody = OTP_Email(email);
            if(responseBody){
                return createSuccessResponse(200,responseBody.Otp)
            }
            return createErrorResponse(400,'Failed to generate OTP');


        } catch (erorrsendemailOtp) {
            log.debug('erorrsendemailOtp', erorrsendemailOtp);
            return createErrorResponse(500,'internal server error');

        }
       
    }
    const isCustomerExist=(email)=>{
        try {
            const searchResults = search.create({
                type:'customer',
                filters:['email','is',email],
                columns:['entityid','email']
            }).run().getRange(0,10);

            if(searchResults.length > 0){
                return true;
            }
            return false;
        } catch (error) {
            log.error('Error in isCustomerExist', error);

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
        post: sendemailOtp
    };
});
