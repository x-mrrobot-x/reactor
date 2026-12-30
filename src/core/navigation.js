import DOM from "../lib/dom.js";
import EventBus from "./event-bus.js";
import Motion from "./motion.js";
import Scrollbar from "./scrollbar.js";

const scrollPositions = new Map();
const pendingRenders = new Map();

let tabBar = null;
let tabs = [];
let pages = [];
let active = "dashboard";

function indexOf(pageId) {
  return tabs.findIndex(tab => tab.dataset.page === pageId);
}

function pageOf(pageId) {
  return pages.find(page => page.dataset.page === pageId);
}

function flushRenders(pageId) {
  [...pendingRenders].forEach(([render, page]) => {
    if (pageId && page !== pageId) return;
    pendingRenders.delete(render);
    render();
  });
}

function whenVisible(pageId, render) {
  return () => {
    if (pageId === active) {
      render();
      return;
    }
    if (!pendingRenders.size) requestIdleCallback(() => flushRenders());
    pendingRenders.set(render, pageId);
  };
}

function markActive() {
  tabs.forEach(tab => tab.classList.toggle("active", tab.dataset.page === active));
  tabBar.style.setProperty("--tab", indexOf(active));
}

function finishLeaving(page) {
  Motion.stop(page);
  page.classList.remove("leaving");
  page.style.removeProperty("--offset");
  page.hidden = page.dataset.page !== active;
}

function leave(page, offset) {
  if (offset) page.style.setProperty("--offset", DOM.rem(offset));
  Motion.pageOut(page).then(() => {
    if (page.classList.contains("leaving")) finishLeaving(page);
  });
}

function switchTo(pageId) {
  if (pageId === active) {
    Scrollbar.scrollToTop();
    return;
  }

  const direction = Math.sign(indexOf(pageId) - indexOf(active));
  const outgoing = pageOf(active);
  const incoming = pageOf(pageId);
  const previousScroll = Scrollbar.getScrollTop();

  pages.filter(page => page.classList.contains("leaving")).forEach(finishLeaving);
  scrollPositions.set(active, previousScroll);
  active = pageId;
  markActive();
  flushRenders(pageId);

  incoming.hidden = false;
  outgoing.classList.add("leaving");
  Scrollbar.setScrollTop(scrollPositions.get(pageId) || 0);
  leave(outgoing, Scrollbar.getScrollTop() - previousScroll);
  Motion.enter(DOM.qsa(".enter", incoming), { x: direction * 2.4, y: 0 });
  EventBus.emit("navigation:changed", { page: pageId });
}

function getActive() {
  return active;
}

function init() {
  tabBar = DOM.qs("#tab-bar");
  tabs = DOM.qsa(".tab", tabBar);
  pages = DOM.qsa(".page");
  pages.forEach(page => {
    page.hidden = page.dataset.page !== active;
  });
  tabs.forEach(tab => tab.addEventListener("click", () => switchTo(tab.dataset.page)));
  markActive();
}

export default { init, switchTo, getActive, whenVisible };
