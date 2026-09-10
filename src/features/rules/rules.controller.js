import RulesModel from "./rules.model.js";
import RulesView from "./rules.view.js";
import AppState from "../../core/app-state.js";
import EventBus from "../../core/event-bus.js";
import Dialog from "../../core/dialog.js";
import I18n from "../../core/i18n.js";

let isInitialized = false;
let searchQuery = "";
let filters = { provider: "", status: "" };
let viewMode = "grouped";
let openRuleDialog = () => {};

function filterState() {
  return { query: searchQuery, filters };
}

function renderCurrentList() {
  const rules = RulesModel.filteredRules(filterState());
  const message = RulesModel.emptyMessage(filterState());
  RulesView.renderList(rules, message, viewMode);
}

function updateStats() {
  const rules = AppState.getAllRules();
  RulesView.countLabelUpdate(rules.length, rules.filter(r => r.enabled).length);
}

function syncViewModeFromConfig() {
  const saved = AppState.getSettings().ruleViewMode;
  if (!saved || saved === viewMode) return;
  viewMode = saved;
  RulesView.viewModeButtons(viewMode);
}

function toggleRule(rule) {
  const { mutateFn, message } = RulesModel.buildToggleMutation(rule);
  return AppState.mutateConfig(mutateFn, message, updatedRule => {
    if (!updatedRule) return;
    const matches = RulesModel.ruleMatchesFilters(updatedRule, filterState());
    RulesView.patchUpdated(
      updatedRule.id,
      updatedRule,
      false,
      matches,
      viewMode,
      RulesModel.emptyMessage(filterState())
    );
  });
}

function duplicateRule(rule) {
  const { mutateFn, message } = RulesModel.buildDuplicateMutation(rule);
  return AppState.mutateConfig(mutateFn, message, clonedRule => {
    if (!clonedRule) return;
    const matches = RulesModel.ruleMatchesFilters(clonedRule, filterState());
    RulesView.patchAdded(clonedRule, matches, viewMode);
    RulesView.scrollToAndHighlight(clonedRule.id);
  });
}

function deleteRule(rule) {
  const { mutateFn, message } = RulesModel.buildDeleteMutation(rule);
  return AppState.mutateConfig(mutateFn, message, ruleId => {
    RulesView.patchRemoved(ruleId, RulesModel.emptyMessage(filterState()));
  });
}

function confirmDeleteRule(rule) {
  Dialog.showConfirm({
    title: I18n.t("rules.confirmDelete.title"),
    text: I18n.t("rules.confirmDelete.text", { name: rule.name }),
    confirmLabel: I18n.t("rules.confirmDelete.confirm"),
    confirmVariant: "danger",
    onConfirm: () => deleteRule(rule)
  });
}

function editRule(rule) {
  openRuleDialog(rule);
}

function openDetails(rule, originEl) {
  RulesView.openDetailsDialog(rule, originEl, {
    onToggle: toggleRule,
    onEdit: editRule,
    onDuplicate: duplicateRule,
    onDelete: confirmDeleteRule
  });
}

function patchAdded(rule) {
  const matches = RulesModel.ruleMatchesFilters(rule, filterState());
  RulesView.patchAdded(rule, matches, viewMode);
}

function patchUpdated(ruleId, rule, moved) {
  const matches = RulesModel.ruleMatchesFilters(rule, filterState());
  RulesView.patchUpdated(ruleId, rule, moved, matches, viewMode, RulesModel.emptyMessage(filterState()));
}

function scrollToAndHighlight(ruleId) {
  RulesView.scrollToAndHighlight(ruleId);
}

function setViewMode(mode) {
  if (viewMode === mode) return;
  viewMode = mode;
  RulesView.viewModeButtons(viewMode);
  renderCurrentList();
  AppState.mutateConfig(() => {
    AppState.getConfig().settings.ruleViewMode = mode;
  });
}

