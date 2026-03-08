/**
*@NApiVersion 2.x
*@NScriptType MapReduceScript
*/
define(['N/runtime', 'N/search', 'N/record', 'N/format', 'N/http', 'N/https'],
    function (runtime, search, record, format, http, https) {

        function getInputData() {
            try {
                var today = new Date()
                today = formatDate(today)
                var data = getMasterUnits(today)
                //log.debug('data', data.length)
                // log.debug('data', data)
                // genrerateuuids(count)
                return data
            }
            catch (err) {
                log.debug('err in getting Data', err)
            }

        }
        function map(context) {
            try {
                var unit = JSON.parse(context.value);
                //log.debug('unit', unit)
                var masterUnitId = unit.id
                var uuid = unit.uuid
                var url = unit.url
                var syncDate = unit.syncDate
                var expireDateFormat = unit.expireDateFormat
                //log.debug('expireDateFormat', expireDateFormat)
                var rec = record.load({
                    type: 'customrecord_az_cms_unit',
                    id: masterUnitId,
                    isDynamic: true
                })
                rec.setValue('custrecord_az_cms_unit_link', url)
                rec.setValue('custrecord_az_cms_unit_uuid', uuid)
                rec.setValue('custrecord_az_cms_unit_linkexpiredate',format.parse({
                    value: expireDateFormat,
                    type: format.Type.DATE
                }))
                rec.setValue('custrecord_az_cms_unit_sync', format.parse({
                    value: syncDate,
                    type: format.Type.DATE
                }))
                var days = rec.getValue('custrecord_az_cms_unit_days')
                if (!days)
                    rec.setValue('custrecord_az_cms_unit_days', 21)

                rec.save({
                    enableSourcing: true,
                    ignoreMandatoryFields: true
                })
            }
            catch (err) {
                log.debug('err in mapping', err)
            }
        }
        function summarize(context) {
            // Log details about the script's execution.
            log.audit({
                title: 'Usage units consumed',
                details: context.usage
            });
            log.audit({
                title: 'Concurrency',
                details: context.concurrency
            });
            log.audit({
                title: 'Number of yields',
                details: context.yields
            });
        }

        function getMasterUnits(today) {
            try {
                var arr = []

                var filter_ = [['custrecord_az_cms_unit_linkexpiredate', 'before', today]];

                var rs = search.create({
                    type: 'customrecord_az_cms_unit',
                    columns: ['internalid', 'custrecord_az_cms_unit_days'],
                    filters: filter_
                });

                var results = getAllUnitsOfBuilding(rs);
                log.debug('results',results)
                var resultLen = results.length
                var uuids = genrerateuuids(resultLen)
                if (results != null && results != '') {
                    for (row = 0; row < results.length; row++) {
                        var id = results[row].getValue('internalid')
                        var uuid = uuids[row]
                        var url = 'https://5843142-sb2.extforms.netsuite.com/app/site/hosting/scriptlet.nl?script=881&deploy=1&compid=5843142_SB2&ns-at=AAEJ7tMQVkvW_TVBl1EpiCRF71pRx9CXv37xosdU9BOmcUetR1w&uuid=' + uuid
                        var days = results[row].getValue('custrecord_az_cms_unit_days')
                        var expireDate = new Date(addDays(today, days))
                        var expireDateFormat = formatDate(expireDate)
                        arr.push({ id: id, uuid: uuid, url: url, syncDate: today, days: days, expireDateFormat: expireDateFormat })
                    }

                    return arr;
                } else {
                    return arr;
                }
            } catch (errGetUnitOfBuilding) {
                log.debug('errGetUnitOfBuilding', errGetUnitOfBuilding)
            }
        }


        function getAllUnitsOfBuilding(s) {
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
        function formatDate(testDate) {

            var responseDate = format.format({ value: testDate, type: format.Type.DATE });

            return responseDate
        }
        function genrerateuuids(count) {
            var APIsObject = getPrimarySecondaryAPIsObject()
            var primaryAPI = APIsObject.primaryAPI
            var primaryType = APIsObject.primaryType
            var secondaryAPI = APIsObject.secondaryAPI
            var secondaryType = APIsObject.secondaryType

            var headers = header()
            var response
            try {
                response = primaryType.get({
                    url: primaryAPI + 'api/uuids/' + count,
                    headers: headers
                });
            }
            catch (err) {
                log.debug('err', err)
                response = secondaryType.get({
                    url: secondaryAPI + 'api/uuids/' + count,
                    headers: headers
                });
            }
            var bodyObj = response['body'];
            var uuids = JSON.parse(bodyObj)
            log.debug('uuids', uuids)
            return uuids
        }
        function header() {
            // search to get token 
            var srch = search.create({
                type: 'customrecord_az_cms_configuration',
                columns: ['custrecord_az_cms_cc_token'],
                filters: []
            }).run();

            var result = srch.getRange(0, 1000);
            if (result != null && result != '') {
                var token = result[0].getValue('custrecord_az_cms_cc_token');
                token = token.toString();

            }
            return {
                "Content-Type": "application/json",
                "Authorization": "Bearer " + token

            }
        }
        function getPrimarySecondaryAPIsObject() {
            // search to get token 
            var srch = search.create({
                type: 'customrecord_az_cms_configuration',
                columns: ['custrecord_az_cms_ccf_primary', 'custrecord_az_cms_ccf_secondary'],
                filters: []
            }).run();

            var result = srch.getRange(0, 1000);
            if (result != null && result != '') {
                var primaryType, secondaryType
                var primaryAPI = result[0].getValue('custrecord_az_cms_ccf_primary');
                var secondaryAPI = result[0].getValue('custrecord_az_cms_ccf_secondary');
                if (primaryAPI) {
                    var checkAPI = primaryAPI.substring(0, 5)
                    log.debug('checkAPI', checkAPI)
                    if (checkAPI == 'https') {
                        primaryType = https
                    }
                    else {
                        primaryType = http
                    }
                }
                if (secondaryAPI) {
                    var checkAPI2 = secondaryAPI.substring(0, 5)
                    if (checkAPI2 == 'https') {
                        secondaryType = https
                    }
                    else {
                        secondaryType = http
                    }
                }
            }
            return {
                primaryAPI: primaryAPI,
                primaryType: primaryType,
                secondaryAPI: secondaryAPI,
                secondaryType: secondaryType
            }
        }
        function addDays(date, days) {
            var foramtDate = format.parse({ value: date, type: format.Type.DATE });
            if (days) {
                return foramtDate.getTime() + days * 86400000
            }
            return foramtDate.getTime() + 21 * 86400000
        }
        return {
            getInputData: getInputData,
            map: map,
            summarize: summarize
        };
    });