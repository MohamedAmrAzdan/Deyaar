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
                    success:false,
                    status: 400
                };
                return JSON.stringify(response);

            }
            const units = getcustomerUnits(customerId);
            const RequestReasons = getRequestreasons();
            const RequestTypes = getRequestTypes();

            if(units){
                    response={
                        status:200,
                        success:true,
                        units:units,
                        RequestReasons:RequestReasons,
                        RequestTypes:RequestTypes
                    }
                
            }else{
                response={
                    status:404,
                    success:false,
                    errorMessage:'customer unit Not found'
                }
            }
            return JSON.stringify(response);

            
        } catch (error_get) {
            log.debug('error_get',error_get)
            response ={
                errorMessage: 'Internal server error',
                success:false,
                status: 500
            };
             return JSON.stringify(response);
        }
    }

    const getRequestTypes=()=>{
        try {
            const searchResult = search.create({
                type: 'customlist_az_cms_ac_type',
                filters:[
                    ['isinactive','is',false]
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

        } catch (errorgetRequestTypes) {
            log.debug('errorgetRequestTypes',errorgetRequestTypes)
        }
    }

    const getRequestreasons=()=>{
        try {
            const searchResult = search.create({
                type: 'customlist_az_cms_ac_typr',
                filters:[
                    ['isinactive','is',false]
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

        } catch (errorgetRequestreasons) {
            log.debug('errorgetRequestreasons',errorgetRequestreasons)
        }
    }
    const getcustomerUnits=(customerId)=>{
        try {
            let searchResult = search.create({
                type: 'customrecord_az_cms_customerunit',
                filters:[
                    ['isinactive','is',false],'and',
                    ['custrecord_az_cms_cu_customer','is',customerId],'AND',
                    ['custrecord_az_cms_cu_current','is',true],'and',
                    ['custrecord_az_cms_cu_moveout','is',false]
                ],
                columns:['name']
            });

            searchResult = getAllData(searchResult)
            const array = [];
            searchResult.forEach(function(result) {
                const unitObj={
                  id:  result.id,
                  name: result.getValue('name')
                }
                array.push(unitObj);
                return true; // Continue iteration
            });
            if(array.length===0){
                return null;
            }
            return array;

        } catch (errorgetcustomerUnits) {
            log.debug('errorgetcustomerUnits',errorgetcustomerUnits)
        }
    }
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
    return {
        get: _get,
       
    }
});