const handlers = {
  onAddRuleClick: () => openRuleDialog(null),

  onListClick: event => {
    const target = event.target.closest("[data-action]");
    const row = event.target.closest("[data-rule-id]");
    if (!target || !row) return;
    const rule = AppState.getAllRules().find(r => r.id === row.dataset.ruleId);
    if (!rule) return;

    switch (target.dataset.action) {
      case "toggle":
        toggleRule(rule);
        break;
      case "edit":
        editRule(rule);
        break;
      case "duplicate":
        duplicateRule(rule);
        break;
      case "delete":
        confirmDeleteRule(rule);
        break;
      case "details":
        openDetails(rule, row);
        break;
    }
  },

  onSearchInput: () => {
    const { ruleSearchInput } = RulesView.getElements();
    searchQuery = ruleSearchInput.value;
    renderCurrentList();
  },

  onFilterToggleClick: () => {
    if (RulesView.isFilterPanelOpen()) RulesView.closeFilterPanel();
    else RulesView.openFilterPanel();
  },

  onFilterProviderChange: () => {
    const { ruleFilterProvider } = RulesView.getElements();
    filters.provider = ruleFilterProvider.value;
    RulesView.filterIndicator(RulesModel.hasActiveFilters(filters));
    renderCurrentList();
  },

  onFilterStatusChange: () => {
    const { ruleFilterStatus } = RulesView.getElements();
    filters.status = ruleFilterStatus.value;
    RulesView.filterIndicator(RulesModel.hasActiveFilters(filters));
    renderCurrentList();
  },

  onFilterClearClick: () => {
    filters = { provider: "", status: "" };
    const { ruleFilterProvider, ruleFilterStatus } = RulesView.getElements();
    ruleFilterProvider.value = "";
    ruleFilterStatus.value = "";
    RulesView.filterIndicator(RulesModel.hasActiveFilters(filters));
    renderCurrentList();
  },

  onViewSwitchClick: event => {
    const btn = event.target.closest(".view-switch-btn");
    if (!btn) return;
    setViewMode(btn.dataset.view);
  },

  onDocumentPointerDown: event => {
    const { ruleSearchFilter } = RulesView.getElements();
    if (
      RulesView.isFilterPanelOpen() &&
      ruleSearchFilter &&
      !ruleSearchFilter.contains(event.target)
    ) {
      RulesView.closeFilterPanel();
    }
  },

  onStateChange: ({ full }) => {
    updateStats();
    if (full) {
      syncViewModeFromConfig();
      renderCurrentList();
    }
  },

  onI18nChange: () => {
    const { ruleFilterProvider, ruleFilterStatus } = RulesView.getElements();
    RulesView.populateFilterSelects();
    ruleFilterProvider.value = filters.provider;
    ruleFilterStatus.value = filters.status;
    updateStats();
    renderCurrentList();
  }
};

function attachEvents() {
  const els = RulesView.getElements();
  els.addRuleBtn.addEventListener("click", handlers.onAddRuleClick);
  els.ruleList.addEventListener("click", handlers.onListClick);
  els.ruleSearchInput.addEventListener("input", handlers.onSearchInput);

  RulesView.populateFilterSelects();
  RulesView.filterIndicator(RulesModel.hasActiveFilters(filters));

  els.ruleFilterToggle.addEventListener("click", handlers.onFilterToggleClick);
  els.ruleFilterProvider.addEventListener("change", handlers.onFilterProviderChange);
  els.ruleFilterStatus.addEventListener("change", handlers.onFilterStatusChange);
  els.ruleFilterClear.addEventListener("click", handlers.onFilterClearClick);
  els.ruleViewSwitch.addEventListener("click", handlers.onViewSwitchClick);

  document.addEventListener("pointerdown", handlers.onDocumentPointerDown);
  EventBus.on("appstate:changed", handlers.onStateChange);
  EventBus.on("i18n:changed", handlers.onI18nChange);
}

function init(deps) {
  if (isInitialized) return;
  openRuleDialog = (deps && deps.openRuleDialog) || openRuleDialog;
  RulesView.init();
  viewMode = AppState.getSettings().ruleViewMode || "grouped";
  renderCurrentList();
  updateStats();
  attachEvents();
  isInitialized = true;
}

export default {
  init,
  renderUI: () => {
    renderCurrentList();
    updateStats();
  },
  patchAdded,
  patchUpdated,
  scrollToAndHighlight
};
