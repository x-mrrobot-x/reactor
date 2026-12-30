import DOM from "../../../lib/dom.js";
import Dialog from "../../../core/dialog.js";
import I18n from "../../../core/i18n.js";
import Icons from "../../../core/icons.js";
import Motion from "../../../core/motion.js";
import Registry from "../../../core/registry.js";
import Toast from "../../../core/toast.js";
import SettingsModel from "../../settings/settings.model.js";
import RuleDialogModel from "./rule-dialog.model.js";
import VariableBar from "./variable-bar.js";

const REFLOW_TARGETS = ".editor-title, .editor-grid, .editor-card, .editor-empty, .add-btn";

let saveBtn = null;

function field(label, control) {
  const wrap = DOM.el("label", "field");
  wrap.append(DOM.el("span", "field-label", label), control);
  return wrap;
}

function textControl(tag, target, key, placeholder = "") {
  const control = DOM.el(tag, "control");
  if (tag === "input") control.type = "text";
  control.value = target[key] ?? "";
  control.placeholder = placeholder;
  control.addEventListener("input", () => {
    target[key] = control.value;
  });
  return control;
}

function selectControl(value, options, onChange) {
  const control = DOM.el("select", "control");
  DOM.populateSelectOptions(control, options);
  control.value = value;
  control.addEventListener("change", () => onChange(control.value));
  return control;
}

function variableOptions(keys) {
  return keys.map(key => [key, I18n.t(`variables.${key}`)]);
}

function valueExample(fieldKey) {
  return I18n.t(`variableExamples.${fieldKey === "input" ? "trigger" : fieldKey}`);
}

function hint(text) {
  return DOM.el("p", "hint", text);
}

function warning(text) {
  const note = DOM.el("p", "note warn");
  note.append(Icons.create("alert"), DOM.el("span", null, text));
  return note;
}

function label(key) {
  return I18n.t(`ruleDialog.fields.${key}`);
}

function processorFields({ action, variables, eventType, refresh }, middle) {
  const { config } = action;
  const exposeHint =
    action.type === "ai" ? "ruleDialog.hint.outputExposeAi" : "ruleDialog.hint.outputExposeTranslate";
  const isReplacing = config.outputMode === "replace_field";
  return [
    field(
      label("inputVariable"),
      selectControl(config.inputVariable, variableOptions(variables), value => {
        config.inputVariable = value;
      })
    ),
    middle,
    field(
      label("outputMode"),
      selectControl(
        config.outputMode,
        Registry.outputModeIds(eventType).map(id => [
          id,
          I18n.t(`ruleDialog.outputMode.${id === "replace_field" ? "replaceField" : "exposeVariable"}`)
        ]),
        value => {
          config.outputMode = value;
          refresh();
        }
      )
    ),
    hint(I18n.t(isReplacing ? "ruleDialog.hint.outputReplace" : exposeHint))
  ];
}

const ACTION_FIELDS = {
  text_replacer: ({ template }) => [
    field(label("text"), template("textarea", "text")),
    hint(I18n.t("ruleDialog.hint.textReplacer"))
  ],
  clipboard: ({ template }) => [field(label("text"), template("textarea", "text"))],
  run_task: ({ action, template }) => [
    field(label("task"), textControl("input", action.config, "task", label("taskPlaceholder"))),
    field("%par1", template("input", "par1")),
    field("%par2", template("input", "par2"))
  ],
  open_app: ({ action }) => [
    field(
      label("package"),
      textControl("input", action.config, "package", label("packagePlaceholder"))
    )
  ],
  open_url: ({ template }) => [field(label("url"), template("input", "url", "https://"))],
  notification: ({ template }) => [
    field(label("title"), template("input", "title")),
    field(label("message"), template("textarea", "body"))
  ],
  search: ({ action, template }) => [
    field(
      label("engine"),
      selectControl(
        action.config.engine,
        Registry.SEARCH_ENGINES.map(id => [id, I18n.t(`searchEngines.${id}`)]),
        value => {
          action.config.engine = value;
        }
      )
    ),
    field(label("query"), template("input", "query", "{input}"))
  ],
  translate: context =>
    processorFields(
      context,
      field(
        label("language"),
        selectControl(
          context.action.config.language,
          Registry.LANGUAGES.map(code => [code, I18n.t(`languages.${code}`)]),
          value => {
            context.action.config.language = value;
          }
        )
      )
    ),
  ai: context => [
    ...processorFields(
      context,
      field(
        label("systemInstructions"),
        textControl("textarea", context.action.config, "systemInstructions")
      )
    ),
    ...(SettingsModel.isGeminiConfigured() ? [] : [warning(I18n.t("ruleDialog.hint.geminiMissing"))])
  ]
};

