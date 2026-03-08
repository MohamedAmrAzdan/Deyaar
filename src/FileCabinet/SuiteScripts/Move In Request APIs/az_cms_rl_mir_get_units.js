/**
 *@NApiVersion 2.1
 *@NScriptType Restlet
 */
 define(['N/search', 'N/log'], function (search, log) {

    const _get = (context) => {
        try {

            const customerId = context.customerId;
            const language = (context.language).toUpperCase();

            if (!customerId || !language) {
                return createErrorResponse(400, 'Missing required parameters: customerId and language are mandatory.');
            }

            const units = getCustomerUnits(customerId);
            if(units.length > 0){
                return createSuccessResponse(200, { units });
            }
            return createErrorResponse(404, 'Units not found.');

        } catch (error) {
            log.error('Error in GET Handler', error);
            return createErrorResponse(500, 'Internal server error.');
        }
    };

    const getCustomerUnits = (customerId) => {
        try {
            const searchResult = search.create({
                type: 'customrecord_az_cms_customerunit',
                filters: [
                    ['isinactive', 'is', false],
                    'and',
                    ['custrecord_az_cms_cu_customer', 'is', customerId],'and',
                    ['custrecord_az_cms_cu_current','is',true],'and',
                    ['custrecord_az_cms_cu_moveout','is',false]
                ],
                columns: ['name']
            }).run().getRange({ start: 0, end: 1000 });

            return searchResult.map(result => ({
                id: result.id,
                name: result.getValue('name')
            }));
        } catch (error) {
            log.error('Error in getCustomerUnits', error);
        }
    };

    const createSuccessResponse = (statusCode, data) => {
        return JSON.stringify({status: statusCode, success: true, data})
    };

    const createErrorResponse = (statusCode, errorMessage) => {
        return JSON.stringify({status: statusCode, success: false, error: errorMessage}) 
    };

    return {
        get: _get
    };
});
