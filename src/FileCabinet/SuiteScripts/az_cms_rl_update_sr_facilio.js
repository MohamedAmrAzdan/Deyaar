/**
 *@NApiVersion 2.1
 *@NScriptType Restlet
 */
define(['N/record'], function(record) {

    const _put=(context)=> {
        try {
            const serviceRequestId = context.serviceRequestId;
            const statusId = context.statusId;
            const typeId = context.typeId;


            if(!serviceRequestId || (!statusId && !typeId)){
                return createErrorResponse(400, 'Missing Required Parameter: serviceRequestId, statusId')
            }
            if(typeId){
                const SRID = editSRType(serviceRequestId, typeId);
                if(SRID){
                    log.debug('Support Case Updated', `Support Case ${SRID} updated with Status ${typeId}`);
                    return createSuccessResponse(200, `Support Case ${SRID} updated with type ${typeId}`)
                }
            }
            if(statusId){
                const isEdited = editSRStatus(serviceRequestId,statusId);
                if(isEdited){
                    log.debug('Support Case Updated', `Support Case ${isEdited} updated with Status ${getStatusName(statusId)}`);
                    return createSuccessResponse(200, `Support Case ${isEdited} updated with Status ${getStatusName(statusId)}`)
                }
            }
            return createErrorResponse(500,'Failed to Edit');

        } catch (error) {
            log.debug('Support Case error', error);
            return createErrorResponse(500,error.message);
        }
    }
    const editSRType=(SRID, typeId)=> {
        try {
            const SRRecord = record.load({
                type:'supportcase',
                id:SRID
            });

            SRRecord.setValue({
                fieldId:'category',
                value: typeId,
                
            });
            const id = SRRecord.save({
                ignoreMandatoryFields: true, // Ignore mandatory fields when saving
            });

            return id;
    
        } catch (error) {
            log.debug('Error Updating Type Support Case', `Error: ${error.message}, Support Case ID: ${SRID}, Status ID: ${StatusId}`);
            return undefined; 
        }
    }
    const editSRStatus=(SRID, StatusId)=> {
        try {
            const SRRecord = record.load({
                type:'supportcase',
                id:SRID
            });

            SRRecord.setValue({
                fieldId:'status',
                value: StatusId,
                
            });
            const id = SRRecord.save({
                ignoreMandatoryFields: true, // Ignore mandatory fields when saving
            });

            return id;
    
        } catch (error) {
            log.debug('Error Updating Support Case', `Error: ${error.message}, Support Case ID: ${SRID}, Status ID: ${StatusId}`);
            return undefined; 
        }
    }
    function getStatusName(statusId) {
        const statusMap = {
            1: "NOTSTARTED",
            2: "INPROGRESS",
            3: "ESCALATED",
            4: "RE-OPENED",
            5: "COMPLETED",
            6: "REJECTED",
        };
    
        // Return the status name if the ID exists in the map, otherwise return null
        return statusMap[statusId] || null;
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
        put: _put
    }
});
