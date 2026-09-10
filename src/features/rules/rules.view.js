import DOM from "../../lib/dom.js";
import Icons from "../../core/icons.js";
import Dialog from "../../core/dialog.js";
import AppState from "../../core/app-state.js";
import Registry from "../../core/registry.js";
import I18n from "../../core/i18n.js";
import RulesModel from "./rules.model.js";

let elements = null;

function queryElements() {
  elements = {
    addRuleBtn: DOM.qs("#add-rule-btn"),
    rulesCountLabel: DOM.qs("#rules-count-label"),
    ruleList: DOM.qs("#rule-list"),
    ruleSearchInput: DOM.qs("#rule-search-input"),
    ruleViewSwitch: DOM.qs("#rule-view-switch"),
    ruleSearchFilter: DOM.qs("#rule-search-filter"),
    ruleFilterToggle: DOM.qs("#rule-filter-toggle"),
    ruleFilterDot: DOM.qs("#rule-filter-dot"),
    ruleFilterPanel: DOM.qs("#rule-filter-panel"),
    ruleFilterProvider: DOM.qs("#rule-filter-provider"),
    ruleFilterStatus: DOM.qs("#rule-filter-status"),
    ruleFilterClear: DOM.qs("#rule-filter-clear")
  };
}

function getElements() {
  return elements;
}

function countLabel(count, key) {
  return I18n.t(key, { count, n: count });
}

