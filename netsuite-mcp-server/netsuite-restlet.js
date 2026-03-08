/**
 * @NApiVersion 2.1
 * @NScriptType Restlet
 * @NModuleScope SameAccount
 */
define(['N/record', 'N/search', 'N/query', 'N/file', 'N/log'],
function(record, search, query, file, log) {

    /**
     * POST handler
     */
    function post(requestBody) {
        try {
            const { action, params } = requestBody;

            switch(action) {
                case 'search':
                    return handleSearch(params);
                case 'getRecord':
                    return handleGetRecord(params);
                case 'createRecord':
                    return handleCreateRecord(params);
                case 'updateRecord':
                    return handleUpdateRecord(params);
                case 'getExecutionLogs':
                    return handleGetExecutionLogs(params);
                case 'executeSQL':
                    return handleExecuteSQL(params);
                case 'readScript':
                    return handleReadScript(params);
                default:
                    return { error: 'Unknown action: ' + action };
            }
        } catch (e) {
            log.error('RESTlet Error', e.toString());
            return {
                error: e.message,
                stack: e.stack
            };
        }
    }

    function handleSearch(params) {
        const { recordType, filters, columns } = params;

        const searchObj = search.create({
            type: recordType,
            filters: filters || [],
            columns: columns || []
        });

        const results = [];
        searchObj.run().each(function(result) {
            const resultObj = {
                id: result.id,
                recordType: result.recordType
            };

            // Add column values
            columns.forEach(function(col) {
                resultObj[col] = result.getValue(col);
            });

            results.push(resultObj);
            return results.length < 1000; // Limit to 1000 results
        });

        return {
            success: true,
            count: results.length,
            results: results
        };
    }

    function handleGetRecord(params) {
        const { recordType, recordId } = params;

        const rec = record.load({
            type: recordType,
            id: recordId
        });

        // Get all field values
        const fields = rec.getFields();
        const recordData = {
            id: recordId,
            type: recordType,
            fields: {}
        };

        fields.forEach(function(fieldId) {
            recordData.fields[fieldId] = rec.getValue(fieldId);
        });

        return {
            success: true,
            record: recordData
        };
    }

    function handleCreateRecord(params) {
        const { recordType, fields } = params;

        const rec = record.create({
            type: recordType
        });

        // Set field values
        for (const fieldId in fields) {
            rec.setValue({
                fieldId: fieldId,
                value: fields[fieldId]
            });
        }

        const recordId = rec.save();

        return {
            success: true,
            recordId: recordId
        };
    }

    function handleUpdateRecord(params) {
        const { recordType, recordId, fields } = params;

        const rec = record.load({
            type: recordType,
            id: recordId
        });

        // Update field values
        for (const fieldId in fields) {
            rec.setValue({
                fieldId: fieldId,
                value: fields[fieldId]
            });
        }

        rec.save();

        return {
            success: true,
            recordId: recordId
        };
    }

    function handleGetExecutionLogs(params) {
        const { scriptId, logType, startDate, endDate, limit } = params;

        // First, look up the script name from the internal ID
        var scriptName = '';
        if (scriptId) {
            try {
                var scriptLookup = search.lookupFields({
                    type: 'script',
                    id: scriptId,
                    columns: ['name']
                });
                scriptName = scriptLookup.name || '';
            } catch(e) {
                // scriptId might be a scriptid string, search for it
                var scriptSearch = search.create({
                    type: 'script',
                    filters: [['scriptid', 'is', scriptId]],
                    columns: ['name', 'internalid']
                });
                var sr = scriptSearch.run().getRange({ start: 0, end: 1 });
                if (sr.length > 0) {
                    scriptName = sr[0].getValue('name');
                }
            }
        }

        var filters = [];

        if (scriptName) {
            filters.push(['title', 'contains', scriptName]);
        }

        if (logType && logType !== 'ALL') {
            if (filters.length > 0) filters.push('AND');
            filters.push(['type', 'is', logType]);
        }

        if (startDate) {
            if (filters.length > 0) filters.push('AND');
            filters.push(['date', 'onorafter', startDate]);
        }

        if (endDate) {
            if (filters.length > 0) filters.push('AND');
            filters.push(['date', 'onorbefore', endDate]);
        }

        var logSearch = search.create({
            type: 'scriptexecutionlog',
            filters: filters.length > 0 ? filters : [],
            columns: [
                search.createColumn({ name: 'date', sort: search.Sort.DESC }),
                'type',
                'title',
                'detail'
            ]
        });

        const logs = [];
        const resultLimit = limit || 100;

        logSearch.run().each(function(result) {
            logs.push({
                date: result.getValue('date'),
                type: result.getValue('type'),
                title: result.getValue('title'),
                detail: result.getValue('detail')
            });

            return logs.length < resultLimit;
        });

        return {
            success: true,
            count: logs.length,
            logs: logs
        };
    }

    function handleExecuteSQL(params) {
        const { query: sqlQuery, limit } = params;

        const results = [];
        const queryObj = query.runSuiteQL({
            query: sqlQuery
        });

        const resultSet = queryObj.asMappedResults();
        const resultLimit = limit || 1000;

        for (let i = 0; i < Math.min(resultSet.length, resultLimit); i++) {
            results.push(resultSet[i]);
        }

        return {
            success: true,
            count: results.length,
            results: results
        };
    }

    function handleReadScript(params) {
        const { scriptPath, scriptId } = params;

        let fileObj;

        if (scriptPath) {
            // Load by path
            fileObj = file.load({
                id: scriptPath
            });
        } else if (scriptId) {
            // Search for file by script ID
            const fileSearch = search.create({
                type: 'file',
                filters: [
                    ['name', 'contains', scriptId]
                ],
                columns: ['internalid']
            });

            const searchResult = fileSearch.run().getRange({ start: 0, end: 1 });
            if (searchResult.length > 0) {
                fileObj = file.load({
                    id: searchResult[0].id
                });
            }
        }

        if (!fileObj) {
            return {
                success: false,
                error: 'File not found'
            };
        }

        return {
            success: true,
            name: fileObj.name,
            path: fileObj.path,
            size: fileObj.size,
            fileType: fileObj.fileType,
            content: fileObj.getContents(),
            lastModified: fileObj.lastModified
        };
    }

    return {
        post: post
    };
});
