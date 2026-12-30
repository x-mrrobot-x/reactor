import Circuit from "../lib/circuit.js";
import DOM from "../lib/dom.js";
import AppState from "./app-state.js";
import EventBus from "./event-bus.js";
import Motion from "./motion.js";
import Registry from "./registry.js";

const SIDES = ["top", "right", "bottom", "left"];
const RING_RADIUS = 102;
const LIFT = 280;
const SPARKS = 8;
const BURST = 4;
const BURST_GAP_MS = 80;
const REST_MS = { min: 150, range: 900 };
const FADE_MS = 700;
const IDLE_MS = 500;

const patrol = [];
const idleSparks = [];

let elements = null;
let area = null;
let traces = [];
let cycles = [];
let cycleRequest = 0;
let activeSides = [];
let isLive = false;
let isCovered = false;
let markReady = null;

const ready = new Promise(resolve => {
  markReady = resolve;
});

function sideOf(providerId) {
  return SIDES[Registry.PROVIDER_IDS.indexOf(providerId)];
}

function queryElements() {
  const root = DOM.qs("#backdrop");
  elements = {
    root,
    circuit: DOM.qs("#circuit"),
    traces: DOM.qs(".traces", root),
    app: DOM.qs(".app"),
    core: DOM.qs("#core")
  };
}

function measureCoreY() {
  const { app, core } = elements;
  if (!core.offsetHeight) return area?.core.y ?? 0;
  let y = core.offsetHeight / 2;
  for (let node = core; node && node !== app; node = node.offsetParent) y += node.offsetTop;
  return y;
}

function measure() {
  const { clientWidth: width, clientHeight: viewport } = document.documentElement;
  area = {
    width,
    viewport,
    height: viewport + LIFT,
    core: { x: width / 2, y: measureCoreY(), radius: RING_RADIUS }
  };
  elements.root.style.height = DOM.rem(viewport);
  elements.root.style.setProperty("--core-y", DOM.rem(area.core.y));
}

function sideTemplate(side) {
  const { wires, pads, vias } = Circuit.describe(traces.filter(trace => trace.side === side));
  return `
    <g data-side="${side}">
      <path class="wire" d="${wires}"/><path class="pad" d="${pads}"/><path class="via" d="${vias}"/>
    </g>`;
}

function drawTraces() {
  elements.traces.innerHTML = [...SIDES, ""].map(sideTemplate).join("");
  paintSides();
}

function paintSides() {
  DOM.qsa("g", elements.traces).forEach(({ dataset, classList }) =>
    classList.toggle("off", !!dataset.side && !activeSides.includes(dataset.side))
  );
}

function createSpark() {
  const links = Array.from({ length: Circuit.LINKS }, (unused, index) =>
    DOM.el("span", index ? "spark-link" : "spark-head")
  );
  elements.circuit.append(...links);
  return links;
}

function run(spark, route, options) {
  return spark.map((link, index) =>
    link.animate(Circuit.linkFrames(route, index), { duration: route.duration, ...options })
  );
}

function shuffle(items) {
  return items
    .map(item => ({ item, order: Math.random() }))
    .sort((a, b) => a.order - b.order)
    .map(({ item }) => item);
}

function canMove() {
  return isLive && !isCovered && !document.hidden;
}

function clearCycles() {
  cancelIdleCallback(cycleRequest);
  cycles.forEach(cycle => cycle.cancel());
  cycles = [];
}

function startCycles() {
  if (Motion.isReduced()) return;
  const lanes = shuffle(traces.filter(({ side }) => activeSides.includes(side)));
  const rest = () => REST_MS.min + Math.random() * REST_MS.range;
  cycles = lanes.slice(0, SPARKS).flatMap((first, index) => {
    const stops = lanes.filter((lane, position) => position % SPARKS === index);
    patrol[index] ??= createSpark();
    return run(patrol[index], Circuit.planRoute(stops, { rest }), { iterations: Infinity });
  });
  syncCycles();
}

function syncCycles() {
  cycles.forEach(cycle => (canMove() ? cycle.play() : cycle.pause()));
}

function restartCycles() {
  clearCycles();
  if (isLive) cycleRequest = requestIdleCallback(startCycles, { timeout: IDLE_MS });
}

function build() {
  measure();
  traces = Circuit.buildTraces(area);
  drawTraces();
  restartCycles();
  elements.root.classList.add("ready");
  setTimeout(markReady, FADE_MS);
}

function sync() {
  const isReady = AppState.getPhase() === AppState.PHASE.READY;
  const sides = AppState.getActiveProviders().map(sideOf);
  const willLive = isReady && AppState.getMonitorActive();
  if (!isReady || (willLive === isLive && sides.join() === activeSides.join())) return;
  isLive = willLive;
  activeSides = sides;
  elements.root.classList.toggle("live", isLive);
  paintSides();
  if (area) restartCycles();
}

function launch(trace, wait) {
  const spark = idleSparks.pop() || createSpark();
  const route = Circuit.planRoute([trace], { speed: Circuit.BURST_SPEED, wait });
  const [head] = run(spark, route);
  head.finished.then(() => idleSparks.push(spark)).catch(() => {});
  return wait + trace.total / Circuit.BURST_SPEED;
}

async function pulse(providerId) {
  await ready;
  const side = sideOf(providerId);
  const lanes = traces.filter(trace => trace.side === side && trace.points[0][1] < area.viewport);
  if (!lanes.length || !canMove() || Motion.isReduced()) return 0;
  const arrivals = shuffle(lanes)
    .slice(0, BURST)
    .map((lane, index) => launch(lane, index * BURST_GAP_MS));
  return Math.min(...arrivals);
}

function onResize() {
  const { clientWidth, clientHeight } = document.documentElement;
  if (area && (clientWidth !== area.width || clientHeight > area.viewport)) build();
}

function attachEvents() {
  EventBus.on("appstate:changed", sync);
  EventBus.on("navigation:changed", ({ page }) => {
    elements.root.classList.toggle("lifted", page !== "dashboard");
  });
  EventBus.on("dialog:changed", ({ isOpen }) => {
    isCovered = isOpen;
    syncCycles();
  });
  document.addEventListener("visibilitychange", syncCycles);
  window.addEventListener("resize", onResize);
}

function init() {
  queryElements();
  attachEvents();
  requestIdleCallback(build, { timeout: IDLE_MS });
}

export default { init, pulse };
