/**
 *@NApiVersion 2.1
 *@NScriptType Restlet
 */
 define(['N/search', 'N/log', 'N/encode', 'N/record','N/https'], function (search, log, encode, record,https) {

    const _get = (context) => {
        try {
            const moveInId = context.moveInId;
            const language = context.language;
            const customerId = context.customerId;
            let statusFilter = context.statusFilter;
            const dateFrom = context.dateFrom;
            let dateTo = context.dateTo;
            const pageSize = context.pageSize;

            if ((!moveInId && !customerId) || !language) {
                return createErrorResponse(400, 'Missing required parameters');
            }

            if (moveInId) {
                const movinDetails = getMoveInDetails(moveInId);
                return movinDetails;
            }

            statusFilter = statusFilter ? getStatusId(statusFilter) : null;

            if (statusFilter === 10) {
                return createErrorResponse(400, 'Invalid status filter.');
            }

            let moveInRequests = getMoveInRequestsByFilters(customerId, statusFilter, dateFrom, dateTo, pageSize);
            moveInRequests = pageSize ? moveInRequests.slice(0, pageSize) : moveInRequests;

            if(moveInRequests.length > 0) return createSuccessResponse(200, { moveInRequests });
            return createErrorResponse(404, 'Move In Requests Not Found');


        } catch (error) {
            log.error('Error in _get', error);
            return createErrorResponse(500, 'Internal server error');
        }
    };

    const getStatusId = (status) => {
        try {
            status = status ? status.toUpperCase() : 0;

            const statusMap = {
                'PENDING': 1,
                'PROCESSED': 2,
                'COMPLETED': 4,
                'CANCELED': 3,
                'REJECTED': 6
            };

            return statusMap[status] || 10;
        } catch (error) {
            log.error('Error in getStatusId', error);
            return 10;
        }
    };

    const getMoveInRequestsByFilters = (customerId, statusFilter, dateFrom, dateTo, pageSize) => {
        try {
            const filters = [
                ['custrecord_az_cms_mir_customer', 'is', customerId],
            ];

            if (statusFilter) {
                filters.push('and', ['custrecord_az_cms_mir_status', 'is', statusFilter]);
            }

            if (dateFrom || dateTo) {
                const startDate = dateFrom ? dateFrom + ' 12:00 am' : getTodayFormatted(new Date(1999, 1, 1));
                const endDate = dateTo ? dateTo + ' 11:59 pm' : getTodayFormatted(new Date());
                filters.push('and', ['created', 'within', startDate, endDate]);
            }

            const moveInRequests = [];
            const moveInRequestSearch = search.create({
                type: 'customrecord_az_cms_moveinrequest',
                filters: filters,
                columns: [
                    search.createColumn({ name: 'created', sort: search.Sort.DESC }),
                    'internalid',
                    'custrecord_az_cms_mir_customerunit',
                    'custrecord_az_cms_mir_status',
                    'custrecord_az_cms_mir_date',
                    'custrecord_az_cms_mir_timeofmove',
                    'custrecord_az_cms_mir_building',
                    'custrecord_az_cms_mir_comments'
                ]
            });

            moveInRequestSearch.run().each(result => {
                moveInRequests.push({
                    id: result.getValue('internalid'),
                    customerUnit: result.getText('custrecord_az_cms_mir_customerunit'),
                    status: result.getText('custrecord_az_cms_mir_status'),
                    creationDate: result.getValue('created')
                });
                return true;
            });

            return moveInRequests;

        } catch (error) {
            log.error('Error in getMoveInRequestsByFilters', error);
        }
    };

    const getMoveInDetails = (moveInId) => {
        try {
            const moveinData = getMoveInRequestData(moveInId);
            const moveInAttachments = getMoveInFiles(moveInId);
            const requestStatusChanges = searchSystemNotes(moveInId);

            if (!moveinData) {
                return createErrorResponse(404, `Move-in request with ID ${moveInId} does not exist.`);
            }

            return  createSuccessResponse(200,{
                moveinData,
                moveInAttachments,
                statusChanges: requestStatusChanges
            });

        } catch (error) {
            log.error('Error in getMoveInDetails', error);
            return createErrorResponse(500, 'Internal server error');
        }
    };

    const getTodayFormatted = (date) => {
        try {
            const day = (date.getDate()).toString().padStart(2, '0');
            const month = (date.getMonth() + 1).toString().padStart(2, '0');
            const year = date.getFullYear();
            return `${day}/${month}/${year}`;
        } catch (error) {
            log.error('Error in getTodayFormatted', error);
        }
    };

    const getMoveInRequestData = (moveInId) => {
        try {
            let moveInSearch = search.create({
                type: 'customrecord_az_cms_moveinrequest',
                filters: [['internalid', 'is', moveInId]],
                columns: [
                    'custrecord_az_cms_mir_customerunit',
                    'custrecord_az_cms_mir_status',
                    'custrecord_az_cms_mir_date',
                    'custrecord_az_cms_mir_timeofmove',
                    'custrecord_az_cms_mir_building',
                    'created',
                    'custrecord_az_cms_mir_companyname',
                    'custrecord_az_cms_mir_vehiclenumber',
                    'custrecord_az_cms_mir_comments',
                    'custrecord_az_cms_mi_passport',
                    'custrecord_az_cms_mi_nationality'
                ]
            }).run().getRange(0, 1);

            if (moveInSearch.length === 0) {
                return null;
            }

            const result = moveInSearch[0];
            return {
                unit: result.getText('custrecord_az_cms_mir_customerunit'),
                building: result.getText('custrecord_az_cms_mir_building'),
                dateCreated: result.getValue('created'),
                moveInDate: result.getValue('custrecord_az_cms_mir_date'),
                moveInTime: result.getValue('custrecord_az_cms_mir_timeofmove'),
                moveInStatus: result.getText('custrecord_az_cms_mir_status'),
                comments: result.getValue('custrecord_az_cms_mir_comments'),
                companyName: result.getValue('custrecord_az_cms_mir_companyname'),
                vehicleNumber: result.getValue('custrecord_az_cms_mir_vehiclenumber'),
                enableCancel: result.getValue('custrecord_az_cms_mir_status') === '1', // Check if the status allows cancellation
                nationallityId :   result.getValue('custrecord_az_cms_mi_nationality') ,
                passportNumber :   result.getValue('custrecord_az_cms_mi_passport') ,

            };
        } catch (error) {
            log.error('Error in getMoveInRequestData', error);
        }
    };

    const getMoveInFiles = (moveInId) => {
        try {
            const attachments = [];
            const searchResult = search.create({
                type: 'customrecord_az_cms_attachments',
                filters: [
                    ['custrecord_az_cms_attach_moveinrequest', 'is', moveInId],
                    'and',
                    ['custrecord_az_cms_attach_mandatory', 'is', true]
                ],
                columns: [
                    'custrecord_az_cms_attach_document',
                    'custrecord_az_cms_attach_hiddlink',
                    'custrecord_az_cms_attach_issuedate',
                    'custrecord_az_cms_attach_expirydate'
                ]
            }).run().getRange(0, 100);

            for (let i = 0; i < searchResult.length; i++) {
                const attachment = searchResult[i];
                const attachmentFileLink = attachment.getValue('custrecord_az_cms_attach_hiddlink');
                const fileName = getFileNameFromUrl(attachmentFileLink);
                const fileExtension = getFileTypeFromUrl(attachmentFileLink);
                let url = 'https://uganvi6nfg.execute-api.eu-central-1.amazonaws.com/prod/generate-signed-url?s3Url='+attachmentFileLink;

                let headers = {
                'x-api-key': 'NGU4ZmQwNTYtOGNhOC00NTc0LTliZGMtMTE4NTg3OWE0NzMwLURleWFyLUNNU05HVTRabVF3TlRZdE9HTmhPQzAwTlRjMExUbGlaR010TVRFNE5UZzNPV0UwTnpNd0xVUmxlV0Z5TFVOTlV3PT0='
                };
    
            let AWSresponse = https.get({
                url: url,
                headers: headers
            });
                const base64ContentFile = encode.convert({
                    string: attachmentFileLink, // This should be actual file content conversion
                    inputEncoding: encode.Encoding.UTF_8,
                    outputEncoding: encode.Encoding.BASE_64
                });

                attachments.push({
                    title: attachment.getText('custrecord_az_cms_attach_document'),
                    attachmentType: attachment.getValue('custrecord_az_cms_attach_document'),
                    name: fileName,
                    fileType: fileExtension,
                    contents: JSON.parse(AWSresponse.body).signedUrl,
                    issueDate: attachment.getValue('custrecord_az_cms_attach_issuedate'),
                    expiryDate: attachment.getValue('custrecord_az_cms_attach_expirydate')
                });
            }
            return attachments;

        } catch (error) {
            log.error('Error in getMoveInFiles', error);
        }
    };

    const getFileNameFromUrl = (url) => {
        let lastSlashIndex = url.lastIndexOf('/');
        return url.substring(lastSlashIndex + 1);
    };

    const getFileTypeFromUrl = (url) => {
        const fileExtension = url.split('.').pop();
        return fileExtension;
    };

    const searchSystemNotes = (move_request_id) => {
        try {
            let move_search = search.create({
                type: "customrecord_az_cms_moveinrequest",
                filters: [["internalid", "is", move_request_id], "and",
                ['systemnotes.field', 'anyof', 'CUSTRECORD_AZ_CMS_MIR_STATUS']],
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
        get: _get
    };
});
