import DashboardModel from "./dashboard.model.js";
import DashboardView from "./dashboard.view.js";
import AppState from "../../core/app-state.js";
import Backdrop from "../../core/backdrop.js";
import EventBus from "../../core/event-bus.js";
import Navigation from "../../core/navigation.js";

const TICK_MS = 1000;
const STEP_PAGES = { provider: "providers", rule: "rules" };

let ticker = null;
let openRule = () => {};

function renderUI() {
  const stats = DashboardModel.getStats();
  DashboardView.update.power(stats);
  DashboardView.update.uptime(stats);
  syncTicker();
  if (stats.phase !== AppState.PHASE.READY) return;

  const steps = DashboardModel.getSteps(stats);
  DashboardView.update.stats(stats);
  DashboardView.update.lastRun(stats);
  DashboardView.update.steps(steps);
  DashboardView.update.sections(stats, steps);
}

function setBusy(isBusy) {
  DashboardView.setBusy(isBusy);
  renderUI();
}

function tick() {
  DashboardView.update.uptime(DashboardModel.getStats());
}

function syncTicker() {
  const shouldRun =
    AppState.getMonitorActive() && Navigation.getActive() === "dashboard" && !document.hidden;
  if (shouldRun === !!ticker) return;
  clearInterval(ticker);
  ticker = shouldRun ? setInterval(tick, TICK_MS) : null;
}

const handlers = {
  onMasterSwitchChange: async () => {
    setBusy(true);
    await AppState.toggleMonitor();
    setBusy(false);
  },

  onStepClick: event => {
    const step = event.target.closest(".step");
    if (!step) return;
    const page = STEP_PAGES[step.dataset.step];
    if (page) Navigation.switchTo(page);
    else DashboardView.getElements().masterSwitch.click();
  },

  onLastRunClick: () => {
    const { lastRule } = DashboardModel.getStats();
    if (lastRule) openRule(lastRule, DashboardView.getElements().lastRun);
  },

  onRulesExecuted: async ({ providerId }) => {
    const arrival = await Backdrop.pulse(providerId);
    if (arrival && Navigation.getActive() === "dashboard") {
      DashboardView.update.reaction(providerId, arrival);
    }
  },

  onVisibilityChange: () => {
    syncTicker();
    if (!document.hidden) AppState.refreshRuntime();
  },

  onNavigation: ({ page }) => {
    syncTicker();
    if (page === "dashboard") AppState.refreshRuntime();
  }
};

function attachEvents() {
  const { masterSwitch, steps, lastRun } = DashboardView.getElements();
  masterSwitch.addEventListener("change", handlers.onMasterSwitchChange);
  steps.addEventListener("click", handlers.onStepClick);
  lastRun.addEventListener("click", handlers.onLastRunClick);
  document.addEventListener("visibilitychange", handlers.onVisibilityChange);
  EventBus.on("appstate:changed", renderUI);
  EventBus.on("i18n:changed", renderUI);
  EventBus.on("navigation:changed", handlers.onNavigation);
  EventBus.on("rules:executed", handlers.onRulesExecuted);
}

function init(deps) {
  openRule = deps.openRule;
  DashboardView.init();
  attachEvents();
}

export default { init };
