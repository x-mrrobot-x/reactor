const STATUS = Object.freeze({
  READY: "ready",
  COOLDOWN: "cooldown",
  INVALID: "invalid",
  DISABLED: "disabled"
});

const REASON = Object.freeze({
  QUOTA_DAILY: "quota_daily",
  RATE_LIMIT: "rate_limit",
  INVALID_KEY: "invalid_key",
  PRECONDITION: "precondition",
  SERVER_ERROR: "server_error",
  NETWORK: "network",
  TIMEOUT: "timeout",
  CLIENT_ERROR: "client_error"
});

const DAILY_QUOTA_PATTERN = /per_?day|per day|daily/i;
const INVALID_KEY_PATTERN = /api[_ ]key[_ ](not[_ ]valid|invalid|expired)|api key not found/i;
const PRECONDITION_PATTERN = /billing|not available in your country|location is not supported/i;
const TRANSIENT_STATUSES = ["INTERNAL", "UNAVAILABLE", "DEADLINE_EXCEEDED"];

function generateId() {
  return `key_${Date.now().toString(36)}${Math.random().toString(36).slice(2, 8)}`;
}

function isFiniteNumber(value) {
  return typeof value === "number" && Number.isFinite(value);
}

function sanitizeState(raw) {
  if (!raw || typeof raw !== "object") return null;
  if (raw.status !== STATUS.COOLDOWN && raw.status !== STATUS.INVALID) return null;
  const until = isFiniteNumber(raw.until) ? raw.until : 0;
  if (raw.status === STATUS.COOLDOWN && until <= 0) return null;
  return {
    status: raw.status,
    until,
    reason: typeof raw.reason === "string" ? raw.reason : "",
    code: isFiniteNumber(raw.code) ? raw.code : 0,
    lastErrorAt: isFiniteNumber(raw.lastErrorAt) ? raw.lastErrorAt : 0,
    streak: Number.isInteger(raw.streak) && raw.streak > 0 ? raw.streak : 0
  };
}

function resolveStatus(key, state, now) {
  if (!key.enabled) return STATUS.DISABLED;
  if (state && state.status === STATUS.INVALID) return STATUS.INVALID;
  if (state && state.status === STATUS.COOLDOWN && state.until > now) return STATUS.COOLDOWN;
  return STATUS.READY;
}

function normalizeSettings(raw, defaultModel) {
  const source = raw && typeof raw === "object" ? raw : {};
  const seen = new Set();
  const keys = [];

  (Array.isArray(source.keys) ? source.keys : []).forEach(item => {
    if (!item || typeof item !== "object") return;
    const secret = typeof item.key === "string" ? item.key.trim() : "";
    if (!secret) return;
    let id = typeof item.id === "string" && item.id ? item.id : generateId();
    while (seen.has(id)) id = generateId();
    seen.add(id);
    keys.push({
      id,
      label: typeof item.label === "string" ? item.label.trim() : "",
      key: secret,
      enabled: item.enabled !== false
    });
  });

  const rawStates =
    source.keyStates && typeof source.keyStates === "object" ? source.keyStates : {};
  const keyStates = {};
  keys.forEach(key => {
    const state = sanitizeState(rawStates[key.id]);
    if (state) keyStates[key.id] = state;
  });

  return {
    model: typeof source.model === "string" && source.model ? source.model : defaultModel,
    keys,
    thinkingEnabled: source.thinkingEnabled !== false,
    activeKeyId: keys.some(key => key.id === source.activeKeyId) ? source.activeKeyId : null,
    keyStates
  };
}

function describe(settings, id, now = Date.now()) {
  const key = settings.keys.find(item => item.id === id);
  if (!key) return null;
  const state = settings.keyStates[id];
  const status = resolveStatus(key, state, now);
  return {
    status,
    until: status === STATUS.COOLDOWN ? state.until : 0,
    reason: state ? state.reason : "",
    active: status === STATUS.READY && settings.activeKeyId === id
  };
}

function summarize(settings, now = Date.now()) {
  const summary = { total: settings.keys.length, ready: 0, cooldown: 0, invalid: 0, disabled: 0 };
  settings.keys.forEach(key => {
    summary[resolveStatus(key, settings.keyStates[key.id], now)] += 1;
  });
  return summary;
}

