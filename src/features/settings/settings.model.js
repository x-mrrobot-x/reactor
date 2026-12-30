import AppState from "../../core/app-state.js";
import I18n from "../../core/i18n.js";
import Registry from "../../core/registry.js";
import GeminiKeys from "../../core/gemini-keys.js";

function readGemini() {
  return GeminiKeys.normalizeSettings(
    AppState.getSettings().gemini,
    Registry.DEFAULT_GEMINI_MODEL
  );
}

function isGeminiConfigured() {
  const gemini = readGemini();
  return !!gemini.model && GeminiKeys.hasUsableKey(gemini, Date.now());
}

function geminiModelLabel(model) {
  const option = Registry.GEMINI_MODEL_OPTIONS.find(([value]) => value === model);
  return option ? option[1] : model;
}

function geminiModelOptions(currentModel) {
  const options = Registry.GEMINI_MODEL_OPTIONS.slice();
  if (currentModel && !options.some(([value]) => value === currentModel)) {
    options.push([currentModel, currentModel]);
  }
  return options;
}

function summarizeGemini() {
  const gemini = readGemini();
  return {
    model: gemini.model,
    thinkingEnabled: gemini.thinkingEnabled,
    ...GeminiKeys.summarize(gemini, Date.now())
  };
}

function createGeminiDraft() {
  const gemini = readGemini();
  return {
    model: gemini.model,
    thinkingEnabled: gemini.thinkingEnabled,
    keys: gemini.keys.map(key => GeminiKeys.createDraftKey(key))
  };
}

function describeDraftKey(entry) {
  if (entry.testing) return { type: "testing" };
  if (!entry.enabled) return { type: "disabled" };

  if (entry.probe) {
    if (entry.probe.ok) return { type: "valid" };
    const decision = entry.probe.decision;
    const info = { reason: decision.reason, message: decision.message };
    if (decision.reason === GeminiKeys.REASON.INVALID_KEY) return { type: "invalid", ...info };
    if (
      decision.reason === GeminiKeys.REASON.QUOTA_DAILY ||
      decision.reason === GeminiKeys.REASON.RATE_LIMIT
    ) {
      return { type: "noQuota", ...info };
    }
    return { type: "error", ...info };
  }

  const gemini = readGemini();
  const saved = gemini.keys.find(key => key.id === entry.id);
  if (!saved || saved.key !== String(entry.key).trim() || saved.enabled !== entry.enabled) {
    return null;
  }

  const state = GeminiKeys.describe(gemini, saved.id, Date.now());
  if (state.status === GeminiKeys.STATUS.INVALID) {
    return { type: "invalid", reason: state.reason };
  }
  if (state.status === GeminiKeys.STATUS.COOLDOWN) {
    return { type: "cooldown", until: state.until, reason: state.reason };
  }
  return { type: state.active ? "inUse" : "ready" };
}

function validateGeminiDraft(draft) {
  if (GeminiKeys.hasDuplicateKeys(draft.keys)) {
    return { ok: false, errorKey: "settings.ai.toast.duplicateKey" };
  }
  return { ok: true };
}

function buildThemeMutation(theme) {
  return {
    message: I18n.t("settings.toast.saved"),
    mutateFn: () => {
      AppState.getConfig().settings.theme = theme;
    }
  };
}

function buildLanguageMutation(language) {
  return {
    message: I18n.t("settings.toast.saved"),
    mutateFn: () => {
      AppState.getConfig().settings.language = language;
    }
  };
}

function buildFileLoggingMutation(enabled) {
  return {
    message: I18n.t("settings.toast.saved"),
    mutateFn: () => {
      AppState.getConfig().settings.fileLoggingEnabled = enabled;
    }
  };
}

function buildGeminiMutation(draft) {
  const snapshot = {
    model: draft.model,
    thinkingEnabled: draft.thinkingEnabled,
    keys: draft.keys.map(({ id, label, key, enabled }) => ({ id, label, key, enabled }))
  };
  return {
    message: I18n.t("settings.toast.saved"),
    mutateFn: () => {
      const settings = AppState.getConfig().settings;
      const current = GeminiKeys.normalizeSettings(
        settings.gemini,
        Registry.DEFAULT_GEMINI_MODEL
      );
      settings.gemini = GeminiKeys.applyDraft(current, snapshot);
    }
  };
}

function isValidImportedConfig(parsed) {
  return !!(
    parsed &&
    typeof parsed === "object" &&
    parsed.providers &&
    parsed.rules_by_provider &&
    typeof parsed.rules_by_provider === "object"
  );
}

export default {
  readGemini,
  isGeminiConfigured,
  geminiModelLabel,
  geminiModelOptions,
  summarizeGemini,
  createGeminiDraft,
  describeDraftKey,
  validateGeminiDraft,
  buildThemeMutation,
  buildLanguageMutation,
  buildFileLoggingMutation,
  buildGeminiMutation,
  isValidImportedConfig
};
