import DOM from "../../../lib/dom.js";
import Icons from "../../../core/icons.js";
import Dialog from "../../../core/dialog.js";
import Scrollbar from "../../../core/scrollbar.js";
import Toast from "../../../core/toast.js";
import Registry from "../../../core/registry.js";
import I18n from "../../../core/i18n.js";
import SettingsModel from "../../settings/settings.model.js";

let portaledVarDropdowns = [];
let activeVariableDropdown = null;

function purgePortaledVarDropdowns() {
  portaledVarDropdowns.forEach(node => node.remove());
  portaledVarDropdowns = [];
  activeVariableDropdown = null;
}

function closeActiveVariableDropdown() {
  if (activeVariableDropdown) activeVariableDropdown.closeFn();
}

let globalDismissalBound = false;

function initGlobalDropdownDismissal() {
  if (globalDismissalBound) return;
  globalDismissalBound = true;
  document.addEventListener("pointerdown", event => {
    if (
      activeVariableDropdown &&
      !activeVariableDropdown.wrap.contains(event.target) &&
      !activeVariableDropdown.dropdown.contains(event.target)
    ) {
      closeActiveVariableDropdown();
    }
  });
}

function varLabel(v) {
  return I18n.t(`variables.${v.key}`);
}

function varExample(v) {
  return I18n.t(`variableExamples.${v.key}`);
}

function buildVariableDropdown(vars) {
  const dropdown = DOM.el("div", "var-dropdown");
  (vars || []).forEach(v => {
    const item = document.createElement("button");
    item.type = "button";
    item.className = "var-dd-item";
    item.dataset.varKey = v.key;

    const line1 = DOM.el("span", "var-dd-line1");
    line1.appendChild(DOM.el("span", "var-dd-key", `{${v.key}}`));
    line1.appendChild(DOM.el("span", "var-dd-label", varLabel(v)));
    item.appendChild(line1);

    if (v.example) {
      item.appendChild(
        DOM.el("span", "var-dd-example", I18n.t("ruleDialog.exampleLabel", { example: varExample(v) }))
      );
    }
    dropdown.appendChild(item);
  });
  return dropdown;
}

function attachVariableDropdown(rowEl, vars) {
  const fieldEl = DOM.qs("input, textarea", rowEl);
  if (!fieldEl || !vars || !vars.length) return;

  const wrap = DOM.el("div", "var-field-wrap");
  fieldEl.parentNode.insertBefore(wrap, fieldEl);
  wrap.appendChild(fieldEl);

  const dropdown = buildVariableDropdown(vars);
  document.body.appendChild(dropdown);
  portaledVarDropdowns.push(dropdown);

  function positionDropdown() {
    const rect = fieldEl.getBoundingClientRect();
    const viewportH = window.innerHeight;
    const gap = 6;
    const minHeight = 120;
    const preferredMax = 216;
    const spaceBelow = viewportH - rect.bottom - gap;
    const spaceAbove = rect.top - gap;

    dropdown.style.left = `${rect.left / 10}rem`;
    dropdown.style.width = `${rect.width / 10}rem`;

    if (spaceBelow >= minHeight || spaceBelow >= spaceAbove) {
      dropdown.style.top = `${(rect.bottom + gap) / 10}rem`;
      dropdown.style.bottom = "";
      dropdown.style.maxHeight = `${Math.max(minHeight, Math.min(preferredMax, spaceBelow)) / 10}rem`;
    } else {
      dropdown.style.top = "";
      dropdown.style.bottom = `${(viewportH - rect.top + gap) / 10}rem`;
      dropdown.style.maxHeight = `${Math.max(minHeight, Math.min(preferredMax, spaceAbove)) / 10}rem`;
    }
  }

  function closeThisDropdown() {
    dropdown.classList.remove("open");
    window.removeEventListener("scroll", positionDropdown, true);
    window.removeEventListener("resize", positionDropdown);
    if (activeVariableDropdown && activeVariableDropdown.wrap === wrap) {
      activeVariableDropdown = null;
    }
  }
  function openThisDropdown() {
    closeActiveVariableDropdown();
    positionDropdown();
    dropdown.classList.add("open");
    window.addEventListener("scroll", positionDropdown, true);
    window.addEventListener("resize", positionDropdown);
    activeVariableDropdown = { wrap, dropdown, closeFn: closeThisDropdown };
  }

  fieldEl.addEventListener("focus", openThisDropdown);
  fieldEl.addEventListener("blur", event => {
    if (event.relatedTarget && dropdown.contains(event.relatedTarget)) return;
    closeThisDropdown();
  });

  function selectItem(item) {
    const insertText = `{${item.dataset.varKey}}`;
    const start =
      fieldEl.selectionStart != null ? fieldEl.selectionStart : fieldEl.value.length;
    const end =
      fieldEl.selectionEnd != null ? fieldEl.selectionEnd : fieldEl.value.length;
    const current = fieldEl.value || "";
    fieldEl.value = current.slice(0, start) + insertText + current.slice(end);
    fieldEl.dispatchEvent(new Event("input"));

    closeThisDropdown();
    const cursor = start + insertText.length;
    fieldEl.setSelectionRange(cursor, cursor);
  }

  dropdown.addEventListener("click", event => {
    const item = event.target.closest(".var-dd-item");
    if (!item) return;
    selectItem(item);
  });
}

