import DOM from "../lib/dom.js";

const FAST = 140;
const BASE = 220;
const LAYOUT = 260;
const SLOW = 380;
const STAGGER = 16;
const STAGGER_LIMIT = 9;
const GHOST_LIMIT = 2;

const EASE_OUT = "cubic-bezier(0.2, 0.8, 0.2, 1)";
const EASE_IN = "cubic-bezier(0.4, 0, 1, 1)";
const EASE_SHEET = "cubic-bezier(0.32, 0.72, 0, 1)";
const EASE_SPRING = CSS.supports("transition-timing-function", "linear(0, 1)")
  ? "linear(0, 0.015 2.1%, 0.074 5%, 0.174 8.3%, 0.303 11.9%, 0.443 15.7%, 0.58 19.7%, 0.703 23.9%, 0.805 28.2%, 0.885 32.7%, 0.942 37.3%, 0.981 42%, 1.004 46.9%, 1.016 51.8%, 1.02 56.8%, 1.019 62%, 1.016 67.2%, 1.012 72.4%, 1.009 77.8%, 1.005 83.3%, 1.003 88.8%, 1.001 94.4%, 1)"
  : EASE_OUT;

const VISIBLE = { opacity: 1, transform: "none" };
const UNFOLDED = { opacity: 1, clipPath: "inset(0 0 0 0 round 1.6rem)" };
const FOLDED = { opacity: 0.2, clipPath: "inset(0 0 100% 0 round 1.6rem)" };

const reducedQuery = window.matchMedia("(prefers-reduced-motion: reduce)");
const running = new WeakMap();

function isReduced() {
  return reducedQuery.matches;
}

function stop(node) {
  const animation = running.get(node);
  if (!animation) return;
  running.delete(node);
  animation.cancel();
}

function play(node, keyframes, { duration = BASE, easing = EASE_OUT, delay = 0, fill = "backwards" } = {}) {
  if (!node || isReduced()) return Promise.resolve();
  stop(node);
  const animation = node.animate(keyframes, { duration, easing, delay, fill });
  running.set(node, animation);
  return animation.finished
    .then(() => {
      if (fill !== "forwards" && running.get(node) === animation) running.delete(node);
    })
    .catch(() => {});
}

function shifted(x, y) {
  return { transform: `translate3d(${x}, ${y}, 0)` };
}

function isVisible(rect, viewport = window.innerHeight) {
  return rect.height > 0 && rect.bottom > -80 && rect.top < viewport + 80;
}

function staggerDelay(index) {
  return Math.min(index, STAGGER_LIMIT) * STAGGER;
}

function enter(nodes, { x = 0, y = 1.2, delay = 0 } = {}) {
  if (isReduced()) return;
  const viewport = window.innerHeight;
  nodes
    .filter(node => isVisible(node.getBoundingClientRect(), viewport))
    .forEach((node, index) => {
      play(node, [{ opacity: 0, ...shifted(`${x}rem`, `${y}rem`) }, VISIBLE], {
        duration: 260,
        delay: delay + staggerDelay(index)
      });
    });
}

function playGhost(container, node, rect, unfold) {
  const ghost = node.cloneNode(true);
  ghost.removeAttribute("id");
  ghost.hidden = false;
  ghost.classList.add("ghost");
  Object.assign(ghost.style, {
    top: DOM.rem(rect.top),
    left: DOM.rem(rect.left),
    width: DOM.rem(rect.width),
    height: DOM.rem(rect.height)
  });
  container.prepend(ghost);
  const frames = unfold ? [UNFOLDED, FOLDED] : [VISIBLE, { opacity: 0, transform: "scale(0.96)" }];
  play(ghost, frames, {
    duration: unfold ? LAYOUT : FAST,
    easing: unfold ? EASE_OUT : EASE_IN,
    fill: "forwards"
  }).then(() => ghost.remove());
}

function reflow(container, selector, mutate, { unfold = false } = {}) {
  if (isReduced() || container.closest("[hidden]")) {
    mutate();
    return;
  }

  const viewport = window.innerHeight;
  const measure = () => {
    const nodes = DOM.qsa(selector, container).filter(node => !node.closest(".ghost"));
    return new Map(nodes.map(node => [node, node.getBoundingClientRect()]));
  };

  const before = measure();
  before.forEach((rect, node) => stop(node));
  mutate();
  const after = measure();
  let entering = 0;

  after.forEach((rect, node) => {
    const previous = before.get(node);
    if (!previous) {
      if (!isVisible(rect, viewport)) return;
      if (unfold) play(node, [FOLDED, UNFOLDED], { duration: LAYOUT });
      else play(node, [{ opacity: 0, ...shifted("0", "0.8rem") }, VISIBLE], { delay: staggerDelay(entering++) });
      return;
    }
    const dx = previous.left - rect.left;
    const dy = previous.top - rect.top;
    if ((!dx && !dy) || (!isVisible(previous, viewport) && !isVisible(rect, viewport))) return;
    play(node, [shifted(DOM.rem(dx), DOM.rem(dy)), { transform: "none" }], { duration: LAYOUT });
  });

  const leaving = [...before].filter(
    ([node, rect]) => !after.has(node) && isVisible(rect, viewport)
  );
  if (leaving.length > GHOST_LIMIT) return;
  leaving.forEach(([node, rect]) => playGhost(container, node, rect, unfold));
}

