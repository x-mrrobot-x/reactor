import AppState from "../../core/app-state.js";
import Registry from "../../core/registry.js";

function getStats() {
  const rules = AppState.getAllRules();
  const stats = AppState.getStats();

  return {
    phase: AppState.getPhase(),
    accessibilityOn: AppState.getAccessibilityOn(),
    activeRules: rules.filter(rule => rule.enabled).length,
    totalRules: rules.length,
    activeProviders: AppState.getActiveProviders(),
    totalProviders: Registry.PROVIDER_IDS.length,
    rulesExecuted: stats.rulesExecutedCount || 0,
    lastRule: rules.find(rule => rule.id === stats.lastExecutedRuleId) || null,
    lastExecutedAt: stats.lastExecutedAt || 0,
    monitorActive: AppState.getMonitorActive(),
    monitorStartedAt: AppState.getMonitorStartedAt()
  };
}

function getSteps(stats) {
  return {
    provider: stats.activeProviders.length > 0,
    rule: stats.totalRules > 0,
    monitor: stats.monitorActive
  };
}

export default { getStats, getSteps };
