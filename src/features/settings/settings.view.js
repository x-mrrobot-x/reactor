import DOM from "../../lib/dom.js";
import AppState from "../../core/app-state.js";
import I18n from "../../core/i18n.js";
import SettingsModel from "./settings.model.js";

let elements = null;

function queryElements() {
  elements = {
    themeSelect: DOM.qs("#theme-select"),
    langSelect: DOM.qs("#lang-select"),
    geminiModelSelect: DOM.qs("#gemini-model-select"),
    geminiApiKeyInput: DOM.qs("#gemini-api-key-input"),
    geminiApiKeyWarning: DOM.qs("#gemini-api-key-warning"),
    fileLoggingToggle: DOM.qs("#file-logging-toggle"),
    exportConfigBtn: DOM.qs("#export-config-btn"),
    importConfigBtn: DOM.qs("#import-config-btn"),
    importFileInput: DOM.qs("#import-file-input")
  };
}

function getElements() {
  return elements;
}

function updateGeminiWarning() {
  elements.geminiApiKeyWarning.textContent = SettingsModel.isGeminiConfigured()
    ? ""
    : I18n.t("settings.ai.apiKeyMissingWarning");
}

function applyToForm() {
  const settings = AppState.getSettings();
  const gemini = settings.gemini || AppState.DEFAULT_CONFIG.settings.gemini;
  elements.themeSelect.value = settings.theme || "dark";
  elements.langSelect.value = settings.language || "pt";
  elements.geminiModelSelect.value = gemini.model || "gemini-2.5-flash";
  elements.geminiApiKeyInput.value = gemini.apiKey || "";
  elements.fileLoggingToggle.checked = !!settings.fileLoggingEnabled;
  updateGeminiWarning();
}

function init() {
  queryElements();
}

export default { init, getElements, applyToForm, updateGeminiWarning };
