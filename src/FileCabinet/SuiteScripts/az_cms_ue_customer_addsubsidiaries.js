/**
 * @NApiVersion 2.1
 * @NScriptType UserEventScript
 */
define(['N/currentRecord', 'N/record'],
    (currentRecord, record) => {


        const beforeSubmit = (context) => {
            try {

                if (context.type !== context.UserEventType.CREATE) {

                    var customer = context.newRecord;

                    const requiredSubsidiaries = ['97', '98'];
                    const sublistId = 'submachine';

                    let existingSubs = new Set();

                    let lineCount = customer.getLineCount({sublistId});

                    for (let i = 0; i < lineCount; i++) {
                        const subId = customer.getSublistValue({
                            sublistId,
                            fieldId: 'subsidiary',
                            line: i
                        });
                        if (subId) existingSubs.add(String(subId));
                    }
                    log.debug('existingSubs', existingSubs);

                    for (let subId of requiredSubsidiaries) {
                        if (!existingSubs.has(subId)) {
                            log.debug('adding sub', subId);
                            customer.insertLine({
                                sublistId,
                                line: lineCount++
                            });

                            customer.setSublistValue({
                                sublistId,
                                fieldId: 'subsidiary',
                                line: lineCount - 1,
                                value: subId
                            });

                        }

                    }
                }
            }catch (e) {
                log.debug('beforeSubmit error', e);
            }
        }

        return {beforeSubmit}

    });
