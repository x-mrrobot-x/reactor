import RulesModel from "./rules.model.js";
import RulesView from "./rules.view.js";
import AppState from "../../core/app-state.js";
import Dialog from "../../core/dialog.js";
import EventBus from "../../core/event-bus.js";
import I18n from "../../core/i18n.js";
import Navigation from "../../core/navigation.js";

const DEFAULT_VIEW = "grouped";

let query = "";
let filters = { provider: "", status: "" };
let openRuleDialog = () => {};

function viewMode() {
  return AppState.getSettings().ruleViewMode || DEFAULT_VIEW;
}

const renderUI = Navigation.whenVisible("rules", () => {
  const criteria = { query, filters };
  RulesView.viewModeButtons(viewMode());
  RulesView.filterIndicator(RulesModel.hasActiveFilters(filters));
  RulesView.renderList(RulesModel.filteredRules(criteria), {
    message: RulesModel.emptyMessage(criteria),
    viewMode: viewMode(),
    allRules: AppState.getAllRules()
  });
});

function getRule(id) {
  return AppState.getAllRules().find(rule => rule.id === id);
}

function toggleRule(rule) {
  const { mutateFn, message } = RulesModel.buildToggleMutation(rule);
  return AppState.mutateConfig(mutateFn, message);
}

async function duplicateRule(rule) {
  const { id, mutateFn, message } = RulesModel.buildDuplicateMutation(rule);
  const response = await AppState.mutateConfig(mutateFn, message);
  if (response.ok !== false) RulesView.scrollToAndHighlight(id);
}

function confirmDeleteRule(rule) {
  Dialog.showConfirm({
    icon: "trash",
    title: I18n.t("rules.confirmDelete.title"),
    text: I18n.t("rules.confirmDelete.text", { name: rule.name }),
    confirmLabel: I18n.t("rules.confirmDelete.confirm"),
    confirmVariant: "danger",
    onConfirm: () => {
      const { mutateFn, message } = RulesModel.buildDeleteMutation(rule);
      AppState.mutateConfig(mutateFn, message);
    }
  });
}

function openDetails(rule, origin) {
  RulesView.openDetails(rule, {
    origin,
    getRule,
    onToggle: toggleRule,
    onEdit: openRuleDialog,
    onDuplicate: duplicateRule,
    onDelete: confirmDeleteRule
  });
}

function ruleFromEvent(event) {
  const row = event.target.closest("[data-rule-id]");
  return row ? { row, rule: getRule(row.dataset.ruleId) } : {};
}

function setFilters(next) {
  filters = { ...filters, ...next };
  renderUI();
}

const handlers = {
  onListClick: event => {
    if (event.target.closest(".switch")) return;
    const { row, rule } = ruleFromEvent(event);
    if (rule) openDetails(rule, row);
  },

  onListChange: event => {
    const { rule } = ruleFromEvent(event);
    if (rule) toggleRule(rule);
  },

  onSearchInput: event => {
    query = event.target.value;
    renderUI();
  },

  onFilterClear: () => {
    setFilters({ provider: "", status: "" });
    RulesView.populateFilterSelects(filters);
    RulesView.setFilterPanelOpen(false);
  },

  onViewSwitchClick: event => {
    const button = event.target.closest("[data-view]");
    if (!button || button.dataset.view === viewMode()) return;
    AppState.mutateConfig(() => {
      AppState.getSettings().ruleViewMode = button.dataset.view;
    });
  },

  onDocumentPointerDown: event => {
    if (!RulesView.isFilterPanelOpen()) return;
    if (!RulesView.getElements().searchFilter.contains(event.target)) {
      RulesView.setFilterPanelOpen(false);
    }
  },

  onI18nChange: () => {
    RulesView.populateFilterSelects(filters);
    renderUI();
  }
};

function attachEvents() {
  const els = RulesView.getElements();
  els.addRuleBtn.addEventListener("click", () => openRuleDialog(null));
  els.ruleList.addEventListener("click", handlers.onListClick);
  els.ruleList.addEventListener("change", handlers.onListChange);
  els.searchInput.addEventListener("input", handlers.onSearchInput);
  els.viewSwitch.addEventListener("click", handlers.onViewSwitchClick);
  els.filterToggle.addEventListener("click", () =>
    RulesView.setFilterPanelOpen(!RulesView.isFilterPanelOpen())
  );
  els.filterProvider.addEventListener("change", event => setFilters({ provider: event.target.value }));
  els.filterStatus.addEventListener("change", event => setFilters({ status: event.target.value }));
  els.filterClear.addEventListener("click", handlers.onFilterClear);
  document.addEventListener("pointerdown", handlers.onDocumentPointerDown);
  EventBus.on("appstate:changed", renderUI);
  EventBus.on("i18n:changed", handlers.onI18nChange);
}

function init(deps) {
  openRuleDialog = deps.openRuleDialog;
  RulesView.init();
  attachEvents();
}

export default { init, openDetails, scrollToAndHighlight: RulesView.scrollToAndHighlight };