function originFrames(dialog, origin) {
  if (!origin?.isConnected) return null;
  const from = origin.getBoundingClientRect();
  if (!isVisible(from)) return null;
  const to = dialog.getBoundingClientRect();
  const right = DOM.rem(Math.max(to.width - from.width, 0));
  const bottom = DOM.rem(Math.max(to.height - from.height, 0));
  return [
    {
      ...shifted(DOM.rem(from.left - to.left), DOM.rem(from.top - to.top)),
      clipPath: `inset(0 ${right} ${bottom} 0 round 1.6rem)`
    },
    { transform: "none", clipPath: "inset(0 0 0 0 round 2.4rem)" }
  ];
}

function expandFrom(shell, frames) {
  play(shell.closeBtn, [{ opacity: 0 }, { opacity: 1 }], { delay: 80 });
  enter([...shell.body.children, shell.foot], { delay: 60 });
  return play(shell.dialog, frames, { duration: SLOW });
}

function dialogIn(shell, origin) {
  play(shell.scrim, [{ opacity: 0 }, { opacity: 1 }]);
  const frames = originFrames(shell.dialog, origin);
  if (frames) return expandFrom(shell, frames);
  if (shell.kind === "sheet") {
    return play(shell.dialog, [shifted("0", "100%"), { transform: "none" }], {
      duration: SLOW,
      easing: EASE_SHEET
    });
  }
  return play(shell.dialog, [{ opacity: 0, transform: "scale(0.9)" }, VISIBLE], {
    duration: 320,
    easing: EASE_SPRING
  });
}

async function collapseInto(shell, [collapsed, resting], onCovered) {
  [shell.closeBtn, shell.body, shell.foot].forEach(node =>
    play(node, [{ opacity: 1 }, { opacity: 0 }], { duration: 110, easing: EASE_IN, fill: "forwards" })
  );
  await play(shell.dialog, [resting, collapsed], { duration: LAYOUT, fill: "forwards" });
  onCovered();
  await play(shell.overlay, [{ opacity: 1 }, { opacity: 0 }], { duration: 90, fill: "forwards" });
}

async function dialogOut(shell, origin, onCovered) {
  play(shell.scrim, [{ opacity: 1 }, { opacity: 0 }], { easing: EASE_IN, fill: "forwards" });
  const frames = originFrames(shell.dialog, origin);
  if (frames) return collapseInto(shell, frames, onCovered);
  onCovered();
  if (shell.kind === "sheet") {
    return play(shell.dialog, [{ transform: "none" }, shifted("0", "100%")], {
      easing: EASE_IN,
      fill: "forwards"
    });
  }
  return play(shell.dialog, [VISIBLE, { opacity: 0, transform: "scale(0.95)" }], {
    duration: FAST,
    easing: EASE_IN,
    fill: "forwards"
  });
}

function pageOut(page) {
  return play(page, [{ opacity: 1 }, { opacity: 0 }], { duration: 120, fill: "forwards" });
}

function swapText(node, text) {
  const previous = node.textContent;
  if (previous === text) return;
  node.textContent = text;
  if (previous) play(node, [{ opacity: 0, ...shifted("0", "0.5rem") }, VISIBLE]);
}

function pop(node) {
  play(node, [{ transform: "scale(0.6)" }, { transform: "none" }], {
    duration: 320,
    easing: EASE_SPRING
  });
}

function bump(node, delay = 0) {
  const { transform } = getComputedStyle(node);
  play(node, [{ transform }, { transform: `${transform} scale(1.22)` }, { transform }], {
    duration: 460,
    delay
  });
}

function settleSpin(node) {
  const { a, b } = new DOMMatrix(getComputedStyle(node).transform);
  const turn = (Math.atan2(b, a) / (2 * Math.PI) + 1) % 1;
  play(node, [{ transform: `rotate(${turn}turn)` }, { transform: "rotate(1turn)" }], {
    duration: 240 + (1 - turn) * 600
  });
}

function reveal(source, mutate) {
  if (isReduced() || !document.startViewTransition) {
    mutate();
    return;
  }
  const { left, top, width, height } = source.getBoundingClientRect();
  const x = left + width / 2;
  const y = top + height / 2;
  const radius = Math.hypot(Math.max(x, window.innerWidth - x), Math.max(y, window.innerHeight - y));
  const circle = size => ({ clipPath: `circle(${DOM.rem(size)} at ${DOM.rem(x)} ${DOM.rem(y)})` });
  document
    .startViewTransition(mutate)
    .ready.then(() =>
      document.documentElement.animate([circle(0), circle(radius)], {
        duration: 420,
        easing: EASE_OUT,
        pseudoElement: "::view-transition-new(root)"
      })
    )
    .catch(() => {});
}

export default {
  isReduced,
  enter,
  reflow,
  dialogIn,
  dialogOut,
  pageOut,
  swapText,
  pop,
  bump,
  settleSpin,
  reveal,
  stop
};
