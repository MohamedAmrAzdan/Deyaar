/**
 *@NApiVersion 2.1
 *@NScriptType UserEventScript
 */
define(['N/record', 'N/https', 'N/search', 'N/runtime','N/query','N/url'], function (record, https, search, runtime, query, url) {

    function afterSubmit(context) {
        try {

                const newRecord = context.newRecord;

                const newStatus = newRecord.getValue('status');

                log.debug('Facilio PO newStatus', newStatus)
                const facilioPOId = newRecord.getValue('custbody_az_cms_po_facilio_id');
                const facilioPRId = newRecord.getValue('custbody_az_cms_pr_facilio_id');
                log.debug('Facilio PO facilioPOId', facilioPOId)
                log.debug('Facilio PO facilioPRId', facilioPRId)

                if (!facilioPRId) return;
                if (!facilioPOId) {
                    searchAndSavePRWithFacilioId(facilioPRId)
                    return;
                };

                const config = getAPIConfig(15);
                const apiKey = config.api_key;
                const headers = buildHeaders(apiKey);
                const body = {
                    id: parseInt(facilioPOId),
                    data: {
                        netsuite_po_status_custom_purchaseorderdetails_1: newStatus,
                        netsuite_po_url_custom_purchaseorderdetails_1: "URL",

                    },
                    moduleName: "custom_purchaseorderdetails_1"
                };
                const apiUrl = 'https://teyifpxgibl7clpkkfz5ntj3ne0goiho.lambda-url.us-west-2.on.aws?url=https://app.facilio.ae/maintenance/api/v3/modules/custom_purchaseorderdetails_1'
                const response = sendToFacilio(apiUrl, body, headers);

        } catch (e) {
            log.debug('error in afterSubmit', e)
        }
    }


    function searchAndSavePRWithFacilioId(facilioId) {
        try {

            log.debug('Starting PR search with Facilio ID', facilioId);
            const prSearch = search.create({
                type: search.Type.PURCHASE_REQUISITION,
                filters: [
                    ['custbody_az_cms_pr_facilio_id', 'is', facilioId]
                ],
                columns: [
                    search.createColumn({
                        name: 'internalid',
                        sort: search.Sort.DESC // or search.Sort.ASC
                    })
                ]
            });

            const searchResults = prSearch.run().getRange(0, 1);
            log.debug('Found PR records with Facilio ID', searchResults.length);
            const searchResult = searchResults[0];
            const prId = searchResult.id;
            log.debug('Processing PR', {prId});
            callSuitelet(prId,record.Type.PURCHASE_REQUISITION)

        } catch (error) {
            log.debug('Error in searchAndSavePRWithFacilioId', error);
        }
    }
    function callSuitelet(recordId, recordType) {
        try {
            var suiteletUrl = url.resolveScript({
                scriptId: 'customscript_az_cms_sl_trigger_ue',
                deploymentId: 'customdeploy_az_cms_sl_trigger_ue',
                returnExternalUrl: true
            });
            var response = https.post({
                url: suiteletUrl,
                body: {
                    rec_id: recordId,
                    rec_type: recordType
                }
            })
            log.debug('suitelet invoice response', response)
        }
        catch (err) {
            log.debug('err in calling suitelet', err)
        }
    }

    const sendToFacilio=(url, body, headers)=>{
        try {
            const response = https.post({
                url,
                headers,
                body: JSON.stringify(body)
            });
            log.debug('Facilio Update Request', body);

            log.debug('Facilio Update Response', response.body);
            return JSON.parse(response.body);
        } catch (e) {
            log.debug('error in sendToFacilio', e)
        }
    }
    const getAPIConfig=(id)=>{
        try {
            const resultSet = query.runSuiteQL({
                query: ` 
                    SELECT custrecord_az_dcm_facilio_config_key AS API_KEY, custrecord_az_dmc_facilio_config_url AS API_URL
                    FROM customrecord_az_dcm_facilio_configration
                    WHERE id = ${id}`
            });
            const results = resultSet.asMappedResults();
            log.debug('Facilio Config', results[0]);
            return results[0];
        }catch (e) {
            log.debug('error in getAPIConfig', e)
        }
    }
    function buildHeaders(apiKey) {
        return {
            'Content-Type': 'application/json',
            'x-api-key': apiKey,
            'x-version': 'revive',
            //'x-org-group': 'v2'
        };
    }
    return {
        afterSubmit,
    };
});
