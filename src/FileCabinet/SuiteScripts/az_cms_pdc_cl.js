/**
 *@NApiVersion 2.x
 *@NScriptType ClientScript
 */

define([
  "N/search",
  "N/currentRecord",
  "N/record",
  "N/format",
  "N/ui/message",
  "N/https",
  "N/url",
  "N/log"
], function (search, currentRecord, recor, format, message, https, url, log) {
  var record = currentRecord.get();
  var recordType = record.type;
  console.log('recordType',record)
  var todayT = new Date();

  function pageInit(context) {
    try {
      var url_string = window.location.href.split("whence")[0];
      var Url = new URL(url_string);
      var error = Url.searchParams.get("error");


      if (error == "true") {
        var myMsg2 = message.create({
          title: "Success",
          message: "Cheque(s) status have been changed",
          type: message.Type.CONFIRMATION,
        });

        myMsg2.show({
          duration: 8000,
        });
        //    alert('Please make sure that you selected asset assignment and atleast one task')
      } else if (error == "false") {
        var myMsg2 = message.create({
          title: "Failure",
          message: "Please select atleast one cheque!",
          type: message.Type.ERROR,
        });

        myMsg2.show({
          duration: 8000,
        });
      }

      var markAllButton = document.getElementById("custpage_task_sublistmarkall");
      if (markAllButton != "" && markAllButton != null) {

        markAllButton.addEventListener("click", function () {
          var countSublist = record.getLineCount({
            sublistId: "custpage_task_sublist",
          });
          var cheqNums = 0;
          var cheqTotalAmt = 0;
          for (var i = 0; i < countSublist; i++) {
            var amount = record.getSublistValue({
              sublistId: "custpage_task_sublist",
              fieldId: "custpage_amount_sub",
              line: i,
            });
            cheqNums += 1;
            cheqTotalAmt += parseFloat(amount);

          }

          record.setValue({
            fieldId: 'custpage_check_num_cheques',
            value: cheqNums,
          })
          record.setValue({
            fieldId: 'custpage_check_amt_cheques',
            value: cheqTotalAmt.toFixed(2),
          })
        });
      }
      var unmarkAllButton = document.getElementById("custpage_task_sublistunmarkall");
      if (unmarkAllButton != "" && unmarkAllButton != null) {
        unmarkAllButton.addEventListener("click", function () {
          var cheqNums = 0;
          var cheqTotalAmt = 0;

          record.setValue({
            fieldId: 'custpage_check_num_cheques',
            value: cheqNums,
          })
          record.setValue({
            fieldId: 'custpage_check_amt_cheques',
            value: cheqTotalAmt,
          })
        });
      }

      debugger
      var clearButton = document.getElementById("custpage_clear_filters");
      if (clearButton != "" && clearButton != null) {
        clearButton.addEventListener("click", function () {
          debugger;

          try {
            record.setValue({
              fieldId: 'custpage_customer_fld',
              value: '',
            })
            record.setValue({
              fieldId: 'custpage_location_fld',
              value: '',
            })
            record.setValue({
              fieldId: 'custpage_unit_fld',
              value: '',
            })
            record.setValue({
              fieldId: 'custpage_property_fld',
              value: '',
            })
            record.setValue({
              fieldId: 'custpage_cheq_date_from_fld',
              value: '',
            })
            record.setValue({
              fieldId: 'custpage_cheq_date_to_fld',
              value: '',
            })
            record.setValue({
              fieldId: 'custpage_bank_number_fld',
              value: '',
            })
            record.setValue({
              fieldId: 'custpage_bank_fld',
              value: '',
            })
            record.setValue({
              fieldId: 'custpage_cheq_status_fld',
              value: '',
            })
            record.setValue({
              fieldId: 'custpage_deposit_date_fld',
              value: '',
            })
            record.setValue({
              fieldId: 'custpage_receipt_date_from_fld',
              value: '',
            })
            record.setValue({
              fieldId: 'custpage_receipt_date_to_fld',
              value: '',
            })
            record.setValue({
              fieldId: 'custpage_action_date_from_fld',
              value: '',
            })
            record.setValue({
              fieldId: 'custpage_action_date_to_fld',
              value: '',
            })
            record.setValue({
              fieldId: 'custpage_cheque_no_fld',
              value: '',
            })
            record.setValue({
              fieldId: 'custpage_created_by_fld',
              value: '',
            })
            record.setValue({
              fieldId: 'custpage_cheq_amt_from_fld',
              value: '',
            })
            record.setValue({
              fieldId: 'custpage_cheq_amt_to_fld',
              value: '',
            })
            record.setValue({
              fieldId: 'custpage_transfer_fld',
              value: '',
            })
            record.setValue({
              fieldId: 'custpage_reason_fld',
              value: '',
            })

          } catch (error) {
            log.debug("error", JSON.stringify(error));
          }
        });
      }
      var nextButton = document.getElementById("custpage_next");
      if (nextButton != "" && nextButton != null) {
        nextButton.addEventListener("click", function () {
          debugger;

          try {
            var customer = record.getValue({
              fieldId: "custpage_customer_fld",
            });
            var location = record.getValue({
              fieldId: "custpage_location_fld",
            });
            var unit = record.getValue({
              fieldId: "custpage_unit_fld",
            });
            var property = record.getValue({
              fieldId: "custpage_property_fld",
            });
            var chequeDateFrom = record.getValue({
              fieldId: "custpage_cheq_date_from_fld",
            });
            var chequeDateTo = record.getValue({
              fieldId: "custpage_cheq_date_to_fld",
            });
            var bankNum = record.getText({
              fieldId: "custpage_bank_number_fld",
            });
            var bank = record.getValue({
              fieldId: "custpage_bank_fld",
            });
            var chequeStatus = record.getValue({
              fieldId: "custpage_cheq_status_fld",
            });
            var deposit = record.getValue({
              fieldId: "custpage_deposit_date_fld",
            });
            var receiptDateFrom = record.getValue({
              fieldId: "custpage_receipt_date_from_fld",
            });
            var receiptDateTo = record.getValue({
              fieldId: "custpage_receipt_date_to_fld",
            });
            var actionDateFrom = record.getValue({
              fieldId: "custpage_action_date_from_fld",
            });
            var actionDateTo = record.getValue({
              fieldId: "custpage_action_date_to_fld",
            });
            var chequeNo = record.getValue({
              fieldId: "custpage_cheque_no_fld",
            });
            var owner = record.getValue({
              fieldId: "custpage_created_by_fld",
            });
            var page = record.getValue({
              fieldId: "custpage_page_fld",
            });

            var amountFrom = record.getValue({
              fieldId: "custpage_cheq_amt_from_fld",
            });
            var amountTo = record.getValue({
              fieldId: "custpage_cheq_amt_to_fld",
            });
            var transferTo = record.getValue({
              fieldId: "custpage_transfer_fld",
            });

            var reason = record.getValue({
              fieldId: "custpage_reason_fld",
            });


            if (page != null && page != "") {
              page = page.split("/");
              var pageFirst = parseInt(page[0]);
              var pageSec = parseInt(page[1]);
              //    pageFirst += 1;
              if (pageFirst < pageSec) {
                pageFirst += 1;
                window.location = url.resolveScript({
                  scriptId: getParameterFromURL("script"),
                  deploymentId: getParameterFromURL("deploy"),
                  params: {
                    page: pageFirst,
                    customer: customer,
                    loc: location,
                    unit: unit,
                    building: property,
                    cheqdatefrom: chequeDateFrom,
                    cheqdateto: chequeDateTo,
                    bank: bank,
                    chequestatus: chequeStatus.toString(),
                    depositdate: deposit,
                    receiptdatefrom: receiptDateFrom,
                    receiptdateto: receiptDateTo,
                    chequeno: chequeNo,
                    createdby: owner,
                    searched: "searched",
                    chequeamtfrom: amountFrom,
                    chequeamtto: amountTo,
                    actiondatefrom: actionDateFrom,
                    actiondateto: actionDateTo,
                  },
                });
              }
            }
          } catch (error) {
            log.debug("error", JSON.stringify(error));
          }
        });
      }

      var prevButton = document.getElementById("custpage_previous");
      if (prevButton != "" && prevButton != null) {
        prevButton.addEventListener("click", function () {
          const value = record.getValue({
            fieldId: "custpage_action_date_to_fld",
          });
          try {

            var customer = record.getValue({
              fieldId: "custpage_customer_fld",
            });
            var location = record.getValue({
              fieldId: "custpage_location_fld",
            });
            var unit = record.getValue({
              fieldId: "custpage_unit_fld",
            });
            var property = record.getValue({
              fieldId: "custpage_property_fld",
            });
            var chequeDateFrom = record.getValue({
              fieldId: "custpage_cheq_date_from_fld",
            });
            var chequeDateTo = record.getValue({
              fieldId: "custpage_cheq_date_to_fld",
            });
            var bankNum = record.getText({
              fieldId: "custpage_bank_number_fld",
            });
            var bank = record.getValue({
              fieldId: "custpage_bank_fld",
            });
            var chequeStatus = record.getValue({
              fieldId: "custpage_cheq_status_fld",
            });
            var deposit = record.getValue({
              fieldId: "custpage_deposit_date_fld",
            });
            var receiptDateFrom = record.getValue({
              fieldId: "custpage_receipt_date_from_fld",
            });
            var receiptDateTo = record.getValue({
              fieldId: "custpage_receipt_date_to_fld",
            });
            var actionDateFrom = record.getValue({
              fieldId: "custpage_action_date_from_fld",
            });
            var actionDateTo = value;
            var chequeNo = record.getValue({
              fieldId: "custpage_cheque_no_fld",
            });
            var owner = record.getValue({
              fieldId: "custpage_created_by_fld",
            });
            var page = record.getValue({
              fieldId: "custpage_page_fld",
            });

            var amountFrom = record.getValue({
              fieldId: "custpage_cheq_amt_from_fld",
            });
            var amountTo = record.getValue({
              fieldId: "custpage_cheq_amt_to_fld",
            });
            var transferTo = record.getValue({
              fieldId: "custpage_transfer_fld",
            });

            var reason = record.getValue({
              fieldId: "custpage_reason_fld",
            });


            if (page != null && page != "") {
              page = page.split("/");
              var pageFirst = parseInt(page[0]);
              pageFirst -= 1;

              if (pageFirst > 0) {
                window.location = url.resolveScript({
                  scriptId: getParameterFromURL("script"),
                  deploymentId: getParameterFromURL("deploy"),
                  params: {
                    page: pageFirst,
                    customer: customer,
                    loc: location,
                    unit: unit,
                    building: property,
                    cheqdatefrom: chequeDateFrom,
                    cheqdateto: chequeDateTo,
                    bank: bank,
                    chequestatus: chequeStatus.toString(),
                    depositdate: deposit,
                    receiptdatefrom: receiptDateFrom,
                    receiptdateto: receiptDateTo,
                    chequeno: chequeNo,
                    createdby: owner,
                    searched: "searched",
                    chequeamtfrom: amountFrom,
                    chequeamtto: amountTo,
                    actiondatefrom: actionDateFrom,
                    actiondateto: actionDateTo,
                  },
                });
              }
            }
          } catch (error) {
            log.debug("error", JSON.stringify(error));
          }
        });
      }

      var searchButton = document.getElementById("custpage_search_button");
      searchButton.addEventListener("click", function () {
        try {
          var customer = record.getValue({
            fieldId: "custpage_customer_fld",
          });
          var location = record.getValue({
            fieldId: "custpage_location_fld",
          });
          var unit = record.getValue({
            fieldId: "custpage_unit_fld",
          });
          var property = record.getValue({
            fieldId: "custpage_property_fld",
          });
          var chequeDateFrom = record.getValue({
            fieldId: "custpage_cheq_date_from_fld",
          });
          var chequeDateTo = record.getValue({
            fieldId: "custpage_cheq_date_to_fld",
          });
          var bankNum = record.getText({
            fieldId: "custpage_bank_number_fld",
          });
          var bank = record.getValue({
            fieldId: "custpage_bank_fld",
          });
          var chequeStatus = record.getValue({
            fieldId: "custpage_cheq_status_fld",
          });
          var deposit = record.getValue({
            fieldId: "custpage_deposit_date_fld",
          });
          var receiptDateFrom = record.getValue({
            fieldId: "custpage_receipt_date_from_fld",
          });
          var receiptDateTo = record.getValue({
            fieldId: "custpage_receipt_date_to_fld",
          });
          var actionDateFrom = record.getValue({
            fieldId: "custpage_action_date_from_fld",
          });
          var actionDateTo = record.getValue({
            fieldId: "custpage_action_date_to_fld",
          });
          var chequeNo = record.getValue({
            fieldId: "custpage_cheque_no_fld",
          });
          var owner = record.getValue({
            fieldId: "custpage_created_by_fld",
          });
          var page = record.getValue({
            fieldId: "custpage_page_fld",
          });

          var amountFrom = record.getValue({
            fieldId: "custpage_cheq_amt_from_fld",
          });
          var amountTo = record.getValue({
            fieldId: "custpage_cheq_amt_to_fld",
          });

          // if (page != null && page != '') {
          //     page = page.split('/')
          //     page = parseInt(page[0]);
          // }

          // if (chequeStatus == '' || chequeStatus == null) {
          //     var myMsg2 = message.create({
          //         title: "Warning",
          //         message: "Please select cheque status!",
          //         type: message.Type.WARNING
          //     });

          //     myMsg2.show({
          //         duration: 8000
          //     });
          // } else {
          window.location = url.resolveScript({
            scriptId: getParameterFromURL("script"),
            deploymentId: getParameterFromURL("deploy"),
            params: {
              page: "",
              customer: customer,
              loc: location,
              unit: unit,
              building: property,
              cheqdatefrom: chequeDateFrom,
              cheqdateto: chequeDateTo,
              bank: bank,
              chequestatus: chequeStatus.toString(),
              depositdate: deposit,
              receiptdatefrom: receiptDateFrom,
              receiptdateto: receiptDateTo,
              chequeno: chequeNo,
              createdby: owner,
              searched: "searched",
              chequeamtfrom: amountFrom,
              chequeamtto: amountTo,
              actiondatefrom: actionDateFrom,
              actiondateto: actionDateTo,
              banknum: bankNum,
            },
          });

          // }
        } catch (error) {
          //log.debug('error', JSON.stringify(error));
          // alert(JSON.stringify(error));
        }
      });

      var bulkUpdateButton = document.getElementById("custpage_bulk_button");
      log.debug('bulkUpdateButton',bulkUpdateButton)
      if (bulkUpdateButton) {
        bulkUpdateButton.addEventListener("click", function () {
          var customer = record.getValue({
            fieldId: "custpage_customer_fld",
          });
          var location = record.getValue({
            fieldId: "custpage_location_fld",
          });
          var unit = record.getValue({
            fieldId: "custpage_unit_fld",
          });
          var property = record.getValue({
            fieldId: "custpage_property_fld",
          });
          var chequeDateFrom = record.getValue({
            fieldId: "custpage_cheq_date_from_fld",
          });
          var chequeDateTo = record.getValue({
            fieldId: "custpage_cheq_date_to_fld",
          });
          var bankNum = record.getText({
            fieldId: "custpage_bank_number_fld",
          });
          var bank = record.getValue({
            fieldId: "custpage_bank_fld",
          });
          var chequeStatus = record.getValue({
            fieldId: "custpage_cheq_status_fld",
          });
          var deposit = record.getValue({
            fieldId: "custpage_deposit_date_fld",
          });
          var receiptDateFrom = record.getValue({
            fieldId: "custpage_receipt_date_from_fld",
          });
          var receiptDateTo = record.getValue({
            fieldId: "custpage_receipt_date_to_fld",
          });
          var actionDateFrom = record.getValue({
            fieldId: "custpage_action_date_from_fld",
          });
          var actionDateTo = record.getValue({
            fieldId: "custpage_action_date_to_fld",
          });
          var chequeNo = record.getValue({
            fieldId: "custpage_cheque_no_fld",
          });
          var owner = record.getValue({
            fieldId: "custpage_created_by_fld",
          });
          var page = record.getValue({
            fieldId: "custpage_page_fld",
          });

          var amountFrom = record.getValue({
            fieldId: "custpage_cheq_amt_from_fld",
          });
          var amountTo = record.getValue({
            fieldId: "custpage_cheq_amt_to_fld",
          });


          var sublistId = 'custpage_task_sublist';
          var lineCount = record.getLineCount({ sublistId: sublistId });
          var sublistData = [];

          for (var i = 0; i < lineCount; i++) {
            var selected = record.getSublistValue({ sublistId: sublistId, fieldId: 'custpage_select_sub', line: i });
            var taskId = record.getSublistValue({ sublistId: sublistId, fieldId: 'custpage_taskid_sub', line: i });
            var chequeStatus1 = record.getSublistValue({ sublistId: sublistId, fieldId: 'custpage_cheq_status_sub', line: i });
            var chequeNo1 = record.getSublistValue({ sublistId: sublistId, fieldId: 'custpage_cheq_no_sub', line: i });

            if(selected){
              sublistData.push({
                selected: selected,
                taskId: taskId,
                chequeStatus: chequeStatus1,
                chequeNo: chequeNo1
              });
            }

          }

          //Serialize to JSON
          var sublistJson = JSON.stringify(sublistData);

          var suiteletUrl = url.resolveScript({
            scriptId: 'customscript_az_cms_sl_bulk_update_pdc',
            deploymentId: 'customdeploy_az_cms_sl_bulk_update_pdc',
            params:{
              page: "",
              customer: customer,
              loc: location,
              unit: unit,
              building: property,
              cheqdatefrom: chequeDateFrom,
              cheqdateto: chequeDateTo,
              bank: bank,
              chequestatus: chequeStatus.toString(),
              depositdate: deposit,
              receiptdatefrom: receiptDateFrom,
              receiptdateto: receiptDateTo,
              chequeno: chequeNo,
              createdby: owner,
              searched: "searched",
              chequeamtfrom: amountFrom,
              chequeamtto: amountTo,
              actiondatefrom: actionDateFrom,
              actiondateto: actionDateTo,
              banknum: bankNum,
              sublistJson: sublistJson,
            }
          });
          window.open(suiteletUrl, '_blank', 'width=950,height=600');
        });
      }

      var acknowledgeButton = document.getElementById("custpage_acknow_button");
      if (acknowledgeButton != "" && acknowledgeButton != null) {
        acknowledgeButton.addEventListener("click", function () {
          try {
            var customer = record.getValue({
              fieldId: "custpage_customer_fld",
            });
            var location = record.getValue({
              fieldId: "custpage_location_fld",
            });
            var unit = record.getValue({
              fieldId: "custpage_unit_fld",
            });
            var property = record.getValue({
              fieldId: "custpage_property_fld",
            });
            var chequeDateFrom = record.getValue({
              fieldId: "custpage_cheq_date_from_fld",
            });
            var chequeDateTo = record.getValue({
              fieldId: "custpage_cheq_date_to_fld",
            });
            var bankNum = record.getText({
              fieldId: "custpage_bank_number_fld",
            });
            var bank = record.getValue({
              fieldId: "custpage_bank_fld",
            });
            var chequeStatus = record.getValue({
              fieldId: "custpage_cheq_status_fld",
            });
            var deposit = record.getValue({
              fieldId: "custpage_deposit_date_fld",
            });
            var receiptDateFrom = record.getValue({
              fieldId: "custpage_receipt_date_from_fld",
            });
            var receiptDateTo = record.getValue({
              fieldId: "custpage_receipt_date_to_fld",
            });
            var actionDateFrom = record.getValue({
              fieldId: "custpage_action_date_from_fld",
            });
            var actionDateTo = record.getValue({
              fieldId: "custpage_action_date_to_fld",
            });
            var chequeNo = record.getValue({
              fieldId: "custpage_cheque_no_fld",
            });
            var owner = record.getValue({
              fieldId: "custpage_created_by_fld",
            });

            var page = record.getValue({
              fieldId: "custpage_page_fld",
            });

            var amountFrom = record.getValue({
              fieldId: "custpage_cheq_amt_from_fld",
            });
            var amountTo = record.getValue({
              fieldId: "custpage_cheq_amt_to_fld",
            });
            var transferTo = record.getValue({
              fieldId: "custpage_transfer_fld",
            });

            var reason = record.getValue({
              fieldId: "custpage_reason_fld",
            });

            // if (page != null && page != '') {
            //     page = page.split('/')
            //     page = parseInt(page[0]);
            // }

            var countSublist = record.getLineCount({
              sublistId: "custpage_task_sublist",
            });

            var errorChecked = false;
            var errorCheqNums = false;
            var cheqNums = [];
            var cheqErrorNums = [];

            for (var i = 0; i < countSublist; i++) {
              var checkTask = record.getSublistValue({
                sublistId: "custpage_task_sublist",
                fieldId: "custpage_select_sub",
                line: i,
              });
              if (checkTask == true) {
                errorChecked = true;
                var cheqId = record.getSublistValue({
                  sublistId: "custpage_task_sublist",
                  fieldId: "custpage_taskid_sub",
                  line: i,
                });
                var cheqStatus = record.getSublistValue({
                  sublistId: "custpage_task_sublist",
                  fieldId: "custpage_cheq_status_sub",
                  line: i,
                });
                var acknowDate = record.getSublistValue({
                  sublistId: "custpage_task_sublist",
                  fieldId: "custpage_acknowledge_date_sub",
                  line: i,
                });
                if (acknowDate == '' || acknowDate == null) {
                  var chequeNum = record.getSublistValue({
                    sublistId: "custpage_task_sublist",
                    fieldId: "custpage_cheq_no_sub",
                    line: i,
                  });
                  cheqErrorNums.push(chequeNum);

                } else {
                  if (cheqStatus == "On Hold" || cheqStatus == "Pending" || cheqStatus == "Return") {
                    var chequeRecord = recor.load({
                      type: "customerpayment",
                      id: cheqId,
                      isDynamic: true,
                    });
                    if (cheqStatus == "Return") {

                      var PrevStatus = chequeRecord.getValue({
                        fieldId: "custbody41",
                      });
                      if (PrevStatus != 9 && PrevStatus != 10) {
                        chequeRecord.setValue({
                          fieldId: "custbody43",
                          value: acknowDate,
                        });
                        chequeRecord.setValue({
                          fieldId: "custbody36",
                          value: 1,
                        });
                        chequeRecord.save({
                          enableSourcing: true,
                          ignoreMandatoryFields: true,
                        });
                      } else {
                        errorCheqNums = true;
                        var chequeNum = record.getSublistValue({
                          sublistId: "custpage_task_sublist",
                          fieldId: "custpage_cheq_no_sub",
                          line: i,
                        });
                        cheqNums.push(chequeNum);
                      }
                    }
                    else {
                      chequeRecord.setValue({
                        fieldId: "custbody43",
                        value: acknowDate,
                      });
                      chequeRecord.setValue({
                        fieldId: "custbody36",
                        value: 1,
                      });
                      chequeRecord.save({
                        enableSourcing: true,
                        ignoreMandatoryFields: true,
                      });

                    }
                  } else {
                    errorCheqNums = true;
                    var chequeNum = record.getSublistValue({
                      sublistId: "custpage_task_sublist",
                      fieldId: "custpage_cheq_no_sub",
                      line: i,
                    });
                    cheqNums.push(chequeNum);
                  }

                }
              }
            }

            if (errorCheqNums == true) {
              Ext.Msg.alert(
                "Warning",
                "You cannot preform acknowledge action on cheque number(s)</br>" +
                cheqNums
              );
            } else if (cheqErrorNums.length > 0) {
              Ext.Msg.alert(
                "Warning",
                "Please insert acknowledge date for cheque number(s)</br>" +
                cheqErrorNums
              );
            } else {
              function showProgressBar() {
                for (var i = 1; i < 11; i++) {
                  setTimeout(progressBar(i), i * 250);
                }
              }
              function progressBar(v) {
                return function () {
                  if (v == 10) {
                    Ext.MessageBox.hide();
                    window.location = url.resolveScript({
                      scriptId: getParameterFromURL("script"),
                      deploymentId: getParameterFromURL("deploy"),
                      params: {
                        error: errorChecked,
                        page: "",
                        customer: customer,
                        loc: location,
                        unit: unit,
                        building: property,
                        cheqdatefrom: chequeDateFrom,
                        cheqdateto: chequeDateTo,
                        bank: bank,
                        chequestatus: chequeStatus.toString(),
                        depositdate: deposit,
                        receiptdatefrom: receiptDateFrom,
                        receiptdateto: receiptDateTo,
                        chequeno: chequeNo,
                        searched: "searched",
                        chequeamtfrom: amountFrom,
                        chequeamtto: amountTo,
                        actiondatefrom: actionDateFrom,
                        actiondateto: actionDateTo,
                      },
                    });
                    result();
                  } else {
                    var i = v / 9;
                    Ext.MessageBox.updateProgress(
                      i,
                      Math.round(100 * i) + "% completed"
                    );
                  }
                };
              }
              Ext.MessageBox.show({
                title: "Please wait",
                msg: "Updating...",
                progressText: "Initializing...",
                width: 400,
                progress: true,
                closable: false,
              });
              showProgressBar();
            }
          } catch (error) {
            //log.debug('error', JSON.stringify(error));
            //alert(error);
          }
        });
      }

      var onHoldButton = document.getElementById("custpage_hold_button");
      if (onHoldButton != "" && onHoldButton != null) {
        onHoldButton.addEventListener("click", function () {
          try {
            var customer = record.getValue({
              fieldId: "custpage_customer_fld",
            });
            var location = record.getValue({
              fieldId: "custpage_location_fld",
            });
            var unit = record.getValue({
              fieldId: "custpage_unit_fld",
            });
            var property = record.getValue({
              fieldId: "custpage_property_fld",
            });
            var chequeDateFrom = record.getValue({
              fieldId: "custpage_cheq_date_from_fld",
            });
            var chequeDateTo = record.getValue({
              fieldId: "custpage_cheq_date_to_fld",
            });
            var bankNum = record.getText({
              fieldId: "custpage_bank_number_fld",
            });
            var bank = record.getValue({
              fieldId: "custpage_bank_fld",
            });
            var chequeStatus = record.getValue({
              fieldId: "custpage_cheq_status_fld",
            });
            var deposit = record.getValue({
              fieldId: "custpage_deposit_date_fld",
            });
            var receiptDateFrom = record.getValue({
              fieldId: "custpage_receipt_date_from_fld",
            });
            var receiptDateTo = record.getValue({
              fieldId: "custpage_receipt_date_to_fld",
            });
            var actionDateFrom = record.getValue({
              fieldId: "custpage_action_date_from_fld",
            });
            var actionDateTo = record.getValue({
              fieldId: "custpage_action_date_to_fld",
            });
            var chequeNo = record.getValue({
              fieldId: "custpage_cheque_no_fld",
            });
            var owner = record.getValue({
              fieldId: "custpage_created_by_fld",
            });
            var page = record.getValue({
              fieldId: "custpage_page_fld",
            });

            var amountFrom = record.getValue({
              fieldId: "custpage_cheq_amt_from_fld",
            });
            var amountTo = record.getValue({
              fieldId: "custpage_cheq_amt_to_fld",
            });
            var transferTo = record.getValue({
              fieldId: "custpage_transfer_fld",
            });

            var reason = record.getValue({
              fieldId: "custpage_reason_fld",
            });

            // if (page != null && page != '') {
            //     page = page.split('/')
            //     page = parseInt(page[0]);
            // }

            var countSublist = record.getLineCount({
              sublistId: "custpage_task_sublist",
            });

            var errorChecked = false;
            var errorCheqNums = false;
            var cheqNums = [];

            var errorDate = false;
            var cheqDateNums = [];

            var errorMemo = false;
            var cheqMemoNums = [];
            for (var i = 0; i < countSublist; i++) {
              var checkTask = record.getSublistValue({
                sublistId: "custpage_task_sublist",
                fieldId: "custpage_select_sub",
                line: i,
              });
              if (checkTask == true) {
                errorChecked = true;
                var cheqId = record.getSublistValue({
                  sublistId: "custpage_task_sublist",
                  fieldId: "custpage_taskid_sub",
                  line: i,
                });
                var cheqStatus = record.getSublistValue({
                  sublistId: "custpage_task_sublist",
                  fieldId: "custpage_cheq_status_sub",
                  line: i,
                });
                var memo = record.getSublistValue({
                  sublistId: "custpage_task_sublist",
                  fieldId: "custpage_memo_sub",
                  line: i,
                });
                var date = record.getSublistValue({
                  sublistId: "custpage_task_sublist",
                  fieldId: "custpage_onhold_date_sub",
                  line: i,
                });
                if (
                  cheqStatus == "Acknowledged" ||
                  cheqStatus == "Pending" ||
                  cheqStatus == "Warehoused" ||
                  cheqStatus == "Sent For Retrieval"
                ) {
                  if (date != '' && date != null) {
                    if (memo != '' && memo != null) {
                      var chequeRecord = recor.load({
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
                        value: date,
                      });
                      chequeRecord.setValue({
                        fieldId: "custbody55",
                        value: memo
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

                      errorMemo = true;
                      var chequeNum = record.getSublistValue({
                        sublistId: "custpage_task_sublist",
                        fieldId: "custpage_cheq_no_sub",
                        line: i,
                      });
                      cheqMemoNums.push(chequeNum);
                    }
                  } else {

                    errorDate = true;
                    var chequeNum = record.getSublistValue({
                      sublistId: "custpage_task_sublist",
                      fieldId: "custpage_cheq_no_sub",
                      line: i,
                    });
                    cheqDateNums.push(chequeNum);
                  }

                } else {
                  errorCheqNums = true;
                  var chequeNum = record.getSublistValue({
                    sublistId: "custpage_task_sublist",
                    fieldId: "custpage_cheq_no_sub",
                    line: i,
                  });
                  cheqNums.push(chequeNum);
                }
              }
            }
            if (errorCheqNums == true) {
              Ext.Msg.alert(
                "Warning",
                "You cannot preform on hold action on cheque number(s)</br>" +
                cheqDateNums
              );
            } else if (errorDate == true) {
              Ext.Msg.alert(
                "Warning",
                "Please add Relsease Date for these cheque number(s)</br>" +
                cheqMemoNums
              );
            } else if (errorMemo == true) {
              Ext.Msg.alert(
                "Warning",
                "Please add comment for these  cheque number(s)</br>" +
                cheqNums
              );
            } else {
              function showProgressBar() {
                for (var i = 1; i < 11; i++) {
                  setTimeout(progressBar(i), i * 250);
                }
              }
              function progressBar(v) {
                return function () {
                  if (v == 10) {
                    Ext.MessageBox.hide();
                    window.location = url.resolveScript({
                      scriptId: getParameterFromURL("script"),
                      deploymentId: getParameterFromURL("deploy"),
                      params: {
                        error: errorChecked,
                        page: "",
                        customer: customer,
                        loc: location,
                        unit: unit,
                        building: property,
                        cheqdatefrom: chequeDateFrom,
                        cheqdateto: chequeDateTo,
                        bank: bank,
                        chequestatus: chequeStatus.toString(),
                        depositdate: deposit,
                        receiptdatefrom: receiptDateFrom,
                        receiptdateto: receiptDateTo,
                        chequeno: chequeNo,
                        searched: "searched",
                        chequeamtfrom: amountFrom,
                        chequeamtto: amountTo,
                        actiondatefrom: actionDateFrom,
                        actiondateto: actionDateTo,
                      },
                    });
                    result();
                  } else {
                    var i = v / 9;
                    Ext.MessageBox.updateProgress(
                      i,
                      Math.round(100 * i) + "% completed"
                    );
                  }
                };
              }
              Ext.MessageBox.show({
                title: "Please wait",
                msg: "Updating...",
                progressText: "Initializing...",
                width: 400,
                progress: true,
                closable: false,
              });
              showProgressBar();
            }
          } catch (error) {
            log.debug("error", JSON.stringify(error));
          }
        });
      }

      var legalButton = document.getElementById("custpage_legal_button");
      if (legalButton != "" && legalButton != null) {
        legalButton.addEventListener("click", function () {
          try {
            var customer = record.getValue({
              fieldId: "custpage_customer_fld",
            });
            var location = record.getValue({
              fieldId: "custpage_location_fld",
            });
            var unit = record.getValue({
              fieldId: "custpage_unit_fld",
            });
            var property = record.getValue({
              fieldId: "custpage_property_fld",
            });
            var chequeDateFrom = record.getValue({
              fieldId: "custpage_cheq_date_from_fld",
            });
            var chequeDateTo = record.getValue({
              fieldId: "custpage_cheq_date_to_fld",
            });
            var bankNum = record.getText({
              fieldId: "custpage_bank_number_fld",
            });
            var bank = record.getValue({
              fieldId: "custpage_bank_fld",
            });
            var chequeStatus = record.getValue({
              fieldId: "custpage_cheq_status_fld",
            });
            var deposit = record.getValue({
              fieldId: "custpage_deposit_date_fld",
            });
            var receiptDateFrom = record.getValue({
              fieldId: "custpage_receipt_date_from_fld",
            });
            var receiptDateTo = record.getValue({
              fieldId: "custpage_receipt_date_to_fld",
            });
            var actionDateFrom = record.getValue({
              fieldId: "custpage_action_date_from_fld",
            });
            var actionDateTo = record.getValue({
              fieldId: "custpage_action_date_to_fld",
            });
            var chequeNo = record.getValue({
              fieldId: "custpage_cheque_no_fld",
            });
            var owner = record.getValue({
              fieldId: "custpage_created_by_fld",
            });
            var page = record.getValue({
              fieldId: "custpage_page_fld",
            });

            var amountFrom = record.getValue({
              fieldId: "custpage_cheq_amt_from_fld",
            });
            var amountTo = record.getValue({
              fieldId: "custpage_cheq_amt_to_fld",
            });
            var transferTo = record.getValue({
              fieldId: "custpage_transfer_fld",
            });

            var reason = record.getValue({
              fieldId: "custpage_reason_fld",
            });

            // if (page != null && page != '') {
            //     page = page.split('/')
            //     page = parseInt(page[0]);
            // }

            var countSublist = record.getLineCount({
              sublistId: "custpage_task_sublist",
            });
            var errorChecked = false;
            var errorCheqNums = false;
            var cheqNums = [];
            var cheqTransferError = [];
            for (var i = 0; i < countSublist; i++) {
              var checkTask = record.getSublistValue({
                sublistId: "custpage_task_sublist",
                fieldId: "custpage_select_sub",
                line: i,
              });
              if (checkTask == true) {
                errorChecked = true;
                var cheqId = record.getSublistValue({
                  sublistId: "custpage_task_sublist",
                  fieldId: "custpage_taskid_sub",
                  line: i,
                });
                var transferToSub = record.getSublistValue({
                  sublistId: "custpage_task_sublist",
                  fieldId: "custpage_transferto_sub",
                  line: i,
                });
                var cheqStatus = record.getSublistValue({
                  sublistId: "custpage_task_sublist",
                  fieldId: "custpage_cheq_status_sub",
                  line: i,
                });
                if (transferToSub == "" || transferToSub == null) {
                  if (transferTo == "" || transferTo == null) {
                    var chequeNum = record.getSublistValue({
                      sublistId: "custpage_task_sublist",
                      fieldId: "custpage_cheq_no_sub",
                      line: i,
                    });
                    cheqTransferError.push(chequeNum);
                  }
                  else {
                    if (cheqStatus == "Bounced" || cheqStatus == "Bounced by PDC") {
                      var chequeRecord = recor.load({
                        type: "customerpayment",
                        id: cheqId,
                        isDynamic: true,
                      });
                      chequeRecord.setValue({
                        fieldId: "custbody36",
                        value: 13,
                      });
                      chequeRecord.setValue({
                        fieldId: "custbody40",
                        value: transferToSub,
                      });

                      chequeRecord.save({
                        enableSourcing: true,
                        ignoreMandatoryFields: true,
                      });
                    } else {
                      errorCheqNums = true;
                      var chequeNum = record.getSublistValue({
                        sublistId: "custpage_task_sublist",
                        fieldId: "custpage_cheq_no_sub",
                        line: i,
                      });
                      cheqNums.push(chequeNum);
                    }
                  }
                } else {
                  if (cheqStatus == "Bounced" || cheqStatus == "Bounced by PDC") {
                    var chequeRecord = recor.load({
                      type: "customerpayment",
                      id: cheqId,
                      isDynamic: true,
                    });
                    chequeRecord.setValue({
                      fieldId: "custbody36",
                      value: 13,
                    });
                    chequeRecord.setValue({
                      fieldId: "custbody40",
                      value: transferToSub,
                    });
                    chequeRecord.save({
                      enableSourcing: true,
                      ignoreMandatoryFields: true,
                    });
                  } else {
                    errorCheqNums = true;
                    var chequeNum = record.getSublistValue({
                      sublistId: "custpage_task_sublist",
                      fieldId: "custpage_cheq_no_sub",
                      line: i,
                    });
                    cheqNums.push(chequeNum);
                  }
                }
              }
            }

            if (errorCheqNums == true) {
              Ext.Msg.alert(
                "Warning",
                "You cannot preform legal action on cheque number(s)</br>" +
                cheqNums
              );

            } else if (cheqTransferError.length > 0) {
              Ext.Msg.alert(
                "Warning",
                "Please insert transfer to for cheque number(s):</br>" +
                cheqTransferError
              );
            } else {
              function showProgressBar() {
                for (var i = 1; i < 11; i++) {
                  setTimeout(progressBar(i), i * 250);
                }
              }
              function progressBar(v) {
                return function () {
                  if (v == 10) {
                    Ext.MessageBox.hide();
                    window.location = url.resolveScript({
                      scriptId: getParameterFromURL("script"),
                      deploymentId: getParameterFromURL("deploy"),
                      params: {
                        error: errorChecked,
                        page: "",
                        customer: customer,
                        loc: location,
                        unit: unit,
                        building: property,
                        cheqdatefrom: chequeDateFrom,
                        cheqdateto: chequeDateTo,
                        bank: bank,
                        chequestatus: chequeStatus.toString(),
                        depositdate: deposit,
                        receiptdatefrom: receiptDateFrom,
                        receiptdateto: receiptDateTo,
                        chequeno: chequeNo,
                        searched: "searched",
                        chequeamtfrom: amountFrom,
                        chequeamtto: amountTo,
                        actiondatefrom: actionDateFrom,
                        actiondateto: actionDateTo,
                      },
                    });
                    result();
                  } else {
                    var i = v / 9;
                    Ext.MessageBox.updateProgress(
                      i,
                      Math.round(100 * i) + "% completed"
                    );
                  }
                };
              }
              Ext.MessageBox.show({
                title: "Please wait",
                msg: "Updating...",
                progressText: "Initializing...",
                width: 400,
                progress: true,
                closable: false,
              });
              showProgressBar();
            }
          } catch (error) {
            log.debug("error", JSON.stringify(error));
          }
        });
      }

      var handOverButton = document.getElementById("custpage_handover_button");
      if (handOverButton != "" && handOverButton != null) {
        handOverButton.addEventListener("click", function () {
          try {

            var customer = record.getValue({
              fieldId: "custpage_customer_fld",
            });
            var location = record.getValue({
              fieldId: "custpage_location_fld",
            });
            var unit = record.getValue({
              fieldId: "custpage_unit_fld",
            });
            var property = record.getValue({
              fieldId: "custpage_property_fld",
            });
            var chequeDateFrom = record.getValue({
              fieldId: "custpage_cheq_date_from_fld",
            });
            var chequeDateTo = record.getValue({
              fieldId: "custpage_cheq_date_to_fld",
            });
            var bankNum = record.getText({
              fieldId: "custpage_bank_number_fld",
            });
            var bank = record.getValue({
              fieldId: "custpage_bank_fld",
            });
            var chequeStatus = record.getValue({
              fieldId: "custpage_cheq_status_fld",
            });
            var deposit = record.getValue({
              fieldId: "custpage_deposit_date_fld",
            });
            var receiptDateFrom = record.getValue({
              fieldId: "custpage_receipt_date_from_fld",
            });
            var receiptDateTo = record.getValue({
              fieldId: "custpage_receipt_date_to_fld",
            });
            var actionDateFrom = record.getValue({
              fieldId: "custpage_action_date_from_fld",
            });
            var actionDateTo = record.getValue({
              fieldId: "custpage_action_date_to_fld",
            });
            var chequeNo = record.getValue({
              fieldId: "custpage_cheque_no_fld",
            });
            var owner = record.getValue({
              fieldId: "custpage_created_by_fld",
            });
            var page = record.getValue({
              fieldId: "custpage_page_fld",
            });

            var amountFrom = record.getValue({
              fieldId: "custpage_cheq_amt_from_fld",
            });
            var amountTo = record.getValue({
              fieldId: "custpage_cheq_amt_to_fld",
            });
            var transferTo = record.getValue({
              fieldId: "custpage_transfer_fld",
            });

            var reason = record.getValue({
              fieldId: "custpage_reason_fld",
            });

            // if (page != null && page != '') {
            //     page = page.split('/')
            //     page = parseInt(page[0]);
            // }

            var countSublist = record.getLineCount({
              sublistId: "custpage_task_sublist",
            });
            var errorChecked = false;
            var errorCheqNums = false;
            var cheqNums = [];
            var cheqTransferError = [];
            var cheqHandOverNums = [];

            debugger
            for (var i = 0; i < countSublist; i++) {
              var checkTask = record.getSublistValue({
                sublistId: "custpage_task_sublist",
                fieldId: "custpage_select_sub",
                line: i,
              });
              if (checkTask == true) {
                errorChecked = true;
                var cheqId = record.getSublistValue({
                  sublistId: "custpage_task_sublist",
                  fieldId: "custpage_taskid_sub",
                  line: i,
                });
                var cheqStatus = record.getSublistValue({
                  sublistId: "custpage_task_sublist",
                  fieldId: "custpage_cheq_status_sub",
                  line: i,
                });
                var transferToSub = record.getSublistValue({
                  sublistId: "custpage_task_sublist",
                  fieldId: "custpage_transferto_sub",
                  line: i,
                });
                var handOverDate = record.getSublistValue({
                  sublistId: "custpage_task_sublist",
                  fieldId: "custpage_handover_date_sub",
                  line: i,
                });
                if (handOverDate == "" || handOverDate == null) {
                  var chequeNum = record.getSublistValue({
                    sublistId: "custpage_task_sublist",
                    fieldId: "custpage_cheq_no_sub",
                    line: i,
                  });
                  cheqHandOverNums.push(chequeNum);
                } else {
                  if (transferToSub == "" || transferToSub == null) {
                    if (transferTo == "" || transferTo == null) {
                      var chequeNum = record.getSublistValue({
                        sublistId: "custpage_task_sublist",
                        fieldId: "custpage_cheq_no_sub",
                        line: i,
                      });
                      cheqTransferError.push(chequeNum);
                    }
                    else {
                      if (
                        cheqStatus == "Bounced by PDC" ||
                        cheqStatus == "Reversed By Cashier" ||
                        cheqStatus == "Reversed By Finance" ||
                        cheqStatus == "Acknowledge" ||
                        cheqStatus == "Pending" ||
                        cheqStatus == "On Hold" ||
                        cheqStatus == "Bounced" ||
                        cheqStatus == "Sent For Retrieval" ||
                        cheqStatus == "With Legal"
                      ) {
                        var chequeRecord = recor.load({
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
                            value: handOverDate,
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
                        var chequeNum = record.getSublistValue({
                          sublistId: "custpage_task_sublist",
                          fieldId: "custpage_cheq_no_sub",
                          line: i,
                        });
                        cheqNums.push(chequeNum);
                      }
                    }
                  } else {
                    if (
                      cheqStatus == "Bounced by PDC" ||
                      cheqStatus == "Bounced" ||
                      cheqStatus == "Sent For Retrieval" ||
                      cheqStatus == "With Legal"
                    ) {
                      var chequeRecord = recor.load({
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
                          value: handOverDate,
                          type: format.Type.DATE
                        }),
                      });
                      chequeRecord.setValue({
                        fieldId: "custbody40",
                        value: transferToSub,
                      });
                      chequeRecord.save({
                        enableSourcing: true,
                        ignoreMandatoryFields: true,
                      });
                    } else {
                      errorCheqNums = true;
                      var chequeNum = record.getSublistValue({
                        sublistId: "custpage_task_sublist",
                        fieldId: "custpage_cheq_no_sub",
                        line: i,
                      });
                      cheqNums.push(chequeNum);
                    }
                  }
                }

              }
            }

            if (errorCheqNums == true) {
              Ext.Msg.alert(
                "Warning",
                "You cannot preform hand over action on cheque number(s)</br>" +
                cheqNums
              );
            } else if (cheqTransferError.length > 0) {
              Ext.Msg.alert(
                "Warning",
                "Please insert transfer to for cheque number(s):</br>" +
                cheqTransferError
              );
            } else if (cheqHandOverNums.length > 0) {
              Ext.Msg.alert(
                "Warning",
                "Please add handover date for cheque number(s):</br>" +
                cheqHandOverNums
              );
            } else {
              function showProgressBar() {
                for (var i = 1; i < 11; i++) {
                  setTimeout(progressBar(i), i * 250);
                }
              }
              function progressBar(v) {
                return function () {
                  if (v == 10) {
                    Ext.MessageBox.hide();
                    window.location = url.resolveScript({
                      scriptId: getParameterFromURL("script"),
                      deploymentId: getParameterFromURL("deploy"),
                      params: {
                        error: errorChecked,
                        page: "",
                        customer: customer,
                        loc: location,
                        unit: unit,
                        building: property,
                        cheqdatefrom: chequeDateFrom,
                        cheqdateto: chequeDateTo,
                        bank: bank,
                        chequestatus: chequeStatus.toString(),
                        depositdate: deposit,
                        receiptdatefrom: receiptDateFrom,
                        receiptdateto: receiptDateTo,
                        chequeno: chequeNo,
                        searched: "searched",
                        chequeamtfrom: amountFrom,
                        chequeamtto: amountTo,
                        actiondatefrom: actionDateFrom,
                        actiondateto: actionDateTo,
                      },
                    });
                    result();
                  } else {
                    var i = v / 9;
                    Ext.MessageBox.updateProgress(
                      i,
                      Math.round(100 * i) + "% completed"
                    );
                  }
                };
              }
              Ext.MessageBox.show({
                title: "Please wait",
                msg: "Updating...",
                progressText: "Initializing...",
                width: 400,
                progress: true,
                closable: false,
              });
              showProgressBar();
            }
          } catch (error) {
            log.debug("error", JSON.stringify(error));
          }
        });
      }

      var retrieveButton = document.getElementById("custpage_retrieve_button");
      if (retrieveButton != "" && retrieveButton != null) {
        retrieveButton.addEventListener("click", function () {
          try {
            var customer = record.getValue({
              fieldId: "custpage_customer_fld",
            });
            var location = record.getValue({
              fieldId: "custpage_location_fld",
            });
            var unit = record.getValue({
              fieldId: "custpage_unit_fld",
            });
            var property = record.getValue({
              fieldId: "custpage_property_fld",
            });
            var chequeDateFrom = record.getValue({
              fieldId: "custpage_cheq_date_from_fld",
            });
            var chequeDateTo = record.getValue({
              fieldId: "custpage_cheq_date_to_fld",
            });
            var bankNum = record.getText({
              fieldId: "custpage_bank_number_fld",
            });
            var bank = record.getValue({
              fieldId: "custpage_bank_fld",
            });
            var chequeStatus = record.getValue({
              fieldId: "custpage_cheq_status_fld",
            });
            var deposit = record.getValue({
              fieldId: "custpage_deposit_date_fld",
            });
            var receiptDateFrom = record.getValue({
              fieldId: "custpage_receipt_date_from_fld",
            });
            var receiptDateTo = record.getValue({
              fieldId: "custpage_receipt_date_to_fld",
            });
            var actionDateFrom = record.getValue({
              fieldId: "custpage_action_date_from_fld",
            });
            var actionDateTo = record.getValue({
              fieldId: "custpage_action_date_to_fld",
            });
            var chequeNo = record.getValue({
              fieldId: "custpage_cheque_no_fld",
            });
            var owner = record.getValue({
              fieldId: "custpage_created_by_fld",
            });
            var page = record.getValue({
              fieldId: "custpage_page_fld",
            });

            var amountFrom = record.getValue({
              fieldId: "custpage_cheq_amt_from_fld",
            });
            var amountTo = record.getValue({
              fieldId: "custpage_cheq_amt_to_fld",
            });
            var transferTo = record.getValue({
              fieldId: "custpage_transfer_fld",
            });

            var reason = record.getValue({
              fieldId: "custpage_reason_fld",
            });

            // if (page != null && page != '') {
            //     page = page.split('/')
            //     page = parseInt(page[0]);
            // }

            var countSublist = record.getLineCount({
              sublistId: "custpage_task_sublist",
            });
            var errorChecked = false;
            var errorCheqNums = false;
            var cheqNums = [];
            var errorCheqDateNums = false;
            var cheqDateNums = [];
            debugger
            for (var i = 0; i < countSublist; i++) {
              var checkTask = record.getSublistValue({
                sublistId: "custpage_task_sublist",
                fieldId: "custpage_select_sub",
                line: i,
              });
              if (checkTask == true) {
                errorChecked = true;
                var cheqId = record.getSublistValue({
                  sublistId: "custpage_task_sublist",
                  fieldId: "custpage_taskid_sub",
                  line: i,
                });
                var cheqStatus = record.getSublistValue({
                  sublistId: "custpage_task_sublist",
                  fieldId: "custpage_cheq_status_sub",
                  line: i,
                });
                var retrieveDate = record.getSublistValue({
                  sublistId: "custpage_task_sublist",
                  fieldId: "custpage_retrievedate_sub",
                  line: i,
                });

                if (
                  cheqStatus == "On Hold" ||
                  cheqStatus == "Reversed By Cashier" ||
                  cheqStatus == "Warehoused"
                ) {
                  if (retrieveDate != '' && retrieveDate != null) {
                    if (cheqStatus == "On Hold" || cheqStatus == "Reversed By Cashier") {
                      var chequeRecord = recor.load({
                        type: "customerpayment",
                        id: cheqId,
                        isDynamic: true,
                      });
                      var PrevStatus = chequeRecord.getValue({
                        fieldId: "custbody41",
                      });
                      if (PrevStatus == 12) {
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
                        var chequeNum = record.getSublistValue({
                          sublistId: "custpage_task_sublist",
                          fieldId: "custpage_cheq_no_sub",
                          line: i,
                        });
                        cheqNums.push(chequeNum);
                      }
                    } else {
                      var chequeRecord = recor.load({
                        type: "customerpayment",
                        id: cheqId,
                        isDynamic: true,
                      });
                      chequeRecord.setValue({
                        fieldId: "custbody36",
                        value: 11,
                      });
                      if (cheqStatus == "Warehoused") {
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
                      }
                      chequeRecord.save({
                        enableSourcing: true,
                        ignoreMandatoryFields: true,
                      });
                    }
                  } else {
                    errorCheqDateNums = true;
                    var chequeNum = record.getSublistValue({
                      sublistId: "custpage_task_sublist",
                      fieldId: "custpage_cheq_no_sub",
                      line: i,
                    });
                    cheqDateNums.push(chequeNum);
                  }

                } else {
                  errorCheqNums = true;
                  var chequeNum = record.getSublistValue({
                    sublistId: "custpage_task_sublist",
                    fieldId: "custpage_cheq_no_sub",
                    line: i,
                  });
                  cheqNums.push(chequeNum);
                }
              }
            }

            if (errorCheqNums == true) {
              Ext.Msg.alert(
                "Warning",
                "You cannot preform retrieve action on cheque number(s)</br>" +
                cheqNums
              );
            } else if (errorCheqDateNums == true) {
              Ext.Msg.alert(
                "Warning",
                "Please add retrieve date for these cheque number(s)</br>" +
                cheqDateNums
              );
            }
            else {
              function showProgressBar() {
                for (var i = 1; i < 11; i++) {
                  setTimeout(progressBar(i), i * 250);
                }
              }
              function progressBar(v) {
                return function () {
                  if (v == 10) {
                    Ext.MessageBox.hide();
                    window.location = url.resolveScript({
                      scriptId: getParameterFromURL("script"),
                      deploymentId: getParameterFromURL("deploy"),
                      params: {
                        error: errorChecked,
                        page: "",
                        customer: customer,
                        loc: location,
                        unit: unit,
                        building: property,
                        cheqdatefrom: chequeDateFrom,
                        cheqdateto: chequeDateTo,
                        bank: bank,
                        chequestatus: chequeStatus.toString(),
                        depositdate: deposit,
                        receiptdatefrom: receiptDateFrom,
                        receiptdateto: receiptDateTo,
                        chequeno: chequeNo,
                        searched: "searched",
                        chequeamtfrom: amountFrom,
                        chequeamtto: amountTo,
                        actiondatefrom: actionDateFrom,
                        actiondateto: actionDateTo,
                      },
                    });
                    result();
                  } else {
                    var i = v / 9;
                    Ext.MessageBox.updateProgress(
                      i,
                      Math.round(100 * i) + "% completed"
                    );
                  }
                };
              }
              Ext.MessageBox.show({
                title: "Please wait",
                msg: "Updating...",
                progressText: "Initializing...",
                width: 400,
                progress: true,
                closable: false,
              });
              showProgressBar();
            }
          } catch (error) {
            log.debug("error", JSON.stringify(error));
          }
        });
      }

      var warehouseButton = document.getElementById("custpage_warehoused_button");
      if (warehouseButton != "" && warehouseButton != null) {
        warehouseButton.addEventListener("click", function () {
          try {
            var customer = record.getValue({
              fieldId: "custpage_customer_fld",
            });
            var location = record.getValue({
              fieldId: "custpage_location_fld",
            });
            var unit = record.getValue({
              fieldId: "custpage_unit_fld",
            });
            var property = record.getValue({
              fieldId: "custpage_property_fld",
            });
            var chequeDateFrom = record.getValue({
              fieldId: "custpage_cheq_date_from_fld",
            });
            var chequeDateTo = record.getValue({
              fieldId: "custpage_cheq_date_to_fld",
            });
            var bankNum = record.getText({
              fieldId: "custpage_bank_number_fld",
            });
            var bank = record.getValue({
              fieldId: "custpage_bank_fld",
            });
            var chequeStatus = record.getValue({
              fieldId: "custpage_cheq_status_fld",
            });
            var deposit = record.getValue({
              fieldId: "custpage_deposit_date_fld",
            });
            var receiptDateFrom = record.getValue({
              fieldId: "custpage_receipt_date_from_fld",
            });
            var receiptDateTo = record.getValue({
              fieldId: "custpage_receipt_date_to_fld",
            });
            var actionDateFrom = record.getValue({
              fieldId: "custpage_action_date_from_fld",
            });
            var actionDateTo = record.getValue({
              fieldId: "custpage_action_date_to_fld",
            });
            var chequeNo = record.getValue({
              fieldId: "custpage_cheque_no_fld",
            });
            var owner = record.getValue({
              fieldId: "custpage_created_by_fld",
            });
            var page = record.getValue({
              fieldId: "custpage_page_fld",
            });

            var amountFrom = record.getValue({
              fieldId: "custpage_cheq_amt_from_fld",
            });
            var amountTo = record.getValue({
              fieldId: "custpage_cheq_amt_to_fld",
            });
            var transferTo = record.getValue({
              fieldId: "custpage_transfer_fld",
            });

            var reason = record.getValue({
              fieldId: "custpage_reason_fld",
            });

            // if (page != null && page != '') {
            //     page = page.split('/')
            //     page = parseInt(page[0]);
            // }

            var countSublist = record.getLineCount({
              sublistId: "custpage_task_sublist",
            });
            var errorChecked = false;
            var errorCheqNums = false;
            var cheqNums = [];
            var dateCheqNums = []
            var checkDateCheqNums = false;
            for (var i = 0; i < countSublist; i++) {
              var checkTask = record.getSublistValue({
                sublistId: "custpage_task_sublist",
                fieldId: "custpage_select_sub",
                line: i,
              });
              if (checkTask == true) {
                errorChecked = true;
                var cheqId = record.getSublistValue({
                  sublistId: "custpage_task_sublist",
                  fieldId: "custpage_taskid_sub",
                  line: i,
                });
                var warehousedDate = record.getSublistValue({
                  sublistId: "custpage_task_sublist",
                  fieldId: "custpage_warehousedate_sub",
                  line: i,
                });
                var cheqStatus = record.getSublistValue({
                  sublistId: "custpage_task_sublist",
                  fieldId: "custpage_cheq_status_sub",
                  line: i,
                });

                if (
                  cheqStatus == "Acknowledged" ||
                  cheqStatus == "Sent For Retrieval" ||
                  cheqStatus == "On Hold"
                ) {
                  if (warehousedDate != null && warehousedDate != '') {
                    var chequeRecord = recor.load({
                      type: "customerpayment",
                      id: cheqId,
                      isDynamic: true,
                    });

                    if (cheqStatus == "On Hold") {
                      var PrevStatus = chequeRecord.getValue({
                        fieldId: "custbody41",
                      });
                      if (PrevStatus == 1) {
                        chequeRecord.setValue({
                          fieldId: "custbody36",
                          value: 12,
                        });
                        chequeRecord.setValue({
                          fieldId: "custbody38",
                          value: warehousedDate,
                        });
                        chequeRecord.save({
                          enableSourcing: true,
                          ignoreMandatoryFields: true,
                        });
                      } else {
                        errorCheqNums = true;
                        var chequeNum = record.getSublistValue({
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
                        value: warehousedDate,
                      });

                      if (cheqStatus == "Acknowledged") {
                        chequeRecord.setValue({
                          fieldId: "custbody41",
                          value: 1,
                        });
                      }
                      chequeRecord.save({
                        enableSourcing: true,
                        ignoreMandatoryFields: true,
                      });
                    }

                  }
                  else {
                    checkDateCheqNums = true;
                    var chequeNum = record.getSublistValue({
                      sublistId: "custpage_task_sublist",
                      fieldId: "custpage_cheq_no_sub",
                      line: i,
                    });
                    dateCheqNums.push(chequeNum);
                  }
                } else {
                  errorCheqNums = true;
                  var chequeNum = record.getSublistValue({
                    sublistId: "custpage_task_sublist",
                    fieldId: "custpage_cheq_no_sub",
                    line: i,
                  });
                  cheqNums.push(chequeNum);
                }
              }
            }

            if (errorCheqNums == true) {
              Ext.Msg.alert(
                "Warning",
                "You cannot preform warehouse action on cheque number(s)</br>" +
                cheqNums
              );
            } else {
              if (checkDateCheqNums == true) {
                Ext.Msg.alert(
                  "Warning",
                  "Please add warehouse date to these cheque number(s)</br>" +
                  dateCheqNums
                );
              } else {
                function showProgressBar() {
                  for (var i = 1; i < 11; i++) {
                    setTimeout(progressBar(i), i * 250);
                  }
                }
                function progressBar(v) {
                  return function () {
                    if (v == 10) {
                      Ext.MessageBox.hide();
                      window.location = url.resolveScript({
                        scriptId: getParameterFromURL("script"),
                        deploymentId: getParameterFromURL("deploy"),
                        params: {
                          error: errorChecked,
                          page: "",
                          customer: customer,
                          loc: location,
                          unit: unit,
                          building: property,
                          cheqdatefrom: chequeDateFrom,
                          cheqdateto: chequeDateTo,
                          bank: bank,
                          chequestatus: chequeStatus.toString(),
                          depositdate: deposit,
                          receiptdatefrom: receiptDateFrom,
                          receiptdateto: receiptDateTo,
                          chequeno: chequeNo,
                          searched: "searched",
                          chequeamtfrom: amountFrom,
                          chequeamtto: amountTo,
                          actiondatefrom: actionDateFrom,
                          actiondateto: actionDateTo,
                        },
                      });
                      result();
                    } else {
                      var i = v / 9;
                      Ext.MessageBox.updateProgress(
                        i,
                        Math.round(100 * i) + "% completed"
                      );
                    }
                  };
                }
                Ext.MessageBox.show({
                  title: "Please wait",
                  msg: "Updating...",
                  progressText: "Initializing...",
                  width: 400,
                  progress: true,
                  closable: false,
                });
                showProgressBar();
              }
            }
          } catch (error) {
            log.debug("error", JSON.stringify(error));
          }
        });
      }

      var remittedDeyaarButton = document.getElementById("custpage_remitted_deyaar_button");
      if (remittedDeyaarButton != "" && remittedDeyaarButton != null) {
        remittedDeyaarButton.addEventListener("click", function () {
          try {
            var customer = record.getValue({
              fieldId: "custpage_customer_fld",
            });
            var location = record.getValue({
              fieldId: "custpage_location_fld",
            });
            var unit = record.getValue({
              fieldId: "custpage_unit_fld",
            });
            var property = record.getValue({
              fieldId: "custpage_property_fld",
            });
            var chequeDateFrom = record.getValue({
              fieldId: "custpage_cheq_date_from_fld",
            });
            var chequeDateTo = record.getValue({
              fieldId: "custpage_cheq_date_to_fld",
            });
            var bankNum = record.getText({
              fieldId: "custpage_bank_number_fld",
            });
            var bank = record.getValue({
              fieldId: "custpage_bank_fld",
            });
            var chequeStatus = record.getValue({
              fieldId: "custpage_cheq_status_fld",
            });
            var deposit = record.getValue({
              fieldId: "custpage_deposit_date_fld",
            });
            var receiptDateFrom = record.getValue({
              fieldId: "custpage_receipt_date_from_fld",
            });
            var receiptDateTo = record.getValue({
              fieldId: "custpage_receipt_date_to_fld",
            });
            var actionDateFrom = record.getValue({
              fieldId: "custpage_action_date_from_fld",
            });
            var actionDateTo = record.getValue({
              fieldId: "custpage_action_date_to_fld",
            });
            var chequeNo = record.getValue({
              fieldId: "custpage_cheque_no_fld",
            });
            var owner = record.getValue({
              fieldId: "custpage_created_by_fld",
            });
            var page = record.getValue({
              fieldId: "custpage_page_fld",
            });

            var amountFrom = record.getValue({
              fieldId: "custpage_cheq_amt_from_fld",
            });
            var amountTo = record.getValue({
              fieldId: "custpage_cheq_amt_to_fld",
            });
            var transferTo = record.getValue({
              fieldId: "custpage_transfer_fld",
            });

            var reason = record.getValue({
              fieldId: "custpage_reason_fld",
            });

            // if (page != null && page != '') {
            //     page = page.split('/')
            //     page = parseInt(page[0]);
            // }

            var countSublist = record.getLineCount({
              sublistId: "custpage_task_sublist",
            });
            var errorChecked = false;
            var errorCheqNums = false;
            var cheqNums = [];
            var errorCheqDateNums = false;
            var cheqDateNums = [];
            for (var i = 0; i < countSublist; i++) {
              var checkTask = record.getSublistValue({
                sublistId: "custpage_task_sublist",
                fieldId: "custpage_select_sub",
                line: i,
              });
              if (checkTask == true) {
                errorChecked = true;
                var cheqId = record.getSublistValue({
                  sublistId: "custpage_task_sublist",
                  fieldId: "custpage_taskid_sub",
                  line: i,
                });
                var cheqStatus = record.getSublistValue({
                  sublistId: "custpage_task_sublist",
                  fieldId: "custpage_cheq_status_sub",
                  line: i,
                });

                var bankAcc = record.getSublistValue({
                  sublistId: "custpage_task_sublist",
                  fieldId: "custpage_bank_acc_sub",
                  line: i,
                });

                var depositDate = record.getSublistValue({
                  sublistId: "custpage_task_sublist",
                  fieldId: "custpage_deposit_date_sub",
                  line: i,
                });

                if (
                  cheqStatus == "Acknowledged" ||
                  cheqStatus == "Sent For Retrieval" ||
                  cheqStatus == "On Hold"
                ) {
                  if (depositDate != '' && depositDate != null) {

                    var chequeRecord = recor.load({
                      type: "customerpayment",
                      id: cheqId,
                      isDynamic: true,
                    });
                    chequeRecord.setValue({
                      fieldId: "custbody36",
                      value: 7,
                    });
                    if (cheqStatus == "Acknowledged") {
                      chequeRecord.setValue({
                        fieldId: "custbody41",
                        value: 1,
                      });
                    }
                    chequeRecord.setValue({
                      fieldId: "custbody37",
                      value: depositDate,
                    });

                    chequeRecord.save({
                      enableSourcing: true,
                      ignoreMandatoryFields: true,
                    });
                  } else {
                    errorCheqDateNums = true;
                    var chequeNum = record.getSublistValue({
                      sublistId: "custpage_task_sublist",
                      fieldId: "custpage_cheq_no_sub",
                      line: i,
                    });
                    cheqDateNums.push(chequeNum);
                  }

                } else {
                  errorCheqNums = true;
                  var chequeNum = record.getSublistValue({
                    sublistId: "custpage_task_sublist",
                    fieldId: "custpage_cheq_no_sub",
                    line: i,
                  });
                  cheqNums.push(chequeNum);
                }
              }
            }
            if (errorCheqDateNums == true) {
              Ext.Msg.alert(
                "Warning",
                "Please add deposit date to the following cheques</br>" +
                cheqDateNums
              );
            }
            else if (errorCheqNums == true) {
              Ext.Msg.alert(
                "Warning",
                "You cannot preform Remitted by Deyaar action on cheque number(s)</br>" +
                cheqNums
              );
            }
            else {
              function showProgressBar() {
                for (var i = 1; i < 11; i++) {
                  setTimeout(progressBar(i), i * 250);
                }
              }
              function progressBar(v) {
                return function () {
                  if (v == 10) {
                    Ext.MessageBox.hide();
                    window.location = url.resolveScript({
                      scriptId: getParameterFromURL("script"),
                      deploymentId: getParameterFromURL("deploy"),
                      params: {
                        error: errorChecked,
                        page: "",
                        customer: customer,
                        loc: location,
                        unit: unit,
                        building: property,
                        cheqdatefrom: chequeDateFrom,
                        cheqdateto: chequeDateTo,
                        bank: bank,
                        chequestatus: chequeStatus.toString(),
                        depositdate: deposit,
                        receiptdatefrom: receiptDateFrom,
                        receiptdateto: receiptDateTo,
                        chequeno: chequeNo,
                        searched: "searched",
                        chequeamtfrom: amountFrom,
                        chequeamtto: amountTo,
                        actiondatefrom: actionDateFrom,
                        actiondateto: actionDateTo,
                      },
                    });
                    result();
                  } else {
                    var i = v / 9;
                    Ext.MessageBox.updateProgress(
                      i,
                      Math.round(100 * i) + "% completed"
                    );
                  }
                };
              }
              Ext.MessageBox.show({
                title: "Please wait",
                msg: "Updating...",
                progressText: "Initializing...",
                width: 400,
                progress: true,
                closable: false,
              });
              showProgressBar();
            }


          } catch (error) {
            // alert(error);
          }
        });
      }

      var remittedBankButton = document.getElementById("custpage_remitted_bank_button");
      if (remittedBankButton != "" && remittedBankButton != null) {
        remittedBankButton.addEventListener("click", function () {
          try {
            var customer = record.getValue({
              fieldId: "custpage_customer_fld",
            });
            var location = record.getValue({
              fieldId: "custpage_location_fld",
            });
            var unit = record.getValue({
              fieldId: "custpage_unit_fld",
            });
            var property = record.getValue({
              fieldId: "custpage_property_fld",
            });
            var chequeDateFrom = record.getValue({
              fieldId: "custpage_cheq_date_from_fld",
            });
            var chequeDateTo = record.getValue({
              fieldId: "custpage_cheq_date_to_fld",
            });
            var bankNum = record.getText({
              fieldId: "custpage_bank_number_fld",
            });
            var bank = record.getValue({
              fieldId: "custpage_bank_fld",
            });
            var chequeStatus = record.getValue({
              fieldId: "custpage_cheq_status_fld",
            });
            var deposit = record.getValue({
              fieldId: "custpage_deposit_date_fld",
            });
            var receiptDateFrom = record.getValue({
              fieldId: "custpage_receipt_date_from_fld",
            });
            var receiptDateTo = record.getValue({
              fieldId: "custpage_receipt_date_to_fld",
            });
            var actionDateFrom = record.getValue({
              fieldId: "custpage_action_date_from_fld",
            });
            var actionDateTo = record.getValue({
              fieldId: "custpage_action_date_to_fld",
            });
            var chequeNo = record.getValue({
              fieldId: "custpage_cheque_no_fld",
            });
            var owner = record.getValue({
              fieldId: "custpage_created_by_fld",
            });
            var page = record.getValue({
              fieldId: "custpage_page_fld",
            });

            var amountFrom = record.getValue({
              fieldId: "custpage_cheq_amt_from_fld",
            });
            var amountTo = record.getValue({
              fieldId: "custpage_cheq_amt_to_fld",
            });
            var transferTo = record.getValue({
              fieldId: "custpage_transfer_fld",
            });

            var reason = record.getValue({
              fieldId: "custpage_reason_fld",
            });

            // if (page != null && page != '') {
            //     page = page.split('/')
            //     page = parseInt(page[0]);
            // }
            var countSublist = record.getLineCount({
              sublistId: "custpage_task_sublist",
            });
            var errorChecked = false;
            var errorCheqNums = false;
            var cheqNums = [];
            var errorCheqDateNums = false;
            var cheqDateNums = [];
            for (var i = 0; i < countSublist; i++) {
              var checkTask = record.getSublistValue({
                sublistId: "custpage_task_sublist",
                fieldId: "custpage_select_sub",
                line: i,
              });
              if (checkTask == true) {
                errorChecked = true;
                var cheqId = record.getSublistValue({
                  sublistId: "custpage_task_sublist",
                  fieldId: "custpage_taskid_sub",
                  line: i,
                });
                var cheqStatus = record.getSublistValue({
                  sublistId: "custpage_task_sublist",
                  fieldId: "custpage_cheq_status_sub",
                  line: i,
                });
                var depositDate = record.getSublistValue({
                  sublistId: "custpage_task_sublist",
                  fieldId: "custpage_deposit_date_sub",
                  line: i,
                });
                if (depositDate != '' && depositDate != null) {
                  if (cheqStatus == "Warehoused") {
                    var chequeRecord = recor.load({
                      type: "customerpayment",
                      id: cheqId,
                      isDynamic: true,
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
                    // var customerName = chequeRecord.getValue({
                    //     fieldId: "custrecord_az_cms_pdc_customer",
                    // });
                    // var bankAcc = chequeRecord.getValue({
                    //     fieldId: "custrecord_az_cms_pdc_bankaccount",
                    // });
                    // var community = chequeRecord.getValue({
                    //     fieldId: "custrecord_az_cms_pdc_community",
                    // });
                    // var amount = chequeRecord.getValue({
                    //     fieldId: "custrecord_az_cms_pdc_amount",
                    // });
                    // var chequeDate = chequeRecord.getValue({
                    //     fieldId: "custrecord_az_cms_pdc_chequedate",
                    // });
                    // debugger
                    // var customerUnitNo = chequeRecord.getValue({
                    //     fieldId: "custrecord_az_cms_pdc_customerunit",
                    // });
                    //   var customerUnitRec = recor.load({
                    //     type: "customrecord_az_cms_customerunit",
                    //     id: customerUnitNo,
                    //     isDynamic: true,
                    //   });
                    //   var unitId = customerUnitRec.getValue({
                    //     fieldId: "custrecord_az_cms_cu_unit",
                    //   });


                    // var now = new Date();
                    // var paymentMethodId = 2;
                    // var trueText = "T";
                    // var falseValue = false;
                    // var trueValue = true;
                    // var customerPayRec = recor.create({
                    //     type: "customerpayment",
                    //     isDynamic: true,
                    //     defaultValues: {
                    //         entity: customerName,
                    //     },
                    // });

                    // customerPayRec.setValue({
                    //     fieldId: "undepfunds",
                    //     value: trueText,
                    //     ignoreFieldChange: true,
                    // });
                    // customerPayRec.setValue({
                    //     fieldId: "subsidiary",
                    //     value: community,
                    //     ignoreFieldChange: true,
                    // });

                    // //   customerPayRec.setValue({
                    // //     fieldId: "account",
                    // //     value: bankAcc,
                    // //     ignoreFieldChange: true,
                    // //   });
                    // //   customerPayRec.setValue({
                    // //     fieldId: "custbody_az_cms_unit",
                    // //     value: unitId,
                    // //     ignoreFieldChange: true,
                    // //   });
                    // customerPayRec.setValue({
                    //     fieldId: "trandate",
                    //     value: now,
                    //     ignoreFieldChange: true,
                    // });
                    // customerPayRec.setValue({
                    //     fieldId: "custbody_az_cms_maturitydate",
                    //     value: chequeDate,
                    //     ignoreFieldChange: true,
                    // });
                    // customerPayRec.setValue({
                    //     fieldId: "payment",
                    //     value: amount,
                    //     ignoreFieldChange: true,
                    // });
                    // customerPayRec.setValue({
                    //     fieldId: "paymentmethod",
                    //     value: paymentMethodId,
                    //     ignoreFieldChange: true,
                    // });
                    // customerPayRec.setValue({
                    //     fieldId: "autoapply",
                    //     value: trueValue,
                    //     ignoreFieldChange: false,
                    // });
                    // customerPayRec.setValue({
                    //     fieldId: "autoapply",
                    //     value: falseValue,
                    //     ignoreFieldChange: false,
                    // });

                    // customerPayRec.setValue({
                    //     fieldId: "custbody_az_cms_pdcid",
                    //     value: cheqId,
                    //     ignoreFieldChange: true,
                    // });

                    // var customerPayRecId = customerPayRec.save({
                    //     enableSourcing: true,
                    //     ignoreMandatoryFields: true
                    // });
                    // if (customerPayRecId != "" && customerPayRecId != null) {
                    //     chequeRecord.setValue({
                    //         fieldId: "custrecord_az_cms_pdc_paymentref",
                    //         value: customerPayRecId,
                    //         ignoreFieldChange: false,
                    //     });
                    //     chequeRecord.setValue({
                    //         fieldId: "custrecord_az_cms_pdc_depositdate",
                    //         value: now,
                    //         ignoreFieldChange: false,
                    //     });
                    // }
                  } else {
                    errorCheqNums = true;
                    var chequeNum = record.getSublistValue({
                      sublistId: "custpage_task_sublist",
                      fieldId: "custpage_cheq_no_sub",
                      line: i,
                    });
                    cheqNums.push(chequeNum);
                  }
                } else {
                  errorCheqDateNums = true;
                  var chequeNum = record.getSublistValue({
                    sublistId: "custpage_task_sublist",
                    fieldId: "custpage_cheq_no_sub",
                    line: i,
                  });
                  cheqDateNums.push(chequeNum);
                }
              }
            }

            if (errorCheqDateNums == true) {
              Ext.Msg.alert(
                "Warning",
                "Please add deposit date to the following cheques</br>" +
                cheqDateNums
              );
            }
            else if (errorCheqNums == true) {
              Ext.Msg.alert(
                "Warning",
                "You cannot preform Remitted by Deyaar action on cheque number(s)</br>" +
                cheqNums
              );
            } else {
              function showProgressBar() {
                for (var i = 1; i < 11; i++) {
                  setTimeout(progressBar(i), i * 250);
                }
              }
              function progressBar(v) {
                return function () {
                  if (v == 10) {
                    Ext.MessageBox.hide();
                    window.location = url.resolveScript({
                      scriptId: getParameterFromURL("script"),
                      deploymentId: getParameterFromURL("deploy"),
                      params: {
                        error: errorChecked,
                        page: "",
                        customer: customer,
                        loc: location,
                        unit: unit,
                        building: property,
                        cheqdatefrom: chequeDateFrom,
                        cheqdateto: chequeDateTo,
                        bank: bank,
                        chequestatus: chequeStatus.toString(),
                        depositdate: deposit,
                        receiptdatefrom: receiptDateFrom,
                        receiptdateto: receiptDateTo,
                        chequeno: chequeNo,
                        searched: "searched",
                        chequeamtfrom: amountFrom,
                        chequeamtto: amountTo,
                        actiondatefrom: actionDateFrom,
                        actiondateto: actionDateTo,
                      },
                    });
                    result();
                  } else {
                    var i = v / 9;
                    Ext.MessageBox.updateProgress(
                      i,
                      Math.round(100 * i) + "% completed"
                    );
                  }
                };
              }
              Ext.MessageBox.show({
                title: "Please wait",
                msg: "Updating...",
                progressText: "Initializing...",
                width: 400,
                progress: true,
                closable: false,
              });
              showProgressBar();
            }
          } catch (error) {
            // log.debug('error', JSON.stringify(error));

            // alert(error);
          }
        });
      }


      var bouncedByPdc = document.getElementById("custpage_bounced_bypdc_button");
      if (bouncedByPdc != "" && bouncedByPdc != null) {
        bouncedByPdc.addEventListener("click", function () {
          try {
            var customer = record.getValue({
              fieldId: "custpage_customer_fld",
            });
            var location = record.getValue({
              fieldId: "custpage_location_fld",
            });
            var unit = record.getValue({
              fieldId: "custpage_unit_fld",
            });
            var property = record.getValue({
              fieldId: "custpage_property_fld",
            });
            var chequeDateFrom = record.getValue({
              fieldId: "custpage_cheq_date_from_fld",
            });
            var chequeDateTo = record.getValue({
              fieldId: "custpage_cheq_date_to_fld",
            });
            var bankNum = record.getText({
              fieldId: "custpage_bank_number_fld",
            });
            var bank = record.getValue({
              fieldId: "custpage_bank_fld",
            });
            var chequeStatus = record.getValue({
              fieldId: "custpage_cheq_status_fld",
            });
            var deposit = record.getValue({
              fieldId: "custpage_deposit_date_fld",
            });
            var receiptDateFrom = record.getValue({
              fieldId: "custpage_receipt_date_from_fld",
            });
            var receiptDateTo = record.getValue({
              fieldId: "custpage_receipt_date_to_fld",
            });
            var actionDateFrom = record.getValue({
              fieldId: "custpage_action_date_from_fld",
            });
            var actionDateTo = record.getValue({
              fieldId: "custpage_action_date_to_fld",
            });
            var chequeNo = record.getValue({
              fieldId: "custpage_cheque_no_fld",
            });
            var owner = record.getValue({
              fieldId: "custpage_created_by_fld",
            });
            var page = record.getValue({
              fieldId: "custpage_page_fld",
            });
            var amountFrom = record.getValue({
              fieldId: "custpage_cheq_amt_from_fld",
            });
            var amountTo = record.getValue({
              fieldId: "custpage_cheq_amt_to_fld",
            });
            var transferTo = record.getValue({
              fieldId: "custpage_transfer_fld",
            });
            var reason = record.getValue({
              fieldId: "custpage_reason_fld",
            });
            var countSublist = record.getLineCount({
              sublistId: "custpage_task_sublist",
            });

            debugger
            var errorChecked = false;
            var errorCheqNums = false;
            var cheqNums = [];
            var cheqMemoError = [];
            if (reason == "" || reason == null) {
              Ext.Msg.alert(
                "Warning",
                "Please select Reason!"
              );
            } else {
              for (var i = 0; i < countSublist; i++) {
                var checkTask = record.getSublistValue({
                  sublistId: "custpage_task_sublist",
                  fieldId: "custpage_select_sub",
                  line: i,
                });
                if (checkTask == true) {
                  errorChecked = true;
                  var cheqId = record.getSublistValue({
                    sublistId: "custpage_task_sublist",
                    fieldId: "custpage_taskid_sub",
                    line: i,
                  });
                  var cheqStatus = record.getSublistValue({
                    sublistId: "custpage_task_sublist",
                    fieldId: "custpage_cheq_status_sub",
                    line: i,
                  });

                  var memo = record.getSublistValue({
                    sublistId: "custpage_task_sublist",
                    fieldId: "custpage_memo_sub",
                    line: i,
                  });
                  if (reason == 12) {
                    if (memo == "" || memo == null) {
                      errorCheqNums = true;
                      var chequeNum = record.getSublistValue({
                        sublistId: "custpage_task_sublist",
                        fieldId: "custpage_cheq_no_sub",
                        line: i,
                      });
                      cheqMemoError.push(chequeNum);
                    } else {
                      if (
                        cheqStatus == "Remitted By Deyaar" ||
                        cheqStatus == "Remitted By Bank"
                      ) {
                        var chequeRecord = recor.load({
                          type: "customerpayment",
                          id: cheqId,
                          isDynamic: true,
                        });
                        chequeRecord.setValue({
                          fieldId: "custbody36",
                          value: 14,
                        });
                        chequeRecord.setValue({
                          fieldId: "custbody47",
                          value: reason,
                        });
                        chequeRecord.setValue({
                          fieldId: "custbody42",
                          value: memo,
                        });
                        chequeRecord.save({
                          enableSourcing: true,
                          ignoreMandatoryFields: true,
                        });
                      } else {
                        errorCheqNums = true;
                        var chequeNum = record.getSublistValue({
                          sublistId: "custpage_task_sublist",
                          fieldId: "custpage_cheq_no_sub",
                          line: i,
                        });
                        cheqNums.push(chequeNum);
                      }
                    }
                  }
                  else {
                    if (
                      cheqStatus == "Remitted By Deyaar" ||
                      cheqStatus == "Remitted By Bank"
                    ) {
                      var chequeRecord = recor.load({
                        type: "customerpayment",
                        id: cheqId,
                        isDynamic: true,
                      });
                      chequeRecord.setValue({
                        fieldId: "custbody36",
                        value: 14,
                      });
                      chequeRecord.setValue({
                        fieldId: "custbody47",
                        value: reason,
                      });
                      chequeRecord.setValue({
                        fieldId: "custbody42",
                        value: memo,
                      });
                      chequeRecord.save({
                        enableSourcing: true,
                        ignoreMandatoryFields: true,
                      });
                    } else {
                      errorCheqNums = true;
                      var chequeNum = record.getSublistValue({
                        sublistId: "custpage_task_sublist",
                        fieldId: "custpage_cheq_no_sub",
                        line: i,
                      });
                      cheqNums.push(chequeNum);
                    }
                  }
                }
              }
              if (errorCheqNums == true) {
                if (cheqNums.length > 0) {
                  Ext.Msg.alert(
                    "Warning",
                    "You cannot preform bounced by PDC action on cheque number(s)</br>" +
                    cheqNums
                  );
                } else if (cheqMemoError.length > 0) {
                  Ext.Msg.alert(
                    "Warning",
                    "Please insert comments for cheque number(s):</br>" +
                    cheqMemoError
                  );
                }
              } else {
                function showProgressBar() {
                  for (var i = 1; i < 11; i++) {
                    setTimeout(progressBar(i), i * 250);
                  }
                }
                function progressBar(v) {
                  return function () {
                    if (v == 10) {
                      Ext.MessageBox.hide();
                      window.location = url.resolveScript({
                        scriptId: getParameterFromURL("script"),
                        deploymentId: getParameterFromURL("deploy"),
                        params: {
                          error: errorChecked,
                          page: "",
                          customer: customer,
                          loc: location,
                          unit: unit,
                          building: property,
                          cheqdatefrom: chequeDateFrom,
                          cheqdateto: chequeDateTo,
                          bank: bank,
                          chequestatus: chequeStatus.toString(),
                          depositdate: deposit,
                          receiptdatefrom: receiptDateFrom,
                          receiptdateto: receiptDateTo,
                          chequeno: chequeNo,
                          searched: "searched",
                          chequeamtfrom: amountFrom,
                          chequeamtto: amountTo,
                          actiondatefrom: actionDateFrom,
                          actiondateto: actionDateTo,
                        },
                      });
                      result();
                    } else {
                      var i = v / 9;
                      Ext.MessageBox.updateProgress(
                        i,
                        Math.round(100 * i) + "% completed"
                      );
                    }
                  };
                }
                Ext.MessageBox.show({
                  title: "Please wait",
                  msg: "Updating...",
                  progressText: "Initializing...",
                  width: 400,
                  progress: true,
                  closable: false,
                });
                showProgressBar();
              }
            }

          } catch (error) {
            //log.debug('error', JSON.stringify(error));
            // alert(error);
          }
        });
      }

      var bouncedButton = document.getElementById("custpage_bounced_button");
      if (bouncedButton != "" && bouncedButton != null) {
        bouncedButton.addEventListener("click", function () {
          try {
            debugger
            var customer = record.getValue({
              fieldId: "custpage_customer_fld",
            });
            var location = record.getValue({
              fieldId: "custpage_location_fld",
            });
            var unit = record.getValue({
              fieldId: "custpage_unit_fld",
            });
            var property = record.getValue({
              fieldId: "custpage_property_fld",
            });
            var chequeDateFrom = record.getValue({
              fieldId: "custpage_cheq_date_from_fld",
            });
            var chequeDateTo = record.getValue({
              fieldId: "custpage_cheq_date_to_fld",
            });
            var bankNum = record.getText({
              fieldId: "custpage_bank_number_fld",
            });
            var bank = record.getValue({
              fieldId: "custpage_bank_fld",
            });
            var chequeStatus = record.getValue({
              fieldId: "custpage_cheq_status_fld",
            });
            var deposit = record.getValue({
              fieldId: "custpage_deposit_date_fld",
            });
            var receiptDateFrom = record.getValue({
              fieldId: "custpage_receipt_date_from_fld",
            });
            var receiptDateTo = record.getValue({
              fieldId: "custpage_receipt_date_to_fld",
            });
            var actionDateFrom = record.getValue({
              fieldId: "custpage_action_date_from_fld",
            });
            var actionDateTo = record.getValue({
              fieldId: "custpage_action_date_to_fld",
            });
            var chequeNo = record.getValue({
              fieldId: "custpage_cheque_no_fld",
            });
            var owner = record.getValue({
              fieldId: "custpage_created_by_fld",
            });
            var page = record.getValue({
              fieldId: "custpage_page_fld",
            });

            var amountFrom = record.getValue({
              fieldId: "custpage_cheq_amt_from_fld",
            });
            var amountTo = record.getValue({
              fieldId: "custpage_cheq_amt_to_fld",
            });
            var transferTo = record.getValue({
              fieldId: "custpage_transfer_fld",
            });

            var reason = record.getValue({
              fieldId: "custpage_reason_fld",
            });

            var countSublist = record.getLineCount({
              sublistId: "custpage_task_sublist",
            });
            var errorChecked = false;
            var errorCheqNums = false;
            var cheqNums = [];
            var cheqMemoError = [];

            if (reason == "" || reason == null) {

              Ext.Msg.alert(
                "Warning",
                "Please select Reason!"
              );
            } else {
              for (var i = 0; i < countSublist; i++) {
                var checkTask = record.getSublistValue({
                  sublistId: "custpage_task_sublist",
                  fieldId: "custpage_select_sub",
                  line: i,
                });
                if (checkTask == true) {
                  errorChecked = true;
                  var cheqId = record.getSublistValue({
                    sublistId: "custpage_task_sublist",
                    fieldId: "custpage_taskid_sub",
                    line: i,
                  });
                  var cheqStatus = record.getSublistValue({
                    sublistId: "custpage_task_sublist",
                    fieldId: "custpage_cheq_status_sub",
                    line: i,
                  });

                  var memo = record.getSublistValue({
                    sublistId: "custpage_task_sublist",
                    fieldId: "custpage_memo_sub",
                    line: i,
                  });
                  if (reason == 12) {
                    if (memo == "" || memo == null) {
                      errorCheqNums = true;
                      var chequeNum = record.getSublistValue({
                        sublistId: "custpage_task_sublist",
                        fieldId: "custpage_cheq_no_sub",
                        line: i,
                      });
                      cheqMemoError.push(chequeNum);
                    } else {
                      if (cheqStatus == "Reversed By Finance") {
                        var chequeRecord = recor.load({
                          type: "customerpayment",
                          id: cheqId,
                          isDynamic: true,
                        });
                        chequeRecord.setValue({
                          fieldId: "custbody47",
                          value: reason,
                        });
                        chequeRecord.setValue({
                          fieldId: "custbody48",
                          value: memo,
                        });
                        chequeRecord.setValue({
                          fieldId: "custbody36",
                          value: 2,
                        });

                        chequeRecord.save({
                          enableSourcing: true,
                          ignoreMandatoryFields: true,
                        });
                      } else {
                        errorCheqNums = true;
                        var chequeNum = record.getSublistValue({
                          sublistId: "custpage_task_sublist",
                          fieldId: "custpage_cheq_no_sub",
                          line: i,
                        });
                        cheqNums.push(chequeNum);
                      }
                    }
                  }
                  else {
                    if (cheqStatus == "Reversed By Finance") {
                      var chequeRecord = recor.load({
                        type: "customerpayment",
                        id: cheqId,
                        isDynamic: true,
                      });
                      chequeRecord.setValue({
                        fieldId: "custbody47",
                        value: reason,
                      });
                      chequeRecord.setValue({
                        fieldId: "custbody36",
                        value: 2,
                      });
                      chequeRecord.setValue({
                        fieldId: "custbody42",
                        value: memo,
                      });

                      chequeRecord.save({
                        enableSourcing: true,
                        ignoreMandatoryFields: true,
                      });
                    } else {
                      errorCheqNums = true;
                      var chequeNum = record.getSublistValue({
                        sublistId: "custpage_task_sublist",
                        fieldId: "custpage_cheq_no_sub",
                        line: i,
                      });
                      cheqNums.push(chequeNum);
                    }
                  }
                }
              }

              if (errorCheqNums == true) {
                if (cheqNums.length > 0) {
                  Ext.Msg.alert(
                    "Warning",
                    "You cannot preform bounced action on cheque number(s)</br>" +
                    cheqNums
                  );
                } else if (cheqMemoError.length > 0) {
                  Ext.Msg.alert(
                    "Warning",
                    "Please insert comments for cheque number(s):</br>" +
                    cheqMemoError
                  );
                }
              } else {
                function showProgressBar() {
                  for (var i = 1; i < 11; i++) {
                    setTimeout(progressBar(i), i * 250);
                  }
                }
                function progressBar(v) {
                  return function () {
                    if (v == 10) {
                      Ext.MessageBox.hide();
                      window.location = url.resolveScript({
                        scriptId: getParameterFromURL("script"),
                        deploymentId: getParameterFromURL("deploy"),
                        params: {
                          error: errorChecked,
                          page: "",
                          customer: customer,
                          loc: location,
                          unit: unit,
                          building: property,
                          cheqdatefrom: chequeDateFrom,
                          cheqdateto: chequeDateTo,
                          bank: bank,
                          chequestatus: chequeStatus.toString(),
                          depositdate: deposit,
                          receiptdatefrom: receiptDateFrom,
                          receiptdateto: receiptDateTo,
                          chequeno: chequeNo,
                          searched: "searched",
                          chequeamtfrom: amountFrom,
                          chequeamtto: amountTo,
                          actiondatefrom: actionDateFrom,
                          actiondateto: actionDateTo,
                        },
                      });
                      result();
                    } else {
                      var i = v / 9;
                      Ext.MessageBox.updateProgress(
                        i,
                        Math.round(100 * i) + "% completed"
                      );
                    }
                  };
                }
                Ext.MessageBox.show({
                  title: "Please wait",
                  msg: "Updating...",
                  progressText: "Initializing...",
                  width: 400,
                  progress: true,
                  closable: false,
                });
                showProgressBar();
              }
            }


          } catch (error) {
            // log.debug('error', JSON.stringify(error));
            //alert(JSON.stringify(error));
          }
        });
      }

      var clearedButton = document.getElementById("custpage_cleared_button");
      if (clearedButton != "" && clearedButton != null) {
        clearedButton.addEventListener("click", function () {
          try {
            var customer = record.getValue({
              fieldId: "custpage_customer_fld",
            });
            var location = record.getValue({
              fieldId: "custpage_location_fld",
            });
            var unit = record.getValue({
              fieldId: "custpage_unit_fld",
            });
            var property = record.getValue({
              fieldId: "custpage_property_fld",
            });
            var chequeDateFrom = record.getValue({
              fieldId: "custpage_cheq_date_from_fld",
            });
            var chequeDateTo = record.getValue({
              fieldId: "custpage_cheq_date_to_fld",
            });
            var bankNum = record.getText({
              fieldId: "custpage_bank_number_fld",
            });
            var bank = record.getValue({
              fieldId: "custpage_bank_fld",
            });
            var chequeStatus = record.getValue({
              fieldId: "custpage_cheq_status_fld",
            });
            var deposit = record.getValue({
              fieldId: "custpage_deposit_date_fld",
            });
            var receiptDateFrom = record.getValue({
              fieldId: "custpage_receipt_date_from_fld",
            });
            var receiptDateTo = record.getValue({
              fieldId: "custpage_receipt_date_to_fld",
            });
            var actionDateFrom = record.getValue({
              fieldId: "custpage_action_date_from_fld",
            });
            var actionDateTo = record.getValue({
              fieldId: "custpage_action_date_to_fld",
            });
            var chequeNo = record.getValue({
              fieldId: "custpage_cheque_no_fld",
            });
            var owner = record.getValue({
              fieldId: "custpage_created_by_fld",
            });
            var page = record.getValue({
              fieldId: "custpage_page_fld",
            });

            var amountFrom = record.getValue({
              fieldId: "custpage_cheq_amt_from_fld",
            });
            var amountTo = record.getValue({
              fieldId: "custpage_cheq_amt_to_fld",
            });
            var transferTo = record.getValue({
              fieldId: "custpage_transfer_fld",
            });

            var reason = record.getValue({
              fieldId: "custpage_reason_fld",
            });

            // if (page != null && page != '') {
            //     page = page.split('/')
            //     page = parseInt(page[0]);
            // }

            var countSublist = record.getLineCount({
              sublistId: "custpage_task_sublist",
            });
            var errorChecked = false;
            var errorCheqNums = false;
            var cheqNums = [];
            for (var i = 0; i < countSublist; i++) {
              var checkTask = record.getSublistValue({
                sublistId: "custpage_task_sublist",
                fieldId: "custpage_select_sub",
                line: i,
              });
              if (checkTask == true) {
                errorChecked = true;
                var cheqId = record.getSublistValue({
                  sublistId: "custpage_task_sublist",
                  fieldId: "custpage_taskid_sub",
                  line: i,
                });
                var cheqStatus = record.getSublistValue({
                  sublistId: "custpage_task_sublist",
                  fieldId: "custpage_cheq_status_sub",
                  line: i,
                });

                if (
                  cheqStatus == "Remitted By Bank" ||
                  cheqStatus == "Remitted By Deyaar"
                ) {
                  var chequeRecord = recor.load({
                    type: "customerpayment",
                    id: cheqId,
                    isDynamic: true,
                  });
                  chequeRecord.setValue({
                    fieldId: "custbody36",
                    value: 3,
                  });
                  chequeRecord.save({
                    enableSourcing: true,
                    ignoreMandatoryFields: true,
                  });
                } else {
                  errorCheqNums = true;
                  var chequeNum = record.getSublistValue({
                    sublistId: "custpage_task_sublist",
                    fieldId: "custpage_cheq_no_sub",
                    line: i,
                  });
                  cheqNums.push(chequeNum);
                }
              }
            }

            if (errorCheqNums == true) {
              Ext.Msg.alert(
                "Warning",
                "You cannot preform clear action on cheque number(s)</br>" +
                cheqNums
              );
            } else {
              function showProgressBar() {
                for (var i = 1; i < 11; i++) {
                  setTimeout(progressBar(i), i * 250);
                }
              }
              function progressBar(v) {
                return function () {
                  if (v == 10) {
                    Ext.MessageBox.hide();
                    window.location = url.resolveScript({
                      scriptId: getParameterFromURL("script"),
                      deploymentId: getParameterFromURL("deploy"),
                      params: {
                        error: errorChecked,
                        page: "",
                        customer: customer,
                        loc: location,
                        unit: unit,
                        building: property,
                        cheqdatefrom: chequeDateFrom,
                        cheqdateto: chequeDateTo,
                        bank: bank,
                        chequestatus: chequeStatus.toString(),
                        depositdate: deposit,
                        receiptdatefrom: receiptDateFrom,
                        receiptdateto: receiptDateTo,
                        chequeno: chequeNo,
                        searched: "searched",
                        chequeamtfrom: amountFrom,
                        chequeamtto: amountTo,
                        actiondatefrom: actionDateFrom,
                        actiondateto: actionDateTo,
                      },
                    });
                    result();
                  } else {
                    var i = v / 9;
                    Ext.MessageBox.updateProgress(
                      i,
                      Math.round(100 * i) + "% completed"
                    );
                  }
                };
              }
              Ext.MessageBox.show({
                title: "Please wait",
                msg: "Updating...",
                progressText: "Initializing...",
                width: 400,
                progress: true,
                closable: false,
              });
              showProgressBar();
            }
          } catch (error) {
            log.debug("error", JSON.stringify(error));
          }
        });
      }

      // Added by Magdy 31-5-2021 
      /****************************************/
      // print deposit 
      var printDepositButton = document.getElementById("custpage_print_deposit");
      printDepositButton.addEventListener("click", function () {
        try {

          var count = record.getLineCount({
            sublistId: "custpage_task_sublist",
          });

          var paymentArr = [];
          for (var i = 0; i < count; i++) {
            var checkTask = record.getSublistValue({
              sublistId: "custpage_task_sublist",
              fieldId: "custpage_select_sub",
              line: i,
            });
            if (checkTask == true) {

              var paymentId = record.getSublistValue({
                sublistId: "custpage_task_sublist",
                fieldId: "custpage_taskid_sub",
                line: i,
              });

              paymentArr.push(paymentId);
            }
          }

          if (paymentArr.length > 0) {

            window.open("/app/site/hosting/scriptlet.nl?script=1029&deploy=1&recId=" + paymentArr);

          }


          // }
        } catch (error) {

        }
      });
      // print retreival
      var printRetreivalButton = document.getElementById("custpage_print_retreival");
      printRetreivalButton.addEventListener("click", function () {
        try {

          var count = record.getLineCount({
            sublistId: "custpage_task_sublist",
          });

          var paymentArr = [];
          for (var i = 0; i < count; i++) {
            var checkTask = record.getSublistValue({
              sublistId: "custpage_task_sublist",
              fieldId: "custpage_select_sub",
              line: i,
            });
            if (checkTask == true) {

              var paymentId = record.getSublistValue({
                sublistId: "custpage_task_sublist",
                fieldId: "custpage_taskid_sub",
                line: i,
              });

              paymentArr.push(paymentId);
            }
          }

          if (paymentArr.length > 0) {

            window.open("/app/site/hosting/scriptlet.nl?script=1030&deploy=1&recId=" + paymentArr);

          }


          // }
        } catch (error) {

        }
      });
      /****************************************/


      // var reversedButton = document.getElementById("custpage_reversed_button");
      // if (reversedButton != "" && reversedButton != null) {
      //     reversedButton.addEventListener("click", function () {
      //         try {
      //             var customer = record.getValue({
      //                 fieldId: "custpage_customer_fld",
      //             });
      //             var location = record.getValue({
      //                 fieldId: "custpage_location_fld",
      //             });
      //             var unit = record.getValue({
      //                 fieldId: "custpage_unit_fld",
      //             });
      //             var property = record.getValue({
      //                 fieldId: "custpage_property_fld",
      //             });
      //             var chequeDateFrom = record.getValue({
      //                 fieldId: "custpage_cheq_date_from_fld",
      //             });
      //             var chequeDateTo = record.getValue({
      //                 fieldId: "custpage_cheq_date_to_fld",
      //             });
      //             var bankNum = record.getText({
      //                 fieldId: "custpage_bank_number_fld",
      //             });
      //             var bank = record.getValue({
      //                 fieldId: "custpage_bank_fld",
      //             });
      //             var chequeStatus = record.getValue({
      //                 fieldId: "custpage_cheq_status_fld",
      //             });
      //             var deposit = record.getValue({
      //                 fieldId: "custpage_deposit_date_fld",
      //             });
      //             var receiptDateFrom = record.getValue({
      //                 fieldId: "custpage_receipt_date_from_fld",
      //             });
      //             var receiptDateTo = record.getValue({
      //                 fieldId: "custpage_receipt_date_to_fld",
      //             });
      //             var actionDateFrom = record.getValue({
      //                 fieldId: "custpage_action_date_from_fld",
      //             });
      //             var actionDateTo = record.getValue({
      //                 fieldId: "custpage_action_date_to_fld",
      //             });
      //             var chequeNo = record.getValue({
      //                 fieldId: "custpage_cheque_no_fld",
      //             });
      //             var owner = record.getValue({
      //                 fieldId: "custpage_created_by_fld",
      //             });
      //             var page = record.getValue({
      //                 fieldId: "custpage_page_fld",
      //             });

      //             var amountFrom = record.getValue({
      //                 fieldId: "custpage_cheq_amt_from_fld",
      //             });
      //             var amountTo = record.getValue({
      //                 fieldId: "custpage_cheq_amt_to_fld",
      //             });
      //             var transferTo = record.getValue({
      //                 fieldId: "custpage_transfer_fld",
      //             });

      //             var reason = record.getValue({
      //                 fieldId: "custpage_reason_fld",
      //             });

      //             // if (page != null && page != '') {
      //             //     page = page.split('/')
      //             //     page = parseInt(page[0]);
      //             // }

      //             var countSublist = record.getLineCount({
      //                 sublistId: "custpage_task_sublist",
      //             });
      //             var errorChecked = false;
      //             var errorCheqNums = false;
      //             var cheqNums = [];
      //             for (var i = 0; i < countSublist; i++) {
      //                 var checkTask = record.getSublistValue({
      //                     sublistId: "custpage_task_sublist",
      //                     fieldId: "custpage_select_sub",
      //                     line: i,
      //                 });
      //                 if (checkTask == true) {
      //                     errorChecked = true;
      //                     var cheqId = record.getSublistValue({
      //                         sublistId: "custpage_task_sublist",
      //                         fieldId: "custpage_taskid_sub",
      //                         line: i,
      //                     });
      //                     var cheqStatus = record.getSublistValue({
      //                         sublistId: "custpage_task_sublist",
      //                         fieldId: "custpage_cheq_status_sub",
      //                         line: i,
      //                     });

      //                     if (cheqStatus == "Warehoused" || cheqStatus == "Acknowledged" || cheqStatus == "Pending" || cheqStatus == "On Hold") {
      //                         var chequeRecord = recor.load({
      //                             type: "customerpayment",
      //                             id: cheqId,
      //                             isDynamic: true,
      //                         });
      //                         chequeRecord.setValue({
      //                             fieldId: "custbody36",
      //                             value: 9,
      //                         });
      //                         chequeRecord.save({
      //                             enableSourcing: true,
      //                             ignoreMandatoryFields: true,
      //                         });

      //                     } else {
      //                         errorCheqNums = true;
      //                         var chequeNum = record.getSublistValue({
      //                             sublistId: "custpage_task_sublist",
      //                             fieldId: "custpage_cheq_no_sub",
      //                             line: i,
      //                         });
      //                         cheqNums.push(chequeNum);
      //                     }
      //                 }
      //             }

      //             if (errorCheqNums == true) {
      //                 Ext.Msg.alert(
      //                     "Warning",
      //                     "You cannot preform reversed by cashier action on cheque number(s)</br>" +
      //                     cheqNums
      //                 );
      //             } else {
      //                 function showProgressBar() {
      //                     for (var i = 1; i < 11; i++) {
      //                         setTimeout(progressBar(i), i * 250);
      //                     }
      //                 }
      //                 function progressBar(v) {
      //                     return function () {
      //                         if (v == 10) {
      //                             Ext.MessageBox.hide();
      //                             window.location = url.resolveScript({
      //                                 scriptId: getParameterFromURL("script"),
      //                                 deploymentId: getParameterFromURL("deploy"),
      //                                 params: {
      //                                     error: errorChecked,
      //                                     page: "",
      //                                     customer: customer,
      //                                     loc: location,
      //                                     unit: unit,
      //                                     building: property,
      //                                     cheqdatefrom: chequeDateFrom,
      //                                     cheqdateto: chequeDateTo,
      //                                     bank: bank,
      //                                     chequestatus: chequeStatus.toString(),
      //                                     depositdate: deposit,
      //                                     receiptdatefrom: receiptDateFrom,
      //                                     receiptdateto: receiptDateTo,
      //                                     chequeno: chequeNo,
      //                                     searched: "searched",
      //                                     chequeamtfrom: amountFrom,
      //                                     chequeamtto: amountTo,
      //                                     actiondatefrom: actionDateFrom,
      //                                     actiondateto: actionDateTo,
      //                                 },
      //                             });
      //                             result();
      //                         } else {
      //                             var i = v / 9;
      //                             Ext.MessageBox.updateProgress(
      //                                 i,
      //                                 Math.round(100 * i) + "% completed"
      //                             );
      //                         }
      //                     };
      //                 }
      //                 Ext.MessageBox.show({
      //                     title: "Please wait",
      //                     msg: "Updating...",
      //                     progressText: "Initializing...",
      //                     width: 400,
      //                     progress: true,
      //                     closable: false,
      //                 });
      //                 showProgressBar();
      //             }
      //         } catch (error) {
      //             // log.debug('error', JSON.stringify(error));

      //             // alert(error);
      //         }
      //     });
      // }

      // var reversedFinanceButton = document.getElementById(
      //   "custpage_reversed_finance_button"
      // );
      // if (reversedFinanceButton != "" && reversedFinanceButton != null) {
      //   reversedFinanceButton.addEventListener("click", function () {
      //     try {
      //       var customer = record.getValue({
      //         fieldId: "custpage_customer_fld",
      //       });
      //       var location = record.getValue({
      //         fieldId: "custpage_location_fld",
      //       });
      //       var unit = record.getValue({
      //         fieldId: "custpage_unit_fld",
      //       });
      //       var property = record.getValue({
      //         fieldId: "custpage_property_fld",
      //       });
      //       var chequeDateFrom = record.getValue({
      //         fieldId: "custpage_cheq_date_from_fld",
      //       });
      //       var chequeDateTo = record.getValue({
      //         fieldId: "custpage_cheq_date_to_fld",
      //       });
      //       var bank = record.getValue({
      //         fieldId: "custpage_bank_fld",
      //       });
      //       var chequeStatus = record.getValue({
      //         fieldId: "custpage_cheq_status_fld",
      //       });
      //       var depositDate = record.getValue({
      //         fieldId: "custpage_deposit_date_fld",
      //       });
      //       var receiptDateFrom = record.getValue({
      //         fieldId: "custpage_receipt_date_from_fld",
      //       });
      //       var receiptDateTo = record.getValue({
      //         fieldId: "custpage_receipt_date_to_fld",
      //       });
      //       var chequeNo = record.getValue({
      //         fieldId: "custpage_cheque_no_fld",
      //       });
      //       var page = record.getValue({
      //         fieldId: "custpage_page_fld",
      //       });

      //       // if (page != null && page != '') {
      //       //     page = page.split('/')
      //       //     page = parseInt(page[0]);
      //       // }
      //       var now = new Date();

      //       var countSublist = record.getLineCount({
      //         sublistId: "custpage_task_sublist",
      //       });
      //       var errorChecked = false;
      //       var cheqNums = [];
      //       for (var i = 0; i < countSublist; i++) {
      //         var checkTask = record.getSublistValue({
      //           sublistId: "custpage_task_sublist",
      //           fieldId: "custpage_select_sub",
      //           line: i,
      //         });
      //         if (checkTask == true) {
      //           debugger
      //           errorChecked = true;
      //           var cheqId = record.getSublistValue({
      //             sublistId: "custpage_task_sublist",
      //             fieldId: "custpage_taskid_sub",
      //             line: i,
      //           });
      //           var memo = record.getSublistValue({
      //             sublistId: "custpage_task_sublist",
      //             fieldId: "custpage_memo_sub",
      //             line: i,
      //           });
      //           if (memo == "" || memo == null) {
      //             var chequeNum = record.getSublistValue({
      //               sublistId: "custpage_task_sublist",
      //               fieldId: "custpage_cheq_no_sub",
      //               line: i,
      //             });
      //             cheqNums.push(chequeNum);
      //           } else {
      //             var chequeRecord = recor.load({
      //               type: "customrecord_az_cms_pdc",
      //               id: cheqId,
      //               isDynamic: true,
      //             });
      //             chequeRecord.setValue({
      //               fieldId: "custrecord_az_cms_pdc_chequestatus",
      //               value: 10,
      //             });
      //             chequeRecord.setValue({
      //               fieldId: "custrecord_az_cms_pdc_reversaldate",
      //               value: now,
      //             });
      //             chequeRecord.setValue({
      //               fieldId: "custrecord_az_cms_pdc_revfinmemo",
      //               value: memo,
      //             });
      //             var customerName = chequeRecord.getValue({
      //               fieldId: "custrecord_az_cms_pdc_customer",
      //             });
      //             var bankAcc = chequeRecord.getValue({
      //               fieldId: "custrecord_az_cms_pdc_bankaccount",
      //             });
      //             var community = chequeRecord.getValue({
      //               fieldId: "custrecord_az_cms_pdc_community",
      //             });
      //             var paymentRef = chequeRecord.getValue({
      //               fieldId: "custrecord_az_cms_pdc_paymentref",
      //             });

      //             var customerUnit = chequeRecord.getValue({
      //               fieldId: "custrecord_az_cms_pdc_customerunit",
      //             });
      //             // var unitRecord = recor.load({
      //             //   type: "customrecord_az_cms_unit",
      //             //   id: unitNo,
      //             //   isDynamic: true,
      //             // });
      //             // var customerUnit = unitRecord.getValue({
      //             //   fieldId: "custrecord_az_cms_cu_unit",
      //             // });

      //             var now = new Date();
      //             var paymentMethodId = 2;
      //             var falseText = "F";
      //             var falseValue = false;
      //             var trueValue = true;

      //             var customerRefRec = recor.create({
      //               type: "customerrefund",
      //               isDynamic: true,
      //               defaultValues: {
      //                 entity: customerName,
      //               },
      //             });

      //             // var customerRefRec = recor.create({
      //             //     type: 'customerrefund',
      //             //     isDynamic: true
      //             // });

      //             customerRefRec.setValue({
      //               fieldId: "account",
      //               value: bankAcc,
      //               ignoreFieldChange: true,
      //             });
      //             customerRefRec.setValue({
      //               fieldId: "subsidiary",
      //               value: community,
      //               ignoreFieldChange: true,
      //             });
      //             customerRefRec.setValue({
      //               fieldId: "trandate",
      //               value: now,
      //               ignoreFieldChange: true,
      //             });
      //             customerRefRec.setValue({
      //               fieldId: "paymentmethod",
      //               value: paymentMethodId,
      //               ignoreFieldChange: true,
      //             });

      //             customerRefRec.setValue({
      //               fieldId: "custbody_az_cms_customerunit",
      //               value: customerUnit,
      //               ignoreFieldChange: true,
      //             });
      //             customerRefRec.setValue({
      //               fieldId: "custbody_az_cms_pdcid",
      //               value: cheqId,
      //               ignoreFieldChange: true,
      //             });

      //             if (paymentRef != "" && paymentRef != null) {
      //               var paymentRec = recor.load({
      //                 type: "customerpayment",
      //                 id: paymentRef,
      //                 isDynamic: true,
      //               });
      //               var paymentNo = paymentRec.getValue({
      //                 fieldId: "tranid",
      //               });
      //               var lineNo = customerRefRec.findSublistLineWithValue({
      //                 sublistId: "apply",
      //                 fieldId: "refnum",
      //                 value: paymentNo,
      //               });
      //               var lineNum = customerRefRec.selectLine({
      //                 sublistId: "apply",
      //                 line: lineNo,
      //               });
      //               customerRefRec.setCurrentSublistValue({
      //                 sublistId: "apply",
      //                 fieldId: "apply",
      //                 value: trueValue,
      //                 ignoreFieldChange: false,
      //               });
      //               customerRefRec.commitLine({
      //                 sublistId: "apply",
      //               });
      //             }

      //             var customerRefRecId = customerRefRec.save({
      //               enableSourcing: true,
      //               ignoreMandatoryFields: true,
      //             });
      //             if (customerRefRecId != "" && customerRefRecId != null) {
      //               chequeRecord.setValue({
      //                 fieldId: "custrecord_az_cms_pdc_bouncedref",
      //                 value: customerRefRecId,
      //                 ignoreFieldChange: false,
      //               });
      //               chequeRecord.save({
      //                 enableSourcing: true,
      //                 ignoreMandatoryFields: true,
      //               });
      //             }
      //           }
      //         }
      //       }

      //       if (cheqNums.length > 0) {
      //         Ext.Msg.alert(
      //           "Warning",
      //           "Please insert comments for cheque number(s):</br>" + cheqNums
      //         );
      //       } else {
      //         function showProgressBar() {
      //           for (var i = 1; i < 11; i++) {
      //             setTimeout(progressBar(i), i * 250);
      //           }
      //         }
      //         function progressBar(v) {
      //           return function () {
      //             if (v == 10) {
      //               Ext.MessageBox.hide();
      //               window.location = url.resolveScript({
      //                 scriptId: getParameterFromURL("script"),
      //                 deploymentId: getParameterFromURL("deploy"),
      //                 params: {
      //                   error: errorChecked,
      //                   page: "",
      //                   customer: customer,
      //                   loc: location,
      //                   unit: unit,
      //                   building: property,
      //                   cheqdatefrom: chequeDateFrom,
      //                   cheqdateto: chequeDateTo,
      //                   bank: bank,
      //                   chequestatus: chequeStatus.toString(),
      //                   depositdate: depositDate,
      //                   receiptdatefrom: receiptDateFrom,
      //                   receiptdateto: receiptDateTo,
      //                   chequeno: chequeNo,
      //                   searched: "searched",
      //                 },
      //               });
      //               result();
      //             } else {
      //               var i = v / 9;
      //               Ext.MessageBox.updateProgress(
      //                 i,
      //                 Math.round(100 * i) + "% completed"
      //               );
      //             }
      //           };
      //         }
      //         Ext.MessageBox.show({
      //           title: "Please wait",
      //           msg: "Updating...",
      //           progressText: "Initializing...",
      //           width: 400,
      //           progress: true,
      //           closable: false,
      //         });
      //         showProgressBar();
      //       }
      //     } catch (error) {
      //       // log.debug('error', JSON.stringify(error));
      //       // alert(JSON.stringify(error));
      //     }
      //   });
      // }


    } catch (e) {
      // log.debug(e);
      // alert(e)
    }
  }

  function fieldChanged(context) {
    try {
      var record = currentRecord.get();
      var sublistName = context.sublistId;
      var sublistFieldName = context.fieldId;
      if (sublistName === 'custpage_task_sublist' && sublistFieldName === 'custpage_select_sub') {

        var countSublist = record.getLineCount({
          sublistId: "custpage_task_sublist",
        });
        var cheqNums = 0;
        var cheqTotalAmt = 0;
        for (var i = 0; i < countSublist; i++) {
          var checkTask = record.getSublistValue({
            sublistId: "custpage_task_sublist",
            fieldId: "custpage_select_sub",
            line: i,
          });
          if (checkTask == true) {
            var amount = record.getSublistValue({
              sublistId: "custpage_task_sublist",
              fieldId: "custpage_amount_sub",
              line: i,
            });
            cheqNums += 1;
            cheqTotalAmt += amount;
          }
        }

        record.setValue({
          fieldId: 'custpage_check_num_cheques',
          value: cheqNums,
        })
        record.setValue({
          fieldId: 'custpage_check_amt_cheques',
          value: cheqTotalAmt,
        })
      }
    } catch (error) {
      // log.debug(e);
      // alert(e)

    }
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
    return false;
  }


  return {
    pageInit: pageInit,
    fieldChanged: fieldChanged
  };
});
