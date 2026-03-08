/**
 *@NApiVersion 2.1
 *@NScriptType MapReduceScript
 */
define(['N/search', 'N/record', 'N/format', 'N/http', 'N/https'], function(search, record, format, http, https) {

    function getInputData() {
        try {
            let data = getMasterUnits()
            log.debug("data.length", data.length)
            return data
        } catch (err_getInputData) {
            log.debug("err_getInputData", err_getInputData)
        }
    }

    function map(context) {
        try {
            let unit = JSON.parse(context.value);
            log.debug('unit', unit)
            
            var masterUnitId = unit.id
            var uuid = unit.uuid
            var url = unit.url

            var rec = record.load({
                type: 'customrecord_az_cms_unit',
                id: masterUnitId,
                // isDynamic: true
            })

            rec.setValue('custrecord_az_cms_unit_link', url);

            rec.save({
                enableSourcing: true,
                ignoreMandatoryFields: true
            });

        } catch (err_map) {
            log.debug("err_map", err_map)
        }
    }

    function reduce(context) {
        try {
            
        } catch (err_reduce) {
            log.debug("err_reduce", err_reduce)
        }
    }

    function summarize(summary) {
        try {
            log.debug("Finished", "Finished")
        } catch (err_summarize) {
            log.debug("err_summarize", err_summarize)
        }
    }

    const getMasterUnits = () => {
        try {
            var arr = []


            var rs = search.create({
                type: 'customrecord_az_cms_unit',
                columns: ['internalid', 'custrecord_az_cms_unit_uuid'],
                filters: ["custrecord_az_cms_unit_uuid", "isnotempty", ""]
            });

            var results = getAllUnitsOfBuilding(rs);
            log.debug('results',results)
            var resultLen = results.length
            // var uuids = genrerateuuids(resultLen)
            if (results != null && results != '') {
                for (row = 0; row < results.length; row++) {
                // for (row = 0; row < 10; row++) {
                    var id = results[row].getValue('internalid')
                    var uuid = results[row].getValue("custrecord_az_cms_unit_uuid")
                    var url = 'https://5843142-sb2.extforms.netsuite.com/app/site/hosting/scriptlet.nl?script=881&deploy=1&compid=5843142_SB2&ns-at=AAEJ7tMQVkvW_TVBl1EpiCRF71pRx9CXv37xosdU9BOmcUetR1w&uuid=' + uuid
                    // var days = results[row].getValue('custrecord_az_cms_unit_days')
                    // var expireDate = new Date(addDays(today, days))
                    // var expireDateFormat = formatDate(expireDate)
                    arr.push({ id: id, uuid: uuid, url: url })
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

    return {
        getInputData: getInputData,
        map: map,
        reduce: reduce,
        summarize: summarize
    }
});
