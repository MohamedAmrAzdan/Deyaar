/**
 * @NApiVersion 2.1
 * @NModuleScope SameAccount
 *
 * LPF (Late Payment Fee) Calculator Module
 * ========================================
 * This module provides LPF calculation logic for utility invoice batch processing.
 *
 * LPF Rules (as of Feb 2026):
 * - Based on custrecord_az_cms_exclude_from_rsb checkbox on Building record:
 *   - If CHECKED: Use the 7-case complex LPF calculation logic
 *   - If NOT CHECKED: Use fixed LPF rate from custrecord_azlpf_rsb_fixed_rate
 *     - If fixed rate field has value: Apply that fixed rate
 *     - If fixed rate field is empty: No LPF applied
 */
define(['N/log'], function(log) {

    /**
     * Calculates the Late Payment Fee (LPF) based on building configuration
     *
     * @param {Object} params - Calculation parameters
     * @param {string} params.buildingId - Internal ID of the building
     * @param {string} params.buildingName - Name of the building (for logging)
     * @param {number} params.amtRemaining - Outstanding amount (amount remaining)
     * @param {number} params.calculatedLPF - Calculated LPF from formula (used when excludeFromRSB is true)
     * @param {boolean} params.excludeFromRSB - custrecord_az_cms_exclude_from_rsb checkbox value
     * @param {number} [params.fixedLPFRate] - custrecord_azlpf_rsb_fixed_rate value (used when excludeFromRSB is false)
     * @param {number} [params.minimumLateFe] - LPF minimum threshold (for complex logic)
     * @param {number} [params.maximumLateFe] - LPF maximum cap (for complex logic)
     * @param {boolean} [params.medianLateFe] - Median checkbox flag (for complex logic)
     * @param {boolean} [params.minLateFe] - Min checkbox flag (for complex logic)
     * @param {boolean} [params.lpfNotApplied] - custrecord_az_cms_lpf_not_applied checkbox value
     * @returns {number} The final LPF amount to apply
     */
    function calculateLPF(params) {
        // If LPF Not Applied checkbox is checked, skip all LPF calculation
        if (params.lpfNotApplied) {
            log.debug('LPF Calculator: custrecord_az_cms_lpf_not_applied is true, returning 0');
            return 0;
        }
        var buildingId = params.buildingId || '';
        var buildingName = params.buildingName || '';
        var amtRemaining = params.amtRemaining || 0;
        var calculatedLPF = params.calculatedLPF || 0;
        var excludeFromRSB = params.excludeFromRSB || false;
        var fixedLPFRate = params.fixedLPFRate;

        var finalLPFAmount;

        if (excludeFromRSB) {
            // CHECKED: Use the 7-case complex LPF calculation logic
            finalLPFAmount = _calculateComplexLPF({
                calculatedLPF: calculatedLPF,
                minimumLateFe: params.minimumLateFe,
                maximumLateFe: params.maximumLateFe,
                medianLateFe: params.medianLateFe,
                minLateFe: params.minLateFe,
                amtRemaining: amtRemaining
            });
        } else {
            // NOT CHECKED: Use fixed LPF rate approach
            finalLPFAmount = _calculateFixedLPF({
                buildingId: buildingId,
                buildingName: buildingName,
                fixedLPFRate: fixedLPFRate,
                amtRemaining: amtRemaining
            });
        }

        return finalLPFAmount;
    }
    /**
     * Calculates LPF using the 7-case complex logic
     *
     * Logic cases:
     * - If minLateFe checkbox is true:
     *   - Case 1: LPF = 0 if calculatedLPF <= minimumLateFe
     *   - Case 2: LPF = maximumLateFe if calculatedLPF > minimumLateFe
     * - If minLateFe checkbox is false:
     *   - Case 3: LPF = minimumLateFe if calculatedLPF < minimumLateFe
     *   - Case 4: LPF = maximumLateFe if calculatedLPF between min and max (and median not checked)
     *   - Case 5: LPF = calculatedLPF if calculatedLPF between min and max (and median checked)
     *   - Case 6: LPF = maximumLateFe if calculatedLPF >= maximumLateFe
     *   - Case 7: LPF = calculatedLPF if both min and max are blank
     *
     * @param {Object} params - Calculation parameters
     * @returns {number} The LPF amount
     * @private
     */
    function _calculateComplexLPF(params) {
        var calculatedLPF = params.calculatedLPF || 0;
        var minimumLateFe = params.minimumLateFe;
        var maximumLateFe = params.maximumLateFe;
        var medianLateFe = params.medianLateFe;
        var minLateFe = params.minLateFe;
        var amtRemaining = params.amtRemaining || 0;

        log.debug('LPF Calculator: Using 7-case complex LPF logic');
        log.debug('LPF Calculator: minimumLateFe', minimumLateFe);
        log.debug('LPF Calculator: maximumLateFe', maximumLateFe);
        log.debug('LPF Calculator: medianLateFe', medianLateFe);
        log.debug('LPF Calculator: minLateFe', minLateFe);
        log.debug('LPF Calculator: calculatedLPF', calculatedLPF);

        var isMinBlank = isNaN(minimumLateFe) || minimumLateFe === null || minimumLateFe === '';
        var isMaxBlank = isNaN(maximumLateFe) || maximumLateFe === null || maximumLateFe === '';

        var finalLPFAmount = 0;

        if (minLateFe) {
            // Min checkbox is checked
            if (calculatedLPF <= minimumLateFe) {
                // Case 1: No LPF applied
                finalLPFAmount = 0;
            } else if (calculatedLPF > minimumLateFe) {
                // Case 2: Apply max LPF
                finalLPFAmount = maximumLateFe;
            }
        } else {
            // Min checkbox is not checked - 7-case logic
            if (isMinBlank && isMaxBlank) {
                // Case 7: LPF Minimum & Maximum are blank - Use the calculated amount
                finalLPFAmount = calculatedLPF;
            } else if (calculatedLPF < minimumLateFe) {
                // Case 3: Adjust to LPF Minimum
                finalLPFAmount = minimumLateFe;
            } else if (calculatedLPF > minimumLateFe && calculatedLPF < maximumLateFe) {
                if (medianLateFe) {
                    // Case 5: Median is checked - keep the calculated amount
                    finalLPFAmount = calculatedLPF;
                } else {
                    // Case 4: Median is not checked - adjust to LPF Maximum
                    finalLPFAmount = maximumLateFe;
                }
            } else if (calculatedLPF >= maximumLateFe) {
                // Case 6: Greater than or equal to max - use maximum
                finalLPFAmount = maximumLateFe;
            }
        }

        // LPF is 0 if amtRemaining is 0
        if (amtRemaining === 0) {
            finalLPFAmount = 0;
        }

        return finalLPFAmount;
    }
    /**
     * Calculates LPF using fixed rate approach
     *
     * Logic:
     * - If custrecord_azlpf_rsb_fixed_rate has a value: Apply that fixed rate
     * - If custrecord_azlpf_rsb_fixed_rate is empty: No LPF applied
     *
     * @param {Object} params - Calculation parameters
     * @param {string} params.buildingId - Internal ID of the building
     * @param {string} params.buildingName - Name of the building (for logging)
     * @param {number} params.fixedLPFRate - The fixed LPF rate from custrecord_azlpf_rsb_fixed_rate
     * @param {number} params.amtRemaining - Outstanding amount
     * @returns {number} The LPF amount (fixed rate or 0)
     * @private
     */
    function _calculateFixedLPF(params) {
        var buildingId = params.buildingId;
        var buildingName = params.buildingName;
        var fixedLPFRate = params.fixedLPFRate;
        var amtRemaining = params.amtRemaining || 0;

        log.debug('LPF Calculator: Using fixed LPF rate logic for building: ' + buildingName + ' (ID: ' + buildingId + ')');
        log.debug('LPF Calculator: fixedLPFRate', fixedLPFRate);

        var finalLPFAmount = 0;


        // Check if fixed rate field has a value
        if (fixedLPFRate !== null && fixedLPFRate !== '' && !isNaN(fixedLPFRate)) {
            // Apply the fixed LPF rate
            finalLPFAmount = parseFloat(fixedLPFRate);
            log.debug('LPF Calculator: Applying fixed LPF rate', finalLPFAmount);
        } else {
            // Fixed rate field is empty - no LPF applied
            finalLPFAmount = 0;
            log.debug('LPF Calculator: Fixed rate is empty, no LPF applied');
        }

        // LPF is 0 if amtRemaining is 0
        if (amtRemaining === 0) {
            finalLPFAmount = 0;
        }

        return finalLPFAmount;
    }
    /**
     * Checks if a building should use complex LPF logic (excludeFromRSB is true)
     * @param {boolean} excludeFromRSB - custrecord_az_cms_exclude_from_rsb checkbox value
     * @returns {boolean} True if building should use complex LPF logic
     */
    function usesComplexLPFLogic(excludeFromRSB) {
        return excludeFromRSB === true;
    }
    return {
        calculateLPF: calculateLPF,
        usesComplexLPFLogic: usesComplexLPFLogic
    };

});