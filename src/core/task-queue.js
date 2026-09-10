import Logger from "./logger.js";
import I18n from "./i18n.js";

const pendingCalls = new Map();

function generateCallId() {
  return `call_${Date.now().toString(36)}${Math.random().toString(36).slice(2, 8)}`;
}

function register(id, timeoutMs) {
  return new Promise(resolve => {
    const timer = setTimeout(() => expire(id, timeoutMs), timeoutMs);
    pendingCalls.set(id, { resolve, timer });
  });
}

function clear(id) {
  const entry = pendingCalls.get(id);
  if (entry) clearTimeout(entry.timer);
  pendingCalls.delete(id);
}

function expire(id, timeoutMs) {
  const entry = pendingCalls.get(id);
  if (!entry) return;
  clear(id);
  entry.resolve({
    ok: false,
    error: I18n.t("system.timeout", { ms: timeoutMs })
  });
}

function enqueue(timeoutMs) {
  let id = generateCallId();
  while (pendingCalls.has(id)) id = generateCallId();
  const promise = register(id, timeoutMs);
  return { id, promise };
}

function settle(id, payload) {
  const entry = pendingCalls.get(id);
  if (!entry) {
    Logger.warn(`task-queue: id desconhecido ou já resolvido (${id})`);
    return;
  }
  clear(id);
  entry.resolve(payload);
}

function fail(id, message) {
  const entry = pendingCalls.get(id);
  if (!entry) return;
  clear(id);
  entry.resolve({ ok: false, error: message });
}

export default { enqueue, settle, fail };
