/**
 *@NApiVersion 2.1
 *@NScriptType Restlet
 */
 define(['N/search'], function(search) {

    const _get=(context)=> {
        try {
            const facilityId = context.facilityId;
            const bookingDay = context.bookingDay;
            const language = context.language;

            if (!facilityId || !language || !bookingDay) {
                return JSON.stringify({ errorMessage: 'Missing parameters', status: 400 });
            }

            const slots = getAvailableSlots(facilityId,bookingDay);

            if (slots.length > 0) {
                return JSON.stringify({ status: 200, slots });
            } else {
                return JSON.stringify({ status: 404, message: 'No available slots found' });
            }

        } catch (error_get) {
            log.debug('error_get', error_get);
            return JSON.stringify({ errorMessage: 'Internal server error', status: 500 });
        }
    };

    const getAvailableSlots = (facilityId,bookingDateString ) => {
        try {
            const bookingDate = parseDateString(bookingDateString);
            const today = new Date(2024,8,28);

            const searchResult = search.create({
                type: 'customrecord_az_cms_bookingshcedule',
                filters: [
                    ['isinactive', 'is', false],
                    'and',
                    ['custrecord_az_cms_bs_communityfacility', 'is', facilityId],
                    'and',
                    ['custrecord_az_cms_bs_booked', 'is', false]
                ],
                columns: ['name', 'custrecord_az_cms_bs_date']
            }).run().getRange(0, 100);
    
            log.debug('today', today);
            log.debug('bookingDate', bookingDate);
    
            return searchResult
              .map((result) => {
                const dateString = result.getValue('custrecord_az_cms_bs_date');
                const slotDate = parseDateString(dateString);

                if (slotDate.getTime() >= today.getTime() && slotDate.getTime()==bookingDate.getTime()) {
                    return {
                        id: result.id,
                        name: result.getValue('name')
                    };
                }
            }).filter(Boolean);
    
        } catch (error) {
            log.debug('errorgetAvailableSlots', error);
        }
    };

    const parseDateString = (dateString) => {
        try {
            const [day, month, year] = dateString.split('/').map(part => part.padStart(2, '0'));
            return new Date(year,month-1,day);
        } catch (error) {
            log.error('Error parsing date:', error);
        }
    };
    
    

    return {
        get: _get,
       
    }
})