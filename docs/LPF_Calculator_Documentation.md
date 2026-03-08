# Late Payment Fee (LPF) Calculator Documentation

> **Last Updated:** March 2026
> **Module:** `az_cms_lpf_calculator.js`
> **Caller:** `az_cms_mr_createBatchInvoice.js` (Map/Reduce Script)
> **SuiteScript Version:** 2.1

---

## Overview

The LPF Calculator is a reusable NetSuite SuiteScript module that determines the Late Payment Fee amount for utility invoice batch processing. It is consumed by the `az_cms_mr_createBatchInvoice.js` Map/Reduce script during invoice generation.

---

## Data Flow

```
Building Record (Custom Record)
        |
        v
getDemandPeriods()          -- fetches building fields via search
        |
        v
getInputData()              -- packs fields into data array
        |
        v
map()                       -- deserializes data, passes to balance search
        |
        v
getCustomerBalanceByUnitSavedSearch()
        |
        v
lpfCalculator.calculateLPF()   -- determines final LPF amount
        |
        v
Invoice Line Item (Late Fee)
```

---

## Building Record Fields

The following fields on the **Building** custom record control LPF behavior:

| Field ID | Type | Description |
|---|---|---|
| `custrecord_az_cms_lpf_not_applied` | Checkbox | **Master override** - If checked, LPF is always 0 (no fee applied) |
| `custrecord_az_cms_exclude_from_rsb` | Checkbox | Determines which calculation path to use (Complex vs Fixed) |
| `custrecord_azlpf_rsb_fixed_rate` | Currency | Fixed LPF rate (used when `exclude_from_rsb` is NOT checked) |
| `custrecord_az_cms_building_lpf_minimum` | Currency | Minimum LPF threshold (for complex logic) |
| `custrecord_az_cms_building_lpf_maximum` | Currency | Maximum LPF cap (for complex logic) |
| `custrecord_az_cms_building_lpf_median` | Checkbox | Median flag - keeps calculated amount between min/max (for complex logic) |
| `custrecord_az_cms_lpf_min_checkbox` | Checkbox | Min flag - changes how minimum threshold is applied (for complex logic) |

---

## Decision Logic

### Step 0: Master Override Check

```
Is custrecord_az_cms_lpf_not_applied CHECKED?
  YES --> LPF = 0 (stop, no further calculation)
  NO  --> proceed to Step 1
```

If the `custrecord_az_cms_lpf_not_applied` checkbox is checked on the building record, **all LPF calculation is skipped** and the fee is set to 0. This takes priority over all other logic.

---

### Step 1: Determine Calculation Path

```
Is custrecord_az_cms_exclude_from_rsb CHECKED?
  YES --> Use Complex LPF Logic (7 cases)
  NO  --> Use Fixed LPF Rate Logic
```

---

### Path A: Fixed LPF Rate Logic

Used when `custrecord_az_cms_exclude_from_rsb` is **NOT checked**.

```
Does custrecord_azlpf_rsb_fixed_rate have a value?
  YES --> LPF = fixed rate value
  NO  --> LPF = 0
```

| Condition | Result |
|---|---|
| Fixed rate has a numeric value | LPF = that fixed rate |
| Fixed rate is empty/null/NaN | LPF = 0 |
| Amount remaining is 0 | LPF = 0 (overrides above) |

---

### Path B: Complex LPF Logic (7 Cases)

Used when `custrecord_az_cms_exclude_from_rsb` is **CHECKED**.

The `calculatedLPF` value (computed from the late payment percentage and outstanding balance) is compared against the minimum and maximum thresholds set on the building record.

#### When Min Checkbox IS Checked (`custrecord_az_cms_lpf_min_checkbox` = true)

| Case | Condition | LPF Result |
|---|---|---|
| 1 | `calculatedLPF` <= minimum threshold | **0** (no fee) |
| 2 | `calculatedLPF` > minimum threshold | **maximum** threshold |

> The min checkbox makes the minimum act as a **gate**: below it means no fee, above it means apply maximum.

#### When Min Checkbox IS NOT Checked (`custrecord_az_cms_lpf_min_checkbox` = false)

| Case | Condition | LPF Result |
|---|---|---|
| 3 | `calculatedLPF` < minimum threshold | **minimum** threshold |
| 4 | `calculatedLPF` between min and max, median NOT checked | **maximum** threshold |
| 5 | `calculatedLPF` between min and max, median IS checked | **calculatedLPF** (keep as-is) |
| 6 | `calculatedLPF` >= maximum threshold | **maximum** threshold |
| 7 | Both minimum AND maximum are blank/empty | **calculatedLPF** (keep as-is) |

