/**
 *@NApiVersion 2.1
 *@NScriptType Restlet
 */
 define(['N/record','N/search','N/file'], function(record,search,file) {

    const _get=(context)=>{
        try {
            const unitId = context.unitId;
            const language = (context.language).toUpperCase();

            if(!unitId || !language){
                return createErrorResponse(400,'Missing parameters');
            }
            const unitData = getcustomerUnitData(unitId);

            if(!unitData) return createErrorResponse(404,'unit not found');

            return createSuccessResponse(200, unitData)
        } catch (error_get) {
            log.debug('error_get',error_get);
            return createErrorResponse(500,'Internal server error');
        }
    }

    const getcustomerUnitData=(unitId)=>{
        try {

            let customerUnitSearch = search.create({
                type: 'customrecord_az_cms_customerunit',
                filters:[
                    //['isinactive','is',false],'and',
                    ['internalid','is',unitId]               
                 ],
                columns:['name','custrecord_az_cms_cu_building','custrecord_az_cms_cu_unit','custrecord_az_cms_cu_type']
            }).run().getRange(0,100);
                      log.debug('customerUnitSearch',customerUnitSearch)

            if(customerUnitSearch.length===0){
               return null;
            }else{
                customerUnitSearch =customerUnitSearch[0]

            const customerType = customerUnitSearch.getValue('custrecord_az_cms_cu_type');
            const buildingId = customerUnitSearch.getValue('custrecord_az_cms_cu_building');
            const masterUnitId = customerUnitSearch.getValue('custrecord_az_cms_cu_unit');  
            const masterUnitResult = search.create({
                type: 'customrecord_az_cms_unit',
                filters:[
                    ['isinactive','is',false],'and',
                    ['internalid','is',masterUnitId]               
                 ],
                columns:['custrecord_az_cms_unit_type',]
            }).run().getRange(0,100)[0];

            const unitType = masterUnitResult.getValue('custrecord_az_cms_unit_type')

            const BuilidingResult = search.create({
                type: 'customrecord_az_cms_building',
                filters:[
                    ['isinactive','is',false],'and',
                    ['internalid','is',buildingId]               
                 ],
                columns:['custrecord_az_cms_building_movoutinfrom','custrecord_az_cms_moveoutguide','custrecord_az_cms_building_movoutinto','custrecord_az_cms_building_maxmoveout',
                    'custrecord_az_cms_building_gas_regist','custrecord__az_dcm_chiller_registration'
                ]
            }).run().getRange(0,100)[0];

            const moveOutFrom = BuilidingResult.getValue('custrecord_az_cms_building_movoutinfrom');
            const moveOutTo = BuilidingResult.getValue('custrecord_az_cms_building_movoutinto');
            const moveOutGuidLines = BuilidingResult.getValue('custrecord_az_cms_moveoutguide');
            const gas = BuilidingResult.getValue('custrecord_az_cms_building_gas_regist');
            const Chiller = BuilidingResult.getValue('custrecord__az_dcm_chiller_registration');
            let moveOutIn = parseInt(BuilidingResult.getValue('custrecord_az_cms_building_maxmoveout'));
            moveOutIn = calculateFutureDate(moveOutIn);

            // let currentDate = new Date();

            // let nextDate = new Date();
            // nextDate.setDate(currentDate.getDate() + parseInt(moveOutIn));
            // log.debug('moveOutIn',moveOutIn);
            // log.debug('nextDate',nextDate);

            // moveOutIn = nextDate.toISOString().split('T')[0]; // Example: "YYYY-MM-DD"
            // log.debug('moveOutIn2',moveOutIn);

            const attachments = getRequiredDocument(customerType,unitType,gas,Chiller);
            log.debug('attachments,',attachments);
            const moveOutGuidLinesFile = getMoveOutGuideLines(moveOutGuidLines)
           
            return {
                moveOutFrom:moveOutFrom,
                moveOutTo:moveOutTo,
                moveOutIn:moveOutIn,
                moveOutGuidLinesFile:moveOutGuidLinesFile,
                attachments:attachments,

            };
        }
        } catch (errorgetcustomerUnitData) {
            log.debug('errorgetcustomerUnitData',errorgetcustomerUnitData);

        }
    }
    const calculateFutureDate = (daysToAdd) => {
        try {
            const date = new Date();
            date.setDate(date.getDate() + daysToAdd);
            const day = String(date.getDate()).padStart(2, '0'); // Ensure 2 digits
            const month = String(date.getMonth() + 1).padStart(2, '0'); // Months are 0-indexed
            const year = date.getFullYear();
    
            return `${day}/${month}/${year}`; // Format as dd-mm-yyyy
           // return date.toISOString().split('T')[0];

        } catch (error) {
            log.error('Error in calculateFutureDate', error);
            throw error;
        }
    };

    const getRequiredDocument=(customerType, unitType,
        hasGas,
        hasChiller
    )=>{
        try {
            log.debug('unitType',unitType)
            log.debug('customerType',customerType)

            const list =[];
            const searchResult = search.create({
                type:'customrecord_az_cms_requireddocssetup',
                filters:[
                    ['custrecord_az_cms_rds_unittype', 'anyof', unitType],
                    'AND',
                    ['custrecord_az_cms_rds_customertype', 'anyof', customerType],
                    'AND',
                    ['custrecord_az_cms_rds_requesttype', 'anyof', 718],
                    'AND',
                    ['isinactive', 'is', false],
                ],
                columns: ['name','custrecord_az_cms_rds_mandatory'],

            }).run().getRange(0,100);

            log.debug('searchResult',searchResult)

            for (let i = 0; i < searchResult.length; i++) {
                
                    const docId = parseInt(searchResult[i].id, 10); // Ensure id is treated as a number
                    if (!hasChiller && docId === 10)  continue; // Exclude if !hasChiller and docId is 36
                    if (!hasGas && docId === 51)  continue;    // Exclude if !hasGas and docId is 46
                const name = searchResult[i].getValue('name');
                const id = searchResult[i].id;
                const isMandatory = searchResult[i].getValue('custrecord_az_cms_rds_mandatory');
                const fileObj = {
                    "attachmentType":id,
                    "title":name,
                    "isMandatory":isMandatory
                }
                list.push(fileObj);
            }
            list.sort(sortAttachments);
            return list.slice(0,5);
            
        } catch (error) {
            log.debug('error',error)
        }
     
    }
    const sortAttachments = (a, b) => {
        const priorityList = ['Emirates ID', 'Title Deed', 'Ejari / Tenancy Contract'];
    
        // Check priority for `title` in the predefined priority list
        const priorityA = priorityList.indexOf(a.title);
        const priorityB = priorityList.indexOf(b.title);
    
        if (priorityA !== -1 || priorityB !== -1) {
            if (priorityA === -1) return 1; // If `a` is not in the priority list, move it lower
            if (priorityB === -1) return -1; // If `b` is not in the priority list, move it lower
            return priorityA - priorityB; // Sort by index in the priority list
        }
    
        // If neither are in the priority list, sort by `isMandatory` (true first)
        if (a.isMandatory !== b.isMandatory) {
            return a.isMandatory ? -1 : 1;
        }
    
        return 0; // Keep order if all criteria are the same
    };
    
  const getMoveOutGuideLines=(guidelinesField)=>{
        try {
            
            log.debug('guidelinesField',guidelinesField);

            const idMatch = guidelinesField.match(/id=(\d+)/);
                    log.debug('idMatch',idMatch);

            // Return the file ID if found, otherwise return null
             
            const fileId = idMatch ? idMatch[1] : null;

            if(!idMatch){
                return {};
            }
            // Load the file using the file ID
            const fileObj = file.load({
                id: fileId
            });

            // Get the file contents as base64 for binary files like PDFs
            const fileContents = fileObj.getContents();

            // Return the file contents in the response, base64-encoded (for binary files like PDF)
            return {
                fileName: fileObj.name,
                fileType: 'application/'+ (fileObj.fileType).toLowerCase(), // e.g., PDF
                base64Content: fileContents // Base64 encoded file content
            };
        } catch (errorgetMoveInGuideLines) {
         log.debug('errorgetMoveInGuideLines',errorgetMoveInGuideLines)   
        }
    }
    const createSuccessResponse = (statusCode, data) => {
        return JSON.stringify({
            status: statusCode,
            success: true,
            data
        });
    };

    const createErrorResponse = (statusCode, errorMessage) => {
        return JSON.stringify({
            status: statusCode,
            success: false,
            error: errorMessage
        });
    };
    
   
    return {
        get: _get,
       
    }
});
