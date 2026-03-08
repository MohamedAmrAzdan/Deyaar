/**
 * @NApiVersion 2.1
 * @NScriptType UserEventScript
 */
define(['N/log','N/record', 'N/query', 'N/http', 'N/https', 'N/search'], function(log, records, query, http, https,search) {

    function afterSubmit(context) {
        const newRecord = context.newRecord;
        const type = context.type;
        const recordType = newRecord.type;

        log.debug('User Event Triggered', `Record Type: ${recordType}, Event Type: ${type}`);

        if (recordType === 'employee') {
            const netsuiteId = newRecord.id;
            const name = newRecord.getValue({ fieldId: 'firstname' });
            const email = newRecord.getValue({ fieldId: 'email' });
            const phone = newRecord.getValue({ fieldId: 'phone' });
            if (type === context.UserEventType.CREATE) {
                log.debug('Employee', 'Handling create for employee');
                const getConfig = getAPIConfig(5);
                const apiKey = getConfig.api_key;
                const apiUrl = getConfig.api_url;
                const body = getEmployeeBody(netsuiteId, null, name, email, phone, false);
                const headers = buildHeaders(apiKey);
                const response = callCreateEmployee(apiUrl, body, headers);
                if(response.code === 0){
                    log.debug('Facilio Response.data', JSON.stringify(response.data.employee));
                    const facilioId = response.data.employee.id;
                    log.debug('Created', facilioId);
                    const currentRec = records.load({ type: 'employee', id: netsuiteId });
                    currentRec.setValue({ fieldId: 'custentity_az_cms_emp_facilio_id', value: facilioId });
                    currentRec.save({
                        ignoreMandatoryFields: true,
                    });
                }
                // add your logic here
            } else if (type === context.UserEventType.EDIT) {
                log.debug('Customer', 'Handling edit for Employee');
                const facilioId = newRecord.getValue({ fieldId: 'custentity_az_cms_emp_facilio_id' });
                const getConfig = getAPIConfig(6);
                const apiKey = getConfig.api_key;
                const apiUrl = getConfig.api_url ;
                const body = getEmployeeBody(netsuiteId, facilioId, name, email, phone, true);
                log.debug('url', apiUrl);
                const headers = buildHeaders(apiKey);
                const response = callUpdateEmployee(apiUrl, body, headers);
                if(response.code === 0){
                    const facilioId = response.data.employee.id;
                    log.debug('Updated', facilioId);
                }
                // add your logic here
            }
        }
        else if (recordType === 'subsidiary') {
            const netsuiteId = newRecord.id;
            const name = newRecord.getValue({ fieldId: 'name' });
            const description =''; // or any description field
            const latitude = 0;
            const longitude = 0;
            const threshold = null ;
            const siteType = null; // default 1
            const propertyGroup = null
            const area = 0;

            if (type === context.UserEventType.CREATE) {
                const getConfig = getAPIConfig(7);
                const apiKey = getConfig.api_key;
                const apiUrl = getConfig.api_url;
                const body = getSiteBody(netsuiteId, null, name, description, latitude, longitude, threshold, siteType, propertyGroup, area, false);
                const headers = buildHeaders(apiKey);
                const response = callCreateSite(apiUrl, body, headers);
                if (response.code === 0) {
                    const facilioId = response.data.site.id;
                    const currentRec = records.load({ type: 'subsidiary', id: netsuiteId });
                    currentRec.setValue({ fieldId: 'custrecord1756', value: facilioId });
                    currentRec.save({ ignoreMandatoryFields: true });
                }
            } else if (type === context.UserEventType.EDIT) {
                const facilioId = newRecord.getValue({ fieldId: 'custrecord1756' });
                const getConfig = getAPIConfig(8);
                const apiKey = getConfig.api_key;
                const apiUrl = getConfig.api_url;
                const body = getSiteBody(netsuiteId, facilioId, name, description, latitude, longitude, threshold, siteType, propertyGroup, area, true);
                const headers = buildHeaders(apiKey);
                const response = callUpdateSite(apiUrl, body, headers);
                if (response.code === 0) {
                    log.debug('Site Updated', response.data.site.id);
                }
            }
        }
        else if (recordType === 'customrecord_az_cms_building') {
            const netsuiteId = newRecord.id;
            const name = newRecord.getValue({ fieldId: 'name' });
            const description = '';
            const area = 0;
            const maxOccupancy =0;
            const subsidiaryId = parseInt(newRecord.getValue({ fieldId: 'custrecord_az_cms_building_community' }));
            const makaniNumber = newRecord.getValue({ fieldId: 'custrecord_az_cms_building_makaninumb' });
            const siteFacilioId = getFacilioSiteId(subsidiaryId);
            if (!siteFacilioId) {
                log.debug('Missing Facilio Site ID', 'Building must be linked to a Facilio site');
                return;
            }

            if (type === context.UserEventType.CREATE) {
                const getConfig = getAPIConfig(9);
                const apiKey = getConfig.api_key;
                const apiUrl = getConfig.api_url;
                const body = getBuildingBody(netsuiteId, null, name, description, siteFacilioId, area, maxOccupancy, makaniNumber, false);
                const headers = buildHeaders(apiKey);
                const response = callCreateBuilding(apiUrl, body, headers);
                if (response.code === 0) {
                    const facilioId = response.data.building.id;
                    const currentRec = records.load({ type: 'customrecord_az_cms_building', id: netsuiteId });
                    currentRec.setValue({ fieldId: 'custrecord_az_cms_faciliositeid', value: facilioId });
                    currentRec.save({ ignoreMandatoryFields: true });
                }
            } else if (type === context.UserEventType.EDIT) {
                const facilioId = newRecord.getValue({ fieldId: 'custrecord_az_cms_faciliositeid' });
                const getConfig = getAPIConfig(10);
                const apiKey = getConfig.api_key;
                const apiUrl = getConfig.api_url;
                const body = getBuildingBody(netsuiteId, facilioId, name, description, siteFacilioId, area, maxOccupancy, makaniNumber, true);
                log.debug(' body ', body);
                log.debug('apiUrl ', apiUrl);
                const headers = buildHeaders(apiKey);
                const response = callUpdateBuilding(apiUrl, body, headers);
                if (response.code === 0) {
                    log.debug('Building Updated', response.data.building.id);
                }
            }
        }
        else if (recordType === 'vendor') {
            const netsuiteId = newRecord.id;
            const name = newRecord.getValue({ fieldId: 'companyname' }) || newRecord.getValue({ fieldId: 'entityid' });
            const email = newRecord.getValue({ fieldId: 'email' });
            const phone = newRecord.getValue({ fieldId: 'phone' });
            const category = newRecord.getValue({ fieldId: 'category' });
            const url = newRecord.getValue({ fieldId: 'url' });

            const address = {
                street: newRecord.getValue({ fieldId: 'shipaddressee' }),
                city: '',
                state: newRecord.getValue({ fieldId: 'shipaddr1' }),
                zip: '',
                lat:0,
                lng: 0,
                country: newRecord.getValue({ fieldId: 'shipcountry' })
            }
            
            if (type === context.UserEventType.CREATE) {
                log.debug('Vendor', 'Handling create for vendor');
                const getConfig = getAPIConfig(11); // Using config ID 11 for vendor create
                const apiKey = getConfig.api_key;
                const apiUrl = getConfig.api_url;
                const body = getVendorBody(netsuiteId, null, name, email, phone, category, address, url, false);
                const headers = buildHeaders(apiKey);
                const response = callCreateVendor(apiUrl, body, headers);
                if(response.code === 0){
                    log.debug('Facilio Vendor Response.data', JSON.stringify(response.data.vendors));
                    const facilioId = response.data.vendors.id;
                    log.debug('Vendor Created', facilioId);
                    const currentRec = records.load({ type: 'vendor', id: netsuiteId });
                    currentRec.setValue({ fieldId: 'custentity_az_cms_ven_facilio_id', value: facilioId });
                    currentRec.save({
                        ignoreMandatoryFields: true,
                    });
                }
            } else if (type === context.UserEventType.EDIT) {
                log.debug('Vendor', 'Handling edit for Vendor');
                const facilioId = newRecord.getValue({ fieldId: 'custentity_az_cms_ven_facilio_id' });
                const getConfig = getAPIConfig(12); // Using config ID 12 for vendor update
                const apiKey = getConfig.api_key;
                const apiUrl = getConfig.api_url;
                const body = getVendorBody(netsuiteId, facilioId, name, email, phone, category, address, url,true);
                log.debug('Vendor update url', apiUrl);
                const headers = buildHeaders(apiKey);
                const response = callUpdateVendor(apiUrl, body, headers);
                if(response.code === 0){
                    const facilioId = response.data.vendor.id;
                    log.debug('Vendor Updated', facilioId);
                }
            }
        }
        else if (recordType === 'serviceitem') {
            const netsuiteId = newRecord.id;
            const name = newRecord.getValue({ fieldId: 'itemid' }) || newRecord.getValue({ fieldId: 'displayname' });
            const description = newRecord.getValue({ fieldId: 'description' }) || '';
            const buyingPrice = newRecord.getSublistValue({
                sublistId: 'price1', // This refers to base price level (price level 1)
                fieldId: 'price_1_',
                line: 0 // usually only one line for base price
            });

            // ✅ Get Currency
            // const currencyCode = newRecord.getValue({ fieldId: 'currency' });
            const currencyCode = buyingPrice ? 'AED' : ''; // Default currency, can be made dynamic if needed
            const exchangeRate = 1; // Default exchange rate, can be made dynamic if needed
            
            if (type === context.UserEventType.CREATE) {
                log.debug('Service Item', 'Handling create for service item');
                const getConfig = getAPIConfig(13); // Using config ID 13 for service create
                const apiKey = getConfig.api_key;
                const apiUrl = getConfig.api_url;
                const body = getServiceBody(netsuiteId, null, name, description, buyingPrice, currencyCode, exchangeRate, false);
                const headers = buildHeaders(apiKey);
                const response = callCreateService(apiUrl, body, headers);
                if(response.code === 0){
                    log.debug('Facilio Service Response.data', JSON.stringify(response.data.service));
                    const facilioId = response.data.service.id;
                    log.debug('Service Created', facilioId);
                    const currentRec = records.load({ type: 'serviceitem', id: netsuiteId });
                    currentRec.setValue({ fieldId: 'custitem_az_cms_service_facilio_id', value: facilioId });
                    currentRec.save({
                        ignoreMandatoryFields: true,
                    });
                }
            } else if (type === context.UserEventType.EDIT) {
                log.debug('Service Item', 'Handling edit for Service Item');
                const facilioId = newRecord.getValue({ fieldId: 'custitem_az_cms_service_facilio_id' });
                const getConfig = getAPIConfig(14); // Using config ID 14 for service update
                const apiKey = getConfig.api_key;
                const apiUrl = getConfig.api_url;
                const body = getServiceBody(netsuiteId, facilioId, name, description, buyingPrice, currencyCode, exchangeRate, true);
                log.debug('Service update url', apiUrl);
                const headers = buildHeaders(apiKey);
                const response = callUpdateService(apiUrl, body, headers);
                if(response.code === 0){
                    const facilioId = response.data.service.id;
                    log.debug('Service Updated', facilioId);
                }
            }
        }
        else if (recordType === 'customrecord_az_cms_unit') {
            const netsuiteId = newRecord.id;
            log.debug('Unit netsuiteId', netsuiteId);
            const newRecordLoad = records.load({ type: 'customrecord_az_cms_unit', id: netsuiteId });
            const name = newRecordLoad.getValue({ fieldId: 'name' });
            const description = newRecordLoad.getValue({ fieldId: 'custrecord_az_cms_unit_remarks' }) || '';
            const area = parseFloat(newRecordLoad.getValue({ fieldId: 'custrecord_az_cms_unit_suitearea' }) || 0);
            const maxOccupancy = parseInt(newRecordLoad.getValue({ fieldId: 'custrecord_unit_max_occupancy' }) || 0);
            const subsidiaryId = parseInt(newRecordLoad.getValue({ fieldId: 'custrecord_az_cms_unit_subsidiary' }));
            const siteId = getFacilioSiteId(subsidiaryId);

            const buildingNetsuiteId = parseInt(newRecordLoad.getValue({ fieldId: 'custrecord_az_cms_unit_building' }));
            const buildingId = getFacilioBuildingId(buildingNetsuiteId);
            const floorId = null;//parseInt(newRecordLoad.getValue({ fieldId: 'custrecord_az_cms_unit_floor' }));
            const mollakProperty = newRecordLoad.getValue({ fieldId: 'custrecord_az_cms_unit_mlk_propertyid' }) || '';
            const netsuitePropertyCode = newRecordLoad.getValue({ fieldId: 'custrecord_az_cms_unit_code' }) || '';
            const unitType = newRecordLoad.getText({ fieldId: 'custrecord_az_cms_unit_type' }) || '';
            const unitClassification = newRecordLoad.getText({ fieldId: 'custrecord_az_cms_unit_category' }) || '';

            if (type === context.UserEventType.CREATE) {
                const getConfig = getAPIConfig(16); // Set correct config ID for unit create
                const apiKey = getConfig.api_key;
                const apiUrl = getConfig.api_url;
                const body = getUnitBody(netsuiteId, null, name, description, area, maxOccupancy, siteId, buildingId, floorId, mollakProperty, netsuitePropertyCode, unitType, unitClassification, false);
                const headers = buildHeaders(apiKey);
                const response = callCreateUnit(apiUrl, body, headers);
                if (response && response.code === 0) {
                    const facilioId = response.data.tenantunit.id;
                    newRecordLoad.setValue({ fieldId: 'custrecord_az_cms_faciliounitrefernce', value: facilioId });
                    newRecordLoad.save({ ignoreMandatoryFields: true });
                }
            } else if (type === context.UserEventType.EDIT) {
                const facilioId = newRecord.getValue({ fieldId: 'custrecord_az_cms_faciliounitrefernce' });
                const getConfig = getAPIConfig(17); // Set correct config ID for unit update
                const apiKey = getConfig.api_key;
                const apiUrl = getConfig.api_url;
                const body = getUnitBody(netsuiteId, facilioId, name, description, area, maxOccupancy, siteId, buildingId, floorId, mollakProperty, netsuitePropertyCode, unitType, unitClassification, true);
                const headers = buildHeaders(apiKey);
                const response = callUpdateUnit(apiUrl, body, headers);
                if (response && response.code === 0) {
                    log.debug('Unit Updated', response.data.tenantunit.id);
                }
            }
        }
    }

    //employee
    const getEmployeeBody=(netsuiteId, facilioId, name, email, phone, isUpdate = false)=>{
        try {
            const data = {
                name,
                email,
                phone,
                netsuiteid: String(netsuiteId)
            };

            if (isUpdate) {
                data.id = String(facilioId);
            }

            return {
                ...(isUpdate && { id: String(facilioId) }),
                data,
                moduleName: 'employee'
            };

        }catch (e) {
            log.debug('error in getEmployeeBody', e)
        }
    }
    const callCreateEmployee=(url, body, headers)=>{
        try {
            const response = https.post({
                url,
                headers,
                body: JSON.stringify(body)
            });
            log.debug('Facilio Create Response', response.body);
            return JSON.parse(response.body);
        }catch (e) {
            log.debug('error in callCreateEmployee', e)
        }
    }
    const callUpdateEmployee=(url, body, headers)=>{
        try {
            const response = https.post({
                url ,
                headers,
                body: JSON.stringify(body)
            });
            log.debug('Facilio Update Response',JSON.parse( response.body));
            return JSON.parse(response.body);
        }catch (e) {
            log.debug('error in callUpdateEmployee', e)
        }
    }

    //Site
    const getSiteBody = (netsuiteId, facilioId, name, description, lat, lng, threshold, siteType, propertyGroupId, area, isUpdate = false) => {
        try {
            const data = {
                name: name,
                netsuite_id_site: String(netsuiteId),
                description: description,
                threshold_value_site: threshold,
                siteType: siteType,
                property_group_id_site: propertyGroupId,
                area: area
            };

            if (lat && lng) {
                data.location = { lat, lng };
            }

            if (isUpdate) {
                data.id = facilioId;
            }

            return {
                ...(isUpdate && { id: facilioId }),
                data,
                moduleName: "site"
            };
        } catch (e) {
            log.debug('error in getSiteBody', e);
        }
    };
    const callCreateSite = (url, body, headers) => {
        try {
            const response = https.post({
                url,
                headers,
                body: JSON.stringify(body)
            });
            log.debug('Facilio Site Create Response', response.body);
            return JSON.parse(response.body);
        } catch (e) {
            log.debug('error in callCreateSite', e);
        }
    };
    const callUpdateSite = (url, body, headers) => {
        try {
            const response = https.post({
                url,
                headers,
                body: JSON.stringify(body)
            });
            log.debug('Facilio Site Update Response', response.body);
            return JSON.parse(response.body);
        } catch (e) {
            log.debug('error in callUpdateSite', e);
        }
    };

    //building
    const getBuildingBody = (netsuiteId, facilioId, name, description, siteId, area, maxOccupancy, makaniNumber, isUpdate = false) => {
        try {
            const data = {
                name: name,
                description: description,
                site: {
                    id: siteId
                },
                area: area,
                maxOccupancy: maxOccupancy,
                netsuite_id_building: String(netsuiteId),
                makani_number_building: makaniNumber
            };

            if (isUpdate) {
                data.id = facilioId;
            }
            return {
                ...(isUpdate && { id: facilioId }),
                data,
                moduleName: "building"
            };
        } catch (e) {
            log.debug('error in getBuildingBody', e);
        }
    };
    const callCreateBuilding = (url, body, headers) => {
        try {
            const response = https.post({
                url,
                headers,
                body: JSON.stringify(body)
            });
            log.debug('Facilio Building Create Response', response.body);
            return JSON.parse(response.body);
        } catch (e) {
            log.debug('error in callCreateBuilding', e);
        }
    };
    const callUpdateBuilding = (url, body, headers) => {
        try {
            const response = https.post({
                url,
                headers,
                body: JSON.stringify(body)
            });
            log.debug('Facilio Building Update Response', response.body);
            return JSON.parse(response.body);
        } catch (e) {
            log.debug('error in callUpdateBuilding', e);
        }
    };

    //vendor
    const getVendorBody = (netsuiteId, facilioId, name, email, phone, category, address, url, isUpdate = false) => {
        try {
            const data = {
                name: name,
                description: "This is created via api",
                website: url,
                primaryContactName: name,
                primaryContactEmail: email,
                primaryContactPhone: phone,
                netsuitevendorid: String(netsuiteId),
                address: address
            };

            if (isUpdate) {
                data.id = String(facilioId);
            }
            const body = {
                ...(isUpdate && { id: String(facilioId) }),
                data,
                moduleName: "vendors"
            };
            log.debug('Facilio Vendor Body', body);

            return body;
        } catch (e) {
            log.debug('error in getVendorBody', e);
        }
    };
    const callCreateVendor = (url, body, headers) => {
        try {
            const response = https.post({
                url,
                headers,
                body: JSON.stringify(body)
            });
            log.debug('Facilio Vendor Create Response', response.body);
            return JSON.parse(response.body);
        } catch (e) {
            log.debug('error in callCreateVendor', e);
        }
    };
    const callUpdateVendor = (url, body, headers) => {
        try {
            const response = https.post({
                url,
                headers,
                body: JSON.stringify(body)
            });
            log.debug('Facilio Vendor Update Response', response.body);
            return JSON.parse(response.body);
        } catch (e) {
            log.debug('error in callUpdateVendor', e);
        }
    };

    //service
    const getServiceBody = (netsuiteId, facilioId, name, description, buyingPrice, currencyCode, exchangeRate, isUpdate = false) => {
        try {
            const data = {
                name: name,
                description: description,
                netsuite_service_id_service: String(netsuiteId),
                buyingPrice: buyingPrice,
                currencyCode: currencyCode,
                exchangeRate: exchangeRate
            };

            if (isUpdate) {
                data.id = String(facilioId);
            }
            const body =  {
                ...(isUpdate && { id: String(facilioId) }),
                data,
                moduleName: 'service'
            };
                log.debug('Facilio Service Body', body);

            return body;
        } catch (e) {
            log.debug('error in getServiceBody', e);
        }
    };
    const callCreateService = (url, body, headers) => {
        try {
            const response = https.post({
                url,
                headers,
                body: JSON.stringify(body)
            });
            log.debug('Facilio Service Create Response', response.body);
            return JSON.parse(response.body);
        } catch (e) {
            log.debug('error in callCreateService', e);
        }
    };
    const callUpdateService = (url, body, headers) => {
        try {
            const response = https.post({
                url,
                headers,
                body: JSON.stringify(body)
            });
            log.debug('Facilio Service Update Response', response.body);
            return JSON.parse(response.body);
        } catch (e) {
            log.debug('error in callUpdateService', e);
        }
    };

    // Unit body builder
    const getUnitBody = (netsuiteId, facilioId, name, description, area, maxOccupancy, siteId, buildingId, floorId, mollakProperty, netsuitePropertyCode, unitType, unitClassification, isUpdate = false) => {
        try {
            const data = {
                name: name,
                description: description,
                area: area,
                maxOccupancy: maxOccupancy,
                site: { id: siteId },
                building: { id: buildingId },
                floor: { id: floorId },
                mollak_property_tenantunit: mollakProperty,
                netsuite_id_tenantunit: netsuiteId,
                unit_type_tenantunit: unitType,
                unit_classification_tenantunit: unitClassification
            };
            if (isUpdate) {
                data.id = facilioId;
            }
            const body = {
                ...(isUpdate && { id: facilioId }),
                data,
                moduleName: 'tenantunit'
            };
            log.debug('Facilio Unit Body', body);
            return body;
        } catch (e) {
            log.debug('error in getUnitBody', e);
        }
    };
    const callCreateUnit = (url, body, headers) => {
        try {
            const response = https.post({
                url,
                headers,
                body: JSON.stringify(body)
            });
            log.debug('Facilio Unit Create Response', response.body);
            return JSON.parse(response.body);
        } catch (e) {
            log.debug('error in callCreateUnit', e);
        }
    };
    const callUpdateUnit = (url, body, headers) => {
        try {
            const response = https.post({
                url,
                headers,
                body: JSON.stringify(body)
            });
            log.debug('Facilio Unit Update Response', response.body);
            return JSON.parse(response.body);
        } catch (e) {
            log.debug('error in callUpdateUnit', e);
        }
    };

    const getFacilioBuildingId = (id) => {
        try{
            const result = search.lookupFields({
                type: 'customrecord_az_cms_building',
                id: id,
                columns: ['custrecord_az_cms_faciliositeid']
            });

            log.debug('facilo building id', result);

            // Return the first available account (based on item type)
            return parseInt(result.custrecord_az_cms_faciliositeid)
        }catch(e){
            log.debug('getFacilioSiteId error', e);

        }

    };

    const getFacilioSiteId = (id) => {
        try{
            const result = search.lookupFields({
                type: 'subsidiary',
                id: id,
                columns: ['custrecord1756']
            });

            log.debug('found item account', result);

            // Return the first available account (based on item type)
            return parseInt(result.custrecord1756);
        }catch(e){
            log.debug('getFacilioSiteId error', e);

        }

    };
    const getAPIConfig=(id)=>{
        try {
            const resultSet = query.runSuiteQL({
                query: ` 
                    SELECT custrecord_az_dcm_facilio_config_key AS API_KEY, custrecord_az_dmc_facilio_config_url AS API_URL
                    FROM customrecord_az_dcm_facilio_configration
                    WHERE id = ${id}`
            });
            const results = resultSet.asMappedResults();
            log.debug('Facilio Config', results[0]);
            return results[0];
        }catch (e) {
            log.debug('error in getAPIConfig', e)
        }
    }
    function buildHeaders(apiKey) {
        return {
            'Content-Type': 'application/json',
            'x-api-key': apiKey,
            'x-version': 'revive',
            //'x-org-group': 'v2'
        };
    }

    return {
        afterSubmit: afterSubmit
        // you can also use afterSubmit or beforeLoad if needed
    };
});
