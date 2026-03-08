/**
 *@NApiVersion 2.1
 *@NScriptType Restlet
 */
 define(['N/search', 'N/record', 'N/log'], function(search, record, log) {

    const _post = (context) => {
        try {
            const customerId = context.customerId;
            const unitId = context.customerUnitId;
            const typeId = context.typeId; 
            const date = context.date;
            const time = context.time;
            const language = context.language ? (context.language).toUpperCase() : context.language;

            if (!customerId || !unitId || !language || !typeId || !date || !time) {
                return createErrorResponse(400,'Missing parameters');
            } 

            const appointmentId = createSnagAppointment(customerId, unitId, typeId, date, time);

            if(appointmentId) {return JSON.stringify({
                status: 200,
                success: true,
                id:appointmentId
            }); }

            return createErrorResponse(400,'Snag Appointment is aavailable to owners only');


        } catch (error_post) {
            log.error('Error in _post', error_post);
            return createErrorResponse(500,'Internal Server error ');
        }
    };
    const _put=(context)=>{
        try {
            const snagAppointmentId = context.snagAppointmentId;
            const language = context.language ? (context.language).toUpperCase() : context.language;
            log.debug('snagAppointmentId',snagAppointmentId)

            if(!snagAppointmentId||!language){
                return createErrorResponse(400,'Missing parameters');
            }

            const snagAppointment = cancelSnagAppointment(snagAppointmentId);

            if(snagAppointment) return createSuccessResponse(200, ` Snag Appointment with ID: ${snagAppointment} canceled successfully`);
                          
            return createErrorResponse(404,` Snag Appointment with ID: ${snagAppointment} NOT FOUND`);

        } catch (error_put) {
            log.debug('error_put',error_put);
            return createErrorResponse(500,'Internal Server error');
        }
    };
    const _get = (context) => {
        try {
            const snagAppointmentId = context.snagAppointmentId;
            const language = context.language ? (context.language).toUpperCase() : context.language;
            const customerId = context.customerId;
            let statusFilter = context.statusFilter;
            const dateFrom = context.dateFrom;
            let dateTo = context.dateTo;
            const pageSize = context.pageSize;

            const statusFilterId = statusFilter? getStatusId(statusFilter):null;
            if (statusFilterId === 10) {
                return JSON.stringify({ status: 400, message: "Status not valid" });
            }

            if ((!snagAppointmentId && !customerId) || !language) {
                return createErrorResponse(400, 'Missing required parameters');
            }

            if (snagAppointmentId) {
                const snagAppointment = getSnagAppointmentDetails(snagAppointmentId);

                if(snagAppointment) return createSuccessResponse(200,  snagAppointment);

                return createErrorResponse(404, 'Not Found');
            }

            let snagAppointments = getSnagAppointmentsByCustomer(customerId, statusFilterId, dateFrom, dateTo);
            snagAppointments = pageSize ? snagAppointments.slice(0, pageSize) : snagAppointments;

            if(snagAppointments.length > 0) return createSuccessResponse(200, { snagAppointments });
            return createErrorResponse(404, 'Not Found');
        } catch (error) {
            log.error('Error in _get', error);
            return createErrorResponse(500, 'Internal server error');
        }
    };


    const createSnagAppointment = (customerId, unitId, TypeId, date, time) => {
        try {
            const snagAppointmentRecord = record.create({
                type: 'customrecord_az_cms_appointment',
                isDynamic: true
            });
            log.debug('date', date);

            snagAppointmentRecord.setValue('custrecord_az_cms_appointment_customer', customerId);
            snagAppointmentRecord.setValue('custrecord_az_cms_app_customerunit', unitId);
            snagAppointmentRecord.setValue('custrecord_az_cms_appointment_type', TypeId);
            snagAppointmentRecord.setValue('custrecord_az_cms_appointment_date',parseDate(date));
            snagAppointmentRecord.setValue('custrecord_az_cms_appointment_starttime', parseDateTime(date,time));

            const snagAppointmentId = snagAppointmentRecord.save({
                enableSourcing: true,
                ignoreMandatoryFields: true
            });
            log.debug('snagAppSnagAppointmentointmentId', snagAppointmentId);

            return snagAppointmentId;
        } catch (errorcreateSnagAppointment) {
            log.error('Error creating createSnagAppointment', errorcreateSnagAppointment);
        }
    };

    const getSnagAppointmentDetails = (SnagAppointmentId) => {
        try {
            const snagAppointmentRecord = record.load({
                type: 'customrecord_az_cms_appointment',
                id: SnagAppointmentId
            });

            return {
                id: snagAppointmentRecord.id,
                customer: snagAppointmentRecord.getValue('custrecord_az_cms_appointment_customer'),
                creationDate:snagAppointmentRecord.getValue('created'),
                unit: snagAppointmentRecord.getText('custrecord_az_cms_app_customerunit'),
                Type:snagAppointmentRecord.getText('custrecord_az_cms_appointment_type'),
                date:snagAppointmentRecord.getValue('custrecord_az_cms_appointment_date'),
                time:snagAppointmentRecord.getValue('custrecord_az_cms_appointment_starttime'),
                notes:searchSystemNotes(SnagAppointmentId)
            };
        } catch (error) {
            log.error('Error loading service request record', error);
        }
    };
    
    const getSnagAppointmentsByCustomer = (customerId,statusFilter, dateFrom, dateTo,)=> {
        try {
            const filters =  [
                ['custrecord_az_cms_appointment_customer.internalid', 'is', customerId],
                'AND',
                ['isinactive', 'is', false] 
            ];

            if (statusFilter) filters.push('and', ['custrecord_az_cms_appointment_status', 'is', statusFilter],);

            if (dateFrom || dateTo) {
                const startDate = dateFrom ? dateFrom + ' 12:00 am' : getTodayFormatted(new Date(1999, 1, 1));
                const endDate = dateTo ? dateTo + ' 11:59 pm' : getTodayFormatted(new Date());
                filters.push('and', ['created', 'within', startDate, endDate]);
            }
            const snagAppointmentSearch = search.create({
                type: 'customrecord_az_cms_appointment',
                filters:filters,
                columns: [
                    search.createColumn({ name: 'internalid' }),
                    search.createColumn({ name: 'custrecord_az_cms_appointment_customer' }),
                    search.createColumn({ name: 'created' }),
                    search.createColumn({ name: 'custrecord_az_cms_app_customerunit' }),
                    search.createColumn({ name: 'custrecord_az_cms_appointment_type' }),
                    search.createColumn({ name: 'custrecord_az_cms_appointment_date' }),
                    search.createColumn({ name: 'custrecord_az_cms_appointment_status' }),
                    search.createColumn({ name: 'custrecord_az_cms_appointment_starttime' }),
                ]
            });
    
            log.debug('snagAppointmentSearch', snagAppointmentSearch);
    
            const snagAppointments = [];
    
            snagAppointmentSearch.run().each(function(result) {
                snagAppointments.push({
                    id: result.getValue({ name: 'internalid' }),
                    creationDate:result.getValue('created'),
                    appointmentType: result.getText({ name: 'custrecord_az_cms_appointment_type'}),
                    status: result.getText({ name: 'custrecord_az_cms_appointment_status' }),
                });
                return true; 
            });
    
            return snagAppointments;
    
        } catch (error) {
            log.error('Error fetching Snag Appointments for customer', error);
        }
    };
    const getStatusId=(status)=> {
        status = status? status.toUpperCase():0;
        const statuses = {
            "CONFIRMED": 2,
            "CANCELED": 4,
            "TENTATIVE":3,
            "COMPLETED":1
            };
           return statuses[status] || 10;
    };
   
    const cancelSnagAppointment = (SnagAppointmentId) => {
        try {
            const SnagAppointmentRecord = record.load({
                type: 'customrecord_az_cms_appointment',
                id: SnagAppointmentId
            });

            const status = SnagAppointmentRecord.getValue('custrecord_az_cms_appointment_status')

            if(status==4){
                return null
            }
            if(!SnagAppointmentRecord){
              return null
            }
            SnagAppointmentRecord.setValue('custrecord_az_cms_appointment_status',4)
            id = SnagAppointmentRecord.save({
                enableSourcing: true,
                ignoreMandatoryFields: true
            });
            log.debug('SnagAppointmentRecord.getValue()', SnagAppointmentRecord.getValue('custrecord_az_cms_appointment_status'));


           return id;

        } catch (error) {
            log.error('Error cancelSnagAppointment', error);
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
    const parseDate = (dateString) => {
        const [day, month, year] = dateString.split('/').map(Number);
        return new Date(year, month - 1, day);
    };
    const parseDateTime = (dateString, timeString) => {
        const date = parseDate(dateString);
        const timeList = timeString.split(':');
        let isPM = timeList[1].split(' ');
        let minutes =parseInt(isPM[0]) ;
        let hours = parseInt(timeList[0]);
        let period = isPM[1].toUpperCase();  // AM or PM
    
        if (period === "PM" && hours < 12) {
            hours += 12;
        } else if (period === "AM" && hours === 12) {
            hours = 0; // Midnight case
        }
        date.setHours(hours, minutes);
        return date;
    };
    const searchSystemNotes = (move_request_id) => {
        try {
            let move_search = search.create({
                type: "customrecord_az_cms_appointment",
                filters: [["internalid", "is", move_request_id], "and",
                ['systemnotes.field', 'anyof', 'CUSTRECORD_AZ_CMS_APPOINTMENT_STATUS']],
                columns: [
                    search.createColumn({ name: 'date', join: 'systemnotes', sort: search.Sort.ASC }),
                    search.createColumn({ name: 'newvalue', join: 'systemnotes' }),
                    search.createColumn({ name: 'oldvalue', join: 'systemnotes' })
                ],
            });

            let searchResult = move_search.run().getRange(0, 1000);
            log.debug("searchResult", searchResult)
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
                log.debug("notes_arr", notes_arr)

                return notes_arr;
            }
        } catch (err_searchSystemNotes) {
            log.debug("err_searchSystemNotes", err_searchSystemNotes)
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
        post: _post,
        get: _get,
        put:_put
    };
});
