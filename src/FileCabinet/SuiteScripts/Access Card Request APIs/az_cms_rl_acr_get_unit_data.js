/**
 *@NApiVersion 2.1
 *@NScriptType Restlet
 */
 define(['N/record', 'N/search', 'N/file', 'N/log'], function (record, search, file, log) {

    const _get = (context) => {
        try {
            const unitId = context.unitId;
            const language = (context.language).toUpperCase();

            if (!unitId || !language) {
                return createErrorResponse(400, 'Missing required parameters: unitId and language are mandatory.');
            }

            const unitData = getCustomerUnitData(unitId);
            if(unitData) return createSuccessResponse(200, unitData);

            return createErrorResponse(404, 'Unit data Not Found');



        } catch (error) {
            log.error('Error in GET Handler', error);
            return createErrorResponse(500, 'Internal server error.');
        }
    };

    const getCustomerUnitData = (unitId) => {
        try {
            const customerUnitSearch = search.create({
                type: 'customrecord_az_cms_customerunit',
                filters: [['internalid', 'is', unitId]],
                columns: [
                    'name',
                    'custrecord_az_cms_cu_building',
                    'custrecord_az_cms_cu_unit',
                    'custrecord_az_cms_cu_type'
                ]
            }).run().getRange({ start: 0, end: 1 });

            if (customerUnitSearch.length === 0) {
                throw new Error(`No Customer Unit found for ID: ${unitId}`);
            }

            const result = customerUnitSearch[0];
            const customerType = result.getValue('custrecord_az_cms_cu_type');
            const masterUnitId = result.getValue('custrecord_az_cms_cu_unit');

            const unitType = getFieldValue(masterUnitId);

            const attachments = getRequiredDocuments(customerType, unitType);

            return {
                acknowledment:' We acknowledge making a request as per above and Deyaar Development PJSC/Deyaar Community Management LLC/ Interm Owners Association is not liable in any way due to the request.',
                attachments
            };

        } catch (error) {
            log.error('Error in getCustomerUnitData', error);
            throw error;
        }
    };
    const getFieldValue = (masterUnitId) => {
        try {
            const masterUnitResult = search.create({
                type: 'customrecord_az_cms_unit',
                filters:[
                    ['isinactive','is',false],'and',
                    ['internalid','is',masterUnitId]               
                 ],
                columns:['custrecord_az_cms_unit_type',]
            }).run().getRange(0,100)[0];

            const unitType = masterUnitResult.getValue('custrecord_az_cms_unit_type');
            return unitType;

        } catch (error) {
            log.error('Error in getFieldValue', error);
            throw error;
        }
      
    };
    const getRequiredDocuments = (customerType, unitType) => {
        try {
            log.debug('customerType', customerType);
            log.debug('unitType', unitType);

            const searchResults = search.create({
                type: 'customrecord_az_cms_requireddocssetup',
                filters: [
                    ['custrecord_az_cms_rds_unittype', 'anyof', unitType],
                    'and',
                    ['custrecord_az_cms_rds_customertype', 'anyof', customerType],
                    'and',
                    ['custrecord_az_cms_rds_requesttype', 'anyof', 273],
                    'and',
                    ['isinactive', 'is', false]
                ],
                columns: ['name', 'custrecord_az_cms_rds_mandatory']
            }).run().getRange({ start: 0, end: 100 });
            log.debug('getRequiredDocuments', searchResults);

            return searchResults.map(result => ({
                attachmentType: result.id,
                title: result.getValue('name'),
                isMandatory: result.getValue('custrecord_az_cms_rds_mandatory')
            })).sort(sortAttachments).slice(0,4);
        } catch (error) {
            log.error('Error in getRequiredDocuments', error);
            throw error;
        }
    };



    const sortAttachments = (a, b) => {
        const priorityList = ['Emirates ID', 'Title Deed', 'Ejari / Tenancy Contract'];
    
        // Check priority for `title` in the predefined priority list
        const priorityA = priorityList.indexOf(a.title);
        const priorityB = priorityList.indexOf(b.title);
    
        if (priorityA !== -1 || priorityB !== -1) {
            if (priorityA === -1) return 1; // If `a` is not in the priority list, move it lower
            if (priorityB === -1) return -1; // If `b` is not in the priority list, move it lower
            return priorityA - priorityB; // Sort by index in the priority list
        }
    
        // If neither are in the priority list, sort by `isMandatory` (true first)
        if (a.isMandatory !== b.isMandatory) {
            return a.isMandatory ? -1 : 1;
        }
    
        return 0; // Keep order if all criteria are the same
    };
    

    const createSuccessResponse = (statusCode, data) => JSON.stringify({
        status: statusCode,
        success: true,
        data
    });

    const createErrorResponse = (statusCode, errorMessage) => JSON.stringify({
        status: statusCode,
        success: false,
        error: errorMessage
    });

    return { get: _get };
});
