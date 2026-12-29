# Fail-Closed Rules for Incomplete and Ambiguous Thermal Sensor Logs

POLICY_PACK: knolo-pack-pharma-cold-chain-excursion
POLICY_VERSION: 2026.1
RULE_ID: sensor-log-integrity
KEYWORDS: pharma cold chain excursion policy rule sensor log incomplete ambiguous

**Sensor Completeness and Dual-Probe Consistency**

- `MIN_SENSOR_READINGS = 2`
- `MAX_DUPLICATE_SENSOR_DELTA_C = 0.5`
- `REJECT_NON_MONOTONIC_TIMESTAMPS = true`

1. Fewer than `2` sensor readings or missing/malformed timestamps triggers `ABSTAIN_UNCALIBRATED_OR_INCOMPLETE`.
2. Two sensor readings at the identical UTC timestamp differing by more than `0.5` C (`abs(t1 - t2) > 0.5`) triggers `ABSTAIN_AMBIGUOUS_SENSOR_LOG`.
3. Non-monotonic timestamps (`readings[i].ts < readings[i - 1].ts`) in an exported logger series triggers `ABSTAIN_AMBIGUOUS_SENSOR_LOG`.
