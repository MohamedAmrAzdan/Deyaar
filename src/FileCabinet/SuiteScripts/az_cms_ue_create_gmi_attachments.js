/**
 *@NApiVersion 2.1
 *@NScriptType UserEventScript
 */
define(["N/record", "N/search"], function(record, search) {

    function afterSubmit(context) {
        try {
            let guest_move_in_record = context.newRecord;
            let type = context.type;
            // let guest_move_in_id = guest_move_in_record.id;

            if(context.type === context.UserEventType.CREATE)
            {
                let guest_move_in_data = getGuestMoveInData(guest_move_in_record);
                let required_doc_request_type = 249; // for Move in request
                let required_documents = getRequiredDocuments(required_doc_request_type);
                generateDocuments(guest_move_in_data, required_documents)

            }

        } catch (err_afterSubmit) {
            log.debug("err_afterSubmit", err_afterSubmit)
        }        
    }

    const getGuestMoveInData = (guest_move_in_record) => {
        try {
            let applicant_type = guest_move_in_record.getValue("custrecord_az_cms_gmi_applicant_type");
            let community = guest_move_in_record.getValue("custrecord_az_cms_gmi_community");
            let master_unit = guest_move_in_record.getValue("custrecord_az_cms_gmi_master_unit");
            let building = guest_move_in_record.getValue("custrecord_az_cms_gmi_building");

            let master_unit_record = record.load({
                type: "customrecord_az_cms_unit",
                id: master_unit
            });

            let master_unit_type = master_unit_record.getValue("custrecord_az_cms_unit_type");

            return {
                "id": guest_move_in_record.id,
                "applicant_type": applicant_type,
                "community": community,
                "master_unit_type": master_unit_type,
                "building":building
            }
        } catch (err_getGuestMoveInData) {
            log.debug("err_getGuestMoveInData", err_getGuestMoveInData)
        }
    }

    const getRequiredDocuments = (required_doc_request_type) => {
        try {
            let documents_search = search.create({
                type: "customrecord_az_cms_requireddocssetup",
                filters: [
                    ["custrecord_az_cms_rds_requesttype", "is", required_doc_request_type], "and",
                    ["isinactive", "is", false]
                ],
                columns: [
                    "name", "custrecord_az_cms_rds_customertype", "custrecord_az_cms_rds_unittype", "custrecord_az_cms_rds_mandatory"
                ],
            });

            let searchResult = documents_search.run().getRange(0, 999);

            if(searchResult.length != 0)
            {
                let documents_arr = [];
                for(let i = 0; i < searchResult.length; i++)
                {
                    documents_arr.push({
                        "id": searchResult[i].id,
                        "name": searchResult[i].getValue("name"),
                        "customer_type": searchResult[i].getValue("custrecord_az_cms_rds_customertype"),
                        "unit_type": searchResult[i].getValue("custrecord_az_cms_rds_unittype"),
                        "mandatory": searchResult[i].getValue("custrecord_az_cms_rds_mandatory"),
                    })
                }

                return documents_arr;
            }
            else
            {
                return false;
            }

        } catch (err_getRequiredDocuments) {
            log.debug("err_getRequiredDocuments", err_getRequiredDocuments)
        }
    }

    const generateDocuments = (guest_move_in_data, required_documents) => {
        try {
            for(let i = 0; i < required_documents.length; i++)
            {

                let doc_applicant_types = required_documents[i].customer_type;
                let doc_unit_types = required_documents[i].unit_type;

                let guest_applicant_type = guest_move_in_data.applicant_type;
                let guest_unit_type = guest_move_in_data.master_unit_type;

                if(doc_applicant_types.indexOf(guest_applicant_type) != -1 && doc_unit_types.indexOf(guest_unit_type) != -1)
                {
                    createAttachments(guest_move_in_data, required_documents[i])
                }
            }
        } catch (err_generateDocuments) {
            log.debug("err_generateDocuments", err_generateDocuments)
        }
    }

    const createAttachments = (guest_move_in_data, required_documents) => {
        try {
            const buildingId = guest_move_in_data["building"];

                const Chiller = isChiller(buildingId);
                const hasGas = isBuildingHasGas(buildingId);
                
                log.debug('buildindg, hasGas',buildingId + hasGas)
                log.debug('buildindg, Chiller',buildingId + Chiller)

                if(!Chiller && required_documents.id == 36) return false;
                if(!hasGas && required_documents.id == 46) return false;
            let attachment_record = record.create({
                type: "customrecord_az_cms_attachments"
            });

            attachment_record.setValue("custrecord_az_cms_attach_document", required_documents.id);
            attachment_record.setValue("custrecord_az_cms_attach_mandatory", required_documents.mandatory);

            // attachment_record.setValue("custrecord_az_cms_attach_community", guest_move_in_data.community);
            attachment_record.setValue("custrecord_az_cms_attach_recordtype", 249);
            attachment_record.setValue("custrecord_az_cms_attach_guest_movein", guest_move_in_data.id);

            let created_attachemnt = attachment_record.save({
                ignoreMandatoryFields: true
            })

            log.debug("created_attachemnt", "created_attachemnt " + created_attachemnt);
        } catch (err_createAttachments) {
            log.debug("err_createAttachments", err_createAttachments)
        }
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
            columns: ["custrecord__az_dcm_chiller_registration"],
          }).run();
      
          var resultSearchRange = buildingSearch.getRange( 0, 1000);
      
          if(resultSearchRange.length > 0){
            var gas = resultSearchRange[0].getValue('custrecord__az_dcm_chiller_registration');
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
        afterSubmit: afterSubmit
    }
});
