import AppState from "../../core/app-state.js";
import I18n from "../../core/i18n.js";
import Registry from "../../core/registry.js";

function isEnabled(id) {
  return !!AppState.getConfig().providers[id]?.enabled;
}

function isLive(id) {
  return isEnabled(id) && AppState.getMonitorActive();
}

function activeCount() {
  return Registry.PROVIDER_IDS.filter(isEnabled).length;
}

function buildSetEnabledMutation(id, enabled) {
  const name = I18n.t(`providers.${id}.name`);
  return {
    message: I18n.t(enabled ? "providers.toast.enabled" : "providers.toast.disabled", { name }),
    mutateFn: () => {
      AppState.getConfig().providers[id].enabled = enabled;
    }
  };
}

export default { isEnabled, isLive, activeCount, buildSetEnabledMutation };
