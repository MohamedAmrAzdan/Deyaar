/**
 *@NApiVersion 2.1
 *@NScriptType Restlet
 */

define(['N/search', 'N/record', 'N/log'], function(search, record, log) {


    const _post = (context) => {
        try {

            const firstName = context.firstName ;
            const lastName = context.lastName ;
            const email = context.email ;
            const passportNumber = context.passportNumber ;
            const nationallityId = context.nationallityId;

            const phoneNumber = context.phoneNumber ;
            const categoryId = context.categoryId ;
            const typeId = context.typeId ;

            const unitId = context.unitId ;
            const buildingId = context.buildingId ;
            const dateOfMove = context.dateOfMove ;
            const timeOfMove = context.timeOfMove ;
            const startDate = context.startDate ;
            const endDate = context.endDate ;

            const comments = context.comments;
            const vehicleNumber = context.vehicleNumber ;
            const companyName = context.companyName ;
            const language = context.language? (context.language).toUpperCase() : context.language;


            if (!firstName || !lastName || !email || !phoneNumber || !categoryId || !typeId || !nationallityId || !passportNumber) {
                return createErrorResponse(400, 'Missing required parameters');
            }
            if(!unitId || !buildingId || !dateOfMove || !timeOfMove) {
                return createErrorResponse(400, 'Missing required parameters');
            }
            // if(!language) {
            //     return createErrorResponse(400, 'Missing required parameters');
            // }

            const isExist = isCustomerExist(email);
            if(isExist){
                return createErrorResponse(409, `This email: ${email} is already registered in our records. Please reach out to the community team for assistance with the guest move-in process`);
            }

            const BuildingData = getBuildingData(buildingId);
            if (!BuildingData) {
                return createErrorResponse(404, 'building not found');
            }

            const { moveInFrom, moveInTo, cantMoveInBefore } = BuildingData;

            const validationErrors = validateMoveInDetails(dateOfMove, timeOfMove, moveInFrom, moveInTo, cantMoveInBefore);
            if (validationErrors.length > 0) {
                return createErrorResponse(400, validationErrors);
            }

            const id = createMoveInRequest(firstName, lastName, email, phoneNumber ,categoryId, typeId,
                buildingId, unitId, dateOfMove, timeOfMove,
                companyName, vehicleNumber, comments, startDate, endDate, nationallityId, passportNumber );

            if(id){
                return JSON.stringify({
                    status: 200, success: true, id:id
                });
            }else{
                return createErrorResponse(500, 'Failed to create Guest Move In Request');
            }

        } catch (error) {
            log.error('Error in POST operation', error);
            return createErrorResponse(500, 'Internal Server Error');
        }
    };

    const getBuildingData = (buildingId) => {
        const buildingSearch = search.create({
            type: 'customrecord_az_cms_building',
            filters: [['internalid', 'is', buildingId], 'and', ['isinactive', 'is', false]],
            columns: [
                'custrecord_az_cms_building_movoutinfrom',
                'custrecord_az_cms_moveinguide',
                'custrecord_az_cms_building_movoutinto',
                'custrecord_az_cms_building_daysbeforemi'
            ]
        }).run().getRange({ start: 0, end: 1 });

        if (buildingSearch.length === 0) {
            throw new Error(`No Building found for ID: ${buildingId}`);
        }

        const building = buildingSearch[0];
        const daysBeforeMoveIn = parseInt(building.getValue('custrecord_az_cms_building_daysbeforemi'), 10);
        const nextMoveInDate = calculateCantMoveInBefore(daysBeforeMoveIn);

        return {
            moveInFrom: building.getValue('custrecord_az_cms_building_movoutinfrom'),
            moveInTo: building.getValue('custrecord_az_cms_building_movoutinto'),
            cantMoveInBefore: nextMoveInDate,
        };
    };
    const isCustomerExist=(email)=>{
        try {
            const searchResults = search.create({
                type:'customer',
                filters:['email','is',email],
                columns:['entityid','email']
            }).run().getRange(0,10);

            if(searchResults.length > 0){
                return true;
            }
            return false;
        } catch (error) {
            log.error('Error in isCustomerExist', error);

        }
    }

    const validateMoveInDetails = (moveInDate, moveInTime, moveInFrom, moveInTo, cantMoveInBefore) => {
        try {
            const errors = [];
            const parsedMoveInDate = parseDate(moveInDate);
            const parsedMoveInTime = parseDateTime(moveInDate, moveInTime);
            const cantMoveInBeforeDate = new Date(cantMoveInBefore);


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
        } catch (error) {
            log.error('Error in validateMoveInDetails', error);

        }

    };

    const createMoveInRequest = (firstName, lastName, email,phoneNumber , categoryId, typeId,
                                 buildingId, unitId, dateOfMove, timeOfMove,
                                 companyName, vehicleNumber, comments, startDate, endDate, nationallityId, passportNumber ) => {
        try {
            const moveInRecord = record.create({
                type: 'customrecord_az_cms_guest_move_in',
                isDynamic: true
            });

            moveInRecord.setValue('custrecord_az_cms_gmi_first_name', firstName);
            moveInRecord.setValue('custrecord_az_cms_gmi_last_name', lastName);
            moveInRecord.setValue('custrecord_az_cms_gmi_phone', phoneNumber);
            moveInRecord.setValue('custrecord_az_cms_gmi_email', email);
            moveInRecord.setValue('custrecord_az_cms_gmi_customer_category', categoryId);
            moveInRecord.setValue('custrecord_az_cms_gmi_applicant_type', typeId);
            moveInRecord.setValue('custrecord_az_cms_gmi_country', nationallityId);
            moveInRecord.setValue('custrecord_az_cms_gmi_passport', passportNumber);

            moveInRecord.setValue('custrecord_az_cms_gmi_building', buildingId);
            moveInRecord.setValue('custrecord_az_cms_gmi_master_unit', unitId);
            moveInRecord.setValue('custrecord_az_cms_gmi_move_date', parseDate(dateOfMove));
            moveInRecord.setValue('custrecord_az_cms_gmi_move_time', parseDateTime(dateOfMove,timeOfMove));

            moveInRecord.setValue('custrecord1746', companyName);//company name movers info
            moveInRecord.setValue('custrecord1747', vehicleNumber);//vehicle number


            if (comments) moveInRecord.setValue('custrecord_az_cms_gmi_notes', comments);
            if (startDate) moveInRecord.setValue('custrecord_az_cms_gmi_start_date', parseDate(startDate));
            if (endDate) moveInRecord.setValue('custrecord_az_cms_gmi_end_date', parseDate(endDate));

            return moveInRecord.save({ enableSourcing: true, ignoreMandatoryFields: false });
        } catch (error) {
            log.error('Error creating guest move-in request',  error );
        }
    };

    const parseDate = (dateString) => {
        try {
            const [day, month, year] = dateString.split('/').map(Number);
            return new Date(year, month - 1, day);
        } catch (error) {
            log.debug('error parseDate', error);

        }

    };
    const customSort = (a, b) => {
        const priorityTitles = ["Emirates ID", "Title Deed", "Ejari / Tenancy Contract"];

        // Check if titles exist in the priority list
        const indexA = priorityTitles.indexOf(a.title);
        const indexB = priorityTitles.indexOf(b.title);

        if (indexA !== -1 && indexB !== -1) {
            // Both titles are in the priority list; sort by their index
            return indexA - indexB;
        }
        if (indexA !== -1) {
            // Only `a` is in the priority list; it comes first
            return -1;
        }
        if (indexB !== -1) {
            // Only `b` is in the priority list; it comes first
            return 1;
        }

        // Sort by mandatory status (true comes first)
        if (a.isMandatory && !b.isMandatory) {
            return -1;
        }
        if (!a.isMandatory && b.isMandatory) {
            return 1;
        }

        // Default sorting: alphabetically by title
        return a.title.localeCompare(b.title);
    };
    const parseDateTime = (dateString, timeString) => {
        try {
            log.debug('dateString', dateString);
            log.debug('timeString', timeString);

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

        } catch (error) {
            log.debug('error parseDateTime', error);

        }

    };

    const calculateCantMoveInBefore = (daysBefore) => {
        const date = new Date();
        date.setDate(date.getDate() + daysBefore);
        return date;
    };
    const createSuccessResponse = (statusCode, data) => {
        return JSON.stringify({status: statusCode, success: true, data})
    };

    const createErrorResponse = (statusCode, errorMessage) => {
        return JSON.stringify({status: statusCode, success: false, error: errorMessage})
    };

    return { post: _post };
});
