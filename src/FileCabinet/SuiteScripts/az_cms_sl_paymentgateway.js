/**
 *@NApiVersion 2.1
 *@NScriptType Suitelet
 */

define(['N/ui/serverWidget', 'N/record', 'N/format', 'N/search', 'N/task', "N/url", 'N/redirect', 'N/runtime', 'N/https', 'N/http', "N/encode",'/SuiteScripts/az_cms_tech_fee.js'],
    function (serverWidget, record, format, search, task, url, redirect, runtime, https, http, encode, tech_Fee) {

        function onRequest(context) {
            if (context.request.method == 'GET') {
                try {
                    var userObj = runtime.getCurrentUser();
                    var customerr = userObj.id
                    log.debug("customerr", customerr)

                    // if(customerr != 28746)
                    // {
                    //     var html = '<h3 style="text-align:center;margin-top:100px;">Payment Link Under Maintenance, please try again later</h3>'
                    //     context.response.write(html);
                    // }
                //    customerr = 31324
                    //tenant 28723  owner 26643

                    var userRole = userObj.role
                    //tenant 1032  owner 1042
                    var customerType = getCustomerType(userRole)
                    log.debug({
                        title: 'customerType',
                        details: customerType
                    })
                    var pageId = context.request.parameters.pageId;
                    // var classPara = context.request.parameters.Class;
                    var buildingPara = context.request.parameters.building;
                    var masterUnitPara = context.request.parameters.masterUnit;
                    var masterUnitTextPara = context.request.parameters.masterUnitText;
                    var invoiceTypePara = context.request.parameters.invoiceType;
                    var merchantIdPara = context.request.parameters.merchantId;
                    var form = serverWidget.createForm({ title: 'My Financials' });
                    form.addButton({
                        id: 'custpage_pg_search_button',
                        label: 'Search'
                    });

                    /** Start Primary Information Field Group */
                    // form.addFieldGroup({
                    //     id: 'custpage_cms_primaryinformation',
                    //     label: 'Primary Infromation'
                    // });



                    /** End Primary Information Field Group */


                    /** Start Filter By Field Group */

                    form.addFieldGroup({
                        id: 'custpage_pg_filterby',
                        label: 'Filter By'
                    });
                    //-------------------Start customer Field---------------------//
                    var customer = form.addField({
                        id: 'custpage_pg_customer',
                        type: serverWidget.FieldType.SELECT,
                        label: 'Customer',
                        source: 'customer',
                        container: 'custpage_pg_filterby',
                    });
                    customer.updateDisplayType({
                        displayType: serverWidget.FieldDisplayType.HIDDEN
                    });
                    //customer
                    customer.defaultValue = customerr

                    var customerId = customerr;
                    //-------------------End customer Field---------------------//

                    //-------------------Start building Field---------------------//
                    var building = form.addField({
                        id: 'custpage_pg_building',
                        type: serverWidget.FieldType.SELECT,
                        label: 'Building',
                        container: 'custpage_pg_filterby',

                    });
                    building.isMandatory = true;

                    if (customerType != 1) {

                        var buildings = getBuildingsFilteredByCustomer(customerId, customerType)
                    } else {

                        var buildings = getBuildingsFilteredByCustomer(customerId)
                    }
                    // log.debug({
                    //     title: 'buildings',
                    //     details: buildings
                    // })

                    for (var d = 0; d < buildings.length; d++) {
                        building.addSelectOption(buildings[d])
                    }
                    if (buildingPara) {
                        building.defaultValue = buildingPara
                    }
                    //-------------------End building Field---------------------//

                    //-------------------Start Master Unit Field---------------------//
                    var masterUnit = form.addField({
                        id: 'custpage_pg_masterunit',
                        type: serverWidget.FieldType.SELECT,
                        label: 'Unit',
                        container: 'custpage_pg_filterby'
                    });
                    if (buildingPara) {


                        var unitsOfBuilding = getUnitsOfBuilding(buildingPara, customerId)
                        log.debug('unitsOfBuilding', unitsOfBuilding)
                        var unitsId = getUnitsIdOfBuilding(buildingPara, customerId)
                        for (b = 0; unitsOfBuilding && b < unitsOfBuilding.length; b++) {
                            masterUnit.addSelectOption(unitsOfBuilding[b])
                        }

                    }
                    if (masterUnitPara) {
                        var unitName = getMasterUnitName(masterUnitPara)
                        //masterUnit.addSelectOption({ "value": masterUnitPara, "text": unitName })
                        masterUnit.defaultValue = masterUnitPara
                    }
                    //-------------------End Master Unit Field---------------------//

                    //-------------------Start Master Unit Field---------------------//


                    //-------------------Start Invoice Type Field---------------------//

                    var invoiceType = form.addField({
                        id: 'custpage_pg_invoicetype',
                        type: serverWidget.FieldType.SELECT,
                        label: 'Type',
                        container: 'custpage_pg_filterby'
                    });
                    invoiceType.isMandatory = true;

                    var invoiceTypes = getInvoiceType()
                    for (c = 0; c < invoiceTypes.length; c++) {
                        invoiceType.addSelectOption(invoiceTypes[c])
                    }

                    var invoiceTypesData = []
                    var typeInv
                    if (invoiceTypePara) {
                        invoiceType.defaultValue = invoiceTypePara
                        // log.debug('invoiceTypePara', invoiceTypePara)

                        data = getClassByInvType(invoiceTypePara)
                        if (data) {
                            for (var count1 = 0; data && count1 < data.length; count1++) {
                                invoiceTypesData.push(data[count1].getValue('internalid'))
                            }

                            typeInv = data[0].getValue('custrecord_az_cms_it_activity')
                        }

                    }
                    //-------------------End Invoice Type Field---------------------//


                    //-------------------Start Activity Type Field---------------------//
                    var invActivity = form.addField({
                        id: 'custpage_pg_invoiceactivity',
                        type: serverWidget.FieldType.TEXT,
                        label: 'type',
                        container: 'custpage_pg_filterby'
                    });
                    invActivity.updateDisplayType({
                        displayType: serverWidget.FieldDisplayType.HIDDEN
                    });
                    invActivity.defaultValue = typeInv
                    //-------------------End Activity Type Field---------------------//


                    //-------------------Start Activity Type Field---------------------//
                    var mid = form.addField({
                        id: 'custpage_pg_mid',
                        type: serverWidget.FieldType.TEXT,
                        label: 'mid',
                        container: 'custpage_pg_filterby'
                    });
                    mid.updateDisplayType({
                        displayType: serverWidget.FieldDisplayType.HIDDEN
                    });
                    if (merchantIdPara) {
                        mid.defaultValue = merchantIdPara
                    }

                    // mid.updateDisplayType({
                    //     displayType: serverWidget.FieldDisplayType.HIDDEN
                    // });
                    // invActivity.defaultValue = typeInv
                    //-------------------End Activity Type Field---------------------//

                    //-------------------Start Invoices Id Field---------------------//
                    var invoices = form.addField({
                        id: 'custpage_total_invoices',
                        type: serverWidget.FieldType.TEXT,
                        label: 'Invoices',
                        container: 'custpage_pg_invoices_id',
                    });
                    invoices.updateDisplayType({
                        displayType: serverWidget.FieldDisplayType.HIDDEN
                    });
                    //-------------------End Invoices Id Field---------------------//
                    

                    //-------------------Start Amounts Field---------------------//
                    var amounts = form.addField({
                        id: 'custpage_invoice_amount',
                        type: serverWidget.FieldType.TEXT,
                        label: 'Amounts',
                        container: 'custpage_pg_amounts',
                    });
                    amounts.updateDisplayType({
                        displayType: serverWidget.FieldDisplayType.HIDDEN
                    });
                    //-------------------End Amounts Field---------------------//


                    //-------------------Start Payment Field---------------------//
                    var payment = form.addField({
                        id: 'custpage_total_amount',
                        type: serverWidget.FieldType.CURRENCY,
                        label: 'Total',
                        container: 'custpage_pg_filterby',
                    });
                    payment.updateDisplayType({
                        displayType: serverWidget.FieldDisplayType.INLINE
                    });
                    //-------------------End Payment Field---------------------//


                    var page = form.addField({
                        id: 'custpage_page',
                        type: serverWidget.FieldType.TEXT,
                        label: 'page',
                        container: 'custpage_pg_filterby'
                    });
                    page.updateDisplayType({
                        displayType: serverWidget.FieldDisplayType.HIDDEN
                    });



                    /** End Filter By Field Group */


                    if (buildingPara && invoiceTypePara) {
                        form.addSubmitButton({
                            label: 'Pay'
                        });

                        form.addFieldGroup({
                            id: 'custpage_paymentinfo',
                            label: 'Payment Information'
                        });

                        if (customerType != 1) {

                            var pagedData = searchTasks(buildingPara, masterUnitPara, unitsId, invoiceTypesData, customerId, customerType);
                        } else {

                            var pagedData = searchTasks(buildingPara, masterUnitPara, unitsId, invoiceTypesData, customerId, customerType);
                        }
                        var pageCount = Math.ceil(pagedData.count / 100);
                        // tasks.defaultValue = parseInt(pagedData.count)

                        // Set pageId to correct value if out of index
                        if (!pageId || pageId == '' || pageId < 0) {
                            pageId = 1;
                        }



                        var sublist = form.addSublist({
                            id: 'custpage_pg_sublist',
                            type: serverWidget.SublistType.LIST,
                            label: 'Invoices'
                        });

                        sublist.addMarkAllButtons();


                        var check = sublist.addField({
                            id: 'custpage_pg_check',
                            type: serverWidget.FieldType.CHECKBOX,
                            label: 'Mark / Unmark'
                        });

                        var invoiceId = sublist.addField({
                            id: 'custpage_pg_payment_id',
                            type: serverWidget.FieldType.SELECT,
                            label: 'Invoice',
                            source: 'invoice'
                        });
                        //invoiceId.updateDisplayType({ displayType: serverWidget.FieldDisplayType.HIDDEN });
                        invoiceId.updateDisplayType({ displayType: serverWidget.FieldDisplayType.INLINE });

                        var customerName = sublist.addField({
                            id: 'custpage_pg_customer_name',
                            type: serverWidget.FieldType.TEXT,
                            label: 'Customer',
                        });

                        var unit = sublist.addField({
                            id: 'custpage_pg_unit_name',
                            type: serverWidget.FieldType.TEXT,
                            label: 'Unit',
                        });

                        var description = sublist.addField({
                            id: 'custpage_pg_memo',
                            type: serverWidget.FieldType.TEXT,
                            label: 'Description',
                        });
                        var description = sublist.addField({
                            id: 'custpage_pg_invoice_type',
                            type: serverWidget.FieldType.TEXT,
                            label: 'Invoice Type',
                        });
                        var date = sublist.addField({
                            id: 'custpage_pg_date',
                            type: serverWidget.FieldType.TEXT,
                            label: 'Due Date'
                        });

                        var refNo = sublist.addField({
                            id: 'custpage_pg_refno',
                            type: serverWidget.FieldType.TEXT,
                            label: 'REF NO.'
                        });
                        refNo.updateDisplayType({ displayType: serverWidget.FieldDisplayType.HIDDEN });

                        var Currency = sublist.addField({
                            id: 'custpage_pg_currency',
                            type: serverWidget.FieldType.TEXT,
                            label: 'Currency'
                        });

                        var Total = sublist.addField({
                            id: 'custpage_pg_total',
                            type: serverWidget.FieldType.CURRENCY,
                            label: 'Invoice Amt.'
                        });
                        var paidAmt = sublist.addField({
                            id: 'custpage_pg_paidamt',
                            type: serverWidget.FieldType.CURRENCY,
                            label: 'Paid Amt.'
                        });
                        var amountDue = sublist.addField({
                            id: 'custpage_pg_amountdue',
                            type: serverWidget.FieldType.CURRENCY,
                            label: 'DUE AMT. '
                        });

                        var paymentAmt = sublist.addField({
                            id: 'custpage_pg_amount',
                            type: serverWidget.FieldType.CURRENCY,
                            label: 'Amount'
                        });
                        paymentAmt.updateDisplayType({ displayType: serverWidget.FieldDisplayType.ENTRY });
                        paymentAmt.defaultValue = 0



                        if (pageCount > 0) {

                            if (pageId == 0) {

                                page.defaultValue = 1 + " / " + pageCount;
                            } else {

                                page.defaultValue = pageId + " / " + pageCount;
                            }

                            if (pageCount > 1) {
                                sublist.addButton({
                                    id: 'custpage_previous',
                                    label: 'Previous',
                                });
                                sublist.addButton({
                                    id: 'custpage_next',
                                    label: 'Next',
                                });
                            }
                        }
                        else if (pageCount == 0) {
                            page.defaultValue = "0 / 0";

                        }

                        if (pageCount > 0) {

                            var taskResults = fetchSearchResult(pagedData, pageId);
                            log.debug('taskResults',taskResults)
                            var index = 0;
                            taskResults.forEach(function (result) {
                                if (result.status == 'open') {
                                    if (result.checkOnline) {

                                        if (result.invoiceId) {
                                            sublist.setSublistValue({
                                                id: 'custpage_pg_payment_id',
                                                line: index,
                                                value: result.invoiceId
                                            });
                                        }
                                        if (result.customerId) {
                                            var customerName = getCustomerName(result.customerId)
                                            sublist.setSublistValue({
                                                id: 'custpage_pg_customer_name',
                                                line: index,
                                                value: customerName
                                            });
                                        }
                                        if (result.masterUnit) {
                                            sublist.setSublistValue({
                                                id: 'custpage_pg_unit_name',
                                                line: index,
                                                value: result.masterUnit
                                            });
                                        }
                                        if (result.date) {
                                            sublist.setSublistValue({
                                                id: 'custpage_pg_date',
                                                line: index,
                                                value: result.date
                                            });
                                        }
                                        if (result.tranId) {
                                            sublist.setSublistValue({
                                                id: 'custpage_pg_refno',
                                                line: index,
                                                value: result.tranId
                                            });
                                        }
                                        if (result.currency) {
                                            sublist.setSublistValue({
                                                id: 'custpage_pg_currency',
                                                line: index,
                                                value: result.currency
                                            });
                                        }
                                        if (result.orgAmt) {
                                            sublist.setSublistValue({
                                                id: 'custpage_pg_total',
                                                line: index,
                                                value: result.orgAmt
                                            });
                                        }
                                        if (result.dueAmt) {
                                            sublist.setSublistValue({
                                                id: 'custpage_pg_amountdue',
                                                line: index,
                                                value: result.dueAmt
                                            });
                                        }

                                        if (result.memo) {
                                            sublist.setSublistValue({
                                                id: 'custpage_pg_memo',
                                                line: index,
                                                value: result.memo
                                            });
                                        }
                                        if (result.amountpaid) {
                                            sublist.setSublistValue({
                                                id: 'custpage_pg_paidamt',
                                                line: index,
                                                value: result.amountpaid
                                            });
                                        }
                                        if (result.invoiceType) {
                                            sublist.setSublistValue({
                                                id: 'custpage_pg_invoice_type',
                                                line: index,
                                                value: result.invoiceType
                                            });
                                        }


                                        index++


                                    }
                                }

                            });
                        }
                    }
                        form.clientScriptModulePath = './az_cms_cs_paymentgateway.js';
                        context.response.writePage(form);
                }
                catch (err) {
                    log.error('err', err)
                }
            }

            else if (context.request.method == 'POST') {
                var request = context.request;
                var merchantId = request.parameters.custpage_pg_mid
                // var request = context.request;
                var total = request.parameters.custpage_total_amount
                var building = request.parameters.custpage_pg_building
                var invoiceType = request.parameters.custpage_pg_invoiceactivity
                var customer_id = request.parameters.custpage_pg_customer
                var invoices_id = request.parameters.custpage_total_invoices
                let amounts = request.parameters.custpage_invoice_amount
                var invoiceIdsArray = typeof invoices_id === 'string' ? invoices_id.split(',') : [];
                var amountsArray = typeof amounts === 'string' ? amounts.split(',') : [];

                var InvoicesData = invoiceIdsArray.map(function(id, index) {
                    if(id){
                        return {
                            id: id,
                            amount: amountsArray[index] // Make sure both arrays have the same length
                        };
                    }

                }).filter(Boolean);;

                log.debug("InvoicesData", InvoicesData)

                log.debug("request", request.parameters)
                log.debug("custpage_pg_sublistdata", request.parameters.custpage_pg_sublistdata)
                log.debug("invoices_id", invoices_id)
                log.debug("amounts", amounts)
                log.debug("total", total * 100)



                let customer = getCustomerInfo(customer_id);
                log.debug("customer", customer)

                const techFee = tech_Fee.createOrder();

                const techFeePercentage = techFee.getTechFee(building, invoiceType);
                const techFeeAmounts = techFee.calculateTechFee(total, techFeePercentage);
                log.debug("techFeePercentage", techFeePercentage);
                log.debug("techFeeAmounts",techFeeAmounts);

                let request_body =techFee.formatCreateOrderBody(techFeeAmounts.totalAmountincludingTechFee, techFeeAmounts.techFeeAmount, total, customer, building, invoiceType);
                log.debug("request_body", request_body);
                log.debug("request_body", request_body);

                const AUTH = techFee.getBuildingAPIData(building, invoiceType);
                let masterOutletId = AUTH.masterOutletId;
                let key = AUTH.key;
                log.debug("masterOutletId", masterOutletId)
                log.debug("key", key)


                let response = techFee.callCreateOrder(request_body, key, masterOutletId);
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
                    let created_migs = techFee.createMIGS(InvoicesData, order_ref, state, techFeeAmounts.totalAmountincludingTechFee, building,techFeeAmounts.techFeeAmount ,total, "Customer Portal");

                    // let created_migs = createMIGS(invoices_id, order_ref, state, total, building, amounts, customer);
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
        
        function getBuildingsFilteredByCustomer(customer, customerType) {
            var arr = []
            var ids = []
            var filters = [['custrecord_az_cms_cu_customer', search.Operator.IS, customer]]
            if (customerType) {
                filters.push('and', ['custrecord_az_cms_cu_type', search.Operator.IS, customerType])
            }
            var buildingSearch = search.create({
                type: 'customrecord_az_cms_customerunit', //invoice
                filters: filters,
                columns: ['custrecord_az_cms_cu_building']
            });

            var results = getBuilding(buildingSearch);
            arr.push({ "value": '', "text": '' })

            if (results != null && results != '') {
                for (row = 0; row < results.length; row++) {
                    var id = results[row].getValue('custrecord_az_cms_cu_building')
                    var name = results[row].getText('custrecord_az_cms_cu_building')
                    if (ids.indexOf(id) === -1 && id) {
                        arr.push({ "value": id, "text": name })
                        ids.push(id)
                    }
                }

                arr = arr.sort(compare);
                log.debug({
                    title: 'arr',
                    details: arr
                })
                return arr;
            } else {
                return arr;
            }
        }

        function getUnitsOfBuilding(buildingPara, customer) {
            try {
                var arr = []
                var ids = []
                // ['custrecord_az_cms_cu_building', search.Operator.IS, buildingPara], 'and',
                var filter_ = [['custrecord_az_cms_cu_customer', search.Operator.IS, customer], 'and', ['custrecord_az_cms_cu_building', search.Operator.IS, buildingPara], 'and', ['custrecord_az_cms_cu_current', 'is', 'T']];
                // if (customer) {
                //     filter.push('and', ['custrecord_az_cms_cu_customer', search.Operator.IS, customer])
                // }
                var rs = search.create({
                    type: 'customrecord_az_cms_customerunit',
                    columns: ['internalid', 'name', 'custrecord_az_cms_cu_unit'],
                    filters: filter_
                });

                var results = getAllUnitsOfBuilding(rs);
                // console.log('results', results)
                arr.push({ "value": "", "text": "" })

                if (results != null && results != '') {
                    for (row = 0; row < results.length; row++) {
                        var id = results[row].getValue('custrecord_az_cms_cu_unit')
                        var name = results[row].getText('custrecord_az_cms_cu_unit')
                        if (ids.indexOf(id) === -1 && id) {
                            arr.push({ "value": id, "text": name })
                            ids.push(id)
                        }
                    }
                    arr = arr.sort(compare);
                    return arr;
                } else {
                    return arr;
                }
            } catch (errGetUnitOfBuilding) {
                console.log('errGetUnitOfBuilding', errGetUnitOfBuilding)
            }
        }

        function getUnitsIdOfBuilding(buildingPara, customer) {
            try {
                var ids = []
                var filter_ = [['custrecord_az_cms_cu_customer', search.Operator.IS, customer], 'and', ['custrecord_az_cms_cu_building', search.Operator.IS, buildingPara], 'and', ['custrecord_az_cms_cu_current', 'is', 'T']];
                var rs = search.create({
                    type: 'customrecord_az_cms_customerunit',
                    columns: ['internalid', 'name', 'custrecord_az_cms_cu_unit'],
                    filters: filter_
                });

                var results = getAllUnitsOfBuilding(rs);
                // console.log('results', results)

                if (results != null && results != '') {
                    for (row = 0; row < results.length; row++) {
                        var id = results[row].getValue('custrecord_az_cms_cu_unit')
                        if (ids.indexOf(id) === -1 && id) {
                            ids.push(id)
                        }
                    }
                    return ids;
                } else {
                    return ids;
                }
            } catch (errGetUnitOfBuilding) {
                console.log('errGetUnitOfBuilding', errGetUnitOfBuilding)
            }
        }

        function compare(a, b) {
            if (a.text < b.text) {
                return -1;
            }
            if (a.text > b.text) {
                return 1;
            }
            return 0;
        }

        function getMasterUnitName(unitId) {
            var unitData = search.create({
                type: 'customrecord_az_cms_unit', //invoice
                filters: ['internalid', 'is', unitId],
                columns: ['name']
            });

            var unitName = unitData.run().getRange({ start: 0, end: 1 });
            if (unitName.length > 0) {
                return unitName[0].getValue('name')
            }

        }

        function searchTasks(buildingPara, masterUnitPara, unitsId, invoiceType, customer, customerType) {
            try {
                log.debug('buildingPara+masterUnitPara+unitsId+invoiceType+customer+customerType',buildingPara+'|'+masterUnitPara+'|'+unitsId+'|'+invoiceType+'|'+customer+'|'+customerType)
                                                                                                        // 631|                     |9391       |1,43,61,66,55,5,4,28,2,44,31,3,9,30,10,45,34,35,46,32,8,65,29,7|28746|1
                //   var filter = [['entity', search.Operator.IS, customer], 'and', ['mainline', search.Operator.IS, 'T']]
                var filter = [
                    // ['entity', search.Operator.IS, customer], 'and',
                    ['mainline', search.Operator.IS, true], 'and',
                    ['custbody_az_cms_building', search.Operator.IS, buildingPara], 'and',
                    ['amountremaining', search.Operator.GREATERTHAN, 0]
                ]

                // log.debug({
                //     title: 'masterUnitPara',
                //     details: masterUnitPara
                // })
                if (masterUnitPara) {
                    filter.push('and', ['custbody_az_cms_unit', search.Operator.IS, masterUnitPara])
                } else {

                    filter.push('and', ['custbody_az_cms_unit', search.Operator.ANYOF, unitsId])
                }

                if (invoiceType) {
                    //  log.debug("invoiceType searv",invoiceType)
                    filter.push('and', ['custbody_az_cms_invoicetype', search.Operator.ANYOF, invoiceType])
                }
                if (customerType == 1) {
                    if (customer) {
                        //  log.debug("invoiceType searv",invoiceType)
                        filter.push('and', [['entity', search.Operator.IS, customer], 'or', ["custbody_az_cms_customerunit.custrecord_az_cms_cu_type", "anyof", "2"]])
                    }
                }
                else if (customerType == 2 || customerType == 5) {
                    if (customer) {
                        //  log.debug("invoiceType searv",invoiceType)
                        filter.push('and', ['entity', search.Operator.IS, customer])
                    }
                }
                // log.debug("filter",filter)
                var paymentearch = search.create({
                    type: 'invoice',
                    filters: filter,
                    columns: [
                        'internalid',
                        'memo',
                        'duedate',
                        'total',
                        'amountremaining',
                        'tranid',
                        'class',
                        'currency',
                        'custbody_az_cms_building',
                        'custbody_az_cms_unit',
                        'class',
                        'status',
                        'amountpaid',
                        'custbody_az_cms_invoicetype',
                        'entity',
                        'custbody_az_cms_customerunit',
                        'custbody_az_cms_unit',
                        'custbody_az_cms_invoicetype.custrecord_az_cms_it_onlinepayment',

                    ]

                });

                var pagedData = paymentearch.runPaged({
                    pageSize: 200
                });
                //log.debug("pagedData", JSON.stringify(pagedData))
                return pagedData;


            }
            catch (err) { log.error('err in Search invoices', err) }
        }

        function fetchSearchResult(pagedData, pageIndex) {
            try {
                var searchPage = pagedData.fetch({
                    index: pageIndex - 1
                });

                var results = new Array();

                searchPage.data.forEach(function (result) {
                    //log.debug("result", result)
                    var invoiceId = result.getValue('internalid');
                    var dueDate = result.getValue('duedate');
                    var orgAmt = result.getValue('total');
                    var dueAmt = result.getValue('amountremaining');
                    var tranId = result.getValue('tranid');
                    var currency = result.getText('currency');
                    var building = result.getValue('custbody_az_cms_building');
                    var unit = result.getValue('custbody_az_cms_unit');
                    var classs = result.getValue('class');
                    var status = result.getValue('status');
                    var memo = result.getValue('memo');
                    var amountpaid = result.getValue('amountpaid');
                    var invoiceType = result.getText('custbody_az_cms_invoicetype');
                    var invoiceTypeId = result.getValue('custbody_az_cms_invoicetype');
                    var customerId = result.getValue('entity');
                    var customerUnit = result.getText('custbody_az_cms_customerunit');
                    var masterUnit = result.getText('custbody_az_cms_unit');
                    var checkOnline = result.getValue({ name: "custrecord_az_cms_it_onlinepayment", join: "custbody_az_cms_invoicetype" })

                    results.push({
                        "invoiceId": invoiceId,
                        "date": dueDate,
                        "orgAmt": orgAmt,
                        "dueAmt": dueAmt,
                        "tranId": tranId,
                        "currency": currency,
                        "building": building,
                        "unit": unit,
                        "classs": classs,
                        "status": status,
                        "memo": memo,
                        "amountpaid": amountpaid,
                        "invoiceType": invoiceType,
                        "invoiceTypeId": invoiceTypeId,
                        'customerId': customerId,
                        'customerUnit': customerUnit,
                        'masterUnit': masterUnit,
                        'checkOnline': checkOnline

                    });


                });
                //log.debug("results", results)
                return results;

            } catch (errFetchSearchResult) {
                log.error('errFetchSearchResult', errFetchSearchResult)
            }

        }

        function getAllUnitsOfBuilding(s) {
            var results = s.run();
            var searchResults = [];
            var searchid = 0;
            do {
                var resultslice = results.getRange({ start: searchid, end: searchid + 1000 });
                resultslice.forEach(function (slice) {
                    searchResults.push(slice);
                    searchid++;
                }
                );
            } while (resultslice.length >= 1000);
            return searchResults;
        }

        function getBuilding(s) {
            var results = s.run();
            var searchResults = [];
            var searchid = 0;
            do {
                var resultslice = results.getRange({ start: searchid, end: searchid + 1000 });
                resultslice.forEach(function (slice) {
                    searchResults.push(slice);
                    searchid++;
                }
                );
            } while (resultslice.length >= 1000);
            return searchResults;
        }

        function getInvoiceType() {
            var arr = []
            var nameCheck = []
            var rs = search.create({
                type: 'customrecord_az_cms_invoicetype',
                columns: ['custrecord_az_cms_it_activity']
            }).run();

            var results = rs.getRange(0, 999);

            // arr.push({ "value": 11, "text": 'Association Fee' })

            for (var i = 0; i < results.length; i++) {
                var id = results[i].getValue('custrecord_az_cms_it_activity')
                var name = results[i].getText('custrecord_az_cms_it_activity')
                if (nameCheck.indexOf(name) === -1) {
                    nameCheck.push(name)
                    arr.push({ "value": id, "text": name })
                }
            }
            return arr
        }

        function getCustomerName(customer) {
            var rs = search.create({
                type: 'customer',
                filters: [
                    ["internalid", search.Operator.IS, customer],
                ],
                columns: ['companyname']
            }).run();

            var results = rs.getRange(0, 1);

            if (results.length > 0) {
                var customerName = results[0].getValue('companyname')
                return customerName
            }

        }

        function getClassByInvType(activityType) {
            log.debug("activityType", activityType)
            var rs = search.create({
                type: 'customrecord_az_cms_invoicetype',
                columns: ['custrecord_az_cms_it_class', 'custrecord_az_cms_it_activity', 'internalid'],
                filters: ['custrecord_az_cms_it_activity', 'is', activityType]
            }).run();

            var results = rs.getRange(0, 999);
            for (var i = 0; i < results.length; i++) {
                // var id = results[i].getValue('internalid')
                // var name = results[i].getValue('name')
                // arr.push({ "value": id, "text": name })
                return results
            }
            // return ''
        }

        function getCustomerType(userRole) {
            var rs = search.create({
                type: 'role',
                filters: [
                    ["internalid", search.Operator.IS, userRole],
                ],
                columns: ['custrecord_az_cms_role_customertype']
            }).run();

            var results = rs.getRange(0, 1);

            if (results.length > 0) {
                var customerType = results[0].getValue('custrecord_az_cms_role_customertype')
                return customerType
            }

        }

        // ************************************* Post Functions ******************************************* 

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

        const formatCreateOrderBody = (total, techFeeAmount, totalAmount, customer) => {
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
                        "redirectUrl": "https://5843142-sb2.extforms.netsuite.com/app/site/hosting/scriptlet.nl?script=1901&deploy=1&compid=5843142_SB2&ns-at=AAEJ7tMQuexu2CaSuWUgeMtl0jOq-gBu9YO9ULDHS12qo6iAdsM",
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

        // const formatCreateOrderBody = (total, customer) => {
        //     try {
        //         const body = {
        //             "action": "PURCHASE",
        //             "amount": {
        //                 "currencyCode": "AED",
        //                 "value": (total * 100).toFixed() // multiplied by 100 to avoid decimals
        //             },
        //             "merchantAttributes": {
        //                 "redirectUrl": "https://5843142.app.netsuite.com/app/site/hosting/scriptlet.nl?script=1901&deploy=1",
        //                 "skipConfirmationPage": true
        //             },
        //             "emailAddress": customer.email.toString(),
        //             "billingAddress": {
        //                 "firstName": customer.first_name,
        //                 "lastName": customer.last_name,
        //                 "address1": customer.address,
        //                 "city": customer.city,
        //                 "countryCode": customer.country
        //             }
        //         };
        //
        //         return JSON.stringify(body);
        //
        //     } catch (err) {
        //         log.debug("Error in formatCreateOrderBody", err);
        //         return null; // Return null if there's an error
        //     }
        // };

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
                migs_record.setValue("custrecord_az_cms_migspayment_paymentfro", "Customer Portal");
                migs_record.setValue("custrecord_az_cms_migs_customer_address", billing_address);
                migs_record.setValue("custrecord_az_cms_migs_customer_email", customer.email);
                

                let created_migs = migs_record.save();
                return created_migs;
            } catch (err_createMIGS) {
                log.debug("err_createMIGS", err_createMIGS)
            }
        }

        const getInvoices = (invoices_id, amounts) => {
            try {
                let invoices_arr = invoices_id.split(",");
                let amounts_arr = amounts.split(",");


                let length = invoices_arr.length - 1;
                let invoice_detail = "";
                let invoice_id;
                let invoice_amount;
                for(let i = 0; i < length; i++)
                {
                    invoice_id = invoices_arr[i];
                    invoice_amount = amounts_arr[i];

                    invoice_detail = invoice_detail + invoice_id + "-" + invoice_amount + "H";
                }

                invoices_arr.pop();
                amounts_arr.pop();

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



        return {
            onRequest: onRequest
        };
    })

