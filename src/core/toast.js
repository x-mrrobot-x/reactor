import DOM from "../lib/dom.js";

let elements = null;
let toastTimer = null;

function queryElements() {
  elements = {
    toast: DOM.qs("#toast"),
    toastMsg: DOM.qs("#toast-msg"),
    toastText: DOM.qs("#toast-text")
  };
}

function init() {
  queryElements();
}

function show(message, isError) {
  elements.toastText.textContent = message;
  elements.toastMsg.className = `msg ${isError ? "err" : "ok"}`;
  elements.toast.style.display = "flex";
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => {
    elements.toast.style.display = "none";
  }, 3200);
}

export default { init, show };
