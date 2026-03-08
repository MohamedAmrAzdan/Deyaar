/**
 *@NApiVersion 2.1
 *@NScriptType Restlet
 */
 define(['N/ui/serverWidget', 'N/render', 'N/search', 'N/record', 'N/format','N/file','N/encode'], function (serverWidget, render,search, record, format,file,encode) {

const _get = (context) => {
    try {
        const customerId = context.customerId;
        const language = context.language;
       
        if (!customerId || !language) {
            return createErrorResponse(400, 'Missing parameters: customerId or language');
        }


        const units = getCustomerUnits(customerId);
        if(units.length>0){
            return createSuccessResponse(200,{ units });
        }
        return createErrorResponse(404,'No Units for this user ')

    } catch (error) {
        log.error({ title: 'Error in _get', details: error });
        return createErrorResponse(500, 'Internal server error');
    }
};

const getCustomerUnits = (customerId) => {
    try {
        const filters = [
            ['isinactive', 'is', false],
            'and',
            ['custrecord_az_cms_cu_customer', 'is', customerId],'and',
            ['custrecord_az_cms_cu_current','is',true],'and',
            ['custrecord_az_cms_cu_moveout','is',false]
        ];

        const searchResult = search.create({
            type: 'customrecord_az_cms_customerunit',
            filters: filters,
            columns: [
                'name',
                search.createColumn({ name: 'custrecord_az_cms_cu_building', sort: search.Sort.ASC }),
                'custrecord_az_cms_cu_location',
                'custrecord_az_cms_cu_unit',
                
            ]
        }).run().getRange(0, 100);

        return searchResult.map(result => ({
            id: result.getValue('custrecord_az_cms_cu_unit'),
            name: result.getValue('name'),
            building: result.getText('custrecord_az_cms_cu_building'),
        }));

    } catch (error) {
        log.error({ title: 'Error in getCustomerUnits', details: error });
    }
};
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
}

return {
    get: _get
};

});