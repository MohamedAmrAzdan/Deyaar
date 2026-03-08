/**
 *@NApiVersion 2.1
 *@NScriptType Restlet
 */
 define(['N/search', 'N/render','N/record','N/file', 'N/log', 'N/encode',], function(search,render, record,file, log,encode) {

    const _get = (context) => {
        try {
            const customerId = context.customerId;
            const language = context.language;
            const pageSize = context.pageSize;

            if ( !customerId || !language ) {
                return createErrorResponse(400,'Missing parameters');
            }

          
            let advertisements = getAllAds(customerId);
            advertisements = pageSize ? advertisements.slice(0, pageSize) : advertisements;

         
            if (advertisements.length > 0) return createSuccessResponse(200,advertisements);
            return createErrorResponse(404,'Not found');
            

        } catch (error_get) {
            log.error('Error in _get', error_get);
            return createErrorResponse(500,'Internal Server error ');
        }
    };

    const getAllAds= (customerId) => {
        try {
            const customerInfo = getCustomerBuildings(customerId);
            if(!customerInfo) return {};

            const buildings = customerInfo.map(obj => obj.building);
            const types = customerInfo.map(obj => obj.type);

             const filters = [
                    ['custrecord_az_cms_cm_approved', 'is', true],'and',//approved
                    ['custrecord_az_cms_cm_status','is',1],'and',//active
                    ['custrecord_az_cms_cm_content_type','is',2],'and',//type
                    [
                        ['custrecord_az_cms_cm_all_builldings','is',true],'or',
                        ['custrecord_az_cms_cm_building','anyof', buildings]
                      ],'and',
                    [['custrecord_az_cms_cm_owner_tenant','is',true],'or',
                    ['custrecord_az_cms_cm_unit_type','anyof', types]]
            ];
            
            const searchResult = search.create({
                type: 'customrecord_az_cms_content_management',
                filters: filters,
                columns: [
                    'internalid',
                    search.createColumn({
                        name: 'custrecord_az_cms_cm_ad_seq',
                        sort: search.Sort.ASC
                    }),//ad seq
                    search.createColumn({name: 'custrecord_az_cms_cm_display_from', sort: search.Sort.DESC }),//display from
                    'name',
                  //  'custrecord1736',//all building
                   // 'custrecord1731',//type
                    //'custrecord1732',//active
                   // 'custrecord1734',//to
                    'custrecord_az_cms_cm_message',//message
                    'custrecord_az_cms_cm_content_link',//link
                    'custrecord_az_cms_cm_banner',//banner

                ]
            }).run().getRange(0, 100);
            
            const Allerts = [];

            for (let i = 0; i < searchResult.length; i++) {
                const result = searchResult[i];
                const Allert = {
                    id: result.id,
                    title: result.getValue('name'),
                    creationDate:result.getValue('custrecord_az_cms_cm_display_from'),
                  //important: result.getValue('custrecord1742'),
                    //endDate: result.getValue('custrecord1734'),
                    message:result.getValue('custrecord_az_cms_cm_message'),
                    link:result.getValue('custrecord_az_cms_cm_content_link'),
                    banner:getBanner(result),
                   };
                   Allerts.push(Allert)
            }
            return Allerts ;
        } catch (error) {
            log.error({ title: 'Error getAds', details: error });
        }
    };
    const getCustomerBuildings=(customerId)=>{
        try {
            const searchResult = search.create({
                type: 'customrecord_az_cms_customerunit',
                filters:[
                    ['isinactive','is',false],'and',
                    ['custrecord_az_cms_cu_customer','is',customerId],'AND',
                    ['custrecord_az_cms_cu_current','is',true],'and',
                    ['custrecord_az_cms_cu_moveout','is',false]
                ],
                columns:['custrecord_az_cms_cu_building', 'custrecord_az_cms_cu_type']
            }).run().getRange(0,100);

            const buildings = new Map();

            searchResult.forEach(function(result) {
                const typeAndBuilding = {
                    type: result.getValue('custrecord_az_cms_cu_type'),
                    building : result.getValue('custrecord_az_cms_cu_building')
                }
                
                if (!buildings.has(typeAndBuilding)) {
                    buildings.set(typeAndBuilding, true);
                }
                return true; // Continue iteration
            });
            if(buildings.size > 0){
                return Array.from(buildings.keys());
            }
            return null;
        } catch (errorgetCustomerBuildings) {
            log.debug('errorgetCustomerBuildings',errorgetCustomerBuildings)
        }
    };
    
    function getBanner(rec) {
        try {
            const imageFileId = rec.getValue( 'custrecord_az_cms_cm_banner' );
            var imageFile = file.load({ id: parseInt(imageFileId) });
            const imageFileObj =  {
                fileName: imageFile.name,
                fileType: imageFile.fileType,
                base64Content: imageFile.getContents()
            };
            return imageFileObj
        } catch (error) {
            log.debug('errorgetBanner',error)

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
    };
});
