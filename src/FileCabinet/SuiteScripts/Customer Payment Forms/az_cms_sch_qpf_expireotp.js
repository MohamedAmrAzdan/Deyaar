/**
 * @NApiVersion 2.1
 * @NScriptType ScheduledScript
 */
define(['N/search', 'N/record', 'N/log'], (search, record, log) => {
    const execute = () => {
        const now = new Date();
        const fifteenMinutesAgo = new Date(now.getTime() - 15 * 60000);
        const Search = search.create({
            type: 'customrecord_az_cms_quickpay_otp',
            filters: [
                ['created', 'onorbefore', 'minutesago15'],
                'AND',
                    ['custrecord_az_cms_qpf_expired', 'is', false] // adjust as needed

            ],
            columns: ['internalid']
        });
        log.debug('Search',Search)

        Search.run().each(result => {
            const id = result.id;
            try {
                record.submitFields({
                    type: 'customrecord_az_cms_quickpay_otp',
                    id:id,
                    values: {
                        custrecord_az_cms_qpf_expired: true,
                        custrecord_az_cms_qpf_expiredfrom:'Scheduled Script'
                    }
                });
                log.debug('Updated Record', `ID: ${id}`);
            } catch (e) {
                log.error('Failed to update', `ID: ${id} - ${e.message}`);
            }
            return true;
        });
    };

    return { execute };
});
