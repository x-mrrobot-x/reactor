import AppState from "../../../core/app-state.js";
import I18n from "../../../core/i18n.js";
import Registry from "../../../core/registry.js";
import Utils from "../../../lib/utils.js";

const EMPTY_RULE = {
  enabled: true,
  name: "",
  provider: "keyboard",
  event: { type: "typed_text" },
  conditions: [],
  actions: []
};

function createDraft(rule) {
  const draft = Utils.deepClone(rule || EMPTY_RULE);
  if (rule) draft.provider = rule.providerId;
  return draft;
}

function createCondition(eventType) {
  const field = Registry.defaultConditionField(eventType);
  const operators = Registry.allowedOperatorsForEvent(eventType, field);
  return { field, operator: operators.length === 1 ? operators[0] : "contains", value: "" };
}

function createAction(eventType) {
  const [type] = Registry.allowedActionTypesForEvent(eventType);
  return { type, config: Registry.defaultActionConfig(type, eventType) };
}

function normalizeCondition(condition, eventType) {
  if (!Registry.conditionFieldsOfEvent(eventType).includes(condition.field)) {
    condition.field = Registry.defaultConditionField(eventType);
  }
  const operators = Registry.allowedOperatorsForEvent(eventType, condition.field);
  if (!operators.includes(condition.operator)) condition.operator = operators[0];
}

function normalizeProcessor(draft, action, index) {
  if (!Registry.ACTION_REGISTRY[action.type].producesVariable) return;
  if (!Registry.outputModeIds(draft.event.type).includes(action.config.outputMode)) {
    action.config.outputMode = "expose_variable";
  }
  const variables = Registry.availableVariablesAt(draft, index);
  if (!variables.includes(action.config.inputVariable)) {
    action.config.inputVariable = variables[0] || "";
  }
}

function setProvider(draft, provider) {
  draft.provider = provider;
  [draft.event.type] = Registry.eventsOfProvider(provider);
}

function normalizeForEvent(draft) {
  const eventType = draft.event.type;
  const allowedTypes = Registry.allowedActionTypesForEvent(eventType);
  const previousCount = draft.actions.length;

  delete draft.event.matchField;
  draft.conditions.forEach(condition => normalizeCondition(condition, eventType));
  if (Registry.isLockedConditionEvent(eventType) && !draft.conditions.length) {
    draft.conditions.push(createCondition(eventType));
  }
  draft.actions = draft.actions.filter(action => allowedTypes.includes(action.type));
  draft.actions.forEach((action, index) => normalizeProcessor(draft, action, index));
  return previousCount - draft.actions.length;
}

function moveItem(items, index, delta) {
  const [item] = items.splice(index, 1);
  items.splice(index + delta, 0, item);
}

function validate(draft) {
  if (!draft.name.trim()) return "ruleDialog.toast.nameRequired";
  if (!draft.actions.length) return "ruleDialog.toast.actionRequired";
  if (Registry.isLockedConditionEvent(draft.event.type)) {
    const trigger = draft.conditions.find(condition => condition.field === "input");
    if (!trigger?.value.trim()) return "ruleDialog.toast.triggerRequired";
  }
  return null;
}

function buildSaveMutation(draft, existingRule) {
  const id = existingRule ? existingRule.id : Utils.generateId("rule");
  const { enabled, event, conditions, actions } = Utils.deepClone(draft);
  const rule = { id, enabled, name: draft.name.trim(), event, conditions, actions };

  return {
    id,
    message: I18n.t(existingRule ? "rules.toast.updated" : "rules.toast.created"),
    mutateFn: () => {
      const target = AppState.getConfig().rules_by_provider[draft.provider];
      if (!existingRule) {
        target.unshift(rule);
        return;
      }
      const location = AppState.findRuleLocation(id);
      if (!location) throw new Error(I18n.t("rules.toast.notFound"));
      if (location.providerId === draft.provider) {
        location.arr[location.index] = rule;
      } else {
        location.arr.splice(location.index, 1);
        target.unshift(rule);
      }
    }
  };
}

export default {
  createDraft,
  createCondition,
  createAction,
  normalizeProcessor,
  normalizeForEvent,
  setProvider,
  moveItem,
  validate,
  buildSaveMutation
};
