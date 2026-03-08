/**
 *@NApiVersion 2.1
 *@NScriptType Restlet
 */
define(['N/search', 'N/log','N/record'], function(search, log, record) {

    function get(context) {

    }
    const getNationalities =  () => {
        try{
            const nationalities = search.create({
                type: 'customrecord_az_hcm_country_list',
                filters: ['isinactive', 'is', false],
                columns: [
                    search.createColumn({ name: 'name',sort: search.Sort.ASC }),
                    'internalid'
                ]
            }).run().getRange({ start: 0, end: 1000 });

            const list = [];
            for (let i = 0; i < nationalities.length; i++) {
                const nationality = nationalities[i];
                const obj = {
                    id:nationality.id,
                    name: nationality.getValue('name'),
                }
                list.push(obj);
            }

            return createSuccessResponse(200,list);
        }catch (e) {
            log.debug('error',e)
        }
    }
    const createSuccessResponse = (statusCode, data) => {
        return JSON.stringify({status: statusCode, success: true, data})
    };
    return {
        get: getNationalities,

    }
});
