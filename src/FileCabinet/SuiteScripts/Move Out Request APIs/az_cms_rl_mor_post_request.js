/**
 * @NApiVersion 2.1
 * @NScriptType Restlet
 */
define(["N/search", "N/record", "N/log"], function (search, record, log) {
  
  // Helper function to parse date and time strings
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


  // Helper function to create a success response
  const createSuccessResponse = (statusCode, data) => ({
    status: statusCode,
    success: true,
    data,
  });

  // Helper function to create an error response
  const createErrorResponse = (statusCode, errorMessage) => ({
    status: statusCode,
    success: false,
    error: errorMessage,
  });

  // Function to handle PUT request (Cancel Move Out Request)
  const _put = (context) => {
    try {
      const { moveOutId, language } = context;

      if (!moveOutId || !language) {
        return createErrorResponse(400, "Missing required parameters: moveOutId, language");
      }

      const isCanceled = cancelMoveOutRequest(moveOutId);
      if (isCanceled) {
        return createSuccessResponse(200, "Move-out request canceled successfully.");
      } else {
        return createErrorResponse(400, `Failed to cancel move-out request for ID ${moveOutId}`);
      }
    } catch (error) {
      log.error("Error in PUT handler", error);
      return createErrorResponse(500, "Internal Server Error");
    }
  };

  // Function to handle POST request (Create Move Out Request)
  const _post = (context) => {
    try {
        const customerId = context.customerId;
        const unitId = context.customerUnitId;
        const companyName = context.companyName;
        const comments = context.comments;
        const vehicleNumber = context.vehicleNumber;
  
        let moveOutDate = context.moveOutDate;
        let moveOutTime = context.moveOutTime;
        const language = context.language;

      if (!customerId || !unitId || !moveOutDate || !moveOutTime || !language) {
        return createErrorResponse(400, "Missing required parameters: customerId, unitId, moveOutDate, moveOutTime, language");
      }

      const unitData = getcustomerUnitData(unitId);
      if (!unitData) {
        return createErrorResponse(404, "Customer unit not found");
      }

      const { moveOutFrom, moveOutTo, moveOutIn } = unitData;

      const validationErrors = validateMoveOutDetails(moveOutDate, moveOutTime, moveOutFrom, moveOutTo, moveOutIn,customerId,unitId);

      if (validationErrors.length > 0) {
        return createErrorResponse(400, validationErrors);
    }
    const moveOutId = createMoveOutRequest(customerId, unitId, moveOutDate, moveOutTime, comments, companyName, vehicleNumber);
    if (moveOutId) {return JSON.stringify({
        status: 200, success: true, id:moveOutId
    });} else {
        return createErrorResponse(500, "Failed to create move-out request.");
      }

    } catch (error) {
      log.error("Error in POST handler", error);
      return createErrorResponse(500, "Internal Server Error");
    }
  };

  const validateMoveOutDetails = (moveOutDate, moveOutTime, moveOutFrom, moveOutTo, cantMoveOutBefore, customerId, unitId,) => {
    const errors = [];
    const parsedMoveOutDate = parseDate(moveOutDate);
    const parsedMoveOutTime = parseDateTime(moveOutDate, moveOutTime);
    const cantMoveOutBeforeDate = new Date(cantMoveOutBefore);

    const isExist = ValidateOneRequest(customerId, unitId);
    if(isExist) errors.push(isExist);

    if (parsedMoveOutDate < cantMoveOutBeforeDate) {
        errors.push(`Move-Out date cannot be before ${cantMoveOutBefore}`);
    }
    if (parsedMoveOutTime < parseDateTime(moveOutDate, moveOutFrom) || parsedMoveOutTime > parseDateTime(moveOutDate, moveOutTo)) {
        errors.push(`Move-Out time must be between ${moveOutFrom} and ${moveOutTo}`);
    }
    if (parsedMoveOutDate.getDay() === 6) {
        errors.push('Move-Out day cannot be Saturday');
    }

    return errors;
};
  // Cancel move-out request logic
  const cancelMoveOutRequest = (moveOutId) => {
    try {
      const moveOutRecord = record.load({
        type: "customrecord_az_cms_moveooutreqdcm",
        id: moveOutId,
      });

      const currentStatus = moveOutRecord.getValue("custrecord_az_cms_mor_dcm_status");
      if (currentStatus === 3) {
        return false; // Already canceled
      }

      moveOutRecord.setValue("custrecord_az_cms_mor_dcm_status", 3); // Set status to canceled
      moveOutRecord.save();
      return true;
    } catch (error) {
      log.error("Error canceling move-out request", error);
    }
  };

  // Fetch customer unit data
  const getcustomerUnitData = (unitId) => {
    try {
        const customerUnitSearch = search.create({
            type: 'customrecord_az_cms_customerunit',
            filters: [['internalid', 'is', unitId]],
            columns: ['custrecord_az_cms_cu_building', 'custrecord_az_cms_cu_type']
        }).run().getRange(0, 1)[0];

        if (!customerUnitSearch) return null;

      
        log.debug("customerUnitSearch", customerUnitSearch);

        const buildingId = customerUnitSearch.getValue('custrecord_az_cms_cu_building');
        const buildingSearch = search.create({
            type: 'customrecord_az_cms_building',
            filters: [['internalid', 'is', buildingId]],
            columns: [
                'custrecord_az_cms_building_movoutinfrom',
                'custrecord_az_cms_building_movoutinto',
                'custrecord_az_cms_building_maxmoveout'
            ]
        }).run().getRange(0, 1)[0];

        if(!buildingSearch) return null;
          

        return {
            moveOutFrom: buildingSearch.getValue('custrecord_az_cms_building_movoutinfrom'),
            moveOutTo: buildingSearch.getValue('custrecord_az_cms_building_movoutinto'),
            moveOutIn: calculateCantMoveInBefore(buildingSearch.getValue('custrecord_az_cms_building_maxmoveout'))
        };
      
    } catch (error) {
      log.error("Error fetching unit data", error);
    }
  };

  // Create a new move-out request record
  const createMoveOutRequest = (customerId, unitId, moveOutDate, moveOutTime, comments, companyName, vehicleNumber) => {
    try {
      const moveOutRecord = record.create({
        type: "customrecord_az_cms_moveooutreqdcm",
        isDynamic: true,
      });

      moveOutRecord.setValue("custrecord_az_cms_mor_dcm_customer", customerId);
      moveOutRecord.setValue("custrecord_az_cms_mor_dcm_customerunit", unitId);
      moveOutRecord.setValue("custrecord_az_cms_mor_dcm_date", parseDate(moveOutDate));
      moveOutRecord.setValue("custrecord_az_cms_mor_dcm_timeofmove",parseDateTime(moveOutDate,moveOutTime));

      if (comments) moveOutRecord.setValue("custrecord_az_cms_mor_dcm_comments", comments);
      if (companyName) moveOutRecord.setValue("custrecord_az_cms_mor_dcm_companyname", companyName);
      if (vehicleNumber) moveOutRecord.setValue("custrecord_az_cms_mor_dcm_vehiclenumber", vehicleNumber);

      return moveOutRecord.save();
    } catch (error) {
      log.error("Error creating move-out request", error);
    }
  };
  const calculateCantMoveInBefore = (daysBefore) => {
    const date = new Date();
    date.setDate(date.getDate() + parseInt(daysBefore, 10));
    return date;
};
  const ValidateOneRequest=(customerId,unitId)=>{

    try {
        const searchResult = search.create({
            type: 'customrecord_az_cms_moveooutreqdcm',
            filters: [
            ['custrecord_az_cms_mor_dcm_customer', 'anyof', customerId],'AND',
            ['custrecord_az_cms_mor_dcm_customerunit','anyof',unitId],'AND',
            ['custrecord_az_cms_mor_dcm_status','is',1]
        ],
        }).run().getRange(0, 1);

        if(searchResult.length > 0){
            return 'Move Out request exits: ' + searchResult[0].id ;
        }
        return null;
    } catch (error) {
        log.error('Error validate one request', { unitId, error });
    }
}
  return { put: _put, post: _post };
});
