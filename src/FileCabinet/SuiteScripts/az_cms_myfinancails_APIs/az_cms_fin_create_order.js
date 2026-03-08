/**
 * @NApiVersion 2.1
 * @NScriptType Restlet
 */
define(['N/https', 'N/log', 'N/search', 'N/encode', 'N/record', 'N/format', '/SuiteScripts/az_cms_tech_fee.js'],
    function (https, log, search, encode, record, format, tech_Fee) {
    function doPost(context) {
        try {
            const customerId = context.customerId; // List of invoice IDs
            const language = context.language; // List of invoice IDs
            const buildingId = context.buildingId; 
            const invoiceTypeId = context.invoiceTypeId; 
            const invoices = context.invoices; 
           // const redirectUrl = context.redirectUrl;

            const techFee = tech_Fee.createOrder();

            const totalAmount = techFee.getTotalAmount(invoices);
            //let totalAmount = invoices.reduce((sum, invoice) => sum + invoice.amount, 0);
            log.debug('totalAmount',totalAmount)
           
            
            if (!invoices || !customerId || !language || !invoiceTypeId || !buildingId ) {
                return createErrorResponse(400,`Missing required parameters.`)
            }

            let customer = getCustomerInfo(customerId);
            log.debug("customer", customer)

            const techFeePercentage = techFee.getTechFee(buildingId, invoiceTypeId);
            const techFeeAmounts = techFee.calculateTechFee(totalAmount, techFeePercentage);

            // let techFeePercentage = getTechFee(buildingId, invoiceTypeId);
            // let techFeeAmount = (techFeePercentage * totalAmount)/100;

            //let totalAmountincludingTechFee = techFeeAmount ? totalAmount + techFeeAmount : totalAmount;

            let request_body = formatCreateOrderBody(techFeeAmounts.totalAmountincludingTechFee,techFeeAmounts.techFeeAmount,totalAmount, customer);
            log.debug("request_body", request_body)

            let response = callCreateOrder(request_body);
            log.debug("response", response)

            let response_code = JSON.parse(response.code)
            log.debug("response_code", response_code);
      
            if(response_code === 200)
                {
                    let response_body = JSON.parse(response["body"])
                    log.debug("response_body", response_body);
    
                    let payment_link = response_body.PaymentLink;
                    let order_ref = response_body.OrderReference;
                    let state = response_body.State;
    
                    log.debug("payment_link", payment_link);
    
                    let created_migs = createMIGS(invoices, order_ref, state, techFeeAmounts.totalAmountincludingTechFee, buildingId,techFeeAmounts.techFeeAmount, totalAmount );
                    log.debug("created_migs", created_migs);
    
                    const data = {
                        paymentLink:payment_link,
                        orderRef:order_ref,
                    }
                    return createSuccessResponse(200,data);
                } else {
                return createErrorResponse(400,`Can't proceed with payment now, please try again later.`)
            }
        } catch (e) {
            log.error('Error in RESTlet', e);
            return createErrorResponse(500,`internal server error`)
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

     const callCreateOrder = (body) => {
        try {

            let encodedAuthString = getConfiguration();

            let response = https.post({
                url: "https://netsuitepaymentgw-staging.azurewebsites.net/api/splitpayments/create-order?outletId=c7c5f439-da5e-47d2-89ae-01fac2746ab2&authorizationKey=ZTM5MWE3MTUtODkyOC00ZDE0LTg4YjgtNDBhMjZmNzBjYTZlOjE3YzYyYzE4LWJhYzMtNDI5MC1iMTYyLWM3YzA2ZjExZmFlMQ==",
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

    
    const formatCreateOrderBody = (total, techFeeAmount,totalAmount, customer) => {
        try {
            const body ={
                "action": "PURCHASE",
                "amount": {
                "currencyCode": "AED",
                    "value": (total * 100).toFixed()
            },
                "settlements": [
                {
                    "outletId": "ab0a7174-8472-47b3-a862-4b967de08233",
                    "amount": {
                        "currencyCode": "AED",
                        "value": (totalAmount * 100).toFixed()
                    }
                },
                {
                    "outletId": "0dba2b6e-a38b-4528-8db4-f2d783e2efdd",
                    "amount": {
                        "currencyCode": "AED",
                        "value": (techFeeAmount * 100).toFixed()
                    }
                }
            ],
                "merchantAttributes": {
                "redirectUrl": "https://5843142-sb2.extforms.netsuite.com/app/site/hosting/scriptlet.nl?script=1972&deploy=1&compid=5843142_SB2&ns-at=AAEJ7tMQG2rg9XFA9yHPfiKvt-T-VhJT4wfbJRDhmjkOVJQsViM",
                    "skipConfirmationPage" : true
            },
                "emailAddress": customer.email.toString(),
                "billingAddress": {
                    "firstName": customer.first_name,
                    "lastName": customer.last_name,
                    "address1": customer.address,
                    "city": customer.city,
                    "countryCode": customer.country
                }
            }

            return JSON.stringify(body);
            
        } catch (err) {
            log.debug("Error in formatCreateOrderBody", err);
            return null; // Return null if there's an error
        }
    };
    
    const createMIGS = (invoices, order_ref, state, totalincludingTechFee, building,techFeeAmount, totalAmountexecludingTechFee) => {
        try {
            let migs_record = record.create({
                type: "customrecordaz_cms_migspaymentinterface"
            });

            let invoice_info_arrays = getInvoices(invoices);
            let invoices_arr = invoice_info_arrays.invoices_arr;
            let amounts_arr = invoice_info_arrays.amounts_arr;
            let invoice_detail = invoice_info_arrays.invoice_detail

            log.debug("invoice_info_arrays", invoice_info_arrays)
            
            migs_record.setValue("custrecord1754", techFeeAmount);

            migs_record.setValue("custrecord_az_cms_migspayment_transno", order_ref);
            migs_record.setValue("custrecord_az_cms_migspayment_message", state);
            migs_record.setValue("custrecord_az_cms_migspayment_comment", "Network Payment Gateway");
            migs_record.setValue("custrecord_az_cms_migspayments_invoices", invoices_arr);
            migs_record.setValue("custrecord_az_cms_migspayment_paydetails", invoice_detail);
            migs_record.setValue("custrecord_az_cms_migspayment_building", building);
            migs_record.setValue("custrecord_az_cms_migspayment_amt", totalAmountexecludingTechFee);
            migs_record.setValue("custrecord_az_migs_bankamount", totalincludingTechFee);
            migs_record.setValue("custrecord_az_cms_migspayment_paymentfro", "DCM Mobile APP"); 


            let created_migs = migs_record.save();
            return created_migs;
        } catch (err_createMIGS) {
            log.debug("err_createMIGS", err_createMIGS)
        }
    }

    const getInvoices = (invoices) => {
        try {
            
            let invoice_detail = "";
         
            for(let i = 0; i < invoices.length; i++)
            {
                const invoice_id = invoices[i].id;
                const invoice_amount = invoices[i].amount;

                invoice_detail = invoice_detail + invoice_id + "-" + invoice_amount + "H";
            }


            return {
                "invoices_arr": invoices.map(invoice => invoice.id),
                "amounts_arr":  invoices.map(invoice => invoice.amount),
                "invoice_detail": invoice_detail
            }
        } catch (err_getInvoices) {
            log.debug("err_getInvoices", err_getInvoices)
        }
    }
    const  getTechFee = (buildingId, invoiceType) => {
        try {
            invoiceType = parseInt(invoiceType);
            const buildingSearch = search.create({
                type: 'customrecord_az_cms_building',
                filters: [
                    ['internalid','is',buildingId]
                ],
                columns: ['custrecord1751','custrecord1752','custrecord1753'],
            }).run().getRange(0,1);

            if(buildingSearch.length > 0){
                const building = buildingSearch[0];
                const AssociationTechFee = building.getValue('custrecord1751');
                const UtillityTechFee = building.getValue('custrecord1752');
                const FitOutTechFee = building.getValue('custrecord1753');
                let techFee;
                switch (invoiceType) {
                    case 1:
                      techFee = AssociationTechFee;
                      break;
                    case 2:
                      techFee = UtillityTechFee;
                      break;
                    case 3:
                      techFee =  FitOutTechFee;
                      break;
                    default:
                      return 0;
                  }
                  log.debug('Tech Fee: ',techFee);
                  log.debug('Invoice Type Tech Fee: ',invoiceType)
                  return techFee;

            }
            return 0;
        } catch (errorGetTechFee) {
            log.debug('errorGetTechFee',errorGetTechFee)
        }
    }
    const createSuccessResponse = (statusCode, data) => {
        return JSON.stringify({
            status: statusCode,
            success: true,
            data
        });
    };

    const createErrorResponse = (statusCode, errorMessage) => {
        return JSON.stringify({
            status: statusCode,
            success: false,
            error: errorMessage
        });
    }
    return {
        post: doPost
    };
});
