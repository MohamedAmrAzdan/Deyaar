/**
 *@NApiVersion 2.1
 *@NScriptType Suitelet
 */

define(['N/ui/serverWidget', 'N/record', 'N/format', 'N/search', 'N/task', "N/url", 'N/redirect', 'N/runtime', 'N/file', 'N/https', 'N/encode','/SuiteScripts/az_cms_tech_fee.js'
    ],
    function (serverWidget, record, format, search, task, url, redirect, runtime, file, https, encode,tech_Fee) {

        function onRequest(context) {

            if (context.request.method == 'GET') {
                try {


                    var userObj = runtime.getCurrentUser();
                    let current_user = userObj.roleId;
                    log.debug("current_user", current_user)

                    // var html = '<h3 style="text-align:center;margin-top:100px;">Payment Link under Maintenance, Please try again later</h3>'
                    // context.response.write(html);
                    



                    var uuid = context.request.parameters['uuid'];
                    log.debug('uuid', uuid)
                    var customerId = context.request.parameters['customer'];
                    var customerType = getCustomerType(customerId)


                    var building
                    var unitCode
                    var unitId
                    var merchantId
                    var buildingId
                    var accessCode
                    var shs1
                    var amaOperator
                    var amaPasswprd
                    //var bills=[]
                    if (uuid) {
                        var buildingunit = getBuidingAndUnit(uuid)

                        if (buildingunit !== false) {
                            building = buildingunit[0].getText('custrecord_az_cms_unit_building')
                            buildingId = buildingunit[0].getValue('custrecord_az_cms_unit_building')
                            unitCode = buildingunit[0].getValue('custrecord_az_cms_unit_code')
                            unitId = buildingunit[0].getValue('internalid')
                            //    log.debug('unitId', unitId)
                        }

                        var bills = getUnitBills(unitId, customerType, customerId)
                    //    log.debug('bills', bills)
                        var resp = tableResponse(bills)
                        //console.log('resp',resp)
                        var html = ''
                        if (buildingunit !== false && uuid) {
                            var page1 = file.load({
                                id: "SuiteScripts/Payment Link/index.html"
                            });
                            var content = page1.getContents();
                            content = content.replace("/* Building */", building);
                            content = content.replace("/* Unit Code */", unitCode);
                            content = content.replace("/* Invoice Data */", resp);
                            content = content.replace("/* Building Id */", buildingId);

                            html = content
                        }

                    }
                    else {
                        html += '<h3 style="text-align:center;margin-top:100px;">Expired Link. please contact your adminstrator</h3>'
                    }
                    context.response.write(html);

                }
                catch (err) {
                    log.debug('err in Getting', err)
                }
            }
            else {
                log.debug("Post Request", "Inside")
                var request = context.request
                log.debug('request', request)
                var building = request.parameters.payment_link_building
                var paymentDetails = request.parameters.payment_link_invoice_details
                var paymentInvObj = JSON.parse(request.parameters.payment_link_invoice_obj)
                var redirectUrl = request.parameters.payment_link_redirect_url
               // log.debug('redirectUrl', redirectUrl)
                log.debug('paymentInvObj[0]', paymentInvObj[0].invoiceId)
                log.debug('paymentInvObj', paymentInvObj)

                let invoice = paymentInvObj[0];
                let invoice_id = invoice.invoiceId;
                let invoice_type = "2"; // Utility 

                var total = request.parameters.payment_link_total

                let customer_id = getCustomer(invoice_id);
                let customer = getCustomerInfo(customer_id);

                const techFee = tech_Fee.createOrder();
                const techFeePercentage = techFee.getTechFee(building, invoice_type);
                const techFeeAmounts = techFee.calculateTechFee(total, techFeePercentage);
                let request_body = techFee.formatCreateOrderBody(techFeeAmounts.totalAmountincludingTechFee,techFeeAmounts.techFeeAmount,total, customer);
                log.debug("techFeePercentage", techFeePercentage)
                log.debug("techFeeAmounts", techFeeAmounts)

                //let request_body = formatCreateOrderBody(total, customer);
                log.debug("request_body", request_body)


                let authorization_key = getAuthorizationKey(building, invoice_type);
                let outlet_id = authorization_key.outlet_id;
                let key = authorization_key.key;
                log.debug("outlet_id", outlet_id);
                log.debug("key", key);

            //    let response = callCreateOrder(request_body, outlet_id, key);
                let response = techFee.callCreateOrder(request_body);


                log.debug("response", response)

                let response_code = JSON.parse(response.code);
                if(response_code === 200)
                {
                    let response_body = JSON.parse(response["body"])
                    log.debug("response_body", response_body);
    
                    let payment_link = response_body.PaymentLink;
                    let order_ref = response_body.OrderReference;
                    let state = response_body.State;
                    log.debug("payment_link", payment_link);
                    let created_migs = techFee.createMIGS(paymentInvObj, order_ref, state, techFeeAmounts.totalAmountincludingTechFee, building,techFeeAmounts.techFeeAmount ,total, "Payment Link");

                    //let created_migs = createMIGS(paymentInvObj, order_ref, state, total, building, customer);
                    log.debug("created_migs", created_migs);
    
    
                    let returned_value = redirect.redirect({
                        url: payment_link
                    });
                }      
                else
                {
                    let html = `<h3 style="text-align:center;margin-top:100px;">Can't proceed with payment now, please try again later.</h3>`
                    context.response.write(html);

                }              
            }

        }

        // Get Request Functions
        function getUnitBills(unitId, customerType, customer) {

            try {
                var filter = [['custbody_az_cms_unit', search.Operator.IS, unitId], 'and', ['mainline', search.Operator.IS, 'T'], 'and', ['custbody_az_cms_activitytype', search.Operator.IS, 2]]
                if (customerType == 1) {
                    if (customer) {
                        //  log.debug("invoiceType searv",invoiceType)
                        filter.push('and', [['entity', search.Operator.IS, customer], 'or', ["custbody_az_cms_customerunit.custrecord_az_cms_cu_type", "anyof", "2"]])
                    }
                }
                else if (customerType == 2) {
                    if (customer) {
                        //  log.debug("invoiceType searv",invoiceType)
                        filter.push('and', ['entity', search.Operator.IS, customer])
                    }
                }
                var paymentearch = search.create({
                    type: 'invoice',
                    filters: filter,
                    columns: ['internalid', 'trandate', 'total', 'amountremaining', 'tranid', 'class', 'currency', 'custbody_az_cms_building', 'custbody_az_cms_unit', 'class', 'status', 'amountpaid', 'memo', 'entity'],
                }).run();
                var results = paymentearch.getRange(0, 999);
                if (results != null && results.length > 0) {

                    return results
                }
                else {
                    return false
                }

            }
            catch (err) { log.debug('err in Search invoices', err) }
        }

        // Get Request Functions
        function getCustomerType(customer) {
            try {
                if (customer) {
                    var rs = search.create({
                        type: 'customer',
                        filters: [
                            ["internalid", search.Operator.IS, customer],
                        ],
                        columns: ['custentity_az_cms_primarycustomertype']
                    }).run();

                    var results = rs.getRange(0, 1);

                    if (results.length > 0) {
                        var customerType = results[0].getValue('custentity_az_cms_primarycustomertype')
                        return customerType
                    }
                }
                return ''
            }
            catch (err) {
                log.debug('err in getCustomerType', err)
            }
        }

        // Get Request Functions
        function getBuidingAndUnit(uuid) {

            try {
                var filter = ['custrecord_az_cms_unit_uuid', search.Operator.IS, uuid]

                var paymentearch = search.create({
                    type: 'customrecord_az_cms_unit',
                    filters: filter,
                    columns: ['internalid', 'custrecord_az_cms_unit_building', 'custrecord_az_cms_unit_code', 'custrecord_az_cms_unit_building.custrecord_az_cms_building_utilityaracc', 'custrecord_az_cms_unit_building.custrecord_az_cms_building_utilitymid'],
                }).run();
                var results = paymentearch.getRange(0, 1);
                if (results != null && results.length > 0) {
                    return results
                }
                else {
                    return false
                }

            }
            catch (err) { log.debug('err in Search invoices', err) }
        }

        // Get Request Functions
        const tableResponse = (bills) => {
            //return (
            var dom = ''
            bills.map(function (item, index) {
                if (item.getValue("status") == "open") {
                    dom += `<tr>
                        <td><input type="checkbox" class="singlechkbox" name="username" value="1" /></td>
                        <td> ${item.getValue("tranid")}</td>
                        <td hidden><input type="text" readonly class="invoice_id" value="${item.getValue('internalid')}" /></td>
                        <td> ${item.getText("entity")}</td>

                        <td> ${item.getValue("memo")} </td>
                        <td> ${item.getValue("trandate")}</td>

                        <td> ${item.getValue("total")} </td>
                        <td> ${item.getValue("amountpaid")}</td>
                        <td><input class="due_amt" type="text" value="${item.getValue('amountremaining')}" readonly /></td>
                        <td><input class="amount" type="number" min="0" /></td>
                    </tr>`
                }
            })
            return dom
            //)
        }

        // const step3GetOrderStatus = (access_token, ref) => {
        //     try {
        //         log.debug("ref", ref)
        //         let response = https.get({
        //             url: "https://api-gateway.sandbox.ngenius-payments.com/transactions/outlets/73084003-a3c0-48db-aa8e-dc2af1f64ebf/orders/" + ref,
        //             headers: {
        //                 // "Accept": "application/json",
        //                 "Authorization": "Bearer " + access_token
        //             }
        //         })
        //         return response
        //     } catch (errstep3GetOrderStatus) {
        //         log.debug("errstep3GetOrderStatus", errstep3GetOrderStatus)
        //     }
        // }

        // ----------------------------------------------- Post Request Functions -------------------------------------

        // const getConfigurationToken = () => {
        //     try {
        //         let config_search = search.create({
        //             type: "customrecord_az_cms_paym_gate_config",
        //             filters: ["internalid", "is", 1],
        //             columns: ["custrecord_az_cms_paym_config_token"]
        //         });

        //         let searchResult = config_search.run().getRange(0, 10);
                
        //         if(searchResult)
        //         {
        //             return searchResult[0].getValue("custrecord_az_cms_paym_config_token");
        //         }
        //         else
        //         {
        //             return false;
        //         }
        //     } catch (errgetConfigurationToken) {
        //         log.debug("errgetConfigurationToken", errgetConfigurationToken)
        //     }
        // }

        // const step1GetAccessToken = (fixed_token) => {
        //     try {
        //         let response = https.post({
        //             // body: JSON.stringify(data),
        //             url: "https://api-gateway.sandbox.ngenius-payments.com/identity/auth/access-token",
        //             headers: {
        //                 "content-type": "application/vnd.ni-identity.v1+json",
        //                 "accept": "application/vnd.ni-identity.v1+json",
        //                 "authorization": "Basic " + fixed_token
        //             }
        //         })
        //         return response
        //     } catch (errstep1GetAccessToken) {
        //         log.debug("errstep1GetAccessToken", errstep1GetAccessToken)
        //     }
        // }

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
        
        const formatCreateOrderBody = (total, customer) => {
            try {
                const body = {
                    "action": "PURCHASE",
                    "amount": {
                        "currencyCode": "AED",
                        "value": (total * 100).toFixed() // multiplied by 100 to avoid decimals
                    },
                    "merchantAttributes": {
                        "redirectUrl": "https://5843142.extforms.netsuite.com/app/site/hosting/scriptlet.nl?script=1901&deploy=1&compid=5843142&ns-at=AAEJ7tMQUrLDoSLOUo9toSZBxVHxq8yR9Q3yHWpY0hAjYWD-qiA",
                        "skipConfirmationPage": true
                    },
                    "emailAddress": customer.email.toString(),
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
        
        const getCustomer = (invoice_id) => {
            try {
                let invoice_search = search.create({
                    type: "invoice",
                    filters: ["internalid", "is", invoice_id],
                    columns: ["entity"]
                });

                let searchResult = invoice_search.run().getRange(0, 10);

                if(searchResult)
                {
                    return searchResult[0].getValue("entity");
                }
                else
                {
                    return false;
                }
            } catch (errgetCustomer) {
                log.debug("errgetCustomer", errgetCustomer)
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

        const createMIGS = (paymentInvObj, order_ref, state, total, building, customer) => {
            try {
                let migs_record = record.create({
                    type: "customrecordaz_cms_migspaymentinterface"
                });

                let invoice_info_arrays = getInvoices(paymentInvObj);
                let invoices_arr = invoice_info_arrays.invoices_arr;
                let amounts_arr = invoice_info_arrays.amounts_arr;
                let invoice_detail = invoice_info_arrays.invoice_detail

                let billing_address = customer.first_name + " " + customer.last_name + " " + customer.address + " " + customer.city + " " + customer.country;

                migs_record.setValue("custrecord_az_cms_migspayment_transno", order_ref);
                migs_record.setValue("custrecord_az_cms_migspayment_message", state);
                migs_record.setValue("custrecord_az_cms_migspayment_comment", "Network Payment Gateway");
                migs_record.setValue("custrecord_az_cms_migspayments_invoices", invoices_arr);
                migs_record.setValue("custrecord_az_cms_migspayment_paydetails", invoice_detail);
                migs_record.setValue("custrecord_az_cms_migspayment_building", building);
                migs_record.setValue("custrecord_az_cms_migspayment_amt", total);
                migs_record.setValue("custrecord_az_migs_bankamount", total);
                migs_record.setValue("custrecord_az_cms_migspayment_paymentfro", "Payment Link");
                migs_record.setValue("custrecord_az_cms_migs_customer_address", billing_address);
                migs_record.setValue("custrecord_az_cms_migs_customer_email", customer.email);


                let created_migs = migs_record.save();
                return created_migs;
                // return 0;
            } catch (err_createMIGS) {
                log.debug("err_createMIGS", err_createMIGS)
            }
        }

        const getInvoices = (paymentInvObj) => {
            try {
                let invoices_arr = [];
                let amounts_arr = [];

                let invoice_detail = "";
                let invoice_id;
                let invoice_amount;
                for(let i = 0; i < paymentInvObj.length; i++)
                {
                    invoice_id = paymentInvObj[i].invoiceId;
                    invoice_amount = paymentInvObj[i].amount;

                    invoice_detail = invoice_detail + invoice_id + "-" + invoice_amount + "H";

                    invoices_arr.push(invoice_id);
                    amounts_arr.push(invoice_amount);
                }

                return {
                    "invoices_arr": invoices_arr,
                    "amounts_arr": amounts_arr,
                    "invoice_detail": invoice_detail
                }
            } catch (err_getInvoices) {
                log.debug("err_getInvoices", err_getInvoices)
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
        };
    })