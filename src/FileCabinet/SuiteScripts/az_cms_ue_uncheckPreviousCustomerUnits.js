/**
 *@NApiVersion 2.x
 *@NScriptType UserEventScript
 */
define(["N/search", "N/record", "N/url", "N/https"], function (search, record, url, https) {
  function afterSubmit(context) {
    try {
      var customerUnitRec = context.newRecord;
      var recId = customerUnitRec.id;

      var RecCustomerUnitType = customerUnitRec.getValue({
        fieldId: "custrecord_az_cms_cu_type",
      });

      var currentCheckBox = customerUnitRec.getValue({
        fieldId: "custrecord_az_cms_cu_current",
      });

      var relatedUnits = customerUnitRec.getValue({
        fieldId: "custrecord_az_cms_cu_units",
      });




      /******************************************** */  // Magdy 23-9
      // calc suite area  

      if (relatedUnits) {
        
        var grossSuiteArea = calcGrossSuiteArea(relatedUnits);
        var customerUnitRec2 = record.load({
          type: "customrecord_az_cms_customerunit",
          id: recId,
          isDynamic: true
        });

        customerUnitRec2.setValue({
          fieldId: "custrecord_az_cms_cu_grosssuitearea",
          value: grossSuiteArea
        });
        customerUnitRec2.save({
          enableSourcing: true,
          ignoreMandatoryFields: true,
        });

      }

      /******************************************** */


      var unit = customerUnitRec.getValue({
        fieldId: "custrecord_az_cms_cu_unit",
      });

      var customer = customerUnitRec.getValue({
        fieldId: "custrecord_az_cms_cu_customer",
      });

      //Search for all non working days
      var customerUnitSearch = search
        .create({
          type: "customrecord_az_cms_customerunit",
          filters: [
            ["custrecord_az_cms_cu_unit", search.Operator.IS, unit],
            "AND",
            ["custrecord_az_cms_cu_type", search.Operator.IS, RecCustomerUnitType],
            "AND",
            ["custrecord_az_cms_cu_current", search.Operator.IS, true],
          ],
          columns: ["internalid"],
        })
        .run();
      var customerUnitSearchRange = customerUnitSearch.getRange({
        start: 0,
        end: 1000,
      });
      if (customerUnitSearchRange.length <= 0) {
        var unitRec = record.load({
          type: "customrecord_az_cms_unit",
          id: unit,
          isDynamic: true,
        });


        // Added 19-10-2023 

        if (RecCustomerUnitType == 1) { // owner 
          unitRec.setValue({
            fieldId: "custrecord_az_cms_unit_currentowner",
            value: null,
          });

        }

        else if (RecCustomerUnitType == 2) { // tenant

          unitRec.setValue({
            fieldId: "custrecord_az_cms_unit_currenttenant",
            value: null,
          });

        }


        unitRec.save({
          enableSourcing: true,
          ignoreMandatoryFields: true,
        });
        var suiteletUrl = url.resolveScript({
          scriptId: "customscript_az_cms_sl_trigger_ue",
          deploymentId: "customdeploy_az_cms_sl_trigger_ue",
          returnExternalUrl: true,
        });
        var response = https.post({
          url: suiteletUrl,
          body: {
            rec_id: unit,
            rec_type: "customrecord_az_cms_unit",
          },
        });
      } else {
        if (currentCheckBox == "T" || currentCheckBox == true) {
          for (var i = 0; i < customerUnitSearchRange.length; i++) {
            var customerUnitId = customerUnitSearchRange[i].getValue({
              name: "internalid",
            });

            if (customerUnitId != recId) {
              var customerUnitRec = record.load({
                type: "customrecord_az_cms_customerunit",
                id: customerUnitId,
                isDynamic: true,
              });

              customerUnitRec.setValue({
                fieldId: "custrecord_az_cms_cu_current",
                value: false,
              });
              customerUnitRec.save({
                enableSourcing: true,
                ignoreMandatoryFields: true,
              });
              var suiteletUrl = url.resolveScript({
                scriptId: "customscript_az_cms_sl_trigger_ue",
                deploymentId: "customdeploy_az_cms_sl_trigger_ue",
                returnExternalUrl: true,
              });
              var response = https.post({
                url: suiteletUrl,
                body: {
                  rec_id: customerUnitId,
                  rec_type: "customrecord_az_cms_customerunit",
                },
              });

            } else if (customerUnitId == recId) {
              var unitRec = record.load({
                type: "customrecord_az_cms_unit",
                id: unit,
                isDynamic: true,
              });
              if (RecCustomerUnitType == 1) {
                unitRec.setValue({
                  fieldId: "custrecord_az_cms_unit_currentowner",
                  value: customer,
                });
                var unitRecId = unitRec.save({
                  enableSourcing: true,
                  ignoreMandatoryFields: true,
                });
                var suiteletUrl = url.resolveScript({
                  scriptId: "customscript_az_cms_sl_trigger_ue",
                  deploymentId: "customdeploy_az_cms_sl_trigger_ue",
                  returnExternalUrl: true,
                });
                var response = https.post({
                  url: suiteletUrl,
                  body: {
                    rec_id: unitRecId,
                    rec_type: "customrecord_az_cms_unit",
                  },
                });
              } else if (RecCustomerUnitType == 2) {
                unitRec.setValue({
                  fieldId: "custrecord_az_cms_unit_currenttenant",
                  value: customer,
                });
                var unitRecId = unitRec.save({
                  enableSourcing: true,
                  ignoreMandatoryFields: true,
                });
                var suiteletUrl = url.resolveScript({
                  scriptId: "customscript_az_cms_sl_trigger_ue",
                  deploymentId: "customdeploy_az_cms_sl_trigger_ue",
                  returnExternalUrl: true,
                });
                var response = https.post({
                  url: suiteletUrl,
                  body: {
                    rec_id: unitRecId,
                    rec_type: "customrecord_az_cms_unit",
                  },
                });
              }
            }
          }
        }
      }
    } catch (error) {
      log.debug("error", JSON.stringify(error));
    }
  }

  function calcGrossSuiteArea(relatedUnits) {

    try {

      var srch = search.create({
        type: 'customrecord_az_cms_unit',
        filters: ['internalid', search.Operator.ANYOF, relatedUnits],
        columns: ['custrecord_az_cms_unit_totalsaleablearea'],

      });

      var results = getAllResults(srch);

      var totalSuiteArea = 0;
      if (results != null && results != '') {

        for (var x = 0; x < results.length; x++) {

          var suiteArea = results[x].getValue('custrecord_az_cms_unit_totalsaleablearea');

          totalSuiteArea += parseFloat(suiteArea);

        }

        return totalSuiteArea;

      }

      else {

        return totalSuiteArea;
      }

    } catch (error) {

      log.debug({
        title: 'error in calc suite area',
        details: JSON.stringify(error)
      });

    }


  }

  // search for more than 1000 records 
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

  return {
    afterSubmit: afterSubmit,
  };
});