function appendTemplateFieldWithVariables(container, rowEl, vars) {
  container.appendChild(rowEl);
  attachVariableDropdown(rowEl, vars);
}

function createBoundTextRow(label, obj, key, placeholder) {
  const row = DOM.el("div", "field-row");
  row.appendChild(DOM.el("label", null, label));
  const input = document.createElement("input");
  input.type = "text";
  input.value = obj[key] != null ? obj[key] : "";
  if (placeholder) input.placeholder = placeholder;
  input.addEventListener("input", () => {
    obj[key] = input.value;
  });
  row.appendChild(input);
  return row;
}

function createBoundSelectRow(label, obj, key, options) {
  const row = DOM.el("div", "field-row");
  row.appendChild(DOM.el("label", null, label));
  const select = document.createElement("select");
  DOM.populateSelectOptions(select, options);
  select.value = obj[key] || options[0][0];
  select.addEventListener("change", () => {
    obj[key] = select.value;
  });
  row.appendChild(select);
  return row;
}

function createBoundVariableSelectRow(label, obj, key, vars) {
  const row = DOM.el("div", "field-row");
  row.appendChild(DOM.el("label", null, label));
  const select = document.createElement("select");
  const validKeys = vars.map(v => v.key);

  const options = vars.length
    ? vars.map(v => [v.key, `{${v.key}} - ${varLabel(v)}`])
    : [["", I18n.t("ruleDialog.hint.noVariables")]];
  DOM.populateSelectOptions(select, options);

  if (validKeys.indexOf(obj[key]) === -1) {
    obj[key] = validKeys[0] || "";
  }
  select.value = obj[key];
  select.addEventListener("change", () => {
    obj[key] = select.value;
  });
  row.appendChild(select);
  return row;
}

function createBoundTextareaBlock(label, obj, key) {
  const block = DOM.el("div", "field-block");
  block.appendChild(DOM.el("label", "block-label", label));
  const textarea = document.createElement("textarea");
  textarea.value = obj[key] != null ? obj[key] : "";
  textarea.addEventListener("input", () => {
    obj[key] = textarea.value;
  });
  block.appendChild(textarea);
  return block;
}

function outputModeOptions(eventType) {
  return Registry.outputModeIds(eventType).map(id => [
    id,
    id === "replace_field"
      ? I18n.t("ruleDialog.outputMode.replaceField")
      : I18n.t("ruleDialog.outputMode.exposeVariable")
  ]);
}

function outputModeHint(actionType, mode) {
  if (mode === "replace_field") return I18n.t("ruleDialog.hint.outputReplace");
  return actionType === "translate"
    ? I18n.t("ruleDialog.hint.outputExposeTranslate")
    : I18n.t("ruleDialog.hint.outputExposeAi");
}

