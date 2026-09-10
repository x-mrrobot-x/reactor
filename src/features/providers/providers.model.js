import AppState from "../../core/app-state.js";
import Registry from "../../core/registry.js";
import I18n from "../../core/i18n.js";

function listProviderIds() {
  return Object.keys(Registry.PROVIDER_REGISTRY);
}

function isEnabled(id) {
  const providers = AppState.getConfig().providers || {};
  return !!(providers[id] && providers[id].enabled);
}

function isLive(id) {
  return isEnabled(id) && AppState.getMonitorActive();
}

function activeCount() {
  const providers = AppState.getConfig().providers || {};
  return listProviderIds().filter(id => providers[id] && providers[id].enabled)
    .length;
}

function buildSetEnabledMutation(id, enabled) {
  const providerName = I18n.t(`providers.${id}.name`);
  return {
    message: enabled
      ? I18n.t("providers.toast.enabled", { name: providerName })
      : I18n.t("providers.toast.disabled", { name: providerName }),
    mutateFn: () => {
      AppState.getConfig().providers[id].enabled = enabled;
    }
  };
}

export default { listProviderIds, isEnabled, isLive, activeCount, buildSetEnabledMutation };
