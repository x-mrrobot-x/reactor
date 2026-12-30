import RuleDialogModel from "./rule-dialog.model.js";
import RuleDialogView from "./rule-dialog.view.js";
import AppState from "../../../core/app-state.js";
import Dialog from "../../../core/dialog.js";
import I18n from "../../../core/i18n.js";
import Registry from "../../../core/registry.js";
import Toast from "../../../core/toast.js";

let deps = {};

function promptActivateProvider(providerId) {
  if (AppState.getConfig().providers[providerId]?.enabled) return;
  Dialog.showConfirm({
    icon: Registry.PROVIDER_REGISTRY[providerId].icon,
    title: I18n.t("providers.confirmActivate.title"),
    text: I18n.t("providers.confirmActivate.text", { name: I18n.t(`providers.${providerId}.name`) }),
    cancelLabel: I18n.t("providers.confirmActivate.cancel"),
    confirmLabel: I18n.t("providers.confirmActivate.confirm"),
    onConfirm: () => deps.setProviderEnabled(providerId, true)
  });
}

async function save(draft, existingRule) {
  const errorKey = RuleDialogModel.validate(draft);
  if (errorKey) {
    Toast.show(I18n.t(errorKey), true);
    return;
  }

  const { id, mutateFn, message } = RuleDialogModel.buildSaveMutation(draft, existingRule);
  RuleDialogView.setSaving(true);
  const response = await AppState.mutateConfig(mutateFn, message);
  RuleDialogView.setSaving(false);
  if (response.ok === false) return;

  Dialog.close();
  deps.onRuleSaved(id);
  promptActivateProvider(draft.provider);
}

function open(rule) {
  const draft = RuleDialogModel.createDraft(rule);
  RuleDialogView.open(draft, {
    isEdit: !!rule,
    onSave: () => save(draft, rule)
  });
}

function init(injected) {
  deps = injected;
}

export default { init, open };
