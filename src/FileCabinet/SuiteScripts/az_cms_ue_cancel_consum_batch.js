/**
 * @NApiVersion 2.1
 * @NScriptType UserEventScript
 * @NModuleScope SameAccount
 *
 * Cancel Consumption Batch - User Event Script
 * =============================================
 * Adds buttons to the Utility Invoice Batch record to trigger cancellation workflows:
 * - "Clear Readings" (Workflow 2): Updates utility readings to clear batch references
 * - "Delete Consumption" (Workflow 1): Deletes in-unit consumption records
 *
 * Pattern: Button + inlinehtml field with <script> for client-side handling
 */
define(["N/log", "N/task", "N/redirect", "N/ui/message", "N/runtime"], function(log, task, redirect, message, runtime) {

    // Script IDs - Update these with your actual deployment IDs
    const MR_SCRIPT_ID = "customscript_az_cms_mr_manual_del_consum";
    const MR_DEPLOYMENT_ID = "customdeploy_az_cms_mr_manual_del_consum";

    // Administrator role ID
    const ROLE_ADMIN = 3;

    // Workflow constants
    const WORKFLOW_CONSUMPTION = 1;
    const WORKFLOW_READING = 2;

    // Parameter names
    const PARAM_TRIGGER = "custparam_trigger";
    const PARAM_BATCH_ID = "custscript_az_cms_cancel_batchid";
    const PARAM_WORKFLOW = "custscript_az_cms_cancel_batch_workflow";

    /**
     * beforeLoad - Adds buttons and handles workflow triggers
     */
    function beforeLoad(context) {
        try {
            // Restrict to Administrators or Azdan users
            const currentUser = runtime.getCurrentUser();
            const currentRole = currentUser.role;
            const currentEmail = currentUser.email || "";
            log.debug("Checking user role and email for authorization", currentUser)
            log.debug("Checking user email for authorization", currentEmail.endsWith("@azdan.com"))
            if (!currentEmail.endsWith("@azdan.com")) {
                return;
            }

            const form = context.form;
            const newRecord = context.newRecord;
            const batchId = newRecord.id;
            const request = context.request;

            // Check if this is a workflow trigger request
                const isTrigger = request.parameters[PARAM_TRIGGER] === "T";
                const triggerBatchId = request.parameters[PARAM_BATCH_ID];
                const workflowType = parseInt(request.parameters[PARAM_WORKFLOW] || "0");

                if (isTrigger && triggerBatchId && workflowType) {
                    _triggerMapReduce(triggerBatchId, workflowType);

                    // Redirect back to the record with success message
                    redirect.toRecord({
                        type: newRecord.type,
                        id: triggerBatchId,
                        parameters: {
                            custparam_success: "T",
                            custparam_workflow_name: workflowType === WORKFLOW_CONSUMPTION ? "Delete Consumption" : "Clear Readings"
                        }
                    });
                    return;
                }


            // Show success message if returning from a trigger
            if (request && request.parameters.custparam_success === "T") {
                const workflowName = request.parameters.custparam_workflow_name || "Workflow";
                form.addPageInitMessage({
                    type: message.Type.CONFIRMATION,
                    title: "Workflow Started",
                    message: workflowName + " has been initiated. Check the Map/Reduce status for progress."
                });
            }

            // Only show buttons in VIEW mode
            if (context.type !== context.UserEventType.VIEW) {
                return;
            }

            if (!batchId) {
                return;
            }

            // Add "Clear Readings" button (Workflow 2)
            form.addButton({
                id: "custpage_btn_clear_readings",
                label: "Clear Readings",
                functionName: "triggerClearReadings"
            });

            // Add "Delete Consumption" button (Workflow 1)
            form.addButton({
                id: "custpage_btn_delete_consumption",
                label: "Delete Consumption",
                functionName: "triggerDeleteConsumption"
            });

            // Add client script via inlinehtml field
            const clientScript = `
                function triggerClearReadings() {
                    var batchId = '${batchId}';
                    var workflowType = ${WORKFLOW_READING};
                    var workflowName = 'Clear Readings';
                    var warningMsg = 'This will CLEAR batch references from utility readings. The readings will be preserved.';

                    if (confirm("Are you sure you want to run '" + workflowName + "' for batch " + batchId + "?\\n\\n" + warningMsg)) {
                        redirectToTrigger(batchId, workflowType);
                    }
                }

                function triggerDeleteConsumption() {
                    var batchId = '${batchId}';
                    var workflowType = ${WORKFLOW_CONSUMPTION};
                    var workflowName = 'Delete Consumption';
                    var warningMsg = 'This will DELETE all consumption records linked to this batch.\\nThis action cannot be undone.';

                    if (confirm("Are you sure you want to run '" + workflowName + "' for batch " + batchId + "?\\n\\n" + warningMsg)) {
                        redirectToTrigger(batchId, workflowType);
                    }
                }

                function redirectToTrigger(batchId, workflowType) {
                    var currentUrl = window.location.href;
                    var separator = currentUrl.indexOf('?') > -1 ? '&' : '?';
                    var triggerUrl = currentUrl + separator + '${PARAM_TRIGGER}=T&${PARAM_BATCH_ID}=' + batchId + '&${PARAM_WORKFLOW}=' + workflowType;
                    window.location.href = triggerUrl;
                }
            `;

            form.addField({
                id: "custpage_cancel_batch_script",
                type: "inlinehtml",
                label: "Script"
            }).defaultValue = "<script>" + clientScript + "</script>";

            log.debug("beforeLoad", "Added cancel buttons to batch " + batchId);
        } catch (e) {
            log.error("beforeLoad Error", e.toString());
        }
    }

    /**
     * Triggers the MapReduce script with the specified workflow
     */
    function _triggerMapReduce(batchId, workflowType) {
        try {
            const mrTask = task.create({
                taskType: task.TaskType.MAP_REDUCE,
                scriptId: MR_SCRIPT_ID,
                deploymentId: MR_DEPLOYMENT_ID,
                params: {
                    [PARAM_BATCH_ID]: batchId,
                    [PARAM_WORKFLOW]: workflowType
                }
            });

            const taskId = mrTask.submit();
            log.audit("_triggerMapReduce", "Submitted MR task " + taskId + " for batch " + batchId + ", workflow " + workflowType);
            return taskId;
        } catch (e) {
            log.error("_triggerMapReduce Error", e.toString());
            throw e;
        }
    }

    return {
        beforeLoad: beforeLoad
    };
});