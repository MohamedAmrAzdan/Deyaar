/**
 *@NApiVersion 2.1
 *@NScriptType Restlet
 */
 define(['N/search', 'N/record', 'N/log'], function(search, record, log) {

    const _post=(context)=>{
        try {
            let response={}
            const customerId = context.customerId;
            const language = context.language;
            const customerUnitId = context.customerUnitId;
            const requestType = context.requestType;
            const reason = context.reason;
            const numberOfCards = context.numberOfCards;
            const remark = context.remark;
            const vehicledetails = context.vehicledetails;

            log.debug('context',context);
            if(!customerId||!language||!customerUnitId||!requestType||!reason||!numberOfCards){
                response = {
                    status: 400,
                    success:false,
                    message: 'Missing required parameters'
                };
                return JSON.stringify(response);
            }
            const isExist =ValidateOneRequest(customerId,customerUnitId,requestType);
            if(isExist) {
                response = {
                    status: 400,
                    success:false,
                    message: `This Request: is already Submitted in our records. Please reach out to the community team for assistance with the Access Card Request`
                };
                return JSON.stringify(response);
            }
            if(requestType===1&&vehicledetails.length === 0){
                response = {
                    status: 400,
                    success:false,
                    message: 'Missing vehicle details'
                };
                return JSON.stringify(response);
            }
            const accessCardId = createAccesCarsRequest(customerId, customerUnitId,requestType,reason,remark,numberOfCards);
            if(requestType==1){
                for (let i = 0; i < vehicledetails.length; i++) {
                    const vehicledetailsId = createVehicleDetails(accessCardId,vehicledetails[i]);
                }
            }
            
            if(accessCardId){
                response = {
                    status:200,
                    id:accessCardId,
                    success:true,
                    message:"success"
                }
                return JSON.stringify(response);

            }else{
                response = {
                    status:400,
                    success:false,
                    message:"Faild to create access card "
                }
                return JSON.stringify(response);
            }
            
        } catch (error_put) {
            log.debug('error_put',error_put)
            response = {
                status: 500,
                success:false,
                message: 'Internal Server error '
            };
        }
        return JSON.stringify(response);
        
    };
    const _put= (context) => {
        let response = {};
        try {
            const accesCardId = context.accesCardId;
            const language = context.language;


            if (!accesCardId) {
                response = {
                    status: 400,
                    success:false,
                    message: 'Missing required parameters'
                };
                return JSON.stringify(response);
            }

            // Retrieve unit data (moveInFrom, moveInTo, cantMoveInBefor)
            const accessCardId = CancelAccessCardRequest(accesCardId);
            log.debug(accessCardId,accessCardId)
            if (!accessCardId) {
                response = {
                    status: 404,
                    success:false,
                    message: 'acces card request not found'
                };
                return JSON.stringify(response);
            }else{
                response = {
                    status: 200,
                    success:true,
                    message: 'success'
                };
                return JSON.stringify(response);
            }


        } catch (error_post) {
            log.error('Error in _post', error_post);
            response = {
                status: 500,
                success:false,
                message: 'Internal Server error '
            };
        }
        return JSON.stringify(response);
    };
    const createAccesCarsRequest = (customerId, unitId,RequestType,reason,remark,numberOfCards) => {
        try {
           
            
            const accessCardRecord = record.create({
                type: 'customrecord_az_cms_accesscardrequest',
                isDynamic: true
            });

         

            // Set field values
            accessCardRecord.setValue('custrecord_az_cms_acr_customer', customerId);
            accessCardRecord.setValue('custrecord_az_cms_acr_customerunit', unitId);
            accessCardRecord.setValue('custrecord_az_cms_acr_type', RequestType);
            accessCardRecord.setValue('custrecord_az_cms_ac_type', reason);
            accessCardRecord.setValue('custrecord_az_cms_acr_numberofcards', numberOfCards);

            if(remark){
                accessCardRecord.setValue('custrecord_az_cms_acr_remarks', remark);
            }

            // Save the record
            const accessCardId = accessCardRecord.save({
                enableSourcing: true,
                ignoreMandatoryFields: false
            });

            return accessCardId;
        } catch (errorcreateAccesCarsRequest) {
            log.error('Error creating MoveIn request', errorcreateAccesCarsRequest);
            throw new Error('Failed to create MoveIn request: ' + errorcreateAccesCarsRequest.message);
        }
    };
    const createVehicleDetails = (accesCardId,vehicledetails) => {
        try {
            // const customerUnitSearch = search.create({
            //     type: 'customrecord_az_cms_moveinrequest',
            //     filters: [['custrecord_az_cms_mir_customer', 'is', customerId],'AND',
            //     ['custrecord_az_cms_mir_customerunit','is',unitId],'AND',
            //     ['custrecord_az_cms_mir_status','is','Pending']
            // ],
            // }).run().getRange(0, 1);

            // if(customerUnitSearch.length>0){
            //     log.error('Move In request exits',customerUnitSearch[0].id );
            //     throw new Error('Move In request exits' + customerUnitSearch[0].id );
            // }
            
            const vehicledetailsRecord = record.create({
                type: 'customrecord_az_cms_ac_vehicledetails',
                isDynamic: true
            });

         

            // Set field values
            vehicledetailsRecord.setValue('custrecord_az_cms_vehicle_accrd', accesCardId);
            vehicledetailsRecord.setValue('custrecord_az_cms_vehicle_vhclregis', vehicledetails.registrationNumber);
            vehicledetailsRecord.setValue('custrecord_az_cms_vehicle_vhclbrnd', vehicledetails.brand);
            vehicledetailsRecord.setValue('custrecord_az_cms_vehicle_vhclclr', vehicledetails.color);
            
            // Save the record
            const vehicledetailsId = vehicledetailsRecord.save({
                enableSourcing: true,
                ignoreMandatoryFields: false
            });


            return vehicledetailsId;
        } catch (errorcreateAccesCarsRequest) {
            log.error('Error creating MoveIn request', errorcreateAccesCarsRequest);
            throw new Error('Failed to create MoveIn request: ' + errorcreateAccesCarsRequest.message);
        }
    };
    
    const ValidateOneRequest=(customerId,unitId,typeId)=>{

        try {
            const customerUnitSearch = search.create({
                type: 'customrecord_az_cms_accesscardrequest',
                filters: [['custrecord_az_cms_acr_customer', 'is', customerId],'AND',
                ['custrecord_az_cms_acr_customerunit','is',unitId],'AND',
                ['custrecord_az_cms_acr_status','is',1],'and',
                ['custrecord_az_cms_acr_type','is',typeId]
            ],
            }).run().getRange(0, 1);

            if(customerUnitSearch.length>0){
                return 400;
            }
            return false;
        } catch (error) {
            log.error('Error validate one request', { unitId, error });
        }
    }
    const CancelAccessCardRequest=(accesCardId)=> {
        try {
            const accessCardRecord = record.load({
                type: 'customrecord_az_cms_accesscardrequest',
                id: accesCardId
            });
            const status =accessCardRecord.getValue('custrecord_az_cms_acr_status')
            log.debug('status',status);

            if(status==4){
                return null            }
           
            accessCardRecord.setValue('custrecord_az_cms_acr_status',4)
           return accessCardRecord.save(
            {
                ignoreMandatoryFields:true
            }
           );
           
        } catch (errorcancelaccessCard) {
            log.debug('errorcancelaccessCard',errorcancelaccessCard);
        }
    }
    
    
    return {
        post: _post,
        put:_put
    };
});