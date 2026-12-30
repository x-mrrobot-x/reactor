import DOM from "../../lib/dom.js";
import Icons from "../../core/icons.js";
import Dialog from "../../core/dialog.js";
import Scrollbar from "../../core/scrollbar.js";
import Toast from "../../core/toast.js";
import I18n from "../../core/i18n.js";
import GeminiKeys from "../../core/gemini-keys.js";
import SettingsModel from "./settings.model.js";

function formatUntil(timestamp) {
  const date = new Date(timestamp);
  const sameDay = date.toDateString() === new Date().toDateString();
  return date.toLocaleString(
    I18n.getLocale(),
    sameDay
      ? { hour: "2-digit", minute: "2-digit" }
      : { day: "2-digit", month: "2-digit", hour: "2-digit", minute: "2-digit" }
  );
}

function reasonText(info) {
  const parts = [];
  if (info.reason) parts.push(I18n.t(`settings.ai.reason.${info.reason}`));
  if (info.message) parts.push(info.message);
  return parts.join(" — ");
}

function chipSpec(info) {
  switch (info.type) {
    case "testing":
      return { className: "chip off", text: I18n.t("settings.ai.status.testing"), title: "" };
    case "inUse":
      return { className: "chip ok", text: I18n.t("settings.ai.status.inUse"), title: "" };
    case "ready":
      return { className: "chip off", text: I18n.t("settings.ai.status.ready"), title: "" };
    case "valid":
      return { className: "chip ok", text: I18n.t("settings.ai.status.valid"), title: "" };
    case "disabled":
      return { className: "chip off", text: I18n.t("settings.ai.status.disabled"), title: "" };
    case "cooldown":
      return {
        className: "chip warn",
        text: I18n.t("settings.ai.status.cooldown", { time: formatUntil(info.until) }),
        title: reasonText(info)
      };
    case "noQuota":
      return {
        className: "chip warn",
        text: I18n.t("settings.ai.status.noQuota"),
        title: reasonText(info)
      };
    case "invalid":
      return {
        className: "chip bad",
        text: I18n.t("settings.ai.status.invalid"),
        title: reasonText(info)
      };
    default:
      return {
        className: "chip bad",
        text: I18n.t("settings.ai.status.error"),
        title: reasonText(info)
      };
  }
}

function applyChip(chip, entry) {
  const info = SettingsModel.describeDraftKey(entry);
  if (!info) {
    chip.style.display = "none";
    return;
  }
  const spec = chipSpec(info);
  chip.className = spec.className;
  chip.textContent = spec.text;
  chip.title = spec.title;
  chip.style.display = "";
}

function blockEnter(input) {
  input.addEventListener("keydown", event => {
    if (event.key === "Enter") event.preventDefault();
  });
}

function createKeyRow(entry, index, total, ctx) {
  const row = DOM.el("li", `key-card${entry.enabled ? "" : " off"}`);

  const head = DOM.el("div", "key-card-head");
  const labelInput = document.createElement("input");
  labelInput.type = "text";
  labelInput.maxLength = 40;
  labelInput.value = entry.label;
  labelInput.placeholder = I18n.t("settings.ai.dialog.keyNamePlaceholder", { n: index + 1 });
  labelInput.addEventListener("input", () => {
    entry.label = labelInput.value;
  });
  blockEnter(labelInput);
  head.appendChild(labelInput);
  const chip = DOM.el("span", "chip");
  head.appendChild(chip);
  row.appendChild(head);

  const secretWrap = DOM.el("div", "key-secret");
  const secretInput = document.createElement("input");
  secretInput.type = "password";
  secretInput.className = "key-secret-input";
  secretInput.value = entry.key;
  secretInput.placeholder = "AIza...";
  secretInput.autocomplete = "off";
  secretInput.spellcheck = false;
  secretInput.setAttribute("autocapitalize", "off");
  secretInput.setAttribute("autocorrect", "off");
  secretInput.addEventListener("input", () => {
    entry.key = secretInput.value;
    entry.probe = null;
    applyChip(chip, entry);
  });
  blockEnter(secretInput);
  secretWrap.appendChild(secretInput);

  const revealBtn = Icons.iconButton("icon-btn", "eye", I18n.t("settings.ai.dialog.show"));
  revealBtn.addEventListener("click", () => {
    const visible = secretInput.type === "text";
    secretInput.type = visible ? "password" : "text";
    revealBtn.innerHTML = Icons.getSvg(visible ? "eye" : "eyeOff");
    revealBtn.title = I18n.t(visible ? "settings.ai.dialog.show" : "settings.ai.dialog.hide");
  });
  secretWrap.appendChild(revealBtn);
  row.appendChild(secretWrap);

  const foot = DOM.el("div", "key-card-foot");
  const toggle = DOM.el("label", "switch sm");
  toggle.title = I18n.t("settings.ai.dialog.enabled");
  const toggleInput = document.createElement("input");
  toggleInput.type = "checkbox";
  toggleInput.checked = entry.enabled;
  toggleInput.addEventListener("change", () => {
    entry.enabled = toggleInput.checked;
    entry.probe = null;
    row.classList.toggle("off", !entry.enabled);
    applyChip(chip, entry);
  });
  toggle.appendChild(toggleInput);
  toggle.appendChild(DOM.el("span", "track"));
  toggle.appendChild(DOM.el("span", "knob"));
  foot.appendChild(toggle);

  const actions = DOM.el("div", "key-actions");
  const upBtn = Icons.iconButton("icon-btn", "up", I18n.t("settings.ai.dialog.moveUp"));
  upBtn.disabled = index === 0;
  upBtn.addEventListener("click", () => ctx.move(index, -1));
  const downBtn = Icons.iconButton("icon-btn", "down", I18n.t("settings.ai.dialog.moveDown"));
  downBtn.disabled = index === total - 1;
  downBtn.addEventListener("click", () => ctx.move(index, 1));
  const removeBtn = Icons.iconButton("icon-btn danger", "trash", I18n.t("settings.ai.dialog.remove"));
  removeBtn.addEventListener("click", () => ctx.remove(index));
  actions.appendChild(upBtn);
  actions.appendChild(downBtn);
  actions.appendChild(removeBtn);
  foot.appendChild(actions);
  row.appendChild(foot);

  applyChip(chip, entry);
  return { row, chip, entry, secretInput };
}

