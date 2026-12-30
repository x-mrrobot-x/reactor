import SettingsModel from "./settings.model.js";
import SettingsView from "./settings.view.js";
import GeminiDialogView from "./gemini-dialog.view.js";
import AppState from "../../core/app-state.js";
import EventBus from "../../core/event-bus.js";
import GeminiProbe from "../../core/gemini-probe.js";
import I18n from "../../core/i18n.js";
import Motion from "../../core/motion.js";
import Navigation from "../../core/navigation.js";
import Theme from "../../core/theme.js";
import Toast from "../../core/toast.js";
import Utils from "../../lib/utils.js";

function savePreference(key, value) {
  const { mutateFn, message } = SettingsModel.buildPreferenceMutation(key, value);
  return AppState.mutateConfig(mutateFn, message);
}

const renderUI = Navigation.whenVisible("settings", SettingsView.render);

function openGeminiDialog() {
  const draft = SettingsModel.createGeminiDraft();
  GeminiDialogView.open(draft, {
    onSave: async () => {
      const { mutateFn, message } = SettingsModel.buildGeminiMutation(draft);
      const response = await AppState.mutateConfig(mutateFn, message);
      if (response.ok !== false) AppState.refreshRuntime();
      return response;
    },
    onTest: entry => GeminiProbe.probe(entry.key.trim(), draft.model)
  });
}

const handlers = {
  onThemeChange: event => {
    const { value } = event.target;
    Motion.reveal(event.target.parentNode, () => Theme.applyTheme(value));
    savePreference("theme", value);
  },

  onLanguageChange: event => {
    const { value } = event.target;
    I18n.setLocale(value);
    savePreference("language", value);
  },

  onFileLoggingChange: event => savePreference("fileLoggingEnabled", event.target.checked),

  onImportFileChange: async event => {
    const [file] = event.target.files;
    if (!file) return;
    const parsed = Utils.safeParseJSON(await file.text());
    event.target.value = "";

    if (!SettingsModel.isValidImportedConfig(parsed)) {
      Toast.show(I18n.t("settings.toast.invalidFile"), true);
      return;
    }

    await AppState.importConfig(parsed);
    I18n.setLocale(AppState.getSettings().language);
    Theme.applyTheme(AppState.getSettings().theme);
  },

  onNavigation: ({ page }) => {
    if (page === "settings") AppState.refreshRuntime();
  }
};

function attachEvents() {
  const els = SettingsView.getElements();
  els.themeSwitch.addEventListener("change", handlers.onThemeChange);
  els.langSelect.addEventListener("change", handlers.onLanguageChange);
  els.geminiConfigBtn.addEventListener("click", openGeminiDialog);
  els.fileLoggingToggle.addEventListener("change", handlers.onFileLoggingChange);
  els.exportConfigBtn.addEventListener("click", AppState.exportConfig);
  els.importConfigBtn.addEventListener("click", () => els.importFileInput.click());
  els.importFileInput.addEventListener("change", handlers.onImportFileChange);
  EventBus.on("appstate:changed", renderUI);
  EventBus.on("i18n:changed", renderUI);
  EventBus.on("navigation:changed", handlers.onNavigation);
}

function init() {
  SettingsView.init();
  attachEvents();
}

export default { init };
