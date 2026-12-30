import DEFAULT_CONFIG from "./default-config.js";
import Environment from "./env.js";
import EventBus from "./event-bus.js";
import GeminiKeys from "./gemini-keys.js";
import I18n from "./i18n.js";
import Registry from "./registry.js";
import Toast from "./toast.js";
import UiCache from "./ui-cache.js";
import Utils from "../lib/utils.js";

const PHASE = Object.freeze({ LOADING: "loading", FAILED: "failed", READY: "ready" });

const state = {
  phase: PHASE.LOADING,
  monitorActive: false,
  monitorStartedAt: null,
  accessibilityOn: true,
  clipboardOverlayPermission: true,
  config: {
    providers: {},
    rules_by_provider: {},
    settings: { ...Utils.deepClone(DEFAULT_CONFIG.settings), ...UiCache.read().appearance }
  }
};

let savedConfig = Utils.deepClone(state.config);
let saveLoop = null;
let hasUnsavedChanges = false;

function isObject(value) {
  return !!value && typeof value === "object" && !Array.isArray(value);
}

function normalizeConfig(config) {
  const normalized = Utils.deepClone(config || {});
  if (!isObject(normalized.providers)) normalized.providers = {};
  if (!isObject(normalized.rules_by_provider)) normalized.rules_by_provider = {};
  Registry.PROVIDER_IDS.forEach(id => {
    if (!isObject(normalized.providers[id])) normalized.providers[id] = { enabled: false };
    if (!Array.isArray(normalized.rules_by_provider[id])) normalized.rules_by_provider[id] = [];
  });
  if (!isObject(normalized.settings)) {
    normalized.settings = Utils.deepClone(DEFAULT_CONFIG.settings);
  }
  normalized.settings.gemini = GeminiKeys.normalizeSettings(
    normalized.settings.gemini,
    Registry.DEFAULT_GEMINI_MODEL
  );
  if (!isObject(normalized.stats)) normalized.stats = { rulesExecutedCount: 0 };
  return normalized;
}

function notify() {
  EventBus.emit("appstate:changed");
}

function cacheAppearance({ theme, language }) {
  UiCache.write({ appearance: { theme, language } });
}

function applyConfig(config) {
  state.config = normalizeConfig(config);
  savedConfig = Utils.deepClone(state.config);
  cacheAppearance(state.config.settings);
}

function applyRuntime(response) {
  if (typeof response.monitorActive === "boolean") state.monitorActive = response.monitorActive;
  if ("monitorStartedAt" in response) state.monitorStartedAt = response.monitorStartedAt || null;
  if ("accessibilityOn" in response) state.accessibilityOn = response.accessibilityOn;
}

function getPhase() {
  return state.phase;
}

function getConfig() {
  return state.config;
}

function getSettings() {
  return state.config.settings;
}

function getStats() {
  return state.config.stats || {};
}

function getActiveProviders() {
  return Registry.PROVIDER_IDS.filter(id => state.config.providers[id]?.enabled);
}

function getMonitorActive() {
  return state.monitorActive;
}

function getMonitorStartedAt() {
  return state.monitorStartedAt;
}

function getAccessibilityOn() {
  return state.accessibilityOn;
}

function getClipboardOverlayPermission() {
  return state.clipboardOverlayPermission;
}

function getAllRules() {
  return Registry.PROVIDER_IDS.flatMap(providerId =>
    (state.config.rules_by_provider[providerId] || []).map(rule => ({ ...rule, providerId }))
  );
}

function findRuleLocation(id) {
  for (const providerId of Registry.PROVIDER_IDS) {
    const arr = state.config.rules_by_provider[providerId] || [];
    const index = arr.findIndex(rule => rule.id === id);
    if (index !== -1) return { providerId, index, arr, rule: arr[index] };
  }
  return null;
}

