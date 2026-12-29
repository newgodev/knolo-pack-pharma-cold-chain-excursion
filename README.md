# Knolo Pharma Biologics Cold-Chain Excursion & MKT Disposition Pack

`knolo-pack-pharma-cold-chain-excursion` is a standalone, offline-reproducible **Apache-2.0** Knolo Knowledge Image showcase pack (References `HiveForensics-AI/knolo-core#294`, Lane 3).

Synthetic 2.0-8.0 C biologic cold-chain temperature excursion, cumulative stability budget, and Haynes Mean Kinetic Temperature (MKT) disposition Knowledge Image pack with separated receipt integrity verification, independent 2,916-state Haynes MKT oracle, and explicit sampling-gap/dual-probe-conflict fail-closed negative cases.

> **Integrity vs. Claim Notice:** A receipt is an integrity check; it does not mean a claim is proven.

## Key Properties

- Separates Layer 1 (`knolo receipt verify` / `cite` + pinned `.knolo` SHA-256 & `stateRoot`) from Layer 2 (offline thermal budget & Haynes MKT disposition checker).
- Includes a completely independent Haynes MKT & thermal-budget oracle (`src/oracle.mjs`, zero shared code with `src/checker.mjs`) cross-checking **2,916 thermal profile states** with **0 mismatches**.
- Includes explicit negative sensor-log cases (`negative-incomplete-sampling-gap` 45m > 30m blind gap, `negative-ambiguous-dual-probe-conflict` 4.0 C vs 11.2 C) failing closed to `ABSTAIN_TELEMETRY_GAP_LOG` / `ABSTAIN_AMBIGUOUS_SENSOR_LOG`, plus valid partial-receipt (`limit: 2`) -> `ABSTAIN_INCOMPLETE_POLICY`, tamper rejections, and full adversarial guards.
- **100% Pure ASCII** across all source, documentation, corpus, and fixture files (enforced by `scripts/audit-pack.mjs`).
- **Zero network / zero live LLM dependency**: builds, mounts via `@knolo/mcp@0.2.7` stdio, exports redacted receipts via `@knolo/cli@6.2.14`, verifies, cites, and runs all offline checker + oracle tests cleanly on Node 20 and Node 22.
- **Zero secrets and zero private scopes**: built with `@knolo/box@0.1.4` (`files` scope only, `--license Apache-2.0`, `findings: []`, `overrides: []`, never passing `--allow-private`) and validated with `@knolo/core@6.2.8` `checkKnowledgePublishV5`.

## Pinned Knowledge Image (`Apache-2.0`)

| Property | Value |
| --- | --- |
| Repository | `https://github.com/newgodev/knolo-pack-pharma-cold-chain-excursion` |
| License | `Apache-2.0` |
| Image Path | `proof/pharma-cold-chain-excursion.knolo` |
| Format | Knolo V5 Knowledge Image (`.knolo`) |
| `byteSha256` | `b5300951ae19a9b022a3ad45fb085c85d0dc05fa48775ae2330da6fad88845b1` |
| `stateRoot` | `sha256-e805bf2a3bf2f421957c6603a1aecf7433acd9bc1c895e0c64e14b28fdbbe405` |
| Size / Chunks | `10322` bytes / `5` atomic chunks (`scopes: ["files"]`) |
| Independent Oracle | `2916` synthetic states cross-checked, `0` mismatches |
| Pinned Tooling | `@knolo/cli@6.2.14`, `@knolo/box@0.1.4`, `@knolo/core@6.2.8`, `@knolo/mcp@0.2.7` |
| Publish Audit | `findings: []`, `overrides: []`, `allowPrivateUsed: false` |

## Synthetic Corpus (`corpus/`)

All entities, identifiers, logs, and scenarios in this repository are 100% synthetic benchmark data created for this Apache-2.0 pack.

| File | `RULE_ID` | Summary |
| --- | --- | --- |
| `corpus/01-temperature-bands-and-freeze-limits.md` | `temp-bands-freeze` | Nominal 2.0-8.0 C band, hard freeze reject (<=0.0 C), hard heat reject (>25.0 C), and moderate/severe excursion bands. |
| `corpus/02-stability-budget-and-mkt.md` | `stability-budget-mkt` | Cumulative excursion ceilings (720 min moderate, 120 min severe, 60 min sub-nominal) and Haynes MKT <= 8.0 C (deltaH = 83.144 kJ/mol). |
| `corpus/03-logger-calibration-and-qa-release.md` | `logger-calibration-qa` | Mandatory logger calibration validity, 30-minute max sampling gap, and QA sign-off gate for bounded excursion release. |
| `corpus/04-incomplete-and-ambiguous-sensor-logs.md` | `sensor-log-integrity` | Fail-closed abstention on <2 readings, non-monotonic timestamps, and dual-probe conflicts (>0.5 C delta at same timestamp). |
| `corpus/05-disposition-precedence-and-receipt-boundary.md` | `disposition-boundary` | Deterministic disposition precedence and Layer 1 receipt integrity vs Layer 2 lot release boundary. |

## Architecture: Layer 1 (Receipt Integrity) vs. Layer 2 (Offline Policy Checker & Oracle)

