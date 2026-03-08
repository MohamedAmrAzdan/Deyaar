/**
 *@NApiVersion 2.1
 *@NScriptType Restlet
 */
define(['N/https', 'N/search', 'N/record'], function(https, search, record) {

    const _get = (context) => {
        try {
            const language = context.language;
            const customerId = context.customerId;
            const requestFilter = (context.requestFilter)? (context.requestFilter).toLowerCase():(context.requestFilter);
            const dateFrom = context.dateFrom;
            const dateTo = context.dateTo;
            const pageSize = context.pageSize;

            if ((!customerId) || !language) {
                return JSON.stringify({ errorMessage: 'Missing parameters', status: 400 });
            }

            let results = [];
            

            if (!requestFilter || requestFilter === 'movein') {
                let moveInRequests = getMoveInRequestsByFilters(customerId, dateFrom, dateTo);
                results.push(...moveInRequests);
            }

            if (!requestFilter || requestFilter === 'moveout') {
                let moveOutRequests = getMoveOutRequestsByCustomer(customerId, dateFrom, dateTo);
                results.push(...moveOutRequests);

            }

            if (!requestFilter || requestFilter === 'accesscard') {
                let accessCardRequests = getAccessCardRequests(customerId, dateFrom, dateTo);
                results.push(...accessCardRequests);

            }

            if (!requestFilter || requestFilter === 'servicerequest') {
                let serviceRequests = getSupportCasesByCustomer(customerId, dateFrom, dateTo);
                results.push(...serviceRequests);

            }

            if (!requestFilter || requestFilter === 'facilitybooking') {
                let facilityBookingRequests = getAllBookings(customerId, dateFrom, dateTo);
                results.push(...facilityBookingRequests);

            }
            results = pageSize && results? results.slice(0, pageSize) : results;

            return JSON.stringify({
                status: 200,
                results
            });

        } catch (error) {
            log.error('Error in _get', error);
            return JSON.stringify({
                errorMessage: 'Internal server error',
                status: 500
            });
        }
    };

    const getMoveInRequestsByFilters = (customerId, dateFrom, dateTo) => {
        try {
            const filters = [['custrecord_az_cms_mir_customer', 'is', customerId],];

            if (dateFrom || dateTo) {
                const startDate = dateFrom ? dateFrom + ' 12:00 am' : getTodayFormatted(new Date(1999, 1, 1));
                const endDate = dateTo ? dateTo + ' 11:59 pm' : getTodayFormatted(new Date());
                filters.push('and', ['created', 'within', startDate, endDate]);
            }
           
            const moveInRequests = [];
            const moveInRequestSearch = search.create({
                type: 'customrecord_az_cms_moveinrequest',
                filters: filters,
                columns: [
                    search.createColumn({ name: 'created', sort: search.Sort.DESC }),
                    'internalid',
                    'custrecord_az_cms_mir_customerunit',
                    'custrecord_az_cms_mir_status',
                    'custrecord_az_cms_mir_date',
                    'custrecord_az_cms_mir_timeofmove',
                    'custrecord_az_cms_mir_building',
                    'custrecord_az_cms_mir_comments'
                ]
            });

            moveInRequestSearch.run().each(result => {
                moveInRequests.push({
                    id: result.getValue('internalid'),
                    customerUnit: result.getText('custrecord_az_cms_mir_customerunit'),
                    status: result.getText('custrecord_az_cms_mir_status'),
                    creationDate: result.getValue('created'),
                    requestType:'movein',
                });
                return true;
            });

            return moveInRequests;

        } catch (error) {
            log.error('Error in getMoveInRequestsByFilters', error);
        }
    };
    const getMoveOutRequestsByCustomer = (customerId,dateFrom,dateTo) => {
        try {
            const filters = [['custrecord_az_cms_mor_dcm_customer', 'is', customerId],];

            if (dateFrom || dateTo) {
                const startDate = dateFrom ? dateFrom + ' 12:00 am' : getTodayFormatted(new Date(1999, 1, 1));
                const endDate = dateTo ? dateTo + ' 11:59 pm' : getTodayFormatted(new Date());
                filters.push('and', ['created', 'within', startDate, endDate]);
            }
           
            const moveOutRequests = [];
            const moveOutRequestSearch = search.create({
                type: 'customrecord_az_cms_moveooutreqdcm',
                filters:filters,
                columns: [
                    'internalid',
                    search.createColumn({ name: 'created',sort: search.Sort.DESC }),

                    'custrecord_az_cms_mor_dcm_customerunit',
                    'custrecord_az_cms_mor_dcm_status',
                    'custrecord_az_cms_mor_dcm_date',
                    'custrecord_az_cms_mor_dcm_timeofmove',
                    'custrecord_az_cms_mor_dcm_building',
                    'custrecord_az_cms_mor_dcm_comments',
                    'created'
                ]
            });

            moveOutRequestSearch.run().each(result => {
                moveOutRequests.push({
                    id: result.getValue('internalid'),
                    customerUnit: result.getText('custrecord_az_cms_mor_dcm_customerunit'),
                    status: result.getText('custrecord_az_cms_mor_dcm_status'),
                    creationDate: result.getValue('created'),
                    requestTypes:'moveout'
                });
                return true; // Continue to next result
            });

            return moveOutRequests;

        } catch (error) {
            log.error('Error retrieving move-out requests for customer', error);
        }
    };
    const getAccessCardRequests = (customerId, dateFrom, dateTo) => {
        try {
            const filters = [
                ['custrecord_az_cms_acr_customer', 'is', customerId]
            ];
    
            if (dateFrom || dateTo) {
                const startDate = dateFrom ? dateFrom + ' 12:00 am' : getTodayFormatted(new Date(1999, 1, 1));
                const endDate = dateTo ? dateTo + ' 11:59 pm' : getTodayFormatted(new Date());
                filters.push('and', ['created', 'within', startDate, endDate]);
            }
            
            const accessCardRequests = [];
            const accessCardRequestSearch = search.create({
                type: 'customrecord_az_cms_accesscardrequest',
                filters: filters,
                columns: [
                    'internalid',
                    search.createColumn({ name: 'created', sort: search.Sort.DESC }),
                    'custrecord_az_cms_acr_customerunit',
                    'custrecord_az_cms_acr_status',
                    'custrecord_az_cms_acr_type',
                    'custrecord_az_cms_ac_type',
                    'custrecord_az_cms_acr_remarks',
                    'custrecord_az_cms_acr_numberofcards',
                    'created'
                ]
            });
    
            accessCardRequestSearch.run().each(result => {
                accessCardRequests.push({
                    id: result.getValue('internalid'),
                    customerUnit: result.getText('custrecord_az_cms_acr_customerunit'),
                    status: result.getText('custrecord_az_cms_acr_status'),
                    createdDate: result.getValue('created'),
                    requestType:'accesscard'
                });
                return true; // Continue to next result
            });
    
            return accessCardRequests;
    
        } catch (error) {
            log.error('Error retrieving access card requests', error);
        }
    };
    const getSupportCasesByCustomer = (customerId,dateFrom,dateTo,)=> {
        try {
            const filters = [['company.internalid', 'is', customerId],];

            if (dateFrom || dateTo) {
                const startDate = dateFrom ? dateFrom + ' 12:00 am' : getTodayFormatted(new Date(1999, 1, 1));
                const endDate = dateTo ? dateTo + ' 11:59 pm' : getTodayFormatted(new Date());
                filters.push('and', ['startdate', 'within', startDate, endDate]);
            }
           
            var supportCaseSearch = search.create({
                type: 'supportcase',
                filters: filters,
                columns: [
                    search.createColumn({ name: 'internalid' }),
                    search.createColumn({ name: 'title' }),
                    search.createColumn({ name: 'status' }),
                    search.createColumn({ name: 'company' }),
                    search.createColumn({ name: 'startdate' ,sort: search.Sort.DESC }),
                    search.createColumn({ name: 'quicknote' }),
                   // search.createColumn({ name: 'incomingmessage' }),
                    search.createColumn({ name: 'category' }),
                ]
            });
    
            log.debug('supportCaseSearch', supportCaseSearch);
    
            const supportCases = [];
    
            // Run the search and process the results
            supportCaseSearch.run().each(function(result) {
                supportCases.push({
                    id: result.getValue({ name: 'internalid' }),
                  //  customer:result.getValue({name:'company'}),
                    creationDate:result.getValue('startdate'),
                    title: result.getValue({ name: 'title' }),
                    requestType: result.getText({ name: 'category'}),
                   // quickNote: result.getValue({ name: 'quicknote' }),
                    //message: result.getValue({ name: 'incomingmessage' }),
                    status: result.getText({ name: 'status' }),
                    // Add more fields as necessary
                    requestType:'servicerequest'
                });
                return true; // Continue processing
            });
    
            return supportCases;
    
        } catch (error) {
            log.error('Error fetching support cases for customer', error);
        }
    };
    const getAllBookings = (customerId, dateFrom, dateTo) => {
        try {
             const filters = [
                ['custrecord_az_cms_apt_customer', 'is', customerId],
            ];

            if (dateFrom || dateTo) {
                const startDate = dateFrom ? dateFrom + ' 12:00 am' : getTodayFormatted(new Date(1999, 1, 1));
                const endDate = dateTo ? dateTo + ' 11:59 pm' : getTodayFormatted(new Date());
                filters.push('and', ['created', 'within', startDate, endDate]);
            }

           
            const searchResult = search.create({
                type: 'customrecord_az_cms_apptment',
                filters: filters,
                columns: [
                    'internalid',
                    'custrecord_az_cms_apt_facility',
                    search.createColumn({ name: 'created', sort: search.Sort.DESC }),
                    'custrecord_az_cms_apt_datetime',
                    'custrecord_az_cms_apt_status',
                    'custrecord_az_cms_apt_nmbrofgsts'
                ]
            }).run().getRange(0, 100);

            return searchResult.map(result => ({
                id: result.getValue({ name: 'internalid' }),
                facility: result.getText('custrecord_az_cms_apt_facility'),
                creationDate:result.getValue('created'),
                slot: result.getText('custrecord_az_cms_apt_datetime'),
                status: result.getText('custrecord_az_cms_apt_status'),
                guests: result.getValue('custrecord_az_cms_apt_nmbrofgsts'),
                requestType:'facilitybooking'
            }));
        } catch (error) {
            log.error({ title: 'Error fetching all bookings', details: error });
        }
    };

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
    return {
        get: _get,
      
    }
});
