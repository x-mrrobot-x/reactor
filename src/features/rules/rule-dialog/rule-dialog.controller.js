import RuleDialogModel from "./rule-dialog.model.js";
import RuleDialogView from "./rule-dialog.view.js";
import AppState from "../../../core/app-state.js";
import Dialog from "../../../core/dialog.js";
import Toast from "../../../core/toast.js";
import Registry from "../../../core/registry.js";
import I18n from "../../../core/i18n.js";
import Utils from "../../../lib/utils.js";

let deps = {
  onRuleAdded: () => {},
  onRuleUpdated: () => {},
  onRuleHighlight: () => {},
  setProviderEnabled: () => {}
};

function confirmActivateProvider(providerId) {
  const provider = Registry.PROVIDER_REGISTRY[providerId] || {};
  const providerName = I18n.t(`providers.${providerId}.name`);

  Dialog.showConfirm({
    icon: provider.icon,
    title: I18n.t("providers.confirmActivate.title"),
    text: I18n.t("providers.confirmActivate.text", { name: providerName }),
    cancelLabel: I18n.t("providers.confirmActivate.cancel"),
    confirmLabel: I18n.t("providers.confirmActivate.confirm"),
    confirmVariant: "accent",
    onConfirm: () => {
      if (providerId === "clipboard" && !AppState.getClipboardOverlayPermission()) {
        Toast.show(I18n.t("providers.toast.clipboardPermission"), true);
      }
      deps.setProviderEnabled(providerId, true);
    }
  });
}

function maybePromptActivateProvider(providerId) {
  const provider = AppState.getConfig().providers[providerId];
  if (provider && provider.enabled) return;
  confirmActivateProvider(providerId);
}

function handleSave(draft, isEdit, existingRule) {
  const ruleId = isEdit ? existingRule.id : Utils.generateRuleId();
  const { mutateFn, message } = RuleDialogModel.buildSaveMutation(
    draft,
    isEdit,
    existingRule,
    ruleId
  );

  return AppState.mutateConfig(mutateFn, message, ({ finalRule, providerMoved }) => {
    if (!finalRule) return;
    if (isEdit) deps.onRuleUpdated(ruleId, finalRule, providerMoved);
    else deps.onRuleAdded(finalRule);
  }).then(response => {
    if (response.ok !== false) {
      maybePromptActivateProvider(draft.provider);
      deps.onRuleHighlight(ruleId);
    }
    return response;
  });
}

function open(existingRule) {
  const isEdit = !!existingRule;
  const draft = RuleDialogModel.createDraft(existingRule);
  RuleDialogView.open(draft, isEdit, {
    onSave: () => handleSave(draft, isEdit, existingRule)
  });
}

function init(injectedDeps) {
  deps = Object.assign({}, deps, injectedDeps);
}

export default { init, open };
