/**
 * @NApiVersion 2.1
 * @NScriptType ScheduledScript
 */
define(['N/file', 'N/log', 'N/search'], (file, log, search) => {

    const TEMP_FOLDER_ID = 15711478;
    const DELETE_AFTER_MINUTES = 60;

    function execute(context) {
        try {
            log.audit('Temp File Cleanup', 'Starting cleanup process...');

            // Search all files in the temp folder
            const fileSearch = search.create({
                type: 'file',
                filters: [
                    ['folder', 'anyof', TEMP_FOLDER_ID]
                ],
                columns: [
                    'internalid',
                    'name',
                    'created'
                ]
            });

            const results = fileSearch.run().getRange({ start: 0, end: 1000 });
            const now = new Date();
            let deletedCount = 0;

            for (let i = 0; i < results.length; i++) {
                const fileId = results[i].getValue('internalid');
                const fileName = results[i].getValue('name');
                const createdStr = results[i].getValue('created');
                const createdDate = new Date(createdStr);

                const diffMinutes = (now - createdDate) / (1000 * 60);

                if (diffMinutes > DELETE_AFTER_MINUTES) {
                    try {
                        file.delete({ id: fileId });
                        deletedCount++;
                        log.debug('File Deleted', `${fileName} (ID: ${fileId})`);
                    } catch (err) {
                        log.error('Delete Failed', `File ID: ${fileId}, Error: ${err.message}`);
                    }
                }
            }

            log.audit('Cleanup Complete', `Deleted ${deletedCount} file(s) older than ${DELETE_AFTER_MINUTES} minutes.`);

        } catch (e) {
            log.error('Cleanup Script Error', e);
        }
    }

    return { execute };
});
