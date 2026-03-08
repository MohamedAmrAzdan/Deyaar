/**
 *@NApiVersion 2.1
 *@NScriptType ClientScript
 */
define([ 'N/search', 'N/record','N/ui/dialog'], function ( search, record, dialog) {


    function saveRecord(context) {
        try{

                var currentRecord = context.currentRecord;
                var lineCount = currentRecord.getLineCount({ sublistId: 'item' });

                for (var i = 0; i < lineCount; i++) {
                    var budgetLedgerLink = currentRecord.getSublistValue({
                        sublistId: 'item',
                        fieldId: 'custcol_az_p2p_budgetledgerlink', // Change this to your actual field ID
                        line: i
                    });

                    if (!budgetLedgerLink) {
                        dialog.alert({
                            title: "Missing Budget Ledger Link",
                            message: "Budget Ledger Link is required on all item lines. Validate if Budget is uploaded and proceed accordingly"
                        });
                        log.debug('budgetLedgerLink missing', i);

                        return false; // Prevent record from being saved
                    }
            }
            return true; // Allow record to be saved if all fields are filled

        }catch (e) {
            log.debug('error in saveRecord', e);
        }
    }


    return {
        saveRecord: saveRecord,
    }
});
