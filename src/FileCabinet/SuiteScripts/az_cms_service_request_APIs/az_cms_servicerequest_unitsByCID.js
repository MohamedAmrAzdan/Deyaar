/**
 *@NApiVersion 2.1
 *@NScriptType Restlet
 */
 define(['N/search','N/record'], function(search,record) {

    const _get=(context)=> {
        try {
            const customerId = context.customerId;
            const language = context.language;
            let response ={}

            if(!customerId || !language){
                response = {
                    errorMessage: 'Missing parameters',
                    status: 400
                };
            }
            if(customerId){
                const units = getcustomerUnits(customerId);
                const types = getTypeList();
                    response={
                        status:200,
                        units:units,
                        types:types

                    }
            }
            return JSON.stringify(response);

            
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
                    ['isinactive', 'is', false],
                    'and',
                    ['custrecord_az_cms_cu_customer', 'is', customerId],'and',
                    ['custrecord_az_cms_cu_current','is',true],'and',
                    ['custrecord_az_cms_cu_moveout','is',false]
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
    const getTypeList=()=>{
        try {
            let caseRecord = record.create({
                type: record.Type.SUPPORT_CASE,
                isDynamic: true
            });
    
            let typeField = caseRecord.getField({ fieldId: 'category' });
            log.debug("typeField", typeField)
    
            let select_options = typeField.getSelectOptions();
    
    
            return select_options
            log.debug("select_options", select_options)
            // var caseTypeSearch = search.create({
            //     type: 'supportcase',
            //     columns: [
            //         search.createColumn({
            //             name: 'category',
            //             summary: search.Summary.GROUP
            //         })
            //     ],
            //     filters:[['isinactive','is',false]
            // ]
            // });

            // log.debug('caseTypeSearch',caseTypeSearch);

            // const caseTypes = [];
            
            // caseTypeSearch.run().each(function(result) {
            //     caseTypes.push({
            //         id: result.getValue({ name: 'category', summary: search.Summary.GROUP }),
            //         name: result.getText({ name: 'category', summary: search.Summary.GROUP })
            //     });
            //     return true;
            // });
            // return caseTypes;
        } catch (errorgetTypeList) {
            log.debug('errorgetTypeList',errorgetTypeList)
        }
    }
    return {
        get: _get,
    }
});
