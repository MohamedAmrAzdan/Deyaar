/**
 * @NApiVersion 2.1
 * @NScriptType Restlet
 * @NModuleScope SameAccount
 */
define(['N/record', 'N/log'], function(record, log) {

    /**
     * Handles GET requests to check and update PR with Facilio ID
     * @param {Object} requestBody - Request parameters
     * @param {string} requestBody.prId - Purchase Request Internal ID
     * @returns {Object} Response object with status and details
     */
    function get(requestBody) {
        return handleRequest(requestBody);
    }

    /**
     * Main function to handle the PR Facilio ID check and save
     * @param {Object} requestBody - Request parameters containing PR ID
     * @returns {Object} Response with operation results
     */
    function handleRequest(requestBody) {
        try {
            log.debug('PR Facilio Check Request', requestBody);

            // Validate input parameters
            if (!requestBody || !requestBody.prId) {
                return {
                    success: false,
                    error: 'Missing required parameter: prId',
                    code: 'MISSING_PARAMETER'
                };
            }

            const prId = requestBody.prId;

            // Validate PR ID is numeric
            if (isNaN(prId) || parseInt(prId) <= 0) {
                return {
                    success: false,
                    error: 'Invalid PR ID provided. Must be a positive number.',
                    code: 'INVALID_PR_ID'
                };
            }

            log.debug('Processing PR ID', prId);

            // Load the Purchase Request record
            let prRecord;
            try {
                prRecord = record.load({
                    type: record.Type.PURCHASE_REQUEST,
                    id: parseInt(prId)
                });
                log.debug('PR Record Loaded', `PR ID: ${prId}`);
            } catch (loadError) {
                log.error('Error loading PR record', loadError);
                return {
                    success: false,
                    error: `Purchase Request with ID ${prId} not found or access denied.`,
                    code: 'RECORD_NOT_FOUND',
                    details: loadError.message
                };
            }

            // Get current Facilio ID value
            const currentFacilioId = prRecord.getValue({
                fieldId: 'custbody_az_cms_pr_facilio_id'
            });

            log.debug('Current Facilio ID', currentFacilioId);

            // Check if Facilio ID is not empty
            if (!currentFacilioId || currentFacilioId.toString().trim() === '') {
                return {
                    success: false,
                    message: 'PR Facilio ID is empty - no save operation performed',
                    prId: prId,
                    facilioId: null,
                    code: 'FACILIO_ID_EMPTY'
                };
            }

            // Get PR basic information for response
            const prNumber = prRecord.getValue('tranid');
            const prStatus = prRecord.getText('status');
            const prEmployee = prRecord.getText('employee');
            const prTotal = prRecord.getValue('total');

            // Save the record (this will trigger any user event scripts)
            let savedRecordId;
            try {
                savedRecordId = prRecord.save({
                    enableSourcing: true,
                    ignoreMandatoryFields: false
                });
                log.debug('PR Record Saved', `Saved PR ID: ${savedRecordId}`);
            } catch (saveError) {
                log.error('Error saving PR record', saveError);
                return {
                    success: false,
                    error: 'Failed to save Purchase Request record',
                    code: 'SAVE_ERROR',
                    details: saveError.message,
                    prId: prId,
                    facilioId: currentFacilioId
                };
            }

            // Return success response with PR details
            return {
                success: true,
                message: 'Purchase Request record successfully processed and saved',
                prId: savedRecordId,
                prNumber: prNumber,
                prStatus: prStatus,
                prEmployee: prEmployee,
                prTotal: prTotal,
                facilioId: currentFacilioId,
                timestamp: new Date().toISOString(),
                code: 'SUCCESS'
            };

        } catch (error) {
            log.error('Unexpected error in PR Facilio Check', error);
            return {
                success: false,
                error: 'An unexpected error occurred while processing the request',
                code: 'UNEXPECTED_ERROR',
                details: error.message,
                stack: error.stack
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