function searchEngineOptions() {
  return Registry.SEARCH_ENGINES.map(([id]) => [id, I18n.t(`searchEngines.${id}`)]);
}

function langOptions() {
  return Registry.LANG_OPTIONS.map(([code]) => [code, I18n.t(`languages.${code}`)]);
}

function conditionOperatorOptions(operators) {
  return operators.map(op => [op, I18n.t(`conditions.operators.${op}`)]);
}

function buildTemplateTextareaFields(container, action, config, vars) {
  appendTemplateFieldWithVariables(
    container,
    createBoundTextareaBlock(I18n.t("ruleDialog.fields.text"), config, "text"),
    vars
  );
  if (action.type === "text_replacer") {
    container.appendChild(DOM.el("p", "hint", I18n.t("ruleDialog.hint.textReplacer")));
  }
}

function buildRunTaskFields(container, action, config, vars) {
  container.appendChild(
    createBoundTextRow(
      I18n.t("ruleDialog.fields.task"),
      config,
      "task",
      I18n.t("ruleDialog.fields.taskPlaceholder")
    )
  );
  appendTemplateFieldWithVariables(
    container,
    createBoundTextRow("%par1", config, "par1"),
    vars
  );
  appendTemplateFieldWithVariables(
    container,
    createBoundTextRow("%par2", config, "par2"),
    vars
  );
}

function buildOpenAppFields(container, action, config) {
  container.appendChild(
    createBoundTextRow(
      I18n.t("ruleDialog.fields.package"),
      config,
      "package",
      I18n.t("ruleDialog.fields.packagePlaceholder")
    )
  );
}

function buildAiFields(container, action, config, vars, draft) {
  container.appendChild(
    createBoundVariableSelectRow(
      I18n.t("ruleDialog.fields.inputVariable"),
      config,
      "inputVariable",
      vars
    )
  );
  container.appendChild(
    createBoundTextareaBlock(
      I18n.t("ruleDialog.fields.systemInstructions"),
      config,
      "systemInstructions"
    )
  );
  container.appendChild(
    createBoundSelectRow(
      I18n.t("ruleDialog.fields.outputMode"),
      config,
      "outputMode",
      outputModeOptions(draft.event.type)
    )
  );
  container.appendChild(DOM.el("p", "hint", outputModeHint("ai", config.outputMode)));
  if (!SettingsModel.isGeminiConfigured()) {
    container.appendChild(
      DOM.el("p", "hint hint-warn", I18n.t("ruleDialog.hint.geminiMissing"))
    );
  }
}

function buildTranslateFields(container, action, config, vars, draft) {
  container.appendChild(
    createBoundVariableSelectRow(
      I18n.t("ruleDialog.fields.inputVariable"),
      config,
      "inputVariable",
      vars
    )
  );
  container.appendChild(
    createBoundSelectRow(I18n.t("ruleDialog.fields.language"), config, "language", langOptions())
  );
  container.appendChild(
    createBoundSelectRow(
      I18n.t("ruleDialog.fields.outputMode"),
      config,
      "outputMode",
      outputModeOptions(draft.event.type)
    )
  );
  container.appendChild(
    DOM.el("p", "hint", outputModeHint("translate", config.outputMode))
  );
}

function buildSearchFields(container, action, config, vars) {
  container.appendChild(
    createBoundSelectRow(I18n.t("ruleDialog.fields.engine"), config, "engine", searchEngineOptions())
  );
  appendTemplateFieldWithVariables(
    container,
    createBoundTextRow(I18n.t("ruleDialog.fields.query"), config, "query", "{input}"),
    vars
  );
}

function buildOpenUrlFields(container, action, config, vars) {
  appendTemplateFieldWithVariables(
    container,
    createBoundTextRow(I18n.t("ruleDialog.fields.url"), config, "url", "https://..."),
    vars
  );
}

function buildNotificationFields(container, action, config, vars) {
  appendTemplateFieldWithVariables(
    container,
    createBoundTextRow(I18n.t("ruleDialog.fields.title"), config, "title"),
    vars
  );
  appendTemplateFieldWithVariables(
    container,
    createBoundTextareaBlock(I18n.t("ruleDialog.fields.message"), config, "body"),
    vars
  );
}

