
/**
 *@NApiVersion 2.x
 *@NScriptType MapReduceScript
 */
define(['N/runtime', 'N/search', 'N/record', 'N/format', './az_cms_lpf_calculator'],
    function (runtime, search, record, format, lpfCalculator) {

        try {

            var scriptObj = runtime.getCurrentScript();

            batch_recid = scriptObj.getParameter({ name: "custscript_az_cms_ucb_batchid" });

            function getInputData() {

                // get batch Data
                var batchData = getBatchData(batch_recid);

                var buildingId = batchData[0].buildingId;
                var toDate_ = batchData[0].toDate;
                var fromDate_ = batchData[0].fromDate;

                var formattedToDate = format.parse({
                    value: toDate_,
                    type: format.Type.DATE
                });

                var toDateYear = formattedToDate.getFullYear();
                var toDateMonth = formattedToDate.getMonth();
                var formattedToDateGetTime = formattedToDate.getTime();

                var toDateMonthDays = toDateMonth + 1;

                // get yeay days
                var yearDays = days_of_a_year(toDateYear);

                // get month days
                var monthDays = daysInMonth(toDateMonthDays, toDateYear);

                // get building Data
                var demandChargesData = getDemandPeriods(buildingId);

                var buildingCapacityRate = demandChargesData[0].buildingCapacityRate;
                var duration = demandChargesData[0].billingDuration;
                var periods = demandChargesData[0].demandPeriods;
                var arAccount = demandChargesData[0].arAccount;
                var billingUom = demandChargesData[0].billingUom;
                var latePayItem = demandChargesData[0].latePayItem;
                var latePayPercentage = demandChargesData[0].latePayPercentage;
                var coolingItem = demandChargesData[0].cooloingItem;
                var coolingRate = demandChargesData[0].cooloingRate;
                var capacityItem = demandChargesData[0].capacityItem;
                var capacityRate = demandChargesData[0].capacityRate;
                var serviceItem = demandChargesData[0].serviceItem;
                var serviceRate = demandChargesData[0].serviceRate;
                var subsidiary = demandChargesData[0].utilitySub;
                var class_ = demandChargesData[0].utilityClass;
                var invoiceType = demandChargesData[0].invoiceType;
                var location = demandChargesData[0].location;
                var fixedFeeItem = demandChargesData[0].fixedFeeItem;
                var fixedFeeRate = demandChargesData[0].fixedFeeRate;

                var latePaymentMinimum = demandChargesData[0].latePaymentMinimum;
                var latePaymentMedian = demandChargesData[0].latePaymentMedian;
                var latePaymentMaximum = demandChargesData[0].latePaymentMaximum;

                var latePaymentMinCheck = demandChargesData[0].latePaymentMinCheck;

                var excludeFromRSB = demandChargesData[0].excludeFromRSB;
                var fixedLPFRate = demandChargesData[0].fixedLPFRate;
                var lpfNotApplied = demandChargesData[0].lpfNotApplied;


                if (periods) {

                    var periodsArr = periods.toString().split(",");

                    // check month name
                    var checkToDate = getMonthNo(toDate_);

                    if (checkToDate) {
                        checkToDate = checkToDate.toString();

                    }

                    for (var i = 0; i < periodsArr.length; i++) {

                        if (checkToDate != 0) {

                            var periodMonth = periodsArr[i].toString();

                            if (checkToDate == periodMonth) {

                                var checkCapacityRef = checkToDate;

                                break;
                            }
                            else {

                                var checkCapacityRef = false;

                            }

                        }

                    }

                }

                // get classification
                var classification = getClassification();
                // var subsidiary = classification[0].subsidiary;
                //  var class_ = classification[0].class_;
                var department = classification[0].department;


                var consumptionData = searchforUtilityCons(batch_recid);

                /*  log.debug({
                     title: 'consumptionData',
                     details: JSON.stringify(consumptionData)
                 }); */

                var arr = [];
                for (var x = 0; x < consumptionData.length; x++) {

                    var utilityconsId = consumptionData[x].id;
                    var customerId = consumptionData[x].customerId[0];
                    var startDate = consumptionData[x].startDate[0];
                    var endDate = consumptionData[x].endDate[0];
                    var unitId = consumptionData[x].unitId;
                    var masterUnitId = consumptionData[x].masterUnitId[0];
                    var consumptioRTH = consumptionData[x].consumptioRTH;
                    var consumptioKWH = consumptionData[x].consumptioKWH;
                    var fixedChargeQty = consumptionData[x].fixedChargeQty[0];
                    var masterUnitConsumption = consumptionData[x].masterUnitConsumption[0];
                    var community = consumptionData[x].community[0];
                    var invoiceId = consumptionData[x].invoiceId[0];
                    var days = consumptionData[x].days[0];
                    var fixedFeeQty = consumptionData[x].fixedFeeQty[0];

                    arr.push({
                        utilityconsId: utilityconsId,
                        customerId: customerId,
                        startDate: startDate,
                        endDate: endDate,
                        unitId: unitId,
                        masterUnitId: masterUnitId,
                        consumptioRTH: consumptioRTH,
                        consumptioKWH: consumptioKWH,
                        fixedChargeQty: fixedChargeQty,
                        masterUnitConsumption: masterUnitConsumption,
                        community: community,
                        invoiceId: invoiceId,
                        days: days,
                        fixedFeeQty: fixedFeeQty,
                        subsidiary: subsidiary,
                        class_: class_,
                        location: location,
                        invoiceType: invoiceType,
                        department: department,
                        yearDays: yearDays,
                        monthDays: monthDays,
                        formattedToDateGetTime: formattedToDateGetTime,
                        buildingCapacityRate: buildingCapacityRate,
                        duration: duration,
                        arAccount: arAccount,
                        billingUom: billingUom,
                        latePayItem: latePayItem,
                        latePayPercentage: latePayPercentage,
                        coolingItem: coolingItem,
                        coolingRate: coolingRate,
                        capacityItem: capacityItem,
                        capacityRate: capacityRate,
                        serviceItem: serviceItem,
                        serviceRate: serviceRate,
                        checkCapacityRef: checkCapacityRef,
                        toDateYear: toDateYear,
                        toDateMonth: toDateMonth,
                        fixedFeeItem: fixedFeeItem,
                        fixedFeeRate: fixedFeeRate,

                        latePaymentMaximum:latePaymentMaximum,
                        latePaymentMedian:latePaymentMedian,
                        latePaymentMinimum:latePaymentMinimum,
                        latePaymentMinCheck:latePaymentMinCheck,

                        excludeFromRSB: excludeFromRSB,
                        fixedLPFRate: fixedLPFRate,
                        lpfNotApplied: lpfNotApplied

                    });

                }

                return arr;

                /*  return {
                     batchId: batch_recid
                 }; */
            }
            function map(context) {

                try {

                    var data = JSON.parse(context.value);

                    /*   log.debug({
                        title: 'data',
                        details: data
                    }); */

                    var utilityconsId = data.utilityconsId;
                    var customerId = data.customerId;
                    var startDate = data.startDate;
                    var endDate = data.endDate;
                    var unitId = data.unitId;
                    var masterUnitId = data.masterUnitId;
                    var consumptioRTH = data.consumptioRTH;
                    var consumptioKWH = data.consumptioKWH;
                    var fixedChargeQty = data.fixedChargeQty;
                    var masterUnitConsumption = data.masterUnitConsumption;
                    var community = data.community;
                    var invoiceId = data.invoiceId;
                    var days = data.days;
                    var fixedFeeQty = data.fixedFeeQty;
                    var class_ = data.class_;
                    var location = data.location;
                    var invoiceType = data.invoiceType;
                    var department = data.department;
                    var subsidiary = data.subsidiary;
                    var yearDays = data.yearDays;
                    var monthDays = data.monthDays;
                    var formattedToDateGetTime = data.formattedToDateGetTime;
                    var buildingCapacityRate = data.buildingCapacityRate;
                    var duration = data.duration;
                    var arAccount = data.arAccount;
                    var billingUom = data.billingUom;
                    var latePayItem = data.latePayItem;
                    var latePayPercentage = data.latePayPercentage;
                    var coolingItem = data.coolingItem;
                    var coolingRate = data.coolingRate;
                    var capacityItem = data.capacityItem;
                    var capacityRate = data.capacityRate;
                    var serviceItem = data.serviceItem;
                    var serviceRate = data.serviceRate;
                    var checkCapacityRef = data.checkCapacityRef;
                    var toDateYear = data.toDateYear;
                    var toDateMonth = data.toDateMonth;
                    var fixedFeeItem = data.fixedFeeItem;
                    var fixedFeeRate = data.fixedFeeRate;
                    var excludeFromRSB = data.excludeFromRSB;
                    var fixedLPFRate = data.fixedLPFRate;
                    var lpfNotApplied = data.lpfNotApplied;

                    // check if the same customer and same unit have old invoices
                    // var data = getCustomerBalanceByUnitSavedSearch(customerId, unitId);
                    var data = getCustomerBalanceByUnitSavedSearch(customerId, masterUnitId, excludeFromRSB, fixedLPFRate, lpfNotApplied);

                    var latePaymentAmt = data.lateFees;
                    var duoPreviousBillAmt = data.amtRemaining;

                    var formattedFromDate = format.parse({
                        value: startDate,
                        type: format.Type.DATE
                    });
                    var batchFrom = formatDate(formattedFromDate);

                    var formatEndDate = format.parse({
                        value: endDate,
                        type: format.Type.DATE
                    });
                    var batchTo = formatDate(formatEndDate);

                    var flag = false;
                    if (formattedToDateGetTime == formatEndDate.getTime()) {

                        flag = true;
                    }

                    // check if consumption have not related INV  24-8
                    if (invoiceId == null || invoiceId == '') {

                        try {

                            // create batch invoice
                            var invoiceRecId = createBatchInv(startDate, endDate, customerId, subsidiary, class_, invoiceType, department,
                                unitId, coolingItem, coolingRate, consumptioRTH, consumptioKWH, capacityItem, capacityRate,
                                masterUnitConsumption, fixedChargeQty, serviceItem, serviceRate, community, checkCapacityRef,
                                duration, buildingCapacityRate, arAccount, flag, yearDays, monthDays, billingUom,
                                latePayItem, latePayPercentage, latePaymentAmt, batchFrom, batchTo, toDateYear, toDateMonth,
                                duoPreviousBillAmt, days, location, fixedFeeItem, fixedFeeRate, fixedFeeQty);

                            // add invoice id
                            if (invoiceRecId) {

                                updateUtilityConsumption(utilityconsId, invoiceRecId);
                            }

                        } catch (error) {

                            log.debug({
                                title: 'error in create invoice',
                                details: JSON.stringify(error)
                            });
                        }

                    }


                } catch (error) {

                    log.debug({
                        title: 'error in map',
                        details: JSON.stringify(error)
                    })
                }

                /*  context.write({
                     key: 'batchId',
                     value: batchId
                 }); */

            }

            function reduce(context) {

            }

            // search for more than 1000 records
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

            // search for utility consumption
            function searchforUtilityCons(batchId) {
                try {

                    // search for unit consumption Saved Search
                    /*   var searchForUnitConsumption = search.load({
                          id: 'customsearch_az_cms_ss_inunitconsumption'
                      });

                      var batchFilter = search.createFilter({
                          name: 'custrecord_az_cms_uc_batchid',
                          operator: search.Operator.IS,
                          values: batchId
                      });

                      log.debug({
                          title: 'batchFilter',
                          details: batchFilter
                      });

                      var activeFilter = search.createFilter({
                          name: 'isinactive',
                          operator: search.Operator.IS,
                          values: false
                      });

                      searchForUnitConsumption.filters.push(batchFilter, activeFilter);

                      var result = getAllResults(searchForUnitConsumption);

                      log.debug({
                          title: 'resultLength',
                          details: result.length
                      }); */

                    //////////////////////////////
                    var filter_ = [['custrecord_az_cms_uc_batchid', search.Operator.IS, batchId], 'and',
                        ['isinactive', search.Operator.IS, false]];

                    var rs = search.create({
                        type: 'customrecord_az_cms_utilitycalculator',
                        columns: ['internalid', 'custrecord_az_cms_uc_customer', 'custrecord_az_cms_uc_customerunit',
                            'custrecord_az_cms_uc_unit',
                            'custrecord_az_cms_uc_enddate', 'custrecord_az_cms_uc_consumptionrth',
                            'custrecord_az_cms_uc_consumption', 'custrecord_az_cms_uc_meter',
                            'custrecord_az_cms_uc_fixedchargeqty', 'custrecord_az_cms_uc_demandcons',
                            'custrecord_az_cms_uc_community', 'custrecord_az_cms_uc_invoiceid',
                            'custrecord_az_cms_uc_days', 'custrecord_az_cms_unit_fixedfeequantity',
                            {
                                name: "custrecord_az_cms_uc_startdate",
                                sort: search.Sort.ASC
                            }
                        ],
                        filters: filter_
                    });

                    var result = getAllResults(rs);

                    /*  log.debug({
                         title: 'resultLength',
                         details: result.length
                     }); */

                    var consumptionArr = [];
                    if (result != null && result != '') {

                        for (var x = 0; x < result.length; x++) {

                            var id = result[x].getValue('internalid');
                            // var id = result[x].id;
                            var customerId = result[x].getValue('custrecord_az_cms_uc_customer');
                            var startDate = result[x].getValue('custrecord_az_cms_uc_startdate');
                            var endDate = result[x].getValue('custrecord_az_cms_uc_enddate');
                            var unitId = result[x].getValue('custrecord_az_cms_uc_customerunit');
                            var masterUnitId = result[x].getValue('custrecord_az_cms_uc_unit');
                            var consumptioRTH = result[x].getValue('custrecord_az_cms_uc_consumptionrth');
                            var consumptioKWH = result[x].getValue('custrecord_az_cms_uc_consumption');
                            var meter = result[x].getValue('custrecord_az_cms_uc_meter');
                            var fixedChargeQty = result[x].getValue('custrecord_az_cms_uc_fixedchargeqty');
                            var masterUnitConsumption = result[x].getValue('custrecord_az_cms_uc_demandcons');
                            var community = result[x].getValue('custrecord_az_cms_uc_community');
                            var invoiceId = result[x].getValue('custrecord_az_cms_uc_invoiceid');
                            var days = result[x].getValue('custrecord_az_cms_uc_days');
                            var fixedFeeQty = result[x].getValue('custrecord_az_cms_unit_fixedfeequantity');

                            // var consumptionBatchId = result[x].getValue('custrecord_az_cms_uc_batchid');

                            // if (consumptionBatchId != '' && consumptionBatchId != null) {

                            consumptionArr.push({
                                id: id,
                                customerId: customerId,
                                startDate: startDate,
                                endDate: endDate,
                                unitId: unitId,
                                masterUnitId: masterUnitId,
                                consumptioRTH: consumptioRTH,
                                consumptioKWH: consumptioKWH,
                                meter: meter,
                                fixedChargeQty: fixedChargeQty,
                                masterUnitConsumption: masterUnitConsumption,
                                community: community,
                                invoiceId: invoiceId,
                                days: days,
                                fixedFeeQty: fixedFeeQty
                                // consumptionBatchId: consumptionBatchId
                            });
                            // }
                        }

                        var res = [];
                        consumptionArr.forEach(function (a) {
                            a.unitId && !res.some(function (b) {
                                if (a.unitId === b.unitId) {
                                    b.id.push(a.id);
                                    b.customerId.push(a.customerId);
                                    b.masterUnitId.push(a.masterUnitId);
                                    b.startDate.push(a.startDate);
                                    b.endDate.push(a.endDate);
                                    // b.unitId.push(a.unitId);
                                    b.consumptioRTH.push(a.consumptioRTH);
                                    b.consumptioKWH.push(a.consumptioKWH);
                                    b.meter.push(a.meter);
                                    b.fixedChargeQty.push(a.fixedChargeQty);
                                    b.masterUnitConsumption.push(a.masterUnitConsumption);
                                    b.community.push(a.community);
                                    b.invoiceId.push(a.invoiceId);
                                    b.days.push(a.days);
                                    b.fixedFeeQty.push(a.fixedFeeQty);
                                    // b.consumptionBatchId.push(a.consumptionBatchId);
                                    return true;
                                }
                            }) && res.push({
                                unitId: a.unitId,
                                id: [a.id],
                                customerId: [a.customerId],
                                masterUnitId: [a.masterUnitId],
                                startDate: [a.startDate],
                                endDate: [a.endDate],
                                // unitId: [a.unitId],
                                consumptioRTH: [a.consumptioRTH],
                                consumptioKWH: [a.consumptioKWH],
                                meter: [a.meter],
                                fixedChargeQty: [a.fixedChargeQty],
                                masterUnitConsumption: [a.masterUnitConsumption],
                                community: [a.community],
                                invoiceId: [a.invoiceId],
                                days: [a.days],
                                fixedFeeQty: [a.fixedFeeQty],
                                // consumptionBatchId: [a.consumptionBatchId]
                            });
                        });

                        return res;

                    }
                    else {
                        return 0;
                    }

                } catch (error) {

                    log.debug('error in search customer unit ', JSON.stringify(error));

                }

            }

            // create batch invoice
            function createBatchInv(startDate, endDate, customerId, subsidiary, class_, invoiceType, department,
                                    unitId, coolingItem, coolingRate, consumptioRTH, consumptioKWH, capacityItem, capacityRate,
                                    masterUnitconsumptioRTH, fixedChargeQty, serviceItem, serviceRate, community, checkCapacityRef,
                                    duration, buildingCapacityRate, arAccount, flag, yearDays, monthDays, billingUom,
                                    latePayItem, latePayPercentage, latePaymentAmt, batchFrom, batchTo, toDateYear, toDateMonth,
                                    duoPreviousBillAmt, days, location, fixedFeeItem, fixedFeeRate, fixedFeeQty) {

                /*   log.debug('latePaymentAmt', latePaymentAmt);
                  log.debug('duoPreviousBillAmt', duoPreviousBillAmt); */

                try {

                    var today = new Date();
                    today = format.parse({ value: today, type: format.Type.DATE });

                    var dueDate = new Date(today.setDate(today.getDate() + 16));


                    if (duration == 2 || duration == '2') {  // 3 months

                        var checkCapacity = checkCapacityRef.toString();

                    }

                    var invoiceBatch = record.create({
                        type: 'invoice',
                        isDynamic: true
                    });

                    // if type RTH
                    if (billingUom == 1) { // trh
                        invoiceBatch.setValue('customform', 130); // utility invoice - rth
                    }

                    else if (billingUom == 2) { // kwh
                        invoiceBatch.setValue('customform', 151); // utility invoice - kwh
                    }

                    invoiceBatch.setValue('startdate', format.parse({ value: startDate, type: format.Type.DATE }));
                    invoiceBatch.setValue('enddate', format.parse({ value: endDate, type: format.Type.DATE }));
                    invoiceBatch.setValue('duedate', format.parse({ value: dueDate, type: format.Type.DATE }));
                    invoiceBatch.setValue('entity', customerId);
                    invoiceBatch.setValue('terms', 1);  // Net 15
                    invoiceBatch.setValue('subsidiary', subsidiary);
                    invoiceBatch.setValue('class', parseInt(class_));
                    invoiceBatch.setValue('department', department);
                    invoiceBatch.setValue('location', location);
                    invoiceBatch.setValue('cseg_az_cms_comm', community);
                    invoiceBatch.setValue('custbody_az_cms_customerunit', unitId);
                    invoiceBatch.setValue('memo', 'From' + ' ' + batchFrom + ' ' + 'To' + ' ' + batchTo);
                    invoiceBatch.setValue('account', arAccount);
                    invoiceBatch.setValue('custbody_az_cms_invoicetype', invoiceType); //  Chiller Fees // 4
                    invoiceBatch.setValue('approvalstatus', 2); //  Approved
                    invoiceBatch.setValue('custbody_az_cms_activitytype', 2); //  utility
                    invoiceBatch.setValue('custbody_az_cms_batch_id', batch_recid); // batch Id

                    // invoiceBatch.setValue('custbody_az_cms_utility_consumptionid', ); // in unit consumption

                    ///////////////////// new Requirements ////////////////////////
                    if (latePaymentAmt != false) {
                        invoiceBatch.setValue('custbody_az_cms_latepayfeeoutstandinga', latePaymentAmt);
                    }
                    if (duoPreviousBillAmt != false) {
                        invoiceBatch.setValue('custbody_az_cms_amountduepreviousbil', duoPreviousBillAmt);
                    }

                    var totalConsumption = 0;
                    for (var x = 0; x < consumptioRTH.length; x++) {
                        totalConsumption += parseFloat(consumptioRTH[x]);
                    }

                    var totalConsumptionKWH = 0;
                    for (var i = 0; i < consumptioKWH.length; i++) {
                        totalConsumptionKWH += parseFloat(consumptioKWH[i]);
                    }

                    // cooling item
                    invoiceBatch.selectNewLine({
                        sublistId: 'item'
                    });

                    invoiceBatch.setCurrentSublistValue({
                        sublistId: 'item',
                        fieldId: 'item',
                        value: coolingItem
                    });

                    // if type RTH
                    if (billingUom == 1 || billingUom == '1') { // trh

                        invoiceBatch.setCurrentSublistValue({
                            sublistId: 'item',
                            fieldId: 'quantity',
                            value: totalConsumption
                        });

                        invoiceBatch.setCurrentSublistValue({
                            sublistId: 'item',
                            fieldId: 'units',
                            value: 7
                        });
                    }
                    // if type KWH
                    else if (billingUom == 2 || billingUom == '2') { // KWH

                        invoiceBatch.setCurrentSublistValue({
                            sublistId: 'item',
                            fieldId: 'quantity',
                            value: totalConsumptionKWH
                        });

                        invoiceBatch.setCurrentSublistValue({
                            sublistId: 'item',
                            fieldId: 'units',
                            value: 1
                        });
                    }

                    invoiceBatch.setCurrentSublistValue({
                        sublistId: 'item',
                        fieldId: 'description',
                        value: 'From' + ' ' + batchFrom + ' ' + 'To' + ' ' + batchTo
                    });

                    invoiceBatch.setCurrentSublistValue({
                        sublistId: 'item',
                        fieldId: 'rate',
                        value: coolingRate
                    });

                    invoiceBatch.setCurrentSublistValue({
                        sublistId: 'item',
                        fieldId: 'taxcode',
                        value: 18   // tax code
                    });
                    invoiceBatch.setCurrentSublistValue({
                        sublistId: 'item',
                        fieldId: 'custcol_emirate',
                        value: 23  // emirates
                    });

                    invoiceBatch.commitLine({
                        sublistId: 'item'
                    });

                    // capacity item

                    if (capacityItem != null && capacityItem != '') {
                        // if billing duration 3 months
                        if (duration == 2 || duration == '2') {  // 3 months

                            if (checkCapacity != false && flag == true) {

                                var rate31 = parseFloat(buildingCapacityRate) / parseFloat(365) * parseFloat(31);
                                rate31 = rate31.toFixed(2);
                                var rate28 = parseFloat(buildingCapacityRate) / parseFloat(365) * parseFloat(28);
                                rate28 = rate28.toFixed(2);
                                var rate30 = parseFloat(buildingCapacityRate) / parseFloat(365) * parseFloat(30);
                                rate30 = rate30.toFixed(2);

                                if (checkCapacity == 'Dec') {

                                    // jan
                                    invoiceBatch.selectNewLine({
                                        sublistId: 'item'
                                    });

                                    invoiceBatch.setCurrentSublistValue({
                                        sublistId: 'item',
                                        fieldId: 'item',
                                        value: capacityItem
                                    });
                                    // if type RTH
                                    if (billingUom == 1 || billingUom == '1') { // trh

                                        invoiceBatch.setCurrentSublistValue({
                                            sublistId: 'item',
                                            fieldId: 'units',
                                            value: 7
                                        });
                                    }
                                    // if type KWH
                                    else if (billingUom == 2 || billingUom == '2') { // KWH

                                        invoiceBatch.setCurrentSublistValue({
                                            sublistId: 'item',
                                            fieldId: 'units',
                                            value: 1
                                        });
                                    }

                                    invoiceBatch.setCurrentSublistValue({
                                        sublistId: 'item',
                                        fieldId: 'description',
                                        value: 'Jan' + '-' + toDateYear
                                    });

                                    invoiceBatch.setCurrentSublistValue({
                                        sublistId: 'item',
                                        fieldId: 'rate',
                                        value: rate31
                                    });
                                    invoiceBatch.setCurrentSublistValue({
                                        sublistId: 'item',
                                        fieldId: 'quantity',
                                        value: masterUnitconsumptioRTH
                                    });
                                    invoiceBatch.setCurrentSublistValue({
                                        sublistId: 'item',
                                        fieldId: 'taxcode',
                                        value: 18   // tax code
                                    });
                                    invoiceBatch.setCurrentSublistValue({
                                        sublistId: 'item',
                                        fieldId: 'custcol_emirate',
                                        value: 23  // emirates
                                    });


                                    invoiceBatch.commitLine({
                                        sublistId: 'item'
                                    });
                                    // feb
                                    invoiceBatch.selectNewLine({
                                        sublistId: 'item'
                                    });

                                    invoiceBatch.setCurrentSublistValue({
                                        sublistId: 'item',
                                        fieldId: 'item',
                                        value: capacityItem
                                    });

                                    // if type RTH
                                    if (billingUom == 1 || billingUom == '1') { // trh

                                        invoiceBatch.setCurrentSublistValue({
                                            sublistId: 'item',
                                            fieldId: 'units',
                                            value: 7
                                        });
                                    }
                                    // if type KWH
                                    else if (billingUom == 2 || billingUom == '2') { // KWH

                                        invoiceBatch.setCurrentSublistValue({
                                            sublistId: 'item',
                                            fieldId: 'units',
                                            value: 1
                                        });
                                    }

                                    invoiceBatch.setCurrentSublistValue({
                                        sublistId: 'item',
                                        fieldId: 'description',
                                        value: 'Feb' + '-' + toDateYear
                                    });

                                    invoiceBatch.setCurrentSublistValue({
                                        sublistId: 'item',
                                        fieldId: 'rate',
                                        value: rate28
                                    });
                                    invoiceBatch.setCurrentSublistValue({
                                        sublistId: 'item',
                                        fieldId: 'quantity',
                                        value: masterUnitconsumptioRTH
                                    });

                                    invoiceBatch.setCurrentSublistValue({
                                        sublistId: 'item',
                                        fieldId: 'taxcode',
                                        value: 18   // tax code
                                    });
                                    invoiceBatch.setCurrentSublistValue({
                                        sublistId: 'item',
                                        fieldId: 'custcol_emirate',
                                        value: 23  // emirates
                                    });

                                    invoiceBatch.commitLine({
                                        sublistId: 'item'
                                    });
                                    // mar
                                    invoiceBatch.selectNewLine({
                                        sublistId: 'item'
                                    });

                                    invoiceBatch.setCurrentSublistValue({
                                        sublistId: 'item',
                                        fieldId: 'item',
                                        value: capacityItem
                                    });

                                    // if type RTH
                                    if (billingUom == 1 || billingUom == '1') { // trh

                                        invoiceBatch.setCurrentSublistValue({
                                            sublistId: 'item',
                                            fieldId: 'units',
                                            value: 7
                                        });
                                    }
                                    // if type KWH
                                    else if (billingUom == 2 || billingUom == '2') { // KWH

                                        invoiceBatch.setCurrentSublistValue({
                                            sublistId: 'item',
                                            fieldId: 'units',
                                            value: 1
                                        });
                                    }

                                    invoiceBatch.setCurrentSublistValue({
                                        sublistId: 'item',
                                        fieldId: 'description',
                                        value: 'Mar' + '-' + toDateYear
                                    });

                                    invoiceBatch.setCurrentSublistValue({
                                        sublistId: 'item',
                                        fieldId: 'rate',
                                        value: rate31
                                    });
                                    invoiceBatch.setCurrentSublistValue({
                                        sublistId: 'item',
                                        fieldId: 'quantity',
                                        value: masterUnitconsumptioRTH
                                    });
                                    invoiceBatch.setCurrentSublistValue({
                                        sublistId: 'item',
                                        fieldId: 'taxcode',
                                        value: 18   // tax code
                                    });
                                    invoiceBatch.setCurrentSublistValue({
                                        sublistId: 'item',
                                        fieldId: 'custcol_emirate',
                                        value: 23  // emirates
                                    });

                                    invoiceBatch.commitLine({
                                        sublistId: 'item'
                                    });

                                }
                                else if (checkCapacity == 'Mar') {
                                    // Apr
                                    invoiceBatch.selectNewLine({
                                        sublistId: 'item'
                                    });

                                    invoiceBatch.setCurrentSublistValue({
                                        sublistId: 'item',
                                        fieldId: 'item',
                                        value: capacityItem
                                    });
                                    // if type RTH
                                    if (billingUom == 1 || billingUom == '1') { // trh

                                        invoiceBatch.setCurrentSublistValue({
                                            sublistId: 'item',
                                            fieldId: 'units',
                                            value: 7
                                        });
                                    }
                                    // if type KWH
                                    else if (billingUom == 2 || billingUom == '2') { // KWH

                                        invoiceBatch.setCurrentSublistValue({
                                            sublistId: 'item',
                                            fieldId: 'units',
                                            value: 1
                                        });
                                    }

                                    invoiceBatch.setCurrentSublistValue({
                                        sublistId: 'item',
                                        fieldId: 'description',
                                        value: 'Apr' + '-' + toDateYear
                                    });

                                    invoiceBatch.setCurrentSublistValue({
                                        sublistId: 'item',
                                        fieldId: 'rate',
                                        value: rate30
                                    });
                                    invoiceBatch.setCurrentSublistValue({
                                        sublistId: 'item',
                                        fieldId: 'quantity',
                                        value: masterUnitconsumptioRTH
                                    });

                                    invoiceBatch.setCurrentSublistValue({
                                        sublistId: 'item',
                                        fieldId: 'taxcode',
                                        value: 18   // tax code
                                    });
                                    invoiceBatch.setCurrentSublistValue({
                                        sublistId: 'item',
                                        fieldId: 'custcol_emirate',
                                        value: 23  // emirates
                                    });


                                    invoiceBatch.commitLine({
                                        sublistId: 'item'
                                    });
                                    // May
                                    invoiceBatch.selectNewLine({
                                        sublistId: 'item'
                                    });

                                    invoiceBatch.setCurrentSublistValue({
                                        sublistId: 'item',
                                        fieldId: 'item',
                                        value: capacityItem
                                    });

                                    // if type RTH
                                    if (billingUom == 1 || billingUom == '1') { // trh

                                        invoiceBatch.setCurrentSublistValue({
                                            sublistId: 'item',
                                            fieldId: 'units',
                                            value: 7
                                        });
                                    }
                                    // if type KWH
                                    else if (billingUom == 2 || billingUom == '2') { // KWH

                                        invoiceBatch.setCurrentSublistValue({
                                            sublistId: 'item',
                                            fieldId: 'units',
                                            value: 1
                                        });
                                    }

                                    invoiceBatch.setCurrentSublistValue({
                                        sublistId: 'item',
                                        fieldId: 'description',
                                        value: 'May' + '-' + toDateYear
                                    });

                                    invoiceBatch.setCurrentSublistValue({
                                        sublistId: 'item',
                                        fieldId: 'rate',
                                        value: rate31
                                    });
                                    invoiceBatch.setCurrentSublistValue({
                                        sublistId: 'item',
                                        fieldId: 'quantity',
                                        value: masterUnitconsumptioRTH
                                    });
                                    invoiceBatch.setCurrentSublistValue({
                                        sublistId: 'item',
                                        fieldId: 'taxcode',
                                        value: 18   // tax code
                                    });
                                    invoiceBatch.setCurrentSublistValue({
                                        sublistId: 'item',
                                        fieldId: 'custcol_emirate',
                                        value: 23  // emirates
                                    });


                                    invoiceBatch.commitLine({
                                        sublistId: 'item'
                                    });
                                    // Jun
                                    invoiceBatch.selectNewLine({
                                        sublistId: 'item'
                                    });

                                    invoiceBatch.setCurrentSublistValue({
                                        sublistId: 'item',
                                        fieldId: 'item',
                                        value: capacityItem
                                    });

                                    // if type RTH
                                    if (billingUom == 1 || billingUom == '1') { // trh

                                        invoiceBatch.setCurrentSublistValue({
                                            sublistId: 'item',
                                            fieldId: 'units',
                                            value: 7
                                        });
                                    }
                                    // if type KWH
                                    else if (billingUom == 2 || billingUom == '2') { // KWH

                                        invoiceBatch.setCurrentSublistValue({
                                            sublistId: 'item',
                                            fieldId: 'units',
                                            value: 1
                                        });
                                    }

                                    invoiceBatch.setCurrentSublistValue({
                                        sublistId: 'item',
                                        fieldId: 'description',
                                        value: 'Jun' + '-' + toDateYear
                                    });

                                    invoiceBatch.setCurrentSublistValue({
                                        sublistId: 'item',
                                        fieldId: 'rate',
                                        value: rate30
                                    });
                                    invoiceBatch.setCurrentSublistValue({
                                        sublistId: 'item',
                                        fieldId: 'quantity',
                                        value: masterUnitconsumptioRTH
                                    });
                                    invoiceBatch.setCurrentSublistValue({
                                        sublistId: 'item',
                                        fieldId: 'taxcode',
                                        value: 18   // tax code
                                    });
                                    invoiceBatch.setCurrentSublistValue({
                                        sublistId: 'item',
                                        fieldId: 'custcol_emirate',
                                        value: 23  // emirates
                                    });

                                    invoiceBatch.commitLine({
                                        sublistId: 'item'
                                    });

                                }
                                else if (checkCapacity == 'Jun') {

                                    // Add jun for opening balance 23-6-2021

                                    /////////////////////////////////////
                                    // Jun
                                    invoiceBatch.selectNewLine({
                                        sublistId: 'item'
                                    });

                                    invoiceBatch.setCurrentSublistValue({
                                        sublistId: 'item',
                                        fieldId: 'item',
                                        value: capacityItem
                                    });

                                    // if type RTH
                                    if (billingUom == 1 || billingUom == '1') { // trh

                                        invoiceBatch.setCurrentSublistValue({
                                            sublistId: 'item',
                                            fieldId: 'units',
                                            value: 7
                                        });
                                    }
                                    // if type KWH
                                    else if (billingUom == 2 || billingUom == '2') { // KWH

                                        invoiceBatch.setCurrentSublistValue({
                                            sublistId: 'item',
                                            fieldId: 'units',
                                            value: 1
                                        });
                                    }

                                    invoiceBatch.setCurrentSublistValue({
                                        sublistId: 'item',
                                        fieldId: 'description',
                                        value: 'Jun' + '-' + toDateYear
                                    });

                                    invoiceBatch.setCurrentSublistValue({
                                        sublistId: 'item',
                                        fieldId: 'rate',
                                        value: rate30
                                    });
                                    invoiceBatch.setCurrentSublistValue({
                                        sublistId: 'item',
                                        fieldId: 'quantity',
                                        value: masterUnitconsumptioRTH
                                    });
                                    invoiceBatch.setCurrentSublistValue({
                                        sublistId: 'item',
                                        fieldId: 'taxcode',
                                        value: 18   // tax code
                                    });
                                    invoiceBatch.setCurrentSublistValue({
                                        sublistId: 'item',
                                        fieldId: 'custcol_emirate',
                                        value: 23  // emirates
                                    });

                                    invoiceBatch.commitLine({
                                        sublistId: 'item'
                                    });

                                    //////////////////////////////////////
                                    // Jul
                                    invoiceBatch.selectNewLine({
                                        sublistId: 'item'
                                    });

                                    invoiceBatch.setCurrentSublistValue({
                                        sublistId: 'item',
                                        fieldId: 'item',
                                        value: capacityItem
                                    });

                                    // if type RTH
                                    if (billingUom == 1 || billingUom == '1') { // trh

                                        invoiceBatch.setCurrentSublistValue({
                                            sublistId: 'item',
                                            fieldId: 'units',
                                            value: 7
                                        });
                                    }
                                    // if type KWH
                                    else if (billingUom == 2 || billingUom == '2') { // KWH

                                        invoiceBatch.setCurrentSublistValue({
                                            sublistId: 'item',
                                            fieldId: 'units',
                                            value: 1
                                        });
                                    }

                                    invoiceBatch.setCurrentSublistValue({
                                        sublistId: 'item',
                                        fieldId: 'description',
                                        value: 'Jul' + '-' + toDateYear
                                    });


                                    invoiceBatch.setCurrentSublistValue({
                                        sublistId: 'item',
                                        fieldId: 'rate',
                                        value: rate31
                                    });
                                    invoiceBatch.setCurrentSublistValue({
                                        sublistId: 'item',
                                        fieldId: 'quantity',
                                        value: masterUnitconsumptioRTH
                                    });

                                    invoiceBatch.setCurrentSublistValue({
                                        sublistId: 'item',
                                        fieldId: 'taxcode',
                                        value: 18   // tax code
                                    });
                                    invoiceBatch.setCurrentSublistValue({
                                        sublistId: 'item',
                                        fieldId: 'custcol_emirate',
                                        value: 23  // emirates
                                    });


                                    invoiceBatch.commitLine({
                                        sublistId: 'item'
                                    });
                                    // Aug
                                    invoiceBatch.selectNewLine({
                                        sublistId: 'item'
                                    });

                                    invoiceBatch.setCurrentSublistValue({
                                        sublistId: 'item',
                                        fieldId: 'item',
                                        value: capacityItem
                                    });
                                    // if type RTH
                                    if (billingUom == 1 || billingUom == '1') { // trh

                                        invoiceBatch.setCurrentSublistValue({
                                            sublistId: 'item',
                                            fieldId: 'units',
                                            value: 7
                                        });
                                    }
                                    // if type KWH
                                    else if (billingUom == 2 || billingUom == '2') { // KWH

                                        invoiceBatch.setCurrentSublistValue({
                                            sublistId: 'item',
                                            fieldId: 'units',
                                            value: 1
                                        });
                                    }

                                    invoiceBatch.setCurrentSublistValue({
                                        sublistId: 'item',
                                        fieldId: 'description',
                                        value: 'Aug' + '-' + toDateYear
                                    });

                                    invoiceBatch.setCurrentSublistValue({
                                        sublistId: 'item',
                                        fieldId: 'rate',
                                        value: rate31
                                    });
                                    invoiceBatch.setCurrentSublistValue({
                                        sublistId: 'item',
                                        fieldId: 'quantity',
                                        value: masterUnitconsumptioRTH
                                    });

                                    invoiceBatch.setCurrentSublistValue({
                                        sublistId: 'item',
                                        fieldId: 'taxcode',
                                        value: 18   // tax code
                                    });
                                    invoiceBatch.setCurrentSublistValue({
                                        sublistId: 'item',
                                        fieldId: 'custcol_emirate',
                                        value: 23  // emirates
                                    });


                                    invoiceBatch.commitLine({
                                        sublistId: 'item'
                                    });
                                    // Sep
                                    invoiceBatch.selectNewLine({
                                        sublistId: 'item'
                                    });

                                    invoiceBatch.setCurrentSublistValue({
                                        sublistId: 'item',
                                        fieldId: 'item',
                                        value: capacityItem
                                    });
                                    // if type RTH
                                    if (billingUom == 1 || billingUom == '1') { // trh

                                        invoiceBatch.setCurrentSublistValue({
                                            sublistId: 'item',
                                            fieldId: 'units',
                                            value: 7
                                        });
                                    }
                                    // if type KWH
                                    else if (billingUom == 2 || billingUom == '2') { // KWH

                                        invoiceBatch.setCurrentSublistValue({
                                            sublistId: 'item',
                                            fieldId: 'units',
                                            value: 1
                                        });
                                    }

                                    invoiceBatch.setCurrentSublistValue({
                                        sublistId: 'item',
                                        fieldId: 'description',
                                        value: 'Sep' + '-' + toDateYear
                                    });

                                    invoiceBatch.setCurrentSublistValue({
                                        sublistId: 'item',
                                        fieldId: 'rate',
                                        value: rate30
                                    });
                                    invoiceBatch.setCurrentSublistValue({
                                        sublistId: 'item',
                                        fieldId: 'quantity',
                                        value: masterUnitconsumptioRTH
                                    });
                                    invoiceBatch.setCurrentSublistValue({
                                        sublistId: 'item',
                                        fieldId: 'taxcode',
                                        value: 18   // tax code
                                    });
                                    invoiceBatch.setCurrentSublistValue({
                                        sublistId: 'item',
                                        fieldId: 'custcol_emirate',
                                        value: 23  // emirates
                                    });


                                    invoiceBatch.commitLine({
                                        sublistId: 'item'
                                    });
                                }
                                else if (checkCapacity == 'Sep') {
                                    // Oct
                                    invoiceBatch.selectNewLine({
                                        sublistId: 'item'
                                    });

                                    invoiceBatch.setCurrentSublistValue({
                                        sublistId: 'item',
                                        fieldId: 'item',
                                        value: capacityItem
                                    });
                                    // if type RTH
                                    if (billingUom == 1 || billingUom == '1') { // trh

                                        invoiceBatch.setCurrentSublistValue({
                                            sublistId: 'item',
                                            fieldId: 'units',
                                            value: 7
                                        });
                                    }
                                    // if type KWH
                                    else if (billingUom == 2 || billingUom == '2') { // KWH

                                        invoiceBatch.setCurrentSublistValue({
                                            sublistId: 'item',
                                            fieldId: 'units',
                                            value: 1
                                        });
                                    }

                                    invoiceBatch.setCurrentSublistValue({
                                        sublistId: 'item',
                                        fieldId: 'description',
                                        value: 'Oct' + '-' + toDateYear
                                    });

                                    invoiceBatch.setCurrentSublistValue({
                                        sublistId: 'item',
                                        fieldId: 'rate',
                                        value: rate31
                                    });
                                    invoiceBatch.setCurrentSublistValue({
                                        sublistId: 'item',
                                        fieldId: 'quantity',
                                        value: masterUnitconsumptioRTH
                                    });
                                    invoiceBatch.setCurrentSublistValue({
                                        sublistId: 'item',
                                        fieldId: 'taxcode',
                                        value: 18   // tax code
                                    });
                                    invoiceBatch.setCurrentSublistValue({
                                        sublistId: 'item',
                                        fieldId: 'custcol_emirate',
                                        value: 23  // emirates
                                    });

                                    invoiceBatch.commitLine({
                                        sublistId: 'item'
                                    });
                                    // Nov
                                    invoiceBatch.selectNewLine({
                                        sublistId: 'item'
                                    });

                                    invoiceBatch.setCurrentSublistValue({
                                        sublistId: 'item',
                                        fieldId: 'item',
                                        value: capacityItem
                                    });
                                    // if type RTH
                                    if (billingUom == 1 || billingUom == '1') { // trh

                                        invoiceBatch.setCurrentSublistValue({
                                            sublistId: 'item',
                                            fieldId: 'units',
                                            value: 7
                                        });
                                    }
                                    // if type KWH
                                    else if (billingUom == 2 || billingUom == '2') { // KWH

                                        invoiceBatch.setCurrentSublistValue({
                                            sublistId: 'item',
                                            fieldId: 'units',
                                            value: 1
                                        });
                                    }

                                    invoiceBatch.setCurrentSublistValue({
                                        sublistId: 'item',
                                        fieldId: 'description',
                                        value: 'Nov' + '-' + toDateYear
                                    });

                                    invoiceBatch.setCurrentSublistValue({
                                        sublistId: 'item',
                                        fieldId: 'rate',
                                        value: rate30
                                    });
                                    invoiceBatch.setCurrentSublistValue({
                                        sublistId: 'item',
                                        fieldId: 'quantity',
                                        value: masterUnitconsumptioRTH
                                    });
                                    invoiceBatch.setCurrentSublistValue({
                                        sublistId: 'item',
                                        fieldId: 'taxcode',
                                        value: 18   // tax code
                                    });
                                    invoiceBatch.setCurrentSublistValue({
                                        sublistId: 'item',
                                        fieldId: 'custcol_emirate',
                                        value: 23  // emirates
                                    });

                                    invoiceBatch.commitLine({
                                        sublistId: 'item'
                                    });
                                    // Dec
                                    invoiceBatch.selectNewLine({
                                        sublistId: 'item'
                                    });

                                    invoiceBatch.setCurrentSublistValue({
                                        sublistId: 'item',
                                        fieldId: 'item',
                                        value: capacityItem
                                    });
                                    // if type RTH
                                    if (billingUom == 1 || billingUom == '1') { // trh

                                        invoiceBatch.setCurrentSublistValue({
                                            sublistId: 'item',
                                            fieldId: 'units',
                                            value: 7
                                        });
                                    }
                                    // if type KWH
                                    else if (billingUom == 2 || billingUom == '2') { // KWH

                                        invoiceBatch.setCurrentSublistValue({
                                            sublistId: 'item',
                                            fieldId: 'units',
                                            value: 1
                                        });
                                    }

                                    invoiceBatch.setCurrentSublistValue({
                                        sublistId: 'item',
                                        fieldId: 'description',
                                        value: 'Dec' + '-' + toDateYear
                                    });

                                    invoiceBatch.setCurrentSublistValue({
                                        sublistId: 'item',
                                        fieldId: 'rate',
                                        value: rate31
                                    });
                                    invoiceBatch.setCurrentSublistValue({
                                        sublistId: 'item',
                                        fieldId: 'quantity',
                                        value: masterUnitconsumptioRTH
                                    });

                                    invoiceBatch.setCurrentSublistValue({
                                        sublistId: 'item',
                                        fieldId: 'taxcode',
                                        value: 18   // tax code
                                    });
                                    invoiceBatch.setCurrentSublistValue({
                                        sublistId: 'item',
                                        fieldId: 'custcol_emirate',
                                        value: 23  // emirates
                                    });


                                    invoiceBatch.commitLine({
                                        sublistId: 'item'
                                    });

                                }

                            }
                        }

                        // if one month
                        else if (duration == 1 || duration == '1') { // 1 month

                            var monthName = getMonthName(toDateMonth);


                            invoiceBatch.setValue('startdate', format.parse({ value: startDate, type: format.Type.DATE }));
                            invoiceBatch.setValue('enddate', format.parse({ value: endDate, type: format.Type.DATE }));

                            /*   var date1 = format.parse({ value: startDate, type: format.Type.DATE });
                              date1 = new Date(date1);
                              var date2 = format.parse({ value: endDate, type: format.Type.DATE });
                              date2 = new Date(date2);

                              var diffTime = Math.abs(date2 - date1);
                              var diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));

                              var days = parseFloat(diffDays) + parseFloat(1);
   */

                            /*   log.debug({
                                  title: 'days',
                                  details: days
                              }); */

                            // var oneMonthRate = parseFloat(buildingCapacityRate) / parseFloat(yearDays) * parseFloat(monthDays);
                            var oneMonthRate = parseFloat(buildingCapacityRate) / parseFloat(yearDays) * parseFloat(days);
                            oneMonthRate = oneMonthRate.toFixed(2);

                            invoiceBatch.selectNewLine({
                                sublistId: 'item'
                            });

                            invoiceBatch.setCurrentSublistValue({
                                sublistId: 'item',
                                fieldId: 'item',
                                value: capacityItem
                            });

                            // if type RTH
                            if (billingUom == 1 || billingUom == '1') { // trh

                                invoiceBatch.setCurrentSublistValue({
                                    sublistId: 'item',
                                    fieldId: 'units',
                                    value: 7
                                });
                            }
                            // if type KWH
                            else if (billingUom == 2 || billingUom == '2') { // KWH

                                invoiceBatch.setCurrentSublistValue({
                                    sublistId: 'item',
                                    fieldId: 'units',
                                    value: 1
                                });
                            }

                            invoiceBatch.setCurrentSublistValue({
                                sublistId: 'item',
                                fieldId: 'description',
                                value: monthName + '-' + toDateYear
                            });

                            invoiceBatch.setCurrentSublistValue({
                                sublistId: 'item',
                                fieldId: 'rate',
                                value: oneMonthRate
                            });
                            invoiceBatch.setCurrentSublistValue({
                                sublistId: 'item',
                                fieldId: 'quantity',
                                value: masterUnitconsumptioRTH
                            });
                            invoiceBatch.setCurrentSublistValue({
                                sublistId: 'item',
                                fieldId: 'taxcode',
                                value: 18   // tax code
                            });
                            invoiceBatch.setCurrentSublistValue({
                                sublistId: 'item',
                                fieldId: 'custcol_emirate',
                                value: 23  // emirates
                            });

                            invoiceBatch.commitLine({
                                sublistId: 'item'
                            });

                        }
                    }

                    // service item
                    if (serviceItem != null && serviceItem != '') {
                        invoiceBatch.selectNewLine({
                            sublistId: 'item'
                        });

                        invoiceBatch.setCurrentSublistValue({
                            sublistId: 'item',
                            fieldId: 'item',
                            value: serviceItem
                        });
                        invoiceBatch.setCurrentSublistValue({
                            sublistId: 'item',
                            fieldId: 'rate',
                            value: serviceRate
                        });

                        invoiceBatch.setCurrentSublistValue({
                            sublistId: 'item',
                            fieldId: 'taxcode',
                            value: 18   // tax code
                        });
                        invoiceBatch.setCurrentSublistValue({
                            sublistId: 'item',
                            fieldId: 'custcol_emirate',
                            value: 23  // emirates
                        });

                        invoiceBatch.setCurrentSublistValue({
                            sublistId: 'item',
                            fieldId: 'quantity',
                            value: fixedChargeQty
                        });

                        invoiceBatch.commitLine({
                            sublistId: 'item'
                        });

                    }

                    // fixed fee item
                    if (fixedFeeItem != null && fixedFeeItem != '') {
                        invoiceBatch.selectNewLine({
                            sublistId: 'item'
                        });

                        invoiceBatch.setCurrentSublistValue({
                            sublistId: 'item',
                            fieldId: 'item',
                            value: fixedFeeItem
                        });
                        invoiceBatch.setCurrentSublistValue({
                            sublistId: 'item',
                            fieldId: 'rate',
                            value: fixedFeeRate
                        });

                        invoiceBatch.setCurrentSublistValue({
                            sublistId: 'item',
                            fieldId: 'taxcode',
                            value: 18   // tax code
                        });
                        invoiceBatch.setCurrentSublistValue({
                            sublistId: 'item',
                            fieldId: 'custcol_emirate',
                            value: 23  // emirates
                        });

                        invoiceBatch.setCurrentSublistValue({
                            sublistId: 'item',
                            fieldId: 'quantity',
                            value: fixedFeeQty
                        });

                        invoiceBatch.commitLine({
                            sublistId: 'item'
                        });

                    }

                    // late payment Item
                    if (latePaymentAmt != false) {

                        //  var latePayRate = parseFloat(latePaymentAmt) * parseFloat(latePayPercentage) / parseFloat(100);
                        var latePayRate = latePaymentAmt;

                        invoiceBatch.selectNewLine({
                            sublistId: 'item'
                        });

                        invoiceBatch.setCurrentSublistValue({
                            sublistId: 'item',
                            fieldId: 'item',
                            value: latePayItem
                        });
                        invoiceBatch.setCurrentSublistValue({
                            sublistId: 'item',
                            fieldId: 'rate',
                            value: latePayRate
                        });

                        invoiceBatch.setCurrentSublistValue({
                            sublistId: 'item',
                            fieldId: 'taxcode',
                            value: 19   // tax code  OV_OOS
                        });
                        invoiceBatch.setCurrentSublistValue({
                            sublistId: 'item',
                            fieldId: 'custcol_emirate',
                            value: 23  // emirates
                        });

                        invoiceBatch.commitLine({
                            sublistId: 'item'
                        });

                    }

                    var invoiceId = invoiceBatch.save({
                        enableSourcing: true,
                        ignoreMandatoryFields: true
                    });

                    if (invoiceId) {

                        return invoiceId;
                    }

                }
                catch (error) {

                    log.debug('error in create invoice ', JSON.stringify(error));

                }
            }
            // get Batch Data
            function getBatchData(batchId) {

                try {

                    var srch = search.create({
                        type: 'customrecord_az_cms_utilityinvbatch',
                        filters: [['internalid', search.Operator.IS, batchId], 'and',
                            ['isinactive', search.Operator.IS, false]],
                        columns: ['custrecord_az_cms_uib_building', 'custrecord_az_cms_uib_to',
                            'custrecord_az_cms_uib_from'],

                    }).run();

                    var result = srch.getRange(0, 1000);

                    if (result) {

                        var batchData = [];

                        var buildingId = result[0].getValue('custrecord_az_cms_uib_building');
                        var toDate = result[0].getValue('custrecord_az_cms_uib_to');
                        var fromDate = result[0].getValue('custrecord_az_cms_uib_from');

                        batchData.push({
                            buildingId: buildingId,
                            toDate: toDate,
                            fromDate: fromDate
                        });

                        return batchData;

                    }
                    else {
                        return 0;
                    }

                } catch (error) {

                    log.debug({
                        title: 'error in get building Id',
                        details: JSON.stringify(error)
                    })
                }

            }
            // get the to Date num
            function getMonthNo(date) {

                try {

                    var monthNames = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul",
                        "Aug", "Sep", "Oct", "Nov", "Dec"];

                    if (date) {

                        var dateFormat = format.parse({
                            value: date,
                            type: format.Type.DATE
                        });

                        var monthIndex = dateFormat.getMonth();

                        return monthNames[monthIndex];

                    }
                    else {
                        return 0;
                    }


                } catch (error) {

                    log.debug({
                        title: 'error in get month no',
                        details: JSON.stringify(error)
                    });
                }

            }

            // get demand billing periods
            function getDemandPeriods(buildingId) {
                try {

                    var srch = search.create({
                        type: 'customrecord_az_cms_building',
                        filters: [['internalid', search.Operator.IS, buildingId], 'and',
                            ['isinactive', search.Operator.IS, false]],
                        columns: ['custrecord_az_cms_building_demandperiods',
                            'custrecord_az_cms_building_billingdur', 'custrecord_az_cms_building_capacityrate',
                            'custrecord_az_cms_building_utilityaracc', 'custrecord_az_cms_building_billinguom',
                            'custrecord_az_cms_building_latepayment', 'custrecord_az_cms_building_latepercent',
                            'custrecord_az_cms_building_coolingitem', 'custrecord_az_cms_building_coolingrate',
                            'custrecord_az_cms_building_capacityitem', 'custrecord_az_cms_building_capacityrate',
                            'custrecord_az_cms_building_servchrgitem', 'custrecord_az_cms_building_srvschgrate',
                            'custrecord_az_cms_building_utilitysubs', 'custrecord_az_cms_building_utilityclass',
                            'custrecord_az_cms_building_utilityinvtyp', 'custrecord_az_cms_building_utilitylocati',
                            'custrecord_az_cms_building_fxdfeeitem', 'custrecord_az_cms_building_fxdfeerate',
                            'custrecord_az_cms_building_lpf_minimum',//minimum
                            'custrecord_az_cms_building_lpf_median',//maximum
                            'custrecord_az_cms_building_lpf_maximum',//median
                            'custrecord_az_cms_lpf_min_checkbox',
                            'custrecord_az_cms_exclude_from_rsb',
                            'custrecord_azlpf_rsb_fixed_rate',
                            'custrecord_az_cms_lpf_not_applied'
                        ],

                    }).run();

                    var result = srch.getRange(0, 1000);

                    if (result) {

                        var periodsArr = [];
                        var demandPeriods = result[0].getText('custrecord_az_cms_building_demandperiods');
                        var billingDuration = result[0].getValue('custrecord_az_cms_building_billingdur');
                        var buildingCapacityRate = result[0].getValue('custrecord_az_cms_building_capacityrate');
                        var arAccount = result[0].getValue('custrecord_az_cms_building_utilityaracc');
                        var billingUom = result[0].getValue('custrecord_az_cms_building_billinguom');
                        var latePayItem = result[0].getValue('custrecord_az_cms_building_latepayment');
                        var latePayPercentage = result[0].getValue('custrecord_az_cms_building_latepercent');
                        var cooloingItem = result[0].getValue('custrecord_az_cms_building_coolingitem');
                        var cooloingRate = result[0].getValue('custrecord_az_cms_building_coolingrate');
                        var capacityItem = result[0].getValue('custrecord_az_cms_building_capacityitem');
                        var capacityRate = result[0].getValue('custrecord_az_cms_building_capacityrate');
                        var serviceItem = result[0].getValue('custrecord_az_cms_building_servchrgitem');
                        var serviceRate = result[0].getValue('custrecord_az_cms_building_srvschgrate');
                        var utilitySub = result[0].getValue('custrecord_az_cms_building_utilitysubs');
                        var utilityClass = result[0].getValue('custrecord_az_cms_building_utilityclass');
                        var invoiceType = result[0].getValue('custrecord_az_cms_building_utilityinvtyp');
                        var location = result[0].getValue('custrecord_az_cms_building_utilitylocati');
                        var fixedFeeItem = result[0].getValue('custrecord_az_cms_building_fxdfeeitem');
                        var fixedFeeRate = result[0].getValue('custrecord_az_cms_building_fxdfeerate');

                        var latePaymentMinimum = result[0].getValue('custrecord_az_cms_building_lpf_minimum');
                        var latePaymentMedian = result[0].getValue('custrecord_az_cms_building_lpf_median');
                        var latePaymentMaximum = result[0].getValue('custrecord_az_cms_building_lpf_maximum');
                        var latePaymentMinCheck = result[0].getValue('custrecord_az_cms_lpf_min_checkbox');

                        var excludeFromRSB = result[0].getValue('custrecord_az_cms_exclude_from_rsb');
                        var fixedLPFRate = result[0].getValue('custrecord_azlpf_rsb_fixed_rate');
                        var lpfNotApplied = result[0].getValue('custrecord_az_cms_lpf_not_applied');



                        periodsArr.push({
                            demandPeriods: demandPeriods,
                            billingDuration: billingDuration,
                            buildingCapacityRate: buildingCapacityRate,
                            arAccount: arAccount,
                            billingUom: billingUom,
                            latePayItem: latePayItem,
                            latePayPercentage: latePayPercentage,
                            cooloingItem: cooloingItem,
                            cooloingRate: cooloingRate,
                            capacityItem: capacityItem,
                            capacityRate: capacityRate,
                            serviceItem: serviceItem,
                            serviceRate: serviceRate,
                            utilitySub: utilitySub,
                            utilityClass: utilityClass,
                            invoiceType: invoiceType,
                            location: location,
                            fixedFeeItem: fixedFeeItem,
                            fixedFeeRate: fixedFeeRate,

                            latePaymentMaximum:latePaymentMaximum,
                            latePaymentMedian:latePaymentMedian,
                            latePaymentMinimum:latePaymentMinimum,
                            latePaymentMinCheck:latePaymentMinCheck,

                            excludeFromRSB: excludeFromRSB,
                            fixedLPFRate: fixedLPFRate,
                            lpfNotApplied: lpfNotApplied,

                        });

                        return periodsArr;

                    }
                    else {
                        return 0;
                    }

                } catch (error) {

                    log.debug({
                        title: 'error in get demand periods',
                        details: JSON.stringify(error)
                    })
                }
            }

            // get classification
            function getClassification() {
                try {
                    var srch = search.create({
                        type: 'customrecord_az_cms_commpreferences',
                        filters: [['isinactive', search.Operator.IS, false]],
                        columns: ['custrecord_az_cms_config_utilitysubs',
                            'custrecord_az_cms_config_utilityclass',
                            'custrecord_az_cms_config_utilitydprtmt'],

                    }).run();

                    var result = srch.getRange(0, 1000);

                    if (result) {

                        var classifications = [];
                        var subsidiary = result[0].getValue('custrecord_az_cms_config_utilitysubs');
                        var class_ = result[0].getValue('custrecord_az_cms_config_utilityclass');
                        var department = result[0].getValue('custrecord_az_cms_config_utilitydprtmt');

                        classifications.push({
                            subsidiary: subsidiary,
                            class_: class_,
                            department: department
                        });
                        return classifications;
                    }
                    else {
                        return 0;
                    }

                } catch (error) {

                    log.debug({
                        title: 'error in get classifications',
                        details: JSON.stringify(error)
                    });
                }
            }

            // add invoice id
            function updateUtilityConsumption(utilityconsId, invoiceId) {

                try {

                    /*  log.debug({
                         title: 'invoiceId',
                         details: invoiceId
                     });
                     log.debug({
                         title: 'utilityconsId',
                         details: utilityconsId
                     }); */

                    // if array of consumption id not equall null

                    if (utilityconsId != null && utilityconsId != '') {

                        for (var s = 0; s < utilityconsId.length; s++) {

                            var utilRecord = record.load({
                                type: 'customrecord_az_cms_utilitycalculator',
                                id: utilityconsId[s],
                                isDynamic: true
                            });

                            utilRecord.setValue('custrecord_az_cms_uc_invoiceid', invoiceId);

                            utilRecord.save({
                                enableSourcing: true,
                                ignoreMandatoryFields: true
                            });

                        }

                    }
                } catch (error) {

                    log.debug({
                        title: 'error in add inv id',
                        details: error
                    });
                }
            }

            // check leap year
            function days_of_a_year(year) {

                return isLeapYear(year) ? 366 : 365;
            }

            function isLeapYear(year) {
                return year % 400 === 0 || (year % 100 !== 0 && year % 4 === 0);
            }

            // get number of days per month
            function daysInMonth(month, year) {
                return new Date(year, month, 0).getDate();
            }

            // get old invoice from saved search

            function getCustomerBalanceByUnitSavedSearch(customerId, masterUnitId, excludeFromRSB, fixedLPFRate, lpfNotApplied) {
                try {

                    // search for CMS SS Customer Balance by Unit (Utility)  Saved Search
                    var searchForUtilityInvoice = search.load({
                        id: 'customsearch_cms_custbalbyunit_utility'
                    });

                    /*    var unit = search.createFilter({
                           name: 'custbody_az_cms_customerunit',
                           operator: search.Operator.IS,
                           values: unitId
                       }); */

                    var unit = search.createFilter({
                        name: 'custbody_az_cms_unit',
                        operator: search.Operator.IS,
                        values: masterUnitId
                    });

                    var customer = search.createFilter({
                        name: 'entity',
                        operator: search.Operator.IS,
                        values: customerId
                    });

                    searchForUtilityInvoice.filters.push(customer, unit);

                    /*  var savedSearchResult = searchForUtilityInvoice.run().getRange({
                         start: 0,
                         end: 1000
                     }); */

                    var savedSearchResult = getAllResults(searchForUtilityInvoice);
                    log.debug('savedSearchResult.length', savedSearchResult.length);

                    if (savedSearchResult != null && savedSearchResult != '') {

                        var calculatedLPF = 0;
                        var amtRemaining = 0;

                        for (var r = 0; r < savedSearchResult.length; r++) {

                            var lateFe = savedSearchResult[r].getValue({
                                name: "formulanumeric",
                                summary: "SUM"
                            });

                            var minimumLateFe = parseFloat(savedSearchResult[r].getValue(
                                {
                                    name: 'custrecord_az_cms_building_lpf_minimum',
                                    join: 'custbody_az_cms_building',
                                    summary: search.Summary.MAX
                                }));

                            var maximumLateFe = parseFloat(savedSearchResult[r].getValue({
                                name: 'custrecord_az_cms_building_lpf_maximum',
                                join: 'custbody_az_cms_building',
                                summary: search.Summary.MAX
                            }));

                            var medianLateFe = savedSearchResult[r].getValue({
                                name: 'custrecord_az_cms_building_lpf_median',
                                join: 'custbody_az_cms_building',
                                summary: search.Summary.GROUP
                            });

                            var minLateFe = savedSearchResult[r].getValue({
                                name: 'custrecord_az_cms_lpf_min_checkbox',
                                join: 'custbody_az_cms_building',
                                summary: search.Summary.GROUP
                            });
                            log.debug('medianLateFe',medianLateFe);
                            log.debug('maximumLateFe',maximumLateFe);
                            log.debug('minimumLateFe',minimumLateFe);
                            log.debug('minLateFe',minLateFe);



                            calculatedLPF += parseFloat(lateFe);

                            var amtRemai = savedSearchResult[r].getValue({
                                name: "amountremaining",
                                summary: "SUM"
                            });

                            amtRemaining += parseFloat(amtRemai);

                        }

                        var finalLPFAmount = lpfCalculator.calculateLPF({
                            buildingId: '',
                            buildingName: '',
                            amtRemaining: amtRemaining,
                            calculatedLPF: calculatedLPF,
                            excludeFromRSB: excludeFromRSB,
                            fixedLPFRate: fixedLPFRate,
                            minimumLateFe: minimumLateFe,
                            maximumLateFe: maximumLateFe,
                            medianLateFe: medianLateFe,
                            minLateFe: minLateFe,
                            lpfNotApplied: lpfNotApplied
                        });
                        log.debug('finalLPFAmount', finalLPFAmount);


                        var data = {
                            lateFees: finalLPFAmount,
                            amtRemaining: amtRemaining
                        };
                        log.debug('data', data);

                        return data;

                    }
                    else {

                        var data2 = {
                            lateFees: false,
                            amtRemaining: false

                        };

                        return data2;

                    }


                } catch (ex) {
                    log.debug({
                        title: 'error in get old invoice saved search',
                        details: JSON.stringify(ex)
                    });
                }
            }

            // format date  to  1 - Apr - 2021
            function formatDate(date) {
                var monthNames = ["Jan", "Feb", "Mar", "Apr", "May", "Jun",
                    "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

                var day = date.getDate();
                var monthIndex = date.getMonth();
                var month = monthNames[monthIndex];
                var year = date.getFullYear();

                return day + '-' + month + '-' + year;

            }

            function getMonthName(toDateMonth) {

                var monthNames = ["Jan", "Feb", "Mar", "Apr", "May", "Jun",
                    "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

                var month = monthNames[toDateMonth];

                return month;

            }

            // The summarize stage is a serial stage, so this function is invoked only one
            // time.
            function summarize(context) {

                var text = '';
                var totalKeysSaved = 0;
                context.output.iterator().each(function (key, value) {
                    text += (key + ' ' + value + '\n');
                    totalKeysSaved++;
                    return true;
                });

                // update batch invoice status
                var batchRec = record.load({
                    type: 'customrecord_az_cms_utilityinvbatch',
                    id: batch_recid,
                    isDynamic: true,
                });

                batchRec.setValue({
                    fieldId: 'custrecord_az_cms_ucb_invoicestatus',
                    value: 3 // completed
                });

                var id = batchRec.save({
                    enableSourcing: true,
                    ignoreMandatoryFields: true
                });

                // Log details about the total number of pairs saved.
                log.audit({
                    title: 'Unique number of letters used in string',
                    details: totalKeysSaved
                });

            }


        } catch (error) {

            log.debug('error', JSON.stringify(error));
        }

        return {
            getInputData: getInputData,
            map: map,
            reduce: reduce,
            summarize: summarize
        };
    });
