import DOM from "../lib/dom.js";
import Icons from "./icons.js";
import Scrollbar from "./scrollbar.js";
import I18n from "./i18n.js";

let root = null;
let keyHandler = null;
let closeCallbacks = [];

function init() {
  root = DOM.qs("#dialog-root");
}

function getRoot() {
  return root;
}

function onCloseOnce(fn) {
  closeCallbacks.push(fn);
}

function close() {
  Scrollbar.teardownDialogScrollbar();
  root.innerHTML = "";
  const callbacks = closeCallbacks;
  closeCallbacks = [];
  callbacks.forEach(fn => fn());
  if (keyHandler) {
    document.removeEventListener("keydown", keyHandler);
    keyHandler = null;
  }
}

function open(node) {
  close();
  root.appendChild(node);
  keyHandler = event => {
    if (event.key === "Escape") close();
  };
  document.addEventListener("keydown", keyHandler);
}

function showConfirm({
  icon,
  title,
  text,
  cancelLabel = I18n.t("ruleDialog.cancel"),
  confirmLabel,
  confirmVariant = "accent",
  onConfirm
}) {
  const overlay = DOM.el("div", "dialog-overlay");
  const dialogEl = DOM.el("div", "dialog confirm-dialog");

  const iconWrap = DOM.el("div", "confirm-icon");
  iconWrap.innerHTML = Icons.getSvg(icon || "alert");
  dialogEl.appendChild(iconWrap);

  dialogEl.appendChild(DOM.el("h3", "confirm-title", title));
  dialogEl.appendChild(DOM.el("p", "confirm-text", text));

  const foot = DOM.el("footer", "dialog-foot");
  const cancelBtn = DOM.el("button", "btn btn-ghost", cancelLabel);
  cancelBtn.type = "button";
  cancelBtn.addEventListener("click", close);
  const confirmBtn = DOM.el("button", `btn btn-${confirmVariant}`, confirmLabel);
  confirmBtn.type = "button";
  confirmBtn.addEventListener("click", () => {
    close();
    onConfirm();
  });
  foot.appendChild(cancelBtn);
  foot.appendChild(confirmBtn);
  dialogEl.appendChild(foot);

  overlay.appendChild(dialogEl);
  overlay.addEventListener("click", event => {
    if (event.target === overlay) close();
  });

  open(overlay);
}

export default { init, getRoot, open, close, onCloseOnce, showConfirm };
