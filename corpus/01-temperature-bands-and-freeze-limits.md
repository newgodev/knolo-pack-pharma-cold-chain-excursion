# Pharma Biologics Cold-Chain Temperature Bands and Hard Limits Policy

POLICY_PACK: knolo-pack-pharma-cold-chain-excursion
POLICY_VERSION: 2026.1
RULE_ID: temp-bands-freeze
KEYWORDS: pharma cold chain excursion policy rule temperature freeze heat limits

**Scope**

This synthetic cold-chain disposition policy governs fictional refrigerated
biologic lots `SYN-BIO-2026-88` (labeled 2.0 C to 8.0 C) across synthetic
distribution lanes `LANE-EU-01` through `LANE-AP-04`. All lot numbers, thermal
profiles, and sensor logs are 100% synthetic Apache-2.0 benchmark data.

**Temperature Band Thresholds**

- `NOMINAL_MIN_C = 2.0`
- `NOMINAL_MAX_C = 8.0`
- `HARD_FREEZE_REJECT_C = 0.0`
- `HARD_HEAT_REJECT_C = 25.0`
- `EXCURSION_WARN_MAX_C = 15.0`

1. Any verified sensor reading with `tempC <= 0.0` triggers immediate `QUARANTINE_REJECT_FREEZE`.
2. Any verified sensor reading with `tempC > 25.0` triggers immediate `QUARANTINE_REJECT_HEAT`.
3. Readings in `[2.0, 8.0]` are nominal; readings in `(0.0, 2.0)`, `(8.0, 15.0]`, and `(15.0, 25.0]` draw from cumulative stability excursion budgets.