function hasUsableKey(settings, now = Date.now()) {
  const summary = summarize(settings, now);
  return summary.ready + summary.cooldown > 0;
}

function extractError(body) {
  const payload = Array.isArray(body) ? body[0] : body;
  const error = payload && typeof payload === "object" && payload.error ? payload.error : {};
  return {
    status: typeof error.status === "string" ? error.status : "",
    message: typeof error.message === "string" ? error.message : "",
    details: Array.isArray(error.details) ? error.details : []
  };
}

function detailsOfType(error, suffix) {
  return error.details.filter(
    detail => detail && typeof detail["@type"] === "string" && detail["@type"].endsWith(suffix)
  );
}

function quotaText(error) {
  const violations = [];
  detailsOfType(error, "QuotaFailure").forEach(detail => {
    (Array.isArray(detail.violations) ? detail.violations : []).forEach(violation => {
      violations.push(`${violation.quotaId || ""} ${violation.quotaMetric || ""}`);
    });
  });
  return `${violations.join(" ")} ${error.message}`;
}

function errorReasons(error) {
  return detailsOfType(error, "ErrorInfo")
    .map(detail => detail.reason || "")
    .join(" ");
}

function classifyFailure(input) {
  const source = input || {};
  const status = Number(source.status) || 0;
  const error = extractError(source.body);
  const message = error.message || source.message || "";
  const build = (reason, flags = {}) => ({
    rotate: true,
    transient: false,
    permanent: false,
    reason,
    status,
    message,
    ...flags
  });

  if (source.failure === "timeout") return build(REASON.TIMEOUT, { transient: true });
  if (source.failure === "network") return build(REASON.NETWORK, { transient: true });

  if (status === 429 || error.status === "RESOURCE_EXHAUSTED") {
    return build(
      DAILY_QUOTA_PATTERN.test(quotaText(error)) ? REASON.QUOTA_DAILY : REASON.RATE_LIMIT
    );
  }

  const detailText = `${error.status} ${message} ${errorReasons(error)}`;

  if (
    status === 401 ||
    status === 403 ||
    error.status === "UNAUTHENTICATED" ||
    error.status === "PERMISSION_DENIED" ||
    (status === 400 && INVALID_KEY_PATTERN.test(detailText))
  ) {
    return build(REASON.INVALID_KEY, { permanent: true });
  }

  if (
    error.status === "FAILED_PRECONDITION" ||
    (status === 400 && PRECONDITION_PATTERN.test(message))
  ) {
    return build(REASON.PRECONDITION);
  }

  if (status === 408 || status >= 500 || TRANSIENT_STATUSES.includes(error.status)) {
    return build(REASON.SERVER_ERROR, { transient: true });
  }

  return build(REASON.CLIENT_ERROR, { rotate: false });
}

function applyDraft(current, draft) {
  const previous = new Map(current.keys.map(key => [key.id, key]));
  const keys = [];
  const keyStates = {};

  (draft.keys || []).forEach(item => {
    const secret = String(item.key || "").trim();
    if (!secret) return;
    const before = item.id ? previous.get(item.id) : null;
    const id = before ? before.id : generateId();
    const enabled = item.enabled !== false;
    keys.push({ id, label: String(item.label || "").trim(), key: secret, enabled });

    const unchanged = before && before.key === secret && !(!before.enabled && enabled);
    if (unchanged && current.keyStates[id]) keyStates[id] = { ...current.keyStates[id] };
  });

  return {
    model: draft.model || current.model,
    thinkingEnabled: draft.thinkingEnabled !== false,
    keys,
    keyStates,
    activeKeyId: keys.some(key => key.id === current.activeKeyId) ? current.activeKeyId : null
  };
}

function createDraftKey(init = {}) {
  return {
    id: init.id || null,
    label: init.label || "",
    key: init.key || "",
    enabled: init.enabled !== false,
    probe: null
  };
}

function hasDuplicateKeys(keys) {
  const seen = new Set();
  return keys.some(item => {
    const secret = String(item.key || "").trim();
    if (!secret) return false;
    if (seen.has(secret)) return true;
    seen.add(secret);
    return false;
  });
}

export default {
  STATUS,
  REASON,
  normalizeSettings,
  describe,
  summarize,
  hasUsableKey,
  classifyFailure,
  applyDraft,
  createDraftKey,
  hasDuplicateKeys
};
