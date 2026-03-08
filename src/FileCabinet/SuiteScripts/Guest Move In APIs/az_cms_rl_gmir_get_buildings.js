/**
 * @NApiVersion 2.1
 * @NScriptType Restlet
 */
define(['N/search', 'N/log','N/record'], function(search, log, record) {

    const _get = (context) => {
        try {
            const language = context.language;

            if (!language) {
                return createErrorResponse(400, 'Missing parameter: language');
            }

            const buildings = getBuildings();
            const customerTypes = getCustomerType();
            const customerCategories = getCustomerCategory();

            if (buildings.length>0) {
               return createSuccessResponse(200,{ buildings, customerCategories, customerTypes });
            }
            return createErrorResponse(404, 'buildings not found');

        } catch (error) {
            log.error({ title: 'Error in _get', details: error });
            return createErrorResponse(500, 'Internal server error');
        }
    };

    const getBuildings = () => {
        try {
            const Units = search.create({
                type: 'customrecord_az_cms_building',
                filters: [['custrecord_az_building_allow_guest_movei', 'is', true],'and',
                          ['isinactive','is',false]
                        ],
                columns: [
                    search.createColumn({ name: 'name',sort: search.Sort.ASC }),

                    'internalid','custrecord_az_building_allow_guest_movei'
                ]
            }).run().getRange({ start: 0, end: 1000 });
    
            const uniqueBuildings = new Set(); // To keep track of unique building IDs
    
            return Units.reduce((acc, result) => {
                const buildingId = result.getValue('internalid');
                const buildingName = result.getValue('name');
    
                if (!uniqueBuildings.has(buildingId)) { // Check for duplicates
                    uniqueBuildings.add(buildingId); // Add to Set if unique
                    acc.push({ id: buildingId, buildingName: buildingName, allowGuests: result.getValue('custrecord_az_building_allow_guest_movei')}); // Add to results array
                }
                return acc;
            }, []);
    
        } catch (error) {
            log.error({ title: 'Error in getBuildings', details: error });
        }
    };
    const getCustomerCategory=()=>{
        try {
            const GuestMoveInRec = record.create({
                type: 'customrecord_az_cms_guest_move_in',
                isDynamic: true
            });
    
            const field = GuestMoveInRec.getField({
                fieldId:'custrecord_az_cms_gmi_customer_category'
            })
            log.debug('field',field)

            // Get all options for the 'category' field
            let options = field.getSelectOptions();
            log.debug('options',options)

            return options;
        } catch (error) {
            log.debug('getCustomerCategory',error)
        }
    };
    const getCustomerType=()=>{
        try {
            const searchResult = search.create({
                type: 'customrecord_az_cms_cu_type',
                filters: ['isinactive','is',false],
                columns: [
                    search.createColumn({ name: 'name'}),
                    search.createColumn({ name: 'internalid', sort: search.Sort.ASC }),

                ]
            }).run().getRange(0, 2);
    
            const arr = [];
            searchResult.forEach(function(option) {
                const obj = {
                    id:option.id,
                    name:option.getValue('name') 
                }
                arr.push(obj);
            });

            return arr;
        } catch (error) {
            log.debug('getCustomerType',error)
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
