/**
 *@NApiVersion 2.x
 *@NScriptType UserEventScript
 */
define(["N/record", "N/search", "N/url", "N/https"], function (record, search, url, https) {
  function afterSubmit(context) {
    try {
      var accessCardReqRec = context.newRecord;
      var recId = accessCardReqRec.id;
      var generateCharges = accessCardReqRec.getValue({
        fieldId: "custrecord_az_cms_acr_generatecharges",
      });
      var generatedInvoice = accessCardReqRec.getValue({
        fieldId: "custrecord_az_cms_acr_generated_invoice",
      });
      var community = accessCardReqRec.getValue({
        fieldId: "custrecord_az_cms_acr_community",
      });

      var buildingId = accessCardReqRec.getValue({
        fieldId: "custrecord_az_cms_acr_building",
      });
      var memo = accessCardReqRec.getValue({
        fieldId: "custrecord_az_cms_acr_remarks",
      });


      if (generateCharges == true || generateCharges == "T") {
        if (generatedInvoice == false || generatedInvoice == "F") {
          var building = ''
          var unit = ''
          var customer = accessCardReqRec.getValue({
            fieldId: "custrecord_az_cms_acr_customer",
          });
          var customerUnit = accessCardReqRec.getValue({
            fieldId: "custrecord_az_cms_acr_customerunit",
          });
          var noOfCards = accessCardReqRec.getValue({
            fieldId: "custrecord_az_cms_acr_numberofcards",
          });

          var accessCardItem = getAccessCardItem();
          var accessCardClass = getAccessCardClass();
          var buildingRec = record.load({
            type: "customrecord_az_cms_building",
            id: buildingId,
          });
          var accessCardRate = buildingRec.getValue({
            fieldId: "custrecord_az_cms_building_ac_rate",
          });
          log.debug({
            title: 'accessCardRate',
            details: accessCardRate
          })

          var accessCardBAnk = buildingRec.getValue({
            fieldId: "custrecord_az_cms_building_bankaccount",
          })
          log.debug({
            title: 'accessCardBAnk',
            details: accessCardBAnk
          })

          var obj = getBuildingUnit(customerUnit)
          if (obj) {
            building = obj[0].getValue('custrecord_az_cms_cu_building')
            unit = obj[0].getValue('custrecord_az_cms_cu_unit')
          }

          var invoiceRec = record.create({
            type: "invoice",
            isDynamic: true,
          });
          invoiceRec.setValue({
            fieldId: "entity",
            value: customer,
            // ignoreFieldChange: true,
          });
          invoiceRec.setValue({
            fieldId: "subsidiary",
            value: community,
            ignoreFieldChange: true,
          });
          invoiceRec.setValue({
            fieldId: "custbody_az_cms_customerunit",
            value: customerUnit,
            ignoreFieldChange: true,
          });

          log.debug('customerUnit', customerUnit)
          // invoiceRec.setValue({
          //   fieldId: "custbody_az_cms_customerunit",
          //   value: customerUnit,
          //   ignoreFieldChange: true,
          // });
          log.debug('memo', memo)
          if (memo)
            invoiceRec.setValue({
              fieldId: "memo",
              value: memo
            });


          invoiceRec.setValue({
            fieldId: "class",
            value: accessCardClass,
            ignoreFieldChange: true,
          });
          invoiceRec.setValue({
            fieldId: "custbody_az_cms_building",
            value: building,
            ignoreFieldChange: true,
          });
          invoiceRec.setValue({
            fieldId: "custbody_az_cms_unit",
            value: unit,
            ignoreFieldChange: true,
          });

          invoiceRec.setValue({
            fieldId: "custbody_az_cms_accesscard",
            value: recId,
            ignoreFieldChange: true,
          });
          var lineNum = invoiceRec.selectNewLine({
            sublistId: "item",
          });
          invoiceRec.setCurrentSublistValue({
            sublistId: "item",
            fieldId: "item",
            value: accessCardItem
          });
          invoiceRec.setCurrentSublistValue({
            sublistId: "item",
            fieldId: "quantity",
            value: noOfCards,
          });
          invoiceRec.setCurrentSublistValue({
            sublistId: "item",
            fieldId: "rate",
            value: accessCardRate,
          });
          invoiceRec.setCurrentSublistValue({
            sublistId: "item",
            fieldId: "taxcode",
            value: 18,
          });
          invoiceRec.setCurrentSublistValue({
            sublistId: "item",
            fieldId: "amount",
            value: accessCardRate * noOfCards,
          });

          invoiceRec.commitLine({
            sublistId: "item",
          });
          invoiceRec.setValue({
            fieldId: "custbody_az_deyaar_bank",
            value: parseInt(accessCardBAnk),
            // ignoreFieldChange: true,
          });
          var invoiceRecId = invoiceRec.save({
            enableSourcing: true,
            ignoreMandatoryFields: true,
          });

          if (invoiceRecId != null && invoiceRecId != "") {
            var suiteletUrl = url.resolveScript({
              scriptId: "customscript_az_cms_sl_trigger_ue",
              deploymentId: "customdeploy_az_cms_sl_trigger_ue",
              returnExternalUrl: true,
            });
            var response = https.post({
              url: suiteletUrl,
              body: {
                rec_id: invoiceRecId,
                rec_type: "invoice",
              },
            });
            var accessCardReqRec = record.load({
              type: "customrecord_az_cms_accesscardrequest",
              id: recId,
              isDynamic: true,
            });

            accessCardReqRec.setValue({
              fieldId: "custrecord_az_cms_acr_generated_invoice",
              value: true
            });
            var accessCardReqRecId = accessCardReqRec.save({
              enableSourcing: true,
              ignoreMandatoryFields: true,
            });
            log.debug("accessCardReqRecId", accessCardReqRecId);
          }



        }
      }
    } catch (error) {
      log.debug("error", JSON.stringify(error));
    }
  }

  function getAccessCardItem() {
    var searchCommunityConfig = search
      .create({
        type: "customrecord_az_cms_commpreferences",
        columns: ["internalid"],
      })
      .run();

    var configResult = searchCommunityConfig.getRange(0, 1000);
    var configId = configResult[0].getValue("internalid");
    var communityConfigRec = record.load({
      type: "customrecord_az_cms_commpreferences",
      id: configId,
    });
    var accessCardItem = communityConfigRec.getValue({
      fieldId: "custrecord_az_cms_config_accessitem",
    });

    return accessCardItem;
  }

  function getAccessCardClass() {
    var searchCommunityConfig = search
      .create({
        type: "customrecord_az_cms_commpreferences",
        columns: ["internalid"],
      })
      .run();

    var configResult = searchCommunityConfig.getRange(0, 1000);
    var configId = configResult[0].getValue("internalid");
    var communityConfigRec = record.load({
      type: "customrecord_az_cms_commpreferences",
      id: configId,
    });
    var accessCardClass = communityConfigRec.getValue({
      fieldId: "custrecord_az_cms_config_accesscardclass",
    });

    return accessCardClass;
  }

  function getBuildingUnit(customerunit) {

    var searchCustomernit = search
      .create({
        type: "customrecord_az_cms_customerunit",
        filters: ['internalid', 'is', customerunit],
        columns: ["custrecord_az_cms_cu_building", "custrecord_az_cms_cu_unit"],
      })
      .run();

    var result = searchCustomernit.getRange(0, 1);
    if (result.length > 0)
      return result

    return '';
  }

  // function setBalance(customerUnitId, amount, operator) {
  //   try {
  //     var custUnitRec = record.load({
  //       type: "customrecord_az_cms_customerunit",
  //       id: customerUnitId,
  //       isDynamic: true,
  //     });
  //     var balance = custUnitRec.getValue({
  //       fieldId: "custrecord_az_cms_cu_balance",
  //     });
  //     if (balance == "" || balance == null) {
  //       balance = 0;
  //     }
  //     if (operator == "plus") {
  //       balance = balance + amount;
  //     } else if (operator == "minus") {
  //       balance = balance - amount;
  //     }
  //     custUnitRec.setValue({
  //       fieldId: "custrecord_az_cms_cu_balance",
  //       value: balance,
  //     });
  //     var custUnitId = custUnitRec.save({
  //       enableSourcing: true,
  //       ignoreMandatoryFields: true,
  //     });
  //   } catch (error) {
  //     log.debug("error", JSON.stringify(error));
  //   }
  // }

  return {
    afterSubmit: afterSubmit,
  };
});