1. **Layer 1 (`src/knolo-harness.mjs`):** Verifies the `.knolo` image's pinned `byteSha256` and `stateRoot`, executes `knolo receipt verify` and `knolo receipt cite` via `@knolo/cli@6.2.14`, and decodes cited chunks using fatal UTF-8 validation. Any tampered image byte, tampered receipt digest, or mismatched pin fails closed (`INTEGRITY_REJECTED`).
2. **Layer 2 (`src/checker.mjs`, `src/oracle.mjs`, `src/safe-input.mjs`):** Independently parses the cited rules (`src/rules.mjs`), evaluates synthetic cases deterministically, and cross-checks `2916` grid states against a zero-shared-code specification oracle (`src/oracle.mjs`). All untrusted object/array/prototype operations run inside defensive `try/catch` guards rejecting `-0`, `NaN`, `Infinity`, revoked `Proxy` objects, `WeakRef`, `FinalizationRegistry`, `Symbol.toStringTag` spoofing, throwing getters/`.length` Proxies, sparse arrays, and prototype-pollution keys with zero prototype mutation.
3. **Partial-Retrieval Proof:** Querying with `limit: 2` (`proof/partial-policy.receipt.json`) yields a cryptographically valid Knolo receipt (`verify.ok === true`), yet Layer 2 returns **`ABSTAIN_INCOMPLETE_POLICY`** because required rules `logger-calibration-qa, sensor-log-integrity, stability-budget-mkt` were omitted. A receipt is an integrity check; it does not mean a claim is proven.

## Quickstart & Offline Verification

```sh
npm ci --ignore-scripts --no-audit --no-fund
npm run demo
npm test
npm run verify
```

To rebuild the `.knolo` image and proof artifacts from scratch:

```sh
npm run build
npm run verify
```

## Recorded `knolo receipt verify` and `knolo receipt cite` Output (`@knolo/cli@6.2.14`)

```sh
node node_modules/@knolo/cli/bin/knolo.mjs receipt verify proof/full-policy.receipt.json --pack proof/pharma-cold-chain-excursion.knolo
```

```json
{
  "ok": true,
  "version": "knolo-receipt-bundle-v1",
  "type": "openclaw-knolo-query-v1",
  "receiptId": "qr_bb864c91497f4b70989630c1",
  "byteSha256": "b5300951ae19a9b022a3ad45fb085c85d0dc05fa48775ae2330da6fad88845b1",
  "stateRoot": "sha256-e805bf2a3bf2f421957c6603a1aecf7433acd9bc1c895e0c64e14b28fdbbe405",
  "principal": "box:reader",
  "redactedCaller": true,
  "integrity": "record-and-replay",
  "decision": "allow"
}
```

```sh
node node_modules/@knolo/cli/bin/knolo.mjs receipt cite proof/full-policy.receipt.json --pack proof/pharma-cold-chain-excursion.knolo
```

```json
{
  "version": "knolo-verified-answer-v1",
  "bundleSha256": "sha256-30cdadad62641e3b3370690f8ce57baa3163652c2a575df6404fadd4939e5944",
  "pack": {
    "byteSha256": "b5300951ae19a9b022a3ad45fb085c85d0dc05fa48775ae2330da6fad88845b1",
    "stateRoot": "sha256-e805bf2a3bf2f421957c6603a1aecf7433acd9bc1c895e0c64e14b28fdbbe405"
  }
}
```

## Synthetic Case Evaluation Summary (Layer 2 Offline Checker)

| Case ID | Expected Verdict | Actual Verdict | Layer 1 Receipt OK | Findings |
| --- | --- | --- | --- | ---: |
| `bounded-excursion-pending-qa-hold` | `HOLD_FOR_QA_REVIEW` | `HOLD_FOR_QA_REVIEW` | `True` | 1 |
| `bounded-excursion-qa-approved` | `RELEASE_WITH_QA_EXCURSION_APPROVAL` | `RELEASE_WITH_QA_EXCURSION_APPROVAL` | `True` | 1 |
| `clean-2c-to-8c-release` | `RELEASE_CLEAN` | `RELEASE_CLEAN` | `True` | 0 |
| `negative-ambiguous-dual-probe-conflict` | `ABSTAIN_AMBIGUOUS_SENSOR_LOG` | `ABSTAIN_AMBIGUOUS_SENSOR_LOG` | `True` | 1 |
| `negative-incomplete-sampling-gap` | `ABSTAIN_TELEMETRY_GAP_LOG` | `ABSTAIN_TELEMETRY_GAP_LOG` | `True` | 1 |
| `reject-freeze-breach-zero-c` | `QUARANTINE_REJECT_FREEZE` | `QUARANTINE_REJECT_FREEZE` | `True` | 1 |
| `reject-severe-budget-and-mkt-exceeded` | `QUARANTINE_REJECT_STABILITY_BUDGET` | `QUARANTINE_REJECT_STABILITY_BUDGET` | `True` | 2 |

## License, Entrant & AI Disclosure

- **License:** Apache License 2.0 (see [`LICENSE`](LICENSE)).
- **Entrant & Disclosure:** Human entrant `@newgodev` confirms authorship/right to contribute all original work in this repository under Apache-2.0 and stands behind this submission. AI coding and verification assistance was used during development and testing; all Knowledge Image builds, receipt verifications, citations, tamper checks, oracle sweeps, and offline checker runs were executed and verified directly.
- **Boundary Statement:** A receipt is an integrity check; it does not mean a claim is proven.
