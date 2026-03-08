/**
 * @NApiVersion 2.1
 * @NScriptType ScheduledScript
 */

define(['N/file', 'N/record', 'N/log'], (file, record, log) => {
    const FILE_ID = 9889348; // Replace with your file ID
    const RECORD_TYPE = 'purchaserequisition';
    const FIELD_ID = 'custbody_az_dcm_preparer';

    const execute = () => {
        try {
            const csvFile = file.load({ id: FILE_ID });
            const fileContents = csvFile.getContents();
            const lines = fileContents.split(/\r?\n/).filter(Boolean);

            lines.forEach((line, index) => {
                try {
                    const elements = line.split(',');
                    const PRID = elements[0];
                    const preparerID = elements[3];
                    const rec = record.load({ type: RECORD_TYPE, id:PRID });
                    rec.setValue({ fieldId: FIELD_ID, value: preparerID });
                    const recId = rec.save();
                    log.audit(`Requisition Record ${PRID}`, `PReparer ID: ${preparerID}`);
                } catch (err) {
                    log.error(`Error saving record at line ${index + 1}`, err.message);
                }
            });

            log.audit('Script Completed', `${lines.length} lines processed.`);
        } catch (e) {
            log.error('Script Failed', e.message);
        }
    };

    return { execute };
});
