import DOM from "../lib/dom.js";
import EventBus from "./event-bus.js";
import Scrollbar from "./scrollbar.js";

let tabButtons = [];
let pages = [];
let active = "dashboard";

function switchTo(pageId) {
  active = pageId;
  tabButtons.forEach(btn => {
    btn.classList.toggle("active", btn.dataset.page === pageId);
  });
  pages.forEach(page => {
    page.hidden = page.dataset.page !== pageId;
  });
  Scrollbar.resetContentScroll();
  EventBus.emit("navigation:changed", { page: pageId });
}

function getActive() {
  return active;
}

function bindTabs() {
  tabButtons.forEach(btn => {
    btn.addEventListener("click", () => switchTo(btn.dataset.page));
  });
}

function init() {
  tabButtons = DOM.qsa(".tab");
  pages = DOM.qsa(".page");
  bindTabs();
  switchTo(active);
}

export default { init, switchTo, getActive };