const ACTION_FIELD_BUILDERS = {
  text_replacer: buildTemplateTextareaFields,
  clipboard: buildTemplateTextareaFields,
  run_task: buildRunTaskFields,
  open_app: buildOpenAppFields,
  ai: buildAiFields,
  translate: buildTranslateFields,
  search: buildSearchFields,
  open_url: buildOpenUrlFields,
  notification: buildNotificationFields
};

function buildActionConfigFields(container, action, draft, actionIndex) {
  container.innerHTML = "";
  const vars = Registry.availableVariablesAt(draft, actionIndex);
  const builder = ACTION_FIELD_BUILDERS[action.type];
  if (builder) builder(container, action, action.config, vars, draft);
}

function renderConditionsList(container, draft) {
  container.innerHTML = "";
  const eventType = draft.event.type;
  const fields = Registry.conditionFieldsOfEvent(eventType);

  if (draft.conditions.length === 0) {
    container.appendChild(
      DOM.el("li", "empty-hint", I18n.t("ruleDialog.noConditions"))
    );
  }

  draft.conditions.forEach((cond, index) => {
    const card = DOM.el("li", "action-card");
    const head = DOM.el("header", "action-card-head");
    head.appendChild(
      DOM.el("span", "hint", I18n.t("ruleDialog.conditionN", { n: index + 1 }))
    );

    const delBtn = Icons.iconButton(
      "icon-btn danger",
      "trash",
      I18n.t("ruleDialog.removeCondition")
    );
    delBtn.addEventListener("click", () => {
      draft.conditions.splice(index, 1);
      renderConditionsList(container, draft);
    });
    head.appendChild(delBtn);
    card.appendChild(head);

    const fieldsWrap = DOM.el("div", "action-card-fields");

    const fieldRow = DOM.el("div", "field-row");
    fieldRow.appendChild(DOM.el("label", null, I18n.t("ruleDialog.fields.variable")));
    const fieldSelect = document.createElement("select");
    DOM.populateSelectOptions(
      fieldSelect,
      fields.map(v => [v.key, `{${v.key}} - ${varLabel(v)}`])
    );
    fieldSelect.value = cond.field || fields[0].key;
    fieldSelect.addEventListener("change", () => {
      cond.field = fieldSelect.value;
      const operators = Registry.allowedOperatorsForEvent(eventType, cond.field);
      if (operators.indexOf(cond.operator) === -1) {
        cond.operator = operators[0];
      }
      renderConditionsList(container, draft);
    });
    fieldRow.appendChild(fieldSelect);
    fieldsWrap.appendChild(fieldRow);

    const opRow = DOM.el("div", "field-row");
    opRow.appendChild(DOM.el("label", null, I18n.t("ruleDialog.fields.operator")));
    const operators = Registry.allowedOperatorsForEvent(eventType, cond.field);
    if (operators.length === 1) {
      cond.operator = operators[0];
      const lockedOp = DOM.el("span", "condition-op-label");
      lockedOp.innerHTML = `<span class="condition-op-text">${I18n.t(
        `conditions.operators.${operators[0]}`
      )}</span><span class="condition-op-lock">${Icons.getSvg("lock")}</span>`;
      opRow.appendChild(lockedOp);
    } else {
      const opSelect = document.createElement("select");
      DOM.populateSelectOptions(opSelect, conditionOperatorOptions(operators));
      opSelect.value = operators.indexOf(cond.operator) !== -1 ? cond.operator : operators[0];
      cond.operator = opSelect.value;
      opSelect.addEventListener("change", () => {
        cond.operator = opSelect.value;
      });
      opRow.appendChild(opSelect);
    }
    fieldsWrap.appendChild(opRow);

    const valRow = DOM.el("div", "field-row");
    valRow.appendChild(DOM.el("label", null, I18n.t("ruleDialog.fields.value")));
    const valInput = document.createElement("input");
    valInput.type = "text";
    valInput.value = cond.value;
    const fieldMeta = fields.find(v => v.key === cond.field);
    valInput.placeholder =
      (fieldMeta && varExample(fieldMeta)) || I18n.t("ruleDialog.fields.valuePlaceholder");
    valInput.addEventListener("input", () => {
      cond.value = valInput.value;
    });
    valRow.appendChild(valInput);
    fieldsWrap.appendChild(valRow);

    card.appendChild(fieldsWrap);
    container.appendChild(card);
  });
}

