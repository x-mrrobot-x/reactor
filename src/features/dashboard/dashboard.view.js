import DOM from "../../lib/dom.js";
import Utils from "../../lib/utils.js";
import I18n from "../../core/i18n.js";

let elements = null;

function queryElements() {
  elements = {
    masterSwitch: DOM.qs("#master-switch"),
    masterLed: DOM.qs("#master-led"),
    masterState: DOM.qs("#master-state"),
    statRulesActive: DOM.qs("#stat-rules-active"),
    statProvidersActive: DOM.qs("#stat-providers-active"),
    statRulesExecuted: DOM.qs("#stat-rules-executed"),
    statMonitorUptime: DOM.qs("#stat-monitor-uptime"),
    flowTrack: DOM.qs("#flow-track")
  };
}

function getElements() {
  return elements;
}

const update = {
  masterPower(monitorActive) {
    elements.masterSwitch.checked = monitorActive;
    elements.masterLed.className = `led ${monitorActive ? "on" : "off"}`;
    elements.masterState.textContent = monitorActive
      ? I18n.t("monitor.active")
      : I18n.t("monitor.inactive");
  },

  cards(stats) {
    elements.statRulesActive.textContent = `${stats.activeRules}/${stats.totalRules}`;
    elements.statProvidersActive.textContent = `${stats.activeProviders}/${stats.totalProviders}`;
    elements.statRulesExecuted.textContent = String(stats.rulesExecuted);
    elements.statMonitorUptime.textContent = stats.monitorActive
      ? Utils.formatUptime(stats.monitorStartedAt)
      : "--";
    elements.flowTrack.classList.toggle("live", stats.monitorActive);
  },

  uptime(monitorActive, monitorStartedAt) {
    elements.statMonitorUptime.textContent = monitorActive
      ? Utils.formatUptime(monitorStartedAt)
      : "--";
  }
};

function init() {
  queryElements();
}

export default { init, getElements, update };
