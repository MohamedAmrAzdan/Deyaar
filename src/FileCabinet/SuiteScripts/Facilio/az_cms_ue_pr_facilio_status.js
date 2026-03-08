/**
 *@NApiVersion 2.1
 *@NScriptType UserEventScript
 */
define(['N/record', 'N/https', 'N/search', 'N/runtime','N/query','N/url'], function (record, https, search, runtime, query, url) {

    function afterSubmit(context) {
        try {
        log.debug('Facilio PR', context.type);
        if (context.type !== context.UserEventType.EDIT) return;

        const newRecord = context.newRecord;

        const newStatus = newRecord.getValue('status');

        log.debug('Facilio PR newStatus',newStatus)
        // Only proceed if status has changed


        log.debug('Facilio PR status start',newStatus )
        const facilioPRId = newRecord.getValue('custbody_az_cms_pr_facilio_id');
        log.debug('Facilio PR facilioPRId',facilioPRId )

        if (!facilioPRId) return;

        const config = getAPIConfig(15);
        const apiUrl = config.api_url;
        const apiKey = config.api_key;
        const headers = buildHeaders(apiKey);
            const body = {
                id: parseInt(facilioPRId),
                data: {
                    netsuite_pr_status_purchaserequest: newStatus,
                    pending_with_purchaserequest: "DCM manager",

                },
                moduleName: "purchaserequest"
            };

            const response = sendToFacilio(apiUrl, body, headers);
        if(response.code !== 0) return;
        log.debug('Facilio PR status response', response);

        const purchaseOrders = getItemLevelPOs(newRecord.id, newRecord,headers )

        }catch (e) {
            log.debug('error in afterSubmit', e)
        }
    }
    //to be disscussed 1 url 2 each edit will send to
    const getPOData=(id)=>{
        try{
            const searchResult = search.create({
                type:search.Type.PURCHASE_ORDER,
                filters:[['internalid','is',id]],
                columns:['tranid','status','customform','custbody_az_cms_po_facilio_id']
            }).run().getRange(0,1);

            if(searchResult.length === 0) {
                return null; // No PO found
            }

            const PO = searchResult[0];
            const POFacilioId = PO.getValue('custbody_az_cms_po_facilio_id');
            if(POFacilioId) return null; // If PO already has Facilio ID

            const obj ={
                name:PO.id,
                "po_referenceid_custom_purchaseorderdetails_1": PO.getValue('tranid'), //netsuite PO referenceID
                "netsuite_po_url_custom_purchaseorderdetails_1":`https://5843142-sb2.app.netsuite.com/app/accounting/print/hotprint.nl?regular=T&formnumber=${PO.getValue('customform')}&trantype=purchord&id=${id}&label=Purchase+Order&printtype=transaction`,
                "netsuite_po_status_custom_purchaseorderdetails_1":PO.getValue('status'),
                //NEtsuite link for PO
            }
            return obj;
        }catch (e) {
            log.debug('error in get PO Data',e)
        }
    }
     function getItemLevelPOs(prId, newRecord, headers) {
        try{
            const lineCount = newRecord.getLineCount({sublistId: 'item'});
            const result = [];

            for (let i = 0; i < lineCount; i++) {
                const itemId = parseInt(newRecord.getSublistValue({
                    sublistId: 'item',
                    fieldId: 'item',
                    line: i
                }));

                const POs = newRecord.getSublistValue({
                    sublistId: 'item',
                    fieldId: 'linkedorder',
                    line: i
                });
                for(let POID of POs){
                    if (POID) {
                        log.debug( 'PO ID', POID);
                        const PO = getPOData(POID);
                        if (!PO) continue;
                        PO.purchase_request_custom_purchaseorderdetails_1 = [{id: prId}];
                        PO.pr_line_custom_purchaseorderdetails_1 = i + 1;
                        const body = {
                            data: PO,
                            "moduleName": "custom_purchaseorderdetails_1"
                        }
                        const response =  sendPOToFacilio(body, headers);
                        const responseModule = response.data.custom_purchaseorderdetails_1;
                        const FacilioId = responseModule ? responseModule.id : null;
                        log.debug('Facilio PO ID', FacilioId);
                        if(FacilioId){
                            const id = submitPOFields(PO.name, {custbody_az_cms_po_facilio_id: String(FacilioId)});
                        }
                    }
                }
                log.debug('PO IDS FROM LINE', POs)
            }
            return result;
        }catch (e) {
            log.debug('error in POs list', e)
        }
    }
    function submitPOFields(poId, fieldValues) {
        try {
            const result = record.submitFields({
                type: record.Type.PURCHASE_ORDER,
                id: parseInt(poId),
                values: fieldValues,
            });
            log.debug('PO Fields Updated', `PO ID: ${poId}, Fields: ${Object.keys(fieldValues).join(', ')}`);
            return result;

        } catch (error) {
            log.error('Error submitting PO fields', `PO ID: ${poId}, Fields: ${Object.keys(fieldValues).join(', ')}, Error: ${error.message}`);
            throw error;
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
    const sendPOToFacilio = (body, headers)=>{
        try {
            const url = 'https://app.facilio.ae/maintenance/api/v3/modules/custom_purchaseorderdetails_1'
            const response = https.post({
                url,
                headers,
                body: JSON.stringify(body)
            });
            log.debug('Facilio PO Request', body);

            log.debug('Facilio PO Response', response.body);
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

    // Export functions for testing
    if (typeof module !== 'undefined' && module.exports) {
        // Node.js/Jest testing environment
        module.exports = {
            afterSubmit,
            getPOData,
            getItemLevelPOs,
            submitPOFields,
            sendToFacilio,
            sendPOToFacilio,
            getAPIConfig,
            buildHeaders
        };
    } else {
        // NetSuite environment
        return { beforeSubmit:afterSubmit };
    }
});
