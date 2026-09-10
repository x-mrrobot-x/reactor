import AppState from "../../core/app-state.js";
import I18n from "../../core/i18n.js";

function isGeminiConfigured() {
  const gemini =
    (AppState.getConfig().settings && AppState.getConfig().settings.gemini) ||
    AppState.DEFAULT_CONFIG.settings.gemini;
  return !!(gemini.apiKey && gemini.apiKey.trim() && gemini.model);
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

function buildGeminiMutation({ model, apiKey }) {
  return {
    message: I18n.t("settings.toast.saved"),
    mutateFn: () => {
      AppState.getConfig().settings.gemini = { model, apiKey };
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
  isGeminiConfigured,
  buildThemeMutation,
  buildLanguageMutation,
  buildFileLoggingMutation,
  buildGeminiMutation,
  isValidImportedConfig
};
