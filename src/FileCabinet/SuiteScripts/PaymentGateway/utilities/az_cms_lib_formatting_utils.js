/**
 * @NApiVersion 2.1
 */
define([
    'N/log',
    'N/format',
    '../constants/az_cms_lib_configuration_constants',
    '../utilities/az_cms_lib_calculation_utils',
    'N/search'
], function(log, format, configConstants, calculationUtils, search) {

    const DELIMITERS = configConstants.DELIMITERS;

    function getCustomerInfo  (customer_id)  {
        try {
            let invoice_search = search.create({
                type: "customer",
                filters: ["internalid", "is", customer_id],
                columns: ["companyname", "billaddressee", "email", "billcity", "billcountry"]
            });

            let searchResult = invoice_search.run().getRange(0, 10);

            if(searchResult)
            {
                log.debug("searchResult[0]", searchResult[0])
                let name = searchResult[0].getValue("companyname");
                let name_arr = name.split(' ');
                let first_name = name_arr[0];
                let last_name = "";
                for(let i = 1; i < name_arr.length; i++)
                {
                    last_name = last_name + " " + name_arr[i];
                }
                // let last_name = name_arr.slice(1);
                let address = searchResult[0].getValue("billaddressee");
                let email = searchResult[0].getValue("email");
                let city = searchResult[0].getValue("billcity");
                let country = searchResult[0].getValue("billcountry");


                return {
                    "email": email,
                    "first_name": first_name,
                    "last_name": last_name,
                    "address": address,
                    "city": city,
                    "country": country,
                };
            }
            else
            {
                return false;
            }
        } catch (errgetCustomerInfo) {
            log.debug("errgetCustomerInfo", errgetCustomerInfo)
        }
    }

    function formatInvoicesForMIGS(invoices) {
        try {
            if (!Array.isArray(invoices) || invoices.length === 0) {
                log.debug('FORMAT_UTILS', 'No invoices to format');
                return {
                    invoicesArr: [],
                    amountsArr: [],
                    invoiceDetail: ''
                };
            }

            let invoiceDetail = '';
            const invoicesArr = [];
            const amountsArr = [];

            for (let i = 0; i < invoices.length; i++) {
                const invoiceId = invoices[i].id || invoices[i].invoiceId;
                const invoiceAmount = invoices[i].amount;

                invoicesArr.push(invoiceId);
                amountsArr.push(invoiceAmount);

                invoiceDetail += `${invoiceId}${DELIMITERS.INVOICE_AMOUNT}${invoiceAmount}${DELIMITERS.INVOICE_DETAIL}`;
            }

            log.debug('FORMAT_UTILS', `Formatted ${invoices.length} invoices for MIGS`);

            return {
                invoicesArr: invoicesArr,
                amountsArr: amountsArr,
                invoiceDetail: invoiceDetail
            };

        } catch (error) {
            log.error('FORMAT_UTILS', `Error formatting invoices: ${error.message}`);
            throw error;
        }
    }

    function formatTechFeeSplitOrderBody(params) {
        try {
            const {
                totalAmount,
                baseAmount,
                techFeeAmount,
                mainOutletId,
                techFeeOutletId,
                customer,
                redirectUrl,
                currencyCode = 'AED'
            } = params;

            const body = {
                action: 'PURCHASE',
                amount: {
                    currencyCode: currencyCode,
                    value: calculationUtils.convertToSmallestUnit(totalAmount)
                },
                settlements: [
                    {
                        outletId: mainOutletId,
                        amount: {
                            currencyCode: currencyCode,
                            value: calculationUtils.convertToSmallestUnit(baseAmount)
                        }
                    },
                    {
                        outletId: techFeeOutletId,
                        amount: {
                            currencyCode: currencyCode,
                            value: calculationUtils.convertToSmallestUnit(techFeeAmount)
                        }
                    }
                ],
                merchantAttributes: {
                    redirectUrl: redirectUrl,
                    skipConfirmationPage: true
                },
                emailAddress: customer.email.toString(),
                billingAddress: {
                    firstName: customer.first_name || customer.firstName,
                    lastName: customer.last_name || customer.lastName,
                    address1: customer.address,
                    city: customer.city,
                    countryCode: customer.country
                }
            };

            log.debug('FORMAT_UTILS', 'Tech fee split order body formatted');

            return JSON.stringify(body);

        } catch (error) {
            log.error('FORMAT_UTILS', `Error formatting tech fee split order body: ${error.message}`);
            throw error;
        }
    }

    function formatNormalOrderBody(params) {
        try {
            const {
                totalAmount,
                outletId,
                customer,
                redirectUrl,
                currencyCode = 'AED'
            } = params;


            const body = {
                action: 'PURCHASE',
                amount: {
                    currencyCode: currencyCode,
                    value: calculationUtils.convertToSmallestUnit(totalAmount)
                },
                outletId: outletId,
                merchantAttributes: {
                    redirectUrl: redirectUrl,
                    skipConfirmationPage: true
                },
                emailAddress: customer.email.toString(),
                billingAddress: {
                    firstName: customer.first_name || customer.firstName,
                    lastName: customer.last_name || customer.lastName,
                    address1: customer.address,
                    city: customer.city,
                    countryCode: customer.country
                }
            };

            log.debug('FORMAT_UTILS', 'Normal order body formatted');

            return JSON.stringify(body);

        } catch (error) {
            log.error('FORMAT_UTILS', `Error formatting normal order body: ${error.message}`);
            throw error;
        }
    }

    function validateGatewayResponse(responseBody) {
        try {
            log.debug('FORMAT_UTILS', 'Validating gateway response');
            if (!responseBody) {
                throw new Error('Gateway response is empty or null');
            }

            const hasPaymentLink = responseBody.PaymentLink ||
                                   (responseBody._links && responseBody._links.checkout && responseBody._links.checkout.href);

            const hasOrderRef = responseBody.OrderReference ||
                               responseBody.merchantReference ||
                               responseBody.reference;

            if (!hasPaymentLink) {
                throw new Error('Gateway response missing PaymentLink (checkout URL). Cannot redirect user to payment page.');
            }

            if (!hasOrderRef) {
                throw new Error('Gateway response missing OrderReference. Cannot track payment transaction.');
            }

            log.debug('FORMAT_UTILS', 'Gateway response validation passed');

        } catch (error) {
            log.error('FORMAT_UTILS', `Gateway response validation failed: ${error.message}`);
            throw error;
        }
    }

    function parseGatewayResponse(response) {
        try {
            log.debug('FORMAT_UTILS', 'Parsing gateway response');
            log.debug('FORMAT_UTILS', 'Parsing gateway response'+response.body);

            log.debug('FORMAT_UTILS', 'Parsing gateway response');
            if (!response && !response.body) {
                throw new Error('Invalid response object');
            }

            const parsedBody = JSON.parse(response.body);
            log.debug('FORMAT_UTILS', 'Gateway response parsed successfully');

            validateGatewayResponse(parsedBody);

            const normalizedResponse = normalizeGatewayResponse(parsedBody);

            return normalizedResponse;

        } catch (error) {
            log.error('FORMAT_UTILS', `Error parsing gateway response: ${error.message}`);
            throw error;
        }
    }

    function normalizeGatewayResponse(responseBody) {
        try {
            const normalized = { ...responseBody };

            if (responseBody.PaymentLink && !normalized.checkoutUrl) {
                normalized.checkoutUrl = responseBody.PaymentLink;
            }

            if (responseBody.OrderReference) {
                if (!normalized.orderRef) {
                    normalized.orderRef = responseBody.OrderReference;
                }
                if (!normalized.merchantReference) {
                    normalized.merchantReference = responseBody.OrderReference;
                }
            }

            if (responseBody.State && !normalized.state) {
                normalized.state = responseBody.State;
            }

            if (responseBody._embedded && responseBody._embedded.payment) {
                const payment = responseBody._embedded.payment[0];
                if (payment) {
                    if (payment.reference && !normalized.transactionId) {
                        normalized.transactionId = payment.reference;
                    }
                    if (payment.id && !normalized.id) {
                        normalized.id = payment.id;
                    }
                }
            }

            if (responseBody._links && responseBody._links.checkout && responseBody._links.checkout.href) {
                if (!normalized.checkoutUrl) {
                    normalized.checkoutUrl = responseBody._links.checkout.href;
                }
            }

            log.debug('FORMAT_UTILS', 'Gateway response normalized');

            return normalized;

        } catch (error) {
            log.error('FORMAT_UTILS', `Error normalizing gateway response: ${error.message}`);
            return responseBody;
        }
    }

    function parsePaymentDetails(paymentDetails) {
        try {
            const amountMap = {};

            if (!paymentDetails) {
                return amountMap;
            }

            const invoiceEntries = paymentDetails.split('H');

            for (let i = 0; i < invoiceEntries.length; i++) {
                const entry = invoiceEntries[i].trim();
                if (!entry) continue;

                const parts = entry.split('-');
                if (parts.length === 2) {
                    const invoiceId = parts[0].trim();
                    const amount = parseFloat(parts[1].trim()) || 0;
                    amountMap[invoiceId] = amount;
                }
            }

            log.debug('PAYMENT_REDIRECT', `Parsed invoice amounts: ${JSON.stringify(amountMap)}`);
            return amountMap;

        } catch (error) {
            log.error('PAYMENT_REDIRECT', `Error parsing payment details: ${error.message}`);
            return {};
        }
    }

    function parsePaymentStatusResponse(response) {
        try {
            log.debug('FORMAT_UTILS', 'Parsing payment status response');

            if (!response || !response.body) {
                throw new Error('Invalid response object');
            }

            const parsedBody = JSON.parse(response.body);
            log.debug('FORMAT_UTILS', 'Payment status response parsed successfully');

            return parsedBody;

        } catch (error) {
            log.error('FORMAT_UTILS', `Error parsing payment status response: ${error.message}`);
            throw error;
        }
    }

    function getNetSuitePaymentDate() {
        var today = new Date();
        today.setHours(12, 0, 0, 0);

        var day = today.getDate();
        var month = today.getMonth() + 1;
        var year = today.getFullYear();
        const todaystring = month + '/' + day + '/' + year;
        log.debug('todaystring netsuite', todaystring);
        return new Date(todaystring);
    }

    function getNetSuitePaymentDateMIGS() {
        var today = new Date();
        today.setHours(12, 0, 0, 0);

        var day = today.getDate();
        var month = today.getMonth() + 1;
        var year = today.getFullYear();
        const todaystring = month + '/' + day + '/' + year;
        log.debug('todaystring netsuite', todaystring);
        return todaystring;
    }
    function getDateOnlyString(dateValue) {
        // dateValue is a Date object from NetSuite record
        return format.format({
            value: dateValue,
            type: format.Type.DATE
        });
    }

    return {
        formatInvoicesForMIGS,
        formatTechFeeSplitOrderBody,
        formatNormalOrderBody,
        parseGatewayResponse,
        parsePaymentStatusResponse,
        parsePaymentDetails,
        getNetSuitePaymentDate,
        getNetSuitePaymentDateMIGS,
        getCustomerInfo,
        getDateOnlyString
    };
});