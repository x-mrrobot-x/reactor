import DOM from "../../lib/dom.js";
import Dialog from "../../core/dialog.js";
import GeminiKeys from "../../core/gemini-keys.js";
import I18n from "../../core/i18n.js";
import Icons from "../../core/icons.js";
import Motion from "../../core/motion.js";
import Toast from "../../core/toast.js";
import SettingsModel from "./settings.model.js";

const REFLOW_TARGETS = ".key-card, .editor-empty, .key-tools";

const CHIPS = {
  testing: { variant: "", label: "testing" },
  inUse: { variant: "live", label: "inUse" },
  ready: { variant: "", label: "ready" },
  valid: { variant: "live", label: "valid" },
  disabled: { variant: "", label: "disabled" },
  cooldown: { variant: "warn", label: "cooldown" },
  noQuota: { variant: "warn", label: "noQuota" },
  invalid: { variant: "danger", label: "invalid" },
  error: { variant: "danger", label: "error" }
};

function t(key, params) {
  return I18n.t(`settings.ai.${key}`, params);
}

function formatUntil(timestamp) {
  const date = new Date(timestamp);
  const isToday = date.toDateString() === new Date().toDateString();
  return date.toLocaleString(I18n.getLocale(), {
    ...(isToday ? {} : { day: "2-digit", month: "2-digit" }),
    hour: "2-digit",
    minute: "2-digit"
  });
}

function describeProblem({ reason, message }) {
  return [reason && t(`reason.${reason}`), message].filter(Boolean).join(": ");
}

function applyStatus({ chip, problem }, entry) {
  const info = SettingsModel.describeDraftKey(entry);
  const text = info ? describeProblem(info) : "";
  chip.hidden = !info;
  problem.hidden = !text;
  DOM.setText(problem, text);
  if (!info) return;
  const { variant, label } = CHIPS[info.type];
  chip.className = `chip ${variant}`;
  DOM.setText(chip, t(`status.${label}`, { time: info.until ? formatUntil(info.until) : "" }));
}

function preventSubmit(input) {
  input.addEventListener("keydown", event => {
    if (event.key === "Enter") event.preventDefault();
  });
}

function createKeyCard(entry, actions) {
  const card = DOM.el("li", "key-card");
  const chip = DOM.el("span", "chip");
  const problem = DOM.el("p", "hint");
  const parts = { card, chip, problem };

  const nameInput = DOM.el("input", "key-name");
  nameInput.type = "text";
  nameInput.maxLength = 40;
  nameInput.value = entry.label;
  nameInput.addEventListener("input", () => {
    entry.label = nameInput.value;
  });

  const toggle = DOM.switchInput(entry.enabled);
  toggle.addEventListener("change", () => {
    entry.enabled = toggle.checked;
    entry.probe = null;
    card.classList.toggle("off", !entry.enabled);
    applyStatus(parts, entry);
  });

  const secretInput = DOM.el("input", "control key-secret");
  secretInput.type = "password";
  secretInput.value = entry.key;
  secretInput.placeholder = "AIza...";
  secretInput.autocomplete = "off";
  secretInput.autocapitalize = "off";
  secretInput.spellcheck = false;
  secretInput.addEventListener("input", () => {
    entry.key = secretInput.value;
    entry.probe = null;
    applyStatus(parts, entry);
  });
  [nameInput, secretInput].forEach(preventSubmit);

  const revealBtn = Icons.button("icon-btn", "eye", t("dialog.show"));
  revealBtn.addEventListener("click", () => {
    const isHidden = secretInput.type === "password";
    secretInput.type = isHidden ? "text" : "password";
    Icons.set(revealBtn, isHidden ? "eyeOff" : "eye");
    revealBtn.title = t(isHidden ? "dialog.hide" : "dialog.show");
  });

  const upBtn = Icons.button("icon-btn", "up", I18n.t("ruleDialog.moveUp"));
  upBtn.addEventListener("click", () => actions.move(entry, -1));
  const downBtn = Icons.button("icon-btn", "down", I18n.t("ruleDialog.moveDown"));
  downBtn.addEventListener("click", () => actions.move(entry, 1));
  const removeBtn = Icons.button("icon-btn danger", "trash", t("dialog.remove"));
  removeBtn.addEventListener("click", () => actions.remove(entry));

  const head = DOM.el("div", "key-row");
  head.append(nameInput, chip, toggle);
  const secretRow = DOM.el("div", "key-row");
  secretRow.append(secretInput, revealBtn);
  const foot = DOM.el("div", "key-row key-order");
  foot.append(problem, upBtn, downBtn, removeBtn);

  card.classList.toggle("off", !entry.enabled);
  card.append(head, secretRow, foot);
  return { ...parts, nameInput, secretInput, upBtn, downBtn };
}

