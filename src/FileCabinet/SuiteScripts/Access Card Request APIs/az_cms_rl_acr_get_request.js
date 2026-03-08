/**
 *@NApiVersion 2.1
 *@NScriptType Restlet
 */
 define(['N/https','N/search', 'N/file', 'N/log', 'N/encode','N/record'], function(https,search, file, log, encode,record) {

    const _get=(context)=> {
        try {
            const accesCardId = context.accesCardId;
            const customerId = context.customerId;
            let statusFilter = context.statusFilter;
            const dateFrom = context.dateFrom;
            const dateTo = context.dateTo;
            const pageSize = context.pageSize;
            const language = context.language;
            let response = {};
            
            if (!accesCardId && !customerId || !language) {
                return JSON.stringify({ errorMessage: 'Missing parameters', status: 400 });
            }
            statusFilter = statusFilter? getStatusId(statusFilter) : null;
            log.debug('statusFilter',statusFilter)

            if(statusFilter=== 5){
                response = {
                    status: 400,
                    message: "status not valid"
                };
                return JSON.stringify(response);
            }

            // Fetch access card requests with the filters
            if (customerId) {
                let accessCardRequests = getAccessCardRequests(customerId, statusFilter, dateFrom, dateTo);
                accessCardRequests = pageSize ? accessCardRequests.slice(0, pageSize) : accessCardRequests;
                response = {
                     status: 200, 
                     accessCardRequests:accessCardRequests
                     }
                
                return JSON.stringify(response);
            }
    
            log.debug('accesCardId',accesCardId)

           if(accesCardId){
            const accesCardData = getAccessCardRequestData(accesCardId);
            const accesCardAttachments = getAccessCardFiles(accesCardId);
            const requestStatusChanges = searchSystemNotes(accesCardId);
            if(!accesCardData)
            {
                  response = {
                    status:400,
                    message:accesCardId + 'accessCard not exist'
                }
                return JSON.stringify(response);
            }
            response ={
                status:200,
                accesCardData:accesCardData,
                accesCardAttachments:accesCardAttachments,
                statusGhanges:requestStatusChanges
            }
            return JSON.stringify(response);

           }
        
        } catch (error_get) {
            log.debug('error_get',error_get)
            response ={
                errorMessage: 'Internal server error',
                status: 500
            };
             return JSON.stringify(response);
        }
    }
    const getStatusId =(status)=>{
        try {
            status = status?status.toUpperCase():0;
            if(status ==='PENDING'){
                return 1;
            }else if(status === 'PROCESSED'){
                return 2;
            }else if(status === 'COMPLETED'){
                return 3;
            }else if(status === 'CANCELED'){
                return 4;
            }else{
                return 10;
            }
        } catch (errorgetStatusId) {
            log.debug('errorgetStatusId',errorgetStatusId)

        }
    }

    const getAccessCardRequests = (customerId, statusFilter, dateFrom, dateTo) => {
        try {
            const filters = [
                ['custrecord_az_cms_acr_customer', 'is', customerId]
            ];
    
            // Add status filter if provided
            if (statusFilter) {
                filters.push('and', ['custrecord_az_cms_acr_status', 'is', statusFilter]);
            }
    
            // Add date range filter if provided
            if (dateFrom || dateTo) {
                const startDate = dateFrom ? dateFrom + ' 12:00 am' : getTodayFormatted(new Date(1999, 1, 1));
                const endDate = dateTo ? dateTo + ' 11:59 pm' : getTodayFormatted(new Date());
                filters.push('and', ['created', 'within', startDate, endDate]);
            }
            
            const accessCardRequests = [];
            const accessCardRequestSearch = search.create({
                type: 'customrecord_az_cms_accesscardrequest',
                filters: filters,
                columns: [
                    'internalid',
                    search.createColumn({ name: 'created', sort: search.Sort.DESC }),
                    'custrecord_az_cms_acr_customerunit',
                    'custrecord_az_cms_acr_status',
                    'custrecord_az_cms_acr_type',
                    'custrecord_az_cms_ac_type',
                    'custrecord_az_cms_acr_remarks',
                    'custrecord_az_cms_acr_numberofcards',
                    'created'
                ]
            });
    
            accessCardRequestSearch.run().each(result => {
                accessCardRequests.push({
                    id: result.getValue('internalid'),
                    customerUnit: result.getText('custrecord_az_cms_acr_customerunit'),
                    status: result.getText('custrecord_az_cms_acr_status'),
                    createdDate: result.getValue('created')
                });
                return true; // Continue to next result
            });
    
            return accessCardRequests;
    
        } catch (error) {
            log.error('Error retrieving access card requests', error);
        }
    };
    
    const getTodayFormatted = (date) => {
        try {
            log.debug('dategetTodayFormatted',date)

            const day = (date.getMonth() + 1).toString().padStart(2, '0');
            const month = (date.getMonth() + 1).toString().padStart(2, '0');
            const year = date.getFullYear();
            return `${day}/${month}/${year}`;
        } catch (errorgetTodayFormatted) {
            log.debug('errorgetTodayFormatted',errorgetTodayFormatted)
        }
    
    };
    const accessCardVehicleDetails = (AccessCardId) => {
        try {
            let AccessCardSearch = search.create({
                type: 'customrecord_az_cms_ac_vehicledetails',
                filters: [['custrecord_az_cms_vehicle_accrd', 'is', AccessCardId]],
                columns: [
                    'custrecord_az_cms_vehicle_vhclregis',
                    'custrecord_az_cms_vehicle_vhclbrnd',
                    'custrecord_az_cms_vehicle_vhclclr'
                ]
            }).run().getRange(0, 100);
    
            // Array to store details for each vehicle
            let response = [];
    
            // Loop through each result and extract the vehicle details
            AccessCardSearch.forEach((result) => {
                let registrationNumber = result.getValue('custrecord_az_cms_vehicle_vhclregis');
                let brand = result.getValue('custrecord_az_cms_vehicle_vhclbrnd');
                let color = result.getValue('custrecord_az_cms_vehicle_vhclclr');
    
                response.push({
                    registrationNumber: registrationNumber,
                    brand: brand,
                    color: color
                });
            });
    
            return response;
    
        } catch (erroraccessCardVehicleDetails) {
            log.debug('erroraccessCardVehicleDetails', erroraccessCardVehicleDetails);
        }
    }
    const getAccessCardRequestData=(AccessCardId)=> {
        try {
              let AccessCardSearch = search.create({
                type: 'customrecord_az_cms_accesscardrequest',
                filters: [['internalid', 'is', AccessCardId]
            ],
            columns:['custrecord_az_cms_acr_customerunit',
                'custrecord_az_cms_acr_status','custrecord_az_cms_acr_type',
                'custrecord_az_cms_ac_type','custrecord_az_cms_acr_remarks','created',
                'custrecord_az_cms_acr_numberofcards'
            ]
            }).run().getRange(0, 1);

            if(AccessCardSearch.length===0){

                return  null;    
            }else{

                AccessCardSearch =AccessCardSearch[0];
                const unit = AccessCardSearch.getText('custrecord_az_cms_acr_customerunit');
                const accessCardStatus = AccessCardSearch.getText('custrecord_az_cms_acr_status');
                const accessCardStatusV = AccessCardSearch.getValue('custrecord_az_cms_acr_status');

                const typeOfRequuest = AccessCardSearch.getValue('custrecord_az_cms_acr_type');
                const typeOfRequuestText = AccessCardSearch.getText('custrecord_az_cms_acr_type');

                const reason = AccessCardSearch.getText('custrecord_az_cms_ac_type');
                const remark = AccessCardSearch.getValue('custrecord_az_cms_acr_remarks');
                const numberOfCards = AccessCardSearch.getValue('custrecord_az_cms_acr_numberofcards');
                const created = AccessCardSearch.getValue('created');
                let vehicledetails ={}
                if(typeOfRequuest == 1){
                    vehicledetails = accessCardVehicleDetails(AccessCardId);
                }
                const enableCancel = accessCardStatusV == 1? true: false;
                const response = {
                    unit:unit,
                    dateCreated:created,
                    enableCancel:enableCancel,
                    typeOfRequuest:typeOfRequuestText,
                    reason:reason,
                    numberOfCards:numberOfCards,
                    accessCardStatus:accessCardStatus,
                    remark:remark,
                    vehicledetails:vehicledetails
                }
                return response;
            }
        } catch (errorgetAccessCardRequests) {
            log.debug('errorgetAccessCardRequests',errorgetAccessCardRequests);
        }
    }
    const getAccessCardFiles = (AccessCardId)=>{
        try {
            const attachments = [];
            const searchResult = search.create({
                type: 'customrecord_az_cms_attachments', // Replace with your actual attachment record type
                filters: [
                    ['custrecord_az_cms_attach_accesscard', 'is', AccessCardId],'and',
                    ['custrecord_az_cms_attach_mandatory', 'is', true]
                ],
                columns: ['custrecord_az_cms_attach_document',"custrecord_az_cms_attach_hiddlink",'custrecord_az_cms_attach_issuedate','custrecord_az_cms_attach_expirydate']
            }).run().getRange(0, 100);

          
            for (let i = 0; i < searchResult.length; i++) {
                const attachmentId = searchResult[i].id;
                const issueDate = searchResult[i].getValue('custrecord_az_cms_attach_issuedate');
                const expiryDate = searchResult[i].getValue('custrecord_az_cms_attach_expirydate');
                const attachmentType = searchResult[i].getValue('custrecord_az_cms_attach_document');
                const attachmentName = searchResult[i].getText('custrecord_az_cms_attach_document');
                const attachmentFileLink = searchResult[i].getValue('custrecord_az_cms_attach_hiddlink');
                let url = 'https://uganvi6nfg.execute-api.eu-central-1.amazonaws.com/prod/generate-signed-url?s3Url='+attachmentFileLink;

                let headers = {
                'x-api-key': 'NGU4ZmQwNTYtOGNhOC00NTc0LTliZGMtMTE4NTg3OWE0NzMwLURleWFyLUNNU05HVTRabVF3TlRZdE9HTmhPQzAwTlRjMExUbGlaR010TVRFNE5UZzNPV0UwTnpNd0xVUmxlV0Z5TFVOTlV3PT0='
                };
    
            let AWSresponse = https.get({
                url: url,
                headers: headers
            });
              log.debug('attachmentFileLink',attachmentFileLink)
                const fileName = getFileNameFromUrl(attachmentFileLink);
                log.debug('File Name', fileName);

                const fileExtension = getFileTypeFromUrl(attachmentFileLink);
                
                log.debug('File Extension', fileExtension);
                
                // Step 3: Map the file extension to a NetSuite file type
              //  const nsFileType = mapFileType(fileExtension);

                const base64ContentFile = encode.convert({
                    string: AWSresponse.body,
                    inputEncoding: encode.Encoding.UTF_8,
                    outputEncoding: encode.Encoding.BASE_64
                });

              const myFile =  {
                    title:attachmentName,
                    name: fileName,  // Using the extracted file name
                    fileType: fileExtension,  // Using the mapped file type
                    contents: JSON.parse(AWSresponse.body).signedUrl,
                    attachmentType:attachmentType,
                    issueDate:issueDate,
                    expiryDate:expiryDate
                }
                if (attachmentType === "26") {
                    attachments.unshift(myFile);  // Add to the beginning of the array
                } else {
                    attachments.push(myFile);  // Add to the end of the array
                }
            }
            return attachments;


        } catch (errorgeAccessCardFiles) {
            log.debug('errorgeAccessCardFiles',errorgeAccessCardFiles);
        }
    }
    function getFileNameFromUrl(url) {
        // Extract the portion after the last '/' in the URL (which is the file name)
        let lastSlashIndex = url.lastIndexOf('/');
        let secondToLastSlashIndex = url.lastIndexOf('/', lastSlashIndex - 1);
    
        // Find the index of the last dot before the last slash
        let lastDotBeforeSlashIndex = url.lastIndexOf('.', lastSlashIndex);
    
        // Extract the substring between the second-to-last slash and the last dot
        let extractedValue = url.substring(secondToLastSlashIndex + 1, lastDotBeforeSlashIndex);
    
        return extractedValue;
    }
    function getFileTypeFromUrl(url) {
          // Find the index of the last slash and the last dot before the last slash
          let lastSlashIndex = url.lastIndexOf('/');
          let lastDotBeforeSlashIndex = url.lastIndexOf('.', lastSlashIndex);
      
          // Extract the part between the last dot before the slash and the last slash
          let fileTypeWithDetails = url.substring(lastDotBeforeSlashIndex + 1);
      
          // Extract the MIME type part: everything after the first dot in the fileTypeWithDetails
        //   let mimeTypeParts = fileTypeWithDetails.split('.').slice(1); // Split and take everything after the file extension
        //   let mimeType = mimeTypeParts.join('/');  // Join with '/' to format as MIME type
      
          // Return the MIME type if found, otherwise an empty string
          return fileTypeWithDetails ? fileTypeWithDetails : '';
    }
    const searchSystemNotes = (move_request_id) => {
        try {
            let move_search = search.create({
                type: "customrecord_az_cms_accesscardrequest",
                filters: [["internalid", "is", move_request_id], "and",
                ['systemnotes.field', 'anyof', 'CUSTRECORD_AZ_CMS_ACR_STATUS']],
                columns: [
                    search.createColumn({ name: 'date', join: 'systemnotes', sort: search.Sort.ASC }),
                    search.createColumn({ name: 'newvalue', join: 'systemnotes' }),
                    search.createColumn({ name: 'oldvalue', join: 'systemnotes' })
                ],
            });

            let searchResult = move_search.run().getRange(0, 1000);
            log.debug("searchResult", searchResult)
            if(searchResult.length != 0)
            {
                let notes_arr = [];
                for(let i = 0; i < searchResult.length; i++)
                {
                    notes_arr.push({
                        "date": searchResult[i].getValue({ name: 'date', join: 'systemnotes' }),
                        "newvalue": searchResult[i].getValue({ name: 'newvalue', join: 'systemnotes' }),
                        //"oldvalue": searchResult[i].getValue({ name: 'oldvalue', join: 'systemnotes' }),
                    })
                }
                return notes_arr;
            }
        } catch (err_searchSystemNotes) {
            log.debug("err_searchSystemNotes", err_searchSystemNotes)
        }
    }
    return {
        get: _get,
      
    }
});
