/**
 *@NApiVersion 2.x
 *@NScriptType Suitelet
 */
define(['N/ui/serverWidget', 'N/render', 'N/search', 'N/record', 'N/format'], function (serverWidget, render, s, record, format) {

    function onRequest(context) {
        try {

            if (context.request.method == 'GET') {
                try {

                    var form = serverWidget.createForm({ title: 'Statement of Account' });

                    form.addSubmitButton({
                        label: 'Print'
                    })

                    form.addFieldGroup({
                        id: 'custpage_filterby',
                        label: 'Filter By'
                    });

                    // Building
                    var building = form.addField({
                        id: 'custpage_building',
                        type: serverWidget.FieldType.SELECT,
                        label: 'Building',
                        source: 'customrecord_az_cms_building',
                        container: 'custpage_filterby',
                    });
                    building.isMandatory = true;


                    // master unit
                    var masterUnit = form.addField({
                        id: 'custpage_master_unit',
                        type: serverWidget.FieldType.SELECT,
                        label: 'Master Unit',
                        container: 'custpage_filterby',
                    });
                    masterUnit.isMandatory = true;


                    // customer
                    var customer = form.addField({
                        id: 'custpage_customer',
                        type: serverWidget.FieldType.SELECT,
                        label: 'Customer',
                        container: 'custpage_filterby',
                    });
                    customer.isMandatory = true;

                    // from
                    var from = form.addField({
                        id: 'custpage_from',
                        type: serverWidget.FieldType.DATE,
                        label: 'From',
                        container: 'custpage_filterby',
                    });
                    from.isMandatory = true;

                    // to
                    var to = form.addField({
                        id: 'custpage_to',
                        type: serverWidget.FieldType.DATE,
                        label: 'To',
                        container: 'custpage_filterby',
                    });
                    to.isMandatory = true;

                    form.clientScriptModulePath = './_az_cs_print_soa.js';

                    context.response.writePage(form);

                } catch (errGet) {
                    log.debug('errGet', errGet)
                }
            }


            else if (context.request.method == 'POST') {
                try {

                    var buildingId = context.request.parameters.custpage_building
                    var masterUnitId = context.request.parameters.custpage_master_unit
                    var customerId = context.request.parameters.custpage_customer
                    var fromPara = context.request.parameters.custpage_from
                    var toPara = context.request.parameters.custpage_to

                    var buildingData = getBuildingData(buildingId)
                    var masterUnitData = getMasterUnitData(masterUnitId)
                    var customerUnitData = getCustomerUnitData(customerId, masterUnitId)
                    var customerData = getCustomergData(customerId)

                    var customerBalanceSOAData = getCustomerBalanceSOA(fromPara, customerId, masterUnitId)
                    var customerSOAData = getCustomerSOA(fromPara, toPara, customerId, masterUnitId)
                    var AgingReportData = getAgingReport(buildingId, masterUnitId, customerId)
                    var unappliedPaymentData = getUnappliedPayment(fromPara, toPara, customerId)
                    var PDCDetailsData = getPDCDetailsData(fromPara, toPara, masterUnitId, customerId)
                    var bankAccountData = getBankAccountData(buildingData.bankAccount)

                    var template = getHeader(buildingData, fromPara, toPara)

                    template = getBody(template, masterUnitData, customerUnitData, customerData, customerBalanceSOAData, customerSOAData, AgingReportData, unappliedPaymentData, PDCDetailsData, bankAccountData)

                    finalyPrint(template, context)

                } catch (errPost) {
                    log.debug('errPost', errPost)
                }
            }

        } catch (errOnRequest) {
            log.debug('errOnRequest', errOnRequest)
        }
    }


    // get template
    function getHeader(buildingData, fromPara, toPara) {
        try {
            var template = "";

            template += '<?xml version="1.0" encoding="utf-8"?><!DOCTYPE pdf PUBLIC "-//big.faceless.org//report" "report-1.1.dtd">';
            template += '<pdf>';
            template += '<head>';
            template += '<#assign class = record.class?keep_before(":")?trim>';
            template += '<link name="NotoSans" type="font" subtype="truetype" src="${nsfont.NotoSans_Regular}" src-bold="${nsfont.NotoSans_Bold}" src-italic="${nsfont.NotoSans_Italic}" src-bolditalic="${nsfont.NotoSans_BoldItalic}" bytes="2" />';
            template += '<#if .locale == "zh_CN">';
            template += '<link name="NotoSansCJKsc" type="font" subtype="opentype" src="${nsfont.NotoSansCJKsc_Regular}" src-bold="${nsfont.NotoSansCJKsc_Bold}" bytes="2" />';
            template += '<#elseif .locale == "zh_TW">';
            template += '<link name="NotoSansCJKtc" type="font" subtype="opentype" src="${nsfont.NotoSansCJKtc_Regular}" src-bold="${nsfont.NotoSansCJKtc_Bold}" bytes="2" />';
            template += '<#elseif .locale == "ja_JP">';
            template += '<link name="NotoSansCJKjp" type="font" subtype="opentype" src="${nsfont.NotoSansCJKjp_Regular}" src-bold="${nsfont.NotoSansCJKjp_Bold}" bytes="2" />';
            template += '<#elseif .locale == "ko_KR">';
            template += '<link name="NotoSansCJKkr" type="font" subtype="opentype" src="${nsfont.NotoSansCJKkr_Regular}" src-bold="${nsfont.NotoSansCJKkr_Bold}" bytes="2" />';
            template += '<#elseif .locale == "th_TH">';
            template += '<link name="NotoSansThai" type="font" subtype="opentype" src="${nsfont.NotoSansThai_Regular}" src-bold="${nsfont.NotoSansThai_Bold}" bytes="2" />';
            template += '</#if>';

            template += '<macrolist>';

            template += '<macro id="nlheader">'

            // // table 1
            {
                template += '<table class="header" style="width: 100%;">'

                template += '<tr style="">';
                template += '<td style=""> </td>';
                template += '<td style=""> </td>';
                template += '</tr>';

                template += '<tr style="padding-bottom: 15px;">';
                template += '<td colspan="2" align="left" style="">';
                template += '<img width="60" height="60" alt="FPO lady" src="https://5843142.app.netsuite.com/core/media/media.nl?id=10881&amp;c=5843142&amp;h=Vd1JBvlxH2YZCod8fMwcfeQLLQNVrXTNKyzj71n341nHOiMb&amp;fcts=20210418003016&amp;whence="/>';
                template += '</td>';
                template += '</tr>';

                template += '<tr style="padding-bottom: 3pt;">';
                template += '<td colspan="2" align="right" style="font-size: 13pt; font-weight: bold;">' + buildingData.buildingName + '</td>';
                template += '</tr>';

                template += '<tr style="">';
                template += '<td align="left" style="">P.O.Box 113374,Dubai</td > ';
                template += '<td align="right"><pagenumber/> of <totalpages/></td>';
                template += '</tr>';

                template += '<tr style="">';
                template += '<td align="left" style="">United Arab Emirates</td>';
                template += '<td align="right" style="">Statement as of : ' + fromPara + ' - ' + toPara + '</td>';
                template += '</tr>';

                template += '<tr style="border-bottom: solid; padding-bottom: 5pt;">';
                template += '<td align="left" style=""></td>';
                template += '<td align="right" style=""></td>';
                template += '</tr>';

                template += '</table>'
            }

            template += '</macro>';

            template += '</macrolist>';

            template += "<style type='text/css'> table";
            template += "{     font-family: NotoSansarabic, sans-serif ; ";
            template += "      font-size: 10pt; ";
            template += "      table-layout: fixed; ";
            template += "      } ";
            // template += "      th ";
            // template += "{      font-weight: bold; ";
            // template += "      font-size: 9pt; ";
            // template += "      vertical-align: middle; ";
            // template += "      padding: 5px 6px 3px; ";
            // template += "      background-color: #e3e3e3; ";
            // template += "      color: #000000; ";
            // template += "      } ";
            template += "      td p { align:left; } ";
            template += "      b ";
            template += "{      font-weight: bold; ";
            template += "      color: #000000; ";
            template += "      } ";
            template += "      table.header td ";
            template += "{      padding: 0; ";
            template += "      font-size: 10pt; ";
            template += "      } ";
            template += "      table.footer td ";
            template += "{      padding: 0; ";
            template += "      font-size: 11pt; ";
            template += "      } ";
            template += "      table.itemtable th ";
            template += "{      padding-bottom: 10px; ";
            template += "      padding-top: 10px; ";
            template += "      } ";
            template += "      table.total ";
            template += "{      page-break-inside: avoid; ";
            template += "      } ";
            template += "      tr.totalrow ";
            template += "{      background-color: #e3e3e3; ";
            template += "      line-height: 200%; ";
            template += "      } ";
            template += "      td.totalboxtop ";
            template += "{      font-size: 13pt; ";
            template += "      background-color: #e3e3e3; ";
            template += "      } ";
            template += "      span.title ";
            template += "{      font-size: 29pt; ";
            template += "      } ";
            template += "      span.number ";
            template += "{      font-size: 17pt; ";
            template += "      } ";
            template += "      span.itemname ";
            template += "{      font-weight: bold; ";
            template += "      line-height: 150%; ";
            template += "      } ";
            template += "      hr ";
            template += "{      width: 100%; ";
            template += "      color: #d3d3d3; ";
            template += "      background-color: #d3d3d3; ";
            template += "      height: 1px; ";
            template += "      } ";
            template += "      tr ";
            template += "{     font-size: 11pt; ";
            template += "      } ";
            template += "   </style>";
            template += "</head>";
            template += '<body header="nlheader" header-height="20%" padding="0.5in 0.5in 0.5in 0.5in" size="Letter-LANDSCAPE" style="margin:20px; padding:15px;">';

            return template;

        } catch (errGetHeader) {
            log.debug('errGetHeader', errGetHeader)
        }

    }
    // get body
    function getBody(template, masterUnitData, customerUnitData, customerData, customerBalanceSOAData, customerSOAData, AgingReportData, unappliedPaymentData, PDCDetailsData, bankAccountData) {
        try {


            // // table 1 Statement Of Account  
            {
                template += '<table style="width: 100%;">';

                template += '<tr>';
                template += '<td style=""></td>';
                template += '<td style=""></td>';
                template += '<td style=""></td>';
                template += '<td style=""></td>';
                template += '</tr>';

                template += '<tr>';
                template += '<td colspan="4" align="center" style="font-weight: bold; font-size: 17px; text-decoration: underline;">Statement Of Account</td>';
                template += '</tr>';

                template += '<tr style="font-weight: bold; font-size: 13px;">';
                template += '<td align="left" style="background-color: #4472c4; color: #ffffff; vertical-align: middle; border-right: solid; border-left: solid; border-top: solid;">Customer &amp; Unit Details</td>';
                template += '<td colspan="3" style=""></td>';
                template += '</tr>';

                template += '<tr style="border-top: solid; border-bottom: solid; font-size: 12px;">';
                template += '<td style="background-color: #b4c7e7; font-weight: bold; border-right: solid; border-left: solid;">Primary Owner</td>';
                template += '<td style="border-right: solid;">' + customerData.customerName + '</td>';
                template += '<td style="background-color: #b4c7e7; font-weight: bold; border-right: solid;">Unit Number</td>';
                template += '<td style="border-right: solid;">' + masterUnitData.masterUnitName + '</td>';
                template += '</tr>';

                template += '<tr style="border-bottom: solid; font-size: 12px;">';
                template += '<td style="background-color: #b4c7e7; font-weight: bold; border-right: solid; border-left: solid;">Joint Owner</td>';
                template += '<td style="border-right: solid;">' + customerUnitData.jointOwner + '</td>';
                template += '<td style="background-color: #b4c7e7; font-weight: bold; border-right: solid;">Currency</td>';
                template += '<td style="border-right: solid;">' + customerData.currency + '</td>';
                template += '</tr>';

                template += '</table>';
            }

            // // table 2 Customers SOA
            {
                template += '<table style="width: 100%; margin-top: 10px;">';

                template += '<thead>';

                template += '<tr>';
                // template += '<td style="width: 3%;"></td>';
                template += '<td style=""></td>';
                template += '<td style="width: 10%;"></td>';
                template += '<td style="width: 8%;"></td>';
                template += '<td style="width: 7%;"></td>';
                template += '<td style="width: 7%;"></td>';
                template += '<td style="width: 19%;"></td>';
                template += '<td style=""></td>';
                template += '<td style=""></td>';
                template += '<td style=""></td>';
                template += '<td style="width: 12%;"></td>';
                template += '</tr>';

                template += '<tr style="border-top: 1px solid; border-bottom: 1px solid; background-color: #a5a5a5; font-weight: bold; font-size: 11px;">';
                // template += '<td align="center" style="color: #ffffff; vertical-align: middle; border-right: 1px solid; border-left: 1px solid;">#</td>';
                template += '<td align="center" style="color: #ffffff; vertical-align: middle; border-right: 1px solid; border-left: 1px solid;">Document No</td>';
                template += '<td align="center" style="color: #ffffff; vertical-align: middle; border-right: 1px solid;">Doc Type</td>';
                template += '<td align="center" style="color: #ffffff; vertical-align: middle; border-right: 1px solid;">Invoice Type</td>';
                template += '<td align="center" style="color: #ffffff; vertical-align: middle; border-right: 1px solid;">Doc Date</td>';
                template += '<td align="center" style="color: #ffffff; vertical-align: middle; border-right: 1px solid;">Due Date</td>';
                template += '<td align="center" style="color: #ffffff; vertical-align: middle; border-right: 1px solid;">Description</td>';
                template += '<td align="center" style="color: #ffffff; vertical-align: middle; border-right: 1px solid;">Debit</td>';
                template += '<td align="center" style="color: #ffffff; vertical-align: middle; border-right: 1px solid;">Credit</td>';
                template += '<td align="center" style="color: #ffffff; vertical-align: middle; border-right: 1px solid;">Balance</td>';
                template += '<td align="center" style="color: #ffffff; vertical-align: middle; border-right: 1px solid;">Receipt #</td>';
                template += '</tr>';

                template += '</thead >';

                // first row
                template += '<tr style="border-bottom: 1px solid; font-size: 10px;">';
                // template += '<td align="center" style="vertical-align: middle; border-right: 1px solid; border-left: 1px solid;">1</td>';
                template += '<td align="center" style="vertical-align: middle; border-right: 1px solid; border-left: 1px solid;"></td>';
                template += '<td align="center" style="vertical-align: middle; border-right: 1px solid;"></td>';
                template += '<td align="center" style="vertical-align: middle; border-right: 1px solid;"></td>';
                template += '<td align="center" style="vertical-align: middle; border-right: 1px solid;"></td>';
                template += '<td align="center" style="vertical-align: middle; border-right: 1px solid;"></td>';
                template += '<td align="center" style="vertical-align: middle; border-right: 1px solid;">Opening Balance</td>';
                template += '<td align="center" style="vertical-align: middle; border-right: 1px solid;"></td>';
                template += '<td align="center" style="vertical-align: middle; border-right: 1px solid;"></td>';
                template += '<td align="right" style="vertical-align: middle; border-right: 1px solid;">' + numberWithCommas(customerBalanceSOAData.totalBalance.toFixed(2)) + '</td>';
                template += '<td align="center" style="vertical-align: middle; border-right: 1px solid;"></td>';
                template += '</tr>';

                var totalBalance = 0;
                var acumBalance = 0;
                // rest of rows
                for (i = 0; i < customerSOAData.length; i++) {

                    template += '<tr style="border-bottom: 1px solid; font-size: 10px;">';
                    // template += '<td align="center" style="vertical-align: middle; border-right: 1px solid; border-left: 1px solid;">' + parseFloat(i + 2) + '</td>';
                    template += '<td align="center" style="vertical-align: middle; border-right: 1px solid; border-left: 1px solid;">' + customerSOAData[i].documnetNO + '</td>';
                    template += '<td align="center" style="vertical-align: middle; border-right: 1px solid;">' + customerSOAData[i].type + '</td>';
                    template += '<td align="center" style="vertical-align: middle; border-right: 1px solid;">' + customerSOAData[i].invoiceType + '</td>';
                    template += '<td align="left" style="vertical-align: middle; border-right: 1px solid;">' + customerSOAData[i].date + '</td>';
                    template += '<td align="left" style="vertical-align: middle; border-right: 1px solid;">' + customerSOAData[i].dueDate + '</td>';
                    template += '<td align="center" style="vertical-align: middle; border-right: 1px solid;">' + customerSOAData[i].memo + '</td>';
                    template += '<td align="right" style="vertical-align: middle; border-right: 1px solid;">' + numberWithCommas(customerSOAData[i].debit) + '</td>';
                    template += '<td align="right" style="vertical-align: middle; border-right: 1px solid;">' + numberWithCommas(customerSOAData[i].credit) + '</td>';
                    if (i == 0) {
                        acumBalance += parseFloat(customerSOAData[i].balance) + parseFloat(customerBalanceSOAData.totalBalance)
                        template += '<td align="right" style="vertical-align: middle; border-right: 1px solid;">' + numberWithCommas(acumBalance.toFixed(2)) + '</td>';
                    } else {
                        acumBalance += parseFloat(customerSOAData[i].balance);
                        template += '<td align="right" style="vertical-align: middle; border-right: 1px solid;">' + numberWithCommas(acumBalance.toFixed(2)) + '</td>';
                    }
                    template += '<td align="center" style="vertical-align: middle; border-right: 1px solid;">' + customerSOAData[i].receipt + '</td>';
                    template += '</tr>';

                    // totalBalance += parseFloat(customerSOAData[i].balance)
                }

                // template += '<tr style="font-weight: bold; font-size: 11px;">';
                // template += '<td colspan="7" align="center" style="border-right: solid;"></td>';
                // template += '<td align="center" style="vertical-align: middle; border-right: solid; border-bottom: solid;">Total :</td>';
                // template += '<td align="center" style="vertical-align: middle; border-right: solid; border-bottom: solid;">' + numberWithCommas((totalBalance + customerBalanceSOAData.totalBalance).toFixed(2)) + '</td>';
                // template += '<td align="center" style="vertical-align: middle;"></td>';
                // template += '</tr>';

                template += '</table>';
            }

            // table 3 Aging Report 
            {
                template += '<table style="width: 100%; margin-top: 10px;">';

                template += '<tr>';
                template += '<td style=""></td>';
                template += '<td style=""></td>';
                template += '<td style=""></td>';
                template += '<td style=""></td>';
                template += '<td style=""></td>';
                template += '<td style=""></td>';
                template += '</tr>';

                template += '<tr style="border-top: 1px solid; border-bottom: 1px solid; background-color: #a5a5a5; font-weight: bold; font-size: 11px;">';
                template += '<td align="center" style="color: #ffffff; vertical-align: middle; border-right: 1px solid; border-left: 1px solid;">Current</td>';
                template += '<td align="center" style="color: #ffffff; vertical-align: middle; border-right: 1px solid;">1-30 Days</td>';
                template += '<td align="center" style="color: #ffffff; vertical-align: middle; border-right: 1px solid;">31-60 Days</td>';
                template += '<td align="center" style="color: #ffffff; vertical-align: middle; border-right: 1px solid;">61-90 Days</td>';
                template += '<td align="center" style="color: #ffffff; vertical-align: middle; border-right: 1px solid;">Over 90 Days</td>';
                template += '<td align="center" style="color: #ffffff; vertical-align: middle; border-right: 1px solid;">Amount Due</td > ';
                template += '</tr>';

                template += '<tr style="border-bottom: 1px solid; font-size: 10px;">';
                template += '<td align="center" style="vertical-align: middle; border-right: 1px solid; border-left: 1px solid;">' + numberWithCommas(AgingReportData.totalNotDue.toFixed(2)) + '</td>';
                template += '<td align="center" style="vertical-align: middle; border-right: 1px solid;">' + numberWithCommas(AgingReportData.total30Days.toFixed(2)) + '</td>';
                template += '<td align="center" style="vertical-align: middle; border-right: 1px solid;">' + numberWithCommas(AgingReportData.total60Days.toFixed(2)) + '</td>';
                template += '<td align="center" style="vertical-align: middle; border-right: 1px solid;">' + numberWithCommas(AgingReportData.total90Days.toFixed(2)) + '</td>';
                template += '<td align="center" style="vertical-align: middle; border-right: 1px solid;">' + numberWithCommas(AgingReportData.total180Days.toFixed(2)) + '</td>';
                template += '<td align="center" style="vertical-align: middle; border-right: 1px solid;">' + numberWithCommas(AgingReportData.totalAmounts.toFixed(2)) + '</td>';
                template += '</tr>';

                template += '</table>';
            }

            // // table 4 Unapplied payments
            {
                template += '<table style="width: 100%; margin-top: 10px;">';

                template += '<tr>';
                template += '<td style=""></td>';
                template += '<td style=""></td>';
                template += '<td style=""></td>';
                template += '<td style=""></td>';
                template += '</tr>';

                template += '<tr style="border-top: 1px solid; border-bottom: 1px solid; background-color: #a5a5a5; font-weight: bold; font-size: 14px;">';
                template += '<td colspan="4" align="left" style="color: #ffffff; vertical-align: middle; border-right: 1px solid; border-left: 1px solid;">Unapplied Payments</td>';
                template += '</tr>';

                template += '<tr style="border-bottom: 1px solid; background-color: #a5a5a5; font-weight: bold; font-size: 11px;">';
                template += '<td align="center" style="color: #ffffff; vertical-align: middle; border-right: 1px solid; border-left: 1px solid;">Date</td>';
                template += '<td align="center" style="color: #ffffff; vertical-align: middle; border-right: 1px solid;">Document Type</td>';
                template += '<td align="center" style="color: #ffffff; vertical-align: middle; border-right: 1px solid;">Payment Reference</td>';
                template += '<td align="center" style="color: #ffffff; vertical-align: middle; border-right: 1px solid;">Unapplied Amount</td>';
                template += '</tr>';

                var totalAmountForUnapp = 0;

                for (g = 0; g < unappliedPaymentData.length; g++) {

                    template += '<tr style="border-bottom: 1px solid; font-size: 10px;">';
                    template += '<td align="left" style="vertical-align: middle; border-right: 1px solid; border-left: 1px solid;">' + unappliedPaymentData[g].date + '</td>';
                    template += '<td align="center" style="vertical-align: middle; border-right: 1px solid;">' + unappliedPaymentData[g].type + '</td>';
                    template += '<td align="center" style="vertical-align: middle; border-right: 1px solid;">' + unappliedPaymentData[g].documnetNO + '</td>';
                    template += '<td align="right" style="vertical-align: middle; border-right: 1px solid;">' + numberWithCommas(unappliedPaymentData[g].amount) + '</td>';
                    template += '</tr>';

                    totalAmountForUnapp += parseFloat(unappliedPaymentData[g].amount)

                }

                template += '<tr style="font-weight: bold; font-size: 11px;">';
                template += '<td colspan="2" align="center" style="border-right: solid;"></td>';
                template += '<td align="center" style="vertical-align: middle; border-right: solid; border-bottom: solid;">Total :</td>';
                template += '<td align="center" style="vertical-align: middle; border-right: solid; border-bottom: solid;">' + numberWithCommas((totalAmountForUnapp).toFixed(2)) + '</td>';
                template += '</tr>';

                template += '</table>';
            }

            // table 5 PDC Details
            {
                template += '<table style="width: 100%; margin-top: 10px;">';

                template += '<tr>';
                template += '<td style="width: 35%;"></td>';
                template += '<td style=""></td>';
                template += '<td style=""></td>';
                template += '<td style=""></td>';
                template += '</tr>';

                template += '<tr style="border-top: 1px solid; border-bottom: 1px solid; background-color: #a5a5a5; font-weight: bold; font-size: 14px;">';
                template += '<td colspan="4" align="left" style="color: #ffffff; vertical-align: middle; border-right: 1px solid; border-left: 1px solid;">Post Dated Cheques Details</td>';
                template += '</tr>';

                for (z = 0; z < PDCDetailsData.length; z++) {

                    template += '<tr style="border-bottom: 1px solid; font-size: 12px;">';
                    template += '<td align="center" style="vertical-align: middle; border-right: 1px solid; border-left: 1px solid;">Payment Reference: ' + PDCDetailsData[z].docNumber + '</td>';
                    template += '<td align="center" style="vertical-align: middle; border-right: 1px solid;">Cheque No: ' + PDCDetailsData[z].chequeNO + '</td>';
                    template += '<td align="center" style="vertical-align: middle; border-right: 1px solid;">Cheque date: ' + PDCDetailsData[z].chequeDate + '</td>';
                    template += '<td align="center" style="vertical-align: middle; border-right: 1px solid;">Amount: ' + numberWithCommas(PDCDetailsData[z].amount) + '</td>';
                    template += '</tr>';

                }

                template += '</table>';

                template += '<pbr/>';
            }

            // // table 6 bank account
            {
                template += '<table style="width: 70%; margin-top: 10px;">';

                template += '<tr>';
                template += '<td style=""></td>';
                template += '<td style=""></td>';
                template += '</tr>';

                template += '<tr>';
                template += '<td colspan="2" style="">Owner Association Bank Details are: </td>';
                template += '</tr>';

                template += '<tr style="border-top: solid; border-bottom: solid;">';
                template += '<td align="left" style="background-color: #a5a5a5; color: #ffffff; vertical-align: middle; border-right: solid; border-left: solid;">Beneficiary Name:</td>';
                template += '<td align="left" style="vertical-align: middle; border-right: 1px solid;">' + bankAccountData.acctName + '</td>';
                template += '</tr>';

                template += '<tr style="border-bottom: solid;">';
                template += '<td align="left" style="background-color: #a5a5a5; color: #ffffff; vertical-align: middle; border-right: solid; border-left: solid;">Beneficiary Bank:</td>';
                template += '<td align="left" style="vertical-align: middle; border-right: 1px solid;">' + bankAccountData.bankName + '</td>';
                template += '</tr>';

                template += '<tr style="border-bottom: solid;">';
                template += '<td align="left" style="background-color: #a5a5a5; color: #ffffff; vertical-align: middle; border-right: solid; border-left: solid;">Branch</td>';
                template += '<td align="left" style="vertical-align: middle; border-right: 1px solid;">' + bankAccountData.bankBranch + '</td>';
                template += '</tr>';

                template += '<tr style="border-bottom: solid;">';
                template += '<td align="left" style="background-color: #a5a5a5; color: #ffffff; vertical-align: middle; border-right: solid; border-left: solid;">Beneficiary No</td>';
                template += '<td align="left" style="vertical-align: middle; border-right: 1px solid;">' + bankAccountData.bankNumber + '</td>';
                template += '</tr>';

                template += '<tr style="border-bottom: solid;">';
                template += '<td align="left" style="background-color: #a5a5a5; color: #ffffff; vertical-align: middle; border-right: solid; border-left: solid;">IBAN</td>';
                template += '<td align="left" style="vertical-align: middle; border-right: 1px solid;">' + bankAccountData.iban + '</td>';
                template += '</tr>';

                template += '<tr style="border-bottom: solid;">';
                template += '<td align="left" style="background-color: #a5a5a5; color: #ffffff; vertical-align: middle; border-right: solid; border-left: solid;">Swift Code</td>';
                template += '<td align="left" style="vertical-align: middle; border-right: 1px solid;">' + bankAccountData.swiftCode + '</td>';
                template += '</tr>';

                template += '<tr style="border-bottom: solid;">';
                template += '<td colspan="2" align="left" style="background-color: #a5a5a5; color: #ffffff; vertical-align: middle; border-right: solid; border-left: solid;">Payment can made either through cheque or via wire transfer as per details mentioned above.</td>';
                template += '</tr>';

                template += '<tr style="border-bottom: solid;">';
                template += '<td colspan="2" align="left" style="vertical-align: middle; border-right: solid; border-left: solid;">Unit No  ' + masterUnitData.masterUnitName + ' and Owner Name ' + customerData.customerName + '</td>';
                template += '</tr>';

                // // // static data
                template += '<tr style="padding-top: 30pt;">';
                template += '<td colspan="2" align="left" style="vertical-align: middle; font-weight: bold;">Payment Mode</td>';
                template += '</tr>';

                template += '<tr style="">';
                template += '<td colspan="2" align="left" style="vertical-align: middle; font-weight: bold;">ONLINE:</td>';
                template += '</tr>';

                template += '<tr style="">';
                template += '<td colspan="2" align="left" style="vertical-align: middle;">Now you can pay through our portal https://customer.deyaar.ae or Mollak portal.</td>';
                template += '</tr>';

                template += '<tr style="">';
                template += '<td colspan="2" align="left" style="vertical-align: middle; font-weight: bold;">BANK TRANSFER:</td>';
                template += '</tr>';

                template += '<tr style="">';
                template += '<td colspan="2" align="left" style="vertical-align: middle;">Please send your remittance to the bank details mentioned in the invoice.</td>';
                template += '</tr>';

                template += '<tr style="">';
                template += '<td colspan="2" align="left" style="vertical-align: middle; font-weight: bold;">CHEQUE:</td>';
                template += '</tr>';

                template += '<tr style="">';
                template += '<td colspan="2" align="left" style="vertical-align: middle;">Issue as per the beneficiary information mentioned in the Invoice</td>';
                template += '</tr>';

                template += '<tr style="">';
                template += '<td colspan="2" align="left" style="vertical-align: middle;"></td>';
                template += '</tr>';

                template += '<tr style="">';
                template += '<td colspan="2" align="left" style="vertical-align: middle;">1. Please email us the bank transfer copy or cheque deposit proof to collections@deyaar.ae</td>';
                template += '</tr>';

                template += '<tr style="">';
                template += '<td colspan="2" align="left" style="vertical-align: middle;">2. Please pay your invoice amount on or before the due date to avoid a legal notice/further action.</td>';
                template += '</tr>';

                template += '<tr style="">';
                template += '<td colspan="2" align="left" style="vertical-align: middle;">3. Please examine your statement and notify us of any discrepancy.</td>';
                template += '</tr>';

                template += '<tr style="">';
                template += '<td colspan="2" align="left" style="vertical-align: middle;">4. This is a computer generated invoice and does not require signature.</td>';
                template += '</tr>';

                template += '<tr style="">';
                template += '<td colspan="2" align="left" style="vertical-align: middle;">5. Receipts are subject to clearance of cheque.</td>';
                template += '</tr>';

                template += '</table>';
            }

            return template;

        } catch (errGetBody) {
            log.debug('errGetBody', errGetBody)
        }
    }


    // finaly print
    function finalyPrint(template, context) {
        try {
            template = template + '</body>'
            template = template + '</pdf>'

            var renderer = render.create();

            renderer.templateContent = template;
            var xml = renderer.renderAsString();

            var pdfFile = render.xmlToPdf({
                xmlString: xml
            });

            context.response.writeFile({
                file: pdfFile,
                isInline: true
            });
        } catch (errFinalyPrint) {
            log.debug('errFinalyPrint', errFinalyPrint)
        }
    }

    function getBuildingData(buildingId) {
        try {

            var search = s.create({
                type: 'customrecord_az_cms_building',
                columns: ['name', 'custrecord_az_cms_building_bankaccount'],
                filters: ['internalid', s.Operator.IS, buildingId]
            }).run();

            var searchResult = search.getRange(0, 1000);
            if (searchResult != null && searchResult != '') {

                var buildingName = searchResult[0].getValue('name');
                var bankAccount = searchResult[0].getValue('custrecord_az_cms_building_bankaccount');

                return { 'buildingName': buildingName, 'bankAccount': bankAccount }

            } else {
                return { 'buildingName': '', 'bankAccount': '' }
            }

        } catch (errGetBuildingData) {
            log.debug('errGetBuildingData', errGetBuildingData)
        }
    }

    function getMasterUnitData(masterUnitId) {
        try {

            var search = s.create({
                type: 'customrecord_az_cms_unit',
                columns: ['name', 'custrecord_az_cms_unit_dldarea'],
                filters: ['internalid', s.Operator.IS, masterUnitId]
            }).run();

            var searchResult = search.getRange(0, 1000);
            if (searchResult != null && searchResult != '') {

                var masterUnitName = searchResult[0].getValue('name');
                var dldArea = searchResult[0].getValue('custrecord_az_cms_unit_dldarea');

                return { 'masterUnitName': masterUnitName, 'dldArea': dldArea }

            } else {
                return { 'masterUnitName': '', 'dldArea': '' }
            }

        } catch (errGetMasterUnitData) {
            log.debug('errGetMasterUnitData', errGetMasterUnitData)
        }
    }

    function getCustomerUnitData(customerId, masterUnitId) {
        try {

            var search = s.create({
                type: 'customrecord_az_cms_customerunit',
                columns: ['custrecord_az_cms_cu_jointowners'],
                filters: [['custrecord_az_cms_cu_customer', s.Operator.IS, customerId], 'and', ['custrecord_az_cms_cu_unit', s.Operator.IS, masterUnitId]]
            }).run();

            var searchResult = search.getRange(0, 1000);
            if (searchResult != null && searchResult != '') {

                var jointOwner = searchResult[0].getValue('custrecord_az_cms_cu_jointowners');

                return { 'jointOwner': jointOwner }

            } else {
                return { 'jointOwner': '' }
            }

        } catch (errGetCustomerUnitData) {
            log.debug('errGetCustomerUnitData', errGetCustomerUnitData)
        }
    }

    function getCustomergData(customerId) {
        try {

            var search = s.create({
                type: 'customer',
                columns: ['companyname', 'currency'],
                filters: ['internalid', s.Operator.IS, customerId]
            }).run();

            var searchResult = search.getRange(0, 1000);
            if (searchResult != null && searchResult != '') {

                var customerName = searchResult[0].getValue('companyname');
                var currency = searchResult[0].getText('currency');

                return { 'customerName': customerName, 'currency': currency }

            } else {
                return { 'customerName': '', 'currency': '' }
            }

        } catch (errGetCustomergData) {
            log.debug('errGetCustomergData', errGetCustomergData)
        }
    }

    function getCustomerBalanceSOA(fromPara, customerId, masterUnitId) {
        try {

            var formatFromPara = format.format({
                value: fromPara,
                type: format.Type.DATE
            });

            var totalBalance = 0;

            var customerBalanceSOAData = s.load({
                id: 'customsearch2214'
            })

            customerBalanceSOAData.filters.push(s.createFilter({
                "name": "entity",
                "operator": s.Operator.IS,
                "values": customerId
            }));

            customerBalanceSOAData.filters.push(s.createFilter({
                name: "internalid",
                join: "CUSTBODY_AZ_CMS_UNIT",
                "operator": s.Operator.IS,
                "values": masterUnitId
            }));

            customerBalanceSOAData.filters.push(s.createFilter({
                name: "trandate",
                sort: s.Sort.ASC,
                "operator": s.Operator.BEFORE,
                "values": formatFromPara
            }));

            var searchResult = getAllData(customerBalanceSOAData);

            if (searchResult != null && searchResult != '') {

                for (row = 0; row < searchResult.length; row++) {

                    var balance = searchResult[row].getValue({ name: "formulacurrency", formula: "CASE WHEN {amount} < 0 THEN {amountremaining}*-1 ELSE {amountremaining} END" })

                    totalBalance += parseFloat(balance)
                }

            }

            return {
                'totalBalance': totalBalance,
            }

        } catch (errGetCustomerBalanceSOA) {
            log.debug('errGetCustomerBalanceSOA', errGetCustomerBalanceSOA)
        }
    }

    function getCustomerSOA(fromPara, toPara, customerId, masterUnitId) {
        try {

            var arr = [];

            var formatFromPara = format.format({
                value: fromPara,
                type: format.Type.DATE
            });

            var formatToPara = format.format({
                value: toPara,
                type: format.Type.DATE
            });

            var customerSOAData = s.load({
                id: 'customsearch2214'
            })

            customerSOAData.filters.push(s.createFilter({
                "name": "entity",
                "operator": s.Operator.IS,
                "values": customerId
            }));

            customerSOAData.filters.push(s.createFilter({
                name: "internalid",
                join: "CUSTBODY_AZ_CMS_UNIT",
                "operator": s.Operator.IS,
                "values": masterUnitId
            }));

            customerSOAData.filters.push(s.createFilter({
                name: "trandate",
                sort: s.Sort.ASC,
                "operator": s.Operator.ONORAFTER,
                "values": formatFromPara
            }));

            customerSOAData.filters.push(s.createFilter({
                name: "trandate",
                sort: s.Sort.ASC,
                "operator": s.Operator.ONORBEFORE,
                "values": formatToPara
            }));

            var searchResult = getAllData(customerSOAData);

            if (searchResult != null && searchResult != '') {

                for (row = 0; row < searchResult.length; row++) {

                    var documnetNO = searchResult[row].getValue({ name: "tranid" })
                    var type = searchResult[row].getText({ name: "type" })
                    var invoiceType = searchResult[row].getText({ name: "custbody_az_cms_invoicetype" })
                    var date = searchResult[row].getValue({ name: "trandate", sort: s.Sort.ASC })
                    var dueDate = searchResult[row].getValue({ name: "duedate" })
                    var memo = searchResult[row].getValue({ name: "memomain" })
                    var debit = searchResult[row].getValue(searchResult[row].columns[9])
                    var credit = searchResult[row].getValue(searchResult[row].columns[10])
                    var balance = searchResult[row].getValue(searchResult[row].columns[11])
                    var receipt = searchResult[row].getValue({ name: "tranid", join: "applyingTransaction" })

                    arr.push({
                        'documnetNO': documnetNO,
                        'type': type,
                        'invoiceType': invoiceType,
                        'date': date,
                        'dueDate': dueDate,
                        'memo': memo,
                        'debit': cehckAmount(debit),
                        'credit': cehckAmount(credit),
                        'balance': cehckAmount(balance),
                        'receipt': receipt,
                    })
                }

            }

            var newArra = sumNoDuplicates(arr, 'documnetNO')

            return newArra;

        } catch (errGetCustomerSOA) {
            log.debug('errGetCustomerSOA', errGetCustomerSOA)
        }
    }

    function getAgingReport(buildingId, masterUnitId, customerId) {
        try {

            var totalNotDue = 0;
            var total30Days = 0;
            var total60Days = 0;
            var total90Days = 0;
            var total180Days = 0;

            var agingReportData = s.load({
                id: 'customsearch2227'
            })

            agingReportData.filters.push(s.createFilter({
                "name": "custbody_az_cms_building",
                "operator": s.Operator.IS,
                "values": buildingId
            }));

            agingReportData.filters.push(s.createFilter({
                "name": "custbody_az_cms_unit",
                "operator": s.Operator.IS,
                "values": masterUnitId
            }));

            agingReportData.filters.push(s.createFilter({
                name: "internalid",
                join: "customer",
                "operator": s.Operator.IS,
                "values": customerId
            }));

            var searchResult = getAllData(agingReportData);

            if (searchResult != null && searchResult != '') {

                for (row = 0; row < searchResult.length; row++) {

                    var notDue = searchResult[row].getValue(searchResult[row].columns[24])
                    var _30Days = searchResult[row].getValue(searchResult[row].columns[25])
                    var _60Days = searchResult[row].getValue(searchResult[row].columns[26])
                    var _90Days = searchResult[row].getValue(searchResult[row].columns[27])
                    var _180Days = searchResult[row].getValue(searchResult[row].columns[28])
                    var _210Days = searchResult[row].getValue(searchResult[row].columns[29])
                    var _365Days = searchResult[row].getValue(searchResult[row].columns[30])
                    var _365PlusDays = searchResult[row].getValue(searchResult[row].columns[31])

                    var totalPlus90 = parseFloat(_180Days) + parseFloat(_210Days) + parseFloat(_365Days) + parseFloat(_365PlusDays)

                    totalNotDue += parseFloat(notDue)
                    total30Days += parseFloat(_30Days)
                    total60Days += parseFloat(_60Days)
                    total90Days += parseFloat(_90Days)
                    total180Days += parseFloat(totalPlus90)

                }


            }

            var totalAmounts = totalNotDue + total30Days + total60Days + total90Days + total180Days;

            return {
                'totalNotDue': totalNotDue,
                'total30Days': total30Days,
                'total60Days': total60Days,
                'total90Days': total90Days,
                'total180Days': total180Days,
                'totalAmounts': totalAmounts
            }

        } catch (errGetAgingReport) {
            log.debug('errGetAgingReport', errGetAgingReport)
        }
    }

    function getUnappliedPayment(fromPara, toPara, customerId) {
        try {

            var arr = [];

            var formatFromPara = format.format({
                value: fromPara,
                type: format.Type.DATE
            });

            var formatToPara = format.format({
                value: toPara,
                type: format.Type.DATE
            });

            var unappliedPaymentData = s.load({
                id: 'customsearch2215'
            })

            unappliedPaymentData.filters.push(s.createFilter({
                "name": "entity",
                "operator": s.Operator.IS,
                "values": customerId
            }));

            unappliedPaymentData.filters.push(s.createFilter({
                name: "trandate",
                sort: s.Sort.ASC,
                "operator": s.Operator.ONORAFTER,
                "values": formatFromPara
            }));

            unappliedPaymentData.filters.push(s.createFilter({
                name: "trandate",
                sort: s.Sort.ASC,
                "operator": s.Operator.ONORBEFORE,
                "values": formatToPara
            }));

            var searchResult = getAllData(unappliedPaymentData);

            if (searchResult != null && searchResult != '') {

                for (row = 0; row < searchResult.length; row++) {

                    var date = searchResult[row].getValue({ name: "trandate", sort: s.Sort.ASC })
                    var type = searchResult[row].getText({ name: "type" })
                    var documnetNO = searchResult[row].getValue({ name: "tranid" })
                    var amount = searchResult[row].getValue({
                        name: "formulacurrency",
                        formula: "CASE WHEN {type} != 'Payment' THEN {totalamount}*-1 ELSE {amountremaining} END",
                    })

                    arr.push({
                        'date': date,
                        'type': type,
                        'documnetNO': documnetNO,
                        'amount': cehckAmount(amount),
                    })
                }

            }

            var newArr = removeDuplicates(arr, 'documnetNO')

            return newArr;

        } catch (errGetUnappliedPayment) {
            log.debug('errGetUnappliedPayment', errGetUnappliedPayment)
        }
    }

    function getPDCDetailsData(fromPara, toPara, masterUnitId, customerId) {
        try {

            var arr = [];

            var formatFromPara = format.format({
                value: fromPara,
                type: format.Type.DATE
            });

            var formatToPara = format.format({
                value: toPara,
                type: format.Type.DATE
            });

            var PDCDeatilsData = s.load({
                id: 'customsearch2216'
            })

            PDCDeatilsData.filters.push(s.createFilter({
                "name": "entity",
                "operator": s.Operator.IS,
                "values": customerId
            }));

            PDCDeatilsData.filters.push(s.createFilter({
                name: "custbody_az_cms_unit",
                "operator": s.Operator.IS,
                "values": masterUnitId
            }));

            // PDCDeatilsData.filters.push(s.createFilter({
            //     name: "custbody_az_cms_maturitydate",
            //     "operator": s.Operator.ONORAFTER,
            //     "values": formatFromPara
            // }));

            // PDCDeatilsData.filters.push(s.createFilter({
            //     name: "custbody_az_cms_maturitydate",
            //     "operator": s.Operator.ONORBEFORE,
            //     "values": formatToPara
            // }));

            var searchResult = getAllData(PDCDeatilsData);

            if (searchResult != null && searchResult != '') {

                for (row = 0; row < searchResult.length; row++) {

                    var docNumber = searchResult[row].getValue({ name: "tranid" })
                    var chequeNO = searchResult[row].getValue({ name: "otherrefnum" })
                    var chequeDate = searchResult[row].getValue({
                        name: "trandate",
                        sort: s.Sort.ASC,
                    })
                    var amount = searchResult[row].getValue({ name: "amount" })

                    arr.push({
                        'docNumber': docNumber,
                        'chequeNO': chequeNO,
                        'chequeDate': chequeDate,
                        'amount': cehckAmount(amount),
                    })
                }

            }

            return arr;

        } catch (errGetPDCDetailsData) {
            log.debug('errGetPDCDetailsData', errGetPDCDetailsData)
        }
    }


    function getBankAccountData(bankAccount) {
        try {

            if (bankAccount) {

                var bankAccountRecord = record.load({
                    type: 'account',
                    id: bankAccount
                })

                var acctName = bankAccountRecord.getValue('acctname');
                var bankName = bankAccountRecord.getValue('custrecord_az_deyaar_acc_bankname');
                var bankBranch = bankAccountRecord.getValue('custrecord_az_deyaar_acc_bankbranch');
                var bankNumber = bankAccountRecord.getValue('custrecord_az_deyaar_acc_banknumber');
                var iban = bankAccountRecord.getValue('custrecord_az_deyaar_acc_iban');
                var swiftCode = bankAccountRecord.getValue('custrecord_az_deyaar_acc_swiftcode');

                return {
                    'acctName': acctName,
                    'bankName': bankName,
                    'bankBranch': bankBranch,
                    'bankNumber': bankNumber,
                    'iban': iban,
                    'swiftCode': swiftCode
                }

            } else {
                return {
                    'acctName': '',
                    'bankName': '',
                    'bankBranch': '',
                    'bankNumber': '',
                    'iban': '',
                    'swiftCode': ''
                }
            }

        } catch (errGetBankAccountData) {
            log.debug('errGetBankAccountData'.errGetBankAccountData)
        }
    }



    function cehckAmount(amount) {
        try {
            if (!amount || amount == 0) {
                amount = 0.00;
            } else if (amount < 1 && amount > 0) {
                amount = '0' + amount
            }

            return amount;
        } catch (errCheckAmount) {
            log.debug('errCheckAmount', errCheckAmount)
        }
    }


    function numberWithCommas(x) {
        if (x != null && x != "") {
            if (x) {
                return x.toString().replace(/\B(?=(\d{3})+(?!\d))/g, ",");
            }
            else {
                return 0;
            }
        } else {
            return 0;
        }
    }


    function getAllData(rs) {
        var results = rs.run();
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


    function calcAmountTheSameId(linesData) {
        try {

            var holder = {};

            linesData.forEach(function (d) {
                log.debug('d', d)
                if (holder.hasOwnProperty(d.documnetNO)) {
                    holder[d.type] = holder[d.type]
                    holder[d.documnetNO] = holder[d.documnetNO] + d.receipt;
                } else {
                    holder[d.type] = holder[d.type]
                    holder[d.documnetNO] = d.receipt;
                }
            });

            var obj2 = [];
            log.debug('holder', holder)
            for (var prop in holder) {
                obj2.push({
                    'documnetNO': prop,
                    'receipt': holder[prop]
                });
            }

            return obj2;

        } catch (errCalc) {
            log.debug('errCalc', errCalc)
        }
    }


    // new logic here
    function sumNoDuplicates(originalArray, prop) {

        var newArr = removeDuplicates(originalArray, prop);

        for (var i in originalArray) {
            for (var x = 0; x < newArr.length; x++) {
                if (newArr[x].documnetNO === originalArray[i].documnetNO) {
                    newArr[x].receipt += '|' + originalArray[i].receipt;
                }
            }
        }

        for (var i in newArr) {
            newArr[i].receipt = removeStringDublicate(newArr[i].receipt);
        }

        return newArr;
    }


    function removeDuplicates(originalArray, prop) {
        var newArray = [];
        var lookupObject = {};

        for (var i in originalArray) {
            lookupObject[originalArray[i][prop]] = originalArray[i];
        }

        for (i in lookupObject) {
            newArray.push(lookupObject[i]);
        }

        return newArray;
    }


    function removeStringDublicate(str) {
        try {
            var newStr = str.split('|');
            newStr = newStr.filter(function (value, index, self) {
                return self.indexOf(value) === index;
            }).join('|');

            return newStr;

        } catch (errRemoveStringDublicate) {
            log.debug('errRemoveStringDublicate', errRemoveStringDublicate)
        }
    }


    return {
        onRequest: onRequest
    }
});