const templates = {
  providerBadge(providerId) {
    const meta = Registry.PROVIDER_REGISTRY[providerId];
    const badge = DOM.el("span", "provider-badge");
    badge.innerHTML = Icons.getSvg(meta.icon);
    badge.appendChild(
      DOM.el("span", "provider-badge-label", I18n.t(`providers.${providerId}.name`))
    );
    return badge;
  },

  ruleRow(rule, viewMode) {
    const compact = viewMode === "compact";
    const row = DOM.el(
      "li",
      `card rule-row${rule.enabled ? "" : " off"}${compact ? " compact" : ""}`
    );
    row.dataset.ruleId = rule.id;
    row.dataset.providerId = rule.providerId;

    const head = DOM.el("div", "rule-head");
    head.dataset.action = "details";

    const statusBar = DOM.el("span", "rule-status-bar");
    statusBar.dataset.action = "toggle";
    statusBar.title = rule.enabled
      ? I18n.t("rules.detail.deactivate")
      : I18n.t("rules.detail.activate");
    head.appendChild(statusBar);

    const info = DOM.el("div", "rule-info");
    const top = DOM.el("div", "rule-top");
    top.appendChild(DOM.el("span", "rule-name", rule.name));
    top.appendChild(templates.providerBadge(rule.providerId));
    info.appendChild(top);

    const flow = DOM.el("div", "rule-flow");
    flow.appendChild(DOM.el("span", "flow-part", I18n.t(`events.${rule.event.type}`)));
    flow.appendChild(DOM.el("span", "flow-sep", "›"));
    flow.appendChild(
      DOM.el(
        "span",
        "flow-part",
        countLabel((rule.conditions || []).length, "rules.flow.condition")
      )
    );
    flow.appendChild(DOM.el("span", "flow-sep", "›"));
    flow.appendChild(
      DOM.el("span", "flow-part", countLabel(rule.actions.length, "rules.flow.action"))
    );
    info.appendChild(flow);
    head.appendChild(info);

    const chevron = DOM.el("span", "rule-chevron");
    chevron.innerHTML = Icons.getSvg("chevron");
    head.appendChild(chevron);
    row.appendChild(head);

    return row;
  },

  ruleDetails(rule) {
    const details = DOM.el("div", "rule-details");
    const providerMeta = Registry.PROVIDER_REGISTRY[rule.providerId];

    const metaGrid = DOM.el("dl", "rule-meta-grid");
    function metaItem(iconName, label, value) {
      const item = DOM.el("div", "rule-meta-item");
      const top = DOM.el("dt", "rule-meta-top");
      const icon = DOM.el("span", "rule-meta-icon");
      icon.innerHTML = Icons.getSvg(iconName);
      top.appendChild(icon);
      top.appendChild(DOM.el("span", "rule-meta-label", label));
      item.appendChild(top);
      item.appendChild(DOM.el("dd", "rule-meta-value", value));
      metaGrid.appendChild(item);
    }
    metaItem(
      providerMeta ? providerMeta.icon : "app",
      I18n.t("ruleDialog.fields.provider"),
      I18n.t(`providers.${rule.providerId}.name`)
    );
    metaItem("zap", I18n.t("ruleDialog.fields.event"), I18n.t(`events.${rule.event.type}`));
    details.appendChild(metaGrid);

    function blockTitle(iconName, text) {
      const title = DOM.el("h4", "rule-block-title");
      const icon = DOM.el("span", "rule-block-title-icon");
      icon.innerHTML = Icons.getSvg(iconName);
      title.appendChild(icon);
      title.appendChild(DOM.el("span", null, text));
      return title;
    }

    const condBlock = DOM.el("section", "rule-block");
    condBlock.appendChild(
      blockTitle(
        "filter",
        I18n.t("rules.detail.conditionsTitle", { count: rule.conditions.length })
      )
    );
    if (!rule.conditions.length) {
      condBlock.appendChild(
        DOM.el("p", "rule-block-empty", I18n.t("rules.detail.noConditions"))
      );
    } else {
      const condLines = DOM.el("ul", "rule-block-list");
      rule.conditions.forEach(cond => {
        condLines.appendChild(
          DOM.el("li", "rule-line", RulesModel.conditionSummary(cond))
        );
      });
      condBlock.appendChild(condLines);
    }
    details.appendChild(condBlock);

    const actBlock = DOM.el("section", "rule-block");
    actBlock.appendChild(
      blockTitle("play", I18n.t("rules.detail.actionsTitle", { count: rule.actions.length }))
    );
    if (!rule.actions.length) {
      actBlock.appendChild(DOM.el("p", "rule-block-empty", I18n.t("rules.detail.noActions")));
    } else {
      const actLines = DOM.el("ul", "rule-block-list");
      rule.actions.forEach((action, index) => {
        const info = RulesModel.actionSummary(action);
        const line = DOM.el("li", "rule-line");
        line.appendChild(DOM.el("span", "rule-line-idx", `${index + 1}`));
        line.appendChild(DOM.el("span", "rule-line-main", info.label));
        if (info.detail)
          line.appendChild(DOM.el("span", "rule-line-sub", info.detail));
        actLines.appendChild(line);
      });
      actBlock.appendChild(actLines);
    }
    details.appendChild(actBlock);

    const actionsWrap = DOM.el("div", "rule-actions");

    const toggleBtn = DOM.el("button", "rule-toggle-btn");
    toggleBtn.type = "button";
    toggleBtn.dataset.action = "toggle";
    toggleBtn.innerHTML = `${Icons.getSvg("power")}<span>${
      rule.enabled ? I18n.t("rules.detail.deactivate") : I18n.t("rules.detail.activate")
    }</span>`;
    actionsWrap.appendChild(toggleBtn);

    const secondary = DOM.el("div", "rule-actions-secondary");

    const editBtn = DOM.el("button", "rule-action-btn");
    editBtn.type = "button";
    editBtn.dataset.action = "edit";
    editBtn.innerHTML = `${Icons.getSvg("edit")}<span>${I18n.t("rules.detail.edit")}</span>`;

    const dupBtn = DOM.el("button", "rule-action-btn");
    dupBtn.type = "button";
    dupBtn.dataset.action = "duplicate";
    dupBtn.innerHTML = `${Icons.getSvg("copy")}<span>${I18n.t("rules.detail.duplicate")}</span>`;

    const delBtn = DOM.el("button", "rule-action-btn danger");
    delBtn.type = "button";
    delBtn.dataset.action = "delete";
    delBtn.innerHTML = `${Icons.getSvg("trash")}<span>${I18n.t("rules.detail.delete")}</span>`;

    secondary.appendChild(editBtn);
    secondary.appendChild(dupBtn);
    secondary.appendChild(delBtn);
    actionsWrap.appendChild(secondary);
    details.appendChild(actionsWrap);

    return details;
  }
};

