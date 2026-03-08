/**
 * @NApiVersion 2.1
 */
define(['N/https', 'N/log', 'N/search', 'N/encode', 'N/record','N/http'],
    function (https, log, search, encode, record, http) {

        const createOrder = ()=> {
            const getBuildingData=(buildingId, invoiceType)=>{
                try {
                    invoiceType =parseInt(invoiceType)
                    const AssociationMainOutletId='custrecord_az_cms_associat_servi_outleti'
                    const UtilityMainOutletId='custrecord_az_cms_utility_servi_outleti'
                    const FitoutMainOutletId='custrecord_az_cms_fitout_servi_outleti'

                    const AssociationTechfeeOutletIdFieldId='custrecord_az_cms_associat_servit_outlet'
                    const UtilityTechfeeOutletIdFieldId='custrecord_az_cms_utility_servit_outlet'
                    const FitoutTechfeeOutletIdFieldId='custrecord_az_cms_fitout_servit_outlet'
                    let mainOutletId;
                    let masterOutletIdFieldId;

                    switch (invoiceType) {
                        case 1:
                            mainOutletId = AssociationMainOutletId;
                            masterOutletIdFieldId = AssociationTechfeeOutletIdFieldId;
                            break;
                        case 2:
                            mainOutletId = UtilityMainOutletId;
                            masterOutletIdFieldId = UtilityTechfeeOutletIdFieldId;
                            break;
                        case 3:
                            mainOutletId = FitoutMainOutletId;
                            masterOutletIdFieldId = FitoutTechfeeOutletIdFieldId;
                            break;
                        default:
                            return 0;
                    }
                    let building_search = search.create({
                        type: "customrecord_az_cms_building",
                        filters: ["internalid", "is", buildingId],
                        columns:[mainOutletId, masterOutletIdFieldId]
                    });

                    let searchResult = building_search.run().getRange(0, 10);
                    let buildindg = searchResult[0];
                    const main = buildindg.getValue(mainOutletId);
                    const techfee = buildindg.getValue(masterOutletIdFieldId);

                    const obj = {
                        main,
                        techfee
                    }
                    log.debug('obj',obj)
                    return obj;

                } catch (errorgetBuildingData) {
                    log.debug('errorgetBuildingData',errorgetBuildingData)
                }
            };
            this.getTotalAmount = function (invoices) {
                try {
                    let totalAmount = invoices.reduce((sum, invoice) => sum + invoice.amount, 0);
                    log.debug('totalAmount', totalAmount)
                    return totalAmount;
                } catch (errorGetTotalAmount) {
                    log.debug('errorGetTotalAmount', errorGetTotalAmount)
                }
            }
            this.getTechFee = function (buildingId, invoiceType) {
                try{
                    invoiceType = parseInt(invoiceType);
                    const buildingSearch = search.create({
                        type: 'customrecord_az_cms_building',
                        filters: [
                            ['internalid','is',buildingId]
                        ],
                        columns: ['custrecord_az_dcm_assciation_techfee','custrecord_az_dcm_utility_techfee','custrecord_az_dcm_fitout_techfee'],
                    }).run().getRange(0,1);

                    if(buildingSearch.length > 0){
                        const building = buildingSearch[0];
                        const AssociationTechFee = building.getValue('custrecord_az_dcm_assciation_techfee');
                        const UtillityTechFee = building.getValue('custrecord_az_dcm_utility_techfee');
                        const FitOutTechFee = building.getValue('custrecord_az_dcm_fitout_techfee');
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
                        return techFee? techFee : 0;
                    }
                    return 0;
                } catch (errorGetTechFee) {
                    log.debug('errorGetTechFee',errorGetTechFee)
                }
            }
            this.calculateTechFee = function (totalAmount, techFeePercentage) {
                try {

                    log.debug('totalAmount',totalAmount)
                    totalAmount = parseFloat(totalAmount);
                    let techFeeAmount = (techFeePercentage * totalAmount)/100;
                    let totalAmountincludingTechFee = techFeeAmount ? (totalAmount + techFeeAmount) : totalAmount;
                    log.debug('totalAmountincludingTechFee', totalAmountincludingTechFee)

                    return {totalAmountincludingTechFee, techFeeAmount};
                }catch (errorCalculateTechFee) {
                    log.debug('errorCalculateTechFee',errorCalculateTechFee)
                }
            }
            this.getBuildingAPIData = function (buildingId, invoiceType){
                try {

                    invoiceType =parseInt(invoiceType)
                    const AssociationAPIKeyFieldId='custrecord_az_cms_associat_apikey'
                    const UtilityAPIKeyFieldId='custrecord_az_cms_utility_apikey'
                    const FitoutAPIKeyFieldId='custrecord_az_cms_fitout_apikey'
                    const AssociationMasterOutletIdFieldId='custrecord_az_cms_association_mas_outlet'
                    const UtilityMasterOutletIdFieldId='custrecord_az_cms_utility_mas_outlet'
                    const FitoutMasterOutletIdFieldId='custrecord_az_cms_fitout_mas_outlet'
                    let APIKeyFieldId;
                    let masterOutletIdFieldId;

                    switch (invoiceType) {
                        case 1:
                            APIKeyFieldId = AssociationAPIKeyFieldId;
                            masterOutletIdFieldId = AssociationMasterOutletIdFieldId;
                            break;
                        case 2:
                            APIKeyFieldId = UtilityAPIKeyFieldId;
                            masterOutletIdFieldId = UtilityMasterOutletIdFieldId;
                            break;
                        case 3:
                            APIKeyFieldId = FitoutAPIKeyFieldId;
                            masterOutletIdFieldId = FitoutMasterOutletIdFieldId;
                            break;
                        default:
                            return 0;
                    }
                    let building_search = search.create({
                        type: "customrecord_az_cms_building",
                        filters: ["internalid", "is", buildingId],
                        columns:[APIKeyFieldId, masterOutletIdFieldId]
                    });

                    let searchResult = building_search.run().getRange(0, 10);
                    let buildindg = searchResult[0];
                    const key = buildindg.getValue(APIKeyFieldId);
                    const masterOutletId = buildindg.getValue(masterOutletIdFieldId);

                    const obj = {
                        key,
                        masterOutletId
                    }

                    return obj;

                } catch (errorgetBuildingData) {
                    log.debug('errorgetBuildingData',errorgetBuildingData)
                }
            };
            this.callCreateOrder = (body, key, masterOutletId) => {
                try {
                    log.debug('body', body)
                    let url = `https://netsuitepaymentgw-staging.azurewebsites.net/api/splitpayments/create-order?outletId=${masterOutletId}&authorizationKey=${key}`
                        log.debug('url', url)
                    let encodedAuthString = getConfiguration();
                    let response = https.post({
                        url: url,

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
            this.getConfiguration = ()=> {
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
            };
            this.formatAuth = (user_name, password) => {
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
            };
            this.formatCreateOrderBody = (total, techFeeAmount,totalAmount, customer, buildingId, invoiceType) => {
                try {
                    const outletId = getBuildingData(buildingId,invoiceType);
                    log.debug('outletId in buildings',outletId)
                    const main = outletId.main;
                    const techfee = outletId.techfee;
                    const body ={
                        "action": "PURCHASE",
                        "amount": {
                            "currencyCode": "AED",
                            "value": (parseFloat(total) * 100).toFixed()
                        },
                        "settlements": [
                            {
                                "outletId":main,
                                "amount": {
                                    "currencyCode": "AED",
                                    "value": (totalAmount * 100).toFixed()
                                }
                            },
                            {
                                "outletId": techfee,
                                "amount": {
                                    "currencyCode": "AED",
                                    "value": (techFeeAmount * 100).toFixed()
                                }
                            }
                        ],
                        "merchantAttributes": {
                            "redirectUrl": "https://5843142-sb2.extforms.netsuite.com/app/site/hosting/scriptlet.nl?script=2091&deploy=1&compid=5843142_SB2&ns-at=AAEJ7tMQ6NNFPjhJmbCb8rQoFitpemNe7v5AxGzha5xyZJhPmI8",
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
            this.getInvoices = (invoices) => {
                try {

                    let invoice_detail = "";

                    log.debug('invoices[i].invoiceId',invoices[0].invoiceId)
                    for(let i = 0; i < invoices.length; i++)
                    {
                        const invoice_id = invoices[i].id ? invoices[i].id :invoices[i].invoiceId;
                        const invoice_amount = invoices[i].amount;

                        invoice_detail = invoice_detail + invoice_id + "-" + invoice_amount + "H";
                    }


                    return {
                        "invoices_arr": invoices.map(invoice => invoice.id? invoice.id : invoice.invoiceId ),
                        "amounts_arr":  invoices.map(invoice => invoice.amount),
                        "invoice_detail": invoice_detail
                    }
                } catch (err_getInvoices) {
                    log.debug("err_getInvoices", err_getInvoices)
                }
            }
            this.createMIGS = (invoices, order_ref, state, totalincludingTechFee, building, techFeeAmount, totalAmountexecludingTechFee, paymentFrom) => {
                try {
                    let migs_record = record.create({
                        type: "customrecordaz_cms_migspaymentinterface"
                    });

                    let invoice_info_arrays = getInvoices(invoices);
                    let invoices_arr = invoice_info_arrays.invoices_arr;
                    let amounts_arr = invoice_info_arrays.amounts_arr;
                    let invoice_detail = invoice_info_arrays.invoice_detail

                    log.debug("invoice_info_arrays", invoice_info_arrays)

                    migs_record.setValue("custrecord_az_cms__migs_techfee_amt", techFeeAmount);

                    migs_record.setValue("custrecord_az_cms_migspayment_transno", order_ref);
                    migs_record.setValue("custrecord_az_cms_migspayment_message", state);
                    migs_record.setValue("custrecord_az_cms_migspayment_comment", "Network Payment Gateway");
                    migs_record.setValue("custrecord_az_cms_migspayments_invoices", invoices_arr);
                    migs_record.setValue("custrecord_az_cms_migspayment_paydetails", invoice_detail);
                    migs_record.setValue("custrecord_az_cms_migspayment_building", building);
                    migs_record.setValue("custrecord_az_cms_migspayment_amt", totalAmountexecludingTechFee);
                    migs_record.setValue("custrecord_az_migs_bankamount", totalincludingTechFee);
                    migs_record.setValue("custrecord_az_cms_migspayment_paymentfro", paymentFrom);

                    migs_record.setValue("custrecord_az_cms_migs_techfee_bankamoun", totalincludingTechFee);

                    let created_migs = migs_record.save();
                    return created_migs;
                } catch (err_createMIGS) {
                    log.debug("err_createMIGS", err_createMIGS)
                }
            }

            return {
                getTotalAmount,
                getTechFee,
                calculateTechFee,
                formatAuth,
                getConfiguration,
                callCreateOrder,
                formatCreateOrderBody,
                createMIGS,
                getBuildingAPIData
            };
        }
        const generateRecords = ()=> {
            const getAccount=(activityTypeId)=>{
                try {
                    let building_search = search.create({
                        type: "customrecord_az_cms_invoicetype",
                        filters: ["internalid", "is", activityTypeId],
                        columns: ["custrecord1631"]
                    });

                    let searchResult = building_search.run().getRange(0, 1);
                    let buildindg = searchResult[0];
                    const AR_Acount = buildindg.getValue('custrecord1631');
                    log.debug('AR_Acount',AR_Acount)

                    return AR_Acount;

                } catch (errorgetAccount) {
                    log.debug('errorgetAccount',errorgetAccount)
                }
            };
            const getBuildingData=(buildingId)=>{
                try {
                    let building_search = search.create({
                        type: "customrecord_az_cms_building",
                        filters: ["internalid", "is", buildingId],
                        columns: ["custrecord_az_cms_ar_account_tech_fee", "custrecord_az_cms_util_fitou_acc_techfee", "custrecord_az_cms_gl_item_techfee",
                            "custrecord_az_cms_associat_acc_techfee"
                        ]
                    });

                    let searchResult = building_search.run().getRange(0, 10);
                    let buildindg = searchResult[0];
                    const AR_Acount = buildindg.getValue('custrecord_az_cms_ar_account_tech_fee');
                    const utilitFitoutBank = buildindg.getValue('custrecord_az_cms_util_fitou_acc_techfee');
                    const GLImpact = buildindg.getValue('custrecord_az_cms_gl_item_techfee');
                    const associationBank = buildindg.getValue('custrecord_az_cms_associat_acc_techfee');

                    const obj = {
                        AR_Acount,
                        utilitFitoutBank,
                        GLImpact,
                        associationBank
                    }

                    return obj;

                } catch (errorgetBuildingData) {
                    log.debug('errorgetBuildingData',errorgetBuildingData)
                }
            };
            this.getBuildingAPIData = function (buildingId, invoiceType){
                try {
                    invoiceType =parseInt(invoiceType)
                    const AssociationAPIKeyFieldId='custrecord_az_cms_associat_apikey'
                    const UtilityAPIKeyFieldId='custrecord_az_cms_utility_apikey'
                    const FitoutAPIKeyFieldId='custrecord_az_cms_fitout_apikey'
                    const AssociationMasterOutletIdFieldId='custrecord_az_cms_association_mas_outlet'
                    const UtilityMasterOutletIdFieldId='custrecord_az_cms_utility_mas_outlet'
                    const FitoutMasterOutletIdFieldId='custrecord_az_cms_fitout_mas_outlet'
                    let APIKeyFieldId;
                    let masterOutletIdFieldId;

                    switch (invoiceType) {
                        case 1:
                            APIKeyFieldId = AssociationAPIKeyFieldId;
                            masterOutletIdFieldId = AssociationMasterOutletIdFieldId;
                            break;
                        case 2:
                            APIKeyFieldId = UtilityAPIKeyFieldId;
                            masterOutletIdFieldId = UtilityMasterOutletIdFieldId;
                            break;
                        case 3:
                            APIKeyFieldId = FitoutAPIKeyFieldId;
                            masterOutletIdFieldId = FitoutMasterOutletIdFieldId;
                            break;
                        default:
                            return 0;
                    }
                    let building_search = search.create({
                        type: "customrecord_az_cms_building",
                        filters: ["internalid", "is", buildingId],
                        columns:[APIKeyFieldId, masterOutletIdFieldId]
                    });

                    let searchResult = building_search.run().getRange(0, 10);
                    let buildindg = searchResult[0];
                    const key = buildindg.getValue(APIKeyFieldId);
                    const masterOutletId = buildindg.getValue(masterOutletIdFieldId);

                    const obj = {
                        key,
                        masterOutletId
                    }

                    return obj;

                } catch (errorgetBuildingData) {
                    log.debug('errorgetBuildingData',errorgetBuildingData)
                }
            };

            this.generateInvoice = function createInvoice(customerId, rate, activity_type, buildingId) {
                try {
                    log.debug('activity_type in generate records',activity_type)
                    log.debug('activity_type in generate records',typeof(activity_type))
                    activity_type = parseInt(activity_type)

                    const buildingData = getBuildingData(buildingId);
                    let bank;
                    let activity;
                    let subsidiary;
                    let class1;
                    let form;
                    log.debug('customer',customerId)

                    if(activity_type == 1){//assoication
                        class1 = 6
                        subsidiary = 98;
                        activity = 72;
                        form = 139;
                        bank = buildingData.associationBank
                        log.debug('associationBank',bank)
                    }else if (activity_type == 2 || activity_type == 3){//utility or fitout
                        class1 = 7;
                        subsidiary = 97;
                        activity = 73;
                        form = 150;
                        bank = buildingData.utilitFitoutBank
                        log.debug('utilityandfitoutBank',bank)

                    }else{
                        log.debug('activityType','Not association, utility or fitout');
                        return null;
                    }
                    //const account = buildingData.AR_Acount;
                    const invoiceRecord = record.create({
                        type: record.Type.INVOICE,
                        //isDynamic: true
                    });

                    invoiceRecord.setValue({ fieldId: 'customform', value: form }); // Asssociation Fee  150
                    invoiceRecord.setValue({ fieldId: 'memo', value: 'Tech Fee Inclusive of VAT (Auto Generated)' }); // Asssociation Fee

                    invoiceRecord.setValue({ fieldId: 'entity', value: customerId }); // Set
                    invoiceRecord.setValue({ fieldId: 'class', value: class1 }); // Set to DCM
                    invoiceRecord.setValue({ fieldId: 'subsidiary', value: subsidiary }); // Set
                    invoiceRecord.setValue({ fieldId: 'account', value: getAccount(activity) }); // Set
                    invoiceRecord.setValue({ fieldId: 'approvalstatus', value: 2 }); // Set

                    invoiceRecord.setValue({ fieldId: 'custbody_az_cms_building', value: buildingId }); // Set
                    invoiceRecord.setValue({ fieldId: 'custbody_az_deyaar_bank', value:bank}); // Set
                    invoiceRecord.setValue({ fieldId: 'custbody_az_cms_invoicetype', value: activity }); // Set
                    invoiceRecord.setValue({ fieldId: 'custbody_az_cms_activitytype', value: activity_type }); // Set


                    invoiceRecord.insertLine({ sublistId: 'item', line:0});
                    invoiceRecord.setSublistValue({ sublistId: 'item', fieldId: 'item', value: 1156, line:0 }); // Item ID
                    invoiceRecord.setSublistValue({ sublistId: 'item', fieldId: 'quantity', value: 1,    line:0}); // Quantity
                    invoiceRecord.setSublistValue({ sublistId: 'item', fieldId: 'grossamt', value:rate,    line:0}); // Rate
                    // invoiceRecord.commitLine({ sublistId: 'item' });


                    const invoiceId = invoiceRecord.save({
                        ignoreMandatoryFields:true,
                        // enableSourcing:true
                    });

                    log.debug('Invoice Created', `Invoice ID: ${invoiceId}`);
                    return invoiceId;
                } catch (error) {
                    log.debug('Error Creating Invoice', error);
                    throw error;
                }
            }
            this.generatePayment = function createCustomerPayment(customer,activity_type, invoice, amount,building, mid, message, ref,cardType, migs) {
                try {
                    const buildingData = getBuildingData(building);

                    let payment = record.create({
                        type: record.Type.CUSTOMER_PAYMENT,
                        isDynamic: true
                    });
                    let bank;
                    let activity;
                    let subsidiary;
                    let class1;

                    if(activity_type == 1){
                        class1 = 6
                        subsidiary = 98;
                        activity = 72;
                        bank = buildingData.associationBank
                        log.debug('associationBank',bank)
                    }else{
                        class1 = 7;
                        subsidiary = 97;
                        activity = 73;
                        bank = buildingData.utilitFitoutBank
                        log.debug('utilityandfitoutBank',bank)

                    }
                    // Set customer (Replace with actual Customer Internal ID)
                    payment.setValue({ fieldId: 'customer', value: customer });

                    log.debug('activity_type',activity_type)
                    log.debug('subsidiary',subsidiary)
                    log.debug('class1',class1)
                    log.debug('building',building)
                    log.debug('bank',bank)
                    log.debug('buildingData',buildingData)
                    log.debug('amount',amount)
                    log.debug('migs',migs)


                    payment.setValue({ fieldId: 'custbody_az_cms_activitytype', value: activity_type });
                    payment.setValue({ fieldId: 'subsidiary', value: subsidiary });
                    payment.setValue({ fieldId: 'class', value: class1 });
                    payment.setValue({ fieldId: 'custbody_az_cms_building', value: building });
                    payment.setValue({ fieldId: 'custbody_az_cms_bank_account', value: bank });
                    payment.setValue({ fieldId: 'aracct', value: getAccount(activity) });
                    payment.setValue({ fieldId: 'custbody_az_cms_maturitydate', value: new Date() });
                    payment.setValue({ fieldId: 'trandate', value: new Date() });

                    payment.setValue({ fieldId: 'memo', value: 'Tech Fee' });
                    payment.setValue({ fieldId: 'custbodyaz_cms_transactionno', value: ref });
                    payment.setValue({ fieldId: 'paymentmethod', value: 7 });
                    payment.setValue({ fieldId: 'custbody_az_cms_message', value: message });
                    payment.setValue({ fieldId: 'custbody_az_cms_cardtype', value: cardType });
                    payment.setValue({ fieldId: 'custbody_az_cms_custpayment_migsamt', value: migs.paymentAmountMIGS });
                    payment.setValue({ fieldId: 'custbody_az_cms_custpayment_migsdetail', value:  migs.migsPaymentDetails});
                    payment.setValue({ fieldId: 'custbody_az_cms_merchantid', value:mid });
                    payment.setValue({ fieldId: 'checknum', value: 1111 });



                    // payment.setValue({ fieldId: 'aracct', value: account });

                    // Set payment amount
                    payment.setValue({ fieldId: 'payment', value: parseFloat(amount) });

                    let lineCount = payment.getLineCount({ sublistId: 'apply' });
                    log.debug('lineCount',lineCount)

                    for (let i = 0; i < lineCount; i++) {
                        let docId = payment.getSublistValue({ sublistId: 'apply', fieldId: 'doc', line: i });
                        log.debug('docId',docId)
                        if (docId == invoice) {
                            log.debug('docId',docId +' > '+invoice+ ' > '+i)
                            payment.selectLine({ sublistId: 'apply', line: i });
                            payment.setCurrentSublistValue({ sublistId: 'apply', fieldId: 'apply', value: true, line:i});
                            payment.setCurrentSublistValue({ sublistId: 'apply', fieldId: 'amount', value: parseFloat(amount),line:i  });
                            payment.commitLine({ sublistId: 'apply' });
                            break;
                        }
                    }
                    // Save the payment record
                    let paymentId = payment.save({
                        ignoreMandatoryFields:true,
                        enableSourcing:true
                    });
                    log.debug('Customer Payment Created:', paymentId);
                    return paymentId;
                } catch (e) {
                    log.error('Error Creating Payment', e);
                }
            }
            this.getBuildingAPIData=(buildingId, invoiceType)=>{
                try {
                    invoiceType =parseInt(invoiceType)
                    const AssociationAPIKeyFieldId='custrecord_az_cms_associat_apikey'
                    const UtilityAPIKeyFieldId='custrecord_az_cms_utility_apikey'
                    const FitoutAPIKeyFieldId='custrecord_az_cms_fitout_apikey'
                    const AssociationMasterOutletIdFieldId='custrecord_az_cms_association_mas_outlet'
                    const UtilityMasterOutletIdFieldId='custrecord_az_cms_utility_mas_outlet'
                    const FitoutMasterOutletIdFieldId='custrecord_az_cms_fitout_mas_outlet'
                    let APIKeyFieldId;
                    let masterOutletIdFieldId;

                    switch (invoiceType) {
                        case 1:
                            APIKeyFieldId = AssociationAPIKeyFieldId;
                            masterOutletIdFieldId = AssociationMasterOutletIdFieldId;
                            break;
                        case 2:
                            APIKeyFieldId = UtilityAPIKeyFieldId;
                            masterOutletIdFieldId = UtilityMasterOutletIdFieldId;
                            break;
                        case 3:
                            APIKeyFieldId = FitoutAPIKeyFieldId;
                            masterOutletIdFieldId = FitoutMasterOutletIdFieldId;
                            break;
                        default:
                            return 0;
                    }
                    let building_search = search.create({
                        type: "customrecord_az_cms_building",
                        filters: ["internalid", "is", buildingId],
                        columns: [APIKeyFieldId, masterOutletIdFieldId]
                    });

                    let searchResult = building_search.run().getRange(0, 10);
                    let buildindg = searchResult[0];
                    const key = buildindg.getValue(APIKeyFieldId);
                    const masterOutletId = buildindg.getValue(masterOutletIdFieldId);

                    const obj = {
                        key,
                        masterOutletId
                    }

                    return obj;

                } catch (errorgetBuildingData) {
                    log.debug('errorgetBuildingData',errorgetBuildingData)
                }
            };
            this.getOrderStatus =function (ref, migs_id, key, masterOutletId) {
                try {

                    let encodedAuthString = getConfiguration();

                    let url = `https://netsuitepaymentgw-staging.azurewebsites.net/api/splitpayments/order-status?outletId=${masterOutletId}&orderRef=`+ref+"&transactionId="+migs_id+`&authorizationKey=${key}`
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
            this.getConfiguration = ()=> {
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
            };
            this.formatAuth = (user_name, password) => {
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
            };
            return {
                generateInvoice,
                generatePayment,
                getOrderStatus,
                getBuildingAPIData
            };
        }
        return {
            createOrder,
            generateRecords,

        };

    });