import ProvidersModel from "./providers.model.js";
import ProvidersView from "./providers.view.js";
import AppState from "../../core/app-state.js";
import EventBus from "../../core/event-bus.js";
import Toast from "../../core/toast.js";
import I18n from "../../core/i18n.js";

let isInitialized = false;

function renderUI() {
  ProvidersView.renderList();
  ProvidersView.updateStats();
}

function setProviderEnabled(id, enabled) {
  AppState.setProviderBusy(id);
  renderUI();
  const { mutateFn, message } = ProvidersModel.buildSetEnabledMutation(id, enabled);
  return AppState.mutateConfig(mutateFn, message).finally(() => {
    AppState.clearProviderBusy(id);
    renderUI();
  });
}

const handlers = {
  onListChange: event => {
    const input = event.target.closest('input[type="checkbox"]');
    const row = event.target.closest("[data-provider-id]");
    if (!input || !row) return;

    const id = row.dataset.providerId;

    if (
      id === "clipboard" &&
      input.checked &&
      !AppState.getClipboardOverlayPermission()
    ) {
      Toast.show(I18n.t("providers.toast.clipboardPermission"), true);
    }

    setProviderEnabled(id, input.checked);
  },
  onStateChange: ({ full }) => {
    if (full) renderUI();
  }
};

function attachEvents() {
  const { providerList } = ProvidersView.getElements();
  providerList.addEventListener("change", handlers.onListChange);
  EventBus.on("appstate:changed", handlers.onStateChange);
  EventBus.on("i18n:changed", renderUI);
}

function init() {
  if (isInitialized) return;
  ProvidersView.init();
  renderUI();
  attachEvents();
  isInitialized = true;
}

export default { init, renderUI, setProviderEnabled };
