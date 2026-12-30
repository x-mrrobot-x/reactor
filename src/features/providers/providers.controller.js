import ProvidersModel from "./providers.model.js";
import ProvidersView from "./providers.view.js";
import AppState from "../../core/app-state.js";
import EventBus from "../../core/event-bus.js";
import I18n from "../../core/i18n.js";
import Navigation from "../../core/navigation.js";
import Toast from "../../core/toast.js";

async function setProviderEnabled(id, enabled) {
  const { mutateFn, message } = ProvidersModel.buildSetEnabledMutation(id, enabled);
  const response = await AppState.mutateConfig(mutateFn, message);
  const needsPermission =
    id === "clipboard" && enabled && !AppState.getClipboardOverlayPermission();
  if (response.ok !== false && needsPermission) {
    Toast.show(I18n.t("providers.toast.clipboardPermission"), true);
  }
}

const renderUI = Navigation.whenVisible("providers", ProvidersView.render);

const handlers = {
  onListChange: event => {
    const row = event.target.closest("[data-provider-id]");
    if (row) setProviderEnabled(row.dataset.providerId, event.target.checked);
  }
};

function attachEvents() {
  ProvidersView.getElements().providerList.addEventListener("change", handlers.onListChange);
  EventBus.on("appstate:changed", renderUI);
  EventBus.on("i18n:changed", renderUI);
}

function init() {
  ProvidersView.init();
  attachEvents();
}

export default { init, setProviderEnabled };
