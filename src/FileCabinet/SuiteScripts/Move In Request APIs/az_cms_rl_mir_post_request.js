/**
 *@NApiVersion 2.1
 *@NScriptType Restlet
 */

 define(['N/search', 'N/record', 'N/log'], function(search, record, log) {
    /**
     * Main PUT handler
     */
    const _put = (context) => {
        try {
            const moveInId = context.moveInId;
            const language = (context.language).toUpperCase();

            if (!moveInId || !language) {
                return createErrorResponse(400, 'Missing required parameters: moveInId, language');
            }

            const moveInCancelled = cancelMoveInRequest(moveInId);
            if (moveInCancelled) return createSuccessResponse(200, 'Move-in cancelled successfully');

            return createErrorResponse(404, `Move-in already cancelled: ${moveInId}`);
            
        } catch (error) {
            log.error('Error in PUT operation', error);
            return createErrorResponse(500, 'Internal Server Error');
        }
    };

    /**
     * Main POST handler
     */
    const _post = (context) => {
        try {

            const customerId = context.customerId;
            const customerUnitId = context.customerUnitId;
            const companyName = context.companyName;
            const comments = context.comments;
            const vehicleNumber = context.vehicleNumber;
            const passportNumber = context.passportNumber ;
            const nationallityId = context.nationallityId;

            let moveInDate = context.moveInDate;
            let moveInTime = context.moveInTime;
            const language = (context.language).toUpperCase();
            

            if (!customerId || !customerUnitId || !moveInDate || !moveInTime || !language || !nationallityId || !passportNumber) {
                return createErrorResponse(400, 'Missing required parameters: customerId, customerUnitId, moveInDate, moveInTime, nationallityId, passportNumber, language');
            }

            const unitData = getCustomerUnitData(customerUnitId);
            if (!unitData) {
                return createErrorResponse(404, 'Customer unit not found');
            }

            const { moveInFrom, moveInTo, cantMoveInBefore } = unitData;

            const validationErrors = validateMoveInDetails(moveInDate, moveInTime, moveInFrom, moveInTo, cantMoveInBefore,customerId,customerUnitId);
            if (validationErrors.length > 0) {
                return createErrorResponse(400, validationErrors);
            }

            const moveInId = createMoveInRequest(customerId, customerUnitId, moveInDate, moveInTime, comments, companyName, vehicleNumber, nationallityId, passportNumber);
            if (moveInId) return JSON.stringify({
                status: 200, success: true, id:moveInId
            });
            
            return createErrorResponse(500, 'Failed to create move-in request');

        } catch (error) {
            log.error('Error in POST operation', error);
            return createErrorResponse(500, 'Internal Server Error');
        }
    };

    
    const cancelMoveInRequest = (moveInId) => {
        try {
            const moveInRecord = record.load({
                type: 'customrecord_az_cms_moveinrequest',
                id: moveInId
            });

            const status = moveInRecord.getValue('custrecord_az_cms_mir_status');
            if (status == 3) {
                log.audit('Move-in already cancelled', { moveInId });
                return null;
            }

            moveInRecord.setValue('custrecord_az_cms_mir_status', 3);
            return moveInRecord.save({ ignoreMandatoryFields: true });
        } catch (error) {
            log.error('Error cancelling move-in request', { moveInId, error });
        }
    };

   
    const getCustomerUnitData = (unitId) => {
        try {
            const customerUnitSearch = search.create({
                type: 'customrecord_az_cms_customerunit',
                filters: [['internalid', 'is', unitId]],
                columns: ['custrecord_az_cms_cu_building', 'custrecord_az_cms_cu_type']
            }).run().getRange(0, 1)[0];

            if (!customerUnitSearch) return null;

            const buildingId = customerUnitSearch.getValue('custrecord_az_cms_cu_building');
            const buildingSearch = search.create({
                type: 'customrecord_az_cms_building',
                filters: [['internalid', 'is', buildingId]],
                columns: [
                    'custrecord_az_cms_building_movoutinfrom',
                    'custrecord_az_cms_building_movoutinto',
                    'custrecord_az_cms_building_daysbeforemi'
                ]
            }).run().getRange(0, 1)[0];

            if(!customerUnitSearch) return null;

            return {
                moveInFrom: buildingSearch.getValue('custrecord_az_cms_building_movoutinfrom'),
                moveInTo: buildingSearch.getValue('custrecord_az_cms_building_movoutinto'),
                cantMoveInBefore: calculateCantMoveInBefore(buildingSearch.getValue('custrecord_az_cms_building_daysbeforemi'))
            };
        } catch (error) {
            log.error('Error retrieving customer unit data', { unitId, error });
        }
    };

    
    const validateMoveInDetails = (moveInDate, moveInTime, moveInFrom, moveInTo, cantMoveInBefore, customerId, unitId,) => {
        const errors = [];
        const parsedMoveInDate = parseDate(moveInDate);
        const parsedMoveInTime = parseDateTime(moveInDate, moveInTime);
        const cantMoveInBeforeDate = new Date(cantMoveInBefore);

        const isExist = ValidateOneRequest(customerId, unitId);
        if(isExist) errors.push(isExist);

        if (parsedMoveInDate < cantMoveInBeforeDate) {
            errors.push(`Move-in date cannot be before ${cantMoveInBefore}`);
        }
        if (parsedMoveInTime < parseDateTime(moveInDate, moveInFrom) || parsedMoveInTime > parseDateTime(moveInDate, moveInTo)) {
            errors.push(`Move-in time must be between ${moveInFrom} and ${moveInTo}`);
        }
        if (parsedMoveInDate.getDay() === 6) {
            errors.push('Move-in day cannot be Saturday');
        }

        return errors;
    };

  
    const createMoveInRequest = (customerId, unitId, moveInDate, moveInTime, comments, companyName, vehicleNumber, nationallityId, passportNumber) => {
        try {
            const moveInRecord = record.create({
                type: 'customrecord_az_cms_moveinrequest',
                isDynamic: true
            });

            moveInRecord.setValue('custrecord_az_cms_mir_customer', customerId);
            moveInRecord.setValue('custrecord_az_cms_mir_customerunit', unitId);
            moveInRecord.setValue('custrecord_az_cms_mir_date', parseDate(moveInDate));
            moveInRecord.setValue('custrecord_az_cms_mir_timeofmove', parseDateTime(moveInDate, moveInTime));
            moveInRecord.setValue('custrecord_az_cms_mi_nationality', nationallityId);
            moveInRecord.setValue('custrecord_az_cms_mi_passport', passportNumber);
            if (comments) moveInRecord.setValue('custrecord_az_cms_mir_comments', comments);
            if (companyName) moveInRecord.setValue('custrecord_az_cms_mir_companyname', companyName);
            if (vehicleNumber) moveInRecord.setValue('custrecord_az_cms_mir_vehiclenumber', vehicleNumber);

            return moveInRecord.save({ enableSourcing: true, ignoreMandatoryFields: false });
        } catch (error) {
            log.error('Error creating move-in request', { customerId, unitId, error });
        }
    };

   
    const parseDate = (dateString) => {
        const [day, month, year] = dateString.split('/').map(Number);
        return new Date(year, month - 1, day);
    };

    
    const parseDateTime = (dateString, timeString) => {
        const date = parseDate(dateString);
        const timeList = timeString.split(':');
        let isPM = timeList[1].split(' ');
        let minutes =parseInt(isPM[0]) ;
        let hours = parseInt(timeList[0]);
        let period = isPM[1].toUpperCase();  // AM or PM
    
        if (period === "PM" && hours < 12) {
            hours += 12;
        } else if (period === "AM" && hours === 12) {
            hours = 0; // Midnight case
        }
        date.setHours(hours, minutes);
        return date;
    };

    const ValidateOneRequest=(customerId,unitId)=>{

        try {
            const searchResult = search.create({
                type: 'customrecord_az_cms_moveinrequest',
                filters: [
                    ['custrecord_az_cms_mir_customer', 'anyof', customerId],'AND',
                ['custrecord_az_cms_mir_customerunit','anyof',unitId],'AND',
                ['custrecord_az_cms_mir_status','is',1]
            ],
            }).run().getRange(0, 1);

            if(searchResult.length > 0){
                return 'Move In request exits: ' + searchResult[0].id ;
            }
            return null;
        } catch (error) {
            log.error('Error validate one request', { unitId, error });
        }
    }
     
            
    const calculateCantMoveInBefore = (daysBefore) => {
        const date = new Date();
        date.setDate(date.getDate() + parseInt(daysBefore, 10));
        return date;
    };

     const createSuccessResponse = (statusCode, data) => {
        return JSON.stringify({status: statusCode, success: true, data})
    };

    const createErrorResponse = (statusCode, errorMessage) => {
        return JSON.stringify({status: statusCode, success: false, error: errorMessage}) 
    };

    return { post: _post, put: _put };
});
