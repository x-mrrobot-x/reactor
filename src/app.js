import AppState from "./core/app-state.js";
import EventBus from "./core/event-bus.js";
import Logger from "./core/logger.js";
import Theme from "./core/theme.js";
import Toast from "./core/toast.js";
import Dialog from "./core/dialog.js";
import Icons from "./core/icons.js";
import I18n from "./core/i18n.js";
import Scrollbar from "./core/scrollbar.js";
import Navigation from "./core/navigation.js";

import DashboardController from "./features/dashboard/dashboard.controller.js";
import ProvidersController from "./features/providers/providers.controller.js";
import RulesController from "./features/rules/rules.controller.js";
import RuleDialogController from "./features/rules/rule-dialog/rule-dialog.controller.js";
import SettingsController from "./features/settings/settings.controller.js";

async function init() {
  try {
    Icons.init();
    Toast.init();
    Dialog.init();
    Scrollbar.init();
    Navigation.init();
    await I18n.init();

    DashboardController.init();
    ProvidersController.init();

    RuleDialogController.init({
      onRuleAdded: RulesController.patchAdded,
      onRuleUpdated: RulesController.patchUpdated,
      onRuleHighlight: RulesController.scrollToAndHighlight,
      setProviderEnabled: ProvidersController.setProviderEnabled
    });
    RulesController.init({ openRuleDialog: RuleDialogController.open });

    SettingsController.init();

    Theme.applyTheme(AppState.getSettings().theme);
    EventBus.emit("appstate:changed", { full: true });
    SettingsController.applyToForm();

    const result = await AppState.load();
    if (result.hardFail) {
      Toast.show(result.error, true);
      return;
    }

    await I18n.setLocale(AppState.getSettings().language || "pt");
    Theme.applyTheme(AppState.getSettings().theme);
    EventBus.emit("appstate:changed", { full: true });
    SettingsController.applyToForm();

    if (result.error) Toast.show(result.error, true);
  } catch (error) {
    Logger.error("Failed to initialize application:", error);
  }
}

export default { init };
