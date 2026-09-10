import AppState from "../../core/app-state.js";
import Registry from "../../core/registry.js";

function getStats() {
  const rules = AppState.getAllRules();
  const providers = AppState.getConfig().providers || {};
  const providerIds = Object.keys(Registry.PROVIDER_REGISTRY);
  const activeRules = rules.filter(r => r.enabled).length;
  const activeProviders = providerIds.filter(
    id => providers[id] && providers[id].enabled
  ).length;

  return {
    activeRules,
    totalRules: rules.length,
    activeProviders,
    totalProviders: providerIds.length,
    rulesExecuted:
      (AppState.getConfig().stats && AppState.getConfig().stats.rulesExecutedCount) || 0,
    monitorActive: AppState.getMonitorActive(),
    monitorStartedAt: AppState.getMonitorStartedAt()
  };
}

export default { getStats };
