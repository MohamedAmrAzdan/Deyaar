/**
 * @NApiVersion 2.1
 */
define([
    'N/log',
    '../constants/az_cms_lib_configuration_constants',
    '../constants/az_cms_lib_payment_gateway_constants'
], function(log, configConstants, gatewayConstants) {

    const PRECISION = configConstants.PRECISION;
    const CURRENCY_MULTIPLIER = PRECISION.CURRENCY_MULTIPLIER;

    function calculateTotalAmount(invoices) {
        try {
            if (!Array.isArray(invoices) || invoices.length === 0) {
                log.debug('CALC_UTILS', 'No invoices provided, returning 0');
                return 0;
            }

            const totalAmount = invoices.reduce((sum, invoice) => {
                const amount = parseFloat(invoice.amount) || 0;
                return sum + amount;
            }, 0);

            log.debug('CALC_UTILS', `Total amount calculated: ${totalAmount}`);
            return totalAmount;

        } catch (error) {
            log.error('CALC_UTILS', `Error calculating total amount: ${error.message}`);
            throw error;
        }
    }

    function calculateTechFeeAmount(baseAmount, techFeePercentage) {
        try {
            const base = parseFloat(baseAmount) || 0;
            const percentage = parseFloat(techFeePercentage) || 0;

            if (percentage === 0) {
                log.debug('CALC_UTILS', 'Tech fee percentage is 0, returning 0');
                return 0;
            }

            const techFeeAmount = (percentage * base) / 100;

            log.debug('CALC_UTILS', `Tech fee calculated: ${techFeeAmount} (${percentage}% of ${base})`);
            return techFeeAmount;

        } catch (error) {
            log.error('CALC_UTILS', `Error calculating tech fee: ${error.message}`);
            throw error;
        }
    }

    function calculateTotalWithTechFee(baseAmount, techFeePercentage) {
        try {
            const base = parseFloat(baseAmount) || 0;
            const techFeeAmount = calculateTechFeeAmount(base, techFeePercentage);
            const totalAmountIncludingTechFee = base + techFeeAmount;

            log.debug('CALC_UTILS', `Total with tech fee: ${totalAmountIncludingTechFee} (Base: ${base}, Tech Fee: ${techFeeAmount})`);

            return {
                totalAmountIncludingTechFee: totalAmountIncludingTechFee,
                techFeeAmount: techFeeAmount
            };

        } catch (error) {
            log.error('CALC_UTILS', `Error calculating total with tech fee: ${error.message}`);
            throw error;
        }
    }

    function convertToSmallestUnit(amount) {
        try {
            const value = parseFloat(amount) || 0;
            const smallestUnit = (value * CURRENCY_MULTIPLIER).toFixed(0);
            return smallestUnit;
        } catch (error) {
            log.error('CALC_UTILS', `Error converting to smallest unit: ${error.message}`);
            throw error;
        }
    }

    function convertFromSmallestUnit(amount) {
        try {
            const value = parseFloat(amount) || 0;
            const majorUnit = value / CURRENCY_MULTIPLIER;
            return majorUnit;
        } catch (error) {
            log.error('CALC_UTILS', `Error converting from smallest unit: ${error.message}`);
            throw error;
        }
    }

    return {
        calculateTotalAmount,
        calculateTotalWithTechFee,
        convertToSmallestUnit,
        convertFromSmallestUnit
    };
});