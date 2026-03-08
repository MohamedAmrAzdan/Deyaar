/**
 *@NApiVersion 2.1
 *@NScriptType Restlet
 */
 define(['N/https','N/search', 'N/file', 'N/log', 'N/encode','N/record'], function(https,search, file, log, encode,record) {

    const _get=(context)=> {
        try {
            const moveOutId = context.moveOutId;
            const customerId = context.customerId;
            let statusFilter = context.statusFilter;
            const dateFrom = context.dateFrom;
            let dateTo = context.dateTo;
            const language = context.language;
            const pageSize = context.pageSize;

            let response = {};
            statusFilter = statusFilter? getStatusId(statusFilter):null;
            log.debug('statusFilter',statusFilter)

            if(statusFilter=== 10){
                return createErrorResponse(400,'status not valid');
            }

            if((! moveOutId && ! customerId)||!language){
                return createErrorResponse(400,'Missing Parameters');
            }
            
            if (customerId) {
               let moveOutRequests = getMoveOutRequestsByCustomer(customerId,dateFrom,dateTo,statusFilter)
                moveOutRequests = pageSize? moveOutRequests.slice(0,pageSize) : moveOutRequests;
                if(moveOutRequests.length > 0) return createSuccessResponse(200,moveOutRequests);
                return createErrorResponse(404, 'move out requests Not found');
            }
           
            const moveOutData = getMoveOutRequestData(moveOutId);
            const moveOutAttachments = getMoveOutFiles(moveOutId);
            const requestStatusChanges = searchSystemNotes(moveOutId);

            if(!moveOutData){
                return createErrorResponse(404, 'move out request: '+ moveOutId +' Not found');
            }
          
                response ={
                    status:200,
                 
                }
                return createSuccessResponse(200,{moveOutData, moveOutAttachments, statusChanges:requestStatusChanges});

        } catch (error_get) {
            log.debug('error_get',error_get)
            return createErrorResponse(500, 'Internal server error');
        }
    }
    const getStatusId =(status)=>{
        try {
            status = status? status.toUpperCase():0;
            if(status ==='PENDING'){
                return 1;
            }else if(status === 'PROCESSED'){
                return 2;
            }else if(status === 'COMPLETED'){
                return 4;
            }else if(status === 'CANCELED'){
                return 3;
            }else if(status === 'REJECTED'){
                return 5;
            }else{
                return 10;
            }
        } catch (errorgetStatusId) {
            log.debug('errorgetStatusId',errorgetStatusId)

        }
    }
    const getMoveOutRequestsByCustomer = (customerId,dateFrom,dateTo,statusFilter) => {
        try {
            const filters = [['custrecord_az_cms_mor_dcm_customer', 'is', customerId],];

            if (statusFilter) {
                filters.push('and',['custrecord_az_cms_mor_dcm_status', 'is', statusFilter],);
            }

            if (dateFrom || dateTo) {
                const startDate = dateFrom ? dateFrom + ' 12:00 am' : getTodayFormatted(new Date(1999, 1, 1));
                const endDate = dateTo ? dateTo + ' 11:59 pm' : getTodayFormatted(new Date());
                filters.push('and', ['created', 'within', startDate, endDate]);
            }
           
            const moveOutRequests = [];
            const moveOutRequestSearch = search.create({
                type: 'customrecord_az_cms_moveooutreqdcm',
                filters:filters,
                columns: [
                    'internalid',
                    search.createColumn({ name: 'created',sort: search.Sort.DESC }),

                    'custrecord_az_cms_mor_dcm_customerunit',
                    'custrecord_az_cms_mor_dcm_status',
                    'custrecord_az_cms_mor_dcm_date',
                    'custrecord_az_cms_mor_dcm_timeofmove',
                    'custrecord_az_cms_mor_dcm_building',
                    'custrecord_az_cms_mor_dcm_comments',
                    'created'
                ]
            });

            moveOutRequestSearch.run().each(result => {
                moveOutRequests.push({
                    id: result.getValue('internalid'),
                    customerUnit: result.getText('custrecord_az_cms_mor_dcm_customerunit'),
                    status: result.getText('custrecord_az_cms_mor_dcm_status'),
                    creationDate: result.getValue('created')
                });
                return true; // Continue to next result
            });

            return moveOutRequests;

        } catch (error) {
            log.error('Error retrieving move-out requests for customer', error);
        }
    };
    const getTodayFormatted = (date) => {
        try {
            log.debug('dategetTodayFormatted',date)

            const day = (date.getDate()).toString().padStart(2, '0');
            const month = (date.getMonth() + 1).toString().padStart(2, '0');
            const year = date.getFullYear();
            return `${day}/${month}/${year}`;
        } catch (errorgetTodayFormatted) {
            log.debug('errorgetTodayFormatted',errorgetTodayFormatted)
        }
    
    };
    const getMoveOutRequestData=(moveOutOd)=> {
        try {
              let moveOutSearch = search.create({
                type: 'customrecord_az_cms_moveooutreqdcm',
                filters: [['internalid', 'is', moveOutOd]
            ],
            columns:['custrecord_az_cms_mor_dcm_customerunit',
                'custrecord_az_cms_mor_dcm_status','custrecord_az_cms_mor_dcm_date',
                'custrecord_az_cms_mor_dcm_timeofmove','custrecord_az_cms_mor_dcm_building',
            'custrecord_az_cms_mor_dcm_companyname','custrecord_az_cms_mor_dcm_vehiclenumber','custrecord_az_cms_mor_dcm_comments']
            }).run().getRange(0, 1);

            if(moveOutSearch.length===0){
               return null;
            }else{

                moveOutSearch =moveOutSearch[0];
                const unit = moveOutSearch.getText('custrecord_az_cms_mor_dcm_customerunit');
                const building = moveOutSearch.getText('custrecord_az_cms_mor_dcm_building');
                const moveOutStatus = moveOutSearch.getText('custrecord_az_cms_mor_dcm_status');
                const moveOutStatusV = moveOutSearch.getValue('custrecord_az_cms_mor_dcm_status');

                const moveOutDate = moveOutSearch.getValue('custrecord_az_cms_mor_dcm_date');
                const moveOutTime = moveOutSearch.getValue('custrecord_az_cms_mor_dcm_timeofmove');
                const comments = moveOutSearch.getValue('custrecord_az_cms_mor_dcm_comments');
                const vehicleNumber = moveOutSearch.getValue('custrecord_az_cms_mor_dcm_vehiclenumber');
                const companyName = moveOutSearch.getValue('custrecord_az_cms_mor_dcm_companyname');

                const enableCancel = moveOutStatusV==1 ? true:false;
                const response = {
                    unit:unit,
                    building:building,
                    moveOutDate:moveOutDate,
                    enableCancel:enableCancel,
                    moveOutTime:moveOutTime,
                    moveOutStatus:moveOutStatus,
                    comments:comments,
                    companyName:companyName,
                    vehicleNumber:vehicleNumber
                }
                return response;
            }
        } catch (errorgetMoveOutRequestData) {
            log.debug('errorgetMoveOutRequestData',errorgetMoveOutRequestData);
        }
    }
    const getMoveOutFiles = (moveOutId)=>{
        try {
            const attachments = [];
            const searchResult = search.create({
                type: 'customrecord_az_cms_attachments', // Replace with your actual attachment record type
                filters: [
                    ['custrecord_az_cms_attachment_movoutreq', 'is', moveOutId],'and',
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
                    name: fileName, 
                    attachmentType: searchResult[i].getValue('custrecord_az_cms_attach_document'),
                    // Using the extracted file name
                    fileType: fileExtension,  // Using the mapped file type
                    contents: JSON.parse(AWSresponse.body).signedUrl,
                    attachmentType:attachmentType,
                    issueDate:issueDate,
                    expiryDate:expiryDate
                }
                attachments.push(myFile);
            }
            return attachments;


        } catch (errorgetMoveOutFiles) {
            log.debug('errorgetMoveOutFiles',errorgetMoveOutFiles);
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

    // Helper function to extract the file extension from the file name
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

   
    // Helper function to map the file extension to NetSuite file types
  
    const searchSystemNotes = (move_request_id) => {
        try {
            let move_search = search.create({
                type: "customrecord_az_cms_moveooutreqdcm",
                filters: [["internalid", "is", move_request_id], "and",
                ['systemnotes.field', 'anyof', 'CUSTRECORD_AZ_CMS_MOR_DCM_STATUS']],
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

    const createSuccessResponse = (statusCode, data) => {
        return JSON.stringify({
            status: statusCode,
            success: true,
            data
        });
    };

    const createErrorResponse = (statusCode, errorMessage) => {
        return JSON.stringify({
            status: statusCode,
            success: false,
            error: errorMessage
        });
    };
    return {
        get: _get,
      
    }
});
