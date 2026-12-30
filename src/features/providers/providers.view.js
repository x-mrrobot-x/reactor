import DOM from "../../lib/dom.js";
import I18n from "../../core/i18n.js";
import Icons from "../../core/icons.js";
import Registry from "../../core/registry.js";
import ProvidersModel from "./providers.model.js";

let elements = null;

function queryElements() {
  elements = {
    countLabel: DOM.qs("#providers-count-label"),
    providerList: DOM.qs("#provider-list")
  };
}

function getElements() {
  return elements;
}

const templates = {
  row(id) {
    const row = DOM.el("li", "list-row provider-row enter");
    row.dataset.providerId = id;

    const tile = DOM.el("span", "tile");
    tile.appendChild(Icons.create(Registry.PROVIDER_REGISTRY[id].icon));

    const label = DOM.el("div", "row-label");
    const name = DOM.el("div", "provider-name");
    name.append(DOM.el("strong"), DOM.el("span", "chip live"));
    label.append(name, DOM.el("p"));

    row.append(tile, label, DOM.switchInput(false));
    return row;
  }
};

const update = {
  row(row) {
    const id = row.dataset.providerId;
    const enabled = ProvidersModel.isEnabled(id);
    const live = ProvidersModel.isLive(id);
    const tile = DOM.qs(".tile", row);
    const chip = DOM.qs(".chip", row);

    row.classList.toggle("off", !enabled);
    tile.classList.toggle("live", live);
    tile.classList.toggle("accent", enabled && !live);
    DOM.setText(DOM.qs("strong", row), I18n.t(`providers.${id}.name`));
    DOM.setText(DOM.qs("p", row), I18n.t(`providers.${id}.description`));
    DOM.setText(chip, I18n.t("providers.live"));
    chip.classList.toggle("shown", live);
    DOM.qs(".switch", row).checked = enabled;
  },

  count() {
    const active = ProvidersModel.activeCount();
    DOM.setText(
      elements.countLabel,
      I18n.t("providers.activeCount", { active, total: Registry.PROVIDER_IDS.length, n: active })
    );
  }
};

function render() {
  Array.from(elements.providerList.children).forEach(update.row);
  update.count();
}

function init() {
  queryElements();
  elements.providerList.append(...Registry.PROVIDER_IDS.map(templates.row));
}

export default { init, getElements, render };