function sectionTitle(icon, text) {
  const title = DOM.el("legend", "editor-title");
  const mark = DOM.el("span", "rail-mark");
  mark.appendChild(Icons.create(icon));
  title.append(mark, DOM.el("span", null, text));
  return { title, mark };
}

function section(icon, titleKey, ...content) {
  const node = DOM.el("fieldset", "editor-section");
  const { title, mark } = sectionTitle(icon, I18n.t(titleKey));
  node.append(title, ...content);
  return { node, mark };
}

function setSaving(isSaving) {
  saveBtn.disabled = isSaving;
  DOM.setText(saveBtn, I18n.t(isSaving ? "ruleDialog.saving" : "ruleDialog.save"));
}

function open(draft, { isEdit, onSave }) {
  const shell = Dialog.createShell({
    kind: "sheet",
    title: I18n.t(isEdit ? "ruleDialog.titleEdit" : "ruleDialog.titleNew")
  });
  const variableBar = VariableBar.create();
  const cards = new WeakMap();

  const eventSelect = DOM.el("select", "control");
  const conditionList = DOM.el("ul", "editor-list");
  const actionList = DOM.el("ul", "editor-list");

  function reflow(mutate) {
    Motion.reflow(shell.body, REFLOW_TARGETS, mutate, { unfold: true });
  }

  function cardFor(item, fill, index) {
    if (!cards.has(item)) cards.set(item, DOM.el("li", "editor-card"));
    const card = cards.get(item);
    fill(card, item, index);
    return card;
  }

  function fillList(list, items, fill, emptyKey) {
    const nodes = items.length
      ? items.map((item, index) => cardFor(item, fill, index))
      : [DOM.el("li", "editor-empty hint", I18n.t(emptyKey))];
    DOM.sync(list, nodes);
  }

  function fillCondition(card, condition, index) {
    const eventType = draft.event.type;
    const operators = Registry.allowedOperatorsForEvent(eventType, condition.field);

    const head = DOM.el("header", "editor-card-head");
    const removeBtn = Icons.button("icon-btn danger", "trash", I18n.t("ruleDialog.removeCondition"));
    removeBtn.addEventListener("click", () => {
      reflow(() => {
        draft.conditions.splice(index, 1);
        renderConditions();
      });
    });
    head.append(DOM.el("strong", null, I18n.t("ruleDialog.conditionN", { n: index + 1 })), removeBtn);

    const operatorSelect = selectControl(
      condition.operator,
      operators.map(id => [id, I18n.t(`conditions.operators.${id}`)]),
      value => {
        condition.operator = value;
      }
    );
    operatorSelect.disabled = operators.length === 1;

    const grid = DOM.el("div", "editor-pair");
    grid.append(
      field(
        label("variable"),
        selectControl(
          condition.field,
          variableOptions(Registry.conditionFieldsOfEvent(eventType)),
          value => {
            condition.field = value;
            const allowed = Registry.allowedOperatorsForEvent(eventType, value);
            if (!allowed.includes(condition.operator)) [condition.operator] = allowed;
            renderConditions();
          }
        )
      ),
      field(label("operator"), operatorSelect)
    );

    card.replaceChildren(
      head,
      grid,
      field(
        label("value"),
        textControl("input", condition, "value", valueExample(condition.field))
      )
    );
  }

  function fillAction(card, action, index) {
    const eventType = draft.event.type;
    const variables = Registry.availableVariablesAt(draft, index);

    const head = DOM.el("header", "editor-card-head");
    const typeSelect = selectControl(
      action.type,
      Registry.allowedActionTypesForEvent(eventType).map(type => [type, I18n.t(`actions.${type}`)]),
      type => {
        reflow(() => {
          action.type = type;
          action.config = Registry.defaultActionConfig(type, eventType);
          renderActions();
        });
      }
    );

    function moveButton(icon, titleKey, delta) {
      const button = Icons.button("icon-btn", icon, I18n.t(titleKey));
      button.disabled = !draft.actions[index + delta];
      button.addEventListener("click", () => {
        reflow(() => {
          RuleDialogModel.moveItem(draft.actions, index, delta);
          renderActions();
        });
      });
      return button;
    }

    const removeBtn = Icons.button("icon-btn danger", "trash", I18n.t("ruleDialog.removeAction"));
    removeBtn.addEventListener("click", () => {
      reflow(() => {
        draft.actions.splice(index, 1);
        renderActions();
      });
    });

    head.append(
      typeSelect,
      moveButton("up", "ruleDialog.moveUp", -1),
      moveButton("down", "ruleDialog.moveDown", 1),
      removeBtn
    );

    const context = {
      action,
      variables,
      eventType,
      refresh: () => reflow(renderActions),
      template: (tag, key, placeholder) =>
        variableBar.bind(textControl(tag, action.config, key, placeholder), variables)
    };
    card.replaceChildren(head, ...ACTION_FIELDS[action.type](context));
  }

  function renderConditions() {
    fillList(conditionList, draft.conditions, fillCondition, "ruleDialog.noConditions");
  }

  function renderActions() {
    draft.actions.forEach((action, index) =>
      RuleDialogModel.normalizeProcessor(draft, action, index)
    );
    fillList(actionList, draft.actions, fillAction, "ruleDialog.noActions");
  }

  function renderEvent() {
    Icons.set(eventSection.mark, Registry.PROVIDER_REGISTRY[draft.provider].icon);
    DOM.populateSelectOptions(
      eventSelect,
      Registry.eventsOfProvider(draft.provider).map(type => [type, I18n.t(`events.${type}`)])
    );
    eventSelect.value = draft.event.type;
  }

  function applyEvent() {
    const removed = RuleDialogModel.normalizeForEvent(draft);
    renderEvent();
    renderConditions();
    renderActions();
    if (removed) {
      Toast.show(I18n.t("ruleDialog.toast.actionsRemoved", { count: removed, n: removed }), true);
    }
  }

  function addButton(key, onClick) {
    const button = Icons.labeled("add-btn", "plus", I18n.t(key));
    button.addEventListener("click", onClick);
    return button;
  }

  function addItem(list, items, create, render) {
    reflow(() => {
      items.push(create(draft.event.type));
      render();
    });
    list.lastElementChild.scrollIntoView({ behavior: "smooth", block: "nearest" });
  }

  const eventGrid = DOM.el("div", "editor-grid editor-pair");
  eventGrid.append(
    field(
      label("provider"),
      selectControl(
        draft.provider,
        Registry.PROVIDER_IDS.map(id => [id, I18n.t(`providers.${id}.name`)]),
        provider => {
          reflow(() => {
            RuleDialogModel.setProvider(draft, provider);
            applyEvent();
          });
        }
      )
    ),
    field(label("event"), eventSelect)
  );
  eventSelect.addEventListener("change", () => {
    reflow(() => {
      draft.event.type = eventSelect.value;
      applyEvent();
    });
  });

  const nameField = field(
    label("name"),
    textControl("input", draft, "name", label("namePlaceholder"))
  );
  nameField.classList.add("editor-grid");

  const eventSection = section("signal", "ruleDialog.sections.event", eventGrid);
  const conditionSection = section(
    "filter",
    "ruleDialog.sections.conditions",
    conditionList,
    addButton("ruleDialog.addCondition", () =>
      addItem(conditionList, draft.conditions, RuleDialogModel.createCondition, renderConditions)
    )
  );
  const actionSection = section(
    "bolt",
    "ruleDialog.sections.actions",
    actionList,
    addButton("ruleDialog.addAction", () =>
      addItem(actionList, draft.actions, RuleDialogModel.createAction, renderActions)
    )
  );

  saveBtn = Dialog.createButton("accent", I18n.t("ruleDialog.save"), onSave);
  shell.body.append(nameField, eventSection.node, conditionSection.node, actionSection.node);
  shell.foot.before(variableBar.bar);
  shell.foot.append(Dialog.createButton("quiet", I18n.t("ruleDialog.cancel"), Dialog.close), saveBtn);

  applyEvent();
  Dialog.open(shell);
}

export default { open, setSaving };
