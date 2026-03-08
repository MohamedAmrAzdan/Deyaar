/**
 *@NApiVersion 2.1
 *@NScriptType Restlet
 */
 define(['N/search', 'N/render','N/record','N/file', 'N/log', 'N/encode',], function(search,render, record,file, log,encode) {

    const _get = (context) => {
        try {
            const customerId = context.customerId;
            const buildingId = context.buildingId;
            const dateFrom = context.dateFrom; 
            const dateTo = context.dateTo;
            const statusFilter = mapInvoiceStatus(context.statusFilter);
            const language = context.language;
            const typeFilter = context.typeFilter;
            const toPay = stringToBoolean(context.toPay);
            const pageSize = context.pageSize;
     

            if ( !customerId  || !language ) {
                return createErrorResponse(400,'Missing parameters: customerId or language');
            }
            if(toPay && (!buildingId || !typeFilter)){
                return createErrorResponse(400,'Missing parameters: buildingId or typeFilter');
            }

            let invoices = getAllFinancialls(customerId, buildingId ,statusFilter,dateFrom,dateTo,typeFilter,toPay);

            if (invoices.length > 0) {
                invoices = pageSize ? invoices.slice(0, pageSize) : invoices;
                return createSuccessResponse(200,invoices);
            }

            return createErrorResponse(404,'Not found');

        } catch (error_get) {
            log.error('Error in _get', error_get);
            return createErrorResponse(500,'Internal Server error ');
        }
    };

    const getAllFinancialls = (customerId,buildingId,statusFilter, dateFrom, dateTo,typeFilter,toPay) => {
        try {
             const filters = [
                ['entity', 'is', customerId],'and',
                // ['custbody_az_cms_customerunit.custrecord_az_cms_cu_current', 'is', true], 'and', 
                // ['custbody_az_cms_customerunit.custrecord_az_cms_cu_moveout', 'is', false],'and',
                ['mainline','is',true],
            ];
            if (buildingId) filters.push( 'and', ['custbody_az_cms_customerunit.custrecord_az_cms_cu_building','is',buildingId],);

            if (typeFilter){ filters.push('and', ['custbody_az_cms_activitytype','is',typeFilter],)}else {
                filters.push('and', [
                    ['custbody_az_cms_activitytype', 'anyof', [1]] // Replace 'custfield_example' with the actual field ID
                ]);
            };

            if(toPay) statusFilter = 'CustInvc:A';

            if (statusFilter) filters.push('and', ['status', 'is', statusFilter],);

            

            if (dateFrom || dateTo) {
                const startDate = dateFrom ? dateFrom + ' 12:00 am' : getTodayFormatted(new Date(1999, 1, 1));
                const endDate = dateTo ? dateTo + ' 11:59 pm' : getTodayFormatted(new Date());
                filters.push('and', ['datecreated', 'within', startDate, endDate]);
                log.debug({
                    title: 'date',
                    details: startDate +' '+endDate
                })
            }
            
            let searchResult = search.create({
                type: 'invoice',
                filters: filters,
                columns: [
                    'internalid',
                    search.createColumn({ name: 'status', sort: search.Sort.ASC }),
                    search.createColumn({ name: 'datecreated', sort: search.Sort.DESC }),
                    'tranid',
                    'amountremaining',
                    'duedate',
                    'total'
                ]
            });
            searchResult = getAllData(searchResult);
            const invoices = [];
            for (let i = 0; i < searchResult.length; i++) {
                const result = searchResult[i];
                const invoice = {
                    id: result.id,
                    transactioId: result.getValue('tranid'),
                    //creationDate:result.getValue('created'),
                    status: result.getValue('status'),
                    remainingAmount: parseFloat(result.getValue('amountremaining')),
                    dueDate:result.getValue('duedate'),
                    total:result.getValue('total'),
                   };
                   invoices.push(invoice)
            }
            log.debug('invoices',invoices)
            return invoices ;
        } catch (error) {
            log.error({ title: 'Error fetching all invoices', details: error });
        }
    };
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
    const getTodayFormatted = (date) => {
        try {
            log.debug('dategetTodayFormatted',date)

            const day = (date.getDate()).toString().padStart(2, '0');
            const month = (date.getMonth() + 1).toString().padStart(2, '0');
            const year = date.getFullYear();
            return `${day}/${month}/${year}`;
        } catch (errorgetTodayFormatted) {
            log.debug('errorgetTodayFormatted',errorgetTodayFormatted)
        }
    
    };
    function stringToBoolean(value) {
        if (!value) {
            // Null, undefined, or empty string returns false
            return false;
        }
    
        // Trim whitespace and check for specific falsy values
        const trimmedValue = value.trim().toLowerCase();
        return !(trimmedValue === 'false' || trimmedValue === '0');
    }
    function mapInvoiceStatus(status) 
    {
        if(status){
            status = status.toUpperCase();
        
            const statusMap = {
                'OPEN': 'CustInvc:A',
                'PAID': 'CustInvc:B',
            };
        
            return statusMap[status] || null;
        }
        return null; 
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
