/**
 *@NApiVersion 2.1
 *@NScriptType Restlet
 */
 define(['N/ui/serverWidget', 'N/render', 'N/search', 'N/record', 'N/format','N/file','N/encode'], function (serverWidget, render,search, record, format,file,encode) {

    const _get=(context)=>{
        try {
            const unitId = context.unitId;//'8640'
            const customerId = context.customerId;//'31759'
            const dateFrom = context.dateFrom ? parseDate(context.dateFrom): context.dateFrom;
            const dateTo = context.dateTo? parseDate(context.dateTo):context.dateTo;
            const language = context.language;

            if (!customerId || !language || !unitId || !dateFrom || !dateTo) {
                return createErrorResponse(400, 'Missing parameters');
            }

            const masterUnitData = getMasterUnitData(unitId)
            const buildingData = getBuildingData(masterUnitData.buildingId)
            const customerUnitData = getCustomerUnitData(customerId, unitId)
            const customerData = getCustomergData(customerId)

            var customerBalanceSOAData = getCustomerBalanceSOA(dateFrom, customerId, unitId)
            var customerSOAData = getCustomerSOA(dateFrom, dateTo, customerId, unitId)
            var AgingReportData = getAgingReport(masterUnitData.buildingId, unitId, customerId)
            var unappliedPaymentData = getUnappliedPayment(dateFrom, dateTo, customerId)
            var PDCDetailsData = getPDCDetailsData(dateFrom, dateTo, unitId, customerId)
            var bankAccountData = getBankAccountData(buildingData.bankAccount)

            var template = getHeader(buildingData, dateFrom, dateTo)

            template = getBody(template, masterUnitData, customerUnitData, customerData, customerBalanceSOAData, customerSOAData, AgingReportData, unappliedPaymentData, PDCDetailsData, bankAccountData)

            finalyPrint(template);

  
            return createSuccessResponse(200,finalyPrint(template))

        } catch (error) {
            log.debug('Error calling Suitelet', error);
            return {
                status: 'error',
                message: error.message
            };
        }
    }
    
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
                template += '<td colspan="2" align="left" style="">';//https://5843142.app.netsuite.com/core/media/media.nl?id=12367455&amp;c=5843142&amp;h=hNIXfkfYlr299r8xMc-1yaheFJgYGvQTaiDv-ToKC96-FReq&amp;fcts=20250224224157&amp;whence=
                template += '<img width="100" height="80" alt="FPO lady" src="https://5843142.app.netsuite.com/core/media/media.nl?id=12367455&amp;c=5843142&amp;h=hNIXfkfYlr299r8xMc-1yaheFJgYGvQTaiDv-ToKC96-FReq"/>';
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
            log.debug('masterUnitData',masterUnitData)
            log.debug('customerUnitData',customerUnitData)
            log.debug('customerData',customerData)
            log.debug('customerBalanceSOAData',customerBalanceSOAData)
            log.debug('customerSOAData',customerSOAData)
            log.debug('AgingReportData',masterUnitData)
            log.debug('unappliedPaymentData',unappliedPaymentData)
            log.debug('bankAccountData',bankAccountData)
            log.debug('PDCDetailsData',PDCDetailsData)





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
                template += '<td align="right" style="vertical-align: middle; border-right: 1px solid;">' + escapeXml(numberWithCommas(customerBalanceSOAData.totalBalance.toFixed(2))) + '</td>';
                template += '<td align="center" style="vertical-align: middle; border-right: 1px solid;"></td>';
                template += '</tr>';

                var totalBalance = 0;
                var acumBalance = 0;
                // rest of rows
                for (i = 0; i < customerSOAData.length; i++) {

                    template += '<tr style="border-bottom: 1px solid; font-size: 10px;">';
                    // template += '<td align="center" style="vertical-align: middle; border-right: 1px solid; border-left: 1px solid;">' + parseFloat(i + 2) + '</td>';
                    template += '<td align="center" style="vertical-align: middle; border-right: 1px solid; border-left: 1px solid;">' + escapeXml(customerSOAData[i].documnetNO) + '</td>';
                    template += '<td align="center" style="vertical-align: middle; border-right: 1px solid;">' + escapeXml(customerSOAData[i].type) + '</td>';
                    template += '<td align="center" style="vertical-align: middle; border-right: 1px solid;">' + escapeXml(customerSOAData[i].invoiceType) + '</td>';
                    template += '<td align="left" style="vertical-align: middle; border-right: 1px solid;">' + escapeXml(customerSOAData[i].date) + '</td>';
                    template += '<td align="left" style="vertical-align: middle; border-right: 1px solid;">' + escapeXml(customerSOAData[i].dueDate) + '</td>';
                    template += '<td align="center" style="vertical-align: middle; border-right: 1px solid;">' + escapeXml(customerSOAData[i].memo) + '</td>';
                    template += '<td align="right" style="vertical-align: middle; border-right: 1px solid;">' + escapeXml(numberWithCommas(customerSOAData[i].debit)) + '</td>';
                    template += '<td align="right" style="vertical-align: middle; border-right: 1px solid;">' +escapeXml( numberWithCommas(customerSOAData[i].credit)) + '</td>';
                    if (i == 0) {
                        acumBalance += parseFloat(customerSOAData[i].balance) + parseFloat(customerBalanceSOAData.totalBalance)
                        template += '<td align="right" style="vertical-align: middle; border-right: 1px solid;">' + escapeXml(numberWithCommas(acumBalance.toFixed(2))) + '</td>';
                    } else {
                        acumBalance += parseFloat(customerSOAData[i].balance);
                        template += '<td align="right" style="vertical-align: middle; border-right: 1px solid;">' + escapeXml(numberWithCommas(acumBalance.toFixed(2)) )+ '</td>';
                    }
                    template += '<td align="center" style="vertical-align: middle; border-right: 1px solid;">' + escapeXml(customerSOAData[i].receipt) + '</td>';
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
                template += '<td align="center" style="vertical-align: middle; border-right: 1px solid; border-left: 1px solid;">' + escapeXml(numberWithCommas(AgingReportData.totalNotDue.toFixed(2))) + '</td>';
                template += '<td align="center" style="vertical-align: middle; border-right: 1px solid;">' + escapeXml(numberWithCommas(AgingReportData.total30Days.toFixed(2))) + '</td>';
                template += '<td align="center" style="vertical-align: middle; border-right: 1px solid;">' + escapeXml(numberWithCommas(AgingReportData.total60Days.toFixed(2))) + '</td>';
                template += '<td align="center" style="vertical-align: middle; border-right: 1px solid;">' + escapeXml(numberWithCommas(AgingReportData.total90Days.toFixed(2))) + '</td>';
                template += '<td align="center" style="vertical-align: middle; border-right: 1px solid;">' + escapeXml(numberWithCommas(AgingReportData.total180Days.toFixed(2))) + '</td>';
                template += '<td align="center" style="vertical-align: middle; border-right: 1px solid;">' + escapeXml(numberWithCommas(AgingReportData.totalAmounts.toFixed(2))) + '</td>';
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
                    template += '<td align="left" style="vertical-align: middle; border-right: 1px solid; border-left: 1px solid;">' + escapeXml(unappliedPaymentData[g].date) + '</td>';
                    template += '<td align="center" style="vertical-align: middle; border-right: 1px solid;">' + escapeXml(unappliedPaymentData[g].type) + '</td>';
                    template += '<td align="center" style="vertical-align: middle; border-right: 1px solid;">' + escapeXml(unappliedPaymentData[g].documnetNO) + '</td>';
                    template += '<td align="right" style="vertical-align: middle; border-right: 1px solid;">' +escapeXml( numberWithCommas(unappliedPaymentData[g].amount)) + '</td>';
                    template += '</tr>';

                    totalAmountForUnapp += parseFloat(unappliedPaymentData[g].amount)

                }

                template += '<tr style="font-weight: bold; font-size: 11px;">';
                template += '<td colspan="2" align="center" style="border-right: solid;"></td>';
                template += '<td align="center" style="vertical-align: middle; border-right: solid; border-bottom: solid;">Total :</td>';
                template += '<td align="center" style="vertical-align: middle; border-right: solid; border-bottom: solid;">' + escapeXml(numberWithCommas((totalAmountForUnapp).toFixed(2))) + '</td>';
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
                    template += '<td align="center" style="vertical-align: middle; border-right: 1px solid; border-left: 1px solid;">Payment Reference: ' + escapeXml(PDCDetailsData[z].docNumber) + '</td>';
                    template += '<td align="center" style="vertical-align: middle; border-right: 1px solid;">Cheque No: ' + escapeXml(PDCDetailsData[z].chequeNO) + '</td>';
                    template += '<td align="center" style="vertical-align: middle; border-right: 1px solid;">Cheque date: ' + escapeXml(PDCDetailsData[z].chequeDate) + '</td>';
                    template += '<td align="center" style="vertical-align: middle; border-right: 1px solid;">Amount: ' + escapeXml(numberWithCommas(PDCDetailsData[z].amount)) + '</td>';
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
                template += '<td align="left" style="vertical-align: middle; border-right: 1px solid;">' + escapeXml(bankAccountData.acctName) + '</td>';
                template += '</tr>';

                template += '<tr style="border-bottom: solid;">';
                template += '<td align="left" style="background-color: #a5a5a5; color: #ffffff; vertical-align: middle; border-right: solid; border-left: solid;">Beneficiary Bank:</td>';
                template += '<td align="left" style="vertical-align: middle; border-right: 1px solid;">' + escapeXml(bankAccountData.bankName) + '</td>';
                template += '</tr>';

                template += '<tr style="border-bottom: solid;">';
                template += '<td align="left" style="background-color: #a5a5a5; color: #ffffff; vertical-align: middle; border-right: solid; border-left: solid;">Branch</td>';
                template += '<td align="left" style="vertical-align: middle; border-right: 1px solid;">' + escapeXml(bankAccountData.bankBranch) + '</td>';
                template += '</tr>';

                template += '<tr style="border-bottom: solid;">';
                template += '<td align="left" style="background-color: #a5a5a5; color: #ffffff; vertical-align: middle; border-right: solid; border-left: solid;">Beneficiary No</td>';
                template += '<td align="left" style="vertical-align: middle; border-right: 1px solid;">' + escapeXml(bankAccountData.bankNumber) + '</td>';
                template += '</tr>';

                template += '<tr style="border-bottom: solid;">';
                template += '<td align="left" style="background-color: #a5a5a5; color: #ffffff; vertical-align: middle; border-right: solid; border-left: solid;">IBAN</td>';
                template += '<td align="left" style="vertical-align: middle; border-right: 1px solid;">' + escapeXml(bankAccountData.iban )+ '</td>';
                template += '</tr>';

                template += '<tr style="border-bottom: solid;">';
                template += '<td align="left" style="background-color: #a5a5a5; color: #ffffff; vertical-align: middle; border-right: solid; border-left: solid;">Swift Code</td>';
                template += '<td align="left" style="vertical-align: middle; border-right: 1px solid;">' + escapeXml(bankAccountData.swiftCode) + '</td>';
                template += '</tr>';

                template += '<tr style="border-bottom: solid;">';
                template += '<td colspan="2" align="left" style="background-color: #a5a5a5; color: #ffffff; vertical-align: middle; border-right: solid; border-left: solid;">Payment can made either through cheque or via wire transfer as per details mentioned above.</td>';
                template += '</tr>';

                template += '<tr style="border-bottom: solid;">';
                template += '<td colspan="2" align="left" style="vertical-align: middle; border-right: solid; border-left: solid;">Unit No  ' + escapeXml(masterUnitData.masterUnitName) + ' and Owner Name ' + customerData.customerName + '</td>';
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

            // context.response.writeFile({
            //     file: pdfFile,
            //     isInline: true
            // });
            const obj = {
                fileName:(new Date()).toDateString(),
                fileType:'PDF',
                fileContent:pdfFile.getContents()
            }
            return obj;
        } catch (errFinalyPrint) {
            log.debug('errFinalyPrint', errFinalyPrint)
        }
    }
    const getBuildingData=(buildingId)=>{
        try {

            const searchResult = search.create({
                type: 'customrecord_az_cms_building',
                columns: ['name', 'custrecord_az_cms_building_bankaccount'],
                filters: ['internalid', 'is', buildingId]
            }).run().getRange(0, 1000);

            if (searchResult != null && searchResult != '') {

                const buildingName = searchResult[0].getValue('name');
                const bankAccount = searchResult[0].getValue('custrecord_az_cms_building_bankaccount');

                return { 'buildingName': buildingName, 'bankAccount': bankAccount }

            } else {
                return { 'buildingName': '', 'bankAccount': '' }
            }

        } catch (errGetBuildingData) {
            log.debug('errGetBuildingData', errGetBuildingData)
        }
    }
    const getMasterUnitData=(masterUnitId)=>{
        try {

            const searchResult = search.create({
                type: 'customrecord_az_cms_unit',
                columns: ['name', 'custrecord_az_cms_unit_dldarea','custrecord_az_cms_unit_building'],
                filters: ['internalid', 'is', masterUnitId]
            }).run().getRange(0, 1000);

            if (searchResult != null && searchResult != '') {

                const masterUnitName = searchResult[0].getValue('name');
                const dldArea = searchResult[0].getValue('custrecord_az_cms_unit_dldarea');
                const buildingId =  searchResult[0].getValue('custrecord_az_cms_unit_building');

                return { 'masterUnitName': masterUnitName, 'dldArea': dldArea, 'buildingId':buildingId }

            } else {
                return { 'masterUnitName': '', 'dldArea': '','buildingId':'' }
            }

        } catch (errGetMasterUnitData) {
            log.debug('errGetMasterUnitData', errGetMasterUnitData)
        }
    }
    const getCustomerUnitData=(customerId, masterUnitId)=> {
        try {

            const searchResult = search.create({
                type: 'customrecord_az_cms_customerunit',
                columns: ['custrecord_az_cms_cu_jointowners'],
                filters: [['custrecord_az_cms_cu_customer', 'is', customerId], 'and', ['custrecord_az_cms_cu_unit', 'is', masterUnitId]]
            }).run().getRange(0, 1000);

            if (searchResult != null && searchResult != '') {

                const jointOwner = searchResult[0].getValue('custrecord_az_cms_cu_jointowners');

                return { 'jointOwner': jointOwner }

            } else {
                return { 'jointOwner': '' }
            }

        } catch (errGetCustomerUnitData) {
            log.debug('errGetCustomerUnitData', errGetCustomerUnitData)
        }
    }
    const getCustomergData=(customerId)=> {
        try {

            const searchResult = search.create({
                type: 'customer',
                columns: ['companyname', 'currency'],
                filters: ['internalid', 'is', customerId]
            }).run().getRange(0, 1000);

            if (searchResult != null && searchResult != '') {

                const customerName = searchResult[0].getValue('companyname');
                const currency = searchResult[0].getText('currency');

                return { 'customerName': customerName, 'currency': currency }

            } else {
                return { 'customerName': '', 'currency': '' }
            }

        } catch (errGetCustomergData) {
            log.debug('errGetCustomergData', errGetCustomergData)
        }
    }
    function escapeXml(unsafe) {
        return unsafe;
        unsafe.replace(/[<>&'"]/g, function (c) {
            switch (c) {
                case '<': return '&lt;';
                case '>': return '&gt;';
                case '&': return '&amp;';
                case "'": return '&apos;';
                case '"': return '&quot;';
            }
        });
    }
    function getCustomerBalanceSOA(fromPara, customerId, masterUnitId) {
        try {

            var formatFromPara = format.format({
                value: fromPara,
                type: format.Type.DATE
            });
            log.debug('formatFromPara',formatFromPara)

            var totalBalance = 0;

            var customerBalanceSOAData = search.load({
                id: 'customsearch2214'
            })

            customerBalanceSOAData.filters.push(search.createFilter({
                "name": "entity",
                "operator": 'is',
                "values": customerId
            }));

            customerBalanceSOAData.filters.push(search.createFilter({
                name: "internalid",
                join: "CUSTBODY_AZ_CMS_UNIT",
                "operator": 'is',
                "values": masterUnitId
            }));

            customerBalanceSOAData.filters.push(search.createFilter({
                name: "trandate",
                sort: search.Sort.ASC,
                "operator": search.Operator.BEFORE,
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

            var customerSOAData = search.load({
                id: 'customsearch2214'
            })

            customerSOAData.filters.push(search.createFilter({
                "name": "entity",
                "operator": 'is',
                "values": customerId
            }));

            customerSOAData.filters.push(search.createFilter({
                name: "internalid",
                join: "CUSTBODY_AZ_CMS_UNIT",
                "operator": 'is',
                "values": masterUnitId
            }));

            customerSOAData.filters.push(search.createFilter({
                name: "trandate",
                sort: search.Sort.ASC,
                "operator": search.Operator.ONORAFTER,
                "values": formatFromPara
            }));

            customerSOAData.filters.push(search.createFilter({
                name: "trandate",
                sort: search.Sort.ASC,
                "operator": search.Operator.ONORBEFORE,
                "values": formatToPara
            }));

            var searchResult = getAllData(customerSOAData);

            if (searchResult != null && searchResult != '') {

                for (row = 0; row < searchResult.length; row++) {

                    var documnetNO = searchResult[row].getValue({ name: "tranid" })
                    var type = searchResult[row].getText({ name: "type" })
                    var invoiceType = searchResult[row].getText({ name: "custbody_az_cms_invoicetype" })
                    var date = searchResult[row].getValue({ name: "trandate", sort: search.Sort.ASC })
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
            log.debug('arr', arr)

            var newArra = sumNoDuplicates(arr, 'documnetNO')

            log.debug('newArra', newArra)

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

            var agingReportData = search.load({
                id: 'customsearch2227'
            })

            agingReportData.filters.push(search.createFilter({
                "name": "custbody_az_cms_building",
                "operator": 'is',
                "values": buildingId
            }));

            agingReportData.filters.push(search.createFilter({
                "name": "custbody_az_cms_unit",
                "operator": 'is',
                "values": masterUnitId
            }));

            agingReportData.filters.push(search.createFilter({
                name: "internalid",
                join: "customer",
                "operator": 'is',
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

            var unappliedPaymentData = search.load({
                id: 'customsearch2215'
            })

            unappliedPaymentData.filters.push(search.createFilter({
                "name": "entity",
                "operator": 'is',
                "values": customerId
            }));

            unappliedPaymentData.filters.push(search.createFilter({
                name: "trandate",
                sort: search.Sort.ASC,
                "operator": search.Operator.ONORAFTER,
                "values": formatFromPara
            }));

            unappliedPaymentData.filters.push(search.createFilter({
                name: "trandate",
                sort: search.Sort.ASC,
                "operator": search.Operator.ONORBEFORE,
                "values": formatToPara
            }));

            var searchResult = getAllData(unappliedPaymentData);

            if (searchResult != null && searchResult != '') {

                for (row = 0; row < searchResult.length; row++) {

                    var date = searchResult[row].getValue({ name: "trandate", sort: search.Sort.ASC })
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

            var PDCDeatilsData = search.load({
                id: 'customsearch2216'
            })

            PDCDeatilsData.filters.push(search.createFilter({
                "name": "entity",
                "operator": 'is',
                "values": customerId
            }));

            PDCDeatilsData.filters.push(search.createFilter({
                name: "custbody_az_cms_unit",
                "operator": 'is',
                "values": masterUnitId
            }));

            // PDCDeatilsData.filters.push(search.createFilter({
            //     name: "custbody_az_cms_maturitydate",
            //     "operator": search.Operator.ONORAFTER,
            //     "values": formatFromPara
            // }));

            // PDCDeatilsData.filters.push(search.createFilter({
            //     name: "custbody_az_cms_maturitydate",
            //     "operator": search.Operator.ONORBEFORE,
            //     "values": formatToPara
            // }));

            var searchResult = getAllData(PDCDeatilsData);

            if (searchResult != null && searchResult != '') {

                for (row = 0; row < searchResult.length; row++) {

                    var docNumber = searchResult[row].getValue({ name: "tranid" })
                    var chequeNO = searchResult[row].getValue({ name: "otherrefnum" })
                    var chequeDate = searchResult[row].getValue({
                        name: "trandate",
                        sort: search.Sort.ASC,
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

    function numberWithCommas(x) {
        try {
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
        } catch (error) {
            log.debug('numberWithCommas',error)
        }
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


    function getAllData(rs) {
        try {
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
        } catch (error) {
            log.debug('getALldata',error)

        }
   
    }

    const parseDate = (dateString) => {
        let [day, month, year] = dateString.split('/').map(Number);
        const date = new Date(year, month - 1, day)
         day = String(date.getDate()).padStart(2, '0');
         month = String(date.getMonth() + 1).padStart(2, '0'); // Months are zero-based
         year = date.getFullYear();

        return `${day}/${month}/${year}`;
    };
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
    }
    return {
        get: _get
    };

});
