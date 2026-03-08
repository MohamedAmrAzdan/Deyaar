/**
 *@NApiVersion 2.1
 *@NScriptType Restlet
 */
 define(['N/search', 'N/record', 'N/https', 'N/log'], function(search, record, https, log) {

    const _post = (context) => {
        let response = {};
        try {
            const moveOutId = context.moveOutId;
            const files = context.files;
            const language = context.language;
            log.debug('moveOutId', moveOutId);
            log.debug('files', files);

            if (!moveOutId || !files||!language) {
                response = {
                    errorMessage: 'Missing parameters: moveOutId, files, and language',
                    status: 400
                };
                return JSON.stringify(response);
            } else {
                const moveOutIsExist = searchMoveOut(moveOutId);

                if(!moveOutIsExist){
                    response={
                        status:400,
                        errorMessag :'move out: ' + moveOutId +' not exist or canceled'
                    }
                    return JSON.stringify(response);
                }
                let processedFiles = [];

                for (let i = 0; i < files.length; i++) {
                    const file = files[i];
                    const attachmentTypeId = file.attachmentType; // Extract the attachment type ID


                    // Handle the file upload and save the result in processedFiles array
                    let uploadResponse = uploadFile(file, moveOutId, attachmentTypeId);

                    // Collect the response for each file
                    if(uploadResponse) {processedFiles.push(uploadResponse);} 

                }

                response = {
                    status: 200,
                    message: 'Files processed successfully',
                    details: processedFiles
                };
                submitMoveOut(moveOutId);
                return JSON.stringify(response);

            }
        } catch (error_post) {
            log.error('error_post', error_post);
            response = {
                errorMessage: 'Internal server error',
                status: 500
            };
            return JSON.stringify(response);

        }

    };

    const uploadFile = (file, moveOutId, attachmentTypeId) => {
        try {
            const errors = errorsCheck(moveOutId,attachmentTypeId);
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
                const attachmentId = setAttachmentData(moveOutId, attachmentTypeId, backResponse.url,issueDate,expiryDate);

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

    const isAttachmentSubmitted=(moveOutId)=>{
        try {
            const searchResult = search.create({
                type: 'customrecord_az_cms_attachments', // Replace with your actual attachment record type
                filters: [
                    ['custrecord_az_cms_attachment_movoutreq', 'is', moveOutId],
                    'AND',
                    ['isinactive', 'is', false]
                    // ,'AND',
                    // ['custrecord_az_cms_attach_mandatory','is',true]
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
    const submitMoveOut=(moveOutid)=>{
        try {
            const rec = record.load({
                type:'customrecord_az_cms_moveooutreqdcm',
                id:moveOutid
            });
            const  toSubmit = isAttachmentSubmitted(moveOutid);
            if(toSubmit){
                rec.setValue('custrecord_az_cms_mor_dcm_submitted',true);
                rec.save({
                    ignoreMandatoryFields:true
                });
                log.debug('Move out Subbmited', true)
                return true;
            }
            log.debug('Move out Subbmited', false)
            return false;
           
        } catch (errorsubmitMoveOut) {
            log.debug('errorsubmitMoveOut',errorsubmitMoveOut)
        }
    }
    const setAttachmentData = (moveOutId, attachmentTypeId, link,issueDate,expiryDate) => {
        try {

            const attachmentSearch = searcAttachment(moveOutId,attachmentTypeId);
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
            throw new Error('Failed to set link attachment for move-out ID: ' + moveOutId);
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

    const errorsCheck=(moveOutId,attachmentTypeId)=>{
        try {
            let errorMessag='';

            const attachmentIsExist=searcAttachment(moveOutId,attachmentTypeId);
            if(!attachmentIsExist){
                errorMessag =  'Attachment '+ attachmentTypeId+' not found for move-out ID: ' + moveOutId;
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

    const searchMoveOut=(moveOutId)=>{
        try {
            const moveOutSearch = search.create({
                type: 'customrecord_az_cms_moveooutreqdcm',
                filters: [
                    ['internalid', 'is', moveOutId],'AND',
                    ['custrecord_az_cms_mor_dcm_status', 'noneof', '3'],
                ],
            columns:['custrecord_az_cms_mor_dcm_status']
            }).run().getRange(0, 1);

            log.debug('moveOutSearch',moveOutSearch)
            if(moveOutSearch.length<1){
            return false;
            }else{
                return moveOutId;
            }
            
        } catch (errorsearchMoveOut) {
            log.debug('errorsearchMoveOut',errorsearchMoveOut)
        }
    }

    const searcAttachment=(moveOutId,attachmentTypeId)=>{
        try {
            const searchResult = search.create({
                type: 'customrecord_az_cms_attachments', // Replace with your actual attachment record type
                filters: [
                    ['custrecord_az_cms_attachment_movoutreq', 'is', moveOutId],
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