function renderGroupedList(rules, emptyMessage, viewMode) {
  elements.ruleList.innerHTML = "";
  if (!rules.length) {
    elements.ruleList.appendChild(DOM.el("li", "empty-hint", emptyMessage));
    return;
  }
  Object.keys(Registry.PROVIDER_REGISTRY).forEach(providerId => {
    const groupRules = rules.filter(rule => rule.providerId === providerId);
    if (!groupRules.length) return;
    const meta = Registry.PROVIDER_REGISTRY[providerId];

    const group = DOM.el("li", "rule-group");
    group.dataset.providerId = providerId;
    const header = DOM.el("header", "rule-group-header");
    const iconWrap = DOM.el("span", "rule-group-icon");
    iconWrap.innerHTML = Icons.getSvg(meta.icon);
    header.appendChild(iconWrap);
    header.appendChild(
      DOM.el("span", "rule-group-name", I18n.t(`providers.${providerId}.name`))
    );
    header.appendChild(
      DOM.el("span", "rule-group-count", countLabel(groupRules.length, "rules.count"))
    );
    group.appendChild(header);

    const list = DOM.el("ul", "rule-group-list");
    groupRules.forEach(rule => list.appendChild(templates.ruleRow(rule, viewMode)));
    group.appendChild(list);

    elements.ruleList.appendChild(group);
  });
}

function renderFlatList(rules, emptyMessage, viewMode) {
  elements.ruleList.innerHTML = "";
  if (!rules.length) {
    elements.ruleList.appendChild(DOM.el("li", "empty-hint", emptyMessage));
    return;
  }
  rules.forEach(rule => elements.ruleList.appendChild(templates.ruleRow(rule, viewMode)));
}

function renderList(rules, emptyMessage, viewMode) {
  if (viewMode === "grouped") renderGroupedList(rules, emptyMessage, viewMode);
  else renderFlatList(rules, emptyMessage, viewMode);
}

function populateFilterSelects() {
  DOM.populateSelectOptions(elements.ruleFilterProvider, [
    ["", I18n.t("rules.filters.all")],
    ...Object.keys(Registry.PROVIDER_REGISTRY).map(id => [
      id,
      I18n.t(`providers.${id}.name`)
    ])
  ]);
  DOM.populateSelectOptions(elements.ruleFilterStatus, [
    ["", I18n.t("rules.filters.all")],
    ["active", I18n.t("rules.filters.active")],
    ["inactive", I18n.t("rules.filters.inactive")]
  ]);
}

function countLabelUpdate(totalCount, activeCount) {
  elements.rulesCountLabel.textContent = `${countLabel(totalCount, "rules.count")} · ${countLabel(
    activeCount,
    "rules.activeCount"
  )}`;
}

function filterIndicator(hasActive) {
  elements.ruleFilterToggle.classList.toggle("active", hasActive);
  if (elements.ruleFilterDot) elements.ruleFilterDot.hidden = !hasActive;
}

function viewModeButtons(viewMode) {
  DOM.qsa(".view-switch-btn", elements.ruleViewSwitch).forEach(btn => {
    btn.classList.toggle("active", btn.dataset.view === viewMode);
  });
}

let filterPanelOpen = false;

