d/**
 * @NApiVersion 2.1
 * @NScriptType Restlet
 * @NModuleScope SameAccount
 */
define(['N/record', 'N/search', 'N/log'], function(record, search, log) {

    /**
     * Handles GET requests to search and save PRs with Facilio ID
     * @param {Object} requestBody - Request parameters
     * @param {string} requestBody.facilioId - Specific Facilio ID to search for (optional)
     * @param {number} requestBody.maxResults - Maximum number of records to process (optional, default: 100)
     * @returns {Object} Response object with operation results
     */
    function get(requestBody) {
        return handleRequest(requestBody);
    }

    /**
     * Handles POST requests to search and save PRs with Facilio ID
     * @param {Object} requestBody - Request parameters
     * @param {string} requestBody.facilioId - Specific Facilio ID to search for (optional)
     * @param {number} requestBody.maxResults - Maximum number of records to process (optional, default: 100)
     * @returns {Object} Response object with operation results
     */
    function post(requestBody) {
        return handleRequest(requestBody);
    }

    /**
     * Main function to search for PRs with Facilio ID and save them
     * @param {Object} requestBody - Request parameters
     * @returns {Object} Response with operation results
     */
    function handleRequest(requestBody) {
        try {
            log.debug('PR Facilio Search and Save Request', requestBody);

            const options = {
                maxResults: requestBody?.maxResults || 100,
                facilioId: requestBody?.facilioId || null
            };

            // Validate maxResults
            if (options.maxResults > 1000) {
                return {
                    success: false,
                    error: 'Maximum results cannot exceed 1000 records',
                    code: 'INVALID_MAX_RESULTS'
                };
            }

            log.debug('Starting PR search with options', options);

            // Build search filters
            let filters = [
                ['custbody_az_cms_pr_facilio_id', 'isnotempty', '']
            ];

            // Add specific Facilio ID filter if provided
            if (options.facilioId) {
                filters = [
                    ['custbody_az_cms_pr_facilio_id', 'is', options.facilioId]
                ];
            }

            // Create search for Purchase Requests with Facilio ID
            const prSearch = search.create({
                type: search.Type.PURCHASE_REQUEST,
                filters: filters,
                columns: [
                    'internalid',
                    'tranid',
                    'status',
                    'custbody_az_cms_pr_facilio_id',
                    'employee',
                    'total',
                    'datecreated',
                    'lastmodified'
                ]
            });

            const searchResults = prSearch.run().getRange(0, options.maxResults);
            log.debug('Found PR records with Facilio ID', searchResults.length);

            if (searchResults.length === 0) {
                return {
                    success: true,
                    message: options.facilioId ?
                        `No Purchase Request found with Facilio ID: ${options.facilioId}` :
                        'No Purchase Requests found with Facilio ID',
                    processedCount: 0,
                    records: [],
                    searchCriteria: options
                };
            }

            const processedRecords = [];
            const errors = [];
            const startTime = new Date();

            // Process each found record
            for (let i = 0; i < searchResults.length; i++) {
                const searchResult = searchResults[i];
                const prId = searchResult.getValue('internalid');
                const prNumber = searchResult.getValue('tranid');
                const prFacilioId = searchResult.getValue('custbody_az_cms_pr_facilio_id');
                const prStatus = searchResult.getText('status');
                const prEmployee = searchResult.getText('employee');
                const prTotal = searchResult.getValue('total');

                try {
                    log.debug('Processing PR', { prId, prNumber, prFacilioId });

                    // Load the PR record
                    const prRecord = record.load({
                        type: record.Type.PURCHASE_REQUEST,
                        id: prId
                    });

                    // Save the record (this will trigger user event scripts)
                    const savedId = prRecord.save({
                        enableSourcing: true,
                        ignoreMandatoryFields: false
                    });

                    processedRecords.push({
                        prId: savedId,
                        prNumber: prNumber,
                        facilioId: prFacilioId,
                        status: prStatus,
                        employee: prEmployee,
                        total: prTotal,
                        result: 'success',
                        savedAt: new Date().toISOString()
                    });

                    log.debug('Successfully saved PR', { prId: savedId, prNumber });

                } catch (recordError) {
                    log.error('Error processing PR record', {
                        prId,
                        prNumber,
                        error: recordError.message
                    });

                    errors.push({
                        prId: prId,
                        prNumber: prNumber,
                        facilioId: prFacilioId,
                        status: prStatus,
                        error: recordError.message,
                        errorCode: recordError.name || 'UNKNOWN_ERROR',
                        result: 'error'
                    });
                }
            }

            const endTime = new Date();
            const processingTime = endTime - startTime;

            log.debug('PR processing completed', {
                total: searchResults.length,
                successful: processedRecords.length,
                errors: errors.length,
                processingTimeMs: processingTime
            });

            return {
                success: true,
                message: errors.length === 0 ?
                    `Successfully processed ${processedRecords.length} PR records` :
                    `Processed ${processedRecords.length} PR records successfully, ${errors.length} failed`,
                processedCount: processedRecords.length,
                errorCount: errors.length,
                totalFound: searchResults.length,
                processingTimeMs: processingTime,
                searchCriteria: options,
                records: processedRecords,
                errors: errors,
                timestamp: endTime.toISOString()
            };

        } catch (error) {
            log.error('Error in PR search and save operation', error);
            return {
                success: false,
                error: 'Failed to search and save PR records with Facilio ID',
                code: 'UNEXPECTED_ERROR',
                details: error.message,
                stack: error.stack,
                processedCount: 0
            };
        }
    }

    /**
     * Handles PUT requests (same as POST for this use case)
     */
    function put(requestBody) {
        return handleRequest(requestBody);
    }

    /**
     * Handles DELETE requests - not applicable for this use case
     */
    function doDelete(requestBody) {
        return {
            success: false,
            error: 'DELETE method not supported for this endpoint',
            code: 'METHOD_NOT_ALLOWED'
        };
    }

    return {
        get: get,
        post: post,
        put: put,
        delete: doDelete
    };
});

