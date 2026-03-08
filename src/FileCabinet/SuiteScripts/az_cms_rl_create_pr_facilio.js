/**
 *@NApiVersion 2.1
 *@NScriptType Restlet
 */
define(['N/record', 'N/search','N/query'], function (record, search, query) {

        const _post = (context) => {
                try {
                        const entity = context.entity;
                        const memo = context.memo;
                        const departmentId = context.departmentId;
                        const locationId = context.locationId;
                        const items = context.items;
                        const buildingId = context.buildingId;
                        const requisitionType = context.requistionType;
                        const preparerId = context.preparerId;
                        const date  = parseNetSuiteDate(context.datee);
                        const subsediary = context.subsediary;
                        const classs = context.classs;
                        const facilioId = context.facilioId;
                        log.debug('context',context)

                        // Validate required fields
                        if (!items || !Array.isArray(items) || items.length === 0) {
                                return createErrorResponse(400, 'Missing required field: items');
                        }
                        if (!entity || !memo || !buildingId || !preparerId || !date || !requisitionType || !subsediary || !classs) {
                                return createErrorResponse(400, 'Missing required fields: entity, memo, buildingId, preparerId, datee, requisitionType, subsediary, classs');
                        }
                        if (!facilioId) {
                                return createErrorResponse(400, 'Missing required field: facilioId');
                        }

                        const prId = createPurchaseRequisition(entity, memo, departmentId, locationId, items, buildingId, requisitionType, preparerId, date, subsediary, classs, facilioId);
                        if (typeof (prId) === 'number') {
                                log.debug('Purchase Requisition Created', `PR ID: ${prId}`);
                                const referenceNumber = search.lookupFields({
                                        type: record.Type.PURCHASE_REQUISITION,
                                        id: prId,
                                        columns:'tranid'
                                });
                                log.debug(referenceNumber);
                                return createSuccessResponse(200, {
                                        "pr": prId,
                                        "referenceId" :  referenceNumber.tranid,
                                        "message" : "PR successfully  created"
                                });
                        }else{
                               return prId
                        }


                        return createErrorResponse(500, 'Failed to create Purchase Requisition');

                } catch (error) {
                        log.debug('Error creating PR', error);
                        return createErrorResponse(500, error.message);
                }
        };
    const GetPOs = (context) => {
        try {
            log.debug('PR Facilio POs Request', context);

            // Validate input parameters
            if (!context || !context.prNetSuiteId) {
                return  createErrorResponseGet(400, 'Missing required parameter: prNetSuiteId');
            }

            const prId = context.prNetSuiteId;

            // Validate PR ID is numeric
            if (isNaN(prId) || parseInt(prId) <= 0) {
                return  createErrorResponseGet(400, 'Invalid prNetSuiteId - must be a positive integer');
            }

            log.debug('Processing PR ID', prId);

            // Load the Purchase Request record
            let prRecord;
            try {
                prRecord = record.load({
                    type: record.Type.PURCHASE_REQUISITION,
                    id: parseInt(prId)
                });
                log.debug('PR Record Loaded', `PR ID: ${prId}`);
            } catch (loadError) {
                log.error('Error loading PR record', loadError);
                return createErrorResponseGet(500,`Purchase Request with ID ${prId} not found or access denied. 
                                    details: ${loadError.message}`)
            }

            // Get current Facilio ID value
            const currentFacilioId = prRecord.getValue({
                fieldId: 'custbody_az_cms_pr_facilio_id'
            });

            log.debug('Current Facilio ID', currentFacilioId);

            // Check if Facilio ID is not empty
            if (!currentFacilioId || currentFacilioId.toString().trim() === '') {
                return createErrorResponseGet(404,`Purchase Request with ID ${prId} not found or access denied. PR Facilio ID is empty` )
            }

            let savedRecordId;
            try {
                savedRecordId = prRecord.save({
                    enableSourcing: true,
                    ignoreMandatoryFields: true
                });
                log.debug('PR Record Saved', `Saved PR ID: ${savedRecordId}`);
            } catch (saveError) {
                log.debug('Error saving PR record', saveError);
            }
            const POs = getItemLevelPOs(prId,prRecord);
            if(POs.length === 0) return createErrorResponseGet(404,`No linked Purchase Orders found for PR ID ${prId} .` )
            return createSuccessResponse(200,POs)

        } catch (error) {
            log.debug('Unexpected error in PR Facilio Check', error);
            return createErrorResponseGet(500,'Unexpected error: ' + error.message);
        }
    }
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
            if(!POFacilioId) return null; // If PO already has Facilio ID

            const obj ={
                "po_netsuiteid":PO.id,
                "po_referenceid": PO.getValue('tranid'), //netsuite PO referenceID
                "PO_facilioid":POFacilioId,
            }
            return obj;
        }catch (e) {
            log.debug('error in get PO Data',e)
        }
    }
    function getItemLevelPOs(prId) {
        try{
            const newRecord = record.load({
                type: record.Type.PURCHASE_REQUISITION,
                id:prId
            })
            const lineCount = newRecord.getLineCount({sublistId: 'item'});
            let POsArray = [];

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
                        POsArray.push(PO);
                    }
                }
                log.debug('PO IDS FROM Facilio', POsArray)
                log.debug('PO IDS FROM LINE', POs)
            }
            return POsArray;
        }catch (e) {
            log.debug('error in POs list', e)
        }
    }
        const createPurchaseRequisition = (entity, memo, departmentId, locationId, items, buildingId, requistionType, preparerId, datee, sub, classs, facilioId) => {
                try {
                        departmentId = 6;
                        const pr = record.create({
                                type: record.Type.PURCHASE_REQUISITION,
                                isDynamic: true
                        });

                        // Set main fields
                        if (requistionType) pr.setValue({ fieldId: 'custbody17', value: requistionType });
                        if (preparerId) pr.setValue({ fieldId: 'custbody_az_dcm_preparer', value: preparerId });
                        if (buildingId) pr.setValue({ fieldId: 'custbody_az_cms_building', value: buildingId });
                        if (entity) pr.setValue({ fieldId: 'entity', value: entity });
                        if (memo) pr.setValue({ fieldId: 'memo', value: memo });
                        if (departmentId) pr.setValue({ fieldId: 'department', value: departmentId });
                        if (locationId) pr.setValue({ fieldId: 'location', value: locationId });
                        if (datee) pr.setValue({ fieldId: 'trandate', value: datee });
                        if (sub) pr.setValue({ fieldId: 'subsidiary', value: sub });
                        if (classs) pr.setValue({ fieldId: 'class', value: classs });
                        if (classs) pr.setValue({ fieldId: 'custbody_az_cms_pr_facilio_id', value: facilioId });


                        const errors = [];

                        for (let i = 0; i < items.length; i++) {
                                const item = items[i];
                                const lineNumber = i + 1;

                                // Validate required item fields
                                if (!item.itemId || !item.quantity || !item.budgetDate || !item.description) {
                                        errors.push(`Line ${lineNumber}: Missing one or more required fields (itemId, quantity, budgetDate, description)`);
                                        continue;
                                }

                                // Fetch account and budget ledger
                                let accountId;
                                try {
                                        accountId = getAccountFromItem(item.itemId);
                                } catch (e) {
                                        errors.push(`Line ${lineNumber}: Unable to fetch account from item ${item.itemId}`);
                                        continue;
                                }

                                const amount = item.quantity * item.rate;

                                const budgetLedger = findBudgetLedger(accountId, sub, item.budgetDate);
                                const budgetLedgerId = budgetLedger.id;
                                if (!budgetLedgerId) {
                                        errors.push(`Line ${lineNumber}: No budget ledger found for item ${item.itemId} (Account: ${accountId}, Subsidiary: ${sub}, Year: ${item.budgetDate})`);
                                        continue;
                                }
                                const budgetLedgerAmount = budgetLedger.remainingamount;
                                const budgetLedgerAmountDifference = budgetLedgerAmount - amount;

                                if (budgetLedgerAmountDifference < 0) {
                                        errors.push(`Line ${lineNumber}: Amount item: ${item.itemId} Exceeds The Remaining Budget Amount by ${-1 * budgetLedgerAmountDifference})`);
                                        continue;
                                }

                                log.debug('budgetLedgerId',budgetLedgerId)



                                // Add item to sublist
                                pr.selectNewLine({ sublistId: 'item' });
                                pr.setCurrentSublistValue({ sublistId: 'item', fieldId: 'item', value: item.itemId });
                                pr.setCurrentSublistValue({ sublistId: 'item', fieldId: 'quantity', value: item.quantity });
                                pr.setCurrentSublistValue({ sublistId: 'item', fieldId: 'custcol_az_p2p_budgetledgerlink', value: budgetLedgerId });
                                pr.setCurrentSublistValue({ sublistId: 'item', fieldId: 'custcol7', value: parseNetSuiteDate(item.budgetDate) });
                                pr.setCurrentSublistValue({ sublistId: 'item', fieldId: 'description', value: item.description });

                                if (item.rate !== undefined) {
                                        pr.setCurrentSublistValue({ sublistId: 'item', fieldId: 'estimatedrate', value: item.rate });
                                        pr.setCurrentSublistValue({ sublistId: 'item', fieldId: 'estimatedrate', value: item.rate*item.quantity });

                                }

                                pr.commitLine({ sublistId: 'item' });
                        }

                        // If any validation errors exist, return them
                        if (errors.length > 0) {
                                return createErrorResponse(400, 'Item validation errors'+ errors);
                        }

                        const prId = pr.save({ ignoreMandatoryFields: false });
                        return prId;

                } catch (error) {
                        log.debug('createPurchaseRequisition', error.message);
                        return createErrorResponse(400, error.message);
                }
        };
        function parseNetSuiteDate(dateString) {
                const [day, month, year] = dateString.split('/');
                return new Date(Number(year), Number(month) - 1, Number(day)); // Month is 0-indexed
        }
        const findBudgetLedger = (accountId, subsidiaryId, date) => {
                try{
                        const BD = getBudgetDefinition(date)
                const ledgerSearch = search.create({
                        type: 'customrecord_az_rtr_ledger', // Change to your actual record type
                        filters: [
                                ['custrecord_az_rtr_ledger_account', 'is', accountId],
                                'AND',
                                ['custrecord_az_rtr_ledger_subsidiary', 'is', subsidiaryId],
                                'AND',
                                ['custrecord_az_rtr_ledger_bd', 'is', BD]
                        ],
                        columns: ['internalid','custrecord_az_rtr_ledger_remainingamount']
                });

                const results = ledgerSearch.run().getRange({ start: 0, end: 1 });
                log.debug('findBudgetLedger', results);
                const id = results && results.length > 0 ? results[0].id : null;
                const amount = results && results.length > 0 ? results[0].getValue('custrecord_az_rtr_ledger_remainingamount') : null;
                return {
                        id: id,
                        remainingamount: amount,
                } ;
                }catch (e) {
                        log.debug('Error findBudgetLedger', e);
                }
        };
        const getBudgetDefinition=(formattedDate)=> {
                try {
                        log.debug('formattedDate', formattedDate);
                        let sql = `
            SELECT id, name
            FROM customrecord_az_rtr_bd
            WHERE custrecord_az_rtr_bd_startdate <= ? AND custrecord_az_rtr_bd_endate >= ?`;

                        const params = [ formattedDate, formattedDate];


                        const result = query.runSuiteQL({ query: sql, params: params }).asMappedResults();
                        log.debug('findBudgetLedgerDifi', result[0].id);
                        return result[0].id;

                } catch (error) {
                        log.debug('Error in getBudgetLedgerRecord', error);
                }
        }
        const getAccountFromItem = (itemId) => {
                try{
                        const result = search.lookupFields({
                                type: 'item',
                                id: itemId,
                                columns: ['expenseaccount']
                        });

                        log.debug('found item account', result);

                        // Return the first available account (based on item type)
                        return result.expenseaccount[0].value;
                }catch(e){
                        log.debug('getAccountFromItem error', e);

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
                        message: 'PR creation failed',
                        error: errorMessage
                });
        };
    const createErrorResponseGet = (statusCode, errorMessage) => {
        return JSON.stringify({
            status: statusCode,
            success: false,
            error: errorMessage
        });
    };
        return {
                post: _post,
            get:GetPOs
        };
});
