/**
 * @NApiVersion 2.1
 * @NScriptType MapReduceScript
 * @NModuleScope SameAccount
 *
 * Cancel Consumption Batch Script
 * ===============================
 * This MapReduce script handles cancellation of utility batch records.
 *
 * Supported Workflows (controlled by script parameter):
 * - WORKFLOW_CONSUMPTION (1): Delete in-unit consumption records (customrecord_az_cms_utilitycalculator)
 * - WORKFLOW_READING (2): Update and optionally delete utility reading records (customrecord_az_cms_utilityreading)
 *
 * Usage:
 * Set the script parameter 'custscript_az_cms_cancel_workflow' to select the workflow type.
 * Set 'custscript_az_cms_cancel_batch_id' to specify the batch to process.
 */
define(["N/search", "N/record", "N/runtime", "N/log"], function(search, record, runtime, log) {

    // Workflow constants
    const WORKFLOW_CONSUMPTION = 1; // Delete consumption records
    const WORKFLOW_READING = 2;     // Update/delete utility readings

    // Record types
    const RECORD_CONSUMPTION = "customrecord_az_cms_utilitycalculator";
    const RECORD_READING = "customrecord_az_cms_utilityreading";

    /**
     * Entry point - retrieves records to process based on selected workflow
     */
    function getInputData() {
        try {
            // Get script parameters
            const scriptObj = runtime.getCurrentScript();
            const batchId = scriptObj.getParameter({ name: "custscript_az_cms_cancel_batchid" });
            const workflowType = parseInt(scriptObj.getParameter({ name: "custscript_az_cms_cancel_batch_workflow" }) );

            if (!batchId) {
                log.error("getInputData", "Missing required parameter: batchId");
                return [];
            }

            log.audit("getInputData", `Starting workflow ${workflowType} for batch ${batchId}`);

            switch (workflowType) {
                case WORKFLOW_CONSUMPTION:
                    return searchForInUnitConsumption(batchId);
                case WORKFLOW_READING:
                    return searchForUtilityReading(batchId);
                default:
                    log.error("getInputData", `Unknown workflow type: ${workflowType}`);
                    return [];
            }
        } catch (e) {
            log.error("getInputData Error", e.toString());
            return [];
        }
    }

    /**
     * Processes each record - handles deletion based on workflow type
     */
    function map(context) {
        try {
            const data = JSON.parse(context.value);
            const recordId = data.id;
            const workflowType = data.workflowType || WORKFLOW_CONSUMPTION;

            log.debug("map", `Processing record ${recordId} with workflow ${workflowType}`);

            switch (workflowType) {
                case WORKFLOW_CONSUMPTION:
                    deleteConsumptionRecord(recordId);
                    break;
                case WORKFLOW_READING:
                    processUtilityReading(data);
                    break;
            }

            context.write({ key: recordId, value: "processed" });
        } catch (e) {
            log.error("map Error", `Record: ${context.value}, Error: ${e.toString()}`);
        }
    }

    /**
     * Reduce phase - not used but required by MapReduce interface
     */
    function reduce(context) {
        // Pass through - all processing done in map
    }

    /**
     * Summarize - logs completion statistics
     */
    function summarize(summary) {
        try {
            log.audit("summarize", `Processing completed. Input: ${summary.inputSummary}`);
            log.audit("summarize", `Map errors: ${summary.mapSummary.errors.length}`);
            log.audit("summarize", `Reduce errors: ${summary.reduceSummary.errors.length}`);
        } catch (e) {
            log.error("summarize Error", e.toString());
        }
    }

    // ============================================
    // Search Functions
    // ============================================

    /**
     * Searches for in-unit consumption records by batch ID
     * @param {string} batchId - The batch ID to search for
     * @returns {Array} Array of consumption record data
     */
    function searchForInUnitConsumption(batchId) {
        try {
            const searchObj = search.create({
                type: RECORD_CONSUMPTION,
                filters: [["custrecord_az_cms_uc_batchid", "is", batchId]],
                columns: ["internalid"]
            });

            const results = [];
            const pagedData = searchObj.runPaged({ pageSize: 1000 });

            pagedData.pageRanges.forEach(function(pageRange) {
                const page = pagedData.fetch({ index: pageRange.index });
                page.data.forEach(function(result) {
                    results.push({
                        id: result.id,
                        workflowType: WORKFLOW_CONSUMPTION
                    });
                });
            });

            log.debug("searchForInUnitConsumption", `Found ${results.length} consumption records`);
            return results;
        } catch (e) {
            log.error("searchForInUnitConsumption Error", e.toString());
            return [];
        }
    }

    /**
     * Searches for utility reading records by batch ID
     * @param {string} batchId - The batch ID to search for
     * @returns {Array} Array of reading record data
     */
    function searchForUtilityReading(batchId) {
        try {
            const searchObj = search.create({
                type: RECORD_READING,
                filters: [["custrecord_az_cms_ur_meterbatch", "is", batchId]],
                columns: ["internalid", "created", "lastmodifiedby"]
            });

            const results = [];
            const pagedData = searchObj.runPaged({ pageSize: 1000 });

            pagedData.pageRanges.forEach(function(pageRange) {
                const page = pagedData.fetch({ index: pageRange.index });
                page.data.forEach(function(result) {
                    results.push({
                        id: result.id,
                        workflowType: WORKFLOW_READING,
                        createdDate: result.getValue("created"),
                        modifiedBy: result.getValue("lastmodifiedby")
                    });
                });
            });

            log.debug("searchForUtilityReading", `Found ${results.length} reading records`);
            return results;
        } catch (e) {
            log.error("searchForUtilityReading Error", e.toString());
            return [];
        }
    }

    // ============================================
    // Processing Functions
    // ============================================

    /**
     * Deletes a consumption record
     * @param {string} recordId - The record ID to delete
     */
    function deleteConsumptionRecord(recordId) {
        try {
            record.delete({ type: RECORD_CONSUMPTION, id: recordId });
            log.debug("deleteConsumptionRecord", `Deleted consumption record ${recordId}`);
        } catch (e) {
            log.error("deleteConsumptionRecord Error", `Record ${recordId}: ${e.toString()}`);
            throw e;
        }
    }

    /**
     * Processes a utility reading record - clears references and optionally deletes
     * @param {Object} data - The reading record data
     */
    function processUtilityReading(data) {
        const recordId = data.id;

        try {
            // Option 1: Update the record to clear references (preserves the reading)
            updateUtilityReading(recordId);

            // Option 2: Delete the record entirely (uncomment if needed)
            // record.delete({ type: RECORD_READING, id: recordId });

            log.debug("processUtilityReading", `Updated reading record ${recordId}`);
        } catch (e) {
            log.error("processUtilityReading Error", `Record ${recordId}: ${e.toString()}`);
            throw e;
        }
    }

    /**
     * Updates a utility reading to clear batch references
     * @param {string} recordId - The record ID to update
     */
    function updateUtilityReading(recordId) {
        try {
            const readingRecord = record.load({
                type: RECORD_READING,
                id: recordId
            });

            // Clear batch and consumption references
            readingRecord.setValue("custrecord_az_cms_ur_utilityconsumption", false);
            readingRecord.setValue("custrecord_az_cms_ur_meterbatch", "");
            readingRecord.setValue("custrecord_az_cms_ur_inunitconsumptionid", "");

            readingRecord.save();
        } catch (e) {
            log.error("updateUtilityReading Error", `Record ${recordId}: ${e.toString()}`);
            throw e;
        }
    }

    return {
        getInputData: getInputData,
        map: map,
        reduce: reduce,
        summarize: summarize
    };
});