function openFilterPanel() {
  filterPanelOpen = true;
  elements.ruleSearchFilter.classList.add("filter-open");
  elements.ruleFilterToggle.setAttribute("aria-expanded", "true");
  elements.ruleFilterPanel.style.maxHeight = `${elements.ruleFilterPanel.scrollHeight / 10}rem`;
}

function closeFilterPanel() {
  if (!filterPanelOpen) return;
  filterPanelOpen = false;
  elements.ruleSearchFilter.classList.remove("filter-open");
  elements.ruleFilterToggle.setAttribute("aria-expanded", "false");
  elements.ruleFilterPanel.style.maxHeight = "0rem";
}

function isFilterPanelOpen() {
  return filterPanelOpen;
}

function clearEmptyState() {
  const hint = elements.ruleList.querySelector(".empty-hint");
  if (hint) hint.remove();
}

function showEmptyStateIfNeeded(message) {
  if (elements.ruleList.querySelector(".rule-row")) return;
  elements.ruleList.innerHTML = "";
  elements.ruleList.appendChild(DOM.el("li", "empty-hint", message));
}

function setGroupCount(group, count) {
  const countEl = DOM.qs(".rule-group-count", group);
  if (countEl) countEl.textContent = countLabel(count, "rules.count");
}

function findGroupEl(providerId) {
  return elements.ruleList.querySelector(
    `.rule-group[data-provider-id="${providerId}"]`
  );
}

function createGroupEl(providerId) {
  const meta = Registry.PROVIDER_REGISTRY[providerId];
  const group = DOM.el("li", "rule-group");
  group.dataset.providerId = providerId;

  const header = DOM.el("header", "rule-group-header");
  const iconWrap = DOM.el("span", "rule-group-icon");
  iconWrap.innerHTML = Icons.getSvg(meta.icon);
  header.appendChild(iconWrap);
  header.appendChild(
    DOM.el("span", "rule-group-name", I18n.t(`providers.${providerId}.name`))
  );
  header.appendChild(DOM.el("span", "rule-group-count", ""));
  group.appendChild(header);
  group.appendChild(DOM.el("ul", "rule-group-list"));

  const order = Object.keys(Registry.PROVIDER_REGISTRY);
  const targetIdx = order.indexOf(providerId);
  const refGroup = Array.from(elements.ruleList.children).find(
    child =>
      child.classList.contains("rule-group") &&
      order.indexOf(child.dataset.providerId) > targetIdx
  );
  if (refGroup) elements.ruleList.insertBefore(group, refGroup);
  else elements.ruleList.appendChild(group);
  return group;
}

function insertRowAtTop(rule, viewMode) {
  const row = templates.ruleRow(rule, viewMode);
  clearEmptyState();

  if (viewMode === "grouped") {
    let group = findGroupEl(rule.providerId);
    if (!group) group = createGroupEl(rule.providerId);
    const list = DOM.qs(".rule-group-list", group);
    list.insertBefore(row, list.firstChild);
    setGroupCount(group, list.children.length);
  } else {
    const order = Object.keys(Registry.PROVIDER_REGISTRY);
    const targetIdx = order.indexOf(rule.providerId);
    const refRow = Array.from(elements.ruleList.children).find(
      child =>
        child.classList.contains("rule-row") &&
        order.indexOf(child.dataset.providerId) >= targetIdx
    );
    if (refRow) elements.ruleList.insertBefore(row, refRow);
    else elements.ruleList.appendChild(row);
  }
  return row;
}

function removeRowById(ruleId, emptyMessage) {
  const row = elements.ruleList.querySelector(`.rule-row[data-rule-id="${ruleId}"]`);
  if (!row) return;
  const list = row.closest(".rule-group-list");
  row.remove();
  if (list) {
    const group = list.closest(".rule-group");
    if (!list.children.length) {
      group.remove();
    } else {
      setGroupCount(group, list.children.length);
    }
  }
  showEmptyStateIfNeeded(emptyMessage);
}

