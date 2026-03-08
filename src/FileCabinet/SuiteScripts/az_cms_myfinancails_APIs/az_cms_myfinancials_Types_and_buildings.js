/**
 * @NApiVersion 2.1
 * @NScriptType Restlet
 */
define(['N/search', 'N/log','N/record'], function(search, log, record) {

    const _get = (context) => {
        try {
            const customerId = context.customerId;
            const language = context.language;

            if (!customerId || !language) {
                return createErrorResponse(400, 'Missing parameters: customerId or language');
            }

            const buildings = getBuildings(customerId);
            if (buildings.length>0) {
               const types = getTypeList();
               return createSuccessResponse(200,{ buildings, types });
            }
            return createErrorResponse(404, 'Unit not found');

        } catch (error) {
            log.error({ title: 'Error in _get', details: error });
            return createErrorResponse(500, 'Internal server error');
        }
    };

    const getBuildings = (customerId) => {
        try {
            const filters = [
                ['isinactive', 'is', false], 'and',
                ['custrecord_az_cms_cu_customer', 'is', customerId]
            ];

            let searchResult = search.create({
                type: 'customrecord_az_cms_customerunit',
                filters: filters,
                columns: [
                    search.createColumn({ name: 'custrecord_az_cms_cu_building', sort: search.Sort.ASC }),
                ]
            });


            const uniqueBuildings = new Set(); // To keep track of unique building IDs

            searchResult = getAllData(searchResult);
            return searchResult.reduce((acc, result) => {
                const buildingId = result.getValue('custrecord_az_cms_cu_building');
                const buildingName = result.getText('custrecord_az_cms_cu_building');

                if (!uniqueBuildings.has(buildingId)) { // Check for duplicates
                    uniqueBuildings.add(buildingId); // Add to Set if unique
                    acc.push({ id: buildingId, buildingName: buildingName }); // Add to results array
                }
                return acc;
            }, []);

        } catch (error) {
            log.error({ title: 'Error in getBuildings', details: error });
        }
    };
    const getAllData = (rs) => {
        try {
            const results = rs.run();
            const searchResults = [];
            let searchid = 0;
            do {
                var resultslice = results.getRange({ start: searchid, end: searchid + 1000 });
                // resultslice.forEach(function (slice) {
                //     searchResults.push(slice);
                //     searchid ++;  // Move index forward
                // }
                // );
                if (resultslice) {
                    searchResults.push(...resultslice);
                    searchid += resultslice.length;  // Move index forward
                }

                log.debug('resultslice', resultslice)

            } while (resultslice.length >= 1000);
            return searchResults;
        } catch (errGetAllData) {
            log.debug('errGetAllData', errGetAllData)
        }
    }
    
    const getTypeList = () => {
        try {
            let caseRecord = record.create({
                type: record.Type.INVOICE,
                isDynamic: true
            });
    
            let typeField = caseRecord.getField({ fieldId: 'custbody_az_cms_activitytype' });
    
            let select_options = typeField.getSelectOptions();
            log.debug('Original select_options', select_options);
    
            // Filter out options with value '1' and '2'
            let filtered_options = select_options.filter(option => option.value !== '3' && option.value !== '2' && option.value !== '4');
            log.debug('Filtered select_options', filtered_options);
    
            return filtered_options;
        } catch (errorgetTypeList) {
            log.debug('errorgetTypeList', errorgetTypeList);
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
    return { get: _get };
});
