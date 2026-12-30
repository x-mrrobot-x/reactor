import DOM from "../../lib/dom.js";
import AppState from "../../core/app-state.js";
import I18n from "../../core/i18n.js";
import SettingsModel from "./settings.model.js";

let elements = null;

function queryElements() {
  elements = {
    themeSelect: DOM.qs("#theme-select"),
    langSelect: DOM.qs("#lang-select"),
    geminiModelValue: DOM.qs("#gemini-model-value"),
    geminiThinkingValue: DOM.qs("#gemini-thinking-value"),
    geminiKeysValue: DOM.qs("#gemini-keys-value"),
    geminiWarning: DOM.qs("#gemini-warning"),
    geminiConfigBtn: DOM.qs("#gemini-config-btn"),
    fileLoggingToggle: DOM.qs("#file-logging-toggle"),
    exportConfigBtn: DOM.qs("#export-config-btn"),
    importConfigBtn: DOM.qs("#import-config-btn"),
    importFileInput: DOM.qs("#import-file-input")
  };
}

function getElements() {
  return elements;
}

function renderGeminiSummary() {
  const summary = SettingsModel.summarizeGemini();
  elements.geminiModelValue.textContent = SettingsModel.geminiModelLabel(summary.model);
  elements.geminiThinkingValue.textContent = I18n.t(
    summary.thinkingEnabled ? "settings.ai.thinkingOn" : "settings.ai.thinkingOff"
  );
  elements.geminiKeysValue.textContent = summary.total
    ? I18n.t("settings.ai.keysSummary", { ready: summary.ready, total: summary.total })
    : I18n.t("settings.ai.keysNone");
  elements.geminiWarning.textContent = SettingsModel.isGeminiConfigured()
    ? ""
    : I18n.t("settings.ai.apiKeyMissingWarning");
}

function applyToForm() {
  const settings = AppState.getSettings();
  elements.themeSelect.value = settings.theme || "dark";
  elements.langSelect.value = settings.language || "pt";
  elements.fileLoggingToggle.checked = !!settings.fileLoggingEnabled;
  renderGeminiSummary();
}

function init() {
  queryElements();
}

export default { init, getElements, applyToForm, renderGeminiSummary };
