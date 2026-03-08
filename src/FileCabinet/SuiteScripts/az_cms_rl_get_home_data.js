/**
 *@NApiVersion 2.1
 *@NScriptType Restlet
 */
define(['N/search','N/file'], function(search,file) {

    const _get=(context)=> {
        try {
            const customerId = context.customerId;
            const language = context.language;
            let response = {};
            if(customerId&&language){

                const invoiceData = getOutStandingBalance(customerId);
                const propertiesCount = getNumberOfUnits(customerId);
                const serviceRequestsCount = getServiceRequestData(customerId);
                const AppointmentCount = getAppointmentData(customerId);
                const AccessCards =getAccessCards(customerId);
                const facilityBoookings =getAllBookings(customerId);

                let advertisements = getAllAds(customerId);
            advertisements = advertisements.length > 0 ? advertisements.slice(0, 5):advertisements;
                response = {
                    status:200,
                    invoiceData:invoiceData,
                    contentManagement: '',
                    propertiesCount:propertiesCount,
                    serviceRequestsCount:serviceRequestsCount,
                    appointmentsCount:AppointmentCount,
                    accessCardsRequests:AccessCards,
                    facilityBoookings:facilityBoookings,
                    alert:getAllert(customerId),
                    advertisements
                }
               
            }else{
                response = {
                    errorCode: 1001,
                    errorMessage: 'Missing parameters',
                    status: 400
                };
            }
            return JSON.stringify(response);
        } catch (error_get) {
            log.debug('error_get',error_get)
            response ={
                errorCode: 4001,
                errorMessage: 'Internal server error',
                status: 500
            };
             return JSON.stringify(response);
        }
    }

    const getOutStandingBalance=(customerId)=>{
        try {
            
            let searchResult = search.create({
                type: 'invoice',
                filters:[
                    ['entity','is',customerId],'and',
                    ['status','is','CustInvc:A'],'and',
                    ['custbody_az_cms_activitytype','anyof',[1]],'and',
                    ['mainline','is',true]
                ],
                columns:['amountremaining']
            });

            let balance = 0;
            let invoicesCount=0; 
            searchResult = getAllData(searchResult);
            searchResult.forEach(function(result) {
                let amount = result.getValue('amountremaining')? result.getValue('amountremaining') : 0;
                balance = balance + parseFloat(amount);
                invoicesCount++;
                return true; // Continue iteration
            });

            balance = parseFloat(balance)
            return {
                invoicesCount: invoicesCount,
                balance: parseFloat(balance.toFixed(2) )
            }  
          
        } catch (errorGetOutStandingBalance) {
            log.debug('errorGetOutStandingBalance',errorGetOutStandingBalance)
        }

    }
    const getNumberOfUnits=(customerId)=>{
        try {

            let searchResult = search.create({
                type: 'customrecord_az_cms_customerunit',
                filters:[
                    ['custrecord_az_cms_cu_customer','is',customerId],'and',
                    ['custrecord_az_cms_cu_current','is',true],
                ],
                columns:['custrecord_az_cms_cu_customer']

            });

            searchResult = getAllData(searchResult);

            let unitCount = searchResult.length;

            return unitCount;
        } catch (errorGetNumberOfUnits) {
            log.debug('errorGetNumberOfUnits',errorGetNumberOfUnits)
        }
    }
    const getAllData = (rs) => {
        try {
            const results = rs.run();
            const searchResults = [];
            let searchid = 0;
            do {
                var resultslice = results.getRange({ start: searchid, end: searchid + 1000 });
                // resultslice.forEach(function (slice) {
                //     searchResults.push(slice);
                //     searchid ++;  // Move index forward
                // }
                // );
                if (resultslice) {
                    searchResults.push(...resultslice);
                    searchid += resultslice.length;  // Move index forward
                }
    
                log.debug('resultslice', resultslice)

            } while (resultslice.length >= 1000);
            return searchResults;
        } catch (errGetAllData) {
            log.debug('errGetAllData', errGetAllData)
        }
    }
    const getServiceRequestData=(customerId)=>{
        try {
            log.debug('customerId', typeof(customerId))

            customerId = parseInt(customerId)
            
            var supportCaseSearch = search.create({
                type: 'supportcase',
                filters:[['company.internalid','is',customerId],'and',
            ['status', 'anyof', [1,2,4,3]]],
                columns: [
                    search.createColumn({ name: 'internalid' }),
                ]
            }).run().getRange(0,999);
    
            log.debug('supportCaseSearch', supportCaseSearch);
    

            let numberOfSR = supportCaseSearch.length;

            log.debug('servicereqest', supportCaseSearch)
            return numberOfSR;

        } catch (errorGetServiceRequestData) {
            log.debug('errorGetServiceRequestData',errorGetServiceRequestData)
        }
    }
    const getAppointmentData=(customerId)=>{
        try {
            const searchResult = search.create({
                type: 'customrecord_az_cms_apptment',
                filters:[
                   
                    ['custrecord_az_cms_apt_customer','is',customerId]
                ],
                columns:['id','custrecord_az_cms_apt_customerunit','custrecord_az_cms_apt_unit','custrecord_az_cms_apt_building']
            }).run().getRange(0,999);

            let numberOfAppointments = searchResult.length;
            return numberOfAppointments;
            
        } catch (errorgetAppointmentData) {
            log.debug('errorgetAppointmentData',errorgetAppointmentData)
        }
    }
     const getAccessCards=(customerId)=>{
        try {
            const searchResult = search.create({
                type: 'customrecord_az_cms_accesscardrequest',
                filters:[
                    ['isinactive','is',false],'and',
                    ['custrecord_az_cms_acr_customer','is',customerId],'and',
                    ['custrecord_az_cms_acr_status','anyof',[1]]
                ],
                columns:['id']
            }).run().getRange(0,100);

            const numberofAccesCards = searchResult.length;
            return numberofAccesCards;
        } catch (errorGetAccessCards) {
            log.debug('errorGetAccessCards',errorGetAccessCards)
        }
    }
    const getAllAds= (customerId) => {
        try {
            const customerInfo = getCustomerBuildings(customerId);
            if(!customerInfo) return {};

            const buildings = customerInfo.map(obj => obj.building);
            const types = customerInfo.map(obj => obj.type);

             const filters = [
                    ['custrecord_az_cms_cm_approved', 'is', true],'and',//approved
                    ['custrecord_az_cms_cm_status','is',1],'and',//active
                    ['custrecord_az_cms_cm_content_type','is',2],'and',//type
                    [
                        ['custrecord_az_cms_cm_all_builldings','is',true],'or',
                        ['custrecord_az_cms_cm_building','anyof', buildings]
                      ],'and',
                    [['custrecord_az_cms_cm_owner_tenant','is',true],'or',
                    ['custrecord_az_cms_cm_unit_type','anyof', types]]
            ];
            
            const searchResult = search.create({
                type: 'customrecord_az_cms_content_management',
                filters: filters,
                columns: [
                    'internalid',
                    search.createColumn({
                        name: 'custrecord_az_cms_cm_ad_seq',
                        sort: search.Sort.ASC
                    }),//ad seq
                    search.createColumn({name: 'custrecord_az_cms_cm_display_from', sort: search.Sort.DESC }),//display from
                    'name',
                  //  'custrecord1736',//all building
                   // 'custrecord1731',//type
                    //'custrecord1732',//active
                   // 'custrecord1734',//to
                    'custrecord_az_cms_cm_message',//message
                    'custrecord_az_cms_cm_content_link',//link
                    'custrecord_az_cms_cm_banner',//banner

                ]
            }).run().getRange(0, 5);
            
            const Allerts = [];

            for (let i = 0; i < searchResult.length; i++) {
                const result = searchResult[i];
                const Allert = {
                    id: result.id,
                    title: result.getValue('name'),
                    creationDate:result.getValue('custrecord_az_cms_cm_display_from'),
                  //important: result.getValue('custrecord1742'),
                    //endDate: result.getValue('custrecord1734'),
                    message:result.getValue('custrecord_az_cms_cm_message'),
                    link:result.getValue('custrecord_az_cms_cm_content_link'),
                    banner:getBanner(result),
                   };
                   Allerts.push(Allert)
            }
            return Allerts ;
        } catch (error) {
            log.error({ title: 'Error getAds', details: error });
        }
    };
    const getAllBookings = (customerId,statusFilter, dateFrom, dateTo) => {
        try {
             const filters = [
                ['custrecord_az_cms_apt_customer', 'is', customerId],
            ];

            if (statusFilter) filters.push('and', ['custrecord_az_cms_apt_status', 'is', statusFilter],);

            if (dateFrom || dateTo) {
                const startDate = dateFrom ? dateFrom + ' 12:00 am' : getTodayFormatted(new Date(1999, 1, 1));
                const endDate = dateTo ? dateTo + ' 11:59 pm' : getTodayFormatted(new Date());
                filters.push('and', ['created', 'within', startDate, endDate]);
            }

           
            const searchResult = search.create({
                type: 'customrecord_az_cms_apptment',
                filters: filters,
                columns: [
                    'internalid',
                    'custrecord_az_cms_apt_facility',
                    search.createColumn({ name: 'created', sort: search.Sort.DESC }),
                    'custrecord_az_cms_apt_datetime',
                    'custrecord_az_cms_apt_status',
                    'custrecord_az_cms_apt_nmbrofgsts'
                ]
            }).run().getRange(0, 1000);

            return searchResult.length;
        } catch (error) {
            log.error({ title: 'Error fetching all bookings', details: error });
        }
    };
    const getAllert = (customerId) => {
        try {
            const customerInfo = getCustomerBuildings(customerId);

            if(!customerInfo) return [];
            const buildings = customerInfo.map(obj => parseInt(obj.building));
            const types = customerInfo.map(obj => parseInt(obj.type));
           
            const filters = [
                ['custrecord_az_cms_cm_approved', 'is', true],'and',//approved
                ['custrecord_az_cms_cm_status','is',1],'and',//active
                ['custrecord_az_cms_cm_content_type','is',1],'and',//type
                [
                    ['custrecord_az_cms_cm_all_builldings','is',true],'or',
                    ['custrecord_az_cms_cm_building','anyof', buildings]
                  ],'and',
                [['custrecord_az_cms_cm_owner_tenant','is',true],'or',
                ['custrecord_az_cms_cm_unit_type','anyof', types]]
        ];
           
            const searchResult = search.create({
                type: 'customrecord_az_cms_content_management',
                filters: filters,
                columns: [
                    'internalid',
                    search.createColumn({
                        name: 'custrecord_az_cms_cm_important',
                        sort: search.Sort.DESC
                    }),//important
                    search.createColumn({name: 'custrecord_az_cms_cm_display_from', sort: search.Sort.DESC }),//display from
                    'name',
                  //  'custrecord1736',//all building
                   // 'custrecord1731',//type
                    //'custrecord1732',//active
                    //'custrecord_az_cms_cm_important',
                    'custrecord_az_cms_cm_message',//message
                    'custrecord_az_cms_cm_content_link',//link
                    'custrecord_az_cms_cm_banner',//banner

                ]
            }).run().getRange(0, 1);
            
            const Allerts = [];

          
                const result = searchResult[0] ;
                log.debug('result',result)


                const Allert =result? {
                    id: result.id,
                    title: result.getValue('name'),
                    creationDate:result.getValue('custrecord_az_cms_cm_display_from'),
                   // important: result.getValue('custrecord1742'),
                   // endDate: result.getValue('custrecord1734'),
                    message:result.getValue('custrecord_az_cms_cm_message'),
                    link:result.getValue('custrecord_az_cms_cm_content_link'),
                    important:result.getValue('custrecord_az_cms_cm_important'),
                    //allBuilding:result.getValue('custrecord1736'),
                   // building:result.getText('custrecord1730'),
                   // banner:result.getValue('custrecord1744'),
                   }:{};
            
            return Allert ;
        } catch (error) {
            log.error({ title: 'Error getAllerts', details: error });
        }
    };
    
    
    function getBanner(rec) {
        try {
            const imageFileId = rec.getValue( 'custrecord_az_cms_cm_banner' );
            var imageFile = file.load({ id: parseInt(imageFileId) });
            const imageFileObj =  {
                fileName: imageFile.name,
                fileType: imageFile.fileType,
                base64Content: imageFile.getContents()
            };
            return imageFileObj
        } catch (error) {
            log.debug('errorgetBanner',error)

        }
        
    }
    const getCustomerBuildings=(customerId)=>{
        try {
            const searchResult = search.create({
                type: 'customrecord_az_cms_customerunit',
                filters:[
                    ['isinactive','is',false],'and',
                    ['custrecord_az_cms_cu_customer','is',customerId],'AND',
                    ['custrecord_az_cms_cu_current','is',true],'and',
                    ['custrecord_az_cms_cu_moveout','is',false]
                ],
                columns:['custrecord_az_cms_cu_building', 'custrecord_az_cms_cu_type']
            }).run().getRange(0,100);

            const buildings = new Map();

            searchResult.forEach(function(result) {
                const typeAndBuilding = {
                    type: result.getValue('custrecord_az_cms_cu_type'),
                    building : result.getValue('custrecord_az_cms_cu_building')
                }
                
                if (!buildings.has(typeAndBuilding)) {
                    buildings.set(typeAndBuilding, true);
                }
                return true; // Continue iteration
            });
            if(buildings.size > 0){
                return Array.from(buildings.keys());
            }
            return null;
        } catch (errorgetCustomerBuildings) {
            log.debug('errorgetCustomerBuildings',errorgetCustomerBuildings)
        }
    };
    return {
        get: _get,
      
    }
});
