import DashboardModel from "./dashboard.model.js";
import DashboardView from "./dashboard.view.js";
import AppState from "../../core/app-state.js";
import EventBus from "../../core/event-bus.js";
import Navigation from "../../core/navigation.js";

let isInitialized = false;
let uptimeTimer = null;

function renderUI() {
  const stats = DashboardModel.getStats();
  DashboardView.update.masterPower(stats.monitorActive);
  DashboardView.update.cards(stats);
}

const handlers = {
  onMasterSwitchChange: () => AppState.performAction("toggle_monitor", {}),
  onStateChange: () => renderUI()
};

function attachEvents() {
  const { masterSwitch } = DashboardView.getElements();
  masterSwitch.addEventListener("change", handlers.onMasterSwitchChange);
  EventBus.on("appstate:changed", handlers.onStateChange);
  EventBus.on("i18n:changed", handlers.onStateChange);
}

function startUptimeTicker() {
  clearInterval(uptimeTimer);
  uptimeTimer = setInterval(() => {
    if (Navigation.getActive() !== "dashboard") return;
    DashboardView.update.uptime(
      AppState.getMonitorActive(),
      AppState.getMonitorStartedAt()
    );
  }, 1000);
}

function init() {
  if (isInitialized) return;
  DashboardView.init();
  renderUI();
  attachEvents();
  startUptimeTicker();
  isInitialized = true;
}

export default { init, renderUI };
