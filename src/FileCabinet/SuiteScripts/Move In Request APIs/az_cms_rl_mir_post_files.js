/**
 *@NApiVersion 2.1
 *@NScriptType Restlet
 */
 define(['N/search', 'N/record', 'N/https', 'N/log'], function(search, record, https, log) {

    const _post = (context) => {
        let response = {};
        try {
            const moveInId = context.moveInId;
            const files = context.files;
            const language = context.language;


            if (!moveInId || !files||!language) {
                return createErrorResponse(400,'Missing parameters: moveInId,files, or language');
            } else {
                const MoveInIsExist = searchMoveIn(moveInId);
                if(!MoveInIsExist){
                    return createErrorResponse(404,'move in: ' + moveInId +' not exist or canceled');
                }
                let processedFiles = [];

                for (let i = 0; i < files.length; i++) {
                    const file = files[i];
                    const attachmentTypeId = file.attachmentType; 
                    let uploadResponse = uploadFile(file, moveInId, attachmentTypeId);
                    if(uploadResponse) {processedFiles.push(uploadResponse);} 
                }
                submitMoveIn(moveInId)
                return createSuccessResponse(200,processedFiles);

            }
        } catch (error_post) {
            log.error('error_post', error_post);
            return createErrorResponse(500,'Internal server error');
        }

    };
    const submitMoveIn=(moveinid)=>{
        try {
            const rec = record.load({
                type:'customrecord_az_cms_moveinrequest',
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
    const uploadFile = (file, moveInId, attachmentTypeId) => {
        try {
            const errors = errorsCheck(moveInId,attachmentTypeId);
            if(errors){
                return errors;
            }
            var headers = header();
            let issueDate ='';
            let expiryDate = '';
            if(file.hasOwnProperty('issueDate')&&file.hasOwnProperty('expiryDate')){
                 issueDate = file.issueDate
                 expiryDate = file.expiryDate
            } else if(attachmentTypeId==31&&file.hasOwnProperty('issueDate')){
                issueDate = file.issueDate
            }
           log.debug('issueDate',issueDate)
           log.debug('expiryDate',expiryDate)

            if((!issueDate||!expiryDate) && (attachmentTypeId== 38 )){
                return {
                    status:400,
                    errorMessage:'issue Date and expiry Date is required for  ' + file.name
                }
               }
          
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
                const attachmentId = setAttachmentData(moveInId, attachmentTypeId, backResponse.url,issueDate,expiryDate);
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

    const setAttachmentData = (moveInId, attachmentTypeId, link,issueDate,expiryDate) => {
        try {

           const attachmentSearch = searcAttachment(moveInId,attachmentTypeId);
           const attachmentId = attachmentSearch.id;
            const attachRec = record.load({
                type: "customrecord_az_cms_attachments",
                id: attachmentId,
                isDynamic: true
            });

            attachRec.setValue({ fieldId: 'custrecord_az_cms_attach_hiddlink', value: link });
            attachRec.setValue({ fieldId: 'custrecord_az_cms_attach_link', value: link });
           
            const expiry = getDate(expiryDate);
            const issue = getDate(issueDate);
            
            expiry? attachRec.setValue({ fieldId: 'custrecord_az_cms_attach_expirydate', value: expiry }): 0;
            issue? attachRec.setValue({ fieldId: 'custrecord_az_cms_attach_issuedate', value: issue}):0;

            attachRec.save({
                ignoreMandatoryFields: true,
                enableSourcing: true
            });

            return attachmentId;

        } catch (error) {
            log.error('Error in setLinkAttachment', error);
            throw new Error('Failed to set link attachment for move-in ID: ' + moveInId);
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

    const errorsCheck=(moveInId,attachmentTypeId)=>{
        try {
            let errorMessag='';

            const attachmentIsExist=searcAttachment(moveInId,attachmentTypeId);
            if(!attachmentIsExist){
                errorMessag =  'Attachment '+ attachmentTypeId+' not found for move-in ID: ' + moveInId;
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

    const searchMoveIn=(moveInId)=>{
        try {
            const moveInSearch = search.create({
                type: 'customrecord_az_cms_moveinrequest',
                filters: [
                    ['internalid', 'is', moveInId],'AND',
                    ['custrecord_az_cms_mir_status', 'noneof', '3'],
                ],
            columns:['custrecord_az_cms_mir_status']
            }).run().getRange(0, 1);

            log.debug('moveInSearch',moveInSearch)
            if(moveInSearch.length===0){
            return null;
            }else{
                return moveInId;
            }
            
        } catch (errorsearchMoveIn) {
            log.debug('errorsearchMoveIn',errorsearchMoveIn)
        }
    }

    const searcAttachment=(moveInId,attachmentTypeId)=>{
        try {
            const searchResult = search.create({
                type: 'customrecord_az_cms_attachments', // Replace with your actual attachment record type
                filters: [
                    ['custrecord_az_cms_attach_moveinrequest', 'is', moveInId],
                    'AND',
                    ['isinactive', 'is', false],
                    'AND',
                    ['custrecord_az_cms_attach_document', 'is', attachmentTypeId]
                ],
                columns: ['custrecord_az_cms_attach_document','custrecord_az_cms_attach_document','custrecord_az_cms_attach_hiddlink','custrecord_az_cms_attach_document']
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
    const isAttachmentSubmitted=(moveInId)=>{
        try {
            const searchResult = search.create({
                type: 'customrecord_az_cms_attachments', // Replace with your actual attachment record type
                filters: [
                    ['custrecord_az_cms_attach_moveinrequest', 'is', moveInId],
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
        post: _post,
    };
});
