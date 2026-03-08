/**
 *@NApiVersion 2.1
 *@NScriptType Restlet
 */
define(['N/record', 'N/search', 'N/file', 'N/log'], function (record, search, file, log) {

    const _get = (context) => {
        try {
            const buildingId = context.buildingId;
            const language = (context.language).toUpperCase();

            if (!buildingId || !language) {
                return createErrorResponse(400, 'Missing required parameters: buildingId and language are mandatory.');
            }
            return createSuccessResponse(200, getBuildingUnits(buildingId));


        } catch (error) {
            log.error('Error in GET Handler', error);
            return createErrorResponse(500, 'Internal server error.');
        }
    };

    const getAllBuildingUnits = (buildingId) => {
        try {
            const Units = search.create({
                type: 'customrecord_az_cms_unit',
                filters: [
                    ['isinactive', 'is', false],
                    'and',
                    ['custrecord_az_cms_unit_building', 'is', buildingId]

                    //     ,'and,'
                    //    ['custrecord_az_cms_cu_current','is',true]
                ],
                columns: ['name']
            }).run().getRange({ start: 0, end: 1000});

            let arr = [];
            for (let i = 0; i < Units.length; i++) {
                const unitObj = {
                    id:Units[i].id,
                    name:Units[i].getValue('name'),
                    //current:Units[i].getValue('custrecord_az_cms_cu_current'),
                    //allowguests:Units[i].getValue('custrecord_az_cms_cu_unit.custrecord_az_cms_allow_gmi'),
                }
                arr.push(unitObj);
            }
            log.debug('search units', arr);

            // arr = cleanData(arr)
            log.debug('search avalable units', arr);

            return arr;
        } catch (error) {
            log.error('Error in getBuildingUnits', error);

        }
    };
    const getBuildingUnits = (buildingId) => {
        try {
            const Units = search.create({
                type: 'customrecord_az_cms_customerunit',
                filters: [
                    ['isinactive', 'is', false],
                    'and',
                    ['custrecord_az_cms_cu_building', 'is', buildingId]
                    ,'and',
                    ['custrecord_az_cms_cu_unit.custrecord_az_cms_allow_gmi','is',true]
                    //     ,'and,'
                    //    ['custrecord_az_cms_cu_current','is',true]
                ],
                columns: ['name','custrecord_az_cms_cu_unit','custrecord_az_cms_cu_current']
            }).run().getRange({ start: 0, end: 1000});

            let arr = [];
            for (let i = 0; i < Units.length; i++) {
                const unitObj = {
                    id:Units[i].getValue('custrecord_az_cms_cu_unit'),
                    name:Units[i].getText('custrecord_az_cms_cu_unit'),
                    current:Units[i].getValue('custrecord_az_cms_cu_current'),
                    allowguests:Units[i].getValue('custrecord_az_cms_cu_unit.custrecord_az_cms_allow_gmi'),
                }
                arr.push(unitObj);
            }
            log.debug('search units', arr);

            arr = cleanData(arr)
            log.debug('search avalable units', arr);

            return arr;
        } catch (error) {
            log.error('Error in getBuildingUnits', error);

        }
    };
    function cleanData(data) {
        log.debug('data', data);

        // Step 1: Find names that have at least one `current: true`
        let namesToRemove = [];
        for (let i = 0; i < data.length; i++) {
            const item = data[i];
            const current = item.current;
            const name = item.name;

            if (current=='T') {
                namesToRemove.push(item.id);
            }
        }
        const uniquenamesToRemove = [...new Set(namesToRemove)];


        log.debug('uniquenamesToRemove', uniquenamesToRemove);

        // Step 2: Filter out all objects with those names
        let filteredData = data.filter(function(value){

            return !(uniquenamesToRemove.includes(value.id))
        }  );
        log.debug('filterd', filteredData);

        // Step 3: Remove duplicates based on `name`
        const uniqueData = [...new Map(filteredData.map(item => [item.id, item])).values()];


        return uniqueData;
    }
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
