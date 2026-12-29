# Data Logger Calibration, Sampling Gap, and QA Release Policy

POLICY_PACK: knolo-pack-pharma-cold-chain-excursion
POLICY_VERSION: 2026.1
RULE_ID: logger-calibration-qa
KEYWORDS: pharma cold chain excursion policy rule logger calibration gap qa release

**Logger Integrity and QA Sign-Off Rules**

- `REQUIRE_CALIBRATED_LOGGER = true`
- `MAX_SAMPLING_GAP_MIN = 30`
- `REQUIRE_QA_SIGNOFF_FOR_EXCURSION_RELEASE = true`

1. If `loggerCalibrationValid !== true`, fail closed with `ABSTAIN_UNCALIBRATED_OR_INCOMPLETE`.
2. If any two consecutive sensor readings are separated by more than `30` minutes (`gapMin > 30`), fail closed with `ABSTAIN_TELEMETRY_GAP_LOG`.
3. When a shipment stays within all hard limits, excursion budgets, and MKT `<= 8.0` C:
   - Zero out-of-band readings yields `RELEASE_CLEAN`.
   - Bounded excursions with `qaDispositionSigned === true` yield `RELEASE_WITH_QA_EXCURSION_APPROVAL`.
   - Bounded excursions with `qaDispositionSigned === false` yield `HOLD_FOR_QA_REVIEW`.
