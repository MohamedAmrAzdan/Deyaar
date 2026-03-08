/**
 *@NApiVersion 2.1
 *@NScriptType Restlet
 */
 define(['N/search'], function(search) {

    const _get=(context)=> {
        try {
            const customerUnitId = context.customerUnitId;
            const language = context.language;
            let response ={}

            if(!customerUnitId||!language){
                response = {
                    errorMessage: 'Missing parameters',
                    status: 400
                };
                return JSON.stringify(response);
            }
            if(customerUnitId){
                const communityId = getcustomerCommunity(customerUnitId);
                log.debug('communityId',communityId)

                if(communityId){
                    const facilities = getFacilities(communityId);
                    response={
                        status:200,
                        facilities:facilities
                    }
                }else{
                    response={
                        status:200,
                        facilities:[]
                    }
                }
                return JSON.stringify(response);  
            }

            
        } catch (error_get) {
            log.debug('error_get',error_get)
            response ={
                errorMessage: 'Internal server error',
                status: 500
            };
             return JSON.stringify(response);
        }
    }


    const getcustomerCommunity=(customerUnitId)=>{
        try {
            const searchResult = search.create({
                type: 'customrecord_az_cms_customerunit',
                filters:[
                    ['isinactive','is',false],'and',
                    ['internalid','is',customerUnitId]
                ],
                columns:['custrecord_az_cms_cu_oasubsidiary']
            }).run().getRange(0,1);

            const communityId = searchResult[0].getValue('custrecord_az_cms_cu_oasubsidiary');
            return communityId;

        } catch (errorgetcustomerCommunity) {
            log.debug('errorgetcustomerCommunity',errorgetcustomerCommunity)
        }
    }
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
    }

    return {
        get: _get,
       
    }
})