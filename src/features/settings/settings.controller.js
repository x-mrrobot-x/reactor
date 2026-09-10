import SettingsModel from "./settings.model.js";
import SettingsView from "./settings.view.js";
import AppState from "../../core/app-state.js";
import Theme from "../../core/theme.js";
import Toast from "../../core/toast.js";
import I18n from "../../core/i18n.js";
import EventBus from "../../core/event-bus.js";
import Utils from "../../lib/utils.js";

let isInitialized = false;

function saveTheme() {
  const { themeSelect } = SettingsView.getElements();
  Theme.applyTheme(themeSelect.value);
  const { mutateFn, message } = SettingsModel.buildThemeMutation(themeSelect.value);
  AppState.mutateConfig(mutateFn, message);
}

async function saveLanguage() {
  const { langSelect } = SettingsView.getElements();
  await I18n.setLocale(langSelect.value);
  const { mutateFn, message } = SettingsModel.buildLanguageMutation(langSelect.value);
  AppState.mutateConfig(mutateFn, message);
}

function saveFileLogging() {
  const { fileLoggingToggle } = SettingsView.getElements();
  const { mutateFn, message } = SettingsModel.buildFileLoggingMutation(
    fileLoggingToggle.checked
  );
  AppState.mutateConfig(mutateFn, message);
}

function saveGemini() {
  const { geminiModelSelect, geminiApiKeyInput } = SettingsView.getElements();
  const { mutateFn, message } = SettingsModel.buildGeminiMutation({
    model: geminiModelSelect.value,
    apiKey: geminiApiKeyInput.value
  });
  AppState.mutateConfig(mutateFn, message);
  SettingsView.updateGeminiWarning();
}

async function handleImportFile() {
  const { importFileInput } = SettingsView.getElements();
  const file = importFileInput.files[0];
  if (!file) return;
  const text = await file.text();
  const parsed = Utils.safeParseJSON(text);

  if (!SettingsModel.isValidImportedConfig(parsed)) {
    Toast.show(I18n.t("settings.toast.invalidFile"), true);
    importFileInput.value = "";
    return;
  }

  await AppState.importConfig(parsed);
  await I18n.setLocale(AppState.getSettings().language);
  SettingsView.applyToForm();
  importFileInput.value = "";
}

const handlers = {
  onThemeChange: saveTheme,
  onLanguageChange: saveLanguage,
  onGeminiChange: saveGemini,
  onFileLoggingChange: saveFileLogging,
  onExportClick: () =>
    AppState.performAction("export_config", { config: AppState.getConfig() }),
  onImportClick: () => SettingsView.getElements().importFileInput.click(),
  onImportFileChange: handleImportFile
};

function attachEvents() {
  const {
    themeSelect,
    langSelect,
    geminiModelSelect,
    geminiApiKeyInput,
    fileLoggingToggle,
    exportConfigBtn,
    importConfigBtn,
    importFileInput
  } = SettingsView.getElements();

  themeSelect.addEventListener("change", handlers.onThemeChange);
  langSelect.addEventListener("change", handlers.onLanguageChange);
  geminiModelSelect.addEventListener("change", handlers.onGeminiChange);
  geminiApiKeyInput.addEventListener("change", handlers.onGeminiChange);
  fileLoggingToggle.addEventListener("change", handlers.onFileLoggingChange);
  exportConfigBtn.addEventListener("click", handlers.onExportClick);
  importConfigBtn.addEventListener("click", handlers.onImportClick);
  importFileInput.addEventListener("change", handlers.onImportFileChange);
}

function init() {
  if (isInitialized) return;
  SettingsView.init();
  attachEvents();
  EventBus.on("i18n:changed", SettingsView.updateGeminiWarning);
  isInitialized = true;
}

export default { init, applyToForm: SettingsView.applyToForm };
