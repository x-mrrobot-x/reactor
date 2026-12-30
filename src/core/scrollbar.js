import DOM from "../lib/dom.js";

const IDLE_MS = 1000;
const THUMB_MIN_HEIGHT = 30;
const PAGE_INSET = { x: 3, y: 4 };
const DIALOG_INSET = 4;

let scroller = null;
let detachDialogScrollbar = null;

function createScrollbar(target, getTrackInsets, className = "") {
  const track = DOM.el("div", `scrollbar ${className}`);
  const thumb = DOM.el("div", "scrollbar-thumb");
  track.appendChild(thumb);
  document.body.appendChild(track);

  let hideTimer = null;
  let frame = 0;

  function updateThumb() {
    frame = 0;
    const { scrollTop, scrollHeight, clientHeight } = target;
    const range = scrollHeight - clientHeight;
    if (range <= 0) {
      thumb.style.height = "0";
      return;
    }
    const trackHeight = track.clientHeight;
    const height = Math.max(trackHeight * (clientHeight / scrollHeight), THUMB_MIN_HEIGHT);
    const top = (scrollTop / range) * (trackHeight - height);
    thumb.style.height = DOM.rem(height);
    thumb.style.transform = `translate3d(0, ${DOM.rem(top)}, 0)`;
  }

  function updatePosition() {
    const { top, right, bottom } = getTrackInsets();
    track.style.inset = `${DOM.rem(top)} ${DOM.rem(right)} ${DOM.rem(bottom)} auto`;
    updateThumb();
  }

  function onScroll() {
    if (!hideTimer) track.classList.add("visible");
    clearTimeout(hideTimer);
    hideTimer = setTimeout(() => {
      hideTimer = null;
      track.classList.remove("visible");
    }, IDLE_MS);
    if (!frame) frame = requestAnimationFrame(updateThumb);
  }

  const observer = new ResizeObserver(updatePosition);
  observer.observe(target);
  target.addEventListener("scroll", onScroll, { passive: true });

  return function detach() {
    observer.disconnect();
    target.removeEventListener("scroll", onScroll);
    cancelAnimationFrame(frame);
    clearTimeout(hideTimer);
    track.remove();
  };
}

function getScrollTop() {
  return scroller.scrollTop;
}

function setScrollTop(value) {
  scroller.scrollTop = value;
}

function scrollToTop() {
  scroller.scrollTo({ top: 0, behavior: "smooth" });
}

function teardownDialogScrollbar() {
  detachDialogScrollbar?.();
  detachDialogScrollbar = null;
}

function attachDialogScrollbar(target) {
  teardownDialogScrollbar();
  const getTrackInsets = () => {
    const rect = target.getBoundingClientRect();
    return {
      top: rect.top + DIALOG_INSET,
      right: window.innerWidth - rect.right + DIALOG_INSET,
      bottom: window.innerHeight - rect.bottom + DIALOG_INSET
    };
  };
  detachDialogScrollbar = createScrollbar(target, getTrackInsets, "dialog-scrollbar");
}

function init() {
  scroller = DOM.qs(".app");
  const header = DOM.qs(".app-header");
  const tabBar = DOM.qs("#tab-bar");
  scroller.addEventListener("scroll", () => header.classList.toggle("stuck", scroller.scrollTop > 6), {
    passive: true
  });
  createScrollbar(scroller, () => ({
    top: header.offsetHeight + PAGE_INSET.y,
    right: PAGE_INSET.x,
    bottom: tabBar.offsetHeight + PAGE_INSET.y
  }));
}

export default {
  init,
  getScrollTop,
  setScrollTop,
  scrollToTop,
  attachDialogScrollbar,
  teardownDialogScrollbar
};
