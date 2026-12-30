function deepClone(value) {
  return JSON.parse(JSON.stringify(value));
}

function safeParseJSON(text) {
  try {
    return JSON.parse(text);
  } catch (error) {
    return null;
  }
}

function formatUptime(startedAt) {
  const totalSeconds = Math.max(0, Math.floor((Date.now() - (startedAt || Date.now())) / 1000));
  const days = Math.floor(totalSeconds / 86400);
  const hours = Math.floor((totalSeconds % 86400) / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  const seconds = totalSeconds % 60;
  if (days) return `${days}d ${String(hours).padStart(2, "0")}h`;
  if (hours) return `${hours}h ${String(minutes).padStart(2, "0")}m`;
  if (minutes) return `${minutes}m ${String(seconds).padStart(2, "0")}s`;
  return `${seconds}s`;
}

function groupDigits(value, separator) {
  return String(value).replace(/\B(?=(\d{3})+$)/g, separator);
}

const ELAPSED_UNITS = [
  ["day", 86400],
  ["hour", 3600],
  ["minute", 60]
];

function elapsedSince(timestamp) {
  const seconds = Math.max(0, Math.floor((Date.now() - timestamp) / 1000));
  const [unit, size] = ELAPSED_UNITS.find(([, size]) => seconds >= size) || ["now", 1];
  return { unit, n: Math.floor(seconds / size) };
}

function generateId(prefix) {
  return `${prefix}_${Date.now().toString(36)}${Math.random().toString(36).slice(2, 8)}`;
}

export default {
  deepClone,
  safeParseJSON,
  formatUptime,
  groupDigits,
  elapsedSince,
  generateId
};
