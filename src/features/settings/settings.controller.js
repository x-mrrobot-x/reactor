import SettingsModel from "./settings.model.js";
import SettingsView from "./settings.view.js";
import GeminiDialogView from "./gemini-dialog.view.js";
import AppState from "../../core/app-state.js";
import GeminiProbe from "../../core/gemini-probe.js";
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

async function openGeminiDialog() {
  await AppState.refreshGeminiRuntime();
  const draft = SettingsModel.createGeminiDraft();
  GeminiDialogView.open(draft, {
    onSave: async () => {
      const { mutateFn, message } = SettingsModel.buildGeminiMutation(draft);
      const response = await AppState.mutateConfig(mutateFn, message);
      if (response.ok !== false) await AppState.refreshGeminiRuntime();
      return response;
    },
    onTest: entry => GeminiProbe.probe(entry.key.trim(), draft.model)
  });
}

function refreshOnSettingsPage(event) {
  if (event && event.page === "settings") AppState.refreshGeminiRuntime();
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
  onGeminiConfigClick: openGeminiDialog,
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
    geminiConfigBtn,
    fileLoggingToggle,
    exportConfigBtn,
    importConfigBtn,
    importFileInput
  } = SettingsView.getElements();

  themeSelect.addEventListener("change", handlers.onThemeChange);
  langSelect.addEventListener("change", handlers.onLanguageChange);
  geminiConfigBtn.addEventListener("click", handlers.onGeminiConfigClick);
  fileLoggingToggle.addEventListener("change", handlers.onFileLoggingChange);
  exportConfigBtn.addEventListener("click", handlers.onExportClick);
  importConfigBtn.addEventListener("click", handlers.onImportClick);
  importFileInput.addEventListener("change", handlers.onImportFileChange);
}

function init() {
  if (isInitialized) return;
  SettingsView.init();
  attachEvents();
  EventBus.on("i18n:changed", SettingsView.renderGeminiSummary);
  EventBus.on("appstate:changed", SettingsView.renderGeminiSummary);
  EventBus.on("navigation:changed", refreshOnSettingsPage);
  isInitialized = true;
}

export default { init, applyToForm: SettingsView.applyToForm };