function patchAdded(rule, matches, viewMode) {
  if (!matches) return;
  insertRowAtTop(rule, viewMode);
}

function patchRemoved(ruleId, emptyMessage) {
  removeRowById(ruleId, emptyMessage);
}

function patchUpdated(ruleId, rule, moved, stillMatches, viewMode, emptyMessage) {
  const existingRow = elements.ruleList.querySelector(
    `.rule-row[data-rule-id="${ruleId}"]`
  );

  if (moved) {
    if (existingRow) removeRowById(ruleId, emptyMessage);
    if (stillMatches) insertRowAtTop(rule, viewMode);
    return;
  }

  if (!stillMatches) {
    if (existingRow) removeRowById(ruleId, emptyMessage);
    return;
  }

  if (existingRow) {
    existingRow.replaceWith(templates.ruleRow(rule, viewMode));
  } else {
    insertRowAtTop(rule, viewMode);
  }
}

function scrollToAndHighlight(ruleId) {
  if (!ruleId) return;
  requestAnimationFrame(() => {
    requestAnimationFrame(() => {
      const row = elements.ruleList.querySelector(`[data-rule-id="${ruleId}"]`);
      if (!row) return;

      row.classList.remove("rule-row-highlight");
      void row.offsetWidth;

      row.scrollIntoView({ behavior: "smooth", block: "center" });
      row.classList.add("rule-row-highlight");
      setTimeout(() => row.classList.remove("rule-row-highlight"), 3000);
    });
  });
}

