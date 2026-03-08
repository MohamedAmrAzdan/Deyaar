/**
 *@NApiVersion 2.1
 *@NScriptType Restlet
 */
 define(['N/search'], function(search) {

    const _get=(context)=> {
        try {
            const customerId = context.customerId;
            const language = context.language;
            let response ={}

            if(!customerId||!language){
                response = {
                    errorMessage: 'Missing parameters',
                    status: 400
                };
            }
           
             const units = getcustomerUnits(customerId);
             if(units.length>0){
                 return JSON.stringify({status:200,units:units});
             }
             return JSON.stringify({status:404,message:"NO units for customer Id: " + customerId});

            
        } catch (error_get) {
            log.debug('error_get',error_get)
            response ={
                errorMessage: 'Internal server error',
                status: 500
            };
             return JSON.stringify(response);
        }
    }

    const getcustomerUnits=(customerId)=>{
        try {
            const searchResult = search.create({
                type: 'customrecord_az_cms_customerunit',
                filters:[
                    ['isinactive','is',false],'and',
                    ['custrecord_az_cms_cu_customer','is',customerId],'AND',
                    ['custrecord_az_cms_cu_current','is',true],
                    // 'and',
                    // ['custrecord_az_cms_cu_moveout','is',false]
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

        } catch (errorgetcustomerUnits) {
            log.debug('errorgetcustomerUnits',errorgetcustomerUnits)
        }
    }
    return {
        get: _get,
       
    }
});