function sectionLabel(text) {
  const label = DOM.el("legend", "editor-section-label");
  label.appendChild(document.createTextNode(text));
  label.appendChild(DOM.el("span", "editor-section-label-line"));
  return label;
}

function open(draft, callbacks) {
  Dialog.close();

  let closed = false;
  let testing = false;
  let rows = [];

  const overlay = DOM.el("div", "dialog-overlay");
  const dialogEl = DOM.el("div", "dialog wide");

  const head = DOM.el("header", "dialog-head");
  const headText = DOM.el("div", "dialog-head-text");
  headText.appendChild(DOM.el("strong", null, I18n.t("settings.ai.dialog.title")));
  headText.appendChild(DOM.el("span", "dialog-head-sub", I18n.t("settings.ai.dialog.subtitle")));
  head.appendChild(headText);
  const closeBtn = Icons.iconButton("dialog-close", "close", I18n.t("settings.ai.dialog.close"));
  closeBtn.addEventListener("click", () => Dialog.close());
  head.appendChild(closeBtn);
  dialogEl.appendChild(head);

  const body = DOM.el("div", "dialog-body");
  dialogEl.appendChild(body);

  const modelSection = DOM.el("fieldset", "editor-section");
  modelSection.appendChild(sectionLabel(I18n.t("settings.ai.model")));
  const modelRow = DOM.el("div", "field-row");
  modelRow.appendChild(DOM.el("label", null, I18n.t("settings.ai.model")));
  const modelSelect = document.createElement("select");
  DOM.populateSelectOptions(modelSelect, SettingsModel.geminiModelOptions(draft.model));
  modelSelect.value = draft.model;
  modelSelect.addEventListener("change", () => {
    draft.model = modelSelect.value;
    draft.keys.forEach(entry => {
      entry.probe = null;
    });
    rows.forEach(item => applyChip(item.chip, item.entry));
  });
  modelRow.appendChild(modelSelect);
  modelSection.appendChild(modelRow);

  const thinkingRow = DOM.el("div", "field-row");
  thinkingRow.appendChild(DOM.el("label", null, I18n.t("settings.ai.dialog.thinking")));
  const thinkingSwitch = DOM.el("label", "switch sm");
  const thinkingInput = document.createElement("input");
  thinkingInput.type = "checkbox";
  thinkingInput.checked = draft.thinkingEnabled !== false;
  thinkingInput.addEventListener("change", () => {
    draft.thinkingEnabled = thinkingInput.checked;
  });
  thinkingSwitch.appendChild(thinkingInput);
  thinkingSwitch.appendChild(DOM.el("span", "track"));
  thinkingSwitch.appendChild(DOM.el("span", "knob"));
  thinkingRow.appendChild(thinkingSwitch);
  modelSection.appendChild(thinkingRow);
  modelSection.appendChild(DOM.el("p", "hint key-hint", I18n.t("settings.ai.dialog.thinkingHint")));
  body.appendChild(modelSection);

  const keysSection = DOM.el("fieldset", "editor-section");
  keysSection.appendChild(sectionLabel(I18n.t("settings.ai.keys")));
  keysSection.appendChild(DOM.el("p", "hint key-hint", I18n.t("settings.ai.dialog.keysHint")));
  const keyList = DOM.el("ul", "key-list");
  keysSection.appendChild(keyList);

  const tools = DOM.el("div", "key-tools");
  const addBtn = DOM.el("button", "add-row-btn");
  addBtn.type = "button";
  addBtn.innerHTML = `${Icons.getSvg("plus")}<span>${I18n.t("settings.ai.dialog.addKey")}</span>`;
  const testBtn = DOM.el("button", "btn btn-ghost", I18n.t("settings.ai.dialog.testKeys"));
  testBtn.type = "button";
  tools.appendChild(addBtn);
  tools.appendChild(testBtn);
  keysSection.appendChild(tools);
  body.appendChild(keysSection);

  const ctx = {
    move(index, delta) {
      const target = index + delta;
      if (target < 0 || target >= draft.keys.length) return;
      const [entry] = draft.keys.splice(index, 1);
      draft.keys.splice(target, 0, entry);
      renderKeys();
    },
    remove(index) {
      draft.keys.splice(index, 1);
      renderKeys();
    }
  };

  function renderKeys() {
    keyList.innerHTML = "";
    rows = [];
    if (!draft.keys.length) {
      keyList.appendChild(DOM.el("li", "empty-hint", I18n.t("settings.ai.dialog.emptyKeys")));
      return;
    }
    draft.keys.forEach((entry, index) => {
      const item = createKeyRow(entry, index, draft.keys.length, ctx);
      rows.push(item);
      keyList.appendChild(item.row);
    });
  }

  addBtn.addEventListener("click", () => {
    draft.keys.push(GeminiKeys.createDraftKey());
    renderKeys();
    const last = rows[rows.length - 1];
    last.row.scrollIntoView({ block: "nearest" });
    last.secretInput.focus();
  });

  testBtn.addEventListener("click", async () => {
    if (testing) return;
    const targets = draft.keys.filter(entry => entry.enabled && entry.key.trim());
    if (!targets.length) {
      Toast.show(I18n.t("settings.ai.toast.nothingToTest"), true);
      return;
    }

    testing = true;
    testBtn.disabled = true;
    testBtn.textContent = I18n.t("settings.ai.dialog.testing");

    for (const entry of targets) {
      if (closed) break;
      entry.probe = null;
      entry.testing = true;
      rows.forEach(item => applyChip(item.chip, item.entry));
      try {
        entry.probe = await callbacks.onTest(entry);
      } catch (error) {
        entry.probe = {
          ok: false,
          decision: {
            rotate: false,
            reason: GeminiKeys.REASON.CLIENT_ERROR,
            message: error && error.message ? error.message : ""
          }
        };
      }
      entry.testing = false;
      if (!closed) rows.forEach(item => applyChip(item.chip, item.entry));
    }

    testing = false;
    if (closed) return;
    testBtn.disabled = false;
    testBtn.textContent = I18n.t("settings.ai.dialog.testKeys");
  });

  const foot = DOM.el("footer", "dialog-foot");
  const cancelBtn = DOM.el("button", "btn btn-ghost", I18n.t("settings.ai.dialog.cancel"));
  cancelBtn.type = "button";
  cancelBtn.addEventListener("click", () => Dialog.close());
  const saveBtn = DOM.el("button", "btn btn-accent", I18n.t("settings.ai.dialog.save"));
  saveBtn.type = "button";
  saveBtn.addEventListener("click", async () => {
    draft.model = modelSelect.value;
    const validation = SettingsModel.validateGeminiDraft(draft);
    if (!validation.ok) {
      Toast.show(I18n.t(validation.errorKey), true);
      return;
    }
    saveBtn.disabled = true;
    const response = await callbacks.onSave(draft);
    saveBtn.disabled = false;
    if (response.ok !== false) Dialog.close();
  });
  foot.appendChild(cancelBtn);
  foot.appendChild(saveBtn);
  dialogEl.appendChild(foot);

  overlay.appendChild(dialogEl);
  renderKeys();

  Dialog.open(overlay);
  Dialog.onCloseOnce(() => {
    closed = true;
  });
  Scrollbar.attachDialogScrollbar(dialogEl);
}

export default { open };
