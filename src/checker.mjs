// Layer 2: Deterministic offline pharmaceutical cold-chain excursion and
// Haynes Mean Kinetic Temperature (MKT) disposition checker.
// Completely separate from Knolo receipt integrity verification (Layer 1).
// A receipt is an integrity check; it does not mean a claim is proven.
// Apache-2.0.
import {
  isPlainObjectSafe,
  parseStrictUtcMs,
  safeArrayItem,
  safeArrayLength,
  safeBoolean,
  safeFiniteNumber,
  safeGet,
  safeIsArray,
  safeNonEmptyString,
} from './safe-input.mjs';
import { RECEIPT_DISCLAIMER } from './rules.mjs';

function pickHighestPrecedence(verdicts, precedenceList) {
  let best = 'RELEASE_CLEAN';
  let bestRank = precedenceList.indexOf(best);
  if (bestRank === -1) bestRank = precedenceList.length;
  for (const v of verdicts) {
    const rank = precedenceList.indexOf(v);
    if (rank !== -1 && rank < bestRank) {
      best = v;
      bestRank = rank;
    }
  }
  return best;
}

export function computeMktCelsius(readings, policy) {
  const ratio = policy.deltaHKjMol / policy.gasConstantKjMolK;
  let sumExp = 0;
  for (const r of readings) {
    const tempK = r.tempC + policy.kelvinOffset;
    sumExp += Math.exp(-ratio / tempK);
  }
  const meanExp = sumExp / readings.length;
  const mktK = -ratio / Math.log(meanExp);
  return mktK - policy.kelvinOffset;
}

