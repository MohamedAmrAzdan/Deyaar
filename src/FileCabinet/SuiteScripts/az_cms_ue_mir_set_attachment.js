/**
 *@NApiVersion 2.1
 *@NScriptType UserEventScript
 */
 define(["N/search", "N/record"], function (search, record) {
    function afterSubmit(context) {
        try {
            if (context.type === context.UserEventType.CREATE  ) {
                var data = {}
                var currentRecord = context.newRecord;
                var recId = currentRecord.id;
                var requestTypeId = 249
                data = getMasterData(currentRecord)
                data["recId"] = recId
                const customerType = data["applicantType"];
                const unitType = data["unitType"];
                var requiredDocs = getRequiredDocs(requestTypeId,  customerType, unitType)
                var attachments = generateDocuments(requiredDocs, data)

            }
        }
        catch (err) {
            log.debug('err', err)
        }
    }
    function getMasterData(currentRecord) {
        var customer = currentRecord.getValue({
            fieldId: "custrecord_az_cms_mir_customer",
        });
        var customerUnit = currentRecord.getValue({
            fieldId: "custrecord_az_cms_mir_customerunit",
        });
        var unit = currentRecord.getValue({
            fieldId: "custrecord_az_cms_mir_unit",
        });
        var unitRec = record.load({
            type: "customrecord_az_cms_unit",
            id: unit,
            isDynamic: true,
        });
        var unitType = unitRec.getValue({
            fieldId: "custrecord_az_cms_unit_type",
        });
        applicantType = currentRecord.getValue({
            fieldId: "custrecord_az_cms_mir_applicanttype",
        });
        var community = currentRecord.getValue({
            fieldId: "custrecord_az_cms_mir_community",
        });
        var building = currentRecord.getValue({
            fieldId: "custrecord_az_cms_mir_building",
        });
        return {
            customer: customer,
            customerUnit: customerUnit,
            unitType: unitType,
            applicantType: applicantType,
            community: community,
            building:building
        }
    }
    function getRequiredDocs(requestTypeId, customerType, unitType) {
        var requiredFilesSearch = search
            .create({
                type: "customrecord_az_cms_requireddocssetup",
                filters: [
                    [

                        "custrecord_az_cms_rds_requesttype",
                        search.Operator.IS,
                        requestTypeId,
                    ],
                    "and",
                    ["isinactive", search.Operator.IS, false],'and',
                    ['custrecord_az_cms_rds_unittype', 'anyof', unitType],
                    'and',
                    ['custrecord_az_cms_rds_customertype', 'anyof', customerType],
                ],
                columns: [
                    "internalid",
                    "name",
                    "custrecord_az_cms_rds_customertype",
                    "custrecord_az_cms_rds_unittype",
                    "custrecord_az_cms_rds_mandatory"
                ],
            }).run();
        var result = requiredFilesSearch.getRange(0, 999)
        return result
    }
    function generateDocuments(requiredDocs, data) {
        log.debug('requiredDocs', requiredDocs)
        for (var i = 0; i < requiredDocs.length; i++) {

            var dataFormat = {}
            dataFormat = data
            dataFormat["docId"] = requiredDocs[i].getValue('internalid')
            dataFormat["docName"] = requiredDocs[i].getValue('name')
            dataFormat["docCustType"] = requiredDocs[i].getValue('custrecord_az_cms_rds_customertype')
            // log.debug('["docCustType"]', dataFormat["docCustType"])
            dataFormat["docUnitType"] = requiredDocs[i].getValue('custrecord_az_cms_rds_unittype')
            // log.debug('dataFormat["docUnitType"]', dataFormat["docUnitType"])
            dataFormat["docMandatory"] = requiredDocs[i].getValue('custrecord_az_cms_rds_mandatory')

            log.debug('dataFormat["docCustType"]', dataFormat["docCustType"])
            log.debug('dataFormat["applicantType"]', dataFormat["applicantType"])
            log.debug('dataFormat["docCustType"].indexOf(dataFormat["applicantType"])', dataFormat["docCustType"].indexOf(dataFormat["applicantType"]))
            log.debug('dataFormat["docUnitType"]', dataFormat["docUnitType"])
            log.debug('data["unitType"]', data["unitType"])
            log.debug('dataFormat["docUnitType"].indexOf(data["unitType"]', dataFormat["docUnitType"].indexOf(data["unitType"]))
            if (dataFormat["docCustType"].indexOf(dataFormat["applicantType"]) != -1 && dataFormat["docUnitType"].indexOf(data["unitType"]) != -1) {
                createAttachment(dataFormat)
            }
        }
    }

    function createAttachment(data) {
        const buildingId = data["building"];

        const Chiller = isChiller(buildingId);
        const hasGas = isBuildingHasGas(buildingId);
        
        log.debug('buildindg, hasGas',buildingId + hasGas)
        log.debug('buildindg, Chiller',buildingId + Chiller)

        if(!Chiller && data["docId"] == 36) return false;
        if(!hasGas && data["docId"] == 46) return false;

        var attachmentRec = record.create({
            type: "customrecord_az_cms_attachments",
            isDynamic: true,
        });
        attachmentRec.setValue({
            fieldId: "custrecord_az_cms_attach_recordtype",
            value: 249,
        });
        attachmentRec.setValue({
            fieldId: "custrecord_az_cms_attach_document",
            value: data["docId"],
            ignoreFieldChange: true,
        });

        attachmentRec.setValue({
            fieldId: "custrecord_az_cms_attach_mandatory",
            value: data["docMandatory"],
            ignoreFieldChange: true,
        });
        attachmentRec.setValue({
            fieldId: "custrecord_az_cms_attach_moveinrequest",
            value: data["recId"]
        });


        attachmentRec.setValue({
            fieldId: "custrecord_az_cms_attach_customer",
            value: data["customer"],
            ignoreFieldChange: true,
        });
        attachmentRec.setValue({
            fieldId: "custrecord_az_cms_attach_status",
            value: 1,
            ignoreFieldChange: true,
        });

        attachmentRec.setValue({
            fieldId: "custrecord_az_cms_attach_community",
            value: data["community"],
            ignoreFieldChange: true,
        });
        attachmentRec.setValue({
            fieldId: "custrecord_az_cms_attach_customerunit",
            value: data["customerUnit"],
            ignoreFieldChange: true,
        });

        // attachmentRec.setValue({
        //     fieldId: "custrecord_az_cms_attach_moveoutrequest",
        //     value: data["recId"],
        //     ignoreFieldChange: true,
        // });

        var attachmentRecId = attachmentRec.save({
            ignoreMandatoryFields: true,
        });

        log.debug("attachmentRecId", attachmentRecId)
    }
    function isBuildingHasGas(buildingId){
        try {
          log.debug({
            title: 'buildingId',
            details: buildingId
          })
          var buildingSearch = search.create({
            type: "customrecord_az_cms_building",
            filters: [["internalid", search.Operator.IS, buildingId]],
            columns: ["custrecord_az_cms_building_gas_regist"],
          }).run();
      
          var resultSearchRange = buildingSearch.getRange( 0, 1000);
      
          if(resultSearchRange.length > 0){
            var gas = resultSearchRange[0].getValue('custrecord_az_cms_building_gas_regist');
            return gas;
          }
          return false;
        } catch (error) {
          log.debug({
            title: 'error in search building',
            details: JSON.stringify(error)
          });
        }
    }
    function isChiller(buildingId){
        try {
          log.debug({
            title: 'buildingId',
            details: buildingId
          })
          var buildingSearch = search.create({
            type: "customrecord_az_cms_building",
            filters: [["internalid", search.Operator.IS, buildingId]],
            columns: ["custrecord1758"],
          }).run();
      
          var resultSearchRange = buildingSearch.getRange( 0, 1000);
      
          if(resultSearchRange.length > 0){
            var gas = resultSearchRange[0].getValue('custrecord1758');
            return gas;
          }
          return false;
        } catch (error) {
          log.debug({
            title: 'error in search building',
            details: JSON.stringify(error)
          });
        }
    }
    return {
        afterSubmit: afterSubmit,
    };
});