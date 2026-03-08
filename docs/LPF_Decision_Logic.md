# LPF Decision Logic

> **Module:** az_cms_lpf_calculator.js
> **Last Updated:** March 2026

---

## Decision Tree

```
START
  |
  |-- Is LPF Not Applied checked? (custrecord_az_cms_lpf_not_applied)
  |     |
  |     YES --> LPF = 0  [STOP]
  |     |
  |     NO
  |       |
  |       |-- Is Exclude from RSB checked? (custrecord_az_cms_exclude_from_rsb)
  |             |
  |             NO  --> [FIXED RATE PATH]
  |             |         |
  |             |         |-- Does fixed rate have a value? (custrecord_azlpf_rsb_fixed_rate)
  |             |               |
  |             |               YES --> LPF = fixed rate value
  |             |               |
  |             |               NO  --> LPF = 0
  |             |
  |             YES --> [COMPLEX PATH]
  |                       |
  |                       |-- Is Min Checkbox checked? (custrecord_az_cms_lpf_min_checkbox)
  |                             |
  |                             YES --> [MIN CHECKBOX LOGIC]
  |                             |         |
  |                             |         |-- Is calculatedLPF <= minimum?
  |                             |               |
  |                             |               YES --> LPF = 0        [Case 1]
  |                             |               |
  |                             |               NO  --> LPF = maximum  [Case 2]
  |                             |
  |                             NO  --> [STANDARD LOGIC]
  |                                       |
  |                                       |-- Are both minimum AND maximum blank?
  |                                             |
  |                                             YES --> LPF = calculatedLPF  [Case 7]
  |                                             |
  |                                             NO
  |                                               |
  |                                               |-- Is calculatedLPF < minimum?
  |                                               |     |
  |                                               |     YES --> LPF = minimum  [Case 3]
  |                                               |     |
  |                                               |     NO
  |                                               |       |
  |                                               |       |-- Is calculatedLPF between min and max?
  |                                               |       |     |
  |                                               |       |     YES
  |                                               |       |       |
  |                                               |       |       |-- Is Median checked?
  |                                               |       |             |
  |                                               |       |             YES --> LPF = calculatedLPF  [Case 5]
  |                                               |       |             |
  |                                               |       |             NO  --> LPF = maximum        [Case 4]
  |                                               |       |
  |                                               |       |-- Is calculatedLPF >= maximum?
  |                                               |             |
  |                                               |             YES --> LPF = maximum  [Case 6]
  |
  |-- FINAL CHECK: Is Amount Remaining = 0?
        |
        YES --> LPF = 0  (overrides any result above)
        |
        NO  --> LPF = result from above
```

---

## Case Summary Table

### Override Rules (checked first)

| Rule | Condition | Result |
|---|---|---|
| Master Override | custrecord_az_cms_lpf_not_applied = checked | LPF = **0** |
| Zero Balance | Amount Remaining = 0 | LPF = **0** |

### Fixed Rate Path (custrecord_az_cms_exclude_from_rsb = NOT checked)

| Condition | Result |
|---|---|
| Fixed rate has a numeric value | LPF = **fixed rate** |
| Fixed rate is empty / null | LPF = **0** |

### Complex Path (custrecord_az_cms_exclude_from_rsb = CHECKED)

#### When Min Checkbox IS Checked

| Case | Condition | Result | Explanation |
|---|---|---|---|
| 1 | calculatedLPF <= minimum | LPF = **0** | Below gate threshold, no fee |
| 2 | calculatedLPF > minimum | LPF = **maximum** | Above gate threshold, apply max |

#### When Min Checkbox IS NOT Checked

| Case | Condition | Result | Explanation |
|---|---|---|---|
| 3 | calculatedLPF < minimum | LPF = **minimum** | Floor: bump up to minimum |
| 4 | calculatedLPF between min and max, median NOT checked | LPF = **maximum** | Round up to maximum |
| 5 | calculatedLPF between min and max, median IS checked | LPF = **calculatedLPF** | Keep as-is (median preserves) |
| 6 | calculatedLPF >= maximum | LPF = **maximum** | Cap at maximum |
| 7 | Both minimum AND maximum are blank | LPF = **calculatedLPF** | No thresholds, use raw value |

---

## Building Record Fields Reference

| Field ID | Type | Purpose |
|---|---|---|
| custrecord_az_cms_lpf_not_applied | Checkbox | Master override - disables LPF entirely |
| custrecord_az_cms_exclude_from_rsb | Checkbox | Selects calculation path (Complex vs Fixed) |
| custrecord_azlpf_rsb_fixed_rate | Currency | Fixed LPF amount (Fixed path only) |
| custrecord_az_cms_building_lpf_minimum | Currency | Minimum LPF threshold (Complex path only) |
| custrecord_az_cms_building_lpf_maximum | Currency | Maximum LPF cap (Complex path only) |
| custrecord_az_cms_building_lpf_median | Checkbox | Preserves calculated amount between min/max |
| custrecord_az_cms_lpf_min_checkbox | Checkbox | Changes minimum to act as a gate (0 or max) |

---

## Worked Examples

### Example 1: Master Override

```
Input:
  LPF Not Applied       = CHECKED
  Exclude from RSB      = CHECKED
  Calculated LPF        = 500
  Amount Remaining      = 10,000

Decision Path: LPF Not Applied is CHECKED --> STOP
Result: LPF = 0
```

### Example 2: Fixed Rate Applied

```
Input:
  LPF Not Applied       = NOT CHECKED
  Exclude from RSB      = NOT CHECKED
  Fixed Rate            = 150.00
  Amount Remaining      = 5,000

Decision Path: Not overridden --> Fixed Rate Path --> Rate has value
Result: LPF = 150.00
```

### Example 3: Fixed Rate Empty

```
Input:
  LPF Not Applied       = NOT CHECKED
  Exclude from RSB      = NOT CHECKED
  Fixed Rate            = (empty)
  Amount Remaining      = 5,000

Decision Path: Not overridden --> Fixed Rate Path --> Rate is empty
Result: LPF = 0
```

### Example 4: Complex - Case 1 (Below Gate)

```
Input:
  LPF Not Applied       = NOT CHECKED
  Exclude from RSB      = CHECKED
  Min Checkbox          = CHECKED
  Minimum               = 200
  Maximum               = 500
  Calculated LPF        = 150
  Amount Remaining      = 3,000

Decision Path: Complex --> Min Checkbox ON --> 150 <= 200
Result: LPF = 0 (Case 1)
```

### Example 5: Complex - Case 2 (Above Gate)

```
Input:
  LPF Not Applied       = NOT CHECKED
  Exclude from RSB      = CHECKED
  Min Checkbox          = CHECKED
  Minimum               = 200
  Maximum               = 500
  Calculated LPF        = 350
  Amount Remaining      = 3,000

Decision Path: Complex --> Min Checkbox ON --> 350 > 200
Result: LPF = 500 (Case 2 - maximum applied)
```

### Example 6: Complex - Case 3 (Floor)

```
Input:
  LPF Not Applied       = NOT CHECKED
  Exclude from RSB      = CHECKED
  Min Checkbox          = NOT CHECKED
  Minimum               = 200
  Maximum               = 500
  Calculated LPF        = 100
  Amount Remaining      = 3,000

Decision Path: Complex --> Min Checkbox OFF --> 100 < 200
Result: LPF = 200 (Case 3 - bumped to minimum)
```

### Example 7: Complex - Case 4 (Round Up to Max)

```
Input:
  LPF Not Applied       = NOT CHECKED
  Exclude from RSB      = CHECKED
  Min Checkbox          = NOT CHECKED
  Median                = NOT CHECKED
  Minimum               = 100
  Maximum               = 500
  Calculated LPF        = 250
  Amount Remaining      = 3,000

Decision Path: Complex --> Min Checkbox OFF --> between min/max --> Median OFF
Result: LPF = 500 (Case 4 - rounded up to maximum)
```

### Example 8: Complex - Case 5 (Median Preserves)

```
Input:
  LPF Not Applied       = NOT CHECKED
  Exclude from RSB      = CHECKED
  Min Checkbox          = NOT CHECKED
  Median                = CHECKED
  Minimum               = 100
  Maximum               = 500
  Calculated LPF        = 250
  Amount Remaining      = 3,000

Decision Path: Complex --> Min Checkbox OFF --> between min/max --> Median ON
Result: LPF = 250 (Case 5 - calculated amount preserved)
```

### Example 9: Complex - Case 6 (Capped at Max)

```
Input:
  LPF Not Applied       = NOT CHECKED
  Exclude from RSB      = CHECKED
  Min Checkbox          = NOT CHECKED
  Minimum               = 100
  Maximum               = 500
  Calculated LPF        = 750
  Amount Remaining      = 3,000

Decision Path: Complex --> Min Checkbox OFF --> 750 >= 500
Result: LPF = 500 (Case 6 - capped at maximum)
```

### Example 10: Complex - Case 7 (No Thresholds)

```
Input:
  LPF Not Applied       = NOT CHECKED
  Exclude from RSB      = CHECKED
  Min Checkbox          = NOT CHECKED
  Minimum               = (blank)
  Maximum               = (blank)
  Calculated LPF        = 300
  Amount Remaining      = 3,000

Decision Path: Complex --> Min Checkbox OFF --> both min and max blank
Result: LPF = 300 (Case 7 - raw calculated value)
```

### Example 11: Zero Balance Override

```
Input:
  LPF Not Applied       = NOT CHECKED
  Exclude from RSB      = CHECKED
  Calculated LPF        = 300
  Amount Remaining      = 0

Decision Path: Complex path calculates 300 --> Amount Remaining = 0 override
Result: LPF = 0 (zero balance forces zero fee)
```

