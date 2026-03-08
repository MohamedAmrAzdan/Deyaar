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
            const buildingId = result.getValue('custrecord_az_cms_cu_building');
            const masterUnitId = result.getValue('custrecord_az_cms_cu_unit');

            const unitType = getFieldValue(masterUnitId);
            const buildingData = getBuildingData(buildingId);

            const attachments = getRequiredDocuments(customerType, unitType, buildingData.hasgas, buildingData.hasChiller);
            const moveInGuideFile = getMoveInGuidelines(buildingData.moveInGuidelines);
            const securityDepositeGuide = getMoveInGuidelines(buildingData.SDGuide);

            return {
                moveInFrom: buildingData.moveInFrom,
                moveInTo:buildingData.moveInTo,
                cantMoveInBefore: buildingData.cantMoveInBefore,
                moveInGuidelinesFile: moveInGuideFile,
                securityDepositeGuide,
                attachments
            };

        } catch (error) {
            log.error('Error in getCustomerUnitData', error);
            throw error;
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
                'custrecord_az_cms_building_daysbeforemi',
                'custrecord_az_cms_building_gas_regist',
                'custrecord__az_dcm_chiller_registration',
                'custrecord_az_cms_sdguide'
            ]
        }).run().getRange({ start: 0, end: 1 });

        if (buildingSearch.length === 0) {
            throw new Error(`No Building found for ID: ${buildingId}`);
        }

        const building = buildingSearch[0];
        const daysBeforeMoveIn = parseInt(building.getValue('custrecord_az_cms_building_daysbeforemi'), 10);
        const SDGuide = building.getValue('custrecord_az_cms_sdguide');
        const gas = building.getValue('custrecord_az_cms_building_gas_regist');
        const Chiller = building.getValue('custrecord__az_dcm_chiller_registration');

        return {
            moveInFrom: building.getValue('custrecord_az_cms_building_movoutinfrom'),
            moveInTo: building.getValue('custrecord_az_cms_building_movoutinto'),
            cantMoveInBefore: calculateFutureDate(daysBeforeMoveIn),
            moveInGuidelines: building.getValue('custrecord_az_cms_moveinguide'),
            SDGuide,
            hasgas:gas,
            hasChiller:Chiller
        };
    };

   
    const getRequiredDocuments = (customerType, unitType, hasGas, hasChiller) => {
        try {
            log.debug('customerType', customerType);
            log.debug('unitType', unitType);
            log.debug('hasGas', hasGas);
            log.debug('hasChiller', hasChiller);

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

            const filteredResults = searchResults.filter(result => {
                const docId = parseInt(result.id, 10); // Ensure id is treated as a number
                if (!hasChiller && docId === 36) return false; // Exclude if !hasChiller and docId is 36
                if (!hasGas && docId === 46) return false;    // Exclude if !hasGas and docId is 46
                return true; // Include all other results
            });
    
            return filteredResults.map(result => ({
                attachmentType: result.id,
                title: result.getValue('name'),
                isMandatory: result.getValue('custrecord_az_cms_rds_mandatory')
            })).sort(sortAttachments).slice(0,5);
        } catch (error) {
            log.error('Error in getRequiredDocuments', error);
            throw error;
        }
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
                fileType:  'application/'+ (fileObj.fileType).toLowerCase(),
                base64Content: fileObj.getContents()
            };
        } catch (error) {
            log.error('Error in getMoveInGuidelines', error);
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

    const calculateFutureDate = (daysToAdd) => {
        try {
            const date = new Date();
            date.setDate(date.getDate() + daysToAdd);
            const day = String(date.getDate()).padStart(2, '0'); // Ensure 2 digits
            const month = String(date.getMonth() + 1).padStart(2, '0'); // Months are 0-indexed
            const year = date.getFullYear();
    
            return `${day}/${month}/${year}`; // Format as dd-mm-yyyy
           // return date.toISOString().split('T')[0];

        } catch (error) {
            log.error('Error in calculateFutureDate', error);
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
