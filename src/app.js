import AppState from "./core/app-state.js";
import Backdrop from "./core/backdrop.js";
import Dialog from "./core/dialog.js";
import I18n from "./core/i18n.js";
import Logger from "./core/logger.js";
import Motion from "./core/motion.js";
import Navigation from "./core/navigation.js";
import Scrollbar from "./core/scrollbar.js";
import Theme from "./core/theme.js";
import Toast from "./core/toast.js";
import DOM from "./lib/dom.js";

import DashboardController from "./features/dashboard/dashboard.controller.js";
import ProvidersController from "./features/providers/providers.controller.js";
import RuleDialogController from "./features/rules/rule-dialog/rule-dialog.controller.js";
import RulesController from "./features/rules/rules.controller.js";
import SettingsController from "./features/settings/settings.controller.js";

async function loadState() {
  const result = await AppState.load();
  if (result.ok === false) {
    Dialog.showConfirm({
      title: I18n.t("system.loadFailed"),
      text: result.error,
      confirmLabel: I18n.t("system.retry"),
      onConfirm: loadState
    });
    return;
  }

  const { theme, language } = AppState.getSettings();
  Theme.applyTheme(theme);
  I18n.setLocale(language);
  DOM.qs(".app").classList.remove("loading");
}

function init() {
  try {
    Toast.init();
    Dialog.init();
    Scrollbar.init();
    Navigation.init();
    Backdrop.init();

    DashboardController.init({ openRule: RulesController.openDetails });
    ProvidersController.init();
    RuleDialogController.init({
      onRuleSaved: RulesController.scrollToAndHighlight,
      setProviderEnabled: ProvidersController.setProviderEnabled
    });
    RulesController.init({ openRuleDialog: RuleDialogController.open });
    SettingsController.init();

    Theme.applyTheme(AppState.getSettings().theme);
    I18n.init();
    Motion.enter(DOM.qsa(`#page-${Navigation.getActive()} .enter`));
    loadState();
  } catch (error) {
    Logger.error("Failed to initialize application:", error);
  }
}

export default { init };
