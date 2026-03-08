/**
 *@NApiVersion 2.x
 *@NScriptType Suitelet
 */
define(['N/ui/serverWidget', 'N/record', 'N/format', 'N/search', 'N/task', "N/url", 'N/redirect', "N/log"],
    function (serverWidget, record, format, search, task, url, redirect, log) {


        function onRequest(context) {
            try {
                if (context.request.method == 'GET') {


                    var pageId = context.request.parameters.page;
                    var customerParam = context.request.parameters.customer;
                    var locationParam = context.request.parameters.loc;
                    var unitParam = context.request.parameters.unit;
                    var buildingParam = context.request.parameters.building;
                    var chequeDateFromParam = context.request.parameters.cheqdatefrom;
                    var chequeDateToParam = context.request.parameters.cheqdateto;
                    var bankParam = context.request.parameters.bank;
                    var bankNumberParam = context.request.parameters.banknum;
                    var chequeStatusParam = context.request.parameters.chequestatus;
                    if (chequeStatusParam != '' && chequeStatusParam != null) {
                        chequeStatusParam = (chequeStatusParam.toString()).split(',')
                    }
                    var chequeAmtFromParam = context.request.parameters.chequeamtfrom;
                    var chequeAmtToParam = context.request.parameters.chequeamtto;
                    var depositDateParam = context.request.parameters.depositdate;
                    var receiptDateFromParam = context.request.parameters.receiptdatefrom;
                    var receiptDateToParam = context.request.parameters.receiptdateto;
                    var actionDateFromParam = context.request.parameters.actiondatefrom;
                    var actionDateToParam = context.request.parameters.actiondateto;
                    var chequeNoParam = context.request.parameters.chequeno;
                    var createdByParam = context.request.parameters.createdby;
                    var searchedParam = context.request.parameters.searched;


                    var form = serverWidget.createForm({ title: 'Cheques' });

                    form.addButton({
                        id: 'custpage_search_button',
                        label: 'Search'
                    });

                    var fieldgroup = form.addFieldGroup({
                        id: 'custpage_filterby',
                        label: 'Filter By'
                    });


                    var customer = form.addField({
                        id: 'custpage_customer_fld',
                        type: serverWidget.FieldType.SELECT,
                        label: 'Customer',
                        source: 'customer',
                        container: 'custpage_filterby'

                    });
                    if (customerParam != '' && customerParam != null) {
                        customer.defaultValue = customerParam

                    }

                    // var location = form.addField({
                    //     id: 'custpage_location_fld',
                    //     type: serverWidget.FieldType.SELECT,
                    //     label: 'Location',
                    //     source: 'location',
                    //     container: 'custpage_filterby'

                    // });
                    // if (locationParam != '' && locationParam != null) {
                    //     location.defaultValue = locationParam

                    // }

                    var unit = form.addField({
                        id: 'custpage_unit_fld',
                        type: serverWidget.FieldType.SELECT,
                        label: 'Unit No.',
                        source: 'customrecord_az_cms_customerunit',
                        container: 'custpage_filterby'

                    });
                    if (unitParam != '' && unitParam != null) {
                        unit.defaultValue = unitParam

                    }
                    var property = form.addField({
                        id: 'custpage_property_fld',
                        type: serverWidget.FieldType.SELECT,
                        label: 'Property',
                        source: 'customrecord_az_cms_building',
                        container: 'custpage_filterby'

                    });
                    if (buildingParam != '' && buildingParam != null) {
                        property.defaultValue = buildingParam

                    }

                    var chequeDateFrom = form.addField({
                        id: 'custpage_cheq_date_from_fld',
                        type: serverWidget.FieldType.DATE,
                        label: 'Cheque Date From',
                        container: 'custpage_filterby'

                    });
                    if (chequeDateFromParam != '' && chequeDateFromParam != null) {
                        var dateFromat = new Date(chequeDateFromParam)
                        var parsedDateStringAsRawDateObject = format.parse({
                            value: dateFromat,
                            type: format.Type.DATE
                        });
                        chequeDateFrom.defaultValue = parsedDateStringAsRawDateObject

                    }


                    var chequeDateTo = form.addField({
                        id: 'custpage_cheq_date_to_fld',
                        type: serverWidget.FieldType.DATE,
                        label: 'Cheque Date To',
                        container: 'custpage_filterby'

                    });
                    if (chequeDateToParam != '' && chequeDateToParam != null) {
                        var dateFromat = new Date(chequeDateToParam)
                        var parsedDateStringAsRawDateObject = format.parse({
                            value: dateFromat,
                            type: format.Type.DATE
                        });
                        chequeDateTo.defaultValue = parsedDateStringAsRawDateObject

                    }
                    // var bank = form.addField({
                    //     id: 'custpage_bank_fld',
                    //     type: serverWidget.FieldType.SELECT,
                    //     label: 'Bank Account',
                    //     source: 'account',
                    //     container: 'custpage_filterby'

                    // });
                    // if (bankParam != '' && bankParam != null) {
                    //     bank.defaultValue = bankParam

                    // }

                    var depositDate = form.addField({
                        id: 'custpage_deposit_date_fld',
                        type: serverWidget.FieldType.DATE,
                        label: 'Deposit Date',
                        container: 'custpage_filterby'

                    });
                    if (depositDateParam != '' && depositDateParam != null) {
                        var dateFromat = new Date(depositDateParam)
                        var parsedDateStringAsRawDateObject = format.parse({
                            value: dateFromat,
                            type: format.Type.DATE
                        });
                        depositDate.defaultValue = parsedDateStringAsRawDateObject

                    }

                    var receiptDateFrom = form.addField({
                        id: 'custpage_receipt_date_from_fld',
                        type: serverWidget.FieldType.DATE,
                        label: 'Receipt Date From',
                        container: 'custpage_filterby'

                    });
                    if (receiptDateFromParam != '' && receiptDateFromParam != null) {
                        var dateFromat = new Date(receiptDateFromParam)
                        var parsedDateStringAsRawDateObject = format.parse({
                            value: dateFromat,
                            type: format.Type.DATE
                        });
                        receiptDateFrom.defaultValue = dateFromat

                    }
                    var receiptDateTo = form.addField({
                        id: 'custpage_receipt_date_to_fld',
                        type: serverWidget.FieldType.DATE,
                        label: 'Receipt Date To',
                        container: 'custpage_filterby'

                    });
                    if (receiptDateToParam != '' && receiptDateToParam != null) {
                        var dateFromat = new Date(receiptDateToParam)
                        var parsedDateStringAsRawDateObject = format.parse({
                            value: dateFromat,
                            type: format.Type.DATE
                        });
                        receiptDateTo.defaultValue = dateFromat

                    }

                    var actionDateFrom = form.addField({
                        id: 'custpage_action_date_from_fld',
                        type: serverWidget.FieldType.DATE,
                        label: 'Action Date From',
                        container: 'custpage_filterby'

                    });
                    if (actionDateFromParam != '' && actionDateFromParam != null) {
                        var dateFromat = new Date(actionDateFromParam)
                        var parsedDateStringAsRawDateObject = format.parse({
                            value: dateFromat,
                            type: format.Type.DATE
                        });
                        actionDateFrom.defaultValue = dateFromat

                    }
                    var actionDateTo = form.addField({
                        id: 'custpage_action_date_to_fld',
                        type: serverWidget.FieldType.DATE,
                        label: 'Action Date To',
                        container: 'custpage_filterby'

                    });
                    if (actionDateToParam != '' && actionDateToParam != null) {
                        var dateFromat = new Date(actionDateToParam)
                        var parsedDateStringAsRawDateObject = format.parse({
                            value: dateFromat,
                            type: format.Type.DATE
                        });
                        actionDateTo.defaultValue = dateFromat

                    }

                    var chequeNo = form.addField({
                        id: 'custpage_cheque_no_fld',
                        type: serverWidget.FieldType.TEXT,
                        label: 'Cheque Number',
                        container: 'custpage_filterby'

                    });
                    if (chequeNoParam != '' && chequeNoParam != null) {
                        chequeNo.defaultValue = chequeNoParam

                    }
                    var createdBy = form.addField({
                        id: 'custpage_created_by_fld',
                        type: serverWidget.FieldType.SELECT,
                        label: 'Created By',
                        source: 'employee',
                        container: 'custpage_filterby'

                    });
                    if (createdByParam != '' && createdByParam != null) {
                        createdBy.defaultValue = createdByParam

                    }

                    var chequeStatus = form.addField({
                        id: 'custpage_cheq_status_fld',
                        type: serverWidget.FieldType.MULTISELECT,
                        label: 'Cheque Status',
                        source: 'customlist_az_cms_pdc_chequestatus',
                        container: 'custpage_filterby'

                    });
                    if (chequeStatusParam != '' && chequeStatusParam != null) {
                        chequeStatus.defaultValue = chequeStatusParam

                    }
                    //chequeStatus.isMandatory = true;

                    var bankNumberField = form.addField({
                        id: 'custpage_bank_number_fld',
                        type: serverWidget.FieldType.SELECT,
                        label: 'Bank Number',
                        container: 'custpage_filterby'

                    });
                    var bankNumbersArray = getBankNumbers()
                    bankNumberField.addSelectOption({
                        value: '',
                        text: ''
                    });
                    for (var z = 0; z < bankNumbersArray.length; z++) {

                        bankNumberField.addSelectOption({
                            value: bankNumbersArray[z].value,
                            text: bankNumbersArray[z].text
                        });
                    }
                    if (bankNumberParam != '' && bankNumberParam != null) {
                        bankNumberField.defaultValue = getBankID(bankNumberParam)
                    }

                    var chequeAmountFrom = form.addField({
                        id: 'custpage_cheq_amt_from_fld',
                        type: serverWidget.FieldType.FLOAT,
                        label: 'Cheque Amount From',
                        container: 'custpage_filterby'

                    });
                    if (chequeAmtFromParam != '' && chequeAmtFromParam != null) {
                        chequeAmountFrom.defaultValue = chequeAmtFromParam

                    }

                    var chequeAmountTo = form.addField({
                        id: 'custpage_cheq_amt_to_fld',
                        type: serverWidget.FieldType.FLOAT,
                        label: 'Cheque Amount To',
                        container: 'custpage_filterby'
                    });
                    if (chequeAmtToParam != '' && chequeAmtToParam != null) {
                        chequeAmountTo.defaultValue = chequeAmtToParam

                    }

                    form.addButton({
                        id: 'custpage_clear_filters',
                        label: 'Clear Filters'
                    });
                    if (searchedParam != '' && searchedParam != null) {
                        var pagedData = searchTasks(customerParam, unitParam, buildingParam, chequeDateFromParam, chequeDateToParam, bankParam, chequeStatusParam, depositDateParam, receiptDateFromParam, receiptDateToParam, chequeNoParam, createdByParam, chequeAmtFromParam, chequeAmtToParam, actionDateFromParam, actionDateToParam);

                        var pageCount = Math.ceil(pagedData.count / 100);


                        if (!pageId || pageId == '' || pageId < 0) {
                            pageId = 1;
                        }

                        var fieldgroup = form.addFieldGroup({
                            id: 'custpage_results',
                            label: 'Results'
                        });
                        var page = form.addField({
                            id: 'custpage_page_fld',
                            type: serverWidget.FieldType.TEXT,
                            label: 'Page',
                            container: 'custpage_results'
                        });
                        page.updateDisplayType({
                            displayType: serverWidget.FieldDisplayType.INLINE
                        });

                        if (chequeStatusParam == 5) {
                            form.addButton({
                                id: 'custpage_acknow_button',
                                label: 'Acknowledge'
                            });
                            form.addButton({
                                id: 'custpage_hold_button',
                                label: 'On Hold'
                            });
                            // form.addButton({
                            //     id: 'custpage_reversed_button',
                            //     label: 'Reverse by cashier'
                            // });
                            form.addButton({
                                id: 'custpage_handover_button',
                                label: 'Hand Over'
                            });
                        }

                        if (chequeStatusParam == 14) {
                            form.addButton({
                                id: 'custpage_legal_button',
                                label: 'Legal'
                            });
                            form.addButton({
                                id: 'custpage_handover_button',
                                label: 'Hand Over'
                            });
                        }
                        if (chequeStatusParam == 13) {
                            form.addButton({
                                id: 'custpage_hold_button',
                                label: 'On Hold'
                            });
                            form.addButton({
                                id: 'custpage_handover_button',
                                label: 'Hand Over'
                            });
                        }

                        if (chequeStatusParam == 2) {
                            form.addButton({
                                id: 'custpage_legal_button',
                                label: 'Legal'
                            });
                            form.addButton({
                                id: 'custpage_handover_button',
                                label: 'Hand Over'
                            });

                        }

                        if (chequeStatusParam == 4) {
                            form.addButton({
                                id: 'custpage_acknow_button',
                                label: 'Acknowledge'
                            });

                            form.addButton({
                                id: 'custpage_remitted_deyaar_button',
                                label: 'Remitted By Deyaar'
                            });
                            // form.addButton({
                            //     id: 'custpage_reversed_button',
                            //     label: 'Reverse by cashier'
                            // });
                            form.addButton({
                                id: 'custpage_retrieve_button',
                                label: 'Retrieve'
                            });
                            form.addButton({
                                id: 'custpage_handover_button',
                                label: 'Hand Over'
                            });

                        }
                        if (chequeStatusParam == 11) {
                            form.addButton({
                                id: 'custpage_hold_button',
                                label: 'On Hold'
                            });
                            form.addButton({
                                id: 'custpage_handover_button',
                                label: 'Hand Over'
                            });
                            form.addButton({
                                id: 'custpage_remitted_deyaar_button',
                                label: 'Remitted By Deyaar'
                            });
                            form.addButton({
                                id: 'custpage_warehoused_button',
                                label: 'Warehoused'
                            });

                        }

                        if (chequeStatusParam == 9) {
                            form.addButton({
                                id: 'custpage_retrieve_button',
                                label: 'Retrieve'
                            });
                            form.addButton({
                                id: 'custpage_handover_button',
                                label: 'Hand Over'
                            });

                        }

                        if (chequeStatusParam == 1) {
                            // form.addButton({
                            //     id: 'custpage_handover_button',
                            //     label: 'Hand Over'
                            // });
                            form.addButton({
                                id: 'custpage_hold_button',
                                label: 'On Hold'
                            });
                            form.addButton({
                                id: 'custpage_warehoused_button',
                                label: 'Warehoused'
                            });
                            form.addButton({
                                id: 'custpage_remitted_deyaar_button',
                                label: 'Remitted By Deyaar'
                            });
                            // form.addButton({
                            //     id: 'custpage_reversed_button',
                            //     label: 'Reverse by cashier'
                            // });

                        }
                        if (chequeStatusParam == 12) {
                            form.addButton({
                                id: 'custpage_remitted_bank_button',
                                label: 'Remitted by Bank'
                            });
                            form.addButton({
                                 id: 'custpage_retrieve_button',
                                label: 'Retrieve'
                            });
                            form.addButton({
                                id: 'custpage_hold_button',
                                label: 'On Hold'
                            });
                            // form.addButton({
                            //     id: 'custpage_reversed_button',
                            //     label: 'Reverse by cashier'
                            // });
                        }
                        if (chequeStatusParam == 7 || chequeStatusParam == 6) {
                            // form.addButton({
                            //     id: 'custpage_cleared_button',
                            //     label: 'Cleared'
                            // });
                            form.addButton({
                                id: 'custpage_bounced_bypdc_button',
                                label: 'Bounced By PDC'
                            });
                        }
                        if (chequeStatusParam == 10) {
                            form.addButton({
                                id: 'custpage_bounced_button',
                                label: 'Bounced'
                            });
                            form.addButton({
                                id: 'custpage_handover_button',
                                label: 'Hand Over'
                            });
                        }
                        if ((chequeStatusParam == '' || chequeStatusParam == null) || (chequeStatusParam.length > 1)) {

                            form.addButton({
                                id: 'custpage_acknow_button',
                                label: 'Acknowledged'
                            });
                            form.addButton({
                                id: 'custpage_hold_button',
                                label: 'On Hold'
                            });
                            form.addButton({
                                id: 'custpage_legal_button',
                                label: 'Legal'
                            });
                            form.addButton({
                                id: 'custpage_handover_button',
                                label: 'Hand Over'
                            });
                            form.addButton({
                                id: 'custpage_retrieve_button',
                                label: 'Retrieve'
                            });
                            form.addButton({
                                id: 'custpage_warehoused_button',
                                label: 'Warehoused'
                            });
                            form.addButton({
                                id: 'custpage_remitted_deyaar_button',
                                label: 'Remitted By Deyaar'
                            });
                            form.addButton({
                                id: 'custpage_remitted_bank_button',
                                label: 'Remitted By Bank'
                            });
                            form.addButton({
                                id: 'custpage_bounced_button',
                                label: 'Bounced'
                            });
                            // form.addButton({
                            //     id: 'custpage_cleared_button',
                            //     label: 'Cleared'
                            // });
                            form.addButton({
                                id: 'custpage_bounced_bypdc_button',
                                label: 'Bounced by PDC'
                            });
                        }
                        if (chequeStatusParam == 8) {
                            form.addButton({
                                id: 'custpage_acknow_button',
                                label: 'Acknowledged'
                            });
                        }



                        var paymentsCheckedNums = form.addField({
                            id: 'custpage_check_num_cheques',
                            type: serverWidget.FieldType.INTEGER,
                            label: 'Total Checked Cheques',
                            container: 'custpage_results'
                        });
                        paymentsCheckedNums.updateDisplayType({
                            displayType: serverWidget.FieldDisplayType.INLINE
                        });

                        var cheques = form.addField({
                            id: 'custpage_total_cheques',
                            type: serverWidget.FieldType.INTEGER,
                            label: 'Total Cheques',
                            container: 'custpage_results'
                        });
                        cheques.updateDisplayType({
                            displayType: serverWidget.FieldDisplayType.INLINE
                        });
                        cheques.defaultValue = parseInt(pagedData.count)

                        var paymentsCheckedTotalAmount = form.addField({
                            id: 'custpage_check_amt_cheques',
                            type: serverWidget.FieldType.FLOAT,
                            label: 'Total Checked Cheques Amount',
                            container: 'custpage_results'
                        });
                        paymentsCheckedTotalAmount.updateDisplayType({
                            displayType: serverWidget.FieldDisplayType.INLINE
                        });

                        var paymentsTotalAmount = form.addField({
                            id: 'custpage_total_amt_cheques',
                            type: serverWidget.FieldType.FLOAT,
                            label: 'Total Cheques Amount',
                            container: 'custpage_results'
                        });
                        paymentsTotalAmount.updateDisplayType({
                            displayType: serverWidget.FieldDisplayType.INLINE
                        });



                        var fieldgroup = form.addFieldGroup({
                            id: 'custpage_bulk_group',
                            label: 'Bulk Update'
                        });
                        var transferToField = form.addField({
                            id: 'custpage_transfer_fld',
                            type: serverWidget.FieldType.SELECT,
                            label: 'Transfer To',
                            source: 'employee',
                            container: 'custpage_bulk_group'

                        });
                        var reasonField = form.addField({
                            id: 'custpage_reason_fld',
                            type: serverWidget.FieldType.SELECT,
                            label: 'Reason',
                            source: 'customlist710',
                            container: 'custpage_bulk_group'

                        });

                        // create the task sublist 
                        var sublist = form.addSublist({
                            id: 'custpage_task_sublist',
                            type: serverWidget.SublistType.LIST,
                            label: 'Cheques'
                        });


                        sublist.addMarkAllButtons();
                        var select = sublist.addField({
                            id: 'custpage_select_sub',
                            type: serverWidget.FieldType.CHECKBOX,
                            label: 'Select',
                        });


                        var subCheqNo = sublist.addField({
                            id: 'custpage_cheq_no_sub',
                            type: serverWidget.FieldType.TEXT,
                            label: 'Cheque Number'
                        });
                        var subCheqDate = sublist.addField({
                            id: 'custpage_cheq_date_sub',
                            type: serverWidget.FieldType.DATE,
                            label: 'Cheque Date'
                        });
                        var subBankAcc = sublist.addField({
                            id: 'custpage_bank_acc_sub',
                            type: serverWidget.FieldType.TEXT,
                            label: 'Bank Name'
                        });
                        var subِAmount = sublist.addField({
                            id: 'custpage_amount_sub',
                            type: serverWidget.FieldType.FLOAT,
                            label: 'Amount'
                        });
                        var subCustomer = sublist.addField({
                            id: 'custpage_customer_sub',
                            type: serverWidget.FieldType.TEXT,
                            label: 'Customer',
                            source: 'customer'
                        });
                        var subUnit = sublist.addField({
                            id: 'custpage_unit_sub',
                            type: serverWidget.FieldType.TEXT,
                            label: 'Unit No.'
                        });
                        var subPropety = sublist.addField({
                            id: 'custpage_property_sub',
                            type: serverWidget.FieldType.TEXT,
                            label: 'Property'
                        });
                        var subBankNum = sublist.addField({
                            id: 'custpage_bank_num_sub',
                            type: serverWidget.FieldType.TEXT,
                            label: 'Bank Account'
                        });

                        var subStatus = sublist.addField({
                            id: 'custpage_cheq_status_sub',
                            type: serverWidget.FieldType.TEXT,
                            label: 'Cheque Status',
                            //source: 'customrecord_az_eam_taskstatus'
                        });
                        var subReceiptDate = sublist.addField({
                            id: 'custpage_receipt_date_sub',
                            type: serverWidget.FieldType.DATE,
                            label: 'Receipt Date'
                        });
                        var subDepDate = sublist.addField({
                            id: 'custpage_deposit_date_sub',
                            type: serverWidget.FieldType.DATE,
                            label: 'Deposit Date'
                        });
                        if (chequeStatusParam == 1 || chequeStatusParam == 12) {
                            subDepDate.updateDisplayType({
                                displayType: serverWidget.FieldDisplayType.ENTRY
                            });
                        }
                        var subKnowDate = sublist.addField({
                            id: 'custpage_acknowledge_date_sub',
                            type: serverWidget.FieldType.DATE,
                            label: 'Acknowledge Date'
                        });
                        if (chequeStatusParam == 5) {
                            subKnowDate.updateDisplayType({
                                displayType: serverWidget.FieldDisplayType.ENTRY
                            });
                        }
                        var subWarehousedDate = sublist.addField({
                            id: 'custpage_warehousedate_sub',
                            type: serverWidget.FieldType.DATE,
                            label: 'Warehoused Date'
                        });
                        if (chequeStatusParam == 1 || chequeStatusParam == 11 || chequeStatusParam == 4) {
                            subWarehousedDate.updateDisplayType({
                                displayType: serverWidget.FieldDisplayType.ENTRY
                            });
                        }
                        var subReversalDate = sublist.addField({
                            id: 'custpage_reversal_date_sub',
                            type: serverWidget.FieldType.DATE,
                            label: 'Reversal Date'
                        });
                        var subActionDate = sublist.addField({
                            id: 'custpage_action_date_sub',
                            type: serverWidget.FieldType.DATE,
                            label: 'Action Date'
                        });
                        var subRetrieveDate = sublist.addField({
                            id: 'custpage_retrievedate_sub',
                            type: serverWidget.FieldType.DATE,
                            label: 'Retrieve Date'
                        });
                        if (chequeStatusParam == 4 || chequeStatusParam == 9 || chequeStatusParam == 12) {
                            subRetrieveDate.updateDisplayType({
                                displayType: serverWidget.FieldDisplayType.ENTRY
                            });
                        }
                        var subHandDate = sublist.addField({
                            id: 'custpage_handover_date_sub',
                            type: serverWidget.FieldType.DATE,
                            label: 'Hand Over Date'
                        });
                        if (chequeStatusParam == 2 || chequeStatusParam == 11 || chequeStatusParam == 13 || chequeStatusParam == 14 || chequeStatusParam == 5 || chequeStatusParam == 9 || chequeStatusParam == 10 || chequeStatusParam == 4) {
                            subHandDate.updateDisplayType({
                                displayType: serverWidget.FieldDisplayType.ENTRY
                            });
                        }
                        var subOnHoldDate = sublist.addField({
                            id: 'custpage_onhold_date_sub',
                            type: serverWidget.FieldType.DATE,
                            label: 'Release Date'
                        });
                        if (chequeStatusParam == 1 || chequeStatusParam == 5 || chequeStatusParam == 12 || chequeStatusParam == 11) {
                            subOnHoldDate.updateDisplayType({
                                displayType: serverWidget.FieldDisplayType.ENTRY
                            });
                        }

                        var subMemo = sublist.addField({
                            id: 'custpage_memo_sub',
                            type: serverWidget.FieldType.TEXT,
                            label: 'Comment'
                        });

                        if (chequeStatusParam == 10 || chequeStatusParam == 7 || chequeStatusParam == 5 || chequeStatusParam == 1 || chequeStatusParam == 6 || chequeStatusParam == 9 || chequeStatusParam == 11 || chequeStatusParam == 12 || chequeStatusParam == 14 || !chequeStatusParam) {

                            subMemo.updateDisplayType({
                                displayType: serverWidget.FieldDisplayType.ENTRY
                            });
                        }
                        if (chequeStatusParam == 9 || chequeStatusParam == 2 || chequeStatusParam == 11) {
                            var subTransferTO = sublist.addField({
                                id: 'custpage_transferto_sub',
                                type: serverWidget.FieldType.SELECT,
                                source: 'employee',
                                label: 'Transfer To'
                            });

                            subTransferTO.updateDisplayType({
                                displayType: serverWidget.FieldDisplayType.ENTRY
                            });
                        }
                        else {
                            var subTransferTO = sublist.addField({
                                id: 'custpage_transferto_sub',
                                type: serverWidget.FieldType.TEXT,
                                source: 'employee',
                                label: 'Transfer To'
                            });
                        }
                        // var subCreatedBy = sublist.addField({
                        //     id: 'custpage_created_by_sub',
                        //     type: serverWidget.FieldType.TEXT,
                        //     label: 'Created By'
                        // });

                        var link = sublist.addField({
                            id: 'custpage_link_sub',
                            type: serverWidget.FieldType.URL,
                            label: 'Link',
                        });

                        var taskId = sublist.addField({
                            id: 'custpage_taskid_sub',
                            type: serverWidget.FieldType.TEXT,
                            label: 'Cheque ID',
                            //source: 'customrecord_az_eam_task'
                        });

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

                        if (pageCount >= 1) {
                            sublist.addButton({
                                id: 'custpage_bulk_button',
                                label: 'Bulk Update',
                            });


                            // Added By Mohamed Magdy 31-5-2021 

                            /***************************************/
                            sublist.addButton({
                                id: 'custpage_print_deposit',
                                label: 'Print Deposit'
                            });
                            if (chequeStatusParam == 11) {
                                sublist.addButton({
                                    id: 'custpage_print_retreival',
                                    label: 'Print Retreival'
                                });
                            }
                            /***************************************/
                        }
                        var totalAmt = 0
                        if (pageCount > 0) {
                            var taskResults = fetchSearchResult(pagedData, pageId);

                            // Set data returned to columns
                            var j = 0;
                            taskResults.forEach(function (result) {

                                if (bankNumberParam != '' && bankNumberParam != null) {
                                    if (result.bankNum == bankNumberParam) {
                                        if (result.id != '' && result.id != null) {
                                            sublist.setSublistValue({
                                                id: 'custpage_taskid_sub',
                                                line: j,
                                                value: result.id
                                            });

                                            var linkUrl = url.resolveRecord({
                                                recordType: 'customerpayment',
                                                recordId: result.id,
                                                isEditMode: false
                                            });
                                            sublist.setSublistValue({
                                                id: 'custpage_link_sub',
                                                line: j,
                                                value: 'https://5843142-sb2.app.netsuite.com/' + linkUrl.toString()
                                            });
                                        }
                                        if (result.cheqno != '' && result.cheqno != null) {
                                            sublist.setSublistValue({
                                                id: 'custpage_cheq_no_sub',
                                                line: j,
                                                value: result.cheqno
                                            });
                                        }
                                        if (result.customer != '' && result.customer != null) {
                                            sublist.setSublistValue({
                                                id: 'custpage_customer_sub',
                                                line: j,
                                                value: result.customer
                                            });
                                        }
                                        if (result.unit != '' && result.unit != null) {
                                            sublist.setSublistValue({
                                                id: 'custpage_unit_sub',
                                                line: j,
                                                value: result.unit
                                            });
                                        }
                                        if (result.building != '' && result.building != null) {
                                            sublist.setSublistValue({
                                                id: 'custpage_property_sub',
                                                line: j,
                                                value: result.building
                                            });
                                        }
                                        if (result.cheqdate != '' && result.cheqdate != null) {
                                            sublist.setSublistValue({
                                                id: 'custpage_cheq_date_sub',
                                                line: j,
                                                value: result.cheqdate
                                            });
                                        }
                                        if (result.bankName != '' && result.bankName != null) {
                                            sublist.setSublistValue({
                                                id: 'custpage_bank_acc_sub',
                                                line: j,
                                                value: result.bankName
                                            });
                                        }
                                        if (result.bankNum != '' && result.bankNum != null) {
                                            sublist.setSublistValue({
                                                id: 'custpage_bank_num_sub',
                                                line: j,
                                                value: result.bankNum
                                            });
                                        }
                                        if (result.acknowDate != '' && result.acknowDate != null) {
                                            sublist.setSublistValue({
                                                id: 'custpage_acknowledge_date_sub',
                                                line: j,
                                                value: result.acknowDate
                                            });
                                        }
                                        if (result.cheqstatus != '' && result.cheqstatus != null) {

                                            if (chequeStatusParam == 4) {
                                                if (result.prevStatus == 1) {

                                                    // form.addButton({
                                                    //     id: 'custpage_retrieve_button',
                                                    //     label: 'Retrieve'
                                                    // });
                                                    form.addButton({
                                                        id: 'custpage_warehoused_button',
                                                        label: 'Warehoused'
                                                    });
                                                }
                                                if (result.prevStatus == 12) {

                                                    form.addButton({
                                                        id: 'custpage_retrieve_button',
                                                        label: 'Retrieve'
                                                    });
                                                }
                                            }

                                            sublist.setSublistValue({
                                                id: 'custpage_cheq_status_sub',
                                                line: j,
                                                value: result.cheqstatus
                                            });
                                        }
                                        if (result.depositdate != '' && result.depositdate != null) {
                                            sublist.setSublistValue({
                                                id: 'custpage_deposit_date_sub',
                                                line: j,
                                                value: result.depositdate
                                            });
                                        }
                                        if (result.handoverdate != '' && result.handoverdate != null) {
                                            sublist.setSublistValue({
                                                id: 'custpage_handover_date_sub',
                                                line: j,
                                                value: result.handoverdate
                                            });
                                        }
                                        if (chequeStatusParam == 9 || chequeStatusParam == 2 || chequeStatusParam == 11) {

                                            if (result.owner != '' && result.owner != null) {
                                                sublist.setSublistValue({
                                                    id: 'custpage_transferto_sub',
                                                    line: j,
                                                    value: result.owner
                                                });
                                            }
                                        }
                                        else {

                                            if (result.owner != '' && result.owner != null) {
                                                sublist.setSublistValue({
                                                    id: 'custpage_transferto_sub',
                                                    line: j,
                                                    value: result.ownername
                                                });
                                            }
                                        }
                                        if (result.amount != '' && result.amount != null) {
                                            sublist.setSublistValue({
                                                id: 'custpage_amount_sub',
                                                line: j,
                                                value: result.amount
                                            });
                                            totalAmt += parseFloat(result.amount)
                                        }
                                        if (result.warehousedDate != '' && result.warehousedDate != null) {
                                            log.debug({
                                                title: 'result.warehousedDate',
                                                details: result.warehousedDate
                                            })
                                            sublist.setSublistValue({
                                                id: 'custpage_warehousedate_sub',
                                                line: j,
                                                value: result.warehousedDate
                                            });
                                        }
                                        // if (result.bankname != '' && result.bankname != null) {
                                        //     sublist.setSublistValue({
                                        //         id: 'custpage_bank_name_sub',
                                        //         line: j,
                                        //         value: result.bankname
                                        //     });
                                        // }
                                        if (result.receiptdate != '' && result.receiptdate != null) {
                                            sublist.setSublistValue({
                                                id: 'custpage_receipt_date_sub',
                                                line: j,
                                                value: result.receiptdate
                                            });
                                        }
                                        if (result.actiondate != '' && result.actiondate != null) {
                                            sublist.setSublistValue({
                                                id: 'custpage_action_date_sub',
                                                line: j,
                                                value: result.actiondate
                                            });
                                        }
                                        if (result.retrievedate != '' && result.retrievedate != null) {
                                            sublist.setSublistValue({
                                                id: 'custpage_retrievedate_sub',
                                                line: j,
                                                value: result.retrievedate
                                            });
                                        }

                                        // if (result.cheqno != '' && result.cheqno != null) {
                                        //     sublist.setSublistValue({
                                        //         id: 'custpage_cheq_no_sub',
                                        //         line: j,
                                        //         value: result.cheqno
                                        //     });
                                        // }
                                        j++
                                    }
                                } else {
                                    if (result.id != '' && result.id != null) {
                                        sublist.setSublistValue({
                                            id: 'custpage_taskid_sub',
                                            line: j,
                                            value: result.id
                                        });

                                        var linkUrl = url.resolveRecord({
                                            recordType: 'customerpayment',
                                            recordId: result.id,
                                            isEditMode: false
                                        });
                                        sublist.setSublistValue({
                                            id: 'custpage_link_sub',
                                            line: j,
                                            value: 'https://5843142-sb2.app.netsuite.com/' + linkUrl.toString()
                                        });
                                    }
                                    if (result.cheqno != '' && result.cheqno != null) {
                                        sublist.setSublistValue({
                                            id: 'custpage_cheq_no_sub',
                                            line: j,
                                            value: result.cheqno
                                        });
                                    }
                                    if (result.customer != '' && result.customer != null) {
                                        sublist.setSublistValue({
                                            id: 'custpage_customer_sub',
                                            line: j,
                                            value: result.customer
                                        });
                                    }
                                    if (result.unit != '' && result.unit != null) {
                                        sublist.setSublistValue({
                                            id: 'custpage_unit_sub',
                                            line: j,
                                            value: result.unit
                                        });
                                    }
                                    if (result.building != '' && result.building != null) {
                                        sublist.setSublistValue({
                                            id: 'custpage_property_sub',
                                            line: j,
                                            value: result.building
                                        });
                                    }
                                    if (result.cheqdate != '' && result.cheqdate != null) {
                                        sublist.setSublistValue({
                                            id: 'custpage_cheq_date_sub',
                                            line: j,
                                            value: result.cheqdate
                                        });
                                    }
                                    if (result.bankName != '' && result.bankName != null) {
                                        sublist.setSublistValue({
                                            id: 'custpage_bank_acc_sub',
                                            line: j,
                                            value: result.bankName
                                        });
                                    }
                                    if (result.bankNum != '' && result.bankNum != null) {
                                        sublist.setSublistValue({
                                            id: 'custpage_bank_num_sub',
                                            line: j,
                                            value: result.bankNum
                                        });
                                    }
                                    if (result.acknowDate != '' && result.acknowDate != null) {
                                        sublist.setSublistValue({
                                            id: 'custpage_acknowledge_date_sub',
                                            line: j,
                                            value: result.acknowDate
                                        });
                                    }
                                    if (result.cheqstatus != '' && result.cheqstatus != null) {

                                        if (chequeStatusParam == 4) {
                                            if (result.prevStatus == 1) {

                                                // form.addButton({
                                                //     id: 'custpage_retrieve_button',
                                                //     label: 'Retrieve'
                                                // });
                                                form.addButton({
                                                    id: 'custpage_warehoused_button',
                                                    label: 'Warehoused'
                                                });
                                            }
                                            if (result.prevStatus == 12) {

                                                form.addButton({
                                                    id: 'custpage_retrieve_button',
                                                    label: 'Retrieve'
                                                });
                                            }
                                        }

                                        sublist.setSublistValue({
                                            id: 'custpage_cheq_status_sub',
                                            line: j,
                                            value: result.cheqstatus
                                        });
                                    }
                                    if (result.depositdate != '' && result.depositdate != null) {
                                        sublist.setSublistValue({
                                            id: 'custpage_deposit_date_sub',
                                            line: j,
                                            value: result.depositdate
                                        });
                                    }
                                    if (result.handoverdate != '' && result.handoverdate != null) {
                                        sublist.setSublistValue({
                                            id: 'custpage_handover_date_sub',
                                            line: j,
                                            value: result.handoverdate
                                        });
                                    }
                                    if (chequeStatusParam == 9 || chequeStatusParam == 2 || chequeStatusParam == 11) {

                                        if (result.owner != '' && result.owner != null) {
                                            sublist.setSublistValue({
                                                id: 'custpage_transferto_sub',
                                                line: j,
                                                value: result.owner
                                            });
                                        }
                                    }
                                    else {

                                        if (result.owner != '' && result.owner != null) {
                                            sublist.setSublistValue({
                                                id: 'custpage_transferto_sub',
                                                line: j,
                                                value: result.ownername
                                            });
                                        }
                                    }
                                    if (result.amount != '' && result.amount != null) {
                                        sublist.setSublistValue({
                                            id: 'custpage_amount_sub',
                                            line: j,
                                            value: result.amount
                                        });
                                        totalAmt += parseFloat(result.amount)
                                    }
                                    if (result.warehousedDate != '' && result.warehousedDate != null) {
                                        sublist.setSublistValue({
                                            id: 'custpage_warehousedate_sub',
                                            line: j,
                                            value: result.warehousedDate
                                        });
                                    }
                                    // if (result.bankname != '' && result.bankname != null) {
                                    //     sublist.setSublistValue({
                                    //         id: 'custpage_bank_name_sub',
                                    //         line: j,
                                    //         value: result.bankname
                                    //     });
                                    // }
                                    if (result.receiptdate != '' && result.receiptdate != null) {
                                        sublist.setSublistValue({
                                            id: 'custpage_receipt_date_sub',
                                            line: j,
                                            value: result.receiptdate
                                        });
                                    }
                                    if (result.actiondate != '' && result.actiondate != null) {
                                        sublist.setSublistValue({
                                            id: 'custpage_action_date_sub',
                                            line: j,
                                            value: result.actiondate
                                        });
                                    }
                                    if (result.retrievedate != '' && result.retrievedate != null) {
                                        sublist.setSublistValue({
                                            id: 'custpage_retrievedate_sub',
                                            line: j,
                                            value: result.retrievedate
                                        });
                                    }
                                    if (result.onholddate != '' && result.onholddate != null) {
                                        sublist.setSublistValue({
                                            id: 'custpage_onhold_date_sub',
                                            line: j,
                                            value: result.onholddate
                                        });
                                    }


                                    // if (result.cheqno != '' && result.cheqno != null) {
                                    //     sublist.setSublistValue({
                                    //         id: 'custpage_cheq_no_sub',
                                    //         line: j,
                                    //         value: result.cheqno
                                    //     });
                                    // }
                                    j++
                                }

                            });

                        }
                        paymentsTotalAmount.defaultValue = parseFloat(totalAmt).toFixed(2)
                    }
                    // call client script 
                    form.clientScriptFileId = 4297;

                    //     form.clientScriptModulePath = './acceptCustomerDepositFieldChan.js'; 

                    context.response.writePage(form);
                }
                else {
                }
            } catch (error) {
                log.debug('error', JSON.stringify(error));
            }
        }

        function formatDate(date) {
            var d = new Date(date);
            d.setDate(d.getDate() + 1);
            month = '' + (d.getMonth() + 1), day = '' + (d.getDate()), year = d.getFullYear();

            if (month.length < 2)
                month = '0' + month;
            if (day.length < 2)
                day = '0' + day;
            return [day, month, year].join('/');

        }

        function searchTasks(customerId, unit, building, chequeDateFrom, chequeDateTo, bank, chequeStatus, depositDate, ReceiptDateFrom, ReceiptDateTo, chequeNo, emp, chequeAmountFrom, chequeAmtToParam, actionDateFromParam, actionDateToParam) {

            var filter = [];


            if (chequeStatus != null && chequeStatus != '') {

                // if (chequeStatus.length > 1) {
                //     for (var i = 0; i < chequeStatus.length; i++) {
                //         if (i == 0) {
                //             filter.push(['custbody36', search.Operator.IS, chequeStatus[i]])
                //         }
                //         else {
                //             filter.push('OR', ['custbody36', search.Operator.IS, chequeStatus[i]])
                //         }

                //     }
                // } else {

                filter.push(['custbody36', search.Operator.ANYOF, chequeStatus])
                // }
            }
            if (filter.length > 0) {

                filter.push('and', ['mainline', search.Operator.IS, true])
            }
            else {

                filter.push(['mainline', search.Operator.IS, true])
            }

            filter.push('and', ['paymentmethod', search.Operator.IS, 2])

            if (customerId != null && customerId != '') {
                if (filter.length == 0) {
                    filter.push(['entity', search.Operator.IS, customerId])
                }
                else {
                    filter.push('and', ['entity', search.Operator.IS, customerId])

                }
            }

            // if (location != null && location != '') {

            //     if (filter.length == 0) {
            //         filter.push(['location', search.Operator.IS, location])
            //     }
            //     else {
            //         filter.push('and', ['location', search.Operator.IS, location])

            //     }
            // }
            if (unit != null && unit != '') {

                if (filter.length == 0) {
                    filter.push(['custbody_az_cms_customerunit', search.Operator.IS, unit])
                }
                else {
                    filter.push('and', ['custbody_az_cms_customerunit', search.Operator.IS, unit])

                }
            }
            if (building != null && building != '') {

                if (filter.length == 0) {
                    filter.push(['custbody_az_cms_building', search.Operator.IS, building])
                }
                else {
                    filter.push('and', ['custbody_az_cms_building', search.Operator.IS, building])

                }
            }

            if ((chequeDateFrom != null && chequeDateFrom != '') && (chequeDateTo != null && chequeDateTo != '')) {

                if (filter.length == 0) {

                    filter.push(['custbody_az_cms_maturitydate', search.Operator.ONORAFTER, formatDate(chequeDateFrom)]);

                    filter.push('and', ['custbody_az_cms_maturitydate', search.Operator.ONORBEFORE, formatDate(chequeDateTo)])


                } else {


                    filter.push('and', ['custbody_az_cms_maturitydate', search.Operator.ONORAFTER, formatDate(chequeDateFrom)]);

                    filter.push('and', ['custbody_az_cms_maturitydate', search.Operator.ONORBEFORE, formatDate(chequeDateTo)])

                }
            }
            else if ((chequeDateFrom != null && chequeDateFrom != '') && (chequeDateTo == null || chequeDateTo == '')) {

                if (filter.length == 0) {

                    filter.push(['custbody_az_cms_maturitydate', search.Operator.ONORAFTER, formatDate(chequeDateFrom)]);


                } else {
                    filter.push('and', ['custbody_az_cms_maturitydate', search.Operator.ONORAFTER, formatDate(chequeDateFrom)]);

                }
            }
            else if ((chequeDateFrom == null || chequeDateFrom == '') && (chequeDateTo != null && chequeDateTo != '')) {

                if (filter.length == 0) {

                    filter.push(['custbody_az_cms_maturitydate', search.Operator.ONORBEFORE, formatDate(chequeDateTo)]);


                } else {
                    filter.push('and', ['custbody_az_cms_maturitydate', search.Operator.ONORBEFORE, formatDate(chequeDateTo)]);

                }
            }


            if ((chequeAmountFrom != null && chequeAmountFrom != '') && (chequeAmtToParam != null && chequeAmtToParam != '')) {

                if (filter.length == 0) {

                    filter.push(['amount', search.Operator.GREATERTHANOREQUALTO, parseFloat(chequeAmountFrom)]);

                    filter.push('and', ['amount', search.Operator.LESSTHANOREQUALTO, parseFloat(chequeAmtToParam)])


                } else {


                    filter.push('and', ['amount', search.Operator.GREATERTHANOREQUALTO, parseFloat(chequeAmountFrom)]);

                    filter.push('and', ['amount', search.Operator.LESSTHANOREQUALTO, parseFloat(chequeAmtToParam)])

                }
            }
            else if ((chequeAmountFrom != null && chequeAmountFrom != '') && (chequeAmtToParam == null || chequeAmtToParam == '')) {

                if (filter.length == 0) {

                    filter.push(['amount', search.Operator.GREATERTHANOREQUALTO, parseFloat(chequeAmountFrom)]);


                } else {
                    filter.push('and', ['amount', search.Operator.GREATERTHANOREQUALTO, parseFloat(chequeAmountFrom)]);

                }
            }
            else if ((chequeAmountFrom == null || chequeAmountFrom == '') && (chequeAmtToParam != null && chequeAmtToParam != '')) {

                if (filter.length == 0) {

                    filter.push(['amount', search.Operator.LESSTHANOREQUALTO, parseFloat(chequeAmtToParam)]);


                } else {
                    filter.push('and', ['amount', search.Operator.LESSTHANOREQUALTO, parseFloat(chequeAmtToParam)]);

                }
            }

            // if (bank != null && bank != '') {
            //     if (filter.length == 0) {
            //         filter.push(['custbody_az_cms_bank_account', search.Operator.IS, bank])
            //     }
            //     else {
            //         filter.push('and', ['custbody_az_cms_bank_account', search.Operator.IS, bank])

            //     }
            // }
            if (depositDate != null && depositDate != '') {
                if (filter.length == 0) {
                    filter.push(['custbody37', search.Operator.ON, formatDate(depositDate)])
                }
                else {
                    filter.push('and', ['custbody37', search.Operator.ON, formatDate(depositDate)])

                }
            }

            // if (ReceiptDate != null && ReceiptDate != '') {
            //     if (filter.length == 0) {
            //         filter.push(['custrecord_az_cms_pdc_receiptdate', search.Operator.ON, formatDate(ReceiptDate)])
            //     }
            //     else {
            //         filter.push('and', ['custrecord_az_cms_pdc_receiptdate', search.Operator.ON, formatDate(ReceiptDate)])

            //     }
            // }

            if ((actionDateFromParam != null && actionDateFromParam != '') && (actionDateToParam != null && actionDateToParam != '')) {

                if (filter.length == 0) {

                    filter.push(['custbody44', search.Operator.ONORAFTER, formatDate(actionDateFromParam)]);

                    filter.push('and', ['custbody44', search.Operator.ONORBEFORE, formatDate(actionDateToParam)])


                } else {


                    filter.push('and', ['custbody44', search.Operator.ONORAFTER, formatDate(actionDateFromParam)]);

                    filter.push('and', ['custbody44', search.Operator.ONORBEFORE, formatDate(actionDateToParam)])

                }
            }
            else if ((actionDateFromParam != null && actionDateFromParam != '') && (actionDateToParam == null || actionDateToParam == '')) {

                if (filter.length == 0) {

                    filter.push(['custbody44', search.Operator.ONORAFTER, formatDate(actionDateFromParam)]);


                } else {
                    filter.push('and', ['custbody44', search.Operator.ONORAFTER, formatDate(actionDateFromParam)]);

                }
            }
            else if ((actionDateFromParam == null || actionDateFromParam == '') && (actionDateToParam != null && actionDateToParam != '')) {

                if (filter.length == 0) {

                    filter.push(['custbody44', search.Operator.ONORBEFORE, formatDate(actionDateToParam)]);


                } else {
                    filter.push('and', ['custbody44', search.Operator.ONORBEFORE, formatDate(actionDateToParam)]);

                }
            }

            if ((ReceiptDateFrom != null && ReceiptDateFrom != '') && (ReceiptDateTo != null && ReceiptDateTo != '')) {

                if (filter.length == 0) {

                    filter.push(['trandate', search.Operator.ONORAFTER, formatDate(ReceiptDateFrom)]);

                    filter.push('and', ['trandate', search.Operator.ONORBEFORE, formatDate(ReceiptDateTo)])


                } else {


                    filter.push('and', ['trandate', search.Operator.ONORAFTER, formatDate(ReceiptDateFrom)]);

                    filter.push('and', ['trandate', search.Operator.ONORBEFORE, formatDate(ReceiptDateTo)])

                }
            }
            else if ((ReceiptDateFrom != null && ReceiptDateFrom != '') && (ReceiptDateTo == null || ReceiptDateTo == '')) {

                if (filter.length == 0) {

                    filter.push(['trandate', search.Operator.ONORAFTER, formatDate(ReceiptDateFrom)]);


                } else {
                    filter.push('and', ['trandate', search.Operator.ONORAFTER, formatDate(ReceiptDateFrom)]);

                }
            }
            else if ((ReceiptDateFrom == null || ReceiptDateFrom == '') && (ReceiptDateTo != null && ReceiptDateTo != '')) {

                if (filter.length == 0) {

                    filter.push(['trandate', search.Operator.ONORBEFORE, formatDate(ReceiptDateTo)]);


                } else {
                    filter.push('and', ['trandate', search.Operator.ONORBEFORE, formatDate(ReceiptDateTo)]);

                }
            }


            if (chequeNo != null && chequeNo != '') {
                if (filter.length == 0) {
                    filter.push(['otherrefnum', search.Operator.EQUALTO, chequeNo])
                }
                else {
                    filter.push('and', ['otherrefnum', search.Operator.EQUALTO, chequeNo])
                }
            }

            if (emp != null && emp != '') {
                if (filter.length == 0) {
                    filter.push(['custbody40', search.Operator.IS, emp])
                }
                else {
                    filter.push('and', ['custbody40', search.Operator.IS, emp])

                }
            }



            // task search

            var taskSearch = search.create({
                type: 'customerpayment',
                filters: filter,
                columns: [
                    'internalid',
                    'tranid',
                    'entity',
                    'custbody_az_cms_unit',
                    'custbody_az_cms_building',
                    'location',
                    'custbody_az_cms_bank_account',
                    'custbody36',
                    'custbody37',
                    'trandate',
                    'custbody40',
                    'total',
                    'custbody38',
                    'custbody41',
                    'custbody43',
                    'custbody44',
                    'custbody_az_cms_maturitydate',
                    'custbody53',
                    'custbodycustbody_az_cms_handoverdate',
                    'otherrefnum',
                    'custbody54',
                    'custbody_az_deyaar_issuing_bank'
                    // 'checknum',
                    // 'custrecord_az_eam_task_comaftertime',
                    // 'custrecord_az_eam_task_combeforetime'

                ],
            });


            var pagedData = taskSearch.runPaged({
                pageSize: 100
            });
            return pagedData;

        }

        function fetchSearchResult(pagedData, pageIndex) {

            var searchPage = pagedData.fetch({
                index: pageIndex - 1
            });

            var results = new Array();

            searchPage.data.forEach(function (result) {

                var id1 = result.getValue('internalid');
                // var name = result.getValue('checknumber');

                var customer1 = result.getText('entity');
                var unit1 = result.getText('custbody_az_cms_unit');
                var building1 = result.getText('custbody_az_cms_building');
                var location1 = result.getText('location');
                var cheqDate1 = result.getValue('custbody_az_cms_maturitydate');
                var bank1 = result.getText('custbody_az_cms_bank_account');
                var bankId = result.getValue('custbody_az_cms_bank_account');
                if (bankId != '' && bankId != null) {

                    var bankObj = getBankNumber(bankId)
                    var num = bankObj.num
                    var bankName = bankObj.name
                }
                else {
                    var bankObj = null
                    var num = null
                    var bankName = null
                }
                var issueBank = result.getText('custbody_az_deyaar_issuing_bank');
                var cheqStatus1 = result.getText('custbody36');
                var depositDate1 = result.getValue('custbody37');
                var receiptDate1 = result.getValue('trandate');
                // var cheqNo1 = result.getValue('checknumber');
                var owner = result.getValue('custbody40');
                var ownername = result.getText('custbody40');
                var amount = result.getValue('total');
                var warehousedDate = result.getValue('custbody38');
                var prevStatus = result.getValue('custbody41');
                var acknowDate = result.getValue('custbody43');
                var actionDate = result.getValue('custbody44');
                var retrieveDate = result.getValue('custbody53');
                var handoverDate = result.getValue('custbodycustbody_az_cms_handoverdate');
                var checknum = result.getValue('otherrefnum');
                var onHoldDate = result.getValue('custbody54');

                // log.debug({
                //     title: 'onHoldDate',
                //     details: onHoldDate
                // })

                results.push({
                    "id": id1,
                    // "name": name,
                    "customer": customer1,
                    "unit": unit1,
                    "building": building1,
                    "location": location1,
                    "cheqdate": cheqDate1,
                    "bank": bank1,
                    "bankNum": num,
                    "bankName": issueBank,
                    "cheqstatus": cheqStatus1,
                    "depositdate": depositDate1,
                    "receiptdate": receiptDate1,
                    "cheqno": checknum,
                    "owner": owner,
                    "ownername": ownername,
                    "amount": amount,
                    "warehousedDate": warehousedDate,
                    "prevStatus": prevStatus,
                    "acknowDate": acknowDate,
                    "actiondate": actionDate,
                    "retrievedate": retrieveDate,
                    "handoverdate": handoverDate,
                    "onholddate": onHoldDate
                    // 'bankname': bankName

                    // "completeAfterTime": completeAfterTime,
                    // "completeBeforeTime": completeBeforeTime,
                });
            });

            return results;
        }

        function getBankNumber(accID) {
            var accountSearch = search
                .create({
                    type: "account",
                    filters: [
                        ["internalid", search.Operator.IS, accID],
                    ],
                    columns: [
                        search.createColumn({
                            name: "custrecord_az_deyaar_acc_banknumber",
                        }),
                        search.createColumn({
                            name: "custrecord_az_deyaar_acc_bankname",
                        }),

                    ],
                })
                .run();

            var searchResult = accountSearch.getRange({
                start: 0,
                end: 1,
            });
            var accNum = searchResult[0].getValue('custrecord_az_deyaar_acc_banknumber');
            var accName = searchResult[0].getValue('custrecord_az_deyaar_acc_bankname');
            var obj = { num: accNum, name: accName }
            return obj;
        }
        function getBankID(accNum) {
            var accountSearch = search
                .create({
                    type: "account",
                    filters: [
                        ["custrecord_az_deyaar_acc_banknumber", search.Operator.IS, accNum],
                    ],
                    columns: [
                        search.createColumn({
                            name: "internalid",
                        }),
                    ],
                })
                .run();

            var searchResult = accountSearch.getRange({
                start: 0,
                end: 1,
            });
            var id = searchResult[0].getValue('internalid');
            return id;
        }

        function getBankNumbers() {
            var accountSearch = search
                .create({
                    type: "account",
                    columns: [
                        search.createColumn({
                            name: "custrecord_az_deyaar_acc_banknumber",
                        }),
                        search.createColumn({
                            name: "internalid",
                        }),
                    ],
                })

            var pagedData = accountSearch.runPaged({
                pageSize: 500
            });
            var pageCount = pagedData.count;
            var totalPages = Math.ceil(pageCount / 500)
            var results = new Array();
            for (var i = 0; i < totalPages; i++) {

                var searchPage = pagedData.fetch({
                    index: i
                });
                searchPage.data.forEach(function (result) {
                    var bankNumber = result.getValue('custrecord_az_deyaar_acc_banknumber');
                    var id = result.getValue('internalid');
                    if (bankNumber != null && bankNumber != '') {

                        results.push({
                            value: id,
                            text: bankNumber
                        });
                    }

                }
                );
            }
            return results;
        }
        return {
            onRequest: onRequest
        }
    });
