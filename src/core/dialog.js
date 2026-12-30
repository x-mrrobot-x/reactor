import DOM from "../lib/dom.js";
import EventBus from "./event-bus.js";
import Icons from "./icons.js";
import I18n from "./i18n.js";
import Motion from "./motion.js";
import Scrollbar from "./scrollbar.js";

let root = null;
let current = null;

function init() {
  root = DOM.qs("#dialog-root");
}

function announce() {
  EventBus.emit("dialog:changed", { isOpen: !!current });
}

function onKeydown(event) {
  if (event.key === "Escape") close();
}

function createShell({ kind = "sheet", title, subtitle = "", icon = "" }) {
  const overlay = DOM.el("div", `dialog-overlay ${kind}`);
  const scrim = DOM.el("div", "dialog-scrim");
  const dialog = DOM.el("div", "dialog");
  const head = DOM.el("header", "dialog-head");
  const headIcon = DOM.el("span", "tile");
  const headText = DOM.el("div", "dialog-head-text");
  const titleEl = DOM.el("strong", null, title);
  const subtitleEl = DOM.el("span", null, subtitle);
  const body = DOM.el("div", "dialog-body");
  const foot = DOM.el("footer", "dialog-foot");

  headText.append(titleEl, subtitleEl);
  if (icon) {
    Icons.set(headIcon, icon);
    head.appendChild(headIcon);
  }
  head.appendChild(headText);

  const closeBtn = Icons.button("icon-btn", "close", I18n.t("ruleDialog.close"));
  closeBtn.addEventListener("click", close);
  if (kind !== "confirm") head.appendChild(closeBtn);

  dialog.append(head, body, foot);
  overlay.append(scrim, dialog);
  scrim.addEventListener("click", close);
  return { kind, overlay, scrim, dialog, headIcon, subtitleEl, closeBtn, body, foot };
}

function createButton(variant, label, onClick) {
  const btn = DOM.el("button", `btn btn-${variant}`, label);
  btn.type = "button";
  btn.addEventListener("click", onClick);
  return btn;
}

function open(shell, { origin = null, onClose = null } = {}) {
  close();
  current = { shell, origin, onClose };
  root.appendChild(shell.overlay);
  document.addEventListener("keydown", onKeydown);
  origin?.classList.add("expanded");
  Motion.dialogIn(shell, origin).then(() => {
    if (current && current.shell === shell) Scrollbar.attachDialogScrollbar(shell.body);
    announce();
  });
}

function close() {
  if (!current) return;
  const { shell, origin, onClose } = current;
  current = null;
  document.removeEventListener("keydown", onKeydown);
  Scrollbar.teardownDialogScrollbar();
  shell.overlay.classList.add("leaving");
  if (onClose) onClose();
  Motion.dialogOut(shell, origin, () => origin?.classList.remove("expanded")).then(() => {
    shell.overlay.remove();
    announce();
  });
}

function showConfirm({
  icon = "alert",
  title,
  text,
  cancelLabel = I18n.t("ruleDialog.cancel"),
  confirmLabel,
  confirmVariant = "accent",
  onConfirm
}) {
  const shell = createShell({ kind: "confirm", title, subtitle: text, icon });
  shell.headIcon.classList.add(confirmVariant);
  shell.foot.append(
    createButton("quiet", cancelLabel, close),
    createButton(confirmVariant, confirmLabel, () => {
      close();
      onConfirm();
    })
  );
  open(shell);
}

export default { init, createShell, createButton, open, close, showConfirm };
