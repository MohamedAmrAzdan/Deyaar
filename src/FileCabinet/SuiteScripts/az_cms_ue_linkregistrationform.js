/**
 *@NApiVersion 2.x
 *@NScriptType UserEventScript
 */
define(['N/search', 'N/record', 'N/url'], function (search, record,url) {
    function afterSubmit(context) {
        try {
            var primaryRecord = context.newRecord
            var id = primaryRecord.id
            log.debug('id',id)

            var currentRecord = record.load({
                type: 'customrecord_az_cms_attachments',
                id: id,
            })
            const recordLink = getrRecordLink(currentRecord.id);

            var registrationId = currentRecord.getValue('custrecord_az_cms_attach_registration')
            var registrationType = currentRecord.getValue('custrecord_az_cms_attach_document')
            var status = currentRecord.getValue('custrecord_az_cms_attach_status')

            var link = currentRecord.getValue('custrecord_az_cms_attach_link')

            var custUnitId
            if (registrationType == '84') {
                custUnitId = currentRecord.getValue('custrecord_az_cms_attach_customerunit') ? currentRecord.getValue('custrecord_az_cms_attach_customerunit') : getRelatedCustomerUnit(registrationId)

                if (!custUnitId || custUnitId !== false) {
                    var regObj = getCustomerMasterunit(registrationId)
                    var customer = regObj.customer
                    var unit = regObj.unit
                    custUnitId = getRelatedCustomerUnitifnon(unit, customer)
                }
                if (status == '2') {
                    if (custUnitId !== false && custUnitId)
                        updateCustUnit(custUnitId, link)
                }
            }
        }
        catch (err) {
            log.debug('err', err)
        }

    }
    function getRelatedCustomerUnit(registrationId) {
        var srch = search.create({
            type: 'customrecord_az_cms_customerunit',
            columns: ['internalid'],
            filters: ['custrecord_az_cms_cu_tenancycontract', 'is', registrationId]
        }).run();

        var result = srch.getRange(0, 1000);
        //log.debug('')
        if (result.length > 0)
            return result[0].getValue('internalid')
        else
            return false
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
    function getCustomerMasterunit(registrationId) {
        var srch = search.create({
            type: 'customrecord_az_cms_registration',
            columns: ['custrecord_az_cms_reg_customerprofile', 'custrecord_az_cms_reg_unit'],
            filters: ['internalid', 'is', registrationId]
        }).run();

        var result = srch.getRange(0, 1000);
        //log.debug('')
        if (result.length > 0)
            return { customer: result[0].getValue('custrecord_az_cms_reg_customerprofile'), unit: result[0].getValue('custrecord_az_cms_reg_unit') }
        else
            return false
    }
    function updateCustUnit(custUnitId, link) {
        var customerUnit = record.load({
            type: 'customrecord_az_cms_customerunit',
            id: custUnitId,
        })
        customerUnit.setValue('custrecord_az_cms_cu_appregfrm', link)
        customerUnit.save({ ignoreMandatoryFields: true, enableSourcing: true })
    }
    const getrRecordLink=(recordId)=>{
        try {
            log.debug('recordId',recordId)
            const recordUrl = url.resolveRecord({
                recordType: 'customrecord_az_cms_attachments',
                recordId: parseInt(recordId),
                isEditMode: false, // Set to true for edit URL
            });
            log.debug('recordUrl',recordUrl)

            return recordUrl;
        } catch (errorgetrRecordLink) {
            log.debug('errorgetrRecordLink',errorgetrRecordLink)
        }
    }

    return {
        afterSubmit: afterSubmit
    }
});

