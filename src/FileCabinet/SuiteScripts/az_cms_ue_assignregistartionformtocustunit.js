/**
 *@NApiVersion 2.x
 *@NScriptType UserEventScript
 */
define(['N/search', 'N/record', 'N/log'], function (search, record,log) {



    function afterSubmit(context) {
        try {
            var parentRecord= context.newRecord
            var regId = parentRecord.id
            var currentRecord = record.load({
                type:'customrecord_az_cms_registration',
                id: regId
            })
           
            var unit = currentRecord.getValue('custrecord_az_cms_reg_unit')
            log.debug('unit',unit)
            var customer = currentRecord.getValue('custrecord_az_cms_reg_customerprofile')
            log.debug('customer',customer)
            var customerUnitId = getRelatedCustomerUnitifnon(unit, customer)
            log.debug('customerUnitId',customerUnitId)
            if (customerUnitId != false) {
                var link = getLink(regId)
                log.debug('link',link)
                updateCustUnit(customerUnitId, link)
            }
        }
        catch (err) {
            log.debug('err', err)
        }
    }
    function getRelatedCustomerUnitifnon(unit, customer) {
        var srch = search.create({
            type: 'customrecord_az_cms_customerunit',
            columns: ['internalid'],
            filters: [['custrecord_az_cms_cu_unit', 'is', unit], 'and', ['custrecord_az_cms_cu_customer', 'is', customer]]
        }).run();

        var result = srch.getRange(0, 1000);
        //log.debug('')
        if (result.length > 0)
            return result[0].getValue('internalid')
        else
            return false
    }
    function getLink(regId) {
        var srch = search.create({
            type: 'customrecord_az_cms_attachments',
            columns: ['internalid', 'custrecord_az_cms_attach_link'],
            filters: [['custrecord_az_cms_attach_recordtype', 'is', 74], 'and', ['custrecord_az_cms_attach_registration', 'is', regId],'and',['custrecord_az_cms_attach_document','is',84]]
        }).run();

        var result = srch.getRange(0, 1000);
        log.debug('result',result)
        //log.debug('')
        if (result.length > 0)
            return result[0].getValue('custrecord_az_cms_attach_link')
        else
            return false
    }
    function updateCustUnit(custUnitId, link) {
        var customerUnit = record.load({
            type: 'customrecord_az_cms_customerunit',
            id: custUnitId,
        })
        customerUnit.setValue('custrecord_az_cms_registrationformlink', link)
        customerUnit.save({ ignoreMandatoryFields: true, enableSourcing: true })
    }

    
    return {

        afterSubmit: afterSubmit
    }
});
