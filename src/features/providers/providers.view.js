import DOM from "../../lib/dom.js";
import Icons from "../../core/icons.js";
import Registry from "../../core/registry.js";
import AppState from "../../core/app-state.js";
import I18n from "../../core/i18n.js";
import ProvidersModel from "./providers.model.js";

let elements = null;

function queryElements() {
  elements = {
    providersCountLabel: DOM.qs("#providers-count-label"),
    providerList: DOM.qs("#provider-list")
  };
}

function getElements() {
  return elements;
}

const templates = {
  row(id) {
    const meta = Registry.PROVIDER_REGISTRY[id];
    const enabled = ProvidersModel.isEnabled(id);
    const live = ProvidersModel.isLive(id);

    const row = DOM.el("li", `card provider-row${enabled ? "" : " off"}`);
    row.dataset.providerId = id;

    const iconWrap = DOM.el("span", "provider-icon");
    iconWrap.innerHTML = Icons.getSvg(meta.icon);
    row.appendChild(iconWrap);

    const info = DOM.el("div", "provider-info");
    const nameRow = DOM.el("div", "provider-name-row");
    nameRow.appendChild(DOM.el("span", "provider-name", I18n.t(`providers.${id}.name`)));
    if (live) nameRow.appendChild(DOM.el("span", "chip ok", I18n.t("providers.live")));
    info.appendChild(nameRow);
    info.appendChild(DOM.el("div", "provider-desc", I18n.t(`providers.${id}.description`)));
    row.appendChild(info);

    const switchLabel = DOM.el("label", "switch sm");
    const input = document.createElement("input");
    input.type = "checkbox";
    input.checked = enabled;
    input.disabled = AppState.isProviderBusy(id);
    switchLabel.appendChild(input);
    switchLabel.appendChild(DOM.el("span", "track"));
    switchLabel.appendChild(DOM.el("span", "knob"));
    row.appendChild(switchLabel);

    return row;
  }
};

function updateRow(row, id) {
  const enabled = ProvidersModel.isEnabled(id);
  const live = ProvidersModel.isLive(id);

  row.classList.toggle("off", !enabled);

  const nameRow = DOM.qs(".provider-name-row", row);
  DOM.qs(".provider-name", nameRow).textContent = I18n.t(`providers.${id}.name`);
  DOM.qs(".provider-desc", row).textContent = I18n.t(`providers.${id}.description`);

  const chip = DOM.qs(".chip.ok", nameRow);
  if (live && !chip) {
    nameRow.appendChild(DOM.el("span", "chip ok", I18n.t("providers.live")));
  } else if (!live && chip) {
    chip.remove();
  } else if (live && chip) {
    chip.textContent = I18n.t("providers.live");
  }

  const input = DOM.qs('input[type="checkbox"]', row);
  if (input.checked !== enabled) input.checked = enabled;
  input.disabled = AppState.isProviderBusy(id);
}

function renderList() {
  const ids = ProvidersModel.listProviderIds();
  const existingRows = new Map(
    Array.from(elements.providerList.children).map(row => [
      row.dataset.providerId,
      row
    ])
  );
  const sameStructure =
    existingRows.size === ids.length && ids.every(id => existingRows.has(id));

  if (!sameStructure) {
    elements.providerList.innerHTML = "";
    if (!ids.length) {
      elements.providerList.appendChild(
        DOM.el("li", "empty-hint", I18n.t("providers.empty"))
      );
      return;
    }
    ids.forEach(id => elements.providerList.appendChild(templates.row(id)));
    return;
  }

  ids.forEach(id => updateRow(existingRows.get(id), id));
}

function updateStats() {
  const total = ProvidersModel.listProviderIds().length;
  const active = ProvidersModel.activeCount();
  elements.providersCountLabel.textContent = I18n.t("providers.activeCount", {
    active,
    total,
    n: active
  });
}

function init() {
  queryElements();
}

export default { init, getElements, templates, renderList, updateStats };
