import DOM from "../lib/dom.js";
import Icons from "./icons.js";

const VISIBLE_MS = 3000;

let elements = null;
let hideTimer = null;

function queryElements() {
  elements = {
    toast: DOM.qs("#toast"),
    icon: DOM.qs("#toast-icon"),
    text: DOM.qs("#toast-text")
  };
}

function hide() {
  elements.toast.classList.remove("visible");
}

function show(message, isError) {
  elements.text.textContent = message;
  elements.toast.classList.toggle("error", !!isError);
  Icons.set(elements.icon, isError ? "alert" : "check");
  elements.toast.classList.add("visible");
  clearTimeout(hideTimer);
  hideTimer = setTimeout(hide, VISIBLE_MS);
}

function init() {
  queryElements();
  elements.toast.addEventListener("click", hide);
}

export default { init, show };