> Without the min checkbox, the minimum acts as a **floor**: the fee is bumped up to at least the minimum.

#### Amount Remaining Override

In both paths (A and B), if `amtRemaining` (outstanding balance) is **0**, the LPF is forced to **0** regardless of any other calculation.

---

## Decision Flowchart

```
                    calculateLPF()
                         |
                   lpfNotApplied?
                    /         \
                  YES          NO
                   |            |
               return 0    excludeFromRSB?
                            /         \
                          YES          NO
                           |            |
                     Complex LPF    Fixed LPF
                           |            |
                     minLateFe?    fixedRate exists?
                      /     \        /        \
                    YES      NO    YES         NO
                     |        |     |           |
              calc<=min?   min&max  rate      return 0
               /    \     blank?
             YES    NO     |
              |      |    YES --> calculatedLPF
           return 0  |    NO --> Case 3-6
                     max       (see table above)
                      |
                   amtRemaining == 0?
                    /         \
                  YES          NO
                   |            |
               return 0    return finalLPFAmount
```

---

## API Reference

### `calculateLPF(params)` (Public)

Main entry point. Routes to the appropriate calculation path.

**Parameters:**

| Name | Type | Required | Description |
|---|---|---|---|
| `params.buildingId` | string | Yes | Internal ID of the building |
| `params.buildingName` | string | Yes | Building name (for logging) |
| `params.amtRemaining` | number | Yes | Outstanding amount (amount remaining) |
| `params.calculatedLPF` | number | Yes | Pre-calculated LPF from formula |
| `params.excludeFromRSB` | boolean | Yes | `custrecord_az_cms_exclude_from_rsb` value |
| `params.lpfNotApplied` | boolean | No | `custrecord_az_cms_lpf_not_applied` value |
| `params.fixedLPFRate` | number | No | `custrecord_azlpf_rsb_fixed_rate` value |
| `params.minimumLateFe` | number | No | LPF minimum threshold |
| `params.maximumLateFe` | number | No | LPF maximum cap |
| `params.medianLateFe` | boolean | No | Median checkbox flag |
| `params.minLateFe` | boolean | No | Min checkbox flag |

**Returns:** `number` - The final LPF amount to apply.

---

### `usesComplexLPFLogic(excludeFromRSB)` (Public)

Helper to check if a building uses complex LPF logic.

**Parameters:**

| Name | Type | Description |
|---|---|---|
| `excludeFromRSB` | boolean | `custrecord_az_cms_exclude_from_rsb` value |

**Returns:** `boolean` - `true` if the building uses complex LPF logic.

---

## Examples

### Example 1: LPF Not Applied (Master Override)

```
Building: Tower A
custrecord_az_cms_lpf_not_applied: CHECKED

Result: LPF = 0 (skipped entirely)
```

### Example 2: Fixed Rate

```
Building: Tower B
custrecord_az_cms_lpf_not_applied: NOT CHECKED
custrecord_az_cms_exclude_from_rsb: NOT CHECKED
custrecord_azlpf_rsb_fixed_rate: 150.00
Amount Remaining: 5000

Result: LPF = 150.00
```

### Example 3: Complex Logic - Case 5 (Median)

```
Building: Tower C
custrecord_az_cms_lpf_not_applied: NOT CHECKED
custrecord_az_cms_exclude_from_rsb: CHECKED
custrecord_az_cms_lpf_min_checkbox: NOT CHECKED
custrecord_az_cms_building_lpf_median: CHECKED
Minimum: 100, Maximum: 500
Calculated LPF: 250
Amount Remaining: 3000

Result: LPF = 250 (calculated amount kept because median is checked)
```

### Example 4: Complex Logic - Case 1 (Gate)

```
Building: Tower D
custrecord_az_cms_lpf_not_applied: NOT CHECKED
custrecord_az_cms_exclude_from_rsb: CHECKED
custrecord_az_cms_lpf_min_checkbox: CHECKED
Minimum: 200, Maximum: 500
Calculated LPF: 150
Amount Remaining: 3000

Result: LPF = 0 (calculated is below minimum, min checkbox acts as gate)
```

### Example 5: Zero Balance Override

```
Building: Tower E
custrecord_az_cms_exclude_from_rsb: CHECKED
Calculated LPF: 300
Amount Remaining: 0

Result: LPF = 0 (no outstanding balance, no fee)
```

---

## Change Log

| Date | Change | Author |
|---|---|---|
| Feb 2026 | Initial creation - extracted LPF logic into standalone module | - |
| Feb 2026 | Added fixed LPF rate logic (`custrecord_azlpf_rsb_fixed_rate`) | - |
| Mar 2026 | Added `custrecord_az_cms_lpf_not_applied` master override (returns 0 when checked) | - |