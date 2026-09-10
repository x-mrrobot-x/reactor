import Utils from "../../../lib/utils.js";
import AppState from "../../../core/app-state.js";
import I18n from "../../../core/i18n.js";

function emptyRule() {
  return {
    id: null,
    enabled: true,
    name: "",
    provider: "keyboard",
    event: { type: "typed_text" },
    conditions: [],
    actions: []
  };
}

function createDraft(existingRule) {
  const draft = Utils.deepClone(existingRule || emptyRule());
  if (existingRule) draft.provider = existingRule.providerId;
  return draft;
}

function buildSaveMutation(draft, isEdit, existingRule, ruleId) {
  return {
    message: isEdit ? I18n.t("rules.toast.updated") : I18n.t("rules.toast.created"),
    mutateFn: () => {
      const persistedRule = {
        id: ruleId,
        enabled: isEdit ? draft.enabled : true,
        name: draft.name,
        event: Utils.deepClone(draft.event),
        conditions: Utils.deepClone(draft.conditions),
        actions: Utils.deepClone(draft.actions)
      };

      let providerMoved = false;
      const config = AppState.getConfig();

      if (isEdit) {
        const loc = AppState.findRuleLocation(existingRule.id);
        if (!loc) throw new Error(I18n.t("rules.toast.notFound"));
        if (loc.providerId === draft.provider) {
          loc.arr[loc.index] = persistedRule;
        } else {
          loc.arr.splice(loc.index, 1);
          if (!Array.isArray(config.rules_by_provider[draft.provider])) {
            config.rules_by_provider[draft.provider] = [];
          }
          config.rules_by_provider[draft.provider].unshift(persistedRule);
          providerMoved = true;
        }
      } else {
        if (!Array.isArray(config.rules_by_provider[draft.provider])) {
          config.rules_by_provider[draft.provider] = [];
        }
        config.rules_by_provider[draft.provider].unshift(persistedRule);
      }

      return {
        finalRule: Object.assign({}, persistedRule, { providerId: draft.provider }),
        providerMoved
      };
    }
  };
}

export default { emptyRule, createDraft, buildSaveMutation };
