/**
 * @NApiVersion 2.0
 * @NScriptType ClientScript
 * @NModuleScope Public
 */

define(['N/search', 'N/currentRecord', 'N/record', 'N/format', 'N/ui/message', 'N/https', "N/url"],
    function (search, currentRecord, recor, format, message, https, url) {

        var record = currentRecord.get();

        function pageInitAssign(context) {
            try {
                //  record.setValue('custpage_pg_invoicetype',11)
                //  invoiceType.defaultValue = 11

                var markAllBtn = document.getElementById('tdbody_custpage_pg_sublistmarkall');
                if (markAllBtn) {
                    markAllBtn.addEventListener('click', function () {
                        var lines = record.getLineCount('custpage_pg_sublist')

                        for (var x = 0; x < lines; x++) {

                            var dueAmt = record.getSublistValue({
                                sublistId: 'custpage_pg_sublist',
                                fieldId: 'custpage_pg_amountdue',
                                line: x
                            });

                            var selectLine = record.selectLine({
                                sublistId: 'custpage_pg_sublist',
                                line: x
                            });


                            record.setCurrentSublistValue({
                                sublistId: 'custpage_pg_sublist',
                                fieldId: 'custpage_pg_amount',
                                value: dueAmt
                            })
                        }
                    })
                }


                var unMarkAllBtn = document.getElementById('tdbody_custpage_pg_sublistunmarkall');
                if (unMarkAllBtn) {
                    unMarkAllBtn.addEventListener('click', function () {

                        var lineCount = record.getLineCount('custpage_pg_sublist')

                        for (var x = 0; x < lineCount; x++) {

                            var selectLineUnMark = record.selectLine({
                                sublistId: 'custpage_pg_sublist',
                                line: x
                            });


                            record.setCurrentSublistValue({
                                sublistId: 'custpage_pg_sublist',
                                fieldId: 'custpage_pg_amount',
                                value: 0
                            })
                        }
                    })
                }


                // var url_string = window.location.href.split(';')[0];
                // var Url = new URL(url_string);
                // var resId = Url.searchParams.get("idRes");

                // if (resId != null && resId != '') {

                //     try {

                //         var rs = search.create({
                //             type: 'opportunity',
                //             columns: ['entity', 'class', 'custbody_az_re_pp_unit_num_hidd', 'subsidiary'],
                //             filters: ['internalid', search.Operator.IS, resId]
                //         }).run();
                //         var results = rs.getRange(0, 1000);

                //     } catch (error) {

                //         // alert('error' + error);

                //     }
                //     if (results != null && results.length > 0) {

                //         var entity = results[0].getValue('entity');
                //         var project = results[0].getValue('class');
                //         var unit = results[0].getValue('custbody_az_re_pp_unit_num_hidd');
                //         var subsidiary = results[0].getValue('subsidiary');

                //         record.setValue({
                //             fieldId: 'custpage_customer',
                //             value: entity
                //         });
                //         record.setValue({
                //             fieldId: 'custpage_subsidary',
                //             value: subsidiary
                //         });
                //         record.setValue({
                //             fieldId: 'custpage_location_filter_fld',
                //             value: project
                //         });
                //         record.setValue({
                //             fieldId: 'custpage_unit_fld',
                //             value: unit
                //         });
                //     }
                // }

                // var error = Url.searchParams.get("error");

                // if (error == 'true') {
                //     alert('Please make sure that you selected Customer and Subsidiary')
                // }


                // var nextButton = document.getElementById("custpage_next");

                // if (nextButton != '' && nextButton != null) {
                //     nextButton.addEventListener("click", function () {

                //         try {

                //             var customer = record.getValue({
                //                 fieldId: 'custpage_customer'
                //             });
                //             var subsidary = record.getValue({
                //                 fieldId: 'custpage_subsidary'
                //             });

                //             var project = record.getValue({
                //                 fieldId: 'custpage_location_filter_fld'
                //             });
                //             var unit = record.getValue({
                //                 fieldId: 'custpage_unit_fld'
                //             });

                //             if (page != null && page != '') {

                //                 page = page.split('/')
                //                 var pageFirst = parseInt(page[0]);
                //                 var pageSec = parseInt(page[1]);
                //                 //    pageFirst += 1;
                //                 if (pageFirst < pageSec) {
                //                     pageFirst += 1;

                //                     window.location = url.resolveScript({
                //                         scriptId: getParameterFromURL('script'),
                //                         deploymentId: getParameterFromURL('deploy'),
                //                         params: {
                //                             'pageId': pageFirst,
                //                             'customer': customer,
                //                             'subsidary': subsidary,
                //                             'unit': unit,
                //                             'project': project,

                //                         }
                //                     });

                //                 }

                //             }



                //         } catch (error) {
                //             log.debug('error', JSON.stringify(error));
                //         }
                //     });
                // }

                // var prevButton = document.getElementById("custpage_previous");

                // if (prevButton != '' && prevButton != null) {
                //     prevButton.addEventListener("click", function () {

                //         try {

                //             var customer = record.getValue({
                //                 fieldId: 'custpage_customer'
                //             });
                //             var subsidary = record.getValue({
                //                 fieldId: 'custpage_subsidary'
                //             });

                //             var project = record.getValue({
                //                 fieldId: 'custpage_location_filter_fld'
                //             });
                //             var unit = record.getValue({
                //                 fieldId: 'custpage_unit_fld'
                //             });

                //             if (page != null && page != '') {


                //                 page = page.split('/')
                //                 var pageFirst = parseInt(page[0]);
                //                 pageFirst -= 1;

                //                 if (pageFirst > 0) {


                //                     window.location = url.resolveScript({
                //                         scriptId: getParameterFromURL('script'),
                //                         deploymentId: getParameterFromURL('deploy'),
                //                         params: {
                //                             'pageId': pageFirst,
                //                             'customer': customer,
                //                             'subsidary': subsidary,
                //                             'unit': unit,
                //                             'project': project,

                //                         }
                //                     });

                //                 }
                //             }




                //         } catch (error) {
                //             log.debug('error', JSON.stringify(error));
                //         }

                //     });
                // }

                var searchButton = document.getElementById("custpage_pg_search_button");

                searchButton.addEventListener("click", function () {

                    try {
                       // debugger
                        //top.
                        window.onbeforeunload = null;

                        //  var Class = record.getValue({
                        //      fieldId: 'custpage_pg_class'
                        //  });

                        var building = record.getValue({
                            fieldId: 'custpage_pg_building'
                        });

                        var masterUnit = record.getValue({
                            fieldId: 'custpage_pg_masterunit'
                        });


                        var invoiceType = record.getValue({
                            fieldId: 'custpage_pg_invoicetype'
                        });

                        var invoiceId = record.getValue({
                            fieldId: 'custpage_pg_payment_id'
                        })

                        var merchantId
                        

                        var buildingTypeAcc = getBuidingAssocUtilityAcc(building)
                        
                        if (buildingTypeAcc !== false) {
                            if (invoiceType == 1) {
                                if (buildingTypeAcc[0].getValue('custrecord_az_cms_building_oamid'))
                                    merchantId = buildingTypeAcc[0].getValue('custrecord_az_cms_building_oamid')
                            }
                            if (invoiceType == 2) {
                                if (buildingTypeAcc[0].getValue('custrecord_az_cms_building_utilitymid'))
                                    merchantId = buildingTypeAcc[0].getValue('custrecord_az_cms_building_utilitymid')
                            }
                            if (invoiceType == 3) {
                                if (buildingTypeAcc[0].getValue('custrecord_az_cms_building_fitoutmid'))
                                    merchantId = buildingTypeAcc[0].getValue('custrecord_az_cms_building_fitoutmid')
                            }

                        }

                        record.setValue({
                            fieldId: 'custpage_pg_mid',
                            value: merchantId
                        });


                        window.location = url.resolveScript({
                            scriptId: getParameterFromURL('script'),
                            deploymentId: getParameterFromURL('deploy'),
                            params: {
                                'building': building,
                                'masterUnit': masterUnit,
                                'merchantId':merchantId,
                                'invoiceType': invoiceType,
                                'invoiceId': invoiceId
                            }
                        });

                    } catch (error) {
                        console.log('error',error)
                    }

                });



            } catch (e) {
                log.debug(e);
                alert(e)
            }
        }


        function fieldChange(context) {
            try {

                // field change in building field
                /**
                 * ths commented By Me 30/5/2021
                 */
                if (context.fieldId == 'custpage_pg_building') {
                   
                    var buildingPara = record.getValue('custpage_pg_building')
                    var customer = record.getValue('custpage_pg_customer')
                    var getMasterUnitField = record.getField('custpage_pg_masterunit')

                    getMasterUnitField.removeSelectOption({ value: null })

                    if (buildingPara) {
                        var unitsOfBuilding = getUnitsOfBuilding(buildingPara, customer)
                        for (b = 0; unitsOfBuilding && b < unitsOfBuilding.length; b++) {
                            getMasterUnitField.insertSelectOption(unitsOfBuilding[b])
                        }
                    }
                }

                // field change in mark field
                if (context.fieldId == 'custpage_pg_check') {

                    var checked = record.getCurrentSublistValue({
                        sublistId: 'custpage_pg_sublist',
                        fieldId: 'custpage_pg_check'
                    });

                    if (checked == true) {
                        var currentIndex = record.getCurrentSublistIndex({
                            sublistId: 'custpage_pg_sublist'
                        })

                        var dueAmount = record.getSublistValue({
                            sublistId: 'custpage_pg_sublist',
                            fieldId: 'custpage_pg_amountdue',
                            line: currentIndex
                        });

                        record.setCurrentSublistValue({
                            sublistId: 'custpage_pg_sublist',
                            fieldId: 'custpage_pg_amount',
                            value: dueAmount,
                            ignoreFieldChange: false
                        });
                    }
                    else {
                        record.setCurrentSublistValue({
                            sublistId: 'custpage_pg_sublist',
                            fieldId: 'custpage_pg_amount',
                            value: 0,
                            ignoreFieldChange: false
                        });
                    }

                }

                // field change in payment field
                if (context.fieldId == 'custpage_pg_amount') {

                    //Start Cal Total Amount Field 
                    sumTotalPayment()
                    //End Cal Total Amount Field 
                    getInvoicesId();

                    // Start Validate Current Amount not Greater Than due ammount
                    var currentIndex = record.getCurrentSublistIndex({
                        sublistId: 'custpage_pg_sublist'
                    })
                    var currentAmt = record.getSublistValue({
                        sublistId: 'custpage_pg_sublist',
                        fieldId: 'custpage_pg_amount',
                        line: currentIndex
                    });

                    if (!currentAmt) {

                        record.setCurrentSublistValue({
                            sublistId: 'custpage_pg_sublist',
                            fieldId: 'custpage_pg_check',
                            value: false,
                            ignoreFieldChange: true
                        });

                        record.setCurrentSublistValue({
                            sublistId: 'custpage_pg_sublist',
                            fieldId: 'custpage_pg_amount',
                            value: 0,
                            ignoreFieldChange: true
                        });
                    }

                    var dueAmt = record.getSublistValue({
                        sublistId: 'custpage_pg_sublist',
                        fieldId: 'custpage_pg_amountdue',
                        line: currentIndex
                    });
                    if (currentAmt > dueAmt) {
                        alert("Amount can't be greater than Due Amount !")
                        record.setCurrentSublistValue({
                            sublistId: 'custpage_pg_sublist',
                            fieldId: 'custpage_pg_amount',
                            value: dueAmt,
                            ignoreFieldChange: false
                        });
                    }

                }
            }
            catch (err) {
                console.log('err', err)
            }

        }
        function saveRecordSuitlet(context) {
            try {
                var amount = record.getValue('custpage_total_amount')
                if(amount.toString() === "0" || amount.toString() === "0.00" || !amount)
                {
                    alert(" Paid amount can't be 0!")
                    return false
                }
                else if (amount > 500000)
                {
                    alert(" Paid amount can't be more than 500,000 !")
                    return false
                }
                return true
            }
            catch (err) {
                console.log('err', err)
                return true
            }
        }
        function getUnitsOfBuilding(buildingPara, customer) {
            try {
                var arr = []
                var ids = []
                // ['custrecord_az_cms_cu_building', search.Operator.IS, buildingPara], 'and',
                var filter_ = [['custrecord_az_cms_cu_customer', search.Operator.IS, customer], 'and', ['custrecord_az_cms_cu_building', search.Operator.IS, buildingPara],'and',['custrecord_az_cms_cu_current','is','T']];

                var rs = search.create({
                    type: 'customrecord_az_cms_customerunit',
                    columns: ['internalid', 'name', 'custrecord_az_cms_cu_unit'],
                    filters: filter_
                });

                var results = getAllUnitsOfBuilding(rs);
                console.log('results', results)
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

        function compare(a, b) {
            if (a.text < b.text) {
                return -1;
            }
            if (a.text > b.text) {
                return 1;
            }
            return 0;
        }

        function getBuidingAssocUtilityAcc(buildingId) {

            try {
                var filter = ['internalid', search.Operator.IS, buildingId]

                var paymentearch = search.create({
                    type: 'customrecord_az_cms_building',
                    filters: filter,
                    columns: ['custrecord_az_cms_building_bankaccount', 'custrecord_az_cms_building_oamid', 'custrecord_az_cms_utilities_bank_account', 'custrecord_az_cms_building_utilitymid', 'custrecord_az_cms_building_fitoutpayment', 'custrecord_az_cms_building_fitoutmid'],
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
        function getSetBuildingsFilteredByCustomer(customer, record) {
            var filters = [['entity', search.Operator.IS, customer], 'and', ['mainline', search.Operator.IS, true], 'and', ['amountremaining', search.Operator.GREATERTHAN, 0]]
            var invoiceSearch = search.create({
                type: 'invoice',
                filters: filters,
                columns: ['custbody_az_cms_building']
            });

            var invoiceSearchResults = invoiceSearch.run().getRange({ start: 0, end: 1000 });

            console.log('invoiceSearchResults', invoiceSearchResults)
            var buildingfield = record.getField('custpage_pg_building');
            buildingfield.removeSelectOption({ value: null });
            if (invoiceSearchResults.length != 0) {
                for (var i in invoiceSearchResults) {
                    buildingfield.insertSelectOption({
                        value: invoiceSearchResults[i].id,
                        text: invoiceSearchResults[i].getValue('custbody_az_cms_building')
                    });
                }
            }

        }
        function getAllResults(s) {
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

        function getParameterFromURL(param) {
            var query = window.location.search.substring(1);
            var vars = query.split("&");
            for (var i = 0; i < vars.length; i++) {
                var pair = vars[i].split("=");
                if (pair[0] == param) {
                    return decodeURIComponent(pair[1]);
                }
            }
            return (false);
        }


        function sumTotalPayment() {
            try {
                var lineCount = record.getLineCount({
                    sublistId: 'custpage_pg_sublist'
                })

                var amounts = "";
                var sum = 0;
                for (var i = 0; i < lineCount; i++) {

                    var check = record.getSublistValue({
                        sublistId: 'custpage_pg_sublist',
                        fieldId: 'custpage_pg_check',
                        line: i
                    });

                    if (check == true) {

                        var currentAmt = record.getSublistValue({
                            sublistId: 'custpage_pg_sublist',
                            fieldId: 'custpage_pg_amount',
                            line: i
                        });
                        if (!currentAmt) {
                            currentAmt = 0
                        }
                        sum = sum + currentAmt


                        var amount = record.getSublistValue({
                            sublistId: 'custpage_pg_sublist',
                            fieldId: 'custpage_pg_amount',
                            line: i
                        });
                        amounts = amounts + amount + ","
                    }
                    record.setValue({
                        fieldId: 'custpage_total_amount',
                        value: sum.toFixed(2)
                    });

                    
                    record.setValue({
                        fieldId: 'custpage_invoice_amount',
                        value: amounts
                    });
                }


            } catch (errSumTotalPayment) {
                log.debug('errSumTotalPayment', errSumTotalPayment)
            }
        }

        function getInvoicesId() {
            try {
                var lineCount = record.getLineCount({
                    sublistId: 'custpage_pg_sublist'
                })

                var ids = "";
                for (var i = 0; i < lineCount; i++) {

                    var check = record.getSublistValue({
                        sublistId: 'custpage_pg_sublist',
                        fieldId: 'custpage_pg_check',
                        line: i
                    });

                    if (check == true) {

                        var invoice_id = record.getSublistValue({
                            sublistId: 'custpage_pg_sublist',
                            fieldId: 'custpage_pg_payment_id',
                            line: i
                        });
                        ids = ids + invoice_id + ","


                    }
                    record.setValue({
                        fieldId: 'custpage_total_invoices',
                        value: ids
                    });

                }


            } catch (errgetInvoicesId) {
                log.debug('errgetInvoicesId', errgetInvoicesId)
            }
        }



        return {
            pageInit: pageInitAssign,
            fieldChanged: fieldChange,
            saveRecord: saveRecordSuitlet
        };
    });

