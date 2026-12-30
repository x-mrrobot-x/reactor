import DOM from "../../lib/dom.js";
import Utils from "../../lib/utils.js";
import AppState from "../../core/app-state.js";
import I18n from "../../core/i18n.js";
import Icons from "../../core/icons.js";
import Motion from "../../core/motion.js";
import Registry from "../../core/registry.js";

const SVG_NS = "http://www.w3.org/2000/svg";
const RING_CENTER = 80;
const RING_RADIUS = 68;
const RING_GAP_DEG = 16;
const SECTIONS = ".enter:not([hidden])";

let elements = null;
let isBusy = false;

function queryElements() {
  elements = {
    page: DOM.qs("#page-dashboard"),
    masterSwitch: DOM.qs("#master-switch"),
    masterLed: DOM.qs("#master-led"),
    masterState: DOM.qs("#master-state"),
    core: DOM.qs("#core"),
    coreState: DOM.qs("#core-state"),
    uptime: DOM.qs("#stat-monitor-uptime"),
    rulesActive: DOM.qs("#stat-rules-active"),
    providersActive: DOM.qs("#stat-providers-active"),
    rulesExecuted: DOM.qs("#stat-rules-executed"),
    lastRun: DOM.qs("#last-run"),
    lastRunName: DOM.qs("#last-run-name"),
    lastRunTime: DOM.qs("#last-run-time"),
    flowTrack: DOM.qs("#flow-track"),
    steps: DOM.qs("#steps"),
    stepRows: DOM.qsa(".step")
  };
}

function getElements() {
  return elements;
}

function ringPoint(degrees) {
  const radians = ((degrees - 90) * Math.PI) / 180;
  const x = RING_CENTER + RING_RADIUS * Math.cos(radians);
  const y = RING_CENTER + RING_RADIUS * Math.sin(radians);
  return `${x.toFixed(2)} ${y.toFixed(2)}`;
}

function arcPath(center, span) {
  const reach = (span - RING_GAP_DEG) / 2;
  return `M${ringPoint(center - reach)}A${RING_RADIUS} ${RING_RADIUS} 0 0 1 ${ringPoint(center + reach)}`;
}

const templates = {
  ring() {
    const svg = document.createElementNS(SVG_NS, "svg");
    svg.setAttribute("class", "core-ring");
    svg.setAttribute("viewBox", "0 0 160 160");
    const span = 360 / Registry.PROVIDER_IDS.length;
    Registry.PROVIDER_IDS.forEach((id, index) => {
      ["core-track", "core-arc"].forEach(className => {
        const path = document.createElementNS(SVG_NS, "path");
        path.setAttribute("class", className);
        path.setAttribute("d", arcPath(index * span, span));
        path.setAttribute("pathLength", "1");
        path.dataset.providerId = id;
        path.style.setProperty("--order", index);
        svg.appendChild(path);
      });
    });
    return svg;
  },

  node(id, index) {
    const node = DOM.el("span", "core-node");
    node.dataset.providerId = id;
    node.style.setProperty("--angle", `${(index * 360) / Registry.PROVIDER_IDS.length}deg`);
    node.style.setProperty("--order", index);
    node.appendChild(Icons.create(Registry.PROVIDER_REGISTRY[id].icon));
    return node;
  }
};

function stateKey({ phase, monitorActive, accessibilityOn }) {
  if (phase === AppState.PHASE.LOADING) return "system.loading";
  if (phase === AppState.PHASE.FAILED) return "system.loadFailed";
  if (!accessibilityOn) return "monitor.noAccessibility";
  return monitorActive ? "monitor.active" : "monitor.inactive";
}

function setBusy(value) {
  isBusy = value;
}

function spin(isSpinning) {
  if (elements.core.classList.contains("busy") === isSpinning) return;
  if (!isSpinning) Motion.settleSpin(elements.ring);
  elements.core.classList.toggle("busy", isSpinning);
}

function coreKey(isWaiting, monitorActive) {
  if (isWaiting) return "dashboard.core.busy";
  return monitorActive ? "dashboard.core.on" : "dashboard.core.off";
}

const update = {
  power(stats) {
    const { monitorActive, activeProviders } = stats;
    const isWaiting = isBusy || stats.phase === AppState.PHASE.LOADING;
    spin(isWaiting);
    elements.masterSwitch.disabled = isWaiting;
    elements.masterSwitch.checked = monitorActive;
    elements.masterLed.classList.toggle("on", monitorActive);
    elements.masterLed.classList.toggle("warn", !stats.accessibilityOn);
    DOM.setText(elements.masterState, I18n.t(stateKey(stats)));
    elements.core.classList.toggle("live", monitorActive);
    DOM.setText(elements.coreState, I18n.t(coreKey(isWaiting, monitorActive)));
    elements.flowTrack.classList.toggle("live", monitorActive);
    DOM.qsa("[data-provider-id]", elements.core).forEach(part => {
      part.classList.toggle("on", activeProviders.includes(part.dataset.providerId));
    });
  },

  stats(stats) {
    Motion.swapText(elements.rulesActive, `${stats.activeRules}/${stats.totalRules}`);
    Motion.swapText(
      elements.providersActive,
      `${stats.activeProviders.length}/${stats.totalProviders}`
    );
    Motion.swapText(
      elements.rulesExecuted,
      Utils.groupDigits(stats.rulesExecuted, I18n.t("format.thousands"))
    );
  },

  reaction(providerId, delay) {
    Motion.bump(DOM.qs(`.core-node[data-provider-id="${providerId}"]`, elements.core), delay);
  },

  uptime({ monitorActive, monitorStartedAt }) {
    DOM.setText(elements.uptime, monitorActive ? Utils.formatUptime(monitorStartedAt) : "");
  },

  lastRun({ lastRule, lastExecutedAt }) {
    if (!lastRule) return;
    const { unit, n } = Utils.elapsedSince(lastExecutedAt);
    DOM.setText(elements.lastRunName, lastRule.name);
    DOM.setText(elements.lastRunTime, I18n.t(`time.${unit}`, { n }));
  },

  steps(steps) {
    elements.stepRows.forEach(row => {
      const done = steps[row.dataset.step];
      if (done && !row.classList.contains("done")) Motion.pop(row.firstElementChild);
      row.classList.toggle("done", done);
    });
  },

  sections({ lastRule }, steps) {
    const hidesLastRun = !lastRule;
    const hidesSteps = Object.values(steps).every(Boolean);
    if (elements.lastRun.hidden === hidesLastRun && elements.steps.hidden === hidesSteps) return;
    Motion.reflow(
      elements.page,
      SECTIONS,
      () => {
        elements.lastRun.hidden = hidesLastRun;
        elements.steps.hidden = hidesSteps;
      },
      { unfold: true }
    );
  }
};

function init() {
  queryElements();
  elements.ring = templates.ring();
  const frame = DOM.el("span", "core-frame");
  frame.appendChild(elements.ring);
  elements.core.prepend(frame, ...Registry.PROVIDER_IDS.map(templates.node));
}

export default { init, getElements, setBusy, update };
