/**
 *@NApiVersion 2.1
 *@NScriptType Restlet
 */
 define(['N/search', 'N/render','N/record','N/file', 'N/log', 'N/encode',], function(search,render, record,file, log,encode) {

    const _get = (context) => {
        try {
           
            const invoiceId = context.invoiceId;
            const language = context.language;

            if (!invoiceId || !language) {
                return createErrorResponse(400,'Missing parameters');
            }

            const invoiceDetails = getInvoiceDetails(invoiceId);

            if (invoiceDetails) return createSuccessResponse(200,invoiceDetails)
            return createErrorResponse(404,'Not found');

        } catch (error_get) {
            log.error('Error in _get', error_get);
            return createErrorResponse(500,'Internal Server error ');
        }
    };
    const getInvoiceDetails = (invoiceId) => {
        try {
            
            invoiceId = parseInt(invoiceId);

            const invoiceRecord = record.load({
                type: 'invoice', 
                id: invoiceId,
                isDynamic: true 

            });
            if(!invoiceRecord) return null;

            const paidAmount = invoiceRecord.getValue('amountpaid')
            const remainingAmount = invoiceRecord.getValue('amountremaining')
            const creationDate = (invoiceRecord.getText('trandate'));
            const date1 = creationDate.split('T');
            const duedate = invoiceRecord.getText('duedate')
            const status = invoiceRecord.getValue('status');
            const transactionId = invoiceRecord.getValue('tranid');
            const unit = invoiceRecord.getText('custbody_az_cms_customerunit');
            const activityType = invoiceRecord.getText('custbody_az_cms_activitytype');
            const activityTypeId = invoiceRecord.getValue('custbody_az_cms_activitytype');
            const buildingId = invoiceRecord.getValue('custbody_az_cms_building');

            const description = invoiceRecord.getValue('memo')
            const invoiceType = invoiceRecord.getText('custbody_az_cms_invoicetype');
            const type = activityType +' - '+invoiceType;
            const pdfInvoiceFile = render.transaction({
                entityId: invoiceId,
                printMode: render.PrintMode.PDF
            });
            const invoiceBase64 = file.create({
                name: pdfInvoiceFile.name,
                fileType: file.Type.PDF,
                contents: pdfInvoiceFile.getContents()
            }).getContents();
            const invoiceFileData = {
                title:pdfInvoiceFile.name,
                content:invoiceBase64
            }

            const relatedRecordTypes = []

            const relatedRecordsCount = invoiceRecord.getLineCount({
                sublistId: 'links'
            });

            for (let i = 0; i < relatedRecordsCount; i++) {
                
                const relatedRecordTranId= invoiceRecord.getSublistValue({
                    sublistId: 'links',
                    fieldId: 'tranid',
                    line: i
                });
               const relatedRecords = relatedRecordTranId? findTransaction(relatedRecordTranId):null;
               relatedRecords? relatedRecordTypes.push(relatedRecords):{};
            }
            
            return {
                invoiceId:invoiceId,
                transactionId:transactionId,
                activityTypeId:activityTypeId,
                buildingId:buildingId,
                unit:unit,
                type:type,
                description:description,
                creationDate:creationDate,
                duedate:duedate,
                status:status,
                paidAmount:paidAmount,
                remainingAmount:remainingAmount,
                invoiceFile:invoiceFileData,
                files:relatedRecordTypes,
            }
        } catch (error) {
            log.error({ title: 'Error getInvoiceDetails', details: error });
        }
    };

    function findTransaction(transactionId) {
        try {
            const transactionSearch = search.create({
                type: 'transaction', // Searches across all transaction types
                filters: [
                    ['tranid', 'is', transactionId] // Search by internal ID
                ],
                columns: [     
                    'tranid',      
                    'type'
                ]
            });

            const searchResults = transactionSearch.run().getRange(0, 1); // Adjust range as needed

            if (searchResults.length > 0) {
                // const result = searchResults.map(result => {
                //     const pdfFile = render.transaction({
                //         entityId: parseInt(searchResults[0].id),
                //         printMode: render.PrintMode.PDF
                //     });
                //     const Base64 = file.create({
                //         name: pdfFile.name,
                //         fileType: file.Type.PDF,
                //         contents: pdfFile.getContents()
                //     }).getContents();
                //     const FileData = {
                //         title:pdfFile.name,
                //         content:Base64
                //     }
                //     return FileData;
                // });

                const pdfFile = render.transaction({
                    entityId: parseInt(searchResults[0].id),
                    printMode: render.PrintMode.PDF
                });
                const Base64 = file.create({
                    name: pdfFile.name,
                    fileType: file.Type.PDF,
                    contents: pdfFile.getContents()
                }).getContents();
                const FileData = {
                    title:pdfFile.name,
                    content:Base64
                }
                return FileData;
            } else {
                log.debug('No Transactions Found');
                return null;
            }
        } catch (error) {
            log.error('Error in findTransaction', error);
            return {
                status: 500,
                success: false,
                error: error.message
            };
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
