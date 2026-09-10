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

function sleep(ms) {
  return new Promise(resolve => setTimeout(resolve, ms));
}

function formatUptime(startedAt) {
  if (!startedAt) return "--";
  const elapsedMs = Date.now() - startedAt;
  if (elapsedMs < 1000) return "0s";
  const totalSeconds = Math.floor(elapsedMs / 1000);
  const hours = Math.floor(totalSeconds / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  const seconds = totalSeconds % 60;
  if (hours > 0) return `${hours}h ${String(minutes).padStart(2, "0")}m`;
  if (minutes > 0) return `${minutes}m ${String(seconds).padStart(2, "0")}s`;
  return `${seconds}s`;
}

function countLabel(count, singular, plural) {
  return `${count} ${count === 1 ? singular : plural}`;
}

function generateRuleId() {
  return `rule_${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`;
}

export default { deepClone, safeParseJSON, sleep, formatUptime, countLabel, generateRuleId };
