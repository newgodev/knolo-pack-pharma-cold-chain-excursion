# Cumulative Thermal Stability Budget and Mean Kinetic Temperature (MKT) Policy

POLICY_PACK: knolo-pack-pharma-cold-chain-excursion
POLICY_VERSION: 2026.1
RULE_ID: stability-budget-mkt
KEYWORDS: pharma cold chain excursion policy rule stability budget mkt kinetic

**Stability Budgets and Haynes MKT Constants**

- `MAX_CUMULATIVE_MODERATE_EXCURSION_MIN = 720`
- `MAX_CUMULATIVE_SEVERE_EXCURSION_MIN = 120`
- `MAX_CUMULATIVE_SUB_NOMINAL_MIN = 60`
- `MAX_MKT_RELEASE_C = 8.0`
- `DELTA_H_KJ_MOL = 83.144`
- `GAS_CONSTANT_KJ_MOL_K = 0.0083144`
- `KELVIN_OFFSET = 273.15`

1. Cumulative duration with `8.0 < tempC <= 15.0` must not exceed `720` minutes (12h).
2. Cumulative duration with `15.0 < tempC <= 25.0` must not exceed `120` minutes (2h).
3. Cumulative duration with `0.0 < tempC < 2.0` must not exceed `60` minutes (1h).
4. Haynes Mean Kinetic Temperature (`mktC`, computed across all valid readings using `deltaH = 83.144 kJ/mol`) must satisfy `mktC <= 8.0` C. Any budget or MKT breach triggers `QUARANTINE_REJECT_STABILITY_BUDGET`.