function open(draft, { onSave, onTest }) {
  const shell = Dialog.createShell({ kind: "sheet", title: t("dialog.title") });
  const cards = new Map();
  let isOpen = true;

  const modelSelect = DOM.el("select", "control");
  DOM.populateSelectOptions(modelSelect, SettingsModel.geminiModelOptions(draft.model));
  modelSelect.value = draft.model;
  modelSelect.addEventListener("change", () => {
    draft.model = modelSelect.value;
    draft.keys.forEach(entry => {
      entry.probe = null;
    });
    refreshStatuses();
  });
  const modelField = DOM.el("label", "field");
  modelField.append(DOM.el("span", "field-label", t("model")), modelSelect);

  const thinkingToggle = DOM.switchInput(draft.thinkingEnabled);
  thinkingToggle.addEventListener("change", () => {
    draft.thinkingEnabled = thinkingToggle.checked;
  });
  const thinkingRow = DOM.el("label", "thinking-row");
  const thinkingText = DOM.el("span", "row-label");
  thinkingText.append(DOM.el("strong", null, t("dialog.thinking")), DOM.el("p", null, t("dialog.thinkingHint")));
  thinkingRow.append(thinkingText, thinkingToggle);

  const keyList = DOM.el("ul", "editor-list");
  const addBtn = Icons.labeled("add-btn", "plus", t("dialog.addKey"));
  const testBtn = Dialog.createButton("quiet", t("dialog.testKeys"), testKeys);
  const tools = DOM.el("div", "key-tools");
  tools.append(addBtn, testBtn);

  const actions = {
    move(entry, delta) {
      changeKeys(() => {
        const index = draft.keys.indexOf(entry);
        draft.keys.splice(index, 1);
        draft.keys.splice(index + delta, 0, entry);
      });
    },
    remove(entry) {
      changeKeys(() => draft.keys.splice(draft.keys.indexOf(entry), 1));
    }
  };

  function cardFor(entry, index) {
    if (!cards.has(entry)) cards.set(entry, createKeyCard(entry, actions));
    const card = cards.get(entry);
    card.nameInput.placeholder = t("dialog.keyNamePlaceholder", { n: index + 1 });
    card.upBtn.disabled = index === 0;
    card.downBtn.disabled = index === draft.keys.length - 1;
    applyStatus(card, entry);
    return card.card;
  }

  function renderKeys() {
    DOM.sync(
      keyList,
      draft.keys.length
        ? draft.keys.map(cardFor)
        : [DOM.el("li", "editor-empty hint", t("dialog.emptyKeys"))]
    );
  }

  function changeKeys(mutate) {
    Motion.reflow(
      shell.body,
      REFLOW_TARGETS,
      () => {
        mutate();
        renderKeys();
      },
      { unfold: true }
    );
  }

  function refreshStatuses() {
    draft.keys.forEach(entry => applyStatus(cards.get(entry), entry));
  }

  async function testKeys() {
    const targets = draft.keys.filter(entry => entry.enabled && entry.key.trim());
    if (!targets.length) {
      Toast.show(t("toast.nothingToTest"), true);
      return;
    }

    testBtn.disabled = true;
    DOM.setText(testBtn, t("dialog.testing"));
    for (const entry of targets) {
      if (!isOpen) return;
      entry.probe = null;
      entry.testing = true;
      refreshStatuses();
      entry.probe = await onTest(entry);
      entry.testing = false;
      refreshStatuses();
    }
    testBtn.disabled = false;
    DOM.setText(testBtn, t("dialog.testKeys"));
  }

  addBtn.addEventListener("click", () => {
    const entry = GeminiKeys.createDraftKey();
    changeKeys(() => draft.keys.push(entry));
    cards.get(entry).secretInput.focus();
  });

  const saveBtn = Dialog.createButton("accent", I18n.t("ruleDialog.save"), async () => {
    const { ok, errorKey } = SettingsModel.validateGeminiDraft(draft);
    if (!ok) {
      Toast.show(I18n.t(errorKey), true);
      return;
    }
    saveBtn.disabled = true;
    const response = await onSave();
    saveBtn.disabled = false;
    if (response.ok !== false && isOpen) Dialog.close();
  });

  const keysTitle = DOM.el("h3", "editor-title keys-title", t("keys"));
  shell.body.append(modelField, thinkingRow, keysTitle, DOM.el("p", "hint keys-hint", t("dialog.keysHint")), keyList, tools);
  shell.foot.append(Dialog.createButton("quiet", I18n.t("ruleDialog.cancel"), Dialog.close), saveBtn);
  renderKeys();

  Dialog.open(shell, {
    onClose: () => {
      isOpen = false;
    }
  });
}

export default { open };