export function evaluateColdChainCase(assembledPolicy, rawCase) {
  const baseMeta = { layer: 'offline-policy-decision', disclaimer: RECEIPT_DISCLAIMER };

  if (!isPlainObjectSafe(assembledPolicy) || assembledPolicy.complete !== true || !assembledPolicy.policy) {
    const missing = isPlainObjectSafe(assembledPolicy) && safeIsArray(assembledPolicy.missingRuleIds)
      ? assembledPolicy.missingRuleIds
      : ['unknown-policy-state'];
    return { ...baseMeta, ok: true, verdict: 'ABSTAIN_INCOMPLETE_POLICY', reason: `missing rules: ${missing.join(', ')}`, findings: [] };
  }
  const policy = assembledPolicy.policy;

  if (!isPlainObjectSafe(rawCase)) {
    return { ...baseMeta, ok: false, verdict: 'INVALID_INPUT_REJECTED', reason: 'case-must-be-plain-object', findings: [] };
  }

  const rCaseId = safeGet(rawCase, 'caseId');
  const rCal = safeGet(rawCase, 'loggerCalibrationValid');
  const rQa = safeGet(rawCase, 'qaDispositionSigned');
  const rReadings = safeGet(rawCase, 'readings');
  if ((!rCaseId.ok && !rCaseId.missing) || (!rCal.ok && !rCal.missing) || (!rQa.ok && !rQa.missing) || (!rReadings.ok && !rReadings.missing)) {
    return { ...baseMeta, ok: false, verdict: 'INVALID_INPUT_REJECTED', reason: 'throwing-getter-on-top-level-field', findings: [] };
  }

  const caseId = safeNonEmptyString(rCaseId.value);
  const cal = safeBoolean(rCal.value);
  const qa = safeBoolean(rQa.value);
  if (!caseId.ok || !cal.ok || !qa.ok) {
    return { ...baseMeta, ok: false, verdict: 'INVALID_INPUT_REJECTED', reason: 'invalid-top-level-parameters', findings: [] };
  }

  const readingsLen = rReadings.ok ? safeArrayLength(rReadings.value) : { ok: false, length: 0, reason: 'missing-readings' };
  if (!readingsLen.ok) {
    return { ...baseMeta, ok: false, verdict: 'INVALID_INPUT_REJECTED', reason: `readings:${readingsLen.reason}`, findings: [] };
  }

  const findings = [];
  const verdicts = [];

  if (policy.requireCalibratedLogger && !cal.value) {
    verdicts.push('ABSTAIN_UNCALIBRATED_OR_INCOMPLETE');
    findings.push({ kind: 'calibration', verdict: 'ABSTAIN_UNCALIBRATED_OR_INCOMPLETE', detail: 'loggerCalibrationValid=false' });
  }
  if (readingsLen.length < policy.minSensorReadings) {
    verdicts.push('ABSTAIN_UNCALIBRATED_OR_INCOMPLETE');
    findings.push({ kind: 'incomplete-log', verdict: 'ABSTAIN_UNCALIBRATED_OR_INCOMPLETE', detail: `readings=${readingsLen.length}<${policy.minSensorReadings}` });
  }

  const parsedReadings = [];
  const byTs = new Map();
  let prevMs = null;

  for (let i = 0; i < readingsLen.length; i += 1) {
    const item = safeArrayItem(rReadings.value, i);
    if (!item.ok || !isPlainObjectSafe(item.value)) {
      return { ...baseMeta, ok: false, verdict: 'INVALID_INPUT_REJECTED', reason: `readings[${i}]:invalid-object`, findings: [] };
    }
    const rTs = safeGet(item.value, 'recordedAtUtc');
    const rTemp = safeGet(item.value, 'tempC');
    if ((!rTs.ok && !rTs.missing) || (!rTemp.ok && !rTemp.missing)) {
      return { ...baseMeta, ok: false, verdict: 'INVALID_INPUT_REJECTED', reason: `readings[${i}]:throwing-getter`, findings: [] };
    }

    const temp = safeFiniteNumber(rTemp.value);
    if (!temp.ok || temp.value < -100 || temp.value > 100) {
      return { ...baseMeta, ok: false, verdict: 'INVALID_INPUT_REJECTED', reason: `readings[${i}].tempC:invalid-temperature`, findings: [] };
    }
    const ts = parseStrictUtcMs(rTs.value);
    if (!ts.ok) {
      verdicts.push('ABSTAIN_UNCALIBRATED_OR_INCOMPLETE');
      findings.push({ kind: 'incomplete-log', verdict: 'ABSTAIN_UNCALIBRATED_OR_INCOMPLETE', detail: `readings[${i}].recordedAtUtc:${ts.reason}` });
      continue;
    }

    if (prevMs !== null) {
      if (policy.rejectNonMonotonicTimestamps && ts.ms < prevMs) {
        verdicts.push('ABSTAIN_AMBIGUOUS_SENSOR_LOG');
        findings.push({ kind: 'ambiguous-log', verdict: 'ABSTAIN_AMBIGUOUS_SENSOR_LOG', detail: `non-monotonic-timestamp-at-${i}` });
      } else {
        const gapMin = (ts.ms - prevMs) / 60_000;
        if (gapMin > policy.maxSamplingGapMin) {
          verdicts.push('ABSTAIN_TELEMETRY_GAP_LOG');
          findings.push({ kind: 'sampling-gap', verdict: 'ABSTAIN_TELEMETRY_GAP_LOG', detail: `gapMin=${gapMin}>${policy.maxSamplingGapMin}` });
        }
      }
    }
    prevMs = ts.ms;

    if (byTs.has(ts.value)) {
      const prevTemp = byTs.get(ts.value);
      if (Math.abs(prevTemp - temp.value) > policy.maxDuplicateSensorDeltaC) {
        verdicts.push('ABSTAIN_AMBIGUOUS_SENSOR_LOG');
        findings.push({ kind: 'dual-probe-conflict', verdict: 'ABSTAIN_AMBIGUOUS_SENSOR_LOG', detail: `ts=${ts.value}:delta=${Math.abs(prevTemp - temp.value).toFixed(2)}C` });
      }
    } else {
      byTs.set(ts.value, temp.value);
    }

    parsedReadings.push({ ts: ts.value, ms: ts.ms, tempC: temp.value });
  }

  // Fail closed on log/calibration/gap/ambiguity defects before disposition
  const logVerdict = pickHighestPrecedence(verdicts, policy.verdictPrecedence);
  if (logVerdict.startsWith('ABSTAIN_')) {
    return { ...baseMeta, ok: true, caseId: caseId.value, verdict: logVerdict, reason: `fail-closed on ${findings.length} sensor/log defect(s)`, findings };
  }

  // Hard temperature breaches and cumulative excursion interval integration
  let moderateMin = 0;
  let severeMin = 0;
  let subNominalMin = 0;
  let anyExcursion = false;

  for (let i = 0; i < parsedReadings.length; i += 1) {
    const r = parsedReadings[i];
    if (r.tempC <= policy.hardFreezeRejectC) {
      verdicts.push('QUARANTINE_REJECT_FREEZE');
      findings.push({ kind: 'freeze', verdict: 'QUARANTINE_REJECT_FREEZE', detail: `tempC=${r.tempC}<=${policy.hardFreezeRejectC}` });
    } else if (r.tempC > policy.hardHeatRejectC) {
      verdicts.push('QUARANTINE_REJECT_HEAT');
      findings.push({ kind: 'heat', verdict: 'QUARANTINE_REJECT_HEAT', detail: `tempC=${r.tempC}>${policy.hardHeatRejectC}` });
    } else if (r.tempC < policy.nominalMinC || r.tempC > policy.nominalMaxC) {
      anyExcursion = true;
    }

    if (i > 0) {
      const dtMin = (r.ms - parsedReadings[i - 1].ms) / 60_000;
      if (r.tempC > policy.excursionWarnMaxC && r.tempC <= policy.hardHeatRejectC) {
        severeMin += dtMin;
      } else if (r.tempC > policy.nominalMaxC && r.tempC <= policy.excursionWarnMaxC) {
        moderateMin += dtMin;
      } else if (r.tempC > policy.hardFreezeRejectC && r.tempC < policy.nominalMinC) {
        subNominalMin += dtMin;
      }
    }
  }

  const mktC = computeMktCelsius(parsedReadings, policy);
  if (moderateMin > policy.maxModerateExcursionMin) {
    verdicts.push('QUARANTINE_REJECT_STABILITY_BUDGET');
    findings.push({ kind: 'moderate-budget', verdict: 'QUARANTINE_REJECT_STABILITY_BUDGET', detail: `moderateMin=${moderateMin}>${policy.maxModerateExcursionMin}` });
  }
  if (severeMin > policy.maxSevereExcursionMin) {
    verdicts.push('QUARANTINE_REJECT_STABILITY_BUDGET');
    findings.push({ kind: 'severe-budget', verdict: 'QUARANTINE_REJECT_STABILITY_BUDGET', detail: `severeMin=${severeMin}>${policy.maxSevereExcursionMin}` });
  }
  if (subNominalMin > policy.maxSubNominalMin) {
    verdicts.push('QUARANTINE_REJECT_STABILITY_BUDGET');
    findings.push({ kind: 'sub-nominal-budget', verdict: 'QUARANTINE_REJECT_STABILITY_BUDGET', detail: `subNominalMin=${subNominalMin}>${policy.maxSubNominalMin}` });
  }
  if (mktC > policy.maxMktReleaseC) {
    verdicts.push('QUARANTINE_REJECT_STABILITY_BUDGET');
    findings.push({ kind: 'mkt', verdict: 'QUARANTINE_REJECT_STABILITY_BUDGET', detail: `mktC=${mktC.toFixed(3)}>${policy.maxMktReleaseC}` });
  }

  if (verdicts.length === 0 && anyExcursion) {
    if (policy.requireQaSignoff && !qa.value) {
      verdicts.push('HOLD_FOR_QA_REVIEW');
      findings.push({ kind: 'qa-hold', verdict: 'HOLD_FOR_QA_REVIEW', detail: 'bounded-excursion-awaiting-qa-signoff' });
    } else {
      verdicts.push('RELEASE_WITH_QA_EXCURSION_APPROVAL');
      findings.push({ kind: 'qa-approved', verdict: 'RELEASE_WITH_QA_EXCURSION_APPROVAL', detail: 'bounded-excursion-qa-signed' });
    }
  }

  const finalVerdict = pickHighestPrecedence(verdicts, policy.verdictPrecedence);
  return {
    ...baseMeta,
    ok: true,
    caseId: caseId.value,
    verdict: finalVerdict,
    metrics: { mktC: Number(mktC.toFixed(4)), moderateMin, severeMin, subNominalMin },
    reason: findings.length === 0 ? 'nominal-cold-chain' : `${findings.length} thermal finding(s)`,
    findings,
  };
}

export function combineIntegrityAndDecision(receiptCheck, policyDecision) {
  if (!isPlainObjectSafe(receiptCheck) || receiptCheck.ok !== true) {
    return { ok: false, finalVerdict: 'INTEGRITY_REJECTED', receiptCheck, policyDecision: null, disclaimer: RECEIPT_DISCLAIMER };
  }
  return { ok: policyDecision.ok, finalVerdict: policyDecision.verdict, receiptCheck, policyDecision, disclaimer: RECEIPT_DISCLAIMER };
}
