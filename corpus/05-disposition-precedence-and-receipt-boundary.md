# Cold-Chain Disposition Precedence and Receipt Integrity Boundary

POLICY_PACK: knolo-pack-pharma-cold-chain-excursion
POLICY_VERSION: 2026.1
RULE_ID: disposition-boundary
KEYWORDS: pharma cold chain excursion policy rule precedence receipt integrity boundary

**Deterministic Verdict Precedence**

- `VERDICT_PRECEDENCE = INTEGRITY_REJECTED,ABSTAIN_INCOMPLETE_POLICY,ABSTAIN_UNCALIBRATED_OR_INCOMPLETE,ABSTAIN_TELEMETRY_GAP_LOG,ABSTAIN_AMBIGUOUS_SENSOR_LOG,QUARANTINE_REJECT_FREEZE,QUARANTINE_REJECT_HEAT,QUARANTINE_REJECT_STABILITY_BUDGET,HOLD_FOR_QA_REVIEW,RELEASE_WITH_QA_EXCURSION_APPROVAL,RELEASE_CLEAN`
- `REQUIRED_RULE_COUNT = 5`

**Receipt Integrity vs Release Claim Boundary**

1. Layer 1 (`knolo receipt verify` and `knolo receipt cite`) verifies cryptographic integrity of the pinned `.knolo` Knowledge Image and query replay bundle only.
2. Layer 2 (the deterministic offline MKT/excursion checker + independent cross-check oracle) separately evaluates lot stability from cited rules and thermal logs.
3. A receipt is an integrity check; it does not mean a claim is proven.
