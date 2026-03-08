/**
 *@NApiVersion 2.1
 *@NScriptType Restlet
 */
 define(['N/search'], function(search) {

    const _get=(context)=> {
        try {
            const customerId = context.customerId;
            const language = context.language;

            if(!customerId||!language){
                return createErrorResponse(400,'Missing parameters');
            }
           
            const units = getcustomerUnits(customerId);
            const types = getSnagAppointmentTypes();
            
            if(units.length > 0) return createSuccessResponse(200,{units, types});

            return createErrorResponse(404,'Not found');

                   
        } catch (error_get) {
            log.debug('error_get',error_get)
            return createErrorResponse(500,'Internal Server error ');
        }
    }

    const getcustomerUnits=(customerId)=>{
        try {
            const searchResult = search.create({
                type: 'customrecord_az_cms_customerunit',
                filters:[
                    ['isinactive','is',false],'and',
                    ['custrecord_az_cms_cu_customer','is',customerId],'AND',
                    ['custrecord_az_cms_cu_current','is',true]
                ],
                columns:['name']
            }).run().getRange(0,100);

            const array = [];
            searchResult.forEach(function(result) {
                const unitObj={
                  id:  result.id,
                  name: result.getValue('name')
                }
                array.push(unitObj);
                return true; // Continue iteration
            });
            return array;

        } catch (errorgetcustomerUnits) {
            log.debug('errorgetcustomerUnits',errorgetcustomerUnits)
        }
    }
    const getSnagAppointmentTypes=()=>{
        try {
            const searchResult = search.create({
                type: 'customlist_az_cms_appointment_type',
                filters:[
                    ['isinactive','is',false]
                ],
                columns:['name']
            }).run().getRange(0,100);

            const array = [];
            searchResult.forEach(function(result) {
                const unitObj={
                  id:  result.id,
                  name: result.getValue('name')
                }
                array.push(unitObj);
                return true; // Continue iteration
            });
            return array;

        } catch (errorgetSnagAppointmentTypes) {
            log.debug('errorgetSnagAppointmentTypes',errorgetSnagAppointmentTypes)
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
