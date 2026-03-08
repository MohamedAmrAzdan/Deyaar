/**
 *@NApiVersion 2.1
 *@NScriptType UserEventScript
 */
 define(["N/record", "N/search"], function(record, search) {

    function beforeSubmit(context) {
        try {
            if(context.type === 'edit'){

                const oldGuestMoveInRec = context.oldRecord;// before edit
                const newGuestMoveInRec = context.newRecord;//after edit
                const guest_move_in_id = newGuestMoveInRec.id;

                const oldStatus = oldGuestMoveInRec.getValue("custrecord_az_cms_gmi_status");
                const newStatus = newGuestMoveInRec.getValue("custrecord_az_cms_gmi_status");

                log.debug('old status', oldStatus);
                log.debug('new status', newStatus);

                const applicantType = newGuestMoveInRec.getValue("custrecord_az_cms_gmi_applicant_type");
                log.debug('applicant type', applicantType);


                //only if the status changed to approved, and apllicant type is not holiday home
                if (oldStatus !== newStatus && parseInt(newStatus) === 2 && parseInt(applicantType) !== 3 ) {
                    const customer = generateCustomer(newGuestMoveInRec);
                    log.debug("customer", customer);

                    const customer_unit = customer? generateCustomerUnit(newGuestMoveInRec, customer) : '';
                    log.debug("customer_unit", customer_unit);

                    if(customer_unit) {
                        newGuestMoveInRec.setValue("custrecord_az_cms_gmi_customer_unit", customer_unit);
                        newGuestMoveInRec.setValue("custrecord_az_cms_gmi_customer", customer);
                        attachmentsUpdateProcess(customer, customer_unit, guest_move_in_id);
                        // let current_record_updated = updateGuestMoveIn(customer, customer_unit, guest_move_in_id);
                        // log.debug("current_record_updated", current_record_updated);
                    }
                }
            }
        } catch (err_afterSubmit) {
            log.debug("err_afterSubmit", err_afterSubmit)
        }
    }

    const generateCustomer = (guest_move_in_record) => {
        try {
            let first_name = guest_move_in_record.getValue("custrecord_az_cms_gmi_first_name");
            let last_name = guest_move_in_record.getValue("custrecord_az_cms_gmi_last_name");
            let customer_category = guest_move_in_record.getValue("custrecord_az_cms_gmi_customer_category");
            let applicant_type = guest_move_in_record.getValue("custrecord_az_cms_gmi_applicant_type");

            let email = guest_move_in_record.getValue("custrecord_az_cms_gmi_email");
            let phone = guest_move_in_record.getValue("custrecord_az_cms_gmi_phone");
            let address = guest_move_in_record.getValue("custrecord_az_cms_gmi_address");
            let country = guest_move_in_record.getValue("custrecord_az_cms_gmi_country");
            let city = guest_move_in_record.getValue("custrecord_az_cms_gmi_city");
            let po_box = guest_move_in_record.getValue("custrecord_az_cms_gmi_po_box");
            
            let eid = guest_move_in_record.getValue("custrecord_az_cms_gmi_eid");
            let eid_expiry_date = guest_move_in_record.getValue("custrecord_az_cms_gmi_eid_expiry");
            let passport_number = guest_move_in_record.getValue("custrecord_az_cms_gmi_passport");
            let passport_number_expiry_date = guest_move_in_record.getValue("custrecord_az_cms_gmi_passport_expiry");
            let trade_license = guest_move_in_record.getValue("custrecord_az_cms_gmi_trade_license");
            let trade_license_expiry_date = guest_move_in_record.getValue("custrecord_az_cms_gmi_trade_expiry");

            let building = guest_move_in_record.getValue("custrecord_az_cms_gmi_building");
            const subsidiaryID = getBuildingSearch(building).customer_profiles;

            let customer_data = {
                "first_name": first_name,
                "last_name": last_name,
                "customer_category": customer_category,
                "applicant_type": applicant_type,
                "email": email,
                "phone": phone,
                "address": address,
                "country": country,
                "city": city,
                "po_box": po_box,
                "eid": eid,
                "eid_expiry_date": eid_expiry_date,
                "passport_number": passport_number,
                "passport_number_expiry_date": passport_number_expiry_date,
                "trade_license": trade_license,
                "trade_license_expiry_date": trade_license_expiry_date,
                "subsidiaryID":subsidiaryID,
                "building":building
            }

            let customer_id = handleCustomerRecord(customer_data);

            return customer_id;
        } catch (err_generateCustomer) {
            log.debug("err_generateCustomer", err_generateCustomer)
        }
    }

    const getBuildingSearch=(building)=>{
        try {
            const customer_profiles = search.create({
                type: "customrecord_az_cms_building",
                filters: ["internalid", "is", building],
                columns: ["custrecord_az_cms_building_community",'custrecord__az_dcm_chiller_registration']
            }).run().getRange(0, 1);

            const object = {
                customer_profiles:customer_profiles[0].getValue('custrecord_az_cms_building_community'),
                isChiller:customer_profiles[0].getValue('custrecord__az_dcm_chiller_registration')
            }
            return object;
        } catch (errorGetBuildingSearch) {
            log.debug("errorGetBuildingSearch",errorGetBuildingSearch);
        }
    }

    const handleCustomerRecord=(customer_data)=>{
        try {
            const customer_profiles = search.create({
                type: "customer",
                filters: ["email", "is", customer_data.email],
                columns: ["internalid", "email"]
            }).run().getRange(0, 3);
            const customer_profiles_Count = customer_profiles.length;

            let customer_id;

            switch (customer_profiles_Count) {
                case 0:
                    customer_id = createCustomerRecord(customer_data);
                  break;
                case 1:
                    customer_id = addCustomerSubsidiary(customer_profiles[0].id,customer_data.subsidiaryID, customer_data.building)
                  break;
                default:
                    customer_id = null;
              }
              return customer_id;
        } catch (errorHandleCustomerRecord) {
            log.debug("errorHandleCustomerRecord", errorHandleCustomerRecord);

        }
    }

    const addCustomerSubsidiary=(customerId,subsidiaryID, buildingId)=>{
        try {

            const isChiller = getBuildingSearch(building).isChiller;
            const CustomerRecord = record.load({
                type: record.Type.CUSTOMER,
                id: customerId,
                isDynamic: true 
            });
          
            const subsidiariesCount = CustomerRecord.getLineCount({
                sublistId: 'submachine'
            });

            let isExist ;
            let isDMCExist ;
            let isNMSExist ;

            for (let i = 0; i < subsidiariesCount; i++) {
                const subsidiaryId = CustomerRecord.getSublistValue({
                    sublistId: 'submachine',
                    fieldId: 'subsidiary',
                    line: i
                });
                isDMCExist = parseInt(subsidiaryId) === 98;
                isNMSExist = parseInt(subsidiaryId) === 97;
                isExist = parseInt(subsidiaryId)  === parseInt(subsidiaryID);

            }

            (!isExist) ? NewSubsidiaryLine(CustomerRecord,subsidiaryID):log.debug('No subsidiaru building');
            (!isDMCExist) ? NewSubsidiaryLine(CustomerRecord,98):log.debug('No subsidiaru DCM');
            (!isNMSExist && isChiller) ? NewSubsidiaryLine(CustomerRecord,97):log.debug('No subsidiaru NMS');

          
            const CustomerRecordId = CustomerRecord.save({
                enableSourcing: true,
                ignoreMandatoryFields: true
            });
            return CustomerRecordId;

        } catch (errorAddCustomerSubsidiary) {
            log.debug("errorAddCustomerSubsidiary", errorAddCustomerSubsidiary);

            
        }
    }

    const NewSubsidiaryLine = (CustomerRecord,id)=>{
        try{
            CustomerRecord.selectNewLine({
                sublistId: 'submachine'
            });
            CustomerRecord.setCurrentSublistValue({
                sublistId: 'submachine',
                fieldId: 'subsidiary',
                value: id
            });
            CustomerRecord.commitLine({
                sublistId: 'submachine'
            });
        }catch (errorNewSubsidiaryLine){
            log.debug('errorNewSubsidiaryLine',errorNewSubsidiaryLine)
        }
    }

    const createCustomerRecord = (customer_data) => {
        try {
            let customer_record = record.create({
                type: "customer",
                isDynamic: true
            });

            customer_record.setValue("isperson", "F")
            customer_record.setValue("companyname", customer_data.first_name + " " + customer_data.last_name)
            customer_record.setValue("category", customer_data.customer_category)
            customer_record.setValue("custentity_az_cms_primarycustomertype", customer_data.applicant_type)

            customer_record.setValue("email", customer_data.email)
            customer_record.setValue("phone", customer_data.phone)

            customer_record.selectNewLine({
                sublistId: "addressbook",
            });

            let address_subrecord = customer_record.getCurrentSublistSubrecord({
                sublistId: "addressbook",
                fieldId: "addressbookaddress",
            });
    
            address_subrecord.setValue("addr1", customer_data.address);

            let country = customer_data.country;

            if (country == 65) {
                address_subrecord.setValue("country", "EG");
            } else if (country == 2) {
                address_subrecord.setValue("country", "AE");
            } else if (country == 230) {
                address_subrecord.setValue("country", "US");
            }

            address_subrecord.setValue("city", customer_data.city);
            address_subrecord.setValue("zip", customer_data.po_box);
        
            customer_record.commitLine({
            sublistId: "addressbook",
            });
            const isNMS = getBuildingSearch(customer_data.building).isChiller;
            NewSubsidiaryLine(customer_record,customer_data.subsidiaryID);
            NewSubsidiaryLine(customer_record,98);
            ( isNMS) ? NewSubsidiaryLine(customer_record,97):log.debug('No subsidiaru NMS');

            customer_record.setValue("custentity_az_cms_nationalidnumber", customer_data.eid)
            customer_record.setValue("custentity_az_cms_nationalidexpirydate", customer_data.eid_expiry_date)
            customer_record.setValue("custentity_az_cust_passportnumber", customer_data.passport_number)
            customer_record.setValue("custentity_az_cust_passportexpirydate", customer_data.passport_number_expiry_date)
            customer_record.setValue("custentity_az_cms_tradlicissuer", customer_data.trade_license)
            customer_record.setValue("custentity_az_tradelicexpirydate", customer_data.trade_license_expiry_date)

           // customer_record.setValue("giveaccess", true)
            customer_record.setValue("custentity_az_cms_enableportalaccess", true)

            let customer_id = customer_record.save({
                ignoreMandatoryFields: true,
                enableSourcing: true
            })

            return customer_id;

        } catch (err_craeteCustomerRecord) {
            log.debug("err_craeteCustomerRecord", err_craeteCustomerRecord)
        }
    }

    const generateCustomerUnit = (guest_move_in_record, customer) => {
        try {
            let type = guest_move_in_record.getValue("custrecord_az_cms_gmi_applicant_type")
            let building = guest_move_in_record.getValue("custrecord_az_cms_gmi_building")
            let unit = guest_move_in_record.getValue("custrecord_az_cms_gmi_master_unit")
            let start_date = guest_move_in_record.getValue("custrecord_az_cms_gmi_start_date")
            let end_date = guest_move_in_record.getValue("custrecord_az_cms_gmi_end_date")

            //start  and end date in case of owner
            start_date = type==1 ? new Date() : start_date;
            end_date = type==1 ? new Date(2099, 11, 31) : end_date;

            //get master unit name
            const unit_name = record.load({
                type: "customrecord_az_cms_unit", 
                id: unit
            }).getValue("name");
          
            let customer_unit_data = {
                "customer": customer,
                "unit_name":unit_name,
                "type": type,
                "building": building,
                "unit": unit,
                "start_date": start_date,
                "end_date": end_date
            }

            let customer_unit_id = createCustomerUnit(customer_unit_data);

            return customer_unit_id;
        } catch (err_generateCustomerUnit) {
            log.debug("err_generateCustomerUnit", err_generateCustomerUnit)
        }
    }

    const createCustomerUnit = (customer_unit_data) => {
        try {

          
            let customer_unit_record = record.create({
                type: "customrecord_az_cms_customerunit"
            });


            customer_unit_record.setValue("custrecord_az_cms_cu_customer", customer_unit_data.customer);
            customer_unit_record.setValue("custrecord_az_cms_cu_type", customer_unit_data.type);
            customer_unit_record.setValue("custrecord_az_cms_cu_building", customer_unit_data.building);
            customer_unit_record.setValue("custrecord_az_cms_cu_unit", customer_unit_data.unit);
            customer_unit_record.setValue("custrecord_az_cms_cu_startdate", customer_unit_data.start_date);
            customer_unit_record.setValue("custrecord_az_cms_cu_enddate", customer_unit_data.end_date);

            customer_unit_record.setValue("custrecord_az_cms_cu_current", true);//current checkBox to be check while creation
            customer_unit_record.setValue("name", customer_unit_data.unit_name);//set customer unit name as master unit name


            let customer_unit_id = customer_unit_record.save({
                enableSourcing: true,
                ignoreMandatoryFields: true
            })

            return customer_unit_id;
        } catch (err_createCustomerUnit) {
            log.debug("err_createCustomerUnit", err_createCustomerUnit)
        }
    }

    const attachmentsUpdateProcess = (customer, customer_unit, guest_move_in_id) => {
        try {
            let attachments = getAttahcments(guest_move_in_id);
            log.debug("attachments", attachments)

            for(let i = 0; i < attachments.length; i++)
            {
                let updated_attachment = updateAttachment(customer, customer_unit, attachments[i].id)
                log.debug("updated_attachment", updated_attachment)
            }
        } catch (err_attachmentsUpdateProcess) {
            log.debug("err_attachmentsUpdateProcess", err_attachmentsUpdateProcess)
        }
    }

    const updateGuestMoveIn = (customer, customer_unit, guest_move_in_id) => {
        try {
            let guest_move_in_loaded_record = record.load({
                type: "customrecord_az_cms_guest_move_in",
                id: guest_move_in_id,
                isDynamic: true
            });

            guest_move_in_loaded_record.setValue("custrecord_az_cms_gmi_customer_unit", customer_unit)
            guest_move_in_loaded_record.setValue("custrecord_az_cms_gmi_customer", customer);

            let updated_record = guest_move_in_loaded_record.save({
                 enableSourcing: true,
                ignoreMandatoryFields: true
             });

            return updated_record;
        } catch (err_updateGuestMoveIn) {
            log.debug("err_updateGuestMoveIn", err_updateGuestMoveIn)
        }
    }

    const getGuestMoveInId = (guest_move_in_email,guest_move_in_unit) => {
        try {
            let guest_move_in_search = search.create({
                type: "customrecord_az_cms_guest_move_in",
                filters:[
                            ["custrecord_az_cms_gmi_email", "is", guest_move_in_email],'AND',
                            ["custrecord_az_cms_gmi_master_unit","is",guest_move_in_unit]
                ]

            });

            let searchResult = guest_move_in_search.run().getRange(0, 10);

            if(searchResult.length != 0)
            {
                return searchResult[0].id;
            }
            else
            {
                return false;
            }
        } catch (err_getGuestMoveInId) {
            log.debug("err_getGuestMoveInId", err_getGuestMoveInId)
        }
    }

    const getAttahcments = (guest_move_in_id) => {
        try {
            let attachments_search = search.create({
                type: "customrecord_az_cms_attachments",
                filters: ["custrecord_az_cms_attach_guest_movein", "is", guest_move_in_id]
            })

            let searchResult = attachments_search.run().getRange(0, 999);

            if(searchResult.length != 0)
            {
                return searchResult;
            }
            else
            {
                return [];
            }
        } catch (err_getAttahcments) {
            log.debug("err_getAttahcments", err_getAttahcments)
        }
    }

    const updateAttachment = (customer, customer_unit, attachment_id) => {
        try {
            let attachment_record = record.load({
                type: "customrecord_az_cms_attachments",
                id: attachment_id
            });

            attachment_record.setValue("custrecord_az_cms_attach_customer", customer);
            attachment_record.setValue("custrecord_az_cms_attach_customerunit", customer_unit);

            let updated_attachment_id = attachment_record.save();

            return updated_attachment_id;
        } catch (err_updateAttachment) {
            log.debug("err_updateAttachment", err_updateAttachment)
        }
    }

    return {
        beforeSubmit: beforeSubmit

    }
});