function renderActionsList(container, draft) {
  container.innerHTML = "";
  purgePortaledVarDropdowns();
  const allowedTypes = Registry.allowedActionTypesForEvent(draft.event.type);

  if (draft.actions.length === 0) {
    container.appendChild(DOM.el("li", "empty-hint", I18n.t("ruleDialog.noActions")));
  }

  draft.actions.forEach((action, index) => {
    const card = DOM.el("li", "action-card");
    const head = DOM.el("header", "action-card-head");

    const typeSelect = document.createElement("select");
    DOM.populateSelectOptions(
      typeSelect,
      allowedTypes.map(type => [type, I18n.t(`actions.${type}`)])
    );
    typeSelect.value = action.type;
    typeSelect.addEventListener("change", () => {
      action.type = typeSelect.value;
      action.config = Registry.defaultActionConfig(action.type, draft.event.type);
      renderActionsList(container, draft);
    });
    head.appendChild(typeSelect);

    const moveControls = DOM.el("div", "action-card-move");
    const upBtn = Icons.iconButton("icon-btn", "up", I18n.t("ruleDialog.moveUp"));
    upBtn.disabled = index === 0;
    upBtn.addEventListener("click", () => {
      if (index === 0) return;
      const tmp = draft.actions[index - 1];
      draft.actions[index - 1] = draft.actions[index];
      draft.actions[index] = tmp;
      renderActionsList(container, draft);
    });
    const downBtn = Icons.iconButton("icon-btn", "down", I18n.t("ruleDialog.moveDown"));
    downBtn.disabled = index === draft.actions.length - 1;
    downBtn.addEventListener("click", () => {
      if (index === draft.actions.length - 1) return;
      const tmp = draft.actions[index + 1];
      draft.actions[index + 1] = draft.actions[index];
      draft.actions[index] = tmp;
      renderActionsList(container, draft);
    });
    const delBtn = Icons.iconButton(
      "icon-btn danger",
      "trash",
      I18n.t("ruleDialog.removeAction")
    );
    delBtn.addEventListener("click", () => {
      draft.actions.splice(index, 1);
      renderActionsList(container, draft);
    });
    moveControls.appendChild(upBtn);
    moveControls.appendChild(downBtn);
    moveControls.appendChild(delBtn);
    head.appendChild(moveControls);
    card.appendChild(head);

    const fields = DOM.el("div", "action-card-fields");
    buildActionConfigFields(fields, action, draft, index);
    card.appendChild(fields);

    container.appendChild(card);
  });
}

function sectionLabel(number, text) {
  const label = DOM.el("legend", "editor-section-label");
  if (number != null) label.appendChild(DOM.el("span", "n", `${number}`));
  label.appendChild(document.createTextNode(text));
  label.appendChild(DOM.el("span", "editor-section-label-line"));
  return label;
}

