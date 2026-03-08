/**
 * @NApiVersion 2.1
 * @NScriptType Restlet
 */
define(['N/search','N/file', 'N/log', 'N/record','N/encode'], function(search,file, log, record,encode) {

    const _get = (context) => {
        try {
            const customerId = context.customerId;
            const language = context.language;
            const buildingName = context.buildingName;
            const unitName = context.unitName;
            const unitId = context.unitId;
            const pageSize = context.pageSize;

            if (!customerId || !language) {
                return createErrorResponse(400, 'Missing parameters: customerId or language');
            }

            if (unitId) {
                const unitDetails = getUnitDetails(unitId,customerId);
                if (unitDetails) {
                    return createSuccessResponse(200,{ unitDetails });
                }
                return createErrorResponse(404, 'Unit not found');
            }

            let units = getCustomerUnits(customerId, buildingName, unitName);
            if(units.length>0){
                units = pageSize? units.slice(0,pageSize) : units;
                return createSuccessResponse(200,{ units });
            }
            return createErrorResponse(404,'No Units for this user ')

        } catch (error) {
            log.error({ title: 'Error in _get', details: error });
            return createErrorResponse(500, 'Internal server error');
        }
    };

    const getCustomerUnits = (customerId, buildingName, unitName) => {
        try {
            const filters = [
                ['isinactive', 'is', false],
                'and',
                ['custrecord_az_cms_cu_customer', 'is', customerId]
            ];

            log.debug({ title: 'filters', details: filters });

            if (buildingName) filters.push('and', ['custrecord_az_cms_cu_building.name', 'contains', buildingName]);
            if (unitName) filters.push('and', ['name', 'contains', unitName]);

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
                area:(result.getText('custrecord_az_cms_cu_location')).split(':')[0]
            }));

        } catch (error) {
            log.error({ title: 'Error in getCustomerUnits', details: error });
        }
    };

    const getUnitDetails = (unitId,customerId) => {
        try {
            const searchResult = search.create({
                type: 'customrecord_az_cms_unit',
                filters: [
                    ['isinactive', 'is', false],
                    'and',
                    ['internalid', 'is', unitId],'and',
                    [['custrecord_az_cms_unit_currentowner','is',customerId],'or',
                    ['custrecord_az_cms_unit_currenttenant','is',customerId]]
                ],
                columns: [
                    'name', 'custrecord_az_cms_unit_building', 'custrecord_az_cms_unit_category',
                    'custrecord_az_cms_unit_noofbedrooms', 'custrecord_az_cms_unit_floor',
                    'custrecord_az_cms_unit_mlk_propertyid', 'custrecord_az_cms_unit_location','custrecord_az_cms_unit_totalsaleablearea'
                ]
            }).run().getRange(0, 1);

            if (searchResult.length === 0) return null;

            
            const result = searchResult[0];
            
            const buildingId = result.getValue('custrecord_az_cms_unit_building');
            const buildingRec = record.load({
                type:'customrecord_az_cms_building',
                id:buildingId
        });
            const imageFileId = buildingRec.getValue( 'custrecord1740' );
            let imageFileObj = {}
            if(imageFileId){
                var imageFile = file.load({ id: parseInt(imageFileId) });
                imageFileObj =  {
                    fileName: imageFile.name,
                    fileType: imageFile.fileType,
                    base64Content: imageFile.getContents()
                };
                log.debug('imageFile.fileType',imageFile.fileType)
            }
            const communityId = getCustomerCommunity(result.id);
            const facilities = communityId ? getFacilities(communityId) : 0;
            log.debug('communityId',communityId)
            log.debug('facilities',facilities)

            return {
                id: result.id,
                name: result.getValue('name'),
                building: result.getText('custrecord_az_cms_unit_building'),
                type: result.getValue('custrecord_az_cms_unit_category'),
                floor: result.getValue('custrecord_az_cms_unit_floor'),
                numberOfBedRooms:result.getValue('custrecord_az_cms_unit_noofbedrooms'),
                size: result.getValue('custrecord_az_cms_unit_totalsaleablearea'),
                mollakPropertyId: result.getValue('custrecord_az_cms_unit_mlk_propertyid'),
                area:(result.getText('custrecord_az_cms_unit_location')).split(':')[0],
                location: getUnitLocation(result.getValue('custrecord_az_cms_unit_location')),
                facilities:facilities,
                imageFile:imageFileObj
            };

        } catch (error) {
            log.error({ title: 'Error in getUnitDetails', details: error });
        }
    };

    const getCustomerCommunity = (unitId) => {
        try {
            const searchResult = search.create({
                type: 'customrecord_az_cms_unit',
                filters: [
                    ['isinactive', 'is', false],
                    'and',
                    ['internalid', 'is', unitId]
                ],
                columns: ['custrecord_az_cms_unit_subsidiary']
            }).run().getRange(0, 1);

            return searchResult.length > 0 ? searchResult[0].getValue('custrecord_az_cms_unit_subsidiary') : null;

        } catch (error) {
            log.error({ title: 'Error in getCustomerCommunity', details: error });
        }
    };

    const getFacilities=(commuintyId)=>{
        try {
            const searchResult = search.create({
                type: 'customrecord_az_cms_communityfacility',
                filters:[
                    ['isinactive','is',false],'and',
                    ['custrecord_az_cms_cf_community','is',commuintyId]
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

        } catch (errorgetFacilities) {
            log.debug('errorgetFacilities',errorgetFacilities)
        }
    };

    const getUnitLocation = (locationId) => {
        try {
            const searchResult = search.create({
                type: 'location',
                filters: [
                    ['isinactive', 'is', false],
                    'and',
                    ['internalId', 'is', locationId]
                ],
                columns: ['name', 'longitude', 'latitude']
            }).run().getRange(0, 1);

            if (searchResult.length > 0) {
                const result = searchResult[0];
                return {
                    longitude: result.getValue('longitude'),
                    latitude: result.getValue('latitude')
                };
            }
            return null;

        } catch (error) {
            log.error({ title: 'Error in getUnitLocation', details: error });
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
    };
    return { get: _get };
});