function prefersReducedMotion() {
  return window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

function playCardMaximizeIn(shell, content, originRect) {
  if (prefersReducedMotion() || !originRect || !originRect.width) return;

  const targetRect = shell.getBoundingClientRect();
  if (!targetRect.width || !targetRect.height) return;

  shell.style.animation = "none";

  const dx =
    originRect.left + originRect.width / 2 - (targetRect.left + targetRect.width / 2);
  const dy =
    originRect.top + originRect.height / 2 - (targetRect.top + targetRect.height / 2);
  const sx = Math.min(Math.max(originRect.width / targetRect.width, 0.001), 1);
  const sy = Math.min(Math.max(originRect.height / targetRect.height, 0.001), 1);

  const shellAnim = shell.animate(
    [
      { transform: `translate(${dx / 10}rem, ${dy / 10}rem) scale(${sx}, ${sy})` },
      { transform: "translate(0, 0) scale(1, 1)" }
    ],
    { duration: 420, easing: "cubic-bezier(0.16, 1, 0.3, 1)", fill: "both" }
  );
  shellAnim.finished.then(() => shellAnim.cancel()).catch(() => {});

  if (content) {
    content.animate(
      [{ opacity: 0 }, { opacity: 0, offset: 0.45 }, { opacity: 1 }],
      { duration: 380, easing: "ease-out", fill: "both" }
    );
  }
}

function playCardMaximizeOut(overlay, shell, content, originRect) {
  if (prefersReducedMotion() || !originRect || !originRect.width) {
    return Promise.resolve();
  }

  const currentRect = shell.getBoundingClientRect();
  if (!currentRect.width || !currentRect.height) return Promise.resolve();

  const dx =
    originRect.left + originRect.width / 2 - (currentRect.left + currentRect.width / 2);
  const dy =
    originRect.top + originRect.height / 2 - (currentRect.top + currentRect.height / 2);
  const sx = Math.max(originRect.width / currentRect.width, 0.001);
  const sy = Math.max(originRect.height / currentRect.height, 0.001);

  overlay.animate([{ opacity: 1 }, { opacity: 0 }], {
    duration: 240,
    easing: "ease-in",
    fill: "forwards"
  });
  if (content) {
    content.animate([{ opacity: 1 }, { opacity: 0 }], {
      duration: 140,
      easing: "ease-in",
      fill: "forwards"
    });
  }
  const shellAnim = shell.animate(
    [
      { transform: "translate(0, 0) scale(1, 1)" },
      {
        transform: `translate(${dx / 10}rem, ${dy / 10}rem) scale(${sx}, ${sy})`
      }
    ],
    { duration: 240, easing: "cubic-bezier(0.4, 0, 1, 1)", fill: "forwards" }
  );
  return shellAnim.finished.catch(() => {});
}

function openDetailsDialog(rule, originEl, actions) {
  Dialog.close();

  const originRect = originEl ? originEl.getBoundingClientRect() : null;

  const overlay = DOM.el("div", "dialog-overlay");
  const dialogEl = DOM.el("div", "dialog wide rule-detail-dialog");
  const content = DOM.el("div", "rule-detail-content");

  const head = DOM.el("header", "dialog-head");
  const headText = DOM.el("div", "dialog-head-text");
  head.appendChild(headText);
  const closeBtn = Icons.iconButton("dialog-close", "close", I18n.t("ruleDialog.close"));
  head.appendChild(closeBtn);
  content.appendChild(head);

  const body = DOM.el("div", "dialog-body");
  content.appendChild(body);
  dialogEl.appendChild(content);
  overlay.appendChild(dialogEl);

  function refreshBody() {
    const fresh = AppState.getAllRules().find(r => r.id === rule.id) || rule;

    headText.innerHTML = "";
    const titleRow = DOM.el("div", "dialog-head-title-row");
    titleRow.appendChild(DOM.el("strong", null, fresh.name));
    titleRow.appendChild(
      DOM.el(
        "span",
        `chip ${fresh.enabled ? "ok" : "off"}`,
        fresh.enabled ? I18n.t("rules.detail.active") : I18n.t("rules.detail.inactive")
      )
    );
    headText.appendChild(titleRow);
    headText.appendChild(
      DOM.el("span", "dialog-head-sub", I18n.t(`events.${fresh.event.type}`))
    );

    body.innerHTML = "";
    body.appendChild(templates.ruleDetails(fresh));
  }
  refreshBody();

  let closed = false;
  function stopListening() {
    document.removeEventListener("keydown", onKeydown);
  }
  function dismiss() {
    if (closed) return;
    closed = true;
    stopListening();
    playCardMaximizeOut(overlay, dialogEl, content, originRect).then(() =>
      overlay.remove()
    );
  }
  function jumpTo(action) {
    if (closed) return;
    closed = true;
    stopListening();
    overlay.remove();
    action();
  }
  function onKeydown(event) {
    if (event.key === "Escape") dismiss();
  }

  closeBtn.addEventListener("click", dismiss);
  overlay.addEventListener("click", event => {
    if (event.target === overlay) dismiss();
  });
  document.addEventListener("keydown", onKeydown);

  body.addEventListener("click", event => {
    const target = event.target.closest("[data-action]");
    if (!target) return;
    const fresh = AppState.getAllRules().find(r => r.id === rule.id);
    if (!fresh) return;
    switch (target.dataset.action) {
      case "toggle":
        actions.onToggle(fresh).then(() => {
          if (!closed) refreshBody();
        });
        break;
      case "edit":
        jumpTo(() => actions.onEdit(fresh));
        break;
      case "duplicate":
        jumpTo(() => actions.onDuplicate(fresh));
        break;
      case "delete":
        jumpTo(() => actions.onDelete(fresh));
        break;
    }
  });

  Dialog.getRoot().appendChild(overlay);
  playCardMaximizeIn(dialogEl, content, originRect);
}

function init() {
  queryElements();
}

export default {
  init,
  getElements,
  templates,
  renderList,
  populateFilterSelects,
  countLabelUpdate,
  filterIndicator,
  viewModeButtons,
  openFilterPanel,
  closeFilterPanel,
  isFilterPanelOpen,
  patchAdded,
  patchRemoved,
  patchUpdated,
  scrollToAndHighlight,
  openDetailsDialog
};
