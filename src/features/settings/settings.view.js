import DOM from "../../lib/dom.js";
import AppState from "../../core/app-state.js";
import I18n from "../../core/i18n.js";
import SettingsModel from "./settings.model.js";

let elements = null;

function queryElements() {
  elements = {
    themeSwitch: DOM.qs("#theme-switch"),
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

function renderPreferences() {
  const settings = AppState.getSettings();
  DOM.qs(`[value="${settings.theme === "light" ? "light" : "dark"}"]`, elements.themeSwitch).checked = true;
  elements.langSelect.value = settings.language || "pt";
  elements.fileLoggingToggle.checked = !!settings.fileLoggingEnabled;
}

function renderGemini() {
  const summary = SettingsModel.summarizeGemini();
  DOM.setText(elements.geminiModelValue, SettingsModel.geminiModelLabel(summary.model));
  DOM.setText(
    elements.geminiThinkingValue,
    I18n.t(summary.thinkingEnabled ? "settings.ai.thinkingOn" : "settings.ai.thinkingOff")
  );
  DOM.setText(
    elements.geminiKeysValue,
    summary.total
      ? I18n.t("settings.ai.keysSummary", { ready: summary.ready, total: summary.total })
      : I18n.t("settings.ai.keysNone")
  );
  elements.geminiWarning.hidden = SettingsModel.isGeminiConfigured();
}

function render() {
  renderPreferences();
  renderGemini();
}

function init() {
  queryElements();
  DOM.qs("#about-logo").src = DOM.qs("#brand-logo").src;
}

export default { init, getElements, render };
