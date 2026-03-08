/**
 *@NApiVersion 2.1
 *@NScriptType Suitelet
 */
define(["N/search", "N/file", "N/record", 'N/query', 'N/llm'], function(search, file, record, query, llm) {

    function onRequest(context) {
        try{
            let request = context.request;
            let response = context.response;
            let params = request.parameters;
            let action = params.action;
            if (context.request.method === 'GET') {
                try {
                    action = action || 'email'; // ✅ Use the existing variable
                    if (action === 'email') {
                        showCustomerInfoForm(context);
                    }
                } catch (err_getRequest) {
                    log.debug("err_getRequest", err_getRequest);
                }
            }

            if (context.request.method === 'POST') {
                handlePostRequest(context);
            }

        } catch (err_postRequest) {
                log.debug("err_postRequest", err_postRequest)
                let content = redirectPage(context,"Failed!", err_postRequest.message)
                context.response.write(content);

            }

    }
    function handlePostRequest(context) {
        try {
            let params = context.request.parameters;
            let action = params.action || 'email';
            let email = params.email;
            let unit_no = parseInt(params.unit_no);
            let subject = params.subject;
            let Notes = params.quickNote;
            let building = params.building;
            let name = params.name;
            let customer_type = params.customer_type;
            let cutype = params.cutype;

            let phone = params.phone;
            let SRTypes = params.SRTypes;
            let message = params.message;
            let uploadedFile = context.request.files['attachment'];
            log.debug(action, params)

            if (action === 'SR') {
                showSRForm(context, email, phone, customer_type, name, building )
            }else if (action === 'final') {
                log.debug('final', params)
                const cutomer = GetCustomer(unit_no, cutype);
                const id = createServiceRequest(cutomer, building, unit_no, subject, Notes, message, email, phone, name, SRTypes);

                if (id) {
                    AttachFileToCase(uploadedFile, id);
                    redirectPage(context, 'Success', 'Service Request created Successfully')
                } else {
                    redirectPage(context, 'Failed', 'Try Again Later')
                }
            }

        } catch (e) {
            log.debug('Error in handlePostRequest', e);
        }
    }

    function showCustomerInfoForm(context) {
        try {
            let html_file = file.load({
                id: "SuiteScripts/SR Form/az_cms_sr_form_customer_info.html"//9889334
            });

            let content = html_file.getContents();
            content = content.replace("<!--BUILDING_OPTIONS-->", GetBuildings());
            content = content.replace("<!--CUSTOMER_TYPES_OPTIONS-->", GetCustomerUnitTypes());
            context.response.write({
                output: content
            });
            context.response.setHeader({
                name: 'Content-Type',
                value: 'text/html'
            });
        } catch (e) {
            log.debug('Error in showCustomerInfoForm', e);
        }
    }
    function showSRForm(context, email, phone, customer_type, name, building) {
        try {
            let html_file = file.load({
                id: "SuiteScripts/SR Form/az_cms_sr_form.html"//9889334
            });

            let content = html_file.getContents();
            content = content.replace("{{TYPE_PLACEHOLDER}}", customer_type);
            content = content.replace("{{BUILDING_PLACEHOLDER}}", building);

           // content = content.replace("/*building_html_options*/
            content = content.replace("<!--SR_TYPE_OPTIONS-->", GetSRTypes())
            content = content.replace("<!--CUSTOMER_UNIT_OPTIONS-->", GetCustomerUnits(building, customer_type))

            context.response.write(content);

            context.response.setHeader({
                name: 'Content-Type',
                value: 'text/html'
            });
        } catch (e) {
            log.debug('Error in showSRForm', e);
        }
    }
    const GetCustomerUnitTypes=()=>{
        var optionsHtml = '<option value="" disabled selected hidden style="color: gray; opacity: 0.4;">Customer Unit Type</option>';

        try {
            var sql = `
            SELECT id, name 
            FROM customrecord_az_cms_cu_type 
            WHERE id IN (1, 2) 

            `;

            var results = query.runSuiteQL({ query: sql }).asMappedResults();

            results.forEach(function (record) {
                optionsHtml += '<option value="' + record.id + '">' + record.name + '</option>';
            });

        } catch (e) {
            log.debug('Error fetching customer types', e);
            optionsHtml = '<option value="">Error loading options</option>';
        }

        return optionsHtml;
    }
    const GetBuildings=()=>{
        var optionsHtml = '<option value="" disabled selected hidden style="color: gray; opacity: 0.4;">Bulding</option>';

        try {
            var sql = `
                SELECT id, name
                FROM CUSTOMRECORD_AZ_CMS_BUILDING
                WHERE ISINACTIVE = 'F' 
                AND custrecord_az_building_allow_guest_movei = 'T'
            `;

            var results = query.runSuiteQL({ query: sql }).asMappedResults();

            results.forEach(function (record) {
                optionsHtml += '<option value="' + record.id + '">' + record.name + '</option>';
            });

        } catch (e) {
            log.debug('Error fetching buildings', e);
            optionsHtml = '<option value="">Error loading options</option>';
        }

        return optionsHtml;
    }
    const GetSRTypes=()=>{
        var optionsHtml = '<option value="" disabled selected hidden style="color: gray; opacity: 0.4;">Service Request Type</option>';

        try {
            var sql = `
                SELECT supportCaseType.isInactive,
                       supportCaseType.id,
                       supportCaseType.name
                FROM supportCaseType
                WHERE ISINACTIVE = 'F'

            `;

            var results = query.runSuiteQL({ query: sql }).asMappedResults();

            results.forEach(function (record) {
                optionsHtml += '<option value="' + record.id + '">' + record.name + '</option>';
            });

        } catch (e) {
            log.debug('Error fetching buildings', e);
            optionsHtml = '<option value="">Error loading options</option>';
        }

        return optionsHtml;
    }
    const GetCustomerUnits=(building, type)=>{
        var optionsHtml = '<option value="" disabled selected hidden style="color: gray; opacity: 0.4;">Units</option>';

        try {
            var sql = `
                SELECT CUSTOMRECORD_AZ_CMS_CUSTOMERUNIT.custrecord_az_cms_cu_building,
                       CUSTOMRECORD_AZ_CMS_CUSTOMERUNIT.isInactive,
                       CUSTOMRECORD_AZ_CMS_CUSTOMERUNIT.id,
                       CUSTOMRECORD_AZ_CMS_CUSTOMERUNIT.name,
                       CUSTOMRECORD_AZ_CMS_CUSTOMERUNIT.custrecord_az_cms_cu_type,
                       CUSTOMRECORD_AZ_CMS_CUSTOMERUNIT.custrecord_az_cms_cu_current,

                FROM CUSTOMRECORD_AZ_CMS_CUSTOMERUNIT

                WHERE ISINACTIVE = 'F'
                  AND custrecord_az_cms_cu_current = 'T'
                  AND custrecord_az_cms_cu_building = ${building}
                  AND custrecord_az_cms_cu_type = ${type}
                ORDER BY CUSTOMRECORD_AZ_CMS_CUSTOMERUNIT.name ASC
            `;

            var results = query.runSuiteQL({ query: sql }).asMappedResults();

            results.forEach(function (record) {
                optionsHtml += '<option value="' + record.id + '">' + record.name + '</option>';
            });

        } catch (e) {
            log.debug('Error fetching buildings', e);
            optionsHtml = '<option value="">Error loading options</option>';
        }

        return optionsHtml;
    }
    const GetCustomer=(customerUnit, type)=>{
        try {
            log.debug('customerUnit type',type);
            var sql = `
                SELECT CUSTOMRECORD_AZ_CMS_CUSTOMERUNIT.custrecord_az_cms_cu_customer,
                FROM CUSTOMRECORD_AZ_CMS_CUSTOMERUNIT
                WHERE ISINACTIVE = 'F' AND  id =${customerUnit}
                  AND custrecord_az_cms_cu_type = ${type}

            `;

            var results = query.runSuiteQL({ query: sql }).asMappedResults();

            const customer = results[0].custrecord_az_cms_cu_customer;
            log.debug('customer',customer);
            return customer;
        } catch (e) {
            log.debug('Error GetCustomer', e);

        }
    }
    const AttachFileToCase=(uploadedFile, id)=>{
        try{
            if (uploadedFile) {
                log.debug('File Upload', {
                    name: uploadedFile.name,
                    fileType: uploadedFile.fileType,
                    size: uploadedFile.size
                });

                // Optional: Save file to NetSuite File Cabinet
                uploadedFile.folder = 9682557; // Replace with your folder ID
                let fileId = uploadedFile.save();
                record.attach({
                    record: {
                        type: 'file',
                        id: fileId
                    },
                    to: {
                        type: 'supportcase',
                        id: id
                    }
                });

                log.debug('Attachment uploaded and linked', {fileId, supportCaseId: id});
                log.debug('File saved with ID', fileId);
            }
        }catch (e) {
            log.debug('Error AttachFileToCase', e);
        }
    }
    const createServiceRequest = (customer, buildingId,  unitId, subject, quickNotes, message, email, phone, name, SRTypes) => {
        try {
            const serviceReqRecord = record.create({
                type: 'supportcase',
                isDynamic: true
            });

            serviceReqRecord.setValue('company', customer);
            unitId ? serviceReqRecord.setValue('custevent_az_cms_customerunit', unitId):'';
            serviceReqRecord.setValue('custevent_az_cms_building', buildingId);
            serviceReqRecord.setValue('title', subject);
            serviceReqRecord.setValue('incomingmessage', message);
            serviceReqRecord.setValue('quicknote', quickNotes);
            serviceReqRecord.setValue('category', SRTypes);

            const serviceReqId = serviceReqRecord.save({
                enableSourcing: true,
                ignoreMandatoryFields: true
            });
            return serviceReqId;
        } catch (errorcreateServiceRequest) {
            log.error('Error creating createServiceRequest', errorcreateServiceRequest);
        }
    };
    const redirectPage = (context, title, message) => {
        try {
            let html_file = file.load({
                id: "SuiteScripts/SR Form/redirect Page Status.html"
            });
            log.debug('redirect',html_file)
            let content = html_file.getContents();
            content = content.replace("/**title**/", title);
            content = content.replace("/**message**/", message);

            context.response.write(content);

            context.response.setHeader({
                name: 'Content-Type',
                value: 'text/html'
            });
        } catch (err_updatedPage) {
            log.debug("err_updatedPage", err_updatedPage)
        }
    }

    function getAllResults(s) {
        var results = s.run();
        var searchResults = [];
        var searchid = 0;
        do {
            var resultslice = results.getRange({ start: searchid, end: searchid + 1000 });
            resultslice.forEach(function (slice) {
                    searchResults.push(slice);
                    searchid++;
                }
            );
        } while (resultslice.length >= 1000);
        return searchResults;
    }

    return {
        onRequest: onRequest
    }
});
