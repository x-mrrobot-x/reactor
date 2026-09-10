import AppState from "../../core/app-state.js";
import Registry from "../../core/registry.js";
import I18n from "../../core/i18n.js";
import Utils from "../../lib/utils.js";

function actionSummary(action) {
  const label = I18n.t(`actions.${action.type}`);
  const cfg = action.config || {};
  let detail = "";
  if (cfg.text) detail = cfg.text;
  else if (cfg.url) detail = cfg.url;
  else if (cfg.query) detail = cfg.query;
  else if (cfg.title) detail = cfg.title;
  else if (cfg.task) detail = cfg.task;
  else if (cfg.package) detail = cfg.package;
  else if (cfg.language) detail = cfg.language;
  else if (cfg.systemInstructions) detail = cfg.systemInstructions;
  if (detail.length > 60) detail = `${detail.slice(0, 60)}…`;
  return { label, detail };
}

function conditionSummary(cond) {
  const op = Registry.CONDITION_OPERATOR_SYMBOLS[cond.operator] || cond.operator;
  const fieldLabel = cond.field ? `${cond.field} ` : "";
  return `${fieldLabel}${op} “${cond.value || ""}”`;
}

function ruleSearchText(rule) {
  const parts = [
    rule.name,
    I18n.t(`events.${rule.event.type}`),
    I18n.t(`providers.${rule.providerId}.name`)
  ];
  (rule.conditions || []).forEach(c => {
    parts.push(c.value);
    if (c.field) parts.push(c.field);
  });
  (rule.actions || []).forEach(a => {
    const s = actionSummary(a);
    parts.push(s.label, s.detail);
  });
  return parts.join(" ").toLowerCase();
}

function hasActiveFilters(filters) {
  return !!(filters.provider || filters.status);
}

function ruleMatchesFilters(rule, { query, filters }) {
  if (filters.provider && rule.providerId !== filters.provider) return false;
  if (filters.status === "active" && !rule.enabled) return false;
  if (filters.status === "inactive" && rule.enabled) return false;
  const q = query.trim().toLowerCase();
  if (q && !ruleSearchText(rule).includes(q)) return false;
  return true;
}

function filteredRules({ query, filters }) {
  const q = query.trim().toLowerCase();
  let rules = AppState.getAllRules();
  if (filters.provider) {
    rules = rules.filter(rule => rule.providerId === filters.provider);
  }
  if (filters.status === "active") {
    rules = rules.filter(rule => rule.enabled);
  } else if (filters.status === "inactive") {
    rules = rules.filter(rule => !rule.enabled);
  }
  if (q) {
    rules = rules.filter(rule => ruleSearchText(rule).includes(q));
  }
  return rules;
}

function emptyMessage({ query, filters }) {
  const hasQuery = !!query.trim();
  const hasFilters = hasActiveFilters(filters);
  if (hasQuery && hasFilters) return I18n.t("rules.empty.searchAndFilters");
  if (hasQuery) return I18n.t("rules.empty.search");
  if (hasFilters) return I18n.t("rules.empty.filters");
  return I18n.t("rules.empty.none");
}

function buildToggleMutation(rule) {
  const nextEnabled = !rule.enabled;
  return {
    message: nextEnabled ? I18n.t("rules.toast.activated") : I18n.t("rules.toast.deactivated"),
    mutateFn: () => {
      const loc = AppState.findRuleLocation(rule.id);
      if (!loc) throw new Error(I18n.t("rules.toast.notFound"));
      loc.rule.enabled = nextEnabled;
      return Object.assign({}, loc.rule, { providerId: loc.providerId });
    }
  };
}

function buildDuplicateMutation(rule) {
  return {
    message: I18n.t("rules.toast.duplicated"),
    mutateFn: () => {
      const loc = AppState.findRuleLocation(rule.id);
      if (!loc) throw new Error(I18n.t("rules.toast.notFound"));
      const clone = Utils.deepClone(loc.rule);
      clone.id = Utils.generateRuleId();
      clone.name = `${clone.name}${I18n.t("rules.duplicateSuffix")}`;
      loc.arr.unshift(clone);
      return Object.assign({}, clone, { providerId: loc.providerId });
    }
  };
}

function buildDeleteMutation(rule) {
  return {
    message: I18n.t("rules.toast.deleted"),
    mutateFn: () => {
      const loc = AppState.findRuleLocation(rule.id);
      if (!loc) throw new Error(I18n.t("rules.toast.notFound"));
      loc.arr.splice(loc.index, 1);
      return rule.id;
    }
  };
}

export default {
  actionSummary,
  conditionSummary,
  hasActiveFilters,
  ruleMatchesFilters,
  filteredRules,
  emptyMessage,
  buildToggleMutation,
  buildDuplicateMutation,
  buildDeleteMutation
};
