/**
 *@NApiVersion 2.1
 *@NScriptType Restlet
 */
 define(['N/search', 'N/record', 'N/https', 'N/log'], function(search, record, https, log) {

    const _post = (context) => {
        let response = {};
        try {
            const accessCardId = context.accessCardId;
            const files = context.files;
            const language = context.language;
            log.debug('moveOutId', accessCardId);
            log.debug('files', files);

            if (!accessCardId || !files||!language) {
                response = {
                    errorMessage: 'Missing parameters: access cardid, files, and language',
                    success:false,
                    status: 400
                };
                return JSON.stringify(response);

            } else {
                const accessCardIsExist = searchAccessCard(accessCardId);

                if(!accessCardIsExist){
                    response={
                        status:404,
                        success:false,
                        errorMessag :'access card: ' + accessCardId +' not exist or canceled'
                    }
                    return JSON.stringify(response);
                }
                let processedFiles = [];

                for (let i = 0; i < files.length; i++) {
                    const file = files[i];
                    const attachmentTypeId = file.attachmentType; // Extract the attachment type ID
                    log.debug('attachmentType', attachmentTypeId)


                    // Handle the file upload and save the result in processedFiles array
                    let uploadResponse = uploadFile(file, accessCardId,attachmentTypeId);

                    // Collect the response for each file
                    if(uploadResponse) {processedFiles.push(uploadResponse);} 

                }
                submitMoveIn(accessCardId)
                response = {
                    status: 200,
                    success:true,
                    message: 'Files processed successfully',
                    details: processedFiles
                };
                return JSON.stringify(response);

            }
        } catch (error_post) {
            log.error('error_post', error_post);
            response = {
                errorMessage: 'Internal server error',
                success:false,

                status: 500
            };
            return JSON.stringify(response);

        }

    };
     const submitMoveIn=(moveinid)=>{
         try {
             const rec = record.load({
                 type:'customrecord_az_cms_accesscardrequest',
                 id:moveinid
             });
             const  toSubmit = isAttachmentSubmitted(moveinid);
             if(toSubmit){
                 rec.setValue('custrecord_az_cms_mir_submitted',true);
                 rec.save({
                     ignoreMandatoryFields:true
                 });
                 log.debug('Move in Subbmited', true)
                 return true;
             }
             log.debug('Move in Subbmited', false)
             return false;

         } catch (errorgetDate) {
             log.debug('errorgetDate',errorgetDate)
         }
     }
     const isAttachmentSubmitted=(moveInId)=>{
         try {
             const searchResult = search.create({
                 type: 'customrecord_az_cms_attachments', // Replace with your actual attachment record type
                 filters: [
                     ['custrecord_az_cms_attach_accesscard', 'is', moveInId],
                     'AND',
                     ['isinactive', 'is', false],'AND',
                     ['custrecord_az_cms_attach_mandatory','is',true]
                 ],
                 columns: ['custrecord_az_cms_attach_document','custrecord_az_cms_attach_document','custrecord_az_cms_attach_hiddlink','custrecord_az_cms_attach_document','custrecord_az_cms_attach_status']
             }).run().getRange(0, 100);

             if(searchResult.length===0){
                 return null;
             }else{
                 searchResult.forEach(element => {
                     const isSubumitted = element.getValue('custrecord_az_cms_attach_status');
                     if(isSubumitted !== 4){
                         log.debug('submitted', false)
                         return false;
                     }else{
                         log.debug('submitted', true)
                     }
                 });
                 return true;
             }

         } catch (errorisAttachmentSubmitted) {
             log.debug('errorisAttachmentSubmitted',errorisAttachmentSubmitted)
         }
     }
    const uploadFile = (file, accessCarsId,attachmentTypeId) => {
        try {
            const errors = errorsCheck(accessCarsId,attachmentTypeId);
            if(errors){
                return errors;
            }
            var headers = header();
            let issueDate ='';
            let expiryDate = '';
            if(file.hasOwnProperty('expiryDate')){
                 expiryDate = file.expiryDate
            }
            if(file.hasOwnProperty('issueDate')){
                issueDate = file.issueDate
           }
           log.debug('issueDate',issueDate)
           log.debug('expiryDate',expiryDate)

           
            var response = https.post({
                url: 'https://cms.azdanapps.com/server/api/uploadbase64',
                body: JSON.stringify({
                    "base64": file.content,
                    "fileName": file.name,
                    "mimetype": file.type,
                }),
                headers: headers
            });

            var backResponse = JSON.parse(response.body);
            let status = response.code === 200 ? 200 : 400;

            if (status === 200 && backResponse.url) {
                const attachmentId = setAttachmentData(accessCarsId,attachmentTypeId, backResponse.url,issueDate,expiryDate);

              
            } else {
                return {
                    status:400,
                    errorMessage:'Faild to upload file  ' + file.name
                }
            }

        } catch (erroruploadFile) {
            log.error('Error in uploadFile', erroruploadFile);
        }
    };


    const setAttachmentData = (accessCardId,attachmentTypeId, link,issueDate,expiryDate) => {
        try {

            const attachmentSearch = searcAttachment(accessCardId,attachmentTypeId);
            const attachmentId = attachmentSearch.id;
           
            var attachRec = record.load({
                type: "customrecord_az_cms_attachments",
                id: attachmentId,
                isDynamic: true
            });

            const expiry = getDate(expiryDate);
            const issue = getDate(issueDate);
           log.debug('expiry',expiry)
           log.debug('issue',issue)

            attachRec.setValue({ fieldId: 'custrecord_az_cms_attach_hiddlink', value: link });
            attachRec.setValue({ fieldId: 'custrecord_az_cms_attach_link', value: link });

            expiry? attachRec.setValue({ fieldId: 'custrecord_az_cms_attach_expirydate', value: expiry }): 0;
            issue? attachRec.setValue({ fieldId: 'custrecord_az_cms_attach_issuedate', value: issue}):0;

            log.debug('attachRec',attachRec)

            attachRec.save({
                ignoreMandatoryFields: true,
                enableSourcing: true
            });

            return attachmentId;

        } catch (error) {
            log.error('Error in setLinkAttachment', error);
            throw new Error('Failed to set link attachment for move-out ID: ' + accessCardId);
        }
    };
 const getDate=(DateString)=>{
        try {
            if(DateString){
                const datelist = DateString.split('/');
                const day = datelist[0];
                const month = datelist[1];
                const year = datelist[2];
                const myDate = new Date(year, month - 1, day);
                log.debug('myDate',myDate)
                return myDate;
            }else{
                return '';
            }
           
        } catch (errorgetDate) {
            log.debug('errorgetDate',errorgetDate)
        }
    }

    const errorsCheck=(accessCardId,attachmentTypeId)=>{
        try {
            let errorMessag='';

            const attachmentIsExist=searcAttachment(accessCardId,attachmentTypeId);
            if(!attachmentIsExist){
                errorMessag =  'Attachment '+attachmentTypeId+' not found for move-out ID: ' + accessCardId;
            }

           
            if(errorMessag){
                const response = {
                    status:400,
                    errorMessage:errorMessag
                }
                return response;
            }else{
                return null;
            }
            
        } catch (errorsCheck) {
            log.debug('errorsCheck',errorsCheck)
        }
    }

    const searchAccessCard=(accessCardId)=>{
        try {
            const accessCardSearch = search.create({
                type: 'customrecord_az_cms_accesscardrequest',
                filters: [
                    ['internalid', 'is', accessCardId],'AND',
                    ['custrecord_az_cms_acr_status', 'noneof', '4'],
                ],
            columns:['custrecord_az_cms_acr_status']
            }).run().getRange(0, 1);

            log.debug('accessCardSearch',accessCardSearch)
            if(accessCardSearch.length===0){
            return null;
            }else{
                return accessCardId;
            }
            
        } catch (errorsearchAccessCard) {
            log.debug('errorsearchAccessCard',errorsearchAccessCard)
        }
    }

    const searcAttachment=(accessaCardId,attachmentTypeId)=>{
        try {
            log.debug('attachmentTypeId',attachmentTypeId)

            const searchResult = search.create({
                type: 'customrecord_az_cms_attachments', // Replace with your actual attachment record type
                filters: [
                    ['custrecord_az_cms_attach_accesscard', 'is', accessaCardId],
                    'AND',
                    ['isinactive', 'is', false],'AND',
                    ['custrecord_az_cms_attach_document','anyof',attachmentTypeId],

                 //   ['custrecord_az_cms_attach_mandatory', 'is', true],'AND'
                ],
                columns: ['custrecord_az_cms_attach_hiddlink','custrecord_az_cms_attach_document']
            }).run().getRange(0, 100);

            if(searchResult.length===0){
                return null;
            }else{
                return searchResult[0];
            }

        } catch (errorsearcAttachment) {
            log.debug('errorsearcAttachment',errorsearcAttachment)
        }
    }
    function header() {
        try {
            var srch = search.create({
                type: 'customrecord_az_cms_configuration',
                columns: ['custrecord_az_cms_cc_token'],
                filters: []
            });

            var result = srch.run().getRange(0, 10);

            if (result != null && result.length > 0) {
                var token = result[0].getValue('custrecord_az_cms_cc_token');
                return {
                    "Content-Type": "application/json",
                    "Authorization": "Bearer " + token
                };
            } else {
                throw new Error('No token found in the configuration record');
            }
        } catch (error) {
            log.error('Error fetching header token', error);
            throw new Error('Failed to retrieve token for header');
        }
    }

    return {
        post: _post,
    };
});
