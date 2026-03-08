/**
 *@NApiVersion 2.1
 *@NScriptType Restlet
 */
define(['N/record', 'N/search', 'N/file', 'N/log'], function (record, search, file, log) {

    const _get = (context) => {
        try {
            const unitId = context.unitId;
            const customerTypeId = context.customerTypeId;
            const language = context.language ? (context.language).toUpperCase() : context.language;

            if (!unitId || !language || !customerTypeId) {
                return createErrorResponse(400, 'Missing required parameters: unitId, customerTypeId and language are mandatory.');
            }
            return createSuccessResponse(200, getAllData(unitId,customerTypeId));
        } catch (error) {
            log.error('Error in GET Handler', error);
            return createErrorResponse(500, 'Internal server error.');
        }
    };

    const getAllData = (unitId,customerTypeId) => {
        try {
            const moveInInfo = getUnitData(unitId,customerTypeId);

            return {
                moveInInfo
            }
        } catch (error) {
            log.error('Error in getAllData', error);

        }
    };

    const getUnitData = (unitId, customerTypeId) => {
        const buildingSearch = search.create({
            type: 'customrecord_az_cms_unit',
            filters: [['internalid', 'is', unitId], 'and', ['isinactive', 'is', false]],
            columns: [
                { name: 'custrecord_az_cms_building_movoutinfrom', join: 'custrecord_az_cms_unit_building', label: 'moveOutInFrom' },
                { name: 'custrecord_az_cms_moveinguide', join: 'custrecord_az_cms_unit_building', label: 'moveInGuide' },
                { name: 'custrecord_az_cms_building_movoutinto', join: 'custrecord_az_cms_unit_building', label: 'moveOutInTo' },
                { name: 'custrecord_az_cms_building_daysbeforemi', join: 'custrecord_az_cms_unit_building', label: 'daysBeforeMoveIn' },
                { name: 'custrecord__az_dcm_chiller_registration', join: 'custrecord_az_cms_unit_building', label: 'chiller' },
                { name: 'custrecord_az_cms_building_gas_regist', join: 'custrecord_az_cms_unit_building', label: 'gas' },
                { name: 'custrecord_az_cms_sdguide', join: 'custrecord_az_cms_unit_building', label: 'gas' },

                'custrecord_az_cms_unit_building',
                'custrecord_az_cms_unit_type'
            ]
        }).run().getRange({ start: 0, end: 1 });

        log.debug('unitdetails',buildingSearch)
        if (buildingSearch.length === 0) {
            throw new Error(`No unit found for ID: ${unitId}`);
        }

        const building = buildingSearch[0];
        const moveOutInFrom = building.getValue({ name: 'custrecord_az_cms_building_movoutinfrom', join: 'custrecord_az_cms_unit_building' });
        const moveInGuide = building.getValue({ name: 'custrecord_az_cms_moveinguide', join: 'custrecord_az_cms_unit_building' });
        const moveOutInTo = building.getValue({ name: 'custrecord_az_cms_building_movoutinto', join: 'custrecord_az_cms_unit_building' });
        const daysBeforeMoveIn = parseInt(building.getValue({ name: 'custrecord_az_cms_building_daysbeforemi', join: 'custrecord_az_cms_unit_building' })) || 0;
        const unitType = building.getValue('custrecord_az_cms_unit_type');
        const isChiller = building.getValue({ name: 'custrecord__az_dcm_chiller_registration', join: 'custrecord_az_cms_unit_building' });
        const isGas = building.getValue({ name: 'custrecord_az_cms_building_gas_regist', join: 'custrecord_az_cms_unit_building' });
        const bildingid = building.getValue('custrecord_az_cms_unit_building');
        const SDGuide = building.getValue({ name: 'custrecord_az_cms_sdguide', join: 'custrecord_az_cms_unit_building' });

        log.debug('buildindg, hasGas',bildingid + isGas)
        log.debug('buildindg, Chiller',bildingid + isChiller)


        log.debug('moveOutInFrom', moveOutInFrom);
        log.debug('moveInGuide', moveInGuide);
        log.debug('moveOutInTo', moveOutInTo);
        log.debug('daysBeforeMoveIn', daysBeforeMoveIn);

        const nextMoveInDate = calculateFutureDate(daysBeforeMoveIn);
        const attachments = getRequiredDocuments(customerTypeId,unitType, isGas, isChiller);
        const moveInGuidelinesBase64 = getMoveInGuidelines(moveInGuide);
        const securityDepositeGuide = getMoveInGuidelines(SDGuide);
        return {
            moveInFrom: moveOutInFrom,
            moveInTo: moveOutInTo,
            cantMoveInBefore: nextMoveInDate,
            moveInGuidelines: moveInGuidelinesBase64,
            securityDepositeGuide,
            attachments
        };
    };
    const getRequiredDocuments = (customerType, unitType, isGas, isChiller) => {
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
                    ['custrecord_az_cms_rds_requesttype', 'anyof', 249],
                    'and',
                    ['isinactive', 'is', false]
                ],
                columns: ['name', 'custrecord_az_cms_rds_mandatory']
            }).run().getRange({ start: 0, end: 100 });
            log.debug('getRequiredDocuments', searchResults);


            let arr = [];
            for (let i = 0; i < searchResults.length; i++) {
                const result = searchResults[i];
                if(!isChiller && parseInt(result.id) === 90) continue;
                if(!isGas && parseInt(result.id) === 46) continue;
                const obj = {
                    attachmentType: result.id,
                    title: result.getValue('name'),
                    isMandatory: result.getValue('custrecord_az_cms_rds_mandatory') // Convert to boolean
                }
                log.debug('obj', obj);
                arr.push(obj);
            }
            const sortedResults =arr.sort(sortAttachments)
                .slice(0, 6); // Get the top 5 results after sorting
            searchResults.map(result => ({

                attachmentType: result.id,
                title: result.getValue('name'),
                isMandatory: result.getValue('custrecord_az_cms_rds_mandatory') // Convert to boolean
            }))
                .sort(sortAttachments)
                .slice(0, 6); // Get the top 5 results after sorting

            return sortedResults;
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


    const getMoveInGuidelines = (guidelinesField) => {
        try {
            if (!guidelinesField) return null;

            const fileIdMatch = guidelinesField.match(/id=(\d+)/);
            const fileId = fileIdMatch ? fileIdMatch[1] : null;

            if (!fileId) return null;

            const fileObj = file.load({ id: fileId });
            log.debug('fileObj', fileObj);

            return {
                fileName: fileObj.name,
                fileType: fileObj.fileType,
                base64Content: fileObj.getContents()
            };
        } catch (error) {
            log.error('Error in getMoveInGuidelines', error);
            throw error;

        }

    };

    const calculateFutureDate = (daysToAdd) => {
        try {
            log.debug('daysToAdd', daysToAdd);

            const date = new Date();
            date.setDate(date.getDate() + daysToAdd);
            return date.toISOString().split('T')[0];

        } catch (error) {
            log.error('Error in calculateFutureDate', error);
            throw error;
        }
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
