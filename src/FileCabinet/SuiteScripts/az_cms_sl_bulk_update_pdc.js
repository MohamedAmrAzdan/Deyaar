/**
 * @NApiVersion 2.1
 * @NScriptType Suitelet
 */
define(['N/ui/serverWidget', 'N/record', 'N/format', 'N/log', 'N/runtime','N/ui/message', 'N/url', 'N/query'],
    function (ui, record, format, log, runtime,message1, url, query) {
        function onRequest(context) {
            const request = context.request;
            const params = request.parameters;
            const form = ui.createForm({ title: 'Bulk Cheque Update' });

            if (context.request.method === 'GET') {

                const field = form.addField({
                    id: 'custpage_action',
                    type: ui.FieldType.TEXT,
                    label: 'action'
                });
                field.updateDisplayType({ displayType: ui.FieldDisplayType.HIDDEN });
                field.defaultValue = 'acknowledge';

                const fieldERRor = form.addField({
                    id: 'custpage_errors_cheque',
                    type: ui.FieldType.TEXT,
                    label: 'error'
                });
                fieldERRor.updateDisplayType({ displayType: ui.FieldDisplayType.HIDDEN });

                addDateFields(form);
                addTextFields(form);
                addButtons(form);
                addSublist(form, params);
                addEmployeeListField(context, form);
                addReasonsListField(context, form);
                addHiddenFields(form, params);
                addMessageField(form);

                form.clientScriptModulePath = 'SuiteScripts/az_cms_cs_bulk_update_pdc.js';
                context.response.writePage(form);

            } else { // POST request handling
                const action = params.custpage_action || 'acknowledge';
                const errorsCheque = params.custpage_errors_cheque;
                log.debug('errorsCheque', errorsCheque);
                let mesg;
                let color;// Default action if none specified
                mesg = 'You '+action+' completed. ';
                color = '#2c3e50'
                try {

                    if(errorsCheque.length > 0){
                        mesg = 'Error: You cant '+action+' on cheques ' + errorsCheque;
                        color = '#e40909'
                    }else{
                        mesg = 'Success: You '+action+' completed successfully. ';
                        color = '#2c3e50'
                    }

                    const page = `<html>
<head>
  <style>
    body {
      font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif;
      background: #f9fafb;
      display: flex;
      justify-content: center;
      align-items: center;
      height: 100vh;
      margin: 0;
    }
    .container {
      background: white;
      padding: 30px 40px;
      box-shadow: 0 4px 12px rgba(0,0,0,0.1);
      border-radius: 8px;
      text-align: center;
      max-width: 400px;
      width: 100%;
    }
    h2 {
      color: ${color};
      margin-bottom: 25px;
      font-weight: 600;
    }
    button {
      background-color: #3498db;
      border: none;
      padding: 12px 24px;
      color: white;
      font-size: 16px;
      border-radius: 5px;
      cursor: pointer;
      transition: background-color 0.25s ease;
    }
    button:hover {
      background-color: #2980b9;
    }
  </style>
</head>
<body>
  <div class="container">
    <h2>${mesg}</h2>
    <button onclick="window.close()">Close</button>
  </div>
</body>
</html>`
                    context.response.write(page);
                } catch (e) {
                    log.error('Error processing action: ' + action, e);
                    context.response.write('<html><body><h2>Error occurred: ' + e.message + '</h2></body></html>');
                }
            }
        }
        const addReasonsListField = (context, form) => {
            try {

            // Add select field
            const selectField = form.addField({
                id: 'custpage_reason', label: 'Bounce Reason ',
                type: ui.FieldType.SELECT,

            });

            // Add default empty option
            selectField.addSelectOption({
                value: '',
                text: '-- Select --',
            });


                const sql = `
                    SELECT id, name
                    FROM CUSTOMLIST710
                    WHERE isinactive = 'F'
                    ORDER BY name
                `;

                const resultSet = query.runSuiteQL({query: sql});
                const results = resultSet.asMappedResults();

                results.forEach(row => {
                    selectField.addSelectOption({
                        value: row.id,
                        text: row.name,
                    });
                });

            } catch (error) {
                log.error('SuiteQL Error', error);
                form.addPageLink({
                    type: ui.FormPageLinkType.CROSSLINK,
                    title: 'Error loading list values: ' + error.message,
                    url: '#',
                });
            }
        }
        const addEmployeeListField = (context, form) => {
            try {

            // Add select field
            const selectField = form.addField({
                id: 'custpage_transfer_to', label: 'transfer To ',
                type: ui.FieldType.SELECT,
            });

            // Add default empty option
            selectField.addSelectOption({
                value: '',
                text: '-- Select --',
            });


                const sql = `
                    SELECT id, firstname, lastname
                    FROM
                        employee
                    WHERE
                        isinactive = 'F'
                    ORDER BY
                         lastname
                `;

                const resultSet = query.runSuiteQL({query: sql});
                const results = resultSet.asMappedResults();
                log.debug('results',results);

                results.forEach(row => {
                    selectField.addSelectOption({
                        value: row.id,
                        text: row.firstname + ' ' + row.lastname,
                    });
                });

            } catch (error) {
                log.error('SuiteQL Error', error);
                form.addPageLink({
                    type: ui.FormPageLinkType.CROSSLINK,
                    title: 'Error loading list values: ' + error.message,
                    url: '#',
                });
            }
        }
        const addDateFields = (form) => {
            try {
                const dateFields = [
                    { id: 'acknowledge_date', label: 'Acknowledge Date' },
                    { id: 'deposit_date', label: 'Deposit Date' },
                    { id: 'warehouse_date', label: 'Warehouse Date' },
                    { id: 'retrieve_date', label: 'Retrieval Date' },
                    { id: 'release_date', label: 'Release Date' },
                    { id: 'handover_date', label: 'Handover Date' },

                ];
                dateFields.forEach(field => {
                    form.addField({
                        id: 'custpage_' + field.id,
                        label: field.label,
                        type: ui.FieldType.DATE
                    });
                });
            } catch (e) {
                log.error('addDateFields Error', e);
            }
        };
        const addTextFields = (form) => {
            try {
                form.addField({ id: 'custpage_comment', label: 'Comment', type: ui.FieldType.TEXTAREA });
            } catch (e) {
                log.error('addTextFields Error', e);
            }
        };
        const addButtons = (form) => {
            try {

                const buttons = [
                    { id: 'btn_acknowledge', label: 'Acknowledge', functionName: 'acknowledgeHandler' },
                    { id: 'btn_remit_deyaar', label: 'Remitted By Deyaar', functionName: 'onRemitDeyaar' },
                    { id: 'btn_remit_bank', label: 'Remitted By Bank', functionName: 'onRemitBank' },
                    { id: 'btn_warehouse', label: 'Warehouse', functionName: 'onWarehouse' },
                    { id: 'btn_bounced', label: 'Bounced By PDC', functionName: 'onBounce' },
                    { id: 'btn_retrieve', label: 'Retrieve', functionName: 'onRetrieve' },
                    { id: 'btn_handover', label: 'Handover', functionName: 'onHandover' },
                    { id: 'btn_onhold', label: 'On Hold', functionName: 'onHold' },
                    { id: 'btn_cancel', label: 'Cancel', functionName: 'onCancel' }
                ];
                buttons.forEach(btn => {
                    form.addButton({
                        id: 'custpage_' + btn.id,
                        label: btn.label,
                        functionName: btn.functionName
                    });
                });
            } catch (e) {
                log.error('addButtons Error', e);
            }
        };
        const addSublist = (form, params) => {
            try {
                // Hidden field to hold sublist JSON
                const jsonField = form.addField({
                    id: 'custpage_sublist_data',
                    type: ui.FieldType.LONGTEXT,
                    label: 'Sublist Data'
                });
                jsonField.updateDisplayType({ displayType: ui.FieldDisplayType.HIDDEN });
                jsonField.defaultValue = params['sublistJson'] || '';

                // Create sublist
                const sublist = form.addSublist({
                    id: 'custpage_task_sublist',
                    label: 'PDC Tasks',
                    type: ui.SublistType.LIST
                });
                sublist.addField({ id: 'custpage_select_sub', label: 'Select', type: ui.FieldType.CHECKBOX });
                sublist.addField({ id: 'custpage_taskid_sub', label: 'Task ID', type: ui.FieldType.TEXT });
                sublist.addField({ id: 'custpage_cheq_status_sub', label: 'Cheque Status', type: ui.FieldType.TEXT });
                sublist.addField({ id: 'custpage_cheq_no_sub', label: 'Cheque No', type: ui.FieldType.TEXT });

                // Parse and populate rows
                const parsed = JSON.parse(params['sublistJson'] || '[]');
                parsed.forEach((row, i) => {
                    sublist.setSublistValue({ id: 'custpage_taskid_sub', line: i, value: row.taskId || '' });
                    sublist.setSublistValue({ id: 'custpage_cheq_status_sub', line: i, value: row.chequeStatus || '' });
                    sublist.setSublistValue({ id: 'custpage_cheq_no_sub', line: i, value: row.chequeNo || '' });
                    sublist.setSublistValue({
                        id: 'custpage_select_sub',
                        line: i,
                        value: row.selected === true || row.selected === 'T' ? 'T' : 'F'
                    });
                });
            } catch (e) {
                log.error('addSublist Error', e);
            }
        };
        const addHiddenFields = (form, params) => {
            try {
                const hiddenFieldIds = [
                    'page', 'customer', 'loc', 'unit', 'building',
                    'cheqdatefrom', 'cheqdateto', 'bank', 'chequestatus',
                    'depositdate', 'receiptdatefrom', 'receiptdateto',
                    'chequeno', 'createdby', 'searched', 'chequeamtfrom',
                    'chequeamtto', 'actiondatefrom', 'actiondateto', 'banknum'
                ];
                hiddenFieldIds.forEach(id => {
                    const field = form.addField({
                        id: 'custpage_' + id,
                        type: ui.FieldType.TEXT,
                        label: id
                    });
                    field.updateDisplayType({ displayType: ui.FieldDisplayType.HIDDEN });
                    field.defaultValue = params[id] || '';
                });
            } catch (e) {
                log.error('addHiddenFields Error', e);
            }
        };
        const addMessageField = (form) => {
            try {
                form.addField({
                    id: 'custpage_message',
                    type: ui.FieldType.INLINEHTML,
                    label: 'Message'
                }).defaultValue = '<b>Hidden fields created. Ready for further processing.</b>';
            } catch (e) {
                log.error('addMessageField Error', e);
            }
        };
        function getParameterFromURL(param) {
            var query = window.location.search.substring(1);
            var vars = query.split("&");
            for (var i = 0; i < vars.length; i++) {
                var pair = vars[i].split("=");
                if (pair[0] == param) {
                    return decodeURIComponent(pair[1]);
                }
            }
            return false;
        }
        function getParameterFromURL(param) {
            var query = window.location.search.substring(1);
            var vars = query.split("&");
            for (var i = 0; i < vars.length; i++) {
                var pair = vars[i].split("=");
                if (pair[0] == param) {
                    return decodeURIComponent(pair[1]);
                }
            }
            return false;
        }
        return {
            onRequest: onRequest
        };
    });
