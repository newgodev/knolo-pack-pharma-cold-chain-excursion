// Deterministic corpus rule parser and query constants for
// knolo-pack-pharma-cold-chain-excursion.
// Apache-2.0.
import { createHash } from 'node:crypto';
import { safeIsArray } from './safe-input.mjs';

export const PACK_SLUG = 'pharma-cold-chain-excursion';
export const RECEIPT_DISCLAIMER = 'A receipt is an integrity check; it does not mean a claim is proven.';
export const CANONICAL_QUERY = 'pharma cold chain excursion policy rule';
export const PARTIAL_QUERY = 'pharma cold chain excursion policy rule';
export const REQUIRED_RULE_IDS = [
  'disposition-boundary',
  'logger-calibration-qa',
  'sensor-log-integrity',
  'stability-budget-mkt',
  'temp-bands-freeze',
];

export function sha256Hex(bytes) {
  return createHash('sha256').update(bytes).digest('hex');
}

function parseKv(text, key) {
  const re = new RegExp('`' + key + '\\s*=\\s*([^`\\r\\n]+)`');
  const m = text.match(re);
  return m ? m[1].trim() : null;
}

export function parseRuleChunk(text) {
  if (typeof text !== 'string') throw new Error('Chunk content must be a string');
  const idMatch = text.match(/^RULE_ID:\s*([a-z0-9-]+)\s*$/m);
  const packMatch = text.match(/^POLICY_PACK:\s*([a-z0-9-]+)\s*$/m);
  const verMatch = text.match(/^POLICY_VERSION:\s*([0-9.]+)\s*$/m);
  if (!idMatch || !packMatch || !verMatch) throw new Error('Malformed corpus chunk header');
  const ruleId = idMatch[1];
  const policyPack = packMatch[1];
  const policyVersion = verMatch[1];
  const params = {};

  if (ruleId === 'temp-bands-freeze') {
    params.nominalMinC = Number(parseKv(text, 'NOMINAL_MIN_C'));
    params.nominalMaxC = Number(parseKv(text, 'NOMINAL_MAX_C'));
    params.hardFreezeRejectC = Number(parseKv(text, 'HARD_FREEZE_REJECT_C'));
    params.hardHeatRejectC = Number(parseKv(text, 'HARD_HEAT_REJECT_C'));
    params.excursionWarnMaxC = Number(parseKv(text, 'EXCURSION_WARN_MAX_C'));
  } else if (ruleId === 'stability-budget-mkt') {
    params.maxModerateExcursionMin = Number(parseKv(text, 'MAX_CUMULATIVE_MODERATE_EXCURSION_MIN'));
    params.maxSevereExcursionMin = Number(parseKv(text, 'MAX_CUMULATIVE_SEVERE_EXCURSION_MIN'));
    params.maxSubNominalMin = Number(parseKv(text, 'MAX_CUMULATIVE_SUB_NOMINAL_MIN'));
    params.maxMktReleaseC = Number(parseKv(text, 'MAX_MKT_RELEASE_C'));
    params.deltaHKjMol = Number(parseKv(text, 'DELTA_H_KJ_MOL'));
    params.gasConstantKjMolK = Number(parseKv(text, 'GAS_CONSTANT_KJ_MOL_K'));
    params.kelvinOffset = Number(parseKv(text, 'KELVIN_OFFSET'));
  } else if (ruleId === 'logger-calibration-qa') {
    params.requireCalibratedLogger = parseKv(text, 'REQUIRE_CALIBRATED_LOGGER') === 'true';
    params.maxSamplingGapMin = Number(parseKv(text, 'MAX_SAMPLING_GAP_MIN'));
    params.requireQaSignoff = parseKv(text, 'REQUIRE_QA_SIGNOFF_FOR_EXCURSION_RELEASE') === 'true';
  } else if (ruleId === 'sensor-log-integrity') {
    params.minSensorReadings = Number(parseKv(text, 'MIN_SENSOR_READINGS'));
    params.maxDuplicateSensorDeltaC = Number(parseKv(text, 'MAX_DUPLICATE_SENSOR_DELTA_C'));
    params.rejectNonMonotonicTimestamps = parseKv(text, 'REJECT_NON_MONOTONIC_TIMESTAMPS') === 'true';
  } else if (ruleId === 'disposition-boundary') {
    params.verdictPrecedence = (parseKv(text, 'VERDICT_PRECEDENCE') || '').split(',').map((s) => s.trim()).filter(Boolean);
    params.requiredRuleCount = Number(parseKv(text, 'REQUIRED_RULE_COUNT'));
  }

  return { ruleId, policyPack, policyVersion, params };
}

export function assemblePolicyFromChunks(chunkTexts) {
  if (!safeIsArray(chunkTexts)) {
    return { complete: false, retrievedRuleIds: [], missingRuleIds: [...REQUIRED_RULE_IDS], policy: null };
  }
  const byId = new Map();
  for (const text of chunkTexts) {
    const parsed = parseRuleChunk(text);
    byId.set(parsed.ruleId, parsed);
  }
  const retrievedRuleIds = [...byId.keys()].sort();
  const missingRuleIds = REQUIRED_RULE_IDS.filter((id) => !byId.has(id));
  if (missingRuleIds.length > 0) return { complete: false, retrievedRuleIds, missingRuleIds, policy: null };

  return {
    complete: true,
    retrievedRuleIds,
    missingRuleIds: [],
    policy: {
      policyPack: byId.get('temp-bands-freeze').policyPack,
      policyVersion: byId.get('temp-bands-freeze').policyVersion,
      ...byId.get('temp-bands-freeze').params,
      ...byId.get('stability-budget-mkt').params,
      ...byId.get('logger-calibration-qa').params,
      ...byId.get('sensor-log-integrity').params,
      verdictPrecedence: byId.get('disposition-boundary').params.verdictPrecedence,
    },
  };
}
