import DOM from "../../lib/dom.js";
import Dialog from "../../core/dialog.js";
import I18n from "../../core/i18n.js";
import Icons from "../../core/icons.js";
import Motion from "../../core/motion.js";
import Registry from "../../core/registry.js";
import RulesModel from "./rules.model.js";

const REFLOW_TARGETS = ".rule-group-header, .rule-row, .empty-state";
const HIGHLIGHT_MS = 1800;

const rowNodes = new Map();
const groupNodes = new Map();

let elements = null;
let emptyState = null;

function queryElements() {
  elements = {
    addRuleBtn: DOM.qs("#add-rule-btn"),
    countLabel: DOM.qs("#rules-count-label"),
    ruleList: DOM.qs("#rule-list"),
    searchInput: DOM.qs("#rule-search-input"),
    searchFilter: DOM.qs("#rule-search-filter"),
    viewSwitch: DOM.qs("#rule-view-switch"),
    filterToggle: DOM.qs("#rule-filter-toggle"),
    filterPanel: DOM.qs("#rule-filter-panel"),
    filterProvider: DOM.qs("#rule-filter-provider"),
    filterStatus: DOM.qs("#rule-filter-status"),
    filterClear: DOM.qs("#rule-filter-clear")
  };
}

function getElements() {
  return elements;
}

const templates = {
  ruleRow(rule) {
    const row = DOM.el("li", "rule-row enter");
    row.dataset.ruleId = rule.id;
    const info = DOM.el("div", "rule-info");
    info.append(DOM.el("strong", "rule-name"), templates.flow(rule));
    row.append(DOM.el("span", "tile"), info, DOM.switchInput(rule.enabled));
    return row;
  },

  group(key) {
    const group = DOM.el("li", "rule-group");
    const header = DOM.el("header", "rule-group-header enter");
    header.append(DOM.el("span", "rule-group-icon"), DOM.el("h3"), DOM.el("span", "rule-group-count"));
    group.append(header, DOM.el("ul", "rule-group-list"));
    if (key) Icons.set(DOM.qs(".rule-group-icon", header), Registry.PROVIDER_REGISTRY[key].icon);
    return group;
  },

  emptyState() {
    const node = DOM.el("li", "card empty-state");
    const tile = DOM.el("span", "tile");
    tile.appendChild(Icons.create("bolt"));
    node.append(tile, DOM.el("p"));
    return node;
  },

  flow(rule) {
    const flow = DOM.el("div", "rule-flow");
    flow.append(...RulesModel.flowParts(rule).map(text => DOM.el("span", null, text)));
    return flow;
  },

  railStep(icon, title, ...content) {
    const step = DOM.el("li", "rail-step");
    const mark = DOM.el("span", "rail-mark");
    mark.appendChild(Icons.create(icon));
    const body = DOM.el("div", "rail-body");
    body.append(DOM.el("h4", null, title), ...content);
    step.append(mark, body);
    return step;
  },

  condition(condition) {
    const { field, symbol, value } = RulesModel.conditionParts(condition);
    const line = DOM.el("li", "rule-condition");
    line.append(
      DOM.el("code", "token", field),
      DOM.el("code", "token operator", symbol),
      DOM.el("code", "token value", value)
    );
    return line;
  },

  action(action) {
    const line = DOM.el("li", "rule-action");
    line.appendChild(Icons.create(Registry.ACTION_REGISTRY[action.type]?.icon || "bolt"));
    const text = DOM.el("div");
    text.appendChild(DOM.el("strong", null, I18n.t(`actions.${action.type}`)));
    const detail = RulesModel.actionDetail(action);
    if (detail) text.appendChild(DOM.el("p", null, detail));
    line.appendChild(text);
    return line;
  },

  list(items, template, emptyText) {
    if (!items.length) return DOM.el("p", "hint", emptyText);
    const list = DOM.el("ul", "rail-list");
    list.append(...items.map(template));
    return list;
  },

  details(rule) {
    const provider = Registry.PROVIDER_REGISTRY[rule.providerId];
    const rail = DOM.el("ol", "rail");
    rail.append(
      templates.railStep(
        provider.icon,
        I18n.t(`providers.${rule.providerId}.name`),
        DOM.el("p", "rail-event", I18n.t(`events.${rule.event.type}`))
      ),
      templates.railStep(
        "filter",
        I18n.t("ruleDialog.sections.conditions"),
        templates.list(rule.conditions, templates.condition, I18n.t("rules.detail.noConditions"))
      ),
      templates.railStep(
        "bolt",
        I18n.t("ruleDialog.sections.actions"),
        templates.list(rule.actions, templates.action, I18n.t("rules.detail.noActions"))
      )
    );
    return rail;
  }
};

function fillRow(row, rule) {
  row.classList.toggle("off", !rule.enabled);
  const tile = DOM.qs(".tile", row);
  const icon = RulesModel.mainIcon(rule);
  if (tile.dataset.icon !== icon) {
    tile.dataset.icon = icon;
    Icons.set(tile, icon);
  }
  tile.classList.toggle("accent", rule.enabled);
  DOM.setText(DOM.qs(".rule-name", row), rule.name);
  const flow = DOM.qs(".rule-flow", row);
  RulesModel.flowParts(rule).forEach((text, index) => DOM.setText(flow.children[index], text));
  DOM.qs(".switch", row).checked = rule.enabled;
}

function rowFor(rule) {
  if (!rowNodes.has(rule.id)) rowNodes.set(rule.id, templates.ruleRow(rule));
  const row = rowNodes.get(rule.id);
  fillRow(row, rule);
  return row;
}

