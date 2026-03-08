/**
 * @NApiVersion 2.x
 * @NScriptType ClientScript
 */
define(['N/currentRecord','N/record','N/format','N/ui/message'], function(currentRecord,record,format,message) {


    function setActionAndSubmit(actionName, cheqNums) {
        var rec = currentRecord.get();
        rec.setValue({ fieldId: 'custpage_action', value: actionName });
        if(cheqNums.length > 0){
            rec.setValue({ fieldId: 'custpage_errors_cheque', value: cheqNums });
        }
        document.forms[0].submit();
      const today = new Date();
      today.setHours(0,0,0,0)
        let dateStr = today.toString(); // "Mon May 19 2025 00:00:00 GMT+0300 (Eastern European Summer Time)"
        let encodedDate = encodeURIComponent(dateStr);
        encodedDate = encodedDate.replace(/%20/g, '+');
        let newParentUrl = 'https://5843142-sb2.app.netsuite.com/app/site/hosting/scriptlet.nl?script=380&deploy=1&compid=5843142_SB2&page=&customer=&loc=&unit=&building=&cheqdatefrom=&cheqdateto=&bank=&chequestatus=&depositdate=&receiptdatefrom=&receiptdateto=&chequeno=&createdby=&searched=searched&chequeamtfrom=&chequeamtto=&actiondatefrom='+encodedDate+'&actiondateto=&banknum=';

        window.opener.location.href = newParentUrl;
}

    const acknowledgeHandler = () => {
        try {

            const currentRec = currentRecord.get();
            var acknowledgeDate = currentRec.getValue({ fieldId: 'custpage_acknowledge_date' });
            if(!acknowledgeDate){
                alert("Warning, Please select Acknowledge Date!");
                return false;
            }
            let errorChecked = false;
            let errorCheqNums = false;
            const cheqNums = [];

           const countSublist = currentRec.getLineCount({
                sublistId: "custpage_task_sublist"
            })
            console.log('countSublist', countSublist);
            for (let i = 0; i < countSublist; i++) {
                const isChecked = currentRec.getSublistValue({
                    sublistId: "custpage_task_sublist",
                    fieldId: "custpage_select_sub",
                    line: i
                });
                console.log('isChecked',isChecked);

                if (isChecked) {
                    errorChecked = true;
                    const cheqId = currentRec.getSublistValue({
                        sublistId: "custpage_task_sublist",
                        fieldId: "custpage_taskid_sub",
                        line: i
                    });
                    console.log('cheqId',cheqId);
                    const cheqStatus = currentRec.getSublistValue({
                        sublistId: "custpage_task_sublist",
                        fieldId: "custpage_cheq_status_sub",
                        line: i
                    });
                    console.log('cheqStatus',cheqStatus);

                    if (["On Hold", "Pending", "Return"].includes(cheqStatus)) {
                        const chequeRecord = record.load({
                            type: "customerpayment",
                            id: cheqId,
                            isDynamic: true
                        });
                        console.log('chequeRecord',chequeRecord);
                        if (cheqStatus === "Return") {
                            const prevStatus = chequeRecord.getValue({fieldId: "custbody41"});
                            console.log('prevStatus',prevStatus);

                            if (![9, 10].includes(prevStatus)) {
                                updateChequeAck(chequeRecord, acknowledgeDate);

                            } else {
                                errorCheqNums = true;
                                const chequeNum = currentRec.getSublistValue({
                                    sublistId: "custpage_task_sublist",
                                    fieldId: "custpage_cheq_no_sub",
                                    line: i
                                });
                                cheqNums.push(chequeNum);

                            }
                        } else {
                            console.log('else');
                            const idd= updateChequeAck(chequeRecord, acknowledgeDate);

                        }

                    } else {
                        errorCheqNums = true;
                        console.log('chequeNum',errorCheqNums);

                        const chequeNum = currentRec.getSublistValue({
                            sublistId: "custpage_task_sublist",
                            fieldId: "custpage_cheq_no_sub",
                            line: i
                        });
                        console.log('chequeNum',chequeNum);
                        cheqNums.push(chequeNum);
                    }
                }
            }

            console.log('cheqNums out loop', cheqNums);
            console.log('errorCheqNums', errorCheqNums);
            if (errorCheqNums) {
                alert("You cannot preform acknowledge action on cheque number(s)"+cheqNums)
            }
            if (!errorChecked) {
                alert("select at least one cheque")
            }
            setActionAndSubmit('Acknowledge',cheqNums)
        } catch (e) {
            log.error('acknowledgeHandler Error', e);
        }
    };
    const updateChequeAck = (recordObj, dateVal ) => {
        try {
            recordObj.setValue({
                fieldId: "custbody43",
                value: format.parse({ value: dateVal, type: format.Type.DATE })
            });
            recordObj.setValue({ fieldId: "custbody36", value: 1 });
           return recordObj.save({ enableSourcing: true, ignoreMandatoryFields: true });
        } catch (e) {
            log.error('updateCheque Error', e);
        }
    };
    const updateChequeRemitDeyaar = (recordObj, dateVal, cheqStatus ) => {
        try {
            if (cheqStatus == "Acknowledged") {
                recordObj.setValue({
                    fieldId: "custbody41",
                    value: 1,
                });
            }
            recordObj.setValue({
                fieldId: "custbody36",
                value: 7,
            });
            recordObj.setValue({
                fieldId: "custbody37",
                value: format.parse({
                    value: dateVal,
                    type: format.Type.DATE
                }),
            });
            return recordObj.save({ enableSourcing: true, ignoreMandatoryFields: true });
        } catch (e) {
            console.log('updateChequeRemitDeyaar Error', e);
        }
    };
    const onRemitDeyaar=()=> {
        try {
            const currentRec = currentRecord.get();
            const depositDate = currentRec.getValue({ fieldId: 'custpage_deposit_date' });
            let errorChecked = false;
            let errorCheqNums = false;
            const cheqNums = [];

            if(!depositDate){
                alert("Warning, Please select Deposit Date!");
                return false;
            }
            const countSublist = currentRec.getLineCount({
                sublistId: "custpage_task_sublist"
            })
            console.log('countSublist', countSublist);
            for (let i = 0; i < countSublist; i++) {
                const isChecked = currentRec.getSublistValue({
                    sublistId: "custpage_task_sublist",
                    fieldId: "custpage_select_sub",
                    line: i
                });
                console.log('isChecked',isChecked);

                if (isChecked) {
                    errorChecked = true;
                    const cheqId = currentRec.getSublistValue({
                        sublistId: "custpage_task_sublist",
                        fieldId: "custpage_taskid_sub",
                        line: i
                    });
                    console.log('cheqId',cheqId);
                    const cheqStatus = currentRec.getSublistValue({
                        sublistId: "custpage_task_sublist",
                        fieldId: "custpage_cheq_status_sub",
                        line: i
                    });
                    console.log('cheqStatus',cheqStatus);

                    if (["Acknowledged", "Sent For Retrieval", "On Hold"].includes(cheqStatus)) {
                        const chequeRecord = record.load({
                            type: "customerpayment",
                            id: cheqId,
                            isDynamic: true
                        });
                        console.log('chequeRecord',chequeRecord);
                        updateChequeRemitDeyaar(chequeRecord, depositDate, cheqStatus);

                    } else {

                        errorCheqNums = true;
                        const chequeNum = currentRec.getSublistValue({
                            sublistId: "custpage_task_sublist",
                            fieldId: "custpage_cheq_no_sub",
                            line: i,
                        });
                        cheqNums.push(chequeNum);

                    }
                }
            }
            if (errorCheqNums) {
                alert("You cannot preform acknowledge action on cheque number(s)"+cheqNums)
            }
            if (!errorChecked) {
                alert("select at least one cheque")
            }
            setActionAndSubmit('remit_deyaar',cheqNums);
        } catch (e) {
            console.log('onRemitDeyaar Error', e);
        }
    }

    const onRemitBank=()=> {
        try {
            const currentRec = currentRecord.get();
            const depositDate = currentRec.getValue({ fieldId: 'custpage_deposit_date' });
            let errorChecked = false;
            let errorCheqNums = false;
            const cheqNums = [];

            if(!depositDate){
                alert("Warning, Please select Deposit Date!");
                return false;
            }
            const countSublist = currentRec.getLineCount({
                sublistId: "custpage_task_sublist"
            })
            console.log('countSublist', countSublist);
            for (let i = 0; i < countSublist; i++) {
                const isChecked = currentRec.getSublistValue({
                    sublistId: "custpage_task_sublist",
                    fieldId: "custpage_select_sub",
                    line: i
                });
                console.log('isChecked',isChecked);

                if (isChecked) {
                    errorChecked = true;
                    const cheqId = currentRec.getSublistValue({
                        sublistId: "custpage_task_sublist",
                        fieldId: "custpage_taskid_sub",
                        line: i
                    });
                    console.log('cheqId',cheqId);
                    const cheqStatus = currentRec.getSublistValue({
                        sublistId: "custpage_task_sublist",
                        fieldId: "custpage_cheq_status_sub",
                        line: i
                    });
                    console.log('cheqStatus',cheqStatus);

                    if (cheqStatus == "Warehoused") {

                        const chequeRecord = record.load({
                            type: "customerpayment",
                            id: cheqId,
                            isDynamic: true
                        });
                        chequeRecord.setValue({
                            fieldId: "custbody36",
                            value: 6,
                        });
                        chequeRecord.setValue({
                            fieldId: "custbody37",
                            value: format.parse({
                                value: depositDate,
                                type: format.Type.DATE
                            }),
                        });

                        chequeRecord.setValue({
                            fieldId: "custbody41",
                            value: 12,
                        });
                        chequeRecord.save({
                            enableSourcing: true,
                            ignoreMandatoryFields: true,
                        });
                        console.log('chequeRecord',chequeRecord);

                    } else {
                        errorCheqNums = true;
                        const chequeNum = currentRec.getSublistValue({
                            sublistId: "custpage_task_sublist",
                            fieldId: "custpage_cheq_no_sub",
                            line: i,
                        });
                        cheqNums.push(chequeNum);

                    }
                }
            }
            if (errorCheqNums) {
                alert("You cannot preform remitted by bank action on cheque number(s)"+cheqNums)
            }
            if (!errorChecked) {
                alert("select at least one cheque")
            }
            setActionAndSubmit('remit_bank', cheqNums);
        } catch (e) {
            console.log('onRemitDeyaar Error', e);
        }
    }
    const onWarehouse=()=> {
        try {
            const currentRec = currentRecord.get();
            const warehouseDate = currentRec.getValue({ fieldId: 'custpage_warehouse_date' });
            let errorChecked = false;
            let errorCheqNums = false;
            const cheqNums = [];

            if(!warehouseDate){
                alert("Warning, Please select warehouse Date!");
                return false;
            }
            const countSublist = currentRec.getLineCount({
                sublistId: "custpage_task_sublist"
            })
            console.log('countSublist', countSublist);
            for (let i = 0; i < countSublist; i++) {

                const isChecked = currentRec.getSublistValue({
                    sublistId: "custpage_task_sublist",
                    fieldId: "custpage_select_sub",
                    line: i
                });
                console.log('isChecked',isChecked);

                if (isChecked) {
                    errorChecked = true;
                    const cheqId = currentRec.getSublistValue({
                        sublistId: "custpage_task_sublist",
                        fieldId: "custpage_taskid_sub",
                        line: i
                    });
                    console.log('cheqId',cheqId);
                    const cheqStatus = currentRec.getSublistValue({
                        sublistId: "custpage_task_sublist",
                        fieldId: "custpage_cheq_status_sub",
                        line: i
                    });
                    console.log('cheqStatus',cheqStatus);

                    if (["Acknowledged", "Sent For Retrieval", "On Hold"].includes(cheqStatus)) {
                        const chequeRecord = record.load({
                            type: "customerpayment",
                            id: cheqId,
                            isDynamic: true
                        });
                        if (cheqStatus == "On Hold") {
                            const PrevStatus = chequeRecord.getValue({
                                fieldId: "custbody41",
                            });
                            if (PrevStatus === 1) {
                                chequeRecord.setValue({
                                    fieldId: "custbody36",
                                    value: 12,
                                });
                                chequeRecord.setValue({
                                    fieldId: "custbody38",
                                    value: format.parse({
                                        value: warehouseDate,
                                        type: format.Type.DATE
                                    }),
                                });
                                chequeRecord.save({
                                    enableSourcing: true,
                                    ignoreMandatoryFields: true,
                                });
                            } else {
                                errorCheqNums = true;
                                var chequeNum = currentRec.getSublistValue({
                                    sublistId: "custpage_task_sublist",
                                    fieldId: "custpage_cheq_no_sub",
                                    line: i,
                                });
                                cheqNums.push(chequeNum);
                            }
                        } else {
                            chequeRecord.setValue({
                                fieldId: "custbody36",
                                value: 12,
                            });
                            chequeRecord.setValue({
                                fieldId: "custbody38",
                                value: format.parse({
                                    value: warehouseDate,
                                    type: format.Type.DATE
                                }),
                            });
                            chequeRecord.save({
                                enableSourcing: true,
                                ignoreMandatoryFields: true,
                            });
                        }
                        console.log('chequeRecord',chequeRecord);
                    } else {

                        errorCheqNums = true;
                        const chequeNum = currentRec.getSublistValue({
                            sublistId: "custpage_task_sublist",
                            fieldId: "custpage_cheq_no_sub",
                            line: i,
                        });
                        cheqNums.push(chequeNum);

                    }
                }
            }
            if (errorCheqNums) {
                alert("You cannot preform Warhouse action on cheque number(s)"+cheqNums)
            }
            if (!errorChecked) {
                alert("select at least one cheque")
            }
            setActionAndSubmit('warehouse', cheqNums);
        } catch (e) {
            console.log('onWareHouse Error', e);
        }
    }
    const onBounce=()=> {
        try {
            const  currentRec = currentRecord.get();
            const  bounceReason = currentRec.getValue({ fieldId: 'custpage_reason' });
            const  memoData = currentRec.getValue({ fieldId: 'custpage_comment' });
            const  countSublist = currentRec.getLineCount({ sublistId: 'custpage_task_sublist' });

            if (!bounceReason) {
                alert("Warning: Please add a reason!");
                return false;
            }

            if (bounceReason === 12 && (!memoData || memoData.trim() === '')) {
                alert("Warning: Please insert a comment!");
                return false;
            }

            var errorChecked = false;
            var errorCheqNums = false;
            var cheqNums = [];

            for (var i = 0; i < countSublist; i++) {
                var checkTask = currentRec.getSublistValue({
                    sublistId: 'custpage_task_sublist',
                    fieldId: 'custpage_select_sub',
                    line: i
                });

                if (checkTask) {
                    errorChecked = true;
                    var cheqId = currentRec.getSublistValue({
                        sublistId: 'custpage_task_sublist',
                        fieldId: 'custpage_taskid_sub',
                        line: i
                    });
                    var cheqStatus = currentRec.getSublistValue({
                        sublistId: 'custpage_task_sublist',
                        fieldId: 'custpage_cheq_status_sub',
                        line: i
                    });

                    if (cheqStatus === 'Remitted By Deyaar' || cheqStatus === 'Remitted By Bank') {
                        try {
                            record.submitFields({
                                type: record.Type.CUSTOMER_PAYMENT,
                                id: cheqId,
                                values: {
                                    custbody36: 14,
                                    custbody47: bounceReason,
                                    custbody42: memoData
                                },
                                options: {
                                    enableSourcing: true,
                                    ignoreMandatoryFields: true
                                }
                            });
                        } catch (e) {
                            console.error('Error updating customer payment record ID ' + cheqId + ': ' + e.message);
                        }
                    } else {
                        errorCheqNums = true;
                        var chequeNum = currentRec.getSublistValue({
                            sublistId: 'custpage_task_sublist',
                            fieldId: 'custpage_cheq_no_sub',
                            line: i
                        });
                        cheqNums.push(chequeNum);
                    }
                }
            }

            if (!errorChecked) {
                alert("Warning: Please select at least one cheque!");
                return false;
            }

            if (errorCheqNums) {
                alert("Warning: You cannot perform 'Bounced By PDC' action on cheque number(s): " + cheqNums.join(', '));
                return false;
            }

            setActionAndSubmit('bounce', cheqNums);
        } catch (e) {
            console.error('onBounce Error: ' + e.message);
        }
    }
    const onRetrieve=()=> {
        try{
            const  currentRec = currentRecord.get();
            const  retrieveDate = currentRec.getValue({ fieldId: 'custpage_retrieve_date' });
            const  countSublist = currentRec.getLineCount({ sublistId: 'custpage_task_sublist' });

            let errorChecked = false;
            let errorCheqNums = false;
            let cheqNums = [];
            let cheqErrorNums = [];

            if (!retrieveDate) {
               alert("Warning, Please select Retrieval Date!");
            }
            else {
                for (let i = 0; i < countSublist; i++) {
                    const checkTask = currentRec.getSublistValue({
                        sublistId: "custpage_task_sublist",
                        fieldId: "custpage_select_sub",
                        line: i,
                    });
                    if (checkTask) {
                        errorChecked = true;
                        let cheqId = currentRec.getSublistValue({
                            sublistId: "custpage_task_sublist",
                            fieldId: "custpage_taskid_sub",
                            line: i,
                        });
                        let cheqStatus = currentRec.getSublistValue({
                            sublistId: "custpage_task_sublist",
                            fieldId: "custpage_cheq_status_sub",
                            line: i,
                        });

                        if (cheqStatus === "On Hold" || cheqStatus === "Reversed By Cashier" || cheqStatus === "Warehoused") {
                            if (cheqStatus === "On Hold" || cheqStatus === "Reversed By Cashier") {
                                let chequeRecord = record.load({
                                    type: "customerpayment",
                                    id: cheqId,
                                    isDynamic: true,
                                });
                                var PrevStatus = chequeRecord.getValue({
                                    fieldId: "custbody41",
                                });
                                if (PrevStatus === 12) {
                                    chequeRecord.setValue({
                                        fieldId: "custbody36",
                                        value: 11,
                                    });
                                    chequeRecord.setValue({
                                        fieldId: "custbody53",
                                        value: format.parse({
                                            value: retrieveDate,
                                            type: format.Type.DATE
                                        }),
                                    });
                                    chequeRecord.save({
                                        enableSourcing: true,
                                        ignoreMandatoryFields: true,
                                    });
                                } else {
                                    errorCheqNums = true;
                                    let chequeNum = currentRec.getSublistValue({
                                        sublistId: "custpage_task_sublist",
                                        fieldId: "custpage_cheq_no_sub",
                                        line: i,
                                    });
                                    cheqNums.push(chequeNum);
                                }
                            } else {
                                let chequeRecord = record.load({
                                    type: "customerpayment",
                                    id: cheqId,
                                    isDynamic: true,
                                });
                                chequeRecord.setValue({
                                    fieldId: "custbody36",
                                    value: 11,
                                });
                                if (cheqStatus === "Warehoused") {
                                    chequeRecord.setValue({
                                        fieldId: "custbody41",
                                        value: 12,
                                    });
                                    chequeRecord.setValue({
                                        fieldId: "custbody53",
                                        value: format.parse({
                                            value: retrieveDate,
                                            type: format.Type.DATE
                                        }),
                                    });
                                    chequeRecord.save({
                                        enableSourcing: true,
                                        ignoreMandatoryFields: true,
                                    });
                                }
                            }

                        } else {
                            errorCheqNums = true;
                            const chequeNum = currentRec.getSublistValue({
                                sublistId: "custpage_task_sublist",
                                fieldId: "custpage_cheq_no_sub",
                                line: i,
                            });
                            cheqNums.push(chequeNum);
                        }
                    }
                }
            }
            if (errorCheqNums ) {
                    alert("Warning, You cannot preform retrieve action on cheque number(s)</br>" + cheqNums);
                }
            else if (!errorChecked) {
                    alert("Warning", "Please select at least one cheque!");
                }
            setActionAndSubmit('retrieve', cheqNums);
        }catch (e) {
            console.log('onRetrieve Error', e);
        }
    }

    function onHandover() {
        try {

            const  currentRec = currentRecord.get();
            const  handoverDate = currentRec.getValue({ fieldId: 'custpage_handover_date' });
            const  countSublist = currentRec.getLineCount({ sublistId: 'custpage_task_sublist' });

            let errorChecked = false;
            let errorCheqNums = false;
            let cheqNums = [];
            let cheqTransferError = [];

            if (!handoverDate) {
               alert("Warning, Please select Handover Date!");
            } else {
                const transferTo = currentRec.getValue({
                    fieldId: "custpage_transfer_to",
                });
                for (let i = 0; i < countSublist; i++) {
                    let checkTask = currentRec.getSublistValue({
                        sublistId: "custpage_task_sublist",
                        fieldId: "custpage_select_sub",
                        line: i,
                    });
                    if (checkTask == true) {
                        errorChecked = true;
                        let cheqId = currentRec.getSublistValue({
                            sublistId: "custpage_task_sublist",
                            fieldId: "custpage_taskid_sub",
                            line: i,
                        });

                        let cheqStatus = currentRec.getSublistValue({
                            sublistId: "custpage_task_sublist",
                            fieldId: "custpage_cheq_status_sub",
                            line: i,
                        });
                        if (!transferTo) {
                            let chequeNum = currentRec.getSublistValue({
                                sublistId: "custpage_task_sublist",
                                fieldId: "custpage_cheq_no_sub",
                                line: i,
                            });
                            cheqTransferError.push(chequeNum);
                        } else {
                            if (cheqStatus == "Bounced by PDC" || cheqStatus == "Reversed By Cashier" || cheqStatus == "Reversed By Finance" || // cheqStatus == "Acknowledge"
                                cheqStatus == "Pending" ||cheqStatus == "On Hold" ||cheqStatus == "Bounced" ||cheqStatus == "Sent For Retrieval" || cheqStatus == "With Legal") {
                                let chequeRecord = record.load({
                                    type: "customerpayment",
                                    id: cheqId,
                                    isDynamic: true,
                                });
                                chequeRecord.setValue({
                                    fieldId: "custbody36",
                                    value: 8,
                                });
                                chequeRecord.setValue({
                                    fieldId: "custbodycustbody_az_cms_handoverdate",
                                    value: format.parse({
                                        value: handoverDate,
                                        type: format.Type.DATE
                                    }),
                                });
                                chequeRecord.setValue({
                                    fieldId: "custbody40",
                                    value: transferTo,
                                });
                                chequeRecord.save({
                                    enableSourcing: true,
                                    ignoreMandatoryFields: true,
                                });
                            } else {
                                errorCheqNums = true;
                                let chequeNum = currentRec.getSublistValue({
                                    sublistId: "custpage_task_sublist",
                                    fieldId: "custpage_cheq_no_sub",
                                    line: i,
                                });
                                cheqNums.push(chequeNum);
                            }
                        }
                    }
                }
                if (errorCheqNums ) {
                    alert("Warning, You cannot preform handover action on cheque number(s)</br>" + cheqNums);
                }
                if (cheqTransferError.length > 0 ) {
                    alert("Warning, Please insert transfer to for cheque number(s):</br>\" +\n" +
                        cheqTransferError );
                }
                 if (!errorChecked) {
                    alert("Warning, Please select at least one cheque!");
                }
            }
            setActionAndSubmit('handover', cheqNums);

        }catch (e) {
            console.log('onHandover Error', e);
        }
    }
    const onHold=()=>{
        try{

            const  currentRec = currentRecord.get();
            const  onholdDate = currentRec.getValue({ fieldId: 'custpage_release_date' });
            const  countSublist = currentRec.getLineCount({ sublistId: 'custpage_task_sublist' });
            const  memo = currentRec.getValue({ fieldId: 'custpage_comment' });

            let errorChecked = false;
            let errorCheqNums = false;
            let cheqNums = [];
            let cheqMemoNums = [];


            if (!onholdDate) {
                alert("Warning, Please select Release Date!");
            }
            else {
                for (let i = 0; i < countSublist; i++) {
                    const checkTask = currentRec.getSublistValue({
                        sublistId: "custpage_task_sublist",
                        fieldId: "custpage_select_sub",
                        line: i,
                    });
                    if (checkTask) {
                        errorChecked = true;
                        const cheqId = currentRec.getSublistValue({
                            sublistId: "custpage_task_sublist",
                            fieldId: "custpage_taskid_sub",
                            line: i,
                        });
                        const cheqStatus = currentRec.getSublistValue({
                            sublistId: "custpage_task_sublist",
                            fieldId: "custpage_cheq_status_sub",
                            line: i,
                        });
                        if (cheqStatus == "Acknowledged" || cheqStatus == "Pending" || cheqStatus == "Warehoused" || cheqStatus == "Sent For Retrieval") {
                            if (memo) {
                                const chequeRecord = record.load({
                                    type: "customerpayment",
                                    id: cheqId,
                                    isDynamic: true,
                                });
                                chequeRecord.setValue({
                                    fieldId: "custbody36",
                                    value: 4,
                                });
                                chequeRecord.setValue({
                                    fieldId: "custbody54",
                                    value: onholdDate,
                                });
                                chequeRecord.setValue({
                                    fieldId: "custbody55",
                                    value: memo,
                                });

                                if (cheqStatus == "Acknowledged") {
                                    chequeRecord.setValue({
                                        fieldId: "custbody41",
                                        value: 1,
                                    });
                                } else if (cheqStatus == "Warehoused") {
                                    chequeRecord.setValue({
                                        fieldId: "custbody41",
                                        value: 12,
                                    });
                                }
                                chequeRecord.save({
                                    enableSourcing: true,
                                    ignoreMandatoryFields: true,
                                });
                            } else {
                                const chequeNum = currentRec.getSublistValue({
                                    sublistId: "custpage_task_sublist",
                                    fieldId: "custpage_cheq_no_sub",
                                    line: i,
                                });
                                cheqMemoNums.push(chequeNum);
                            }

                        } else {
                            errorCheqNums = true;
                            const chequeNum = currentRec.getSublistValue({
                                sublistId: "custpage_task_sublist",
                                fieldId: "custpage_cheq_no_sub",
                                line: i,
                            });
                            cheqNums.push(chequeNum);
                        }
                    }
                }
            }
            if (errorCheqNums ) {
                alert("Warning, You cannot preform On hold action on cheque number(s)</br>" + cheqNums);
            }
            if (!cheqMemoNums ) {
                alert("Warning, Please insert comment for cheque number(s)</br>" + cheqMemoNums);
            }
            if (!errorChecked) {
                alert("Warning, Please select at least one cheque!");
            }
            setActionAndSubmit('onhold', cheqNums);
        }catch (e) {
            console.log('onHold Error', e);
        }
    }

    function onCancel() {
        window.close();
        setActionAndSubmit('cancel');
    }

    return {
        onRemitDeyaar: onRemitDeyaar,
        onRemitBank: onRemitBank,
        onWarehouse: onWarehouse,
        onBounce: onBounce,
        onRetrieve: onRetrieve,
        onHandover: onHandover,
        onHold: onHold,
        onCancel: onCancel,
        acknowledgeHandler: acknowledgeHandler
    };
});
