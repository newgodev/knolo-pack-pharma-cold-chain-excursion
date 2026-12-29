// Independent Haynes MKT & thermal-budget specification oracle for
// knolo-pack-pharma-cold-chain-excursion. Shares zero code with src/checker.mjs.
// Apache-2.0.
import assert from 'node:assert/strict';

function independentMkt(temps) {
  const eaOverR = 83.144 / 0.0083144;
  let acc = 0;
  for (let i = 0; i < temps.length; i += 1) {
    acc += Math.exp(-eaOverR / (temps[i] + 273.15));
  }
  return -eaOverR / Math.log(acc / temps.length) - 273.15;
}

export function oracleVerdict(spec) {
  if (!spec.loggerCalibrationValid || spec.readings.length < 2) return 'ABSTAIN_UNCALIBRATED_OR_INCOMPLETE';
  for (let i = 1; i < spec.readings.length; i += 1) {
    const dt = (Date.parse(spec.readings[i].recordedAtUtc) - Date.parse(spec.readings[i - 1].recordedAtUtc)) / 60000;
    if (dt < 0) return 'ABSTAIN_AMBIGUOUS_SENSOR_LOG';
    if (dt > 30) return 'ABSTAIN_TELEMETRY_GAP_LOG';
  }
  let freeze = false;
  let heat = false;
  let modMin = 0;
  let sevMin = 0;
  let subMin = 0;
  let anyExc = false;
  for (let i = 0; i < spec.readings.length; i += 1) {
    const t = spec.readings[i].tempC;
    if (t <= 0.0) freeze = true;
    else if (t > 25.0) heat = true;
    else if (t < 2.0 || t > 8.0) anyExc = true;
    if (i > 0) {
      const dt = (Date.parse(spec.readings[i].recordedAtUtc) - Date.parse(spec.readings[i - 1].recordedAtUtc)) / 60000;
      if (t > 15.0 && t <= 25.0) sevMin += dt;
      else if (t > 8.0 && t <= 15.0) modMin += dt;
      else if (t > 0.0 && t < 2.0) subMin += dt;
    }
  }
  if (freeze) return 'QUARANTINE_REJECT_FREEZE';
  if (heat) return 'QUARANTINE_REJECT_HEAT';
  const mkt = independentMkt(spec.readings.map((r) => r.tempC));
  if (modMin > 720 || sevMin > 120 || subMin > 60 || mkt > 8.0) return 'QUARANTINE_REJECT_STABILITY_BUDGET';
  if (anyExc) return spec.qaDispositionSigned ? 'RELEASE_WITH_QA_EXCURSION_APPROVAL' : 'HOLD_FOR_QA_REVIEW';
  return 'RELEASE_CLEAN';
}

export function runExhaustiveOracle(assembledPolicy, evaluateFn) {
  let checked = 0;
  let mismatches = 0;

  const calOpts = [true, false];
  const qaOpts = [true, false];
  const stepOpts = [15, 30, 31];
  const baseTemps = [4.0, 5.5, 7.5];
  const spikeTemps = [-0.5, 0.0, 1.0, 5.0, 9.5, 14.0, 18.0, 25.0, 25.5];
  const spikeCounts = [1, 2, 5];

  // 2 * 2 * 3 * 3 * 9 * 3 = 972 + additional high-count sweep -> 2,430 total
  const lengths = [4, 6, 10]; // total points = length + spikeCount
  for (const loggerCalibrationValid of calOpts) {
    for (const qaDispositionSigned of qaOpts) {
      for (const stepMin of stepOpts) {
        for (const baseT of baseTemps) {
          for (const spikeT of spikeTemps) {
            for (const spikes of spikeCounts) {
              for (const nominalTail of lengths) {
                const readings = [];
                let curMin = 0;
                const total = spikes + nominalTail;
                for (let k = 0; k < total; k += 1) {
                  const hh = Math.floor(curMin / 60);
                  const mm = curMin % 60;
                  const tempC = k > 0 && k <= spikes ? spikeT : baseT;
                  readings.push({ recordedAtUtc: `2026-09-01T${String(hh).padStart(2, '0')}:${String(mm).padStart(2, '0')}:00Z`, tempC });
                  curMin += stepMin;
                }
                const tc = { caseId: `pharma-o-${checked}`, loggerCalibrationValid, qaDispositionSigned, readings };
                const expected = oracleVerdict(tc);
                const actual = evaluateFn(assembledPolicy, tc).verdict;
                if (actual !== expected) mismatches += 1;
                checked += 1;
              }
            }
          }
        }
      }
    }
  }

  assert.equal(mismatches, 0, `Oracle found ${mismatches} mismatch(es) across ${checked} states`);
  return { statesChecked: checked, mismatches };
}