async function flushChanges() {
  let response;
  do {
    hasUnsavedChanges = false;
    const snapshot = Utils.deepClone(state.config);
    response = await Environment.runAction("save_config", { config: snapshot });
    if (response.ok === false) {
      hasUnsavedChanges = false;
      state.config = Utils.deepClone(savedConfig);
      notify();
      return response;
    }
    savedConfig = snapshot;
    cacheAppearance(snapshot.settings);
    applyRuntime(response);
  } while (hasUnsavedChanges);
  notify();
  return response;
}

async function mutateConfig(mutateFn, successMessage) {
  if (state.phase !== PHASE.READY) {
    const error = I18n.t("system.notLoaded");
    Toast.show(error, true);
    notify();
    return { ok: false, error };
  }

  try {
    mutateFn();
  } catch (error) {
    Toast.show(error.message, true);
    return { ok: false, error: error.message };
  }

  hasUnsavedChanges = true;
  notify();
  if (!saveLoop) {
    saveLoop = flushChanges().finally(() => {
      saveLoop = null;
    });
  }

  const response = await saveLoop;
  if (response.ok === false) Toast.show(response.error, true);
  else if (successMessage) Toast.show(successMessage);
  return response;
}

async function toggleMonitor() {
  const action = state.monitorActive ? "stop_monitor" : "start_monitor";
  const response = await Environment.runAction(action);
  applyRuntime(response);
  notify();
  if (response.ok === false) Toast.show(response.error, true);
  else Toast.show(I18n.t(state.monitorActive ? "system.monitorStarted" : "system.monitorStopped"));
  return response;
}

async function exportConfig() {
  const response = await Environment.runAction("export_config");
  const { ok, error, fileName } = response;
  if (ok === false) Toast.show(I18n.t("system.exportFailed", { error }), true);
  else Toast.show(I18n.t("system.exportedTo", { fileName }));
  return response;
}

function announceExecutions() {
  const { rulesExecutedCount = 0, lastExecutedProvider } = getStats();
  const { executions } = UiCache.read();
  if (rulesExecutedCount === executions) return;
  UiCache.write({ executions: rulesExecutedCount });
  if (rulesExecutedCount > executions) {
    EventBus.emit("rules:executed", { providerId: lastExecutedProvider });
  }
}

async function refreshRuntime() {
  if (state.phase !== PHASE.READY || saveLoop) return;
  const status = await Environment.runAction("get_runtime");
  if (status.ok === false || saveLoop) return;
  applyRuntime(status);
  const { gemini } = state.config.settings;
  gemini.keyStates = status.gemini?.keyStates;
  gemini.activeKeyId = status.gemini?.activeKeyId;
  applyConfig({ ...state.config, stats: status.stats });
  notify();
  announceExecutions();
}

function setPhase(phase) {
  state.phase = phase;
  notify();
}

async function load() {
  setPhase(PHASE.LOADING);
  const status = await Environment.runAction("get_status");
  if (status.ok === false) {
    setPhase(PHASE.FAILED);
    return status;
  }

  applyRuntime(status);
  state.clipboardOverlayPermission = status.clipboardOverlayPermission !== false;
  applyConfig(status.config || DEFAULT_CONFIG);
  setPhase(PHASE.READY);
  announceExecutions();
  if (status.config) return { ok: true };
  return Environment.runAction("save_config", { config: state.config });
}

async function reloadConfig() {
  const status = await Environment.runAction("get_status");
  if (status.ok === false || !status.config || saveLoop) return;
  applyConfig(status.config);
  notify();
}

async function importConfig(parsed) {
  const response = await mutateConfig(() => {
    state.config = normalizeConfig({
      providers: parsed.providers,
      rules_by_provider: parsed.rules_by_provider,
      settings: parsed.settings,
      stats: getStats()
    });
  }, I18n.t("settings.toast.imported"));
  if (response.ok !== false) await reloadConfig();
  return response;
}

export default {
  PHASE,
  getPhase,
  getConfig,
  getSettings,
  getStats,
  getActiveProviders,
  getMonitorActive,
  getMonitorStartedAt,
  getAccessibilityOn,
  getClipboardOverlayPermission,
  getAllRules,
  findRuleLocation,
  mutateConfig,
  toggleMonitor,
  exportConfig,
  importConfig,
  refreshRuntime,
  load
};
