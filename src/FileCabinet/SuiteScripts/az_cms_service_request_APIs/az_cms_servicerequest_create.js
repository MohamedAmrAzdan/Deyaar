/**
 *@NApiVersion 2.1
 *@NScriptType Restlet
 */
 define(['N/search', 'N/record', 'N/log','N/format'], function(search, record, log,format) {

    const _post = (context) => {
        let response = {};
        try {
            const customerId = context.customerId;
            const unitId = context.customerUnitId;
            const requestType = context.requestType; // Fixed typo here from 'rerquestType' to 'requestType'
            const subject = context.subject;
            const quickNotes = context.quickNotes;
            const message = context.message;
            const language = context.language;

            log.debug('unitId', unitId);
            log.debug('customerId', customerId);
            log.debug('requestType', requestType);
            log.debug('subject', subject);
            log.debug('message', message);

            if (!customerId || !unitId || !language || !requestType || !subject || !message) {
                response = {
                    status: 400,
                    message: 'Missing required parameters'
                };
                return JSON.stringify(response);
            } else {
                const serviceID = createServiceRequest(customerId, unitId, requestType, subject,quickNotes, message);
                response = {
                    status: 200,
                    id: serviceID,
                    message: 'success'
                };
                return JSON.stringify(response);
            }

        } catch (error_post) {
            log.error('Error in _post', error_post);
            response = {
                status: 500,
                message: 'Internal Server error '
            };
        }
        return JSON.stringify(response);
    };

    const _put=(context)=>{
        try {
            let response={}
            const serviceRequestId = context.serviceRequestId;
            const language = context.language;
            log.debug('serviceRequestId',serviceRequestId)

            if(!serviceRequestId||!language){
                response = {
                    status: 400,
                    message: 'Missing required parameters serviceRequest ID, language'
                };
                return JSON.stringify(response);
            }
            const serviceRequest = cancelServiceRequest(serviceRequestId);
            if(serviceRequest){
                response = {
                    status:200,
                    message:"success"
                }
                return JSON.stringify(response);

            }else{
                response = {
                    status:400,
                    message:"Faild to cancel move in "+ serviceRequestId
                }
                return JSON.stringify(response);
            }
            log.debug('response',response)

        } catch (error_put) {
            log.debug('error_put',error_put)
        }
    }
    const _get = (context) => {
        let response = {};
        try {
            const requestId = context.requestId; // ID of the specific request
            const customerId = context.customerId;
            let statusFilter = context.statusFilter;
            const dateFrom = context.dateFrom;
            let dateTo = context.dateTo;
            const pageSize = context.pageSize; // ID of the customer to fetch all requests for

            statusFilter = statusFilter? getStatusId(statusFilter):null;
            log.debug('statusFilter',statusFilter)

            if(statusFilter=== 10){
                response = {
                    status: 400,
                    message: "status not valid"
                };
                return JSON.stringify(response);

            }

            if (requestId) {
                // If requestId is provided, fetch that specific request
                const requestDetails = getServiceRequestDetails(requestId);
                if (requestDetails) {
                    response = {
                        status: 200,
                        serviceRequest: requestDetails,
                        statusChanges:searchSystemNotes(requestId)
                    };
                    return JSON.stringify(response);

                } else {
                    response = {
                        status: 404,
                        message: "Service request not found with ID " + requestId
                    };
                    return JSON.stringify(response);

                }
            } else if (customerId) {
                        let customerRequests = getSupportCasesByCustomer(customerId,dateFrom,dateTo,statusFilter);
                        customerRequests = pageSize? customerRequests.slice(0,pageSize) : customerRequests;
                        response = {
                            status: 200,
                            data: customerRequests,
                            message: "success"
                        };
                        return JSON.stringify(response);

                    }
                // If customerId is provided, fetch all requests for that customer
               
             else {
                response = {
                    status: 400,
                    message: "Missing required parameters"
                };
                return JSON.stringify(response);

            }
        } catch (error_get) {
            log.error('Error in _get', error_get);
            response = {
                status: 500,
                message: 'Internal Server error'
            };
        }
        return JSON.stringify(response);
    };

    const createServiceRequest = (customerId, unitId, requestType, subject,quickNotes, message) => {
        try {
            const serviceReqRecord = record.create({
                type: 'supportcase',
                isDynamic: true
            });

            // Set field values
            serviceReqRecord.setValue('company', customerId);
            serviceReqRecord.setValue('custevent_az_cms_customerunit', unitId);
            serviceReqRecord.setValue('category', requestType);
            serviceReqRecord.setValue('title', subject);
            serviceReqRecord.setValue('incomingmessage', message);
            serviceReqRecord.setValue('quicknote', quickNotes);


            // Save the record
            const serviceReqId = serviceReqRecord.save({
                enableSourcing: true,
                ignoreMandatoryFields: false
            });
            log.debug('serviceReqId', serviceReqId);

            return serviceReqId;
        } catch (errorcreateServiceRequest) {
            log.error('Error creating createServiceRequest', errorcreateServiceRequest);
        }
    };

    const getServiceRequestDetails = (requestId) => {
        try {
            const serviceRequestRecord = record.load({
                type: 'supportcase',
                id: requestId
            });

            const date = (serviceRequestRecord.getValue('startdate'));
            var formattedDate = format.format({
                value: date,
                type: format.Type.DATE
            });
           // const dateOnly = date.split('T')[0];
            log.debug('date', date);
            log.debug('formattedDate', formattedDate);

            return {
                id: serviceRequestRecord.id,
                customer: serviceRequestRecord.getValue('company'),
                creationDate:formattedDate,
                title: serviceRequestRecord.getValue('title'),
                requestType:serviceRequestRecord.getText('category'),
                quickNotes:serviceRequestRecord.getValue('quicknote'),
                message:serviceRequestRecord.getValue('incomingmessage'),
                status: serviceRequestRecord.getText('status'),
                unit: serviceRequestRecord.getText('custevent_az_cms_customerunit'),
               // history:searchSystemNotes(requestId)
                // Add more fields as necessary
            };
        } catch (error) {
            log.error('Error loading service request record', error);
            return null;
        }
    };
    
    const getSupportCasesByCustomer = (customerId,dateFrom,dateTo,statusFilter)=> {
        try {
            const filters = [['company.internalid', 'is', customerId],];

            if (statusFilter) {
                filters.push('and',['status', 'is', statusFilter],);
            }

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
                    'custevent_az_cms_customerunit',
                    'casenumber'
                ]
            });
    
            log.debug('supportCaseSearch', supportCaseSearch);
    
            const supportCases = [];
    
            // Run the search and process the results
            supportCaseSearch.run().each(function(result) {
                supportCases.push({
                    id: result.getValue({ name: 'internalid' }),

                    caseNumber: result.getValue({ name: 'casenumber' }),
                  //  customer:result.getValue({name:'company'}),
                    creationDate:result.getValue('startdate'),
                    title: result.getValue({ name: 'title' }),
                    requestType: result.getText({ name: 'category'}),
                   // quickNote: result.getValue({ name: 'quicknote' }),
                    //message: result.getValue({ name: 'incomingmessage' }),
                    status: result.getText({ name: 'status' }),
                    // Add more fields as necessary
                });
                return true; // Continue processing
            });
    
            return supportCases;
    
        } catch (error) {
            log.error('Error fetching support cases for customer', error);
        }
    };
    function getStatusId(statusName) {
        statusName =  statusName? statusName.toUpperCase() :0;
        const statusMap = {
            "NOTSTARTED": 1,
            "INPROGRESS": 2,
            "ESCALATED": 3,
            "RE-OPENED": 4,
            "COMPLETED": 5,
            "REJECTED": 6
        };
    
        // Retrieve the ID from the statusMap, or return null if not found
        return statusMap[statusName] || 10;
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
    const cancelServiceRequest = (requestId) => {
        try {
            const serviceRequestRecord = record.load({
                type: 'supportcase',
                id: requestId
            });

            const status =serviceRequestRecord.getValue('status')

            if(status==6){
                return null
            }
            if(!serviceRequestRecord){
              return null
              }
            serviceRequestRecord.setValue('status',6)
           return serviceRequestRecord.save(
            {
                ignoreMandatoryFields:true
            });

        } catch (error) {
            log.error('Error cancelServiceRequest', error);
            return null;
        }
    };
    const searchSystemNotes = (supportcaseid) => {
        try {
            let move_search = search.create({
                type: "supportcase",
                filters: [ ['systemnotes.field', 'anyof', 'SUPPORTCASE.KCASESTATUS'],
                'AND',    ['internalid', 'anyof', supportcaseid],

                     ], 

                columns: [
                    search.createColumn({ name: 'date', join: 'systemnotes', sort: search.Sort.ASC }),
                    search.createColumn({ name: 'newvalue', join: 'systemnotes' }),
                    search.createColumn({ name: 'oldvalue', join: 'systemnotes' })
                ],
            });

            let searchResult = move_search.run().getRange(0, 1000);
            log.debug("searchResultSysNotes", searchResult)
            if(searchResult.length != 0)
            {
                let notes_arr = [];
                for(let i = 0; i < searchResult.length; i++)
                {
                    notes_arr.push({
                        "date": searchResult[i].getValue({ name: 'date', join: 'systemnotes' }),
                        "newvalue": searchResult[i].getValue({ name: 'newvalue', join: 'systemnotes' }),
                        //"oldvalue": searchResult[i].getValue({ name: 'oldvalue', join: 'systemnotes' }),
                    })
                }
                return notes_arr;
            }
        } catch (err_searchSystemNotes) {
            log.debug("err_searchSystemNotes", err_searchSystemNotes)
        }
    }
 //    ['systemnotes.field', 'anyof', 'SUPPORTCASE.KCASESTATUS'],

    return {
        post: _post,
        get: _get,
        put:_put
    };
});
