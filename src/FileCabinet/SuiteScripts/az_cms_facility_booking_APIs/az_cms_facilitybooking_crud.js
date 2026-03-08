/**
 *@NApiVersion 2.1
 *@NScriptType Restlet
 */
 define(['N/search', 'N/record', 'N/log'], function(search, record, log) {

    const _post = (context) => {
        try {
            let response = {};
            const customerId = context.customerId;
            const unitId = context.customerUnitId;
            const facilityId = context.facilityId; 
            const slotId = context.slotId;
            const guestNO = context.guestNO;
            const language = context.language;

            if (!slotId || !checkSlot(slotId)) {
                return JSON.stringify({ status: 400, message: 'Slot does not exist' });
            }

            if (!customerId || !unitId || !facilityId || !guestNO || !language) {
                return JSON.stringify({ status: 400, message: 'Missing required parameters' });
            } 

            const serviceID = createFacilityBooking(customerId, unitId, facilityId, slotId, guestNO);
            if (serviceID) {
                response = { status: 200, id: serviceID, message: 'Success' };
            } else {
                response = { status: 400, message: 'Failed' };
            }
            return JSON.stringify(response);

        } catch (error_post) {

            log.error('Error in _post', error_post);
            response = { status: 500, message: 'Internal Server error '};
            return JSON.stringify(response);
        }
    };
    const _put=(context)=>{
        try {
            let response={}
            const requestId = context.requestId;
            const language = context.language;
            if (!requestId || !language) {
                return JSON.stringify({ status: 400, message: 'Missing required ID or language' });
            }

            const serviceRequest = cancelServiceRequest(requestId);

            if (serviceRequest) {
                response = { status: 200, message: 'Success' };
            } else {
                response = { status: 400, message: `Failed to cancel ${requestId}` };
            }
            return JSON.stringify(response);

        } catch (error_put) {

            log.debug('error_put',error_put);
            response = { status: 500, message: 'Internal Server error '};
            return JSON.stringify(response);
        }
    };
    const _get = (context) => {
        let response = {};
        try {
            const requestId = context.requestId;
            const customerId = context.customerId; 
            const statusFilter = context.statusFilter;
            const dateFrom = context.dateFrom;
            let dateTo = context.dateTo;
            const pageSize = context.pageSize;

           const statusFilterId = statusFilter? getStatusId(statusFilter):null;
            if (statusFilterId === 10) {
                return JSON.stringify({ status: 400, message: "Status not valid" });
            }

            if (requestId) {
                const requestDetails = getBookingDetails(requestId);
                if (requestDetails) {
                    response = { status: 200, data: requestDetails, message: "Success" };
                } else {
                    response = { status: 404, message: `Facility booking not found with ID ${requestId}` };
                }
            } else if (customerId) {
                let customerRequests = getAllBookings(customerId, statusFilterId, dateFrom, dateTo);
                if (pageSize) {
                    customerRequests = customerRequests.slice(0, pageSize);
                }
                response = { status: 200, data: customerRequests, message: "Success" };
            } else {
                response = { status: 400, message: "Missing required parameters: requestId or customerId" };
            }
            return JSON.stringify(response);

        } catch (error_get) {
            log.error('Error in _get', error_get);
            return JSON.stringify({ status: 500, message: 'Internal Server Error' });
        }
    };
    const createFacilityBooking = (customerId, unitId, facilityId, slotId, guestNO) => {
        try {
            const facilityBookingRecord = record.create({
                type: 'customrecord_az_cms_apptment',
                isDynamic: true
            });

            facilityBookingRecord.setValue('custrecord_az_cms_apt_customer', customerId);
            facilityBookingRecord.setValue('custrecord_az_cms_apt_customerunit', unitId);
            facilityBookingRecord.setValue('custrecord_az_cms_apt_facility', facilityId);
            facilityBookingRecord.setValue('custrecord_az_cms_apt_datetime', slotId);
            facilityBookingRecord.setValue('custrecord_az_cms_apt_nmbrofgsts', guestNO);

            return facilityBookingRecord.save({ enableSourcing: true, ignoreMandatoryFields: false });
        } catch (error) {
            log.error('Error creating facility booking', error);
        }
    };
    const getBookingDetails = (requestId) => {
        try {
            const bookingRecord = record.load({
                type: 'customrecord_az_cms_apptment',
                id: requestId
            });

            if (bookingRecord) {
                return {
                    id: bookingRecord.id,
                    unitId: bookingRecord.getText('custrecord_az_cms_apt_customerunit'),
                    facility: bookingRecord.getText('custrecord_az_cms_apt_facility'),
                    creationDate: bookingRecord.getValue('created'),
                    slot: bookingRecord.getText('custrecord_az_cms_apt_datetime'),
                    status: bookingRecord.getText('custrecord_az_cms_apt_status'),
                    guests: bookingRecord.getValue('custrecord_az_cms_apt_nmbrofgsts'),
                    history: searchSystemNotes(requestId)
                };
            }
            return null;
        } catch (error) {
            log.error('Error loading booking record', error);
        }
    };
    const getAllBookings = (customerId,statusFilter, dateFrom, dateTo) => {
        try {
             const filters = [
                ['custrecord_az_cms_apt_customer', 'is', customerId],
            ];

            if (statusFilter) filters.push('and', ['custrecord_az_cms_apt_status', 'is', statusFilter],);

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
                guests: result.getValue('custrecord_az_cms_apt_nmbrofgsts')
            }));
        } catch (error) {
            log.error({ title: 'Error fetching all bookings', details: error });
        }
    };
    const cancelServiceRequest = (requestId) => {
        try {
            const serviceRequestRecord = record.load({
                type: 'customrecord_az_cms_apptment',
                id: requestId
            });

            if (serviceRequestRecord.getValue('custrecord_az_cms_apt_status') === 2) {
                return null;
            }

            serviceRequestRecord.setValue('custrecord_az_cms_apt_status', 2); // Mark as canceled
            return serviceRequestRecord.save({ ignoreMandatoryFields: true });
        } catch (error) {
            log.error('Error canceling service request', error);
            return null;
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
    const getStatusId=(status)=> {
        status = status? status.toUpperCase():0;
        const statuses = {
            "CONFIRMED": 1,
            "CANCELED": 2
            };
           return statuses[status] || 10;
    };
    const checkSlot = (slotId) => {
        try {
            const searchResult = search.create({
                type: 'customrecord_az_cms_bookingshcedule',
                filters: [
                    ['isinactive', 'is', false], 'and',
                    ['internalid', 'is', slotId]
                ],
                columns: ['custrecord_az_cms_bs_booked']
            }).run().getRange(0, 100)[0];

            return searchResult && !searchResult.getValue('custrecord_az_cms_bs_booked') ? slotId : null;
        } catch (error) {
            log.error('Error checking slot', error);
        }
    };
    const searchSystemNotes = (move_request_id) => {
        try {
            let move_search = search.create({
                type: "customrecord_az_cms_apptment",
                filters: [["internalid", "is", move_request_id], "and",
                ['systemnotes.field', 'anyof', 'CUSTRECORD_AZ_CMS_APT_STATUS']],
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
                return notes_arr;
            }
        } catch (err_searchSystemNotes) {
            log.debug("err_searchSystemNotes", err_searchSystemNotes)
        }
    };
 
    return {
        post: _post,
        get: _get,
        put:_put
    };
});
