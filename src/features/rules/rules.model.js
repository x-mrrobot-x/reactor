import AppState from "../../core/app-state.js";
import I18n from "../../core/i18n.js";
import Registry from "../../core/registry.js";
import Utils from "../../lib/utils.js";

const DETAIL_FIELDS = [
  "text",
  "url",
  "query",
  "title",
  "task",
  "package",
  "language",
  "systemInstructions"
];

function actionDetail(action) {
  const config = action.config || {};
  const field = DETAIL_FIELDS.find(key => config[key]);
  if (!field) return "";
  return field === "language" ? I18n.t(`languages.${config.language}`) : config[field];
}

function conditionParts(condition) {
  return {
    field: condition.field || "input",
    symbol: Registry.CONDITION_OPERATOR_SYMBOLS[condition.operator] || condition.operator,
    value: condition.value || ""
  };
}

function flowParts(rule) {
  return [
    I18n.t(`events.${rule.event.type}`),
    I18n.t("rules.flow.condition", { n: rule.conditions.length }),
    I18n.t("rules.flow.action", { n: rule.actions.length })
  ];
}

function mainIcon(rule) {
  const action = rule.actions[0];
  return (action && Registry.ACTION_REGISTRY[action.type]?.icon) || "bolt";
}

function searchText(rule) {
  return [
    rule.name,
    I18n.t(`events.${rule.event.type}`),
    I18n.t(`providers.${rule.providerId}.name`),
    ...rule.conditions.flatMap(condition => [condition.value, condition.field]),
    ...rule.actions.flatMap(action => [I18n.t(`actions.${action.type}`), actionDetail(action)])
  ]
    .join(" ")
    .toLowerCase();
}

function hasActiveFilters(filters) {
  return !!(filters.provider || filters.status);
}

function filteredRules({ query, filters }) {
  const text = query.trim().toLowerCase();
  return AppState.getAllRules().filter(
    rule =>
      (!filters.provider || rule.providerId === filters.provider) &&
      (!filters.status || rule.enabled === (filters.status === "active")) &&
      (!text || searchText(rule).includes(text))
  );
}

function emptyMessage({ query, filters }) {
  const hasQuery = !!query.trim();
  if (hasQuery && hasActiveFilters(filters)) return I18n.t("rules.empty.searchAndFilters");
  if (hasQuery) return I18n.t("rules.empty.search");
  if (hasActiveFilters(filters)) return I18n.t("rules.empty.filters");
  return I18n.t("rules.empty.none");
}

function locate(rule) {
  const location = AppState.findRuleLocation(rule.id);
  if (!location) throw new Error(I18n.t("rules.toast.notFound"));
  return location;
}

function buildToggleMutation(rule) {
  const enabled = !rule.enabled;
  return {
    message: I18n.t(enabled ? "rules.toast.activated" : "rules.toast.deactivated"),
    mutateFn: () => {
      locate(rule).rule.enabled = enabled;
    }
  };
}

function buildDuplicateMutation(rule) {
  const id = Utils.generateId("rule");
  return {
    id,
    message: I18n.t("rules.toast.duplicated"),
    mutateFn: () => {
      const { arr, index, rule: source } = locate(rule);
      const name = `${source.name}${I18n.t("rules.duplicateSuffix")}`;
      arr.splice(index + 1, 0, { ...Utils.deepClone(source), id, name });
    }
  };
}

function buildDeleteMutation(rule) {
  return {
    message: I18n.t("rules.toast.deleted"),
    mutateFn: () => {
      const { arr, index } = locate(rule);
      arr.splice(index, 1);
    }
  };
}

export default {
  actionDetail,
  conditionParts,
  flowParts,
  mainIcon,
  hasActiveFilters,
  filteredRules,
  emptyMessage,
  buildToggleMutation,
  buildDuplicateMutation,
  buildDeleteMutation
};
