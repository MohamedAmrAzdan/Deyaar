/**
 *@NApiVersion 2.1
 *@NScriptType Restlet
 */
 define(['N/search', 'N/log', 'N/encode', 'N/record'], function (search, log, encode, record) {

    const _get = (context) => {
        try {
            const MIGSID = context.MIGSID;
            const language = context.language;
            const customerId = context.customerId;

            if (!language) {
                return createErrorResponse(400, 'Missing required parameters');
            }

            if (MIGSID) {
                const MIGSDetails = getMIGSDetails(MIGSID);
                return createSuccessResponse(200, { MIGSDetails })
            }

            let data = getAllMIGS(customerId);

            if(data.length > 0) return createSuccessResponse(200, data);
            return createErrorResponse(404, 'MIGS Not Found');


        } catch (error) {
            log.error('Error in _get', error);
            return createErrorResponse(500, 'Internal server error');
        }
    };

    const getMIGSDetails= (MIGSID) => {
        try {
          
            const MIGSSearch = search.create({
                type: 'customrecordaz_cms_migspaymentinterface',
                filters: [
                    ['internalid','is',MIGSID]
                ],
                columns: [
                    search.createColumn({ name: 'created', sort: search.Sort.DESC }),
                    'internalid',
                    'custrecord_az_cms_migspayment_transno',
                    'custrecord_az_cms_migspayment_paymentfro',
                    'custrecord_az_cms_migspayment_amt',
                    'custrecord_az_cms_migspayment_message',
                    'custrecord_az_migs_bankamount',
                    'custrecord1754'
                ]
            }).run().getRange(0,1);

            const result = MIGSSearch[0];

            const MIGSDetailsObj = {
                id:result.getValue('internalid'),
                creationDate:result.getValue('created'),
                transactionRef:result.getValue('custrecord_az_cms_migspayment_transno'),
                paymentFrom:result.getValue('custrecord_az_cms_migspayment_paymentfro'),
                amount:result.getValue('custrecord_az_cms_migspayment_amt'),
                status:result.getValue('custrecord_az_cms_migspayment_message'),
                totalAmount:result.getValue('custrecord_az_migs_bankamount'),
                techFee:result.getValue('custrecord1754'),

            }

            return MIGSDetailsObj;

        } catch (error) {
            log.error('Error in getMoveInRequestsByFilters', error);
        }
    };

    const getAllMIGS = (customerid) => {
        try {
            const MIGSSearch = search.create({
                type: 'customrecordaz_cms_migspaymentinterface',
                filters: [
                    ['isinactive', 'is', false],'and',
                    ['custrecord_az_cms_migspayment_paymentfro','is','DCM Mobile APP']
                ],
                columns: [
                    search.createColumn({ name: 'created', sort: search.Sort.DESC }),
                    'internalid',
                    'custrecord_az_cms_migspayment_transno',
                    'custrecord_az_cms_migspayment_paymentfro',
                    'custrecord_az_cms_migspayment_amt',
                    'custrecord_az_cms_migspayment_message',
                    'custrecord_az_migs_bankamount',
                    //'custrecord1754',
                    'custrecord_az_cms_migspayment_paydetails'
                ]
            }).run().getRange(0, 30);
    
            const list = [];
            const uniqueIds = new Set(); // To track unique IDs
    
            for (let i = 0; i < MIGSSearch.length; i++) {
                const result = MIGSSearch[i];
    
                const invoices = result.getValue('custrecord_az_cms_migspayment_paydetails');
                const invoiceid = (invoices.split('-'))[0];
                const isBelong = isBelongToCustomer(invoiceid, customerid);
    
                if (isBelong) {
                    const obj = {
                        id: result.getValue('internalid'),
                        creationDate: result.getValue('created'),
                        transactionRef: result.getValue('custrecord_az_cms_migspayment_transno'),
                        paymentFrom: result.getValue('custrecord_az_cms_migspayment_paymentfro'),
                        amount: result.getValue('custrecord_az_cms_migspayment_amt'),
                        status: result.getValue('custrecord_az_cms_migspayment_message'),
                        totalAmount: result.getValue('custrecord_az_migs_bankamount'),
                        //techFee: result.getValue('custrecord1754'),
                    };
    
                    // Add to list only if ID is unique
                    if (!uniqueIds.has(obj.id)) {
                        uniqueIds.add(obj.id);
                        list.push(obj);
                    }
                }
            }
    
            log.debug('list', list);
            return list;
    
        } catch (error) {
            log.error('Error in getMoveInDetails', error);
            return createErrorResponse(500, 'Internal server error');
        }
    };
    
    const isBelongToCustomer = (invoiceId, custtomerid) => {
        try {
            
            invoiceId = parseInt(invoiceId);

            const invoiceSearch = search.create({
                type: 'invoice',
                filters: [
                    ['internalid','is',invoiceId]
                ],
                columns: [
                    'internalid',
                    'entity'
                ]
            }).run().getRange(0,1);


            if(invoiceSearch.length < 1) return null;

            const invoiceRecord = invoiceSearch[0];
            const customer = invoiceRecord.getValue('entity');
            log.debug({ title: 'customer', details: customer });
            log.debug({ title: 'customerid', details: custtomerid });

            if(customer == custtomerid){
                return true;
            }
            return false;
        } catch (error) {
            log.error({ title: 'Error isBelongToCustomer', details: error });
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
            error: errorMessage
        });
    };

    return {
        get: _get
    };
});