function open(draft, isEdit, callbacks) {
  initGlobalDropdownDismissal();
  Dialog.close();

  const overlay = DOM.el("div", "dialog-overlay");
  const dialogEl = DOM.el("div", "dialog wide");

  const head = DOM.el("header", "dialog-head");
  const headText = DOM.el("div", "dialog-head-text");
  headText.appendChild(
    DOM.el("strong", null, isEdit ? I18n.t("ruleDialog.titleEdit") : I18n.t("ruleDialog.titleNew"))
  );
  headText.appendChild(DOM.el("span", "dialog-head-sub", I18n.t("ruleDialog.subtitle")));
  head.appendChild(headText);
  const closeBtn = Icons.iconButton("dialog-close", "close", I18n.t("ruleDialog.close"));
  closeBtn.addEventListener("click", () => Dialog.close());
  head.appendChild(closeBtn);
  dialogEl.appendChild(head);

  const body = DOM.el("div", "dialog-body");
  dialogEl.appendChild(body);

  const infoSection = DOM.el("fieldset", "editor-section");
  infoSection.appendChild(sectionLabel(null, I18n.t("ruleDialog.sections.info")));
  const nameRow = DOM.el("div", "field-row");
  nameRow.appendChild(DOM.el("label", null, I18n.t("ruleDialog.fields.name")));
  const nameInput = document.createElement("input");
  nameInput.type = "text";
  nameInput.value = draft.name;
  nameInput.placeholder = I18n.t("ruleDialog.fields.namePlaceholder");
  nameRow.appendChild(nameInput);
  infoSection.appendChild(nameRow);
  body.appendChild(infoSection);

  const eventSection = DOM.el("fieldset", "editor-section");
  eventSection.appendChild(sectionLabel(1, I18n.t("ruleDialog.sections.event")));
  const providerRow = DOM.el("div", "field-row");
  providerRow.appendChild(DOM.el("label", null, I18n.t("ruleDialog.fields.provider")));
  const providerSelect = document.createElement("select");
  DOM.populateSelectOptions(
    providerSelect,
    Object.keys(Registry.PROVIDER_REGISTRY).map(id => [id, I18n.t(`providers.${id}.name`)])
  );
  providerSelect.value = draft.provider;
  providerRow.appendChild(providerSelect);
  eventSection.appendChild(providerRow);

  const eventRow = DOM.el("div", "field-row");
  eventRow.appendChild(DOM.el("label", null, I18n.t("ruleDialog.fields.event")));
  const eventSelect = document.createElement("select");
  eventRow.appendChild(eventSelect);
  eventSection.appendChild(eventRow);

  body.appendChild(eventSection);

  function refreshEventOptions() {
    DOM.populateSelectOptions(
      eventSelect,
      Registry.eventsOfProvider(providerSelect.value).map(type => [
        type,
        I18n.t(`events.${type}`)
      ])
    );
    const stillValid =
      draft.event.type &&
      Registry.PROVIDER_REGISTRY[providerSelect.value].events[draft.event.type];
    eventSelect.value = stillValid
      ? draft.event.type
      : Registry.eventsOfProvider(providerSelect.value)[0];
    draft.event.type = eventSelect.value;
  }
  refreshEventOptions();

  const condSection = DOM.el("fieldset", "editor-section");
  condSection.appendChild(sectionLabel(2, I18n.t("ruleDialog.sections.conditions")));
  const condList = DOM.el("ul", "action-card-list");
  condSection.appendChild(condList);
  const addCondBtn = DOM.el("button", "add-row-btn");
  addCondBtn.type = "button";
  addCondBtn.innerHTML = `${Icons.getSvg("plus")}<span>${I18n.t("ruleDialog.addCondition")}</span>`;
  addCondBtn.addEventListener("click", () => {
    const field = Registry.defaultConditionField(draft.event.type);
    const operators = Registry.allowedOperatorsForEvent(draft.event.type, field);
    draft.conditions.push({
      field,
      operator: operators.length === 1 ? operators[0] : "contains",
      value: ""
    });
    renderConditionsList(condList, draft);
  });
  condSection.appendChild(addCondBtn);
  body.appendChild(condSection);

  const actSection = DOM.el("fieldset", "editor-section");
  actSection.appendChild(sectionLabel(3, I18n.t("ruleDialog.sections.actions")));
  const actList = DOM.el("ul", "action-card-list");
  actSection.appendChild(actList);
  const addActBtn = DOM.el("button", "add-row-btn");
  addActBtn.type = "button";
  addActBtn.innerHTML = `${Icons.getSvg("plus")}<span>${I18n.t("ruleDialog.addAction")}</span>`;
  addActBtn.addEventListener("click", () => {
    const allowedTypes = Registry.allowedActionTypesForEvent(draft.event.type);
    const defaultType =
      allowedTypes.indexOf("text_replacer") !== -1 ? "text_replacer" : allowedTypes[0];
    draft.actions.push({
      type: defaultType,
      config: Registry.defaultActionConfig(defaultType, draft.event.type)
    });
    renderActionsList(actList, draft);
  });
  actSection.appendChild(addActBtn);
  body.appendChild(actSection);

  function refreshEventDependents() {
    delete draft.event.matchField;
    const locked = Registry.isLockedConditionEvent(draft.event.type);
    const validFields = Registry.conditionFieldsOfEvent(draft.event.type).map(v => v.key);

    draft.conditions.forEach(cond => {
      if (!cond.field || validFields.indexOf(cond.field) === -1) {
        cond.field = Registry.defaultConditionField(draft.event.type);
      }
      const operators = Registry.allowedOperatorsForEvent(draft.event.type, cond.field);
      if (operators.indexOf(cond.operator) === -1) {
        cond.operator = operators[0];
      }
    });

    if (locked && draft.conditions.length === 0) {
      const field = Registry.defaultConditionField(draft.event.type);
      const operators = Registry.allowedOperatorsForEvent(draft.event.type, field);
      draft.conditions.push({ field, operator: operators[0], value: "" });
    }

    renderConditionsList(condList, draft);
    addCondBtn.style.display = "flex";

    const allowedTypes = Registry.allowedActionTypesForEvent(draft.event.type);
    const beforeCount = draft.actions.length;
    draft.actions = draft.actions.filter(action => allowedTypes.indexOf(action.type) !== -1);

    draft.actions.forEach((action, idx) => {
      if (action.type === "ai" || action.type === "translate") {
        if (!locked && action.config.outputMode === "replace_field") {
          action.config.outputMode = "expose_variable";
        }
        const availableKeys = Registry.availableVariablesAt(draft, idx).map(v => v.key);
        if (availableKeys.indexOf(action.config.inputVariable) === -1) {
          action.config.inputVariable = availableKeys[0] || "";
        }
      }
    });

    const removedCount = beforeCount - draft.actions.length;
    renderActionsList(actList, draft);
    if (removedCount > 0) {
      Toast.show(I18n.t("ruleDialog.toast.actionsRemoved", { count: removedCount }), true);
    }
  }

  providerSelect.addEventListener("change", () => {
    draft.provider = providerSelect.value;
    refreshEventOptions();
    refreshEventDependents();
  });
  eventSelect.addEventListener("change", () => {
    draft.event.type = eventSelect.value;
    refreshEventDependents();
  });

  refreshEventDependents();

  const foot = DOM.el("footer", "dialog-foot");
  const cancelBtn = DOM.el("button", "btn btn-ghost", I18n.t("ruleDialog.cancel"));
  cancelBtn.type = "button";
  cancelBtn.addEventListener("click", () => Dialog.close());
  const saveBtn = DOM.el("button", "btn btn-accent", I18n.t("ruleDialog.save"));
  saveBtn.type = "button";
  saveBtn.addEventListener("click", async () => {
    const name = nameInput.value.trim();
    if (!name) {
      Toast.show(I18n.t("ruleDialog.toast.nameRequired"), true);
      return;
    }
    if (draft.actions.length === 0) {
      Toast.show(I18n.t("ruleDialog.toast.actionRequired"), true);
      return;
    }
    if (Registry.isLockedConditionEvent(draft.event.type)) {
      const inputCond = draft.conditions.find(c => c.field === "input");
      if (!inputCond || !inputCond.value || !inputCond.value.trim()) {
        Toast.show(I18n.t("ruleDialog.toast.triggerRequired"), true);
        return;
      }
    }
    draft.name = name;
    const response = await callbacks.onSave(draft);
    if (response.ok !== false) Dialog.close();
  });
  foot.appendChild(cancelBtn);
  foot.appendChild(saveBtn);
  dialogEl.appendChild(foot);

  overlay.appendChild(dialogEl);
  overlay.addEventListener("click", event => {
    if (event.target === overlay) Dialog.close();
  });

  Dialog.open(overlay);
  Dialog.onCloseOnce(purgePortaledVarDropdowns);
  Scrollbar.attachDialogScrollbar(dialogEl);
}

export default { open };
