## Lane 3 Showcase Pack Submission: `knolo-pack-pharma-cold-chain-excursion` (Apache-2.0, Part of #294)

- **Repository:** https://github.com/newgodev/knolo-pack-pharma-cold-chain-excursion
- **License:** Apache-2.0 (`LICENSE` included; `knolo-box export --license Apache-2.0`, `findings: []`, `overrides: []`, `scopes: ["files"]`, never `--allow-private`)
- **Pinned Knowledge Image:** `proof/pharma-cold-chain-excursion.knolo` (`10322` bytes, `5` chunks, byte-identical deterministic rebuild verified)
- **Pinned `byteSha256`:** `b5300951ae19a9b022a3ad45fb085c85d0dc05fa48775ae2330da6fad88845b1`
- **Pinned `stateRoot`:** `sha256-e805bf2a3bf2f421957c6603a1aecf7433acd9bc1c895e0c64e14b28fdbbe405`
- **Independent Specification Oracle:** `2916` synthetic states cross-checked (`0` mismatches)
- **Pinned Packages:** `@knolo/cli@6.2.14`, `@knolo/box@0.1.4`, `@knolo/core@6.2.8`, `@knolo/mcp@0.2.7`
- **CI Workflow:** `.github/workflows/ci.yml` (Node 20 & Node 22 matrix running `npm ci --ignore-scripts --no-audit --no-fund`, `npm run demo`, `npm test`, and `npm run verify`; live GitHub Actions run URL to be added upon publication)

### What This Pack Demonstrates

Synthetic 2.0-8.0 C biologic cold-chain temperature excursion, cumulative stability budget, and Haynes Mean Kinetic Temperature (MKT) disposition Knowledge Image pack with separated receipt integrity verification, independent 2,916-state Haynes MKT oracle, and explicit sampling-gap/dual-probe-conflict fail-closed negative cases.

- Separates Layer 1 (`knolo receipt verify` / `cite` + pinned `.knolo` SHA-256 & `stateRoot`) from Layer 2 (offline thermal budget & Haynes MKT disposition checker).
- Includes a completely independent Haynes MKT & thermal-budget oracle (`src/oracle.mjs`, zero shared code with `src/checker.mjs`) cross-checking **2,916 thermal profile states** with **0 mismatches**.
- Includes explicit negative sensor-log cases (`negative-incomplete-sampling-gap` 45m > 30m blind gap, `negative-ambiguous-dual-probe-conflict` 4.0 C vs 11.2 C) failing closed to `ABSTAIN_TELEMETRY_GAP_LOG` / `ABSTAIN_AMBIGUOUS_SENSOR_LOG`, plus valid partial-receipt (`limit: 2`) -> `ABSTAIN_INCOMPLETE_POLICY`, tamper rejections, and full adversarial guards.

> **Receipt vs. Claim Boundary:** A receipt is an integrity check; it does not mean a claim is proven.

### Local `knolo receipt verify` Output (`@knolo/cli@6.2.14`)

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

### Local `knolo receipt cite` Output (`@knolo/cli@6.2.14`)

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

### Offline Checker, Independent Oracle & Negative Test Results

- `npm test` (`node --test test.mjs`): **6/6 tests pass (0 fail, 0 skipped)** covering Layer 1 verify/cite pin parity, all 7 synthetic domain cases (including incomplete & ambiguous log abstentions), independent `2916`-state specification oracle (`0` mismatches), valid partial-receipt (`limit: 2`) -> `ABSTAIN_INCOMPLETE_POLICY` separation proof, tampered receipt digest / tampered `.knolo` pack / mismatched pin fail-closed rejections (`INTEGRITY_REJECTED`), and adversarial untrusted inputs (revoked `Proxy`, `WeakRef`, `FinalizationRegistry`, `Symbol.toStringTag`, throwing getters/`.length` Proxy, sparse arrays, `-0`, `NaN`, `Infinity`, `__proto__`) with zero prototype mutation.
- `npm run verify`: `pureAscii: true`, `findingsCount: 0`, `byteIdenticalRebuild: true`, `tamperedReceiptRejected: true`, `tamperedPackRejected: true`, `casesVerified: 7`, `oracleStatesChecked: 2916`.

| Case ID | Expected Verdict | Actual Verdict | Layer 1 Receipt OK | Findings |
| --- | --- | --- | --- | ---: |
| `bounded-excursion-pending-qa-hold` | `HOLD_FOR_QA_REVIEW` | `HOLD_FOR_QA_REVIEW` | `True` | 1 |
| `bounded-excursion-qa-approved` | `RELEASE_WITH_QA_EXCURSION_APPROVAL` | `RELEASE_WITH_QA_EXCURSION_APPROVAL` | `True` | 1 |
| `clean-2c-to-8c-release` | `RELEASE_CLEAN` | `RELEASE_CLEAN` | `True` | 0 |
| `negative-ambiguous-dual-probe-conflict` | `ABSTAIN_AMBIGUOUS_SENSOR_LOG` | `ABSTAIN_AMBIGUOUS_SENSOR_LOG` | `True` | 1 |
| `negative-incomplete-sampling-gap` | `ABSTAIN_TELEMETRY_GAP_LOG` | `ABSTAIN_TELEMETRY_GAP_LOG` | `True` | 1 |
| `reject-freeze-breach-zero-c` | `QUARANTINE_REJECT_FREEZE` | `QUARANTINE_REJECT_FREEZE` | `True` | 1 |
| `reject-severe-budget-and-mkt-exceeded` | `QUARANTINE_REJECT_STABILITY_BUDGET` | `QUARANTINE_REJECT_STABILITY_BUDGET` | `True` | 2 |

### Entrant, License & AI Disclosure

I (`@newgodev`) am the human entrant, confirm the right to contribute all original synthetic corpus documents, code, and Knowledge Image artifacts under **Apache-2.0**, and stand behind this submission (References #294). Disclosed AI coding and audit assistance was used during development and testing; all builds, `knolo receipt verify`, `knolo receipt cite`, tamper checks, oracle sweeps, and offline tests were run and verified locally. A receipt is an integrity check; it does not mean a claim is proven.
