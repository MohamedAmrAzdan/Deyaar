/**
 *@NApiVersion 2.1
 *@NScriptType Suitelet
 */
define(["N/search", "N/https", "N/file", "N/record", "N/format", "N/encode", '/SuiteScripts/az_cms_tech_fee.js'],
    function(search, https, file, record, format, encode, tech_fee) {

    function onRequest(context) {
        try {

            if (context.request.method == 'GET') {
                let ref = context.request.parameters['ref']

                if(ref)
                {
                    log.debug("Step", "Ready for next Step")

                    let migs = getMIGSData(ref);
                    let migs_id = migs.id;
                    let invoices = migs.invoices;
                    let techFeeAmount = migs.techFeeAmount;

                    log.debug("invoices", invoices)
                    let invoices_arr = invoices.split(",");
                    let invoice_id = invoices_arr[0];

                    if(!migs_id)
                    {
                        context.response.write(`<h3 style="text-align:center;margin-top:100px;">Issue on retrieving payment status, Your payment status will be updated in 2 hours.</h3>`);

                        throw new Error("There is no MIGS record with this Ref Number")
                    }

                    log.debug("MIGS Existed", "MIGS Existed " + migs_id);

                    let invoice = getInvoiceData(invoice_id);
                    let invoice_type = invoice.activity_type;
                    let building = invoice.building
                    // let buildingData = getBuildingData(building);
                    let customer_id = invoice.customerId
                    log.debug("invoice_type", invoice_type)
                    log.debug("invoice", invoice)

                    // let authorization_key = getAuthorizationKey(building, invoice_type);
                    // let outlet_id = authorization_key.outlet_id;
                    // let key = authorization_key.key;
                    // log.debug("outlet_id", outlet_id)
                    // log.debug("key", key)
                    // log.debug("ref", ref)
                    // log.debug("migs_id", migs_id)

                    const techFee = tech_fee.generateRecords();

                    //let response = getOrderStatus(ref, migs_id, key, outlet_id);
                    let APIAUTH = techFee.getBuildingAPIData(building, invoice_type);
                    let masterOutletId = APIAUTH.masterOutletId;
                    let key = APIAUTH.key;
                    log.debug("masterOutletId", masterOutletId)
                    log.debug("key", key)
                    let response = techFee.getOrderStatus(ref, migs_id, key, masterOutletId);

                    log.debug("response", response)

                    let response_code = JSON.parse(response.code);
                    log.debug("response_code", response_code)

                    if(response_code === 200)
                    {
                        let body = JSON.parse(response.body);
                        log.debug("body", body);

                        let result_code = body.ResultCode;
                        let state = body.State;
                        let result_message = body.ResultMessage;
                        let mid = body.MID;
                        let expiry_date = body.CardExpirydate;
                        let card_holder = body.CardholderName;
                        let card_type_1 = body.CardName;
                        let card_type_2 = body.CardType;
                        let issuer_organization = body.CardissuingOrg;
                        let pan_number = body.Cardpan;

                        let message_to_show = "";
                        let header = "";
                        if(state === "PURCHASED")
                        {
                            header = "Thanks for Your Payment!";
                            message_to_show = "Your transaction has been successfully processed."
                        }
                        else
                        {
                            header = "Failed Payment!"
                            message_to_show = "Your transaction is declined, please try again later."
                        }


                        let page1 = file.load({
                            id: "SuiteScripts/Payment Link/az_cms_thanks_for_payment.html"
                        });

                        let content = page1.getContents();
                        let html = ''

                        content = content.replace("/*header*/", header);
                        content = content.replace("/*message*/", message_to_show);

                        html = content

                        context.response.write(html);

                        if(!result_code && result_code != 0)
                        {
                            log.debug("Data", `result_code = ${result_code} | state = ${state} | result_message = ${result_message} | mid = ${mid}`)
                            let updated_migs = updateMIGS(migs_id, "", state, "", "", "", "", "No Result Code from Bank", "", "", "", "", "", "", "");
                            log.debug("updated_migs", updated_migs)
                        }
                        else
                        {

                            let network_details = getNetworkCodes(result_code);
                            let network_code_id = network_details.id;
                            let response_text = network_details.response_text;
                            let status = network_details.status;
                            let description = network_details.description;


                            log.debug("Data", `result_code = ${result_code} | state = ${state} | result_message = ${result_message} | mid = ${mid} | Code_id = ${network_code_id}`)

                            let techFeeInvoiceId = techFee.generateInvoice(customer_id, techFeeAmount, invoice_type,building);
                            let techFeePayment = techFee.generatePayment(customer_id,invoice_type,techFeeInvoiceId,techFeeAmount,building,mid,state,ref,card_type_1,migs)


                            let updated_migs = updateMIGS(migs_id, result_code, state, result_message, mid, response_text, status, description,
                                network_code_id, expiry_date, card_holder, card_type_1, card_type_2, issuer_organization, pan_number, techFeeInvoiceId,techFeePayment);

                            log.debug("updated_migs", updated_migs)
                        }


                    }
                    else
                    {

                        let page1 = file.load({
                            id: "SuiteScripts/Payment Link/az_cms_thanks_for_payment.html"
                        });

                        let content = page1.getContents();
                        let html = ''

                        content = content.replace("/*header*/", "Issue on retrieving payment status");
                        content = content.replace("/*message*/", "Your payment status will be updated in 2 hours.");

                        html = content

                        context.response.write(html);

                    }
                }


            }
        } catch (err_onRequest) {
            log.debug("err_onRequest", err_onRequest)
        }
    }

    const getMIGSData = (ref) => {
        try {
            let migs_search = search.create({
                type: "customrecordaz_cms_migspaymentinterface",
                filters: ["custrecord_az_cms_migspayment_transno", "is", ref],
                columns: ["custrecord_az_cms_migspayments_invoices",'custrecord_az_cms_migspayment_paydetails',
                    'custrecord_az_cms_migspayments_cardtype','custrecord_az_cms_migspayments_merchid','custrecord_az_cms_migspayment_merchtxnre',
                    'custrecord_az_cms_migspayment_checkbox','custrecord_az_cms_migspayments_createdat','custrecord_az_cms_migspayment_transno',
                    'custrecord_az_cms_migspayment_amt','custrecord_az_cms_migspayment_message','custrecord_az_cms_migspayment_receiptno',
                    'custrecord_az_cms__migs_techfee_amt',

                ]
            });

            let searchResults = migs_search.run().getRange(0, 10);;

            if(searchResults)
            {
                let migsPaymentDetails = searchResults[0].getValue('custrecord_az_cms_migspayment_paydetails')
                let cardType = searchResults[0].getValue('custrecord_az_cms_migspayments_cardtype')
                let merchantId = searchResults[0].getValue('custrecord_az_cms_migspayments_merchid')
                let migs_merch_txn_ref = searchResults[0].getValue('custrecord_az_cms_migspayment_merchtxnre')
                let checkbox = searchResults[0].getValue('custrecord_az_cms_migspayment_checkbox')
                let matureDate = searchResults[0].getValue('custrecord_az_cms_migspayments_createdat')
                let MemoRef = searchResults[0].getValue('custrecord_az_cms_migspayment_transno')
                let paymentAmountMIGS = searchResults[0].getValue('custrecord_az_cms_migspayment_amt')
                let message = searchResults[0].getValue('custrecord_az_cms_migspayment_message')
                let checkNumber = searchResults[0].getValue('custrecord_az_cms_migspayment_receiptno')

                let id = searchResults[0].id
                let techFeeAmount =searchResults[0].getValue("custrecord_az_cms__migs_techfee_amt");
                let invoices = searchResults[0].getValue("custrecord_az_cms_migspayments_invoices")

                return {
                    "id": id,
                    "invoices": invoices,
                    "techFeeAmount":techFeeAmount,
                    migsPaymentDetails:migsPaymentDetails,
                    cardType,
                    merchantId,
                    migs_merch_txn_ref,
                    checkbox,
                    matureDate,
                    MemoRef,
                    paymentAmountMIGS,
                    message,
                    checkNumber
                };
            }
            else
            {
                return false;
            }
        } catch (err_getMIGSData) {
            log.debug("err_getMIGSData", err_getMIGSData)
        }
    }

    const getOrderStatus = (ref, migs_id, key, outlet_id) => {
        try {

            let encodedAuthString = getConfiguration();

            let url = "https://netsuitepaymentgw-staging.azurewebsites.net/api/splitpayments/order-status?outletId=c7c5f439-da5e-47d2-89ae-01fac2746ab2&orderRef="+ref+"&transactionId="+migs_id+"&authorizationKey=ZTM5MWE3MTUtODkyOC00ZDE0LTg4YjgtNDBhMjZmNzBjYTZlOjE3YzYyYzE4LWJhYzMtNDI5MC1iMTYyLWM3YzA2ZjExZmFlMQ=="
            let response = https.get({
                url: url,
                headers: {
                    "Content-Type": "application/json",
                    "Cache-Control": "no-cache",
                    "Authorization": "Basic " + encodedAuthString
                },

            });

            return response;

        } catch (err_getOrderStatus) {
            log.debug("err_getOrderStatus", err_getOrderStatus)
        }
    }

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

    const updateMIGS = (migs_id, result_code, state, result_message, mid, response_text, status,
                        description, network_code_id, expiry_date, card_holder, card_type_1, card_type_2, issuer_organization,
                        pan_number, techFeeInvoiceId,techFeePayment) => {
        try {
            let migs_record = record.load({
                type: "customrecordaz_cms_migspaymentinterface",
                id: migs_id
            });

            let creation_date = migs_record.getValue("created");

            creation_date = format.format({ value: creation_date, type: format.Type.DATE})



            migs_record.setValue("custrecord_az_cms_migspayments_createdat", creation_date);
            migs_record.setValue("custrecord_az_cms_migspayment_message", state);
            migs_record.setValue("custrecord_az_cms_migspayment_logs", result_message);
            migs_record.setValue("custrecord_az_cms_migspayments_merchid", mid);
            migs_record.setValue("custrecord_az_cms_migspayment_checkbox", true);
            migs_record.setValue("custrecord_az_cms_migspayment_receiptno", 1111);
            migs_record.setValue("custrecord_az_cms_migs_pg_code", network_code_id);
            migs_record.setValue("custrecord_az_cms_migs_pg_description", status + " - " + description);
            migs_record.setValue("custrecord_az_cms_migspayment_receiptno", 1111);

            migs_record.setValue("custrecord_az_cms_migs_expiry_date", expiry_date);
            migs_record.setValue("custrecord_az_cms_migs_card_holder", card_holder);
            migs_record.setValue("custrecord_az_cms_migspayments_cardtype", card_type_1);
            migs_record.setValue("custrecord_az_cms_migs_card_type2", card_type_2);
            migs_record.setValue("custrecord_az_cms_migs_issuer_organiz", issuer_organization);
            migs_record.setValue("custrecord_az_cms_migs_pan_number", pan_number);

            techFeeInvoiceId? migs_record.setValue("custrecord_az_cms__migs_techfee_invoice", techFeeInvoiceId):0;
            techFeePayment?migs_record.setValue("custrecord_az_cms__migs_techfee_receipt", techFeePayment):0;


            let updated_migs = migs_record.save({
                enableSourcing: true,
                ignoreMandatoryFields: true
            });

            return updated_migs
        } catch (err_updateMIGS) {
            log.debug("err_updateMIGS", err_updateMIGS)
        }
    }

    const getInvoiceData = (invoice_id) => {
        try {
            let invoices_search = search.create({
                type: "invoice",
                filters: ["internalid", "is", invoice_id],
                columns: ["custbody_az_cms_activitytype", "custbody_az_cms_building","entity"]
            });

            let searchResult = invoices_search.run().getRange(0, 10);

            if(searchResult.length != 0)
            {
                let activity_type = searchResult[0].getValue("custbody_az_cms_activitytype");
                let building = searchResult[0].getValue("custbody_az_cms_building");
                let customerId = searchResult[0].getValue("entity");

                return {
                    "activity_type": activity_type,
                    "building": building,
                    "customerId":customerId
                }
            }
        } catch (err_getInvoiceData) {
            log.debug("err_getInvoiceData", err_getInvoiceData)
        }
    }

    const getNetworkCodes = (code) => {
        try {
            let network_code_search = search.create({
                type: "customrecord_az_cms_network_pg_codes",
                filters: ["custrecord_az_cms_network_pg_code", "equalto", code],
                columns: ["custrecord_az_cms_network_pg_code", "custrecord_az_cms_network_pg_response", "custrecord_az_cms_network_pg_status", "custrecord_az_cms_network_pg_description"]
            });

            let searchResult = network_code_search.run().getRange(0, 10);
            log.debug("searchResult", searchResult)
            log.debug("code", code)
            if(searchResult)
            {
                let id = searchResult[0].id;
                let response_text = searchResult[0].getValue("custrecord_az_cms_network_pg_response");
                let status = searchResult[0].getValue("custrecord_az_cms_network_pg_status");
                let description = searchResult[0].getValue("custrecord_az_cms_network_pg_description");

                return {
                    "id": id,
                    "response_text": response_text,
                    "status": status,
                    "description": description
                }
            }
            else
            {
                return false;
            }
        } catch (err_getNetworkCodes) {
            log.debug("err_getNetworkCodes", err_getNetworkCodes)
        }
    }

    const getAuthorizationKey = (building, invoice_type) => {
        try {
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
                    return {
                        "outlet_id": searchResult[0].getValue("custrecord_az_cms_building_oamid"),
                        "key": searchResult[0].getValue("custrecord_az_cms_building_oashs1")
                    }
                }
                else if(invoice_type.toString() === "2") // Utility
                {
                    return {
                        "outlet_id": searchResult[0].getValue("custrecord_az_cms_building_utilitymid"),
                        "key": searchResult[0].getValue("custrecord_az_cms_building_utshs1")
                    }
                }
                else if(invoice_type.toString() === "3") // Fit-out
                {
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

    return {
        onRequest: onRequest
    }
});