function groupFor(key, rules) {
  if (!groupNodes.has(key)) groupNodes.set(key, templates.group(key));
  const group = groupNodes.get(key);
  const header = DOM.qs(".rule-group-header", group);
  header.hidden = !key;
  if (key) {
    DOM.setText(DOM.qs("h3", header), I18n.t(`providers.${key}.name`));
    DOM.setText(
      DOM.qs(".rule-group-count", header),
      I18n.t("rules.count", { count: rules.length, n: rules.length })
    );
  }
  DOM.sync(DOM.qs(".rule-group-list", group), rules.map(rowFor));
  return group;
}

function forgetRemovedRules(allRuleIds) {
  rowNodes.forEach((row, id) => {
    if (!allRuleIds.has(id)) rowNodes.delete(id);
  });
}

function buildChildren(rules, message, viewMode) {
  if (!rules.length) {
    DOM.setText(DOM.qs("p", emptyState), message);
    return [emptyState];
  }
  if (viewMode !== "grouped") return [groupFor("", rules)];
  return Registry.PROVIDER_IDS.map(id => [id, rules.filter(rule => rule.providerId === id)])
    .filter(([, group]) => group.length)
    .map(([id, group]) => groupFor(id, group));
}

function renderList(rules, { message, viewMode, allRules }) {
  Motion.reflow(elements.ruleList, REFLOW_TARGETS, () => {
    forgetRemovedRules(new Set(allRules.map(rule => rule.id)));
    elements.ruleList.dataset.view = viewMode;
    DOM.sync(elements.ruleList, buildChildren(rules, message, viewMode));
  });
  const active = allRules.filter(rule => rule.enabled).length;
  DOM.setText(
    elements.countLabel,
    [
      I18n.t("rules.count", { count: allRules.length, n: allRules.length }),
      I18n.t("rules.activeCount", { count: active, n: active })
    ].join(", ")
  );
}

function populateFilterSelects({ provider, status }) {
  const all = ["", I18n.t("rules.filters.all")];
  DOM.populateSelectOptions(elements.filterProvider, [
    all,
    ...Registry.PROVIDER_IDS.map(id => [id, I18n.t(`providers.${id}.name`)])
  ]);
  DOM.populateSelectOptions(elements.filterStatus, [
    all,
    ["active", I18n.t("rules.filters.active")],
    ["inactive", I18n.t("rules.filters.inactive")]
  ]);
  elements.filterProvider.value = provider;
  elements.filterStatus.value = status;
}

function filterIndicator(hasActive) {
  elements.filterToggle.classList.toggle("active", hasActive);
}

function viewModeButtons(viewMode) {
  DOM.qsa(".segment", elements.viewSwitch).forEach(button => {
    button.classList.toggle("active", button.dataset.view === viewMode);
  });
}

function setFilterPanelOpen(isOpen) {
  if (isOpen === !elements.filterPanel.hidden) return;
  Motion.reflow(
    DOM.qs("#page-rules"),
    `.filter-panel:not([hidden]), ${REFLOW_TARGETS}`,
    () => {
      elements.filterPanel.hidden = !isOpen;
      elements.filterToggle.classList.toggle("open", isOpen);
    },
    { unfold: true }
  );
}

function isFilterPanelOpen() {
  return !elements.filterPanel.hidden;
}

function findRow(ruleId) {
  const row = rowNodes.get(ruleId);
  return row && row.isConnected ? row : null;
}

function scrollToAndHighlight(ruleId) {
  const row = findRow(ruleId);
  if (!row) return;
  row.scrollIntoView({ behavior: "smooth", block: "center" });
  row.classList.add("highlight");
  setTimeout(() => row.classList.remove("highlight"), HIGHLIGHT_MS);
}

function openDetails(rule, { origin, getRule, onToggle, onEdit, onDuplicate, onDelete }) {
  const shell = Dialog.createShell({ kind: "detail", title: rule.name, icon: RulesModel.mainIcon(rule) });
  const toggle = DOM.switchInput(rule.enabled);
  const status = DOM.el("label", "detail-status");
  const statusLabel = DOM.el("span");
  status.append(statusLabel, toggle);

  function refreshStatus() {
    const { enabled } = getRule(rule.id) || rule;
    toggle.checked = enabled;
    shell.headIcon.classList.toggle("accent", enabled);
    DOM.setText(statusLabel, I18n.t(enabled ? "rules.detail.active" : "rules.detail.inactive"));
  }

  function leaveTo(action) {
    const fresh = getRule(rule.id);
    Dialog.close();
    if (fresh) action(fresh);
  }

  toggle.addEventListener("change", async () => {
    shell.headIcon.classList.toggle("accent", toggle.checked);
    await onToggle(getRule(rule.id));
    refreshStatus();
  });

  const editBtn = Icons.labeled("btn btn-accent", "edit", I18n.t("rules.detail.edit"));
  editBtn.addEventListener("click", () => leaveTo(onEdit));
  const duplicateBtn = Icons.labeled("btn btn-quiet", "copy", I18n.t("rules.detail.duplicate"));
  duplicateBtn.addEventListener("click", () => leaveTo(onDuplicate));
  const deleteBtn = Icons.labeled("btn btn-quiet danger", "trash", I18n.t("rules.detail.delete"));
  deleteBtn.addEventListener("click", () => leaveTo(onDelete));

  shell.subtitleEl.replaceWith(templates.flow(rule));
  shell.body.append(status, templates.details(rule));
  shell.foot.append(editBtn, duplicateBtn, deleteBtn);
  refreshStatus();
  Dialog.open(shell, { origin });
}

function init() {
  queryElements();
  emptyState = templates.emptyState();
}

export default {
  init,
  getElements,
  renderList,
  populateFilterSelects,
  filterIndicator,
  viewModeButtons,
  setFilterPanelOpen,
  isFilterPanelOpen,
  scrollToAndHighlight,
  openDetails
};
