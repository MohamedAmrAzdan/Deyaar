/**
 *@NApiVersion 2.1
 *@NScriptType UserEventScript
 */
define(['N/record','N/search','N/https','N/file', 'N/query'], function(record,search,https,file, query) {

    const afterSubmit=(context)=>{
        try {
            if (context.type === context.UserEventType.CREATE ) {

                const serviceRequestRecord = context.newRecord;

                const body = PostRequestBody(serviceRequestRecord);

                const responseBody = postFacilio(body);

                const facilioId = responseBody.data.serviceRequest.id;

                const srID = setFacilioId(facilioId, serviceRequestRecord.id);
                log.debug('Service request created in Facilio:',`NetSuite ID: ${srID}, Facilio ID: ${facilioId}`);

            }else if(context.type === context.UserEventType.EDIT){
                const newRecord = context.newRecord;  
                const oldRecord = context.oldRecord;  
                const srID = newRecord.id;
        
                const SRFacilioId = newRecord.getValue({ fieldId: 'custevent_az_cms_sr_facilioid' });


                const titleField = isFieldUpdated(oldRecord, newRecord,  'title');
                const messageField = isFieldUpdated(oldRecord, newRecord,  'incomingmessage');
                const statusField = isFieldUpdated(oldRecord, newRecord,  'status'); 
                const typeField = isFieldUpdated(oldRecord, newRecord,  'category'); 


                let ReOpened = statusField.isUpdated && parseInt(statusField.cuurrentValue) === 4 ? true : false;

                if(titleField.isUpdated || messageField.isUpdated || ReOpened || typeField.isUpdated ){

                    const facilioTypeId = getFacilioTypeId(typeField.cuurrentValue);
                    const title = titleField.cuurrentValue;
                    const message = messageField.cuurrentValue;
                    const reopenReason = "";
                    const resourceId = getResourceId(newRecord.id);

                    const body = editRequestBody(facilioTypeId, title, message, SRFacilioId, ReOpened, reopenReason, resourceId)
                    const editResponse = editSR(body, SRFacilioId);

                    editResponse && (parseInt(editResponse.code) === 0) ? 
                    log.debug('Service request updated in Facilio:',`NetSuite ID: ${srID}, Facilio ID: ${SRFacilioId}`):
                    log.debug('Failed to Update Service request in Facilio ',`Error message: ${editResponse.message}`) ;
                }              
            }
        } catch (errorAfterSubmit) {
            log.debug('errorAfterSubmit',errorAfterSubmit)
        }
    }

      /************************************ Create SR to Facilio *******************************/ 
    const PostRequestBody=(serviceRequestRecord)=>{
        try {
                const subject = serviceRequestRecord.getValue('title');
                const description = serviceRequestRecord.getValue('incomingmessage');
                const reportedDate = new Date().getTime();
                const serviceRequestId = serviceRequestRecord.id;
                const attachments = getFileFromServiceRequest(serviceRequestId);
                const servicerequestsattachments = uploadAttachmentsToFacilio(attachments);
                const customerId = serviceRequestRecord.getValue('company');
                const customrData = getCustomerData(customerId);

                const requesterEmail = serviceRequestRecord.getValue('email');

                const buildingId = serviceRequestRecord.getValue('custevent_az_cms_building');
                const siteId = getSiteId(buildingId);

                const typeId = serviceRequestRecord.getValue('category');
                const serviceRequestType = getFacilioTypeId(typeId);

                const resourceId = getResourceId(serviceRequestRecord.id);

                const body = {
                    data:{
                        subject:subject,
                        description: description,
                        siteId: siteId,
                        service_request_type_serviceRequest: {
                            id:serviceRequestType
                        },
                        resource:{
                            id:resourceId
                        },
                        reportedDate:reportedDate,
                        netsuite_sr_id_serviceRequest:serviceRequestId,
                        dcm_tenant_serviceRequest:customrData.name,
                        dcm_tenant_email_serviceRequest:customrData.email,
                        dcm_tenant_contact_number_serviceRequest:customrData.phone,
                        dcm_tenant_alternate_contact_number_serviceRequest:customrData.altphone,
                       // requesteremail:requesterEmail,
                        engineer_serviceRequest:null,
                        servicerequestsattachments:servicerequestsattachments,
                    },
                    moduleName: "serviceRequest"
                };
                log.debug('Post body:',body)

            return body;
        } catch (error) {
            log.debug('errorPostRequestBody',error)

        }
    }
    const postFacilio=(requestBody)=>{
        try {
            const createSRConfig = GetConfiguration(1);// 1 for create sr

            const apiKey = createSRConfig.key; 
            const apiUrl = createSRConfig.url;
            const headers = {
                'Content-Type': 'application/json',
                'x-api-key': apiKey,
                'x-version':'revive'  // Custom header format
            };
            const response = https.post({
                url: apiUrl,
                headers: headers,
                body: JSON.stringify(requestBody)
            });
            log.debug('post Facilio response',JSON.parse(response.body))
            return JSON.parse(response.body);
        } catch (error) {
            log.debug('errorpostFacilio',error)

        }
    }
    const uploadAttachmentsToFacilio=(attachments)=>{
        try {
            const servicerequestsattachments = [];
            for (let i = 0; i < attachments.length; i++) {
                const fileObj =attachments[i];
                const fileName = fileObj.name;
                const fileType = fileObj.fileType;
                const fileContents = fileObj.getContents();

                const responseBody = PostFiles(fileName,fileContents,fileType);
                const fileId = Object.values(responseBody.attachmentObj)[0];
                const createdTime = responseBody.createdTime;

                const attachment = {
                    fileId: fileId, 
                    createdTime: createdTime
                }
                servicerequestsattachments.push(attachment);
            }
            log.debug('Attacchments:',servicerequestsattachments)

            return servicerequestsattachments;
        } catch (error) {
            log.debug('errorUploadAttachmentsToFacilio',error)

        }
    }
    function PostFiles(fileName, fileContents, fileType) {
        try {
            const uploadFilesSRConfig = GetConfiguration(4);// 1 for uploadFiles sr
            const apiKey = uploadFilesSRConfig.key; 
            const apiUrl = uploadFilesSRConfig.url;
    
            // Define the boundary
            var boundary = 'WebKitFormBoundary7MA4YWxkTrZu0gW';
    
            // Build the body manually
            const body = [];
            body.push('--' + boundary);
            body.push('Content-Disposition: form-data; name="files"; filename="' + fileName + '"');
            body.push('Content-Type: ' + fileType);
            body.push(''); // Empty line separates headers from content
            body.push(fileContents);
            body.push('--' + boundary + '--');
            body.push(''); // Final boundary must end with CRLF
    
            // Serialize the body
            const serializedBody = body.join('\r\n');
    
            // Headers
            const headerObj = {
                'Content-Type': 'multipart/form-data; boundary=' + boundary,
                'x-api-key': apiKey,
                'Content-Length': serializedBody.length // Optional, remove if server doesn't require
            };
    
            // Send the POST request
            const response = https.post({
                url: apiUrl, // Replace with the target API endpoint
                body: serializedBody,
                headers: headerObj
            });
    
            log.debug('Response', response.body);
            const responseBody = JSON.parse(response.body);
            const obj = responseBody['data'];

            return {
                attachmentObj: obj.attachments,
                createdTime: new Date().getTime()
            };

        } catch (e) {
            log.error('Error', e);
        }
    }

      /************************************ Edit SR to Facilio *******************************/ 
    const editRequestBody=(facilioTypeId, title, message, SRFacilioId, ReOpened, reOpenReson, resourceId)=>{
        try {

            const body = {
                "id":SRFacilioId, 
                "data": { 
                "subject": title, 
                "description": message, 
                "resource": {
                    "id": resourceId
                },
                "service_request_type_serviceRequest": {
                    "id": facilioTypeId
                },
                "is_re_opened_serviceRequest":ReOpened,
                "re_open_reason_serviceRequest":reOpenReson,
                "id": SRFacilioId, 
                }, 
                "moduleName": "serviceRequest" 
            }
            log.debug('Edit body:',body)
            return body;
        } catch (error) {
            log.debug('erroreditRequestBody',error)

        }
    }
    const editSR=(body, SRFacilioId)=>{
        try {
            const updateSRConfig = GetConfiguration(2);// 1 for create sr

            const apiKey = updateSRConfig.key; 
            const apiUrl = updateSRConfig.url + SRFacilioId;

            const headers = {
                'Content-Type': 'application/json',
                'x-api-key': apiKey,
                'x-version':'revive'
            };
            const response = https.post({
                url: apiUrl,
                headers: headers,
                body: JSON.stringify(body)
            });
            log.debug('edit response body',JSON.parse(response.body))

            return JSON.parse(response.body);
        } catch (error) {
            log.debug('erroreditSR',error)

        }
    }

      /************************************ Helper Functions *******************************/ 
    const setFacilioId=(facilioId,serviceRequestId)=>{
        try {
            const serviceRequestRec = record.load({
                type:'supportcase',
                id:serviceRequestId,
                isDynamic:true
            });
            serviceRequestRec.setValue('custevent_az_cms_sr_facilioid',facilioId);
            const id = serviceRequestRec.save();
            return id;
        } catch (error) {
            log.debug('errorsetFacilioId',error)

        }
    }
    const getCustomerData=(customerId)=>{
        try {
            const customerSearch = search.create({
                type: record.Type.CUSTOMER,
                filters:[
                    ['internalid', 'is', customerId]
                ],
                columns:[
                    'custentity19','email','phone','altphone'
                ]
            }).run().getRange(0,1)[0];

           const customerData = {
            name:customerSearch.getValue('custentity19'),
            email:customerSearch.getValue('email'),
            altphone:customerSearch.getValue('altphone'),
            phone:customerSearch.getValue('phone'),
            }
            log.debug('customerData',customerData)

            return customerData;


        } catch (errorGetCustomerData) {
            log.debug('errorGetCustomerData',errorGetCustomerData)

        }
    }
    const getSiteId = (buildingId) =>{
        try {
            log.debug(' building ID:', buildingId); // Log if no records are found

            const buildingSearch = search.create({
                type: 'customrecord_az_cms_building',
                filters:[
                    ['internalid', 'is', buildingId]
                ],
                columns:[
                    { name: 'custrecord_az_cms_faciliositeid', join: 'custrecord_az_cms_building_community', label: 'Facilio ID' }
                ]
            }).run().getRange(0,1);

            const building = buildingSearch[0]
            const siteId = building.getValue({ name: 'custrecord_az_cms_faciliositeid', join: 'custrecord_az_cms_building_community' });
            log.debug('BuildingId', buildingSearch[0].getValue('custrecord_az_cms_building_community')); // Log the result to see if any records are found
            log.debug('siteId',siteId)

            return siteId;
        } catch (errorgetSiteId) {
            log.debug('errorgetSiteId',errorgetSiteId)

        }
    }
    const getFacilioTypeId=(internalId)=>{
        const internalToFacilioMap = {
            14: 555904,
            31: 555905,
            32: 555906,
            10: 555907,
            36: 555908,
            38: 555909,
            39: 555910,
            43: 555911,
            46: 555912,
            48: 555913,
            25: 555914,
            54: 555915,
            56: 555916,
            16: 555917,
            17: 555918,
            57: 555919,
            59: 555920,
            60: 555921,
            61: 555922
        };
        return internalToFacilioMap[internalId] || null; // Return null if not found
    }
    const isFieldUpdated=(oldRecord, newRecord, fieldId)=>{
        try {

            const newValue = newRecord.getValue({ fieldId: fieldId });
            const oldValue = oldRecord.getValue({ fieldId: fieldId });

            const isFieldUpdated = newValue!==oldValue ? true : false;
            
            if(isFieldUpdated){
                log.debug('Field Value Changed','Field "' + fieldId + '" changed from ' + oldValue + ' to ' + newValue);
                return {isUpdated: true, cuurrentValue: newValue};
            }

            return {isUpdated: false, cuurrentValue: newValue};

        } catch (errorisFieldUpdatedv) {
            log.debug('errorisFieldUpdatedv',errorisFieldUpdatedv)
        }
    }
    function getFileFromServiceRequest(serviceRequestId) {
        try {
            // Search for files attached to the Service Request record
            var fileSearch = search.create({
                type: 'supportcase',
                filters: [
                    ['internalid', 'is', serviceRequestId],'and',
                    [ 'file.isavailable', 'is', true]
                ],
                columns: [search.createColumn({ name: 'internalid', join: 'file' })]
            });

            // Run the search and retrieve the file ID
            var fileResult = fileSearch.run().getRange({ start: 0, end: 1 });

            const files=[]
            if (fileResult.length > 0) {
                var fileId = fileResult[0].getValue({ name: 'internalid', join: 'file' });
                // Load the file using the file ID
                var fileObj = file.load({ id: fileId });

                // Log file details
                log.debug('File Name', fileObj.name);
                log.debug('File URL', fileObj.url); // URL for direct access
                log.debug('File Contents', fileObj.getContents()); // Binary contents of the file
                files.push(fileObj)
            } else {
                log.error('No Attachments Found', 'No files found for the provided Service Request.');
            }
            return files;

        } catch (e) {
            log.error('Error Retrieving File', e);
        }
    }
    function getResourceId(customerUnitId) {
        try {
            log.debug('customerUnitId', customerUnitId);
            const SearchResult = search.create({
                type: 'customrecord_az_cms_customerunit',
                filters: [
                    ['internalid', 'is', customerUnitId]
                ],
                columns: [search.createColumn({ name: 'internalid'}),
                'custrecord_az_cms_cu_unit.custrecord_az_cms_faciliounitrefernce']
            }).run().getRange({ start: 0, end: 1 });

            log.debug('SearchResult', SearchResult);

            if (SearchResult.length > 0) {
                const resourceId = SearchResult[0].getValue('custrecord_az_cms_cu_unit.custrecord_az_cms_faciliounitrefernce');

                log.debug('resource', resourceId);
                return resourceId;

            } else {
                log.error('No Resource Id Found', 'No resource Id for the provided Service Request.');
                return 0;
            }


        } catch (e) {
            log.error('Error get resourc Id', e);
        }
    }

    const GetConfiguration=(internalId)=>{
        try {
            const customrecordAzDcmFacilioConfigrationSearchColName = search.createColumn({ name: 'name', sort: search.Sort.ASC });
            const customrecordAzDcmFacilioConfigrationSearchColUrl = search.createColumn({ name: 'custrecord_az_dmc_facilio_config_url' });
            const customrecordAzDcmFacilioConfigrationSearchColAPIKey = search.createColumn({ name: 'custrecord_az_dcm_facilio_config_key' });
            const customrecordAzDcmFacilioConfigrationSearchColInternalId = search.createColumn({ name: 'internalid' });
            
            const searchResult = search.create({
                type: 'customrecord_az_dcm_facilio_configration',
                filters: ['internalid','is',internalId],
                columns: [
                    customrecordAzDcmFacilioConfigrationSearchColName,
                    customrecordAzDcmFacilioConfigrationSearchColUrl,
                    customrecordAzDcmFacilioConfigrationSearchColAPIKey,
                    customrecordAzDcmFacilioConfigrationSearchColInternalId,
                ],
            }).run().getRange(0,1)[0];

            const config = {
                name:searchResult.getValue('name'),
                id:internalId,
                url:searchResult.getValue('custrecord_az_dmc_facilio_config_url'),
                key:searchResult.getValue('custrecord_az_dcm_facilio_config_key'),
            }
            log.debug('config', config)

            return config;
        } catch (errorGetConfiguration) {
            log.debug('errorGetConfiguration',errorGetConfiguration)
        }
    }
   
    return {
        afterSubmit: afterSubmit
    }
});
