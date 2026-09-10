import DOM from "../lib/dom.js";

const SCROLL_IDLE_MS = 1000;
const SCROLL_THUMB_MIN_HEIGHT = 30;
const DIALOG_SCROLLBAR_INSET = 6;

function createScrollbar({ extraClass, getTrackRect } = {}) {
  const track = DOM.el(
    "div",
    ["custom-scrollbar", extraClass].filter(Boolean).join(" ")
  );
  const thumb = DOM.el("div", "custom-scrollbar-thumb");
  track.appendChild(thumb);
  document.body.appendChild(track);

  let hideTimer = null;
  let ticking = false;
  let container = null;
  let resizeObserver = null;

  function updateThumb() {
    if (!container) return;
    const { scrollTop, scrollHeight, clientHeight } = container;
    if (scrollHeight <= clientHeight) {
      thumb.style.display = "none";
      return;
    }
    const trackHeight = track.clientHeight;
    const thumbHeight = Math.max(
      trackHeight * (clientHeight / scrollHeight),
      SCROLL_THUMB_MIN_HEIGHT
    );
    const maxScrollTop = scrollHeight - clientHeight;
    const thumbTop =
      maxScrollTop > 0
        ? (scrollTop / maxScrollTop) * (trackHeight - thumbHeight)
        : 0;
    thumb.style.display = "block";
    thumb.style.height = `${thumbHeight / 10}rem`;
    thumb.style.transform = `translate3d(0, ${thumbTop / 10}rem, 0)`;
  }

  function updatePosition() {
    if (getTrackRect) {
      const r = getTrackRect();
      track.style.top = `${r.top / 10}rem`;
      track.style.right = `${r.right / 10}rem`;
      track.style.bottom = `${r.bottom / 10}rem`;
    }
    updateThumb();
  }

  function scheduleThumbUpdate() {
    if (ticking) return;
    ticking = true;
    requestAnimationFrame(() => {
      updateThumb();
      ticking = false;
    });
  }

  function onScroll() {
    track.classList.add("is-visible");
    scheduleThumbUpdate();
    clearTimeout(hideTimer);
    hideTimer = setTimeout(
      () => track.classList.remove("is-visible"),
      SCROLL_IDLE_MS
    );
  }

  function attach(target) {
    container = target;
    updatePosition();
    container.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", updatePosition);
    window.addEventListener("orientationchange", updatePosition);
    if ("ResizeObserver" in window) {
      resizeObserver = new ResizeObserver(updatePosition);
      resizeObserver.observe(container);
    }
  }

  function detach() {
    if (!container) return;
    container.removeEventListener("scroll", onScroll);
    window.removeEventListener("resize", updatePosition);
    window.removeEventListener("orientationchange", updatePosition);
    resizeObserver?.disconnect();
    clearTimeout(hideTimer);
    track.remove();
    container = null;
  }

  return { attach, detach, updatePosition, updateThumb };
}

function setCssVar(name, px) {
  document.documentElement.style.setProperty(name, `${px / 10}rem`);
}

let headerEl = null;
let scrollContainerEl = null;

function updateHeaderHeightVar() {
  if (!headerEl) return;
  setCssVar("--header-height", headerEl.getBoundingClientRect().height);
}

let pageScrollbar = null;
let headerResizeObserver = null;

function updateScrollMetrics() {
  updateHeaderHeightVar();
  pageScrollbar?.updateThumb();
}

function resetContentScroll() {
  scrollContainerEl?.scrollTo({ top: 0, left: 0, behavior: "auto" });
  updateScrollMetrics();
}

function init() {
  headerEl = DOM.qs("header");
  scrollContainerEl = DOM.qs(".app");

  if (pageScrollbar) return;
  pageScrollbar = createScrollbar();
  updateHeaderHeightVar();

  if (headerEl && "ResizeObserver" in window) {
    headerResizeObserver = new ResizeObserver(updateScrollMetrics);
    headerResizeObserver.observe(headerEl);
  }

  window.addEventListener("resize", updateScrollMetrics);
  window.addEventListener("orientationchange", updateScrollMetrics);
  pageScrollbar.attach(scrollContainerEl);
}

let dialogScrollbar = null;

function teardownDialogScrollbar() {
  dialogScrollbar?.detach();
  dialogScrollbar = null;
}

function attachDialogScrollbar(container) {
  teardownDialogScrollbar();
  dialogScrollbar = createScrollbar({
    extraClass: "dialog-scrollbar",
    getTrackRect: () => {
      const r = container.getBoundingClientRect();
      return {
        top: r.top + DIALOG_SCROLLBAR_INSET,
        right: window.innerWidth - r.right + DIALOG_SCROLLBAR_INSET,
        bottom: window.innerHeight - r.bottom + DIALOG_SCROLLBAR_INSET
      };
    }
  });
  container.addEventListener(
    "animationend",
    () => dialogScrollbar?.updatePosition(),
    { once: true }
  );
  dialogScrollbar.attach(container);
}

export default {
  init,
  resetContentScroll,
  attachDialogScrollbar,
  teardownDialogScrollbar
